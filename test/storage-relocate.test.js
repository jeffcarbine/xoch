'use strict';

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';
import { test, run } from './lib/runner.js';
import { scratch, cleanup, runScript } from './lib/cli.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(__dirname, '..', 'bin', 'storage-relocate.js');

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJsonFile(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

function centralRoot(ctx, slug) {
  return path.join(ctx.home, '.xoch', 'projects', slug);
}

function mapPath(ctx) {
  return path.join(ctx.home, '.xoch', 'workspace-map.json');
}

function useInRepo(ctx) {
  writeJsonFile(path.join(ctx.home, '.xoch', 'config.json'), { storage: { mode: 'in-repo' } });
}

// A project folder at ~/dev/<name> with centralized Xoch data: repo.json,
// one job, and a current-job pointer into it. Also maps it in the
// workspace map alongside an unrelated entry.
function seedCentralProject(ctx, name = 'project') {
  const project = path.join(ctx.home, 'dev', name);
  fs.mkdirSync(project, { recursive: true });
  fs.writeFileSync(path.join(project, 'README.md'), '# project\n');
  const root = centralRoot(ctx, name);
  writeJsonFile(path.join(root, 'repo.json'), { path: project });
  writeJsonFile(path.join(root, 'work', 'jobs', 'j1', 'state.json'), { job_id: 'j1', title: 'J1' });
  writeJsonFile(path.join(root, 'work', 'current.json'), {
    version: 1, job: { id: 'j1', title: 'J1', arc: 'standalone', directory: path.join(root, 'work', 'jobs', 'j1') }, workflow: null,
  });
  const other = path.join(ctx.home, 'elsewhere');
  fs.mkdirSync(other, { recursive: true });
  writeJsonFile(mapPath(ctx), {
    version: 1,
    updated_at: null,
    projects: {
      [name]: { path: project, source: 'xoch-workspace', last_seen: null },
      other: { path: other, source: 'xoch-workspace', last_seen: null },
    },
  });
  return { project, root, other };
}

// Every file under `dir` with its contents, for "nothing changed" checks.
function snapshotTree(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  const walk = (d) => {
    for (const name of fs.readdirSync(d).sort()) {
      const full = path.join(d, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else out[path.relative(dir, full)] = fs.readFileSync(full, 'utf8');
    }
  };
  walk(dir);
  return out;
}

test('relocating in centralized storage moves the folder and its Xoch data folder, and records the new path', () => {
  const ctx = scratch();
  try {
    const { project, root } = seedCentralProject(ctx);
    const target = path.join(ctx.home, 'dev', 'project-two');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.match(result.stdout, /Relocated: .*dev.project -> .*dev.project-two/);
    assert.ok(!fs.existsSync(project));
    assert.ok(fs.existsSync(path.join(target, 'README.md')));
    assert.ok(!fs.existsSync(root));
    const newRoot = centralRoot(ctx, 'project-two');
    assert.strictEqual(readJson(path.join(newRoot, 'repo.json')).path, target);
    assert.ok(fs.existsSync(path.join(newRoot, 'work', 'jobs', 'j1', 'state.json')));
  } finally {
    cleanup(ctx);
  }
});

test('relocating updates the current-job pointer and the workspace map entry to the new location', () => {
  const ctx = scratch();
  try {
    const { project, other } = seedCentralProject(ctx);
    const target = path.join(ctx.home, 'dev', 'project-two');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    const newRoot = centralRoot(ctx, 'project-two');
    assert.strictEqual(readJson(path.join(newRoot, 'work', 'current.json')).job.directory, path.join(newRoot, 'work', 'jobs', 'j1'));
    const map = readJson(mapPath(ctx));
    assert.strictEqual(map.projects.project.path, target);
    assert.strictEqual(map.projects.other.path, other);
  } finally {
    cleanup(ctx);
  }
});

test('a current-job pointer that points somewhere else is left alone', () => {
  const ctx = scratch();
  try {
    const { project, root } = seedCentralProject(ctx);
    const pointer = path.join(root, 'work', 'current.json');
    const data = readJson(pointer);
    data.job.directory = '/somewhere/else/work/jobs/j1';
    writeJsonFile(pointer, data);
    const target = path.join(ctx.home, 'dev', 'project-two');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(readJson(path.join(centralRoot(ctx, 'project-two'), 'work', 'current.json')).job.directory, '/somewhere/else/work/jobs/j1');
  } finally {
    cleanup(ctx);
  }
});

test('relocating to a name with the same storage slug keeps the data folder and only records the new path', () => {
  const ctx = scratch();
  try {
    const { project, root } = seedCentralProject(ctx, 'my_app');
    fs.renameSync(root, centralRoot(ctx, 'my-app'));
    const target = path.join(ctx.home, 'dev', 'my.app');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(target));
    assert.strictEqual(readJson(path.join(centralRoot(ctx, 'my-app'), 'repo.json')).path, target);
  } finally {
    cleanup(ctx);
  }
});

test('a project with no Xoch data and no map entry moves only the folder', () => {
  const ctx = scratch();
  try {
    const project = path.join(ctx.home, 'dev', 'fresh');
    fs.mkdirSync(project, { recursive: true });
    const target = path.join(ctx.home, 'dev', 'fresh-two');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target, '--json'], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    const data = JSON.parse(result.stdout);
    assert.deepStrictEqual(data.steps.map((s) => s.action), ['move_folder']);
    assert.strictEqual(data.dry_run, false);
    assert.ok(fs.existsSync(target));
    assert.ok(!fs.existsSync(path.join(ctx.home, '.xoch', 'projects')));
    assert.ok(!fs.existsSync(mapPath(ctx)));
  } finally {
    cleanup(ctx);
  }
});

