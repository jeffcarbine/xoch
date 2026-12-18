'use strict';

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { test, run } from './lib/runner.js';
import { scratch, cleanup, runScript } from './lib/cli.js';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SCRIPT = path.join(__dirname, '..', 'bin', 'workspace-actions.js');

function defaultMapPath(ctx) {
  return path.join(ctx.home, '.xoch', 'workspace-map.json');
}

test('--help prints usage', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['--help'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Usage:/);
  } finally {
    cleanup(ctx);
  }
});

test('-h prints usage', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['-h'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Usage:/);
  } finally {
    cleanup(ctx);
  }
});

test('no command prints usage and exits 2', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, [], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stdout, /Usage:/);
  } finally {
    cleanup(ctx);
  }
});

test('an unknown command exits 2 with an error', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['bogus'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /unknown command: bogus/);
  } finally {
    cleanup(ctx);
  }
});

test('list on a fresh (nonexistent) map reports no projects mapped', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['list'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /No Xoch workspace projects mapped\./);
  } finally {
    cleanup(ctx);
  }
});

test('list --json on a fresh map prints the default structure', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['list', '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.version, 1);
    assert.deepStrictEqual(data.projects, {});
  } finally {
    cleanup(ctx);
  }
});

test('add requires --name', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['add', '--path', ctx.cwd], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /--name is required/);
  } finally {
    cleanup(ctx);
  }
});

test('add rejects a name with characters outside letters, numbers, dots, underscores, hyphens', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['add', '--name', 'bad name', '--path', ctx.cwd], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /project names may contain only/);
  } finally {
    cleanup(ctx);
  }
});

test('add requires --path', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['add', '--name', 'proj'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /--path is required/);
  } finally {
    cleanup(ctx);
  }
});

test('add rejects a path that does not exist', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', path.join(ctx.cwd, 'missing')], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /project path does not exist/);
  } finally {
    cleanup(ctx);
  }
});

test('add maps a project and it appears in list', () => {
  const ctx = scratch();
  try {
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    const addResult = runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    assert.strictEqual(addResult.status, 0);
    assert.match(addResult.stdout, /Workspace project mapped: proj -> /);
    assert.ok(fs.existsSync(defaultMapPath(ctx)));

    const listResult = runScript(SCRIPT, ['list'], ctx);
    assert.match(listResult.stdout, new RegExp(`proj: ${projectDir}`));
  } finally {
    cleanup(ctx);
  }
});

test('re-adding the same name at the same path succeeds without --replace', () => {
  const ctx = scratch();
  try {
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Workspace project mapped: proj -> /);
  } finally {
    cleanup(ctx);
  }
});

test('adding the same name at a different path without --replace is rejected', () => {
  const ctx = scratch();
  try {
    const first = path.join(ctx.cwd, 'first');
    const second = path.join(ctx.cwd, 'second');
    fs.mkdirSync(first);
    fs.mkdirSync(second);
    runScript(SCRIPT, ['add', '--name', 'proj', '--path', first], ctx);
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', second], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /already maps to/);
  } finally {
    cleanup(ctx);
  }
});

test('adding the same name at a different path with --replace succeeds', () => {
  const ctx = scratch();
  try {
    const first = path.join(ctx.cwd, 'first');
    const second = path.join(ctx.cwd, 'second');
    fs.mkdirSync(first);
    fs.mkdirSync(second);
    runScript(SCRIPT, ['add', '--name', 'proj', '--path', first], ctx);
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', second, '--replace'], ctx);
    assert.strictEqual(result.status, 0);
    const listResult = runScript(SCRIPT, ['list'], ctx);
    assert.match(listResult.stdout, new RegExp(`proj: ${second}`));
  } finally {
    cleanup(ctx);
  }
});

test('a collision against an entry with no recorded path is reported using an empty path', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, JSON.stringify({ version: 1, projects: { proj: {} } }));
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /proj already maps to/);
  } finally {
    cleanup(ctx);
  }
});

