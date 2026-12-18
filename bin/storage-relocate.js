#!/usr/bin/env node
'use strict';

// Moves a project folder together with the Xoch data tied to its path, so
// renaming a repository never strands its jobs. In centralized storage the
// data root is named after the folder (~/.xoch/projects/<slug>/), its
// repo.json records the folder, the current-job pointer records an
// absolute job directory, and the workspace map records the folder path;
// all of them must follow the folder. Every check runs before anything
// moves, and a failure partway undoes the moves already made.

import fs from 'fs';
import os from 'os';
import path from 'path';
import { isMainModule } from './lib/is-main.js';
import { parseFlags } from './lib/args.js';
import { readJsonStrict, writeJson } from './lib/json-store.js';
import { storageMode, storageRoot } from './lib/storage-root.js';
import { loadMap, writeMap } from './workspace-actions.js';

function usage() {
  console.log('Usage:');
  console.log('  storage-relocate.js relocate --to PATH [--from PATH] [--dry-run] [--json]');
  console.log('');
  console.log('Moves the project folder (default: the current folder) to PATH and carries its');
  console.log('Xoch data, current-job pointer, and workspace map entry along with it.');
}

class Refusal extends Error {}

function isDir(p) {
  return fs.existsSync(p) && fs.statSync(p).isDirectory();
}

/**
 * Jobs under a storage root that belong to a multi-project scope, live
 * (`j1`) or archived (`archive/<folder>`). Their projects.json records
 * absolute repository paths that a relocate would silently break.
 * @param {string} root - Storage root.
 * @returns {string[]}
 */
