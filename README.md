# vaultport

`vaultport` checks an Obsidian or Markdown vault for portability and CI-breaking problems before a Git, Google Drive, or cross-platform move.

It is a local, deterministic CLI: it does not upload notes or call an AI service.

## Checks

- Broken Obsidian wiki links and Markdown links or embeds
- Case-insensitive filename collisions that work on one filesystem but fail on another
- Windows-incompatible path characters and overly long paths
- Ambiguous bare wiki links

## Quick start

```sh
npx vaultport check /path/to/vault
npx vaultport check /path/to/vault --format json
```

Exit code `1` means the report contains errors; `2` means invalid CLI input or an unreadable vault.

## CI

```yaml
- run: npx vaultport check . --format json
```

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