test('remove requires --name', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['remove'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /--name is required/);
  } finally {
    cleanup(ctx);
  }
});

test('remove rejects a name that is not mapped', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['remove', '--name', 'nope'], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /workspace project not found: nope/);
  } finally {
    cleanup(ctx);
  }
});

test('remove deletes a mapped project', () => {
  const ctx = scratch();
  try {
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    const result = runScript(SCRIPT, ['remove', '--name', 'proj'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Workspace project removed: proj/);
    const listResult = runScript(SCRIPT, ['list'], ctx);
    assert.match(listResult.stdout, /No Xoch workspace projects mapped\./);
  } finally {
    cleanup(ctx);
  }
});

test('validate on an empty map reports valid', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['validate'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Workspace map valid: .* \(0 projects\)/);
  } finally {
    cleanup(ctx);
  }
});

test('validate --json reports a structured result', () => {
  const ctx = scratch();
  try {
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir], ctx);
    const result = runScript(SCRIPT, ['validate', '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.valid, true);
    assert.strictEqual(data.project_count, 1);
    assert.deepStrictEqual(data.errors, []);
  } finally {
    cleanup(ctx);
  }
});

test('validate reports a project whose path no longer exists', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(
      mapPath,
      JSON.stringify({ version: 1, projects: { gone: { path: path.join(ctx.cwd, 'missing') } } })
    );
    const result = runScript(SCRIPT, ['validate'], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /Workspace map invalid/);
    assert.match(result.stderr, /gone: path does not exist/);
  } finally {
    cleanup(ctx);
  }
});

test('validate reports a project entry with a missing path', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, JSON.stringify({ version: 1, projects: { empty: { path: '' } } }));
    const result = runScript(SCRIPT, ['validate'], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /empty: missing path/);
  } finally {
    cleanup(ctx);
  }
});

test('validate reports two projects that map to the same path as duplicates', () => {
  const ctx = scratch();
  try {
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(
      mapPath,
      JSON.stringify({
        version: 1,
        projects: { a: { path: projectDir }, b: { path: projectDir } },
      })
    );
    const result = runScript(SCRIPT, ['validate'], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /b: path is also mapped as a/);
  } finally {
    cleanup(ctx);
  }
});

test('an unreadable/invalid JSON map file is rejected', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, '{ not valid json');
    const result = runScript(SCRIPT, ['list'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /invalid workspace map JSON/);
  } finally {
    cleanup(ctx);
  }
});

test('a map whose "projects" value is a string is rejected', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, JSON.stringify({ version: 1, projects: 'nope' }));
    const result = runScript(SCRIPT, ['list'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /workspace map must contain a projects object/);
  } finally {
    cleanup(ctx);
  }
});

test('a map whose "projects" value is null is rejected', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, JSON.stringify({ version: 1, projects: null }));
    const result = runScript(SCRIPT, ['list'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /workspace map must contain a projects object/);
  } finally {
    cleanup(ctx);
  }
});

test('a map whose "projects" value is an array is rejected', () => {
  const ctx = scratch();
  try {
    const mapPath = defaultMapPath(ctx);
    fs.mkdirSync(path.dirname(mapPath), { recursive: true });
    fs.writeFileSync(mapPath, JSON.stringify({ version: 1, projects: [] }));
    const result = runScript(SCRIPT, ['list'], ctx);
    assert.strictEqual(result.status, 2);
    assert.match(result.stderr, /workspace map must contain a projects object/);
  } finally {
    cleanup(ctx);
  }
});

test('a custom --map path is honored instead of the default location', () => {
  const ctx = scratch();
  try {
    const customMap = path.join(ctx.cwd, 'custom-map.json');
    const projectDir = path.join(ctx.cwd, 'proj');
    fs.mkdirSync(projectDir);
    const result = runScript(SCRIPT, ['add', '--name', 'proj', '--path', projectDir, '--map', customMap], ctx);
    assert.strictEqual(result.status, 0);
    assert.ok(fs.existsSync(customMap));
    assert.ok(!fs.existsSync(defaultMapPath(ctx)));
  } finally {
    cleanup(ctx);
  }
});

