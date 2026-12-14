const { getRepoRoot, verifyCommit, getChangesSince } = require('../git');
const { readState } = require('../state');
const { revisionName } = require('../utils');

function formatDate(isoString) {
  if (!isoString) return 'N/A';
  try {
    const d = new Date(isoString);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return isoString;
  }
}

function printSection(title, items) {
  console.log(`\n${title} (${items.length}):`);
  if (!items.length) {
    console.log('  - None');
  } else {
    for (const item of items) console.log(`  - ${item}`);
  }
}

function showSummary(state, root) {
  const initialCommit = (state.history && state.history[0] && state.history[0].commit) || state.commit;
  // Compare against the last completed handoff, not HEAD: commits that have
  // not been handed off yet are not part of any revision.
  const changes = getChangesSince(initialCommit, root, state.commit);

  console.log(`\n======================================================`);
  console.log(`Shipdiff Cumulative Summary (${revisionName(0)} -> ${revisionName(state.revision)})`);
  console.log(`======================================================`);
  console.log(`Baseline Commit: ${initialCommit.slice(0, 7)}`);
  console.log(`Last Handoff:    ${state.commit.slice(0, 7)}`);

  printSection('+ ADDED', changes.added);
  printSection('~ MODIFIED', changes.modified);
  printSection('> RENAMED', changes.renamed.map((r) => `${r.from} -> ${r.to}`));
  printSection('- DELETED', changes.deleted);
  console.log('');
}

function log(args = [], cwd = process.cwd()) {
  const root = getRepoRoot(cwd);

  const state = readState(root);
  if (!state) throw new Error('Handoff is not initialized. Run "shipdiff init" first.');
  if (!verifyCommit(state.commit, root)) {
    throw new Error('Saved baseline commit no longer exists. Run "shipdiff reset".');
  }

  const isSummary = args.includes('--summary') || args.includes('-s');
  if (isSummary) {
    return showSummary(state, root);
  }

  const history = Array.isArray(state.history) && state.history.length > 0
    ? state.history
    : [
        {
          revision: state.revision,
          revisionName: revisionName(state.revision),
          commit: state.commit,
          branch: state.branch,
          completedAt: state.completedAt,
          type: state.revision === 0 ? 'baseline' : 'revision',
        },
      ];

  console.log('\n======================================================');
  console.log('Shipdiff Revision History (Latest First)');
  console.log('======================================================\n');

  const reversedHistory = [...history].reverse();

  for (const entry of reversedHistory) {
    const isLatest = entry.revision === state.revision;
    const badge = isLatest ? ' (Current Baseline)' : entry.type === 'baseline' ? ' (Initial Baseline)' : '';
    console.log(`${entry.revisionName || revisionName(entry.revision)}${badge}`);
    console.log(`  Commit:  ${entry.commit ? entry.commit.slice(0, 7) : 'N/A'}`);
    console.log(`  Branch:  ${entry.branch || 'N/A'}`);
    console.log(`  Date:    ${formatDate(entry.completedAt)}`);

    if (entry.changes) {
      const addedCount = entry.changes.added ? entry.changes.added.length : 0;
      const modCount = entry.changes.modified ? entry.changes.modified.length : 0;
      const renCount = entry.changes.renamed ? entry.changes.renamed.length : 0;
      const delCount = entry.changes.deleted ? entry.changes.deleted.length : 0;
      console.log(`  Changes: +${addedCount} added, ~${modCount} modified, >${renCount} renamed, -${delCount} deleted`);
    }
    console.log('');
  }
}

module.exports = log;
