/**
 * Turns what was merged since the last release into the next one:
 *
 *   pnpm release [--major] [--dry-run]
 *
 * It works out the version, moves the notes in changelog/pending into
 * public/releases.json (what people read), adds the commits to CHANGELOG.md
 * and sets the version in package.json. Only the version goes to stdout, or
 * nothing when no release is due. The deploy workflow runs it, then commits,
 * tags and pushes. See changelog/README.md.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import type { Release } from '../../src/lib/update/types.ts'
import { mergeNotes } from '../../src/lib/update/util.ts'
import { CHANGELOG_FILE, RELEASES_FILE } from './const.ts'
import { appChanged, git, readPending } from './repo.ts'
import {
  addSection,
  bumpFor,
  changelogSection,
  nextVersion,
  parseCommits,
  setVersion,
} from './util.ts'

const { values } = parseArgs({
  options: {
    major: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
})

/** The newest release's tag; `null` before the first release, which counts up from package.json. */
function lastTag(): string | null {
  if (git('tag', '--list', 'v[0-9]*', '--merged', 'HEAD') === '') return null
  return git('describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*')
}

function release(): void {
  const tag = lastTag()
  const pending = readPending()
  const notes = mergeNotes(pending.map((file) => file.notes))
  const bump = bumpFor({ major: values.major, notes, appChanged: !tag || appChanged(tag, 'HEAD') })
  if (!bump) {
    console.error(`release: nothing to release since ${tag}`)
    return
  }

  const packageJson = readFileSync('package.json', 'utf8')
  const version = nextVersion(tag?.slice(1) ?? JSON.parse(packageJson).version, bump)
  // the commit's date, so a rerun on the same commit writes the same files
  const date = git('log', '-1', '--format=%cs')
  const commits = parseCommits(
    git('log', '--no-merges', '--format=%h%x09%s', tag ? `${tag}..HEAD` : 'HEAD'),
  )
  const section = changelogSection(version, date, commits)
  const entry: Release = { version, date, notes }
  if (values['dry-run']) {
    console.error(`${section}\n${JSON.stringify(entry, null, 2)}`)
    console.log(version)
    return
  }

  const releases: Release[] = JSON.parse(readFileSync(RELEASES_FILE, 'utf8'))
  writeFileSync(RELEASES_FILE, JSON.stringify([entry, ...releases], null, 2) + '\n')
  writeFileSync(CHANGELOG_FILE, addSection(readFileSync(CHANGELOG_FILE, 'utf8'), section))
  writeFileSync('package.json', setVersion(packageJson, version))
  for (const { path } of pending) rmSync(path)
  console.log(version)
}

release()
