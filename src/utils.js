const fs = require('fs');
const path = require('path');
const { getPaths, OUTPUT_DIR_NAME, STATE_FILE_NAME } = require('./constants');

function revisionName(number) {
  return `R${String(number).padStart(2, '0')}`;
}

function ensureIgnoreEntries(root = process.cwd()) {
  const { gitignore } = getPaths(root);
  const entries = [`${OUTPUT_DIR_NAME}/`, STATE_FILE_NAME];
  const current = fs.existsSync(gitignore) ? fs.readFileSync(gitignore, 'utf8') : '';
  const lines = current.split(/\r?\n/);
  const missing = entries.filter((entry) => !lines.includes(entry));

  if (!missing.length) return [];

  const prefix = current && !current.endsWith('\n') ? '\n' : '';
  fs.appendFileSync(gitignore, `${prefix}${missing.join('\n')}\n`);
  return missing;
}

function resetOutputDir(root = process.cwd()) {
  const { outputDir } = getPaths(root);
  if (fs.existsSync(outputDir)) fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  return outputDir;
}

function copyPreservingPath(relativeFile, root = process.cwd()) {
  const { outputDir } = getPaths(root);
  const source = path.join(root, relativeFile);
  const destination = path.join(outputDir, relativeFile);

  if (!fs.existsSync(source)) return false;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  return true;
}

function removeOutputDir(root = process.cwd()) {
  const { outputDir } = getPaths(root);
  if (fs.existsSync(outputDir)) fs.rmSync(outputDir, { recursive: true, force: true });
}

function flattenCopyTargets(changes) {
  return [
    ...changes.added,
    ...changes.modified,
    ...changes.renamed.map((item) => item.to),
  ];
}

module.exports = {
  revisionName,
  ensureIgnoreEntries,
  resetOutputDir,
  copyPreservingPath,
  removeOutputDir,
  flattenCopyTargets,
};