test('relocating in in-repo storage moves only the folder and updates the map', () => {
  const ctx = scratch();
  try {
    useInRepo(ctx);
    const project = path.join(ctx.home, 'dev', 'project');
    writeJsonFile(path.join(project, '.xoch', 'work', 'current.json'), {
      version: 1, job: { id: 'j1', title: 'J1', arc: 'standalone', directory: '.xoch/work/jobs/j1' }, workflow: null,
    });
    writeJsonFile(mapPath(ctx), { version: 1, updated_at: null, projects: { project: { path: project, source: 'xoch-workspace', last_seen: null } } });
    const target = path.join(ctx.home, 'dev', 'project-two');
    const result = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(readJson(path.join(target, '.xoch', 'work', 'current.json')).job.directory, '.xoch/work/jobs/j1');
    assert.strictEqual(readJson(mapPath(ctx)).projects.project.path, target);
    assert.ok(!fs.existsSync(path.join(ctx.home, '.xoch', 'projects')));
  } finally {
    cleanup(ctx);
  }
});

test('relocating defaults to the current folder and resolves a relative target against it', () => {
  const ctx = scratch();
  try {
    const target = path.join(path.dirname(ctx.cwd), 'proj-two');
    const result = runScript(SCRIPT, ['relocate', '--to', '../proj-two'], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(target));
    assert.ok(!fs.existsSync(ctx.cwd));
  } finally {
    cleanup(ctx);
  }
});

test('a dry run prints the plan and changes nothing', () => {
  const ctx = scratch();
  try {
    const { project } = seedCentralProject(ctx);
    const before = snapshotTree(ctx.home);
    const target = path.join(ctx.home, 'dev', 'project-two');
    const text = runScript(SCRIPT, ['relocate', '--from', project, '--to', target, '--dry-run'], ctx);
    assert.strictEqual(text.status, 0, text.stderr);
    assert.match(text.stdout, /Relocate plan \(dry run\):/);
    assert.match(text.stdout, /- move folder .*dev.project -> .*dev.project-two/);
    assert.match(text.stdout, /- move Xoch data .*projects.project -> .*projects.project-two/);
    assert.match(text.stdout, /- record the new path in repo\.json/);
    assert.match(text.stdout, /- point the current job at .*projects.project-two/);
    assert.match(text.stdout, /- update workspace map entry project/);
    const json = JSON.parse(runScript(SCRIPT, ['relocate', '--from', project, '--to', target, '--dry-run', '--json'], ctx).stdout);
    assert.strictEqual(json.dry_run, true);
    assert.deepStrictEqual(json.steps.map((s) => s.action), ['move_folder', 'move_data', 'update_repo_record', 'update_map', 'update_pointer']);
    assert.deepStrictEqual(snapshotTree(ctx.home), before);
  } finally {
    cleanup(ctx);
  }
});

test('relocating refuses, changing nothing, when the target folder exists, the new data folder name is taken, the source is not a folder, or a multi-project job lives under the project', () => {
  const ctx = scratch();
  try {
    const { project, root } = seedCentralProject(ctx);
    const target = path.join(ctx.home, 'dev', 'project-two');

    fs.mkdirSync(target);
    let before = snapshotTree(ctx.home);
    let r = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /target already exists/);
    assert.deepStrictEqual(snapshotTree(ctx.home), before);
    fs.rmdirSync(target);

    r = runScript(SCRIPT, ['relocate', '--from', project, '--to', path.join(ctx.home, 'missing-parent', 'x')], ctx);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /target's parent folder does not exist/);

    fs.mkdirSync(centralRoot(ctx, 'project-two'), { recursive: true });
    before = snapshotTree(ctx.home);
    r = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /Xoch data already exists at .*projects.project-two/);
    assert.deepStrictEqual(snapshotTree(ctx.home), before);
    fs.rmdirSync(centralRoot(ctx, 'project-two'));

    r = runScript(SCRIPT, ['relocate', '--from', path.join(ctx.home, 'dev', 'nope'), '--to', target], ctx);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /source folder does not exist/);

    writeJsonFile(path.join(root, 'work', 'jobs', 'j1', 'projects.json'), { primary: {} });
    writeJsonFile(path.join(root, 'work', 'jobs', 'archive', 'old-archive-2026-01-01', 'projects.json'), { primary: {} });
    before = snapshotTree(ctx.home);
    r = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /multi-project jobs record absolute paths: j1, archive\/old-archive-2026-01-01/);
    assert.deepStrictEqual(snapshotTree(ctx.home), before);
  } finally {
    cleanup(ctx);
  }
});

