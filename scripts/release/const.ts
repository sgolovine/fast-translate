export const PENDING_DIR = 'changelog/pending'
export const CHANGELOG_FILE = 'CHANGELOG.md'
export const RELEASES_FILE = 'public/releases.json'

/** The whole file of a change people won't notice, with an optional reason after a colon. */
export const INTERNAL_NOTE = /^Internal(:.*)?$/

export const MAX_NOTE_LENGTH = 100
export const MAX_NOTES_PER_FILE = 5

/** The subject the deploy workflow gives its release commits. */
export const RELEASE_COMMIT = /^chore\(release\): v/

/** What ends up in the deployed site. package.json and the lockfile have rules of their own. */
export const APP_PATHS: readonly string[] = [
  'src/',
  'public/',
  'scripts/build-sw.mjs',
  'vite.config.ts',
]

/** The sections of the technical changelog, by Conventional Commit type. */
export const COMMIT_SECTIONS: readonly {
  readonly heading: string
  readonly types: readonly string[]
}[] = [
  { heading: 'Features', types: ['feat'] },
  { heading: 'Fixes', types: ['fix', 'revert'] },
  { heading: 'Performance', types: ['perf'] },
  { heading: 'Refactoring', types: ['refactor'] },
  { heading: 'Documentation', types: ['docs'] },
  { heading: 'Tests', types: ['test'] },
  { heading: 'Build and CI', types: ['build', 'ci'] },
  { heading: 'Chores', types: ['chore', 'style'] },
]

/** Where commits without a known type go. */
export const OTHER_HEADING = 'Other'
