const { version } = require('../package.json');
const init = require('./commands/init');
const generate = require('./commands/generate');
const status = require('./commands/status');
const done = require('./commands/done');
const reset = require('./commands/reset');
const log = require('./commands/log');

function help() {
  console.log(`
Usage:
  shipdiff init          Initialize tracking from the current commit
  shipdiff               Generate _shipdiff/ from changes since last completed handoff
  shipdiff status        Show current shipdiff status and pending changes
  shipdiff done          Mark the current commit as successfully handed off
  shipdiff log           Show history of all completed revisions (latest first)
  shipdiff log --summary Show cumulative net unique files changed across all revisions
  shipdiff reset         Reset tracking and use current commit as R00
                         (needs --yes once revisions have been completed)
  shipdiff --version     Show installed version
  shipdiff help          Show this help

Typical flow:
  git add .
  git commit -m "rev: client feedback"
  shipdiff
  # upload _shipdiff/ to FileZilla / FTP / destination
  # update the full source in Drive if your workflow requires it
  shipdiff done
`);
}

function assertOptions(args, allowed = []) {
  const unknown = args.find((arg) => !allowed.includes(arg));
  if (unknown === undefined) return;
  const kind = unknown.startsWith('-') ? 'Unknown option' : 'Unexpected argument';
  throw new Error(`${kind}: ${unknown}. Run "shipdiff help".`);
}

async function runCli(args) {
  const command = args[0];
  const rest = args.slice(1);

  switch (command) {
    case 'init':
      assertOptions(rest);
      return init();
    case 'status':
      assertOptions(rest);
      return status();
    case 'done':
      assertOptions(rest);
      return done();
    case 'reset':
      assertOptions(rest, ['--yes', '-y']);
      return reset(rest);
    case 'log':
    case 'history':
      assertOptions(rest, ['--summary', '-s']);
      return log(rest);
    case 'help':
    case '--help':
    case '-h':
      return help();
    case '--version':
    case '-v':
      console.log(`v${version}`);
      return;
    case undefined:
    case 'generate':
      assertOptions(rest);
      return generate();
    default:
      throw new Error(`Unknown command: ${command}. Run "shipdiff help".`);
  }
}

module.exports = { runCli };
