const {
  getRepoRoot,
  assertCleanWorkingTree,
  getHead,
  getCurrentBranch,
  verifyCommit,
  getChangesSince,
} = require('../git');
const { readState, writeState } = require('../state');
const { revisionName } = require('../utils');

function done(cwd = process.cwd()) {
  const root = getRepoRoot(cwd);
  assertCleanWorkingTree(root);

  const state = readState(root);
  if (!state) throw new Error('Handoff is not initialized. Run "shipdiff init" first.');
  if (!verifyCommit(state.commit, root)) throw new Error('Saved baseline commit no longer exists.');

  const head = getHead(root);
  if (head === state.commit) {
    console.log(`\nNothing new to mark as done. Last completed handoff is ${revisionName(state.revision)}.\n`);
    return;
  }

  if (!state.pending) {
    throw new Error('No handoff has been generated yet. Run "shipdiff" to generate it first.');
  }
  if (state.pending.commit !== head) {
    throw new Error(
      `There are new commits since ${revisionName(state.pending.revision)} was generated ` +
        `(generated at ${state.pending.commit.slice(0, 7)}, HEAD is ${head.slice(0, 7)}).\n` +
        'Run "shipdiff" again and deliver the updated _shipdiff/ before running "shipdiff done".'
    );
  }

  const changes = getChangesSince(state.commit, root);
  const hasChanges = changes.added.length || changes.modified.length || changes.deleted.length || changes.renamed.length;
  if (!hasChanges) throw new Error('No changes found between the last handoff and HEAD.');

  const nextRevision = state.revision + 1;
  const nextRevisionName = revisionName(nextRevision);
  const now = new Date().toISOString();
  const currentBranch = getCurrentBranch(root);

  const historyEntry = {
    revision: nextRevision,
    revisionName: nextRevisionName,
    commit: head,
    branch: currentBranch,
    completedAt: now,
    type: 'revision',
    changes: {
      added: changes.added,
      modified: changes.modified,
      renamed: changes.renamed,
      deleted: changes.deleted,
    },
  };

  const next = {
    revision: nextRevision,
    commit: head,
    branch: currentBranch,
    completedAt: now,
    history: [...(state.history || []), historyEntry],
  };

  writeState(next, root);
  console.log(`\n${nextRevisionName} marked as completed.`);
  console.log(`Commit: ${head.slice(0, 7)}`);
  console.log(`Time:   ${next.completedAt}\n`);
}

module.exports = done;
