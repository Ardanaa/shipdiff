const fs = require('fs');
const path = require('path');
const {
  getRepoRoot,
  assertCleanWorkingTree,
  getHead,
  getCurrentBranch,
  verifyCommit,
  isAncestorOfHead,
  getChangesSince,
  getCommitMessagesSince,
} = require('../git');
const { readState, writeState } = require('../state');
const {
  getPaths,
  OUTPUT_DIR_NAME,
  REVISION_FILE_NAME,
  FALLBACK_REVISION_FILE_NAME,
} = require('../constants');
const {
  revisionName,
  resetOutputDir,
  copyPreservingPath,
  flattenCopyTargets,
} = require('../utils');

function section(title, items) {
  return [
    `${title}:`,
    ...(items.length ? items.map((item) => `- ${item}`) : ['- None']),
    '',
  ];
}

function generate(cwd = process.cwd()) {
  const root = getRepoRoot(cwd);
  assertCleanWorkingTree(root);

  const state = readState(root);
  if (!state) throw new Error('Handoff is not initialized. Run "shipdiff init" first.');
  if (!verifyCommit(state.commit, root)) {
    throw new Error('Saved baseline commit no longer exists. Run "shipdiff reset".');
  }

  const head = getHead(root);
  const branch = getCurrentBranch(root);
  const nextRevision = state.revision + 1;
  const nextRevisionName = revisionName(nextRevision);
  const changes = getChangesSince(state.commit, root);
  const commits = getCommitMessagesSince(state.commit, root);

  const hasChanges =
    changes.added.length ||
    changes.modified.length ||
    changes.deleted.length ||
    changes.renamed.length;

  if (!hasChanges) {
    console.log(`\nNo changes since ${revisionName(state.revision)}. Nothing to hand off.\n`);
    return;
  }

  const copyTargets = flattenCopyTargets(changes);
  resetOutputDir(root);
  for (const file of copyTargets) copyPreservingPath(file, root);

  const renamedLines = changes.renamed.map(({ from, to }) => `${from} -> ${to}`);
  const lines = [
    `REVISION: ${nextRevisionName}`,
    `BRANCH: ${branch}`,
    `COMMIT: ${head}`,
    `PREVIOUS: ${revisionName(state.revision)} (${state.commit})`,
    '',
    ...section('ADDED', changes.added),
    ...section('MODIFIED', changes.modified),
    ...section('RENAMED', renamedLines),
    ...section('DELETED', changes.deleted),
    'COMMITS:',
    ...(commits.length ? commits.map((commit) => `- ${commit}`) : ['- None']),
    '',
    'NOTE:',
    '- Files listed under DELETED must be removed manually from the destination/server.',
  ];

  const revisionFileName = copyTargets.includes(REVISION_FILE_NAME)
    ? FALLBACK_REVISION_FILE_NAME
    : REVISION_FILE_NAME;
  fs.writeFileSync(path.join(getPaths(root).outputDir, revisionFileName), `${lines.join('\n')}\n`);

  // Remember exactly which commit this output was built from, so "done" can
  // refuse to mark commits that were never generated.
  writeState({ ...state, pending: { revision: nextRevision, commit: head } }, root);

  console.log(`\n${nextRevisionName} generated.`);
  console.log(`+ Added:    ${changes.added.length}`);
  console.log(`~ Modified: ${changes.modified.length}`);
  console.log(`> Renamed:  ${changes.renamed.length}`);
  console.log(`- Deleted:  ${changes.deleted.length}`);
  console.log(`\nOutput: ${OUTPUT_DIR_NAME}/ (summary in ${revisionFileName})`);

  if (!isAncestorOfHead(state.commit, root)) {
    console.log(
      `\nWarning: the last handoff (${state.commit.slice(0, 7)}) is not an ancestor of HEAD. ` +
        'You may be on a different branch or history was rewritten; review the file list before delivering.'
    );
  }

  if (changes.deleted.length) {
    console.log('\nWarning: delete these manually from FileZilla/server:');
    for (const file of changes.deleted) console.log(`- ${file}`);
  }

  if (changes.renamed.length) {
    console.log('\nRenamed files: upload the new path and remove the old path manually:');
    for (const item of changes.renamed) console.log(`- ${item.from} -> ${item.to}`);
  }

  console.log('\nAfter the upload/handoff is complete, run: shipdiff done\n');
}

module.exports = generate;
