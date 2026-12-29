'use strict';

// The explain gate is prompt text, so these tests install the repository's
// real prompts into a scratch home folder and check what an agent would read.
// They cover presence, order, and wording, not whether an agent complies.

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { test, run } from './lib/runner.js';
import { scratch, cleanup, runScript } from './lib/cli.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INIT_SCRIPT = path.join(__dirname, '..', 'bin', 'init.js');

const GATE_QUESTION = 'Do you [U]nderstand';

// How many times each prompt offers the gate: implement covers tests, code,
// and checkpoint corrections.
const GATES_PER_PROMPT = {
  'core/implement-core.md': 3,
  'patch.md': 1,
  'core/qa-execute-core.md': 1,
};

const PROMPT_FILES = [
  ...Object.keys(GATES_PER_PROMPT),
  'core/standard-job-core.md',
  'core/qa-job-core.md',
];

function installPrompts() {
  const ctx = scratch();
  try {
    const result = runScript(INIT_SCRIPT, [], ctx);
    assert.strictEqual(result.status, 0, result.stderr);
    const dir = path.join(ctx.home, '.xoch', 'prompts');
    return Object.fromEntries(PROMPT_FILES.map((file) => [file, fs.readFileSync(path.join(dir, file), 'utf8')]));
  } finally {
    cleanup(ctx);
  }
}

const prompts = installPrompts();

function count(text, phrase) {
  return text.split(phrase).length - 1;
}

// The part of a prompt between two landmarks, failing if either is missing.
function between(file, startText, endText) {
  const text = prompts[file];
  const start = text.indexOf(startText);
  assert.notStrictEqual(start, -1, `${file} is missing "${startText}"`);
  const end = text.indexOf(endText, start);
  assert.notStrictEqual(end, -1, `${file} is missing "${endText}" after "${startText}"`);
  return text.slice(start, end);
}

function assertEveryGateSays(phrase) {
  for (const [file, gates] of Object.entries(GATES_PER_PROMPT)) {
    assert.strictEqual(count(prompts[file], phrase), gates, `${file} should say "${phrase}" once per gate`);
  }
}

test('After writing tests, the agent offers an explanation before asking the engineer to accept them', () => {
  const section = between('core/implement-core.md', 'confirm they fail for the right reason', 'Do you want to [A]ccept the tests');
  assert.strictEqual(count(section, GATE_QUESTION), 1);
});

test('After validating code, the agent offers an explanation before recording evidence and moving to the phase review', () => {
  const section = between('core/implement-core.md', ': Validate\n', ': Record Evidence\n');
  assert.strictEqual(count(section, GATE_QUESTION), 1);
});

test('After making checkpoint corrections, the agent offers an explanation before the engineer confirms the checkpoint', () => {
  const section = between('core/implement-core.md', '## Checkpoint Flow', 'Once the engineer confirms things look right');
  assert.strictEqual(count(section, GATE_QUESTION), 1);
});

test('After validating a patch, the agent offers an explanation before writing the patch note', () => {
  const section = between('patch.md', ': Validate\n', ': Record Patch Note\n');
  assert.strictEqual(count(section, GATE_QUESTION), 1);
});

test('After re-testing QA fixes, the agent offers an explanation before updating the QA notes', () => {
  const section = between('core/qa-execute-core.md', 'Re-run the original case', 'Update `notes/qa-phase-');
  assert.strictEqual(count(section, GATE_QUESTION), 1);
});

test('Each workflow offers an explanation only at the places planned for it', () => {
  assertEveryGateSays(GATE_QUESTION);
});

test('An engineer who understands the changes goes straight to the next step', () => {
  assertEveryGateSays('`[U]` -- continue to');
});

test('An engineer who wants an explanation can choose some of the changed files or all of them', () => {
  assertEveryGateSays('Which files should I explain? Enter numbers, or [A]ll');
});

test('A single changed file is explained without asking which file', () => {
  assertEveryGateSays('If only one file changed, skip this question');
});

test('Between files, the engineer can ask for more explanation or move to the next file', () => {
  assertEveryGateSays('Do you want more [E]xplanation, or the [N]ext file?');
});

test('On the last file, the engineer can ask for more explanation or return to the review', () => {
  assertEveryGateSays('Do you want more [E]xplanation, or to [R]eturn to review?');
});

test('Returning to the review does not repeat the first question', () => {
  assertEveryGateSays('without asking the first question again');
});

test('The agent admits when a change has no solid reason', () => {
  assertEveryGateSays('say so instead of inventing one');
});

test('The agent changes nothing during a walkthrough unless the engineer asks', () => {
  assertEveryGateSays('Edit nothing during a walkthrough unless the engineer asks');
});

test('Later changes are offered for explanation without repeating files already covered', () => {
  assertEveryGateSays('run this gate again for those files only');
});

test('The agent skips the question when it changed no files', () => {
  assertEveryGateSays('Skip this gate when you changed no files');
});

for (const file of ['core/standard-job-core.md', 'core/qa-job-core.md']) {
  test(`The step routing in ${file} finishes the explanation before moving to the phase review`, () => {
    const transition = prompts[file].split('\n').find((line) => line.startsWith('- `implement` -> `advance`'));
    assert.ok(transition, `${file} is missing its implement -> advance transition`);
    assert.match(transition, /explain gate/);
  });
}

run();
