const fs = require('fs');
const { getPaths } = require('./constants');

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

module.exports = { readState, writeState, removeState };
