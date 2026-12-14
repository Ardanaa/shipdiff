const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const BIN = path.join(__dirname, '..', 'bin', 'shipdiff.js');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function shipdiff(cwd, ...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: 'utf8' });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

function write(repo, file, content = `${file}\n`) {
  const target = path.join(repo, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function commit(repo, message) {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', message);
}

function readState(repo) {
  return JSON.parse(fs.readFileSync(path.join(repo, '.shipdiff-state.json'), 'utf8'));
}

// A repo with one commit, shipdiff initialized, and the .gitignore change committed.
function makeRepo(t) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'shipdiff-test-'));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));

  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'core.autocrlf', 'false');
  write(repo, 'index.html');
  write(repo, 'sub/page.html');
  commit(repo, 'base');

  assert.equal(shipdiff(repo, 'init').code, 0);
  commit(repo, 'ignore shipdiff files');
  return repo;
}

test('generate then done completes the revision', (t) => {
  const repo = makeRepo(t);
  write(repo, 'new.txt');
  commit(repo, 'add new');

  assert.equal(shipdiff(repo).code, 0);
  assert.ok(fs.existsSync(path.join(repo, '_shipdiff', 'new.txt')));

  const done = shipdiff(repo, 'done');
  assert.equal(done.code, 0, done.stderr);
  assert.equal(readState(repo).revision, 1);
});

test('generate copies files with non-ASCII names', (t) => {
  const repo = makeRepo(t);
  write(repo, 'café.txt');
  commit(repo, 'add accented file');

  assert.equal(shipdiff(repo).code, 0);

  assert.ok(fs.existsSync(path.join(repo, '_shipdiff', 'café.txt')), 'café.txt was not copied');
  const revision = fs.readFileSync(path.join(repo, '_shipdiff', 'REVISION.txt'), 'utf8');
  assert.match(revision, /^- café\.txt$/m);
});

test('status lists an uncommitted file by its full name', (t) => {
  const repo = makeRepo(t);
  write(repo, 'index.html', 'changed\n');

  const result = shipdiff(repo, 'status');

  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /^- index\.html$/m);
});

test('done refuses when HEAD moved after generate', (t) => {
  const repo = makeRepo(t);
  write(repo, 'new.txt');
  commit(repo, 'add new');
  assert.equal(shipdiff(repo).code, 0);

  write(repo, 'late.txt');
  commit(repo, 'late commit that was never generated');
  const done = shipdiff(repo, 'done');

  assert.notEqual(done.code, 0);
  assert.match(done.stderr, /new commits/i);
  assert.equal(readState(repo).revision, 0);
});

test('done refuses when no handoff was generated', (t) => {
  const repo = makeRepo(t);
  write(repo, 'new.txt');
  commit(repo, 'add new');

  const done = shipdiff(repo, 'done');

  assert.notEqual(done.code, 0);
  assert.match(done.stderr, /generate/i);
  assert.equal(readState(repo).revision, 0);
});

test('commands work from a subdirectory of the repo', (t) => {
  const repo = makeRepo(t);
  write(repo, 'new.txt');
  commit(repo, 'add new');
  const sub = path.join(repo, 'sub');

  const status = shipdiff(sub, 'status');
  assert.equal(status.code, 0, status.stderr);

  const generate = shipdiff(sub);
  assert.equal(generate.code, 0, generate.stderr);
  assert.ok(fs.existsSync(path.join(repo, '_shipdiff', 'new.txt')));
  assert.ok(!fs.existsSync(path.join(sub, '_shipdiff')));
});

test('log --summary excludes commits that were not handed off', (t) => {
  const repo = makeRepo(t);
  write(repo, 'shipped.txt');
  commit(repo, 'shipped');
  assert.equal(shipdiff(repo).code, 0);
  assert.equal(shipdiff(repo, 'done').code, 0);

  write(repo, 'pending.txt');
  commit(repo, 'pending, not handed off');
  const summary = shipdiff(repo, 'log', '--summary');

  assert.equal(summary.code, 0, summary.stderr);
  assert.match(summary.stdout, /shipped\.txt/);
  assert.doesNotMatch(summary.stdout, /pending\.txt/);
});

test('reset refuses to discard history without --yes', (t) => {
  const repo = makeRepo(t);
  write(repo, 'new.txt');
  commit(repo, 'add new');
  assert.equal(shipdiff(repo).code, 0);
  assert.equal(shipdiff(repo, 'done').code, 0);

  const refused = shipdiff(repo, 'reset');
  assert.notEqual(refused.code, 0);
  assert.match(refused.stderr, /--yes/);
  assert.equal(readState(repo).revision, 1);

  const confirmed = shipdiff(repo, 'reset', '--yes');
  assert.equal(confirmed.code, 0, confirmed.stderr);
  assert.equal(readState(repo).revision, 0);
});

test('reset needs no confirmation when there is no history to lose', (t) => {
  const repo = makeRepo(t);

  const result = shipdiff(repo, 'reset');

  assert.equal(result.code, 0, result.stderr);
  assert.equal(readState(repo).revision, 0);
});

test('unknown options are rejected', (t) => {
  const repo = makeRepo(t);

  const result = shipdiff(repo, 'log', '--sumary');

  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /Unknown option: --sumary/);
});

test('generate warns when the baseline is not an ancestor of HEAD', (t) => {
  const repo = makeRepo(t);
  git(repo, 'checkout', '-q', '--orphan', 'other');
  write(repo, 'other.txt');
  commit(repo, 'unrelated history');

  const result = shipdiff(repo);

  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Warning: .*not an ancestor/i);
});

test('REVISION.txt does not overwrite a project file of the same name', (t) => {
  const repo = makeRepo(t);
  write(repo, 'REVISION.txt', 'project file\n');
  commit(repo, 'add project REVISION.txt');

  const result = shipdiff(repo);

  assert.equal(result.code, 0, result.stderr);
  const out = path.join(repo, '_shipdiff');
  assert.equal(fs.readFileSync(path.join(out, 'REVISION.txt'), 'utf8'), 'project file\n');
  assert.match(fs.readFileSync(path.join(out, 'SHIPDIFF-REVISION.txt'), 'utf8'), /^REVISION: R01/);
});