// Writes a workspace map directly so check/rename tests can start from a
// known set of entries without going through `add`.
function seedMap(ctx, projects) {
  const mapPath = defaultMapPath(ctx);
  fs.mkdirSync(path.dirname(mapPath), { recursive: true });
  const entries = {};
  for (const [name, dir] of Object.entries(projects)) entries[name] = { path: dir, source: 'xoch-workspace', last_seen: null };
  fs.writeFileSync(mapPath, JSON.stringify({ version: 1, updated_at: null, projects: entries }, null, 2));
  return mapPath;
}

function makeDir(...parts) {
  const dir = path.join(...parts);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

test('checking a folder that is mapped under its own name reports it as mapped', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    seedMap(ctx, { project: projectDir });
    const result = runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.state, 'mapped');
    assert.strictEqual(data.name, 'project');
    assert.strictEqual(data.path, projectDir);
  } finally {
    cleanup(ctx);
  }
});

test('checking a folder that is not in the map reports it as unmapped and suggests its folder name', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    const result = runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.state, 'unmapped');
    assert.strictEqual(data.suggested_name, 'project');
    assert.strictEqual(data.existing, null);
  } finally {
    cleanup(ctx);
  }
});

test('checking a folder whose name is already taken by another path reports a conflict, shows the other entry, and suggests a different name', () => {
  const ctx = scratch();
  try {
    const other = makeDir(ctx.cwd, 'projects', 'project');
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    seedMap(ctx, { project: other });
    const result = runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.state, 'name_conflict');
    assert.deepStrictEqual(data.existing, { name: 'project', path: other });
    assert.strictEqual(data.suggested_name, 'dev-project');

    const text = runScript(SCRIPT, ['check', '--path', projectDir], ctx);
    assert.match(text.stdout, /project is already mapped to .*projects.project/);
    assert.match(text.stdout, /suggested name: dev-project/);
  } finally {
    cleanup(ctx);
  }
});

test('a conflict suggestion falls back to a numbered name when the parent-folder name is also taken', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    seedMap(ctx, {
      project: makeDir(ctx.cwd, 'a', 'project'),
      'dev-project': makeDir(ctx.cwd, 'b', 'project'),
      'project-2': makeDir(ctx.cwd, 'c', 'project'),
    });
    const data = JSON.parse(runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx).stdout);
    assert.strictEqual(data.suggested_name, 'project-3');
  } finally {
    cleanup(ctx);
  }
});

test('checking a folder that is mapped under a different name reports that name', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    seedMap(ctx, { 'my-project': projectDir });
    const result = runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx);
    assert.strictEqual(result.status, 0);
    const data = JSON.parse(result.stdout);
    assert.strictEqual(data.state, 'path_mapped_elsewhere');
    assert.deepStrictEqual(data.existing, { name: 'my-project', path: projectDir });

    const text = runScript(SCRIPT, ['check', '--path', projectDir], ctx);
    assert.match(text.stdout, /already mapped as my-project/);
  } finally {
    cleanup(ctx);
  }
});

test('checking uses a given name instead of the folder name, and cleans an unusable folder name into a valid one', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'My App');
    const unnamed = JSON.parse(runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx).stdout);
    assert.strictEqual(unnamed.name, 'My-App');
    const named = JSON.parse(runScript(SCRIPT, ['check', '--path', projectDir, '--name', 'app', '--json'], ctx).stdout);
    assert.strictEqual(named.name, 'app');
    assert.strictEqual(named.suggested_name, 'app');

    const text = runScript(SCRIPT, ['check', '--path', projectDir], ctx);
    assert.match(text.stdout, /My-App is not mapped/);
  } finally {
    cleanup(ctx);
  }
});

