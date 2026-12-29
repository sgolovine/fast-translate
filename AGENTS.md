# Agent instructions

## Releases

Merging to `main` makes a release: a script picks the version, writes both changelogs and deploys. Never edit the version in `package.json`, `CHANGELOG.md` or `public/releases.json` by hand.

Every PR that changes the app adds `changelog/pending/<branch>.md`, committed with the work. Read [`changelog/README.md`](changelog/README.md) before writing it. In short: say what users can now do, in one plain line each, under `## New`, `## Improved` or `## Fixed`; if they won't notice the change, the file just says `Internal`. "New" bumps the minor version, so keep it for things users couldn't do before.

Commit messages become the technical changelog, so use Conventional Commits with a subject that makes sense on its own ("feat(ui): copy a translation", not "feat: updates").

## Checks

```sh
pnpm release:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright test ui updates --project chromium
```

The Playwright tests reuse a server already on port 8788, so run `pnpm build` first.
