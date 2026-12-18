#!/usr/bin/env node
'use strict';

// The machine-local workspace map (~/.xoch/workspace-map.json) records
// where each project lives on this machine, so multi-project jobs and
// `xoch dependency` can resolve projects by name. It holds absolute paths,
// so it stays out of every repository; xoch-open keeps it current.

import fs from 'fs';
import path from 'path';
import os from 'os';
import { isMainModule } from './lib/is-main.js';
import { parseFlags } from './lib/args.js';
import { prettyGenerate } from './lib/ruby-json.js';

function usage() {
  console.log('Usage:');
  console.log('  workspace-actions.js list [--map PATH] [--json]');
  console.log('  workspace-actions.js add --name NAME --path PATH [--map PATH] [--replace]');
  console.log('  workspace-actions.js remove --name NAME [--map PATH]');
  console.log('  workspace-actions.js validate [--map PATH] [--json]');
  console.log('  workspace-actions.js check [--path PATH] [--name NAME] [--map PATH] [--json]');
  console.log('  workspace-actions.js rename --from NAME --to NAME [--map PATH]');
  console.log('');
  console.log('The workspace map is machine-local. Its default path is:');
  console.log('  ~/.xoch/workspace-map.json');
}

function die(message) {
  console.error(`Error: ${message}`);
  process.exit(2);
}

function failWith(message, code = 2) {
  console.error(`Error: ${message}`);
  process.exit(code);
}

// Matches Ruby's Time.now.utc.iso8601: no fractional seconds, unlike
// Date#toISOString which always includes milliseconds.
function utcIso8601(date = new Date()) {
  return `${date.toISOString().split('.')[0]}Z`;
}

function loadMap(mapPath) {
  if (!fs.existsSync(mapPath)) return { version: 1, updated_at: null, projects: {} };
  let data;
  try {
    data = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  } catch (e) {
    failWith(`invalid workspace map JSON: ${e.message}`);
  }
  if (typeof data.projects !== 'object' || data.projects === null || Array.isArray(data.projects)) {
    failWith('workspace map must contain a projects object');
  }
  return data;
}

function writeMap(mapPath, data) {
  fs.mkdirSync(path.dirname(mapPath), { recursive: true });
  data.version = 1;
  data.updated_at = utcIso8601();
  const temp = `${mapPath}.tmp.${process.pid}`;
  fs.writeFileSync(temp, `${prettyGenerate(data)}\n`);
  fs.renameSync(temp, mapPath);
}

const NAME_PATTERN = /^[A-Za-z0-9._-]+$/;

// Refuses a project name the map can't hold, with a usage-error exit.
function requireValidName(name) {
  if (!NAME_PATTERN.test(name)) failWith('project names may contain only letters, numbers, dots, underscores, and hyphens');
}

/**
 * Turns a folder name into a usable project name by replacing every run of
 * disallowed characters with a hyphen (`My App` -> `My-App`).
 * @param {string} name - Raw folder or requested name.
 * @returns {string} A name made only of allowed characters.
 */
function cleanName(name) {
  return name.replace(/[^A-Za-z0-9._-]+/g, '-');
}

/**
 * Resolves a map entry's recorded path; an entry with no path resolves
 * like an empty string (the current directory), matching validate.
 * @param {{path?: string}} entry - A workspace map entry.
 * @returns {string} Absolute path.
 */
function entryPath(entry) {
  return path.resolve(String(entry.path || ''));
}

/**
 * Proposes a free name for a project whose preferred name is taken:
 * first parent-folder-plus-name (`~/dev/project` -> `dev-project`), then
 * `name-2`, `name-3`, and so on.
 * @param {string} name - The taken name.
 * @param {string} projectPath - Absolute path of the project being mapped.
 * @param {object} projects - Current map entries keyed by name.
 * @returns {string} A name not present in `projects`.
 */
function suggestName(name, projectPath, projects) {
  const parentName = `${cleanName(path.basename(path.dirname(projectPath)))}-${name}`;
  if (!(parentName in projects)) return parentName;
  let n = 2;
  while (`${name}-${n}` in projects) n += 1;
  return `${name}-${n}`;
}

/**
 * Classifies how a folder relates to the map without changing it:
 * `mapped` (its name points at it), `path_mapped_elsewhere` (another name
 * points at it), `name_conflict` (its name points elsewhere), or
 * `unmapped`.
 * @param {object} projects - Current map entries keyed by name.
 * @param {string} name - The name the folder would be mapped under.
 * @param {string} projectPath - Absolute folder path.
 * @returns {{state: string, name: string, path: string, existing: ?{name: string, path: string}, suggested_name: ?string}}
 */
function checkProject(projects, name, projectPath) {
  const result = { state: 'unmapped', name, path: projectPath, existing: null, suggested_name: name };
  const own = projects[name];
  if (own && entryPath(own) === projectPath) {
    return { ...result, state: 'mapped', suggested_name: null };
  }
  const elsewhere = Object.keys(projects).find((other) => entryPath(projects[other]) === projectPath);
  if (elsewhere) {
    return { ...result, state: 'path_mapped_elsewhere', existing: { name: elsewhere, path: projects[elsewhere].path }, suggested_name: null };
  }
  if (own) {
    return { ...result, state: 'name_conflict', existing: { name, path: own.path }, suggested_name: suggestName(name, projectPath, projects) };
  }
  return result;
}