test('checking a mapped folder in text mode says it is mapped', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'project');
    seedMap(ctx, { project: projectDir });
    const text = runScript(SCRIPT, ['check', '--path', projectDir], ctx);
    assert.match(text.stdout, /project is mapped to /);
  } finally {
    cleanup(ctx);
  }
});

test('checking defaults to the current folder when no path is given', () => {
  const ctx = scratch();
  try {
    const data = JSON.parse(runScript(SCRIPT, ['check', '--json'], ctx).stdout);
    assert.strictEqual(data.path, fs.realpathSync(ctx.cwd));
    assert.strictEqual(data.state, 'unmapped');
  } finally {
    cleanup(ctx);
  }
});

test('checking a folder that does not exist fails', () => {
  const ctx = scratch();
  try {
    const result = runScript(SCRIPT, ['check', '--path', path.join(ctx.cwd, 'missing')], ctx);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /project path does not exist/);
  } finally {
    cleanup(ctx);
  }
});

test('checking never changes the workspace map file', () => {
  const ctx = scratch();
  try {
    const other = makeDir(ctx.cwd, 'projects', 'project');
    const projectDir = makeDir(ctx.cwd, 'dev', 'project');
    const mapPath = seedMap(ctx, { project: other });
    const before = fs.readFileSync(mapPath, 'utf8');
    runScript(SCRIPT, ['check', '--path', projectDir, '--json'], ctx);
    runScript(SCRIPT, ['check', '--path', other], ctx);
    assert.strictEqual(fs.readFileSync(mapPath, 'utf8'), before);

    const fresh = scratch();
    try {
      runScript(SCRIPT, ['check', '--path', fresh.cwd], fresh);
      assert.ok(!fs.existsSync(defaultMapPath(fresh)));
    } finally {
      cleanup(fresh);
    }
  } finally {
    cleanup(ctx);
  }
});

test('renaming an entry keeps its path under the new name', () => {
  const ctx = scratch();
  try {
    const projectDir = makeDir(ctx.cwd, 'projects', 'project');
    const mapPath = seedMap(ctx, { project: projectDir });
    const result = runScript(SCRIPT, ['rename', '--from', 'project', '--to', 'projects-project'], ctx);
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Workspace project renamed: project -> projects-project/);
    const data = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
    assert.ok(!('project' in data.projects));
    assert.strictEqual(data.projects['projects-project'].path, projectDir);
  } finally {
    cleanup(ctx);
  }
});

test('renaming refuses when the new name is already taken or the old name is missing', () => {
  const ctx = scratch();
  try {
    const mapPath = seedMap(ctx, { a: makeDir(ctx.cwd, 'a'), b: makeDir(ctx.cwd, 'b') });
    const before = fs.readFileSync(mapPath, 'utf8');

    const taken = runScript(SCRIPT, ['rename', '--from', 'a', '--to', 'b'], ctx);
    assert.strictEqual(taken.status, 1);
    assert.match(taken.stderr, /b is already mapped/);

    const missing = runScript(SCRIPT, ['rename', '--from', 'zzz', '--to', 'c'], ctx);
    assert.strictEqual(missing.status, 1);
    assert.match(missing.stderr, /workspace project not found: zzz/);

    assert.strictEqual(fs.readFileSync(mapPath, 'utf8'), before);
  } finally {
    cleanup(ctx);
  }
});

test('renaming requires both names and a valid new name', () => {
  const ctx = scratch();
  try {
    seedMap(ctx, { a: makeDir(ctx.cwd, 'a') });
    assert.match(runScript(SCRIPT, ['rename', '--to', 'b'], ctx).stderr, /--from is required/);
    assert.match(runScript(SCRIPT, ['rename', '--from', 'a'], ctx).stderr, /--to is required/);
    const bad = runScript(SCRIPT, ['rename', '--from', 'a', '--to', 'bad name'], ctx);
    assert.strictEqual(bad.status, 2);
    assert.match(bad.stderr, /project names may contain only/);
  } finally {
    cleanup(ctx);
  }
});

run();
