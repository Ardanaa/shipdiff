const fs = require('fs');
const { getPaths } = require('./constants');
const { revisionName } = require('./utils');

function readState(root = process.cwd()) {
  const { stateFile } = getPaths(root);
  if (!fs.existsSync(stateFile)) return null;

  try {
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (!Number.isInteger(state.revision) || !state.commit) {
      throw new Error();
    }
    if (!Array.isArray(state.history)) {
      state.history = [];
    }
    return state;
  } catch {
    throw new Error('Invalid .shipdiff-state.json. Run "shipdiff reset" to rebuild it.');
  }
}

function writeState(state, root = process.cwd()) {
  const { stateFile } = getPaths(root);
  fs.writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);
}

function removeState(root = process.cwd()) {
  const { stateFile } = getPaths(root);
  if (fs.existsSync(stateFile)) fs.rmSync(stateFile, { force: true });
}

// Fresh state with `commit` as R00 and no completed revisions.
function createBaselineState(commit, branch) {
  const now = new Date().toISOString();
  return {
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
  };
}

module.exports = { readState, writeState, removeState, createBaselineState };
