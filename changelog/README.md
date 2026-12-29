# Releases

Every merge to `main` that changes the app becomes a release. The deploy workflow works out the version with `pnpm release`, commits and tags it, then deploys. Nobody sets a version by hand.

There are two changelogs:

- **For users:** `public/releases.json`, made from the notes each PR adds here.
- **Technical:** `CHANGELOG.md`, made from the commit messages.

## Write the notes

A PR that changes the app adds one file, `changelog/pending/<branch>.md`, named after its branch without the `feat/` part. `pnpm release:check` fails without it.

```md
## New

- Copy a translation with one tap.

## Improved

- Translations appear faster.

## Fixed

- Long translations no longer lose their line breaks.
```

Use only the headings you need, with up to 5 notes of up to 100 characters, one line each. If users won't notice the change, the whole file is one line instead. A reason after a colon is optional:

```md
Internal: refactor of the worker.
```

Write for someone who uses the app and has never seen the code:

- Say what they can now do, or what no longer goes wrong. "Copy a translation with one tap", not "Add clipboard handler to TranslationCard".
- Use the names on the screen: Settings, Translation model.
- Compare with `main`, not with your last commit. A bug you made and fixed in the same PR is not a note.
- Leave out refactors, tests, tooling and docs. Mention speed only if a user would feel it.
- **New** is something they couldn't do before. **Improved** is something they could, now better. **Fixed** was broken.
- Put the most important note first. If later work on the branch changes what users get, update the file.

## How the version is picked

| Merged since the last release                       | Version                                                    |
| --------------------------------------------------- | ---------------------------------------------------------- |
| Any "New" note                                      | Minor: 0.4.2 to 0.5.0                                      |
| Any other change to the app, direct pushes included | Patch: 0.4.2 to 0.4.3                                      |
| Only docs, CI, tests or tooling                     | No release and no deploy; the commits go into the next one |
| The Deploy workflow run by hand with "major" ticked | Major: 0.4.2 to 1.0.0                                      |

"The app" is what `APP_PATHS` in `scripts/release/const.ts` lists, plus the dependencies.

If a deploy fails after its release was made, rerun it: the next push only deploys when it makes a release of its own.

`pnpm release --dry-run` prints the next release without writing anything. The last version is the newest `v*` tag, so fetch tags first. Without one, the first release counts up from `package.json`.

Merge PRs with a merge commit. A squash leaves the technical changelog one line per PR, and can bring back the notes of a stacked PR that were already released.
