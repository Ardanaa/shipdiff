const path = require('path');

const STATE_FILE_NAME = '.shipdiff-state.json';
const OUTPUT_DIR_NAME = '_shipdiff';
const REVISION_FILE_NAME = 'REVISION.txt';
// Used instead when the project ships its own REVISION.txt at the root.
const FALLBACK_REVISION_FILE_NAME = 'SHIPDIFF-REVISION.txt';

function getPaths(root = process.cwd()) {
  return {
    root,
    stateFile: path.join(root, STATE_FILE_NAME),
    outputDir: path.join(root, OUTPUT_DIR_NAME),
    gitignore: path.join(root, '.gitignore'),
  };
}

module.exports = {
  STATE_FILE_NAME,
  OUTPUT_DIR_NAME,
  REVISION_FILE_NAME,
  FALLBACK_REVISION_FILE_NAME,
  getPaths,
};
