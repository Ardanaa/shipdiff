#!/usr/bin/env node

const { runCli } = require('../src');

runCli(process.argv.slice(2)).catch((error) => {
  console.error(`\nError: ${error.message}\n`);
  process.exitCode = 1;
});