function describeCheck(result) {
  switch (result.state) {
    case 'mapped': return `${result.name} is mapped to ${result.path}`;
    case 'path_mapped_elsewhere': return `${result.path} is already mapped as ${result.existing.name}`;
    case 'name_conflict': return `${result.name} is already mapped to ${result.existing.path}; suggested name: ${result.suggested_name}`;
    default: return `${result.name} is not mapped; suggested name: ${result.suggested_name}`;
  }
}

function main(argv) {
  const command = argv[0];
  if (!['list', 'add', 'remove', 'validate', 'check', 'rename'].includes(command)) {
    if (command === '--help' || command === '-h') { usage(); return; }
    if (!command) { usage(); process.exit(2); }
    die(`unknown command: ${command}`);
  }
  const flags = parseFlags(argv.slice(1), ['json', 'replace']);
  const mapPath = path.resolve(flags.map || path.join(os.homedir(), '.xoch', 'workspace-map.json'));
  const name = flags.name || '';
  const projectPath = flags.path || '';
  const jsonMode = Boolean(flags.json);
  const replace = Boolean(flags.replace);

  const data = loadMap(mapPath);
  const projects = data.projects;

  if (command === 'list') {
    if (jsonMode) {
      console.log(prettyGenerate(data));
    } else if (Object.keys(projects).length === 0) {
      console.log('No Xoch workspace projects mapped.');
    } else {
      for (const projectName of Object.keys(projects).sort()) {
        console.log(`${projectName}: ${projects[projectName].path}`);
      }
    }
  } else if (command === 'add') {
    if (!name.trim()) failWith('--name is required');
    requireValidName(name);
    if (!projectPath.trim()) failWith('--path is required');

    const expanded = path.resolve(projectPath);
    if (!fs.existsSync(expanded) || !fs.statSync(expanded).isDirectory()) failWith(`project path does not exist: ${expanded}`, 1);
    const existing = projects[name];
    if (existing && entryPath(existing) !== expanded && !replace) {
      failWith(`${name} already maps to ${existing.path}; pass --replace after engineer confirmation`, 1);
    }

    projects[name] = { path: expanded, source: 'xoch-workspace', last_seen: utcIso8601() };
    writeMap(mapPath, data);
    console.log(`Workspace project mapped: ${name} -> ${expanded}`);
  } else if (command === 'remove') {
    if (!name.trim()) failWith('--name is required');
    if (!(name in projects)) failWith(`workspace project not found: ${name}`, 1);
    delete projects[name];
    writeMap(mapPath, data);
    console.log(`Workspace project removed: ${name}`);
  } else if (command === 'check') {
    const expanded = path.resolve(projectPath || '.');
    if (!fs.existsSync(expanded) || !fs.statSync(expanded).isDirectory()) failWith(`project path does not exist: ${expanded}`, 1);
    const result = checkProject(projects, cleanName(name || path.basename(expanded)), expanded);
    console.log(jsonMode ? prettyGenerate(result) : describeCheck(result));
  } else if (command === 'rename') {
    const from = flags.from || '';
    const to = flags.to || '';
    if (!from.trim()) failWith('--from is required');
    if (!to.trim()) failWith('--to is required');
    requireValidName(to);
    if (!(from in projects)) failWith(`workspace project not found: ${from}`, 1);
    if (to in projects) failWith(`${to} is already mapped to ${projects[to].path}`, 1);
    projects[to] = projects[from];
    delete projects[from];
    writeMap(mapPath, data);
    console.log(`Workspace project renamed: ${from} -> ${to}`);
  } else if (command === 'validate') {
    const errors = [];
    const seenPaths = {};
    for (const [projectName, entry] of Object.entries(projects)) {
      const entryPath = String((entry && entry.path) || '');
      // path.resolve(entryPath) with an empty string resolves to cwd,
      // matching Ruby's File.expand_path("") -- do not fall back to '/'.
      const expanded = path.resolve(entryPath);
      if (!entryPath) errors.push(`${projectName}: missing path`);
      if (!fs.existsSync(expanded) || !fs.statSync(expanded).isDirectory()) errors.push(`${projectName}: path does not exist: ${expanded}`);
      if (seenPaths[expanded]) errors.push(`${projectName}: path is also mapped as ${seenPaths[expanded]}`);
      else seenPaths[expanded] = projectName;
    }

    const result = { valid: errors.length === 0, map: mapPath, project_count: Object.keys(projects).length, errors };
    if (jsonMode) {
      console.log(prettyGenerate(result));
    } else if (errors.length === 0) {
      console.log(`Workspace map valid: ${mapPath} (${Object.keys(projects).length} projects)`);
    } else {
      console.error(`Workspace map invalid: ${mapPath}`);
      for (const error of errors) console.error(`- ${error}`);
    }
    process.exitCode = errors.length === 0 ? 0 : 1;
  }
}

if (isMainModule(import.meta.url)) {
  main(process.argv.slice(2));
}

export { main, loadMap, writeMap, checkProject, suggestName, cleanName };