test('when a step fails partway, everything already moved is put back', () => {
  const ctx = scratch();
  const workDir = path.join(centralRoot(ctx, 'project'), 'work');
  try {
    const { project, root } = seedCentralProject(ctx);
    const beforeRoot = snapshotTree(root);
    const beforeProject = snapshotTree(project);
    const beforeMap = fs.readFileSync(mapPath(ctx), 'utf8');
    // The pointer is rewritten last, through a temp file in work/; a
    // read-only work/ makes that final step fail after the folder, data,
    // repo.json, and map changes all succeeded.
    fs.chmodSync(workDir, 0o555);
    const target = path.join(ctx.home, 'dev', 'project-two');
    const r = runScript(SCRIPT, ['relocate', '--from', project, '--to', target], ctx);
    fs.chmodSync(workDir, 0o755);
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /relocate failed: .*; every change was rolled back/);
    assert.ok(!fs.existsSync(target));
    assert.ok(!fs.existsSync(centralRoot(ctx, 'project-two')));
    assert.deepStrictEqual(snapshotTree(project), beforeProject);
    assert.deepStrictEqual(snapshotTree(root), beforeRoot);
    assert.strictEqual(fs.readFileSync(mapPath(ctx), 'utf8'), beforeMap);
  } finally {
    for (const dir of [workDir, path.join(centralRoot(ctx, 'project-two'), 'work')]) {
      if (fs.existsSync(dir)) fs.chmodSync(dir, 0o755);
    }
    cleanup(ctx);
  }
});

test('a data folder without a current-job pointer moves without one', () => {
  const ctx = scratch();
  try {
    const { project, root } = seedCentralProject(ctx);
    fs.rmSync(path.join(root, 'work', 'current.json'));
    const target = path.join(ctx.home, 'dev', 'project-two');
    const data = JSON.parse(runScript(SCRIPT, ['relocate', '--from', project, '--to', target, '--json'], ctx).stdout);
    assert.deepStrictEqual(data.steps.map((s) => s.action), ['move_folder', 'move_data', 'update_repo_record', 'update_map']);
    assert.ok(!fs.existsSync(path.join(centralRoot(ctx, 'project-two'), 'work', 'current.json')));
  } finally {
    cleanup(ctx);
  }
});

// Runs an exported function in its own node process and prints its JSON
// result; used where a failure can't be produced through the CLI.
function callModule(body) {
  const specifier = JSON.stringify(pathToFileURL(SCRIPT).href);
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `const m = await import(${specifier}); ${body}`], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('when undoing a step also fails, the failure names it and says the folders need checking by hand', () => {
  const result = callModule(`
    const undone = [];
    const r = m.runSteps([
      { action: 'first', apply() {}, undo() { undone.push('first'); } },
      { action: 'stuck', apply() {}, undo() { throw new Error('locked'); } },
      { action: 'boom', apply() { throw new Error('disk full'); }, undo() {} },
    ]);
    console.log(JSON.stringify({ r, undone, message: m.failureMessage(r, '/a', '/b') }));
  `);
  assert.deepStrictEqual(result.r, { ok: false, error: 'disk full', rollbackErrors: ['stuck: locked'] });
  assert.deepStrictEqual(result.undone, ['first']);
  assert.strictEqual(result.message, 'relocate failed: disk full; rollback also failed (stuck: locked); check /a and /b by hand');
});

test('relocating without --to is a usage error', () => {
  const ctx = scratch();
  try {
    const r = runScript(SCRIPT, ['relocate'], ctx);
    assert.strictEqual(r.status, 2);
    assert.match(r.stderr, /--to is required/);
  } finally {
    cleanup(ctx);
  }
});

test('help prints usage, no command exits 2, and an unknown command exits 2', () => {
  const ctx = scratch();
  try {
    assert.match(runScript(SCRIPT, ['--help'], ctx).stdout, /Usage:/);
    const none = runScript(SCRIPT, [], ctx);
    assert.strictEqual(none.status, 2);
    assert.match(none.stdout, /Usage:/);
    const bad = runScript(SCRIPT, ['bogus'], ctx);
    assert.strictEqual(bad.status, 2);
    assert.match(bad.stderr, /unknown command: bogus/);
  } finally {
    cleanup(ctx);
  }
});

run();
