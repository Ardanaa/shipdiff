# Shipdiff

**Know what changed. Ship only what matters.**

Shipdiff is a tiny, local-first Git CLI that prepares the files changed since your last completed handoff.

It is designed for workflows where development happens in Git, but delivery still happens through FTP/FileZilla, SFTP, shared drives, hosting file managers, vendors, clients, or other manual processes.

```text
Git commits
    |
    v
 shipdiff
    |
    +-- added
    +-- modified
    +-- renamed
    +-- deleted
    |
    v
_shipdiff/
    |
    v
FTP / SFTP / Drive / Client / Vendor
```

## Why?

Git already knows what changed. The annoying part in a manual handoff is remembering which files need to be uploaded, replaced, or removed.

Shipdiff turns that Git history into a ready-to-deliver folder while preserving the original directory structure.

## Install

```bash
npm install -g shipdiff
```

Requirements:

- Node.js 18+
- Git
- a Git repository

Shipdiff has no runtime dependencies.

## Quick start

Initialize Shipdiff inside an existing Git repository:

```bash
shipdiff init
```

Your current commit becomes `R00`, the baseline.

Work and commit normally:

```bash
git add .
git commit -m "Update homepage"
```

Prepare the next handoff:

```bash
shipdiff
```

Example output:

```text
R01 generated.
+ Added:    1
~ Modified: 2
> Renamed:  0
- Deleted:  1

Output: _shipdiff/ (summary in REVISION.txt)

Warning: delete these manually from FileZilla/server:
- assets/images/old-banner.webp

After the upload/handoff is complete, run: shipdiff done
```

The full file list is written to `_shipdiff/REVISION.txt`.

The generated directory preserves your project structure:

```text
_shipdiff/
├── index.html
├── assets/
│   ├── css/
│   │   └── home.css
│   └── images/
│       └── new-banner.webp
└── REVISION.txt
```

Upload or deliver the files however your workflow requires. Shipdiff never uploads anything itself.

After the files have actually been delivered:

```bash
shipdiff done
```

That commit becomes the baseline for the next revision.

`shipdiff done` only completes what was actually generated. If you commit again after running `shipdiff`, it stops and asks you to run `shipdiff` again, so a commit can never be marked as delivered without having been in `_shipdiff/`.

## Commands

| Command | What it does |
| --- | --- |
| `shipdiff init` | Initialize tracking and use the current commit as `R00` |
| `shipdiff` | Generate the next handoff from changes since the last completed revision |
| `shipdiff status` | Show the last completed revision and pending changes |
| `shipdiff done` | Mark the generated revision as delivered (refuses if HEAD moved since it was generated) |
| `shipdiff log` | Show history of all completed revisions (latest first) |
| `shipdiff log --summary` | Show cumulative net unique files changed across all completed revisions |
| `shipdiff reset` | Reset tracking and use the current commit as a new baseline (requires `--yes` once revisions have been completed, because it discards their history) |
| `shipdiff --help` | Show CLI help |
| `shipdiff --version` | Show the installed version |

Commands can be run from any directory inside the repository.

## What gets detected?

Shipdiff uses Git to detect:

- added files
- modified files
- renamed files
- deleted files

Replacing an image while keeping the same filename is still detected as a modification.

```text
MODIFIED:
- assets/images/hero.jpg
```

Deleted files cannot be copied into `_shipdiff/`, so Shipdiff lists them in the terminal and in `REVISION.txt` so you know what must be removed from the destination.

If your project has its own `REVISION.txt` at the root, the summary is written to `SHIPDIFF-REVISION.txt` instead so your file is not overwritten.

If the last handoff is not an ancestor of the current commit (for example after switching branches or rewriting history), Shipdiff prints a warning so you can review the file list before delivering.

## Clean working tree

Shipdiff requires changes to be committed before generating a handoff.

This is intentional: the Git commit, generated handoff, and delivered source should all describe the same version.

## Local state

Shipdiff creates two local artifacts:

```text
.shipdiff-state.json
_shipdiff/
```

`shipdiff init` adds them to `.gitignore`.

The state file remembers the last completed revision and commit. `_shipdiff/` is temporary output and is recreated when a new handoff is generated.

## Safety

Shipdiff is deliberately local-first and narrow in scope.

It does **not**:

- upload files
- connect to FTP or SFTP
- access external APIs
- push to Git remotes
- modify Git history
- run deployment commands
- delete application source files

It reads Git metadata, copies changed files into `_shipdiff/`, and maintains its local state file.

## Typical use cases

- manual FTP / FileZilla deployments
- frontend-to-backend handoffs
- agency and client revision workflows
- legacy deployment environments
- shared-drive deliveries
- vendor handoffs

## Philosophy

Shipdiff does not replace Git.

It bridges the gap between **Git-based development** and **manual delivery**.

> Git knows what changed. Shipdiff makes it shippable.

## License

MIT
