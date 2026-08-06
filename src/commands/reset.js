const { assertGitRepo, getHead, getCurrentBranch } = require('../git');
const { writeState } = require('../state');
const { removeOutputDir, ensureIgnoreEntries } = require('../utils');

function reset(root = process.cwd()) {
  assertGitRepo(root);
  const commit = getHead(root);
  const branch = getCurrentBranch(root);

  ensureIgnoreEntries(root);
  removeOutputDir(root);
  writeState({
    revision: 0,
    commit,
    branch,
    completedAt: null,
  }, root);

  console.log('\nHandoff state reset.');
  console.log(`New baseline: R00 @ ${commit.slice(0, 7)}`);
  console.log('Source files were not modified.\n');
}

module.exports = reset;
