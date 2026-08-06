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

function assertGitRepo(root = process.cwd()) {
  try {
    const result = git(['rev-parse', '--is-inside-work-tree'], root);
    if (result !== 'true') throw new Error();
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

function getWorkingTreeChanges(root = process.cwd()) {
  const output = git(['status', '--porcelain'], root);
  return output ? output.split('\n').filter(Boolean) : [];
}

function assertCleanWorkingTree(root = process.cwd()) {
  const changes = getWorkingTreeChanges(root).filter((line) => {
    const file = line.slice(3).trim();
    return !file.startsWith(`${OUTPUT_DIR_NAME}/`) && file !== STATE_FILE_NAME;
  });

  if (changes.length) {
    const formatted = changes.map((line) => `- ${line.slice(3).trim()}`).join('\n');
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

function parseNameStatus(output) {
  const result = { added: [], modified: [], deleted: [], renamed: [] };
  if (!output) return result;

  for (const line of output.split('\n')) {
    if (!line.trim()) continue;
    const parts = line.split('\t');
    const status = parts[0];

    if (status === 'A') result.added.push(parts[1]);
    else if (status === 'M' || status === 'T') result.modified.push(parts[1]);
    else if (status === 'D') result.deleted.push(parts[1]);
    else if (status.startsWith('R')) {
      result.renamed.push({ from: parts[1], to: parts[2] });
    }
  }

  return result;
}

function getChangesSince(baseCommit, root = process.cwd()) {
  const output = git(
    ['diff', '--name-status', '--find-renames', `${baseCommit}..HEAD`],
    root
  );
  const changes = parseNameStatus(output);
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
  assertGitRepo,
  getHead,
  getShortHead,
  getCurrentBranch,
  getWorkingTreeChanges,
  assertCleanWorkingTree,
  verifyCommit,
  getChangesSince,
  getCommitMessagesSince,
};
