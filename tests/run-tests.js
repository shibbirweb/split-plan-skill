#!/usr/bin/env node
// Runs the validator against the sample plan and against broken copies of it.
// Usage: node tests/run-tests.js
// Broken copies are written to a temporary folder that is removed at the end.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..');
const SAMPLE = path.join(ROOT, 'examples', 'sample-plan');
const VALIDATOR = path.join(ROOT, 'scripts', 'validate_plan.js');
const EM_DASH = String.fromCharCode(0x2014);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'split-plan-skill-tests-'));

let failures = 0;

function validate(dir) {
  const res = spawnSync(process.execPath, [VALIDATOR, dir].filter(Boolean), {encoding: 'utf8'});
  return {code: res.status, output: (res.stdout || '') + (res.stderr || '')};
}

function report(name, ok, output) {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}`);
  if (!ok) {
    failures++;
    console.log(output.trim().split('\n').map(l => '      ' + l).join('\n'));
  }
}

function expectPass(name, dir) {
  const res = validate(dir);
  report(name, res.code === 0 && res.output.startsWith('OK'), res.output);
}

function expectFail(name, dir, needle, code = 1) {
  const res = validate(dir);
  report(name, res.code === code && res.output.includes(needle), res.output);
}

// Copies the sample plan into a fresh folder and applies each change:
// {file, from, to} replaces text (it must be there), {file, remove: true} deletes a file,
// {file, write} creates or overwrites a file.
function broken(name, changes) {
  const dir = path.join(TMP, name);
  fs.mkdirSync(dir, {recursive: true});
  fs.readdirSync(SAMPLE).forEach(f => fs.copyFileSync(path.join(SAMPLE, f), path.join(dir, f)));
  changes.forEach(change => {
    const full = path.join(dir, change.file);
    if (change.remove) {
      fs.unlinkSync(full);
      return;
    }
    if (change.write !== undefined) {
      fs.writeFileSync(full, change.write);
      return;
    }
    const text = fs.readFileSync(full, 'utf8');
    if (!text.includes(change.from)) {
      throw new Error(`test "${name}" cannot find its target text in ${change.file}`);
    }
    fs.writeFileSync(full, text.replace(change.from, change.to));
  });
  return dir;
}

const PART_3_ROW = '| 3 | `part-03-price-service.md` | One price service for conversion and rounding, with unit tests |';
const PART_3_STATUS = '- [ ] Part 3 price service';
const INSERTED_PART = [
  '# Part 3b: rates import job',
  '',
  '## Goal',
  '',
  'A daily job that fills `exchange_rates`.',
  '',
  '## Read first',
  '',
  '- `README.md`.',
  '',
  '## Known facts (2026-01-17)',
  '',
  '- None yet.',
  '',
  '## Steps',
  '',
  '1. Write the job.',
  '',
  '## Done when',
  '',
  '- The job fills one row per pair for today.',
  '',
  '## Review before ending',
  '',
  '- Tick this part in README Status and rewrite README Handoff.',
  '',
].join('\n');

try {
  expectPass('sample plan passes', SAMPLE);

  expectFail('missing README heading fails',
    broken('missing-heading', [{file: 'README.md', from: '## Rules for every part', to: '## House rules'}]),
    'README.md: missing heading "## Rules for every part"');

  expectFail('missing part file heading fails',
    broken('missing-part-heading', [{file: 'part-02-data-model.md', from: '## Known facts', to: '## Background'}]),
    'part-02-data-model.md: missing heading "## Known facts"');

  expectFail('heading out of order fails',
    broken('heading-order', [
      {file: 'README.md', from: '## Decisions\n', to: '## Notes\n'},
      {file: 'README.md', from: '## Base\n', to: '## Decisions\n\n- none\n\n## Base\n'},
    ]),
    'README.md: heading "## Decisions" is out of order (it should come after "## Status")');

  expectFail('part file not in the Parts table fails',
    broken('part-not-in-table', [{file: 'part-06-extra.md', write: INSERTED_PART.replace('Part 3b', 'Part 6')}]),
    'part-06-extra.md: not listed in the README Parts table');

  expectFail('table row with no file fails',
    broken('row-no-file', [{file: 'README.md', from: '`part-03-price-service.md`', to: 'price service'}]),
    'Parts table part 3 has no file name in backticks');

  expectFail('table row naming a missing file fails',
    broken('row-missing-file', [{file: 'part-03-price-service.md', remove: true}]),
    'names "part-03-price-service.md", which does not exist');

  expectFail('file name that does not match the part id fails',
    broken('row-wrong-number', [{file: 'README.md', from: '| 3 | `part-03', to: '| 3 | `part-04'}]),
    'does not match the part id');

  expectFail('Status count mismatch fails',
    broken('status-count', [{file: 'README.md', from: PART_3_STATUS + '\n', to: ''}]),
    'Status has 4 part checkbox(es), the Parts table has 5 part(s)');

  expectFail('Status in a different order fails',
    broken('status-order', [{file: 'README.md', from: '- [ ] Part 2 data model\n- [ ] Part 3 price service', to: '- [ ] Part 3 price service\n- [ ] Part 2 data model'}]),
    'Status lists the parts in a different order');

  expectFail('empty Steps fails',
    broken('empty-steps', [{file: 'part-05-storefront-and-check.md', from: /## Steps\n\n[\s\S]*?\n\n## Done when/.exec(fs.readFileSync(path.join(SAMPLE, 'part-05-storefront-and-check.md'), 'utf8'))[0], to: '## Steps\n\nTo be written.\n\n## Done when'}]),
    'part-05-storefront-and-check.md: Steps has no numbered step');

  expectFail('empty Done when fails',
    broken('empty-done-when', [{file: 'part-04-checkout-invoices.md', from: /## Done when\n\n[\s\S]*?\n\n## Review/.exec(fs.readFileSync(path.join(SAMPLE, 'part-04-checkout-invoices.md'), 'utf8'))[0], to: '## Done when\n\n## Review'}]),
    'part-04-checkout-invoices.md: Done when has no condition');

  expectFail('missing Handoff field fails',
    broken('handoff-field', [{file: 'README.md', from: '- Open questions: none.', to: 'Nothing open.'}]),
    'README.md: Handoff has no "- Open questions:" line');

  expectFail('missing Handoff Decisions line fails',
    broken('handoff-decisions', [{file: 'README.md', from: '- Decisions: D3 (admin price override goes into part 4).', to: 'D3 was added.'}]),
    'README.md: Handoff has no "- Decisions:" line');

  expectFail('Decision id used twice fails',
    broken('decision-twice', [{file: 'README.md', from: '- D3 (2026-01-16):', to: '- D2 (2026-01-16):'}]),
    'README.md: Decisions uses D2 2 times');

  expectFail('missing start line fails',
    broken('no-start-line', [{file: 'README.md', from: 'Continue multi-currency part N from', to: 'Continue multi-currency part 1 from'}]),
    'no start line in a code block');

  expectFail('em-dash fails',
    broken('em-dash', [{file: 'touchpoints.md', from: '# Price touchpoints', to: '# Price touchpoints ' + EM_DASH + ' bookstore'}]),
    'touchpoints.md: line 1 contains an em-dash character');

  expectFail('part title with the wrong id fails',
    broken('title-id', [{file: 'part-02-data-model.md', from: '# Part 2:', to: '# Part 3:'}]),
    'title says part 3, the Parts table says part 2');

  expectPass('inserted part 3b with a dated Known facts heading passes',
    broken('inserted-3b', [
      {file: 'README.md', from: PART_3_ROW, to: PART_3_ROW + '\n| 3b | `part-03b-rates-import.md` | Daily rates import job |'},
      {file: 'README.md', from: PART_3_STATUS, to: PART_3_STATUS + '\n- [ ] Part 3b rates import job'},
      {file: 'part-03b-rates-import.md', write: INSERTED_PART},
    ]));

  expectPass('inserted part written as 02b in the table, Status and title passes',
    broken('inserted-02b', [
      {file: 'README.md', from: '- [ ] Part 2 data model', to: '- [ ] Part 2 data model\n- [ ] Part 02b rates import job'},
      {file: 'README.md', from: '| 3 | `part-03', to: '| 02b | `part-02b-rates-import.md` | Daily rates import job |\n| 3 | `part-03'},
      {file: 'part-02b-rates-import.md', write: INSERTED_PART.replace('# Part 3b:', '# Part 02b:')},
    ]));

  expectFail('lettered part file not in the Parts table fails',
    broken('lettered-not-in-table', [{file: 'part-02b-rates-import.md', write: INSERTED_PART.replace('# Part 3b:', '# Part 2b:')}]),
    'part-02b-rates-import.md: not listed in the README Parts table');

  expectPass('headings inside code blocks are ignored',
    broken('heading-in-code', [{file: 'README.md', from: '### `checks.md` row', to: '```\n## Handoff\n# Another title\n```\n\n### `checks.md` row'}]));

  expectFail('folder without a README exits 2',
    broken('no-readme', [{file: 'README.md', remove: true}]),
    'README.md: not found', 2);

  expectFail('no folder argument exits 2', null, 'Usage:', 2);
} finally {
  fs.rmSync(TMP, {recursive: true, force: true});
}

console.log(failures ? `\n${failures} test(s) failed` : '\nall tests passed');
process.exit(failures ? 1 : 0);
