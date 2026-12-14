const path = require('path');
const { execFileSync } = require('child_process');
const { OUTPUT_DIR_NAME, STATE_FILE_NAME } = require('./constants');

function git(args, cwd = process.cwd(), options = {}) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  }).trim();
}

// NUL-separated git output, untrimmed. With -z git prints paths verbatim
// instead of quoting/escaping non-ASCII and special characters.
function gitFields(args, cwd) {
  const output = execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 256 * 1024 * 1024,
  });
  return output.split('\0').filter(Boolean);
}

// Top-level directory of the repository containing `cwd`, so commands behave
// the same from any subdirectory.
function getRepoRoot(cwd = process.cwd()) {
  try {
    const root = git(['rev-parse', '--show-toplevel'], cwd);
    if (!root) throw new Error();
    return path.resolve(root);
  } catch {
    throw new Error('Current directory is not a Git repository.');
  }
}

function getHead(root = process.cwd()) {
  try {
    return git(['rev-parse', 'HEAD'], root);
  } catch {
    throw new Error('Git repository has no commits yet. Create at least one commit first.');
  }
}

function getShortHead(root = process.cwd()) {
  return git(['rev-parse', '--short', 'HEAD'], root);
}

function getCurrentBranch(root = process.cwd()) {
  return git(['branch', '--show-current'], root) || '(detached HEAD)';
}

// Paths with uncommitted changes, excluding shipdiff's own artifacts.
function getWorkingTreeChanges(root = process.cwd()) {
  const fields = gitFields(['status', '--porcelain', '-z'], root);
  const files = [];

  for (let i = 0; i < fields.length; i += 1) {
    const code = fields[i].slice(0, 2);
    files.push(fields[i].slice(3));
    // Renames/copies are followed by a separate field holding the old path.
    if (code.includes('R') || code.includes('C')) i += 1;
  }

  return files.filter(
    (file) => !file.startsWith(`${OUTPUT_DIR_NAME}/`) && file !== STATE_FILE_NAME
  );
}

function assertCleanWorkingTree(root = process.cwd()) {
  const changes = getWorkingTreeChanges(root);

  if (changes.length) {
    const formatted = changes.map((file) => `- ${file}`).join('\n');
    throw new Error(
      `Uncommitted changes detected:\n${formatted}\n\nCommit or stash them before generating a handoff.`
    );
  }
}

function verifyCommit(commit, root = process.cwd()) {
  try {
    git(['cat-file', '-e', `${commit}^{commit}`], root);
    return true;
  } catch {
    return false;
  }
}

// Fields from `git diff --name-status -z`: a status, then one path
// (two for renames: old path, new path).
// False when HEAD no longer builds on `commit`, e.g. after switching to an
// unrelated branch or rewriting history.
function isAncestorOfHead(commit, root = process.cwd()) {
  try {
    git(['merge-base', '--is-ancestor', commit, 'HEAD'], root);
    return true;
  } catch {
    return false;
  }
}

function parseNameStatus(fields) {
  const result = { added: [], modified: [], deleted: [], renamed: [] };

  for (let i = 0; i < fields.length; i += 1) {
    const status = fields[i];

    if (status.startsWith('R')) {
      result.renamed.push({ from: fields[i + 1], to: fields[i + 2] });
      i += 2;
      continue;
    }

    const file = fields[i + 1];
    i += 1;
    if (status === 'A') result.added.push(file);
    else if (status === 'M' || status === 'T') result.modified.push(file);
    else if (status === 'D') result.deleted.push(file);
  }

  return result;
}

function getChangesSince(baseCommit, root = process.cwd(), toCommit = 'HEAD') {
  const fields = gitFields(
    ['diff', '--name-status', '--find-renames', '-z', `${baseCommit}..${toCommit}`],
    root
  );
  const changes = parseNameStatus(fields);
  const ignored = new Set(['.gitignore', STATE_FILE_NAME]);
  const keep = (file) => !ignored.has(file) && !file.startsWith(`${OUTPUT_DIR_NAME}/`);

  return {
    added: changes.added.filter(keep),
    modified: changes.modified.filter(keep),
    deleted: changes.deleted.filter(keep),
    renamed: changes.renamed.filter(({ from, to }) => keep(from) && keep(to)),
  };
}

function getCommitMessagesSince(baseCommit, root = process.cwd()) {
  const output = git(
    ['log', '--format=%h %s', `${baseCommit}..HEAD`],
    root
  );
  return output ? output.split('\n').filter(Boolean) : [];
}

module.exports = {
  getRepoRoot,
  getHead,
  getShortHead,
  getCurrentBranch,
  getWorkingTreeChanges,
  assertCleanWorkingTree,
  verifyCommit,
  isAncestorOfHead,
  getChangesSince,
  getCommitMessagesSince,
};
