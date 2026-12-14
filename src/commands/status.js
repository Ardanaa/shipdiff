const {
  getRepoRoot,
  getHead,
  getShortHead,
  getCurrentBranch,
  verifyCommit,
  isAncestorOfHead,
  getChangesSince,
  getWorkingTreeChanges,
} = require('../git');
const { readState } = require('../state');
const { revisionName } = require('../utils');

function status(cwd = process.cwd()) {
  const root = getRepoRoot(cwd);
  const state = readState(root);
  if (!state) throw new Error('Handoff is not initialized. Run "shipdiff init" first.');
  if (!verifyCommit(state.commit, root)) throw new Error('Saved baseline commit no longer exists.');

  const branch = getCurrentBranch(root);
  const head = getHead(root);
  const changes = getChangesSince(state.commit, root);
  const uncommitted = getWorkingTreeChanges(root);

  console.log(`\nLast completed: ${revisionName(state.revision)}`);
  console.log(`Baseline commit: ${state.commit.slice(0, 7)}`);
  console.log(`Current branch:  ${branch}`);
  console.log(`Current HEAD:    ${getShortHead(root)}`);
  console.log(`Pending revision: ${revisionName(state.revision + 1)}`);
  console.log('\nCommitted changes since last handoff:');
  console.log(`+ Added:    ${changes.added.length}`);
  console.log(`~ Modified: ${changes.modified.length}`);
  console.log(`> Renamed:  ${changes.renamed.length}`);
  console.log(`- Deleted:  ${changes.deleted.length}`);

  if (head === state.commit) console.log('\nNo committed changes pending.');

  if (!isAncestorOfHead(state.commit, root)) {
    console.log(
      `\nWarning: the last handoff (${state.commit.slice(0, 7)}) is not an ancestor of HEAD. ` +
        'You may be on a different branch or history was rewritten.'
    );
  }

  if (uncommitted.length) {
    console.log(`\nUncommitted changes: ${uncommitted.length}`);
    for (const file of uncommitted) console.log(`- ${file}`);
    console.log('\nCommit these changes before running "shipdiff".');
  } else {
    console.log('\nWorking tree is clean.');
  }

  console.log('');
}

module.exports = status;
