const { getRepoRoot, getHead, getCurrentBranch } = require('../git');
const { readState, writeState, createBaselineState } = require('../state');
const { removeOutputDir, ensureIgnoreEntries, revisionName } = require('../utils');

// A corrupt state file has nothing left to protect, and reset is how you repair it.
function readExistingState(root) {
  try {
    return readState(root);
  } catch {
    return null;
  }
}

function reset(args = [], cwd = process.cwd()) {
  const root = getRepoRoot(cwd);
  const confirmed = args.includes('--yes') || args.includes('-y');
  const existing = readExistingState(root);

  if (existing && existing.revision > 0 && !confirmed) {
    throw new Error(
      `This discards the history of ${existing.revision} completed revision(s) ` +
        `(up to ${revisionName(existing.revision)}) and removes _shipdiff/.\n` +
        'Run "shipdiff reset --yes" to confirm.'
    );
  }

  const commit = getHead(root);
  const branch = getCurrentBranch(root);

  ensureIgnoreEntries(root);
  removeOutputDir(root);
  writeState(createBaselineState(commit, branch), root);

  console.log('\nHandoff state reset.');
  console.log(`New baseline: R00 @ ${commit.slice(0, 7)}`);
  console.log('Source files were not modified.\n');
}

module.exports = reset;