function multiProjectJobs(root) {
  const jobsDir = path.join(root, 'work', 'jobs');
  const found = [];
  for (const [dir, prefix] of [[jobsDir, ''], [path.join(jobsDir, 'archive'), 'archive/']]) {
    if (!isDir(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (fs.existsSync(path.join(dir, name, 'projects.json'))) found.push(`${prefix}${name}`);
    }
  }
  return found;
}

// A step that rewrites one JSON file, undone by restoring its exact text.
function rewriteStep(action, description, file, change) {
  let original;
  return {
    action,
    description,
    apply() {
      original = fs.readFileSync(file, 'utf8');
      const data = JSON.parse(original);
      change(data);
      writeJson(file, data);
    },
    undo() {
      fs.writeFileSync(file, original);
    },
  };
}

function renameStep(action, description, from, to) {
  return {
    action,
    description,
    apply() { fs.renameSync(from, to); },
    undo() { fs.renameSync(to, from); },
  };
}

/**
 * Checks a relocate and lists the steps it would take, without changing
 * anything.
 * @param {string} from - Absolute source folder.
 * @param {string} to - Absolute target folder.
 * @param {string} mapPath - Workspace map file.
 * @returns {Object[]} Steps, each with action, description, apply, undo.
 * @throws {Refusal} When the relocate must not run.
 */
function planRelocate(from, to, mapPath) {
  if (!isDir(from)) throw new Refusal(`source folder does not exist: ${from}`);
  if (fs.existsSync(to)) throw new Refusal(`target already exists: ${to}`);
  if (!isDir(path.dirname(to))) throw new Refusal(`target's parent folder does not exist: ${path.dirname(to)}`);

  const centralized = storageMode() === 'centralized';
  const oldRoot = centralized ? storageRoot(from) : path.join(from, '.xoch');
  const scoped = multiProjectJobs(oldRoot);
  if (scoped.length > 0) {
    throw new Refusal(`cannot relocate: multi-project jobs record absolute paths: ${scoped.join(', ')}`);
  }

  const steps = [renameStep('move_folder', `move folder ${from} -> ${to}`, from, to)];
  // Runs last: a step's undo only runs when a later step fails, and this
  // step shares rewriteStep's undo with repo.json, so every undo is
  // reachable.
  let pointerStep = null;

  if (centralized && isDir(oldRoot)) {
    const newRoot = storageRoot(to);
    if (newRoot !== oldRoot) {
      if (fs.existsSync(newRoot)) throw new Refusal(`Xoch data already exists at ${newRoot}`);
      steps.push(renameStep('move_data', `move Xoch data ${oldRoot} -> ${newRoot}`, oldRoot, newRoot));
    }
    if (fs.existsSync(path.join(oldRoot, 'repo.json'))) {
      steps.push(rewriteStep('update_repo_record', 'record the new path in repo.json', path.join(newRoot, 'repo.json'), (data) => {
        data.path = to;
      }));
    }
    const pointer = path.join(oldRoot, 'work', 'current.json');
    const directory = fs.existsSync(pointer) ? String(readJsonStrict(pointer).job.directory) : '';
    if (newRoot !== oldRoot && directory.startsWith(`${oldRoot}${path.sep}`)) {
      const moved = path.join(newRoot, path.relative(oldRoot, directory));
      pointerStep = rewriteStep('update_pointer', `point the current job at ${moved}`, path.join(newRoot, 'work', 'current.json'), (data) => {
        data.job.directory = moved;
      });
    }
  }

  const map = loadMap(mapPath);
  const names = Object.keys(map.projects).filter((name) => path.resolve(String(map.projects[name].path)) === from);
  if (names.length > 0) {
    let original;
    steps.push({
      action: 'update_map',
      description: `update workspace map entry ${names.join(', ')}`,
      apply() {
        original = fs.readFileSync(mapPath, 'utf8');
        for (const name of names) map.projects[name].path = to;
        writeMap(mapPath, map);
      },
      undo() {
        fs.writeFileSync(mapPath, original);
      },
    });
  }
  if (pointerStep) steps.push(pointerStep);
  return steps;
}

/**
 * Applies steps in order. When one throws, undoes the completed ones in
 * reverse and reports whether that rollback itself succeeded.
 * @param {Object[]} steps - Steps with apply() and undo().
 * @returns {{ok: boolean, error?: string, rollbackErrors?: string[]}}
 */
function runSteps(steps) {
  const done = [];
  for (const step of steps) {
    try {
      step.apply();
      done.push(step);
    } catch (e) {
      const rollbackErrors = [];
      for (const completed of done.reverse()) {
        try {
          completed.undo();
        } catch (undoError) {
          rollbackErrors.push(`${completed.action}: ${undoError.message}`);
        }
      }
      return { ok: false, error: e.message, rollbackErrors };
    }
  }
  return { ok: true };
}

/**
 * Describes a failed relocate, including whether the rollback held.
 * @param {{error: string, rollbackErrors: string[]}} result - From runSteps.
 * @param {string} from - Source folder.
 * @param {string} to - Target folder.
 * @returns {string}
 */
function failureMessage(result, from, to) {
  const rollback = result.rollbackErrors.length === 0
    ? 'every change was rolled back'
    : `rollback also failed (${result.rollbackErrors.join('; ')}); check ${from} and ${to} by hand`;
  return `relocate failed: ${result.error}; ${rollback}`;
}

function main(argv) {
  const command = argv[0];
  if (command === '--help' || command === '-h') { usage(); return; }
  if (!command) { usage(); process.exit(2); }
  if (command !== 'relocate') {
    console.error(`Error: unknown command: ${command}`);
    process.exit(2);
  }

  const flags = parseFlags(argv.slice(1), ['dry-run', 'json']);
  if (!flags.to) {
    console.error('Error: --to is required');
    process.exit(2);
  }
  const from = path.resolve(flags.from || '.');
  const to = path.resolve(flags.to);
  const dryRun = Boolean(flags['dry-run']);
  const mapPath = path.join(os.homedir(), '.xoch', 'workspace-map.json');

  let steps;
  try {
    steps = planRelocate(from, to, mapPath);
  } catch (e) {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  }

  if (flags.json) {
    console.log(JSON.stringify({
      from, to, dry_run: dryRun, steps: steps.map(({ action, description }) => ({ action, description })),
    }, null, 2));
  } else {
    console.log(dryRun ? 'Relocate plan (dry run):' : 'Relocate plan:');
    for (const step of steps) console.log(`- ${step.description}`);
  }
  if (dryRun) return;

  const result = runSteps(steps);
  if (!result.ok) {
    console.error(`Error: ${failureMessage(result, from, to)}`);
    process.exit(1);
  }
  if (!flags.json) console.log(`Relocated: ${from} -> ${to}`);
}

if (isMainModule(import.meta.url)) {
  main(process.argv.slice(2));
}

export {
  main, planRelocate, runSteps, failureMessage, multiProjectJobs,
};
