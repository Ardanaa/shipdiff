const { getRepoRoot, getHead, getCurrentBranch } = require('../git');
const { readState, writeState, createBaselineState } = require('../state');
const { ensureIgnoreEntries, revisionName } = require('../utils');

function init(cwd = process.cwd()) {
  const root = getRepoRoot(cwd);

  const existing = readState(root);
  if (existing) {
    console.log(`Already initialized. Last completed handoff: ${revisionName(existing.revision)}`);
    return;
  }

  const commit = getHead(root);
  const branch = getCurrentBranch(root);
  const addedIgnores = ensureIgnoreEntries(root);
  writeState(createBaselineState(commit, branch), root);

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
