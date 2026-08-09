# vaultport

`vaultport` checks an Obsidian or Markdown vault for portability and CI-breaking problems before a Git, Google Drive, or cross-platform move.

It is a local, deterministic CLI: it does not upload notes or call an AI service.

## Checks

- Broken Obsidian wiki links and Markdown links or embeds
- Case-insensitive filename collisions that work on one filesystem but fail on another
- Windows-incompatible path characters and overly long paths
- Ambiguous bare wiki links

## Quick start

v0.1 is available from source while npm distribution is prepared:

```sh
git clone https://github.com/kumpei17/vaultport.git
cd vaultport
npm ci
npm run build
node dist/cli.js check /path/to/vault
node dist/cli.js check /path/to/vault --format json
```

Exit code `1` means the report contains errors; `2` means invalid CLI input or an unreadable vault.

## CI

```sh
node /path/to/vaultport/dist/cli.js check . --format json
```

The npm package and a standalone GitHub Action are planned after the first source-release feedback cycle.

## Scope

v0.1 scans regular files and Markdown notes, ignoring `.git`, `.obsidian`, and `node_modules`. It recognizes common wiki-link and Markdown-link forms. It does not modify a vault; automatic repairs are deliberately out of scope.

## Development

```sh
npm ci
npm run typecheck
npm test
npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
