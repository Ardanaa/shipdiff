const path = require('path');

const STATE_FILE_NAME = '.shipdiff-state.json';
const OUTPUT_DIR_NAME = '_shipdiff';
const REVISION_FILE_NAME = 'REVISION.txt';

function getPaths(root = process.cwd()) {
  return {
    root,
    stateFile: path.join(root, STATE_FILE_NAME),
    outputDir: path.join(root, OUTPUT_DIR_NAME),
    revisionFile: path.join(root, OUTPUT_DIR_NAME, REVISION_FILE_NAME),
    gitignore: path.join(root, '.gitignore'),
  };
}

module.exports = {
  STATE_FILE_NAME,
  OUTPUT_DIR_NAME,
  REVISION_FILE_NAME,
  getPaths,
};
