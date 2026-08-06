const { assertGitRepo, getHead, getCurrentBranch } = require('../git');
const { readState, writeState } = require('../state');
const { ensureIgnoreEntries, revisionName } = require('../utils');

function init(root = process.cwd()) {
  assertGitRepo(root);

  const existing = readState(root);
  if (existing) {
    console.log(`Already initialized. Last completed handoff: ${revisionName(existing.revision)}`);
    return;
  }

  const commit = getHead(root);
  const branch = getCurrentBranch(root);
  const addedIgnores = ensureIgnoreEntries(root);

  const now = new Date().toISOString();
  writeState({
    revision: 0,
    commit,
    branch,
    completedAt: now,
    history: [
      {
        revision: 0,
        revisionName: revisionName(0),
        commit,
        branch,
        completedAt: now,
        type: 'baseline',
        changes: { added: [], modified: [], renamed: [], deleted: [] },
      },
    ],
  }, root);

  console.log('\nHandoff initialized.');
  console.log(`Baseline: R00`);
  console.log(`Branch:   ${branch}`);
  console.log(`Commit:   ${commit.slice(0, 7)}`);
  if (addedIgnores.length) {
    console.log(`Ignored:  ${addedIgnores.join(', ')}`);
  }
  console.log('\nFuture changes will be compared against this commit.\n');
}

module.exports = init;
