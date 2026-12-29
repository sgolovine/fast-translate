import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_NOTES } from '../../src/lib/update/const.ts'
import {
  addSection,
  bumpFor,
  changelogSection,
  changesApp,
  isAppFile,
  nextVersion,
  parseCommits,
  parseNotes,
  setVersion,
} from './util.ts'

const PACKAGE = '{\n  "name": "app",\n  "version": "0.4.2",\n  "dependencies": {}\n}\n'

test('reads the notes under each heading', () => {
  const text = '## New\n- Filter.\n- Sort.\n\n## Fixed\n- It fits.\n'
  assert.deepEqual(parseNotes('a.md', text), {
    new: ['Filter.', 'Sort.'],
    improved: [],
    fixed: ['It fits.'],
  })
  assert.deepEqual(parseNotes('a.md', 'Internal\n'), NO_NOTES)
  assert.deepEqual(parseNotes('a.md', 'Internal: a refactor.\n'), NO_NOTES)
})

test('refuses notes that break the format, naming the file', () => {
  for (const text of [
    '',
    '## New\n',
    '## Added\n- Sorting.\n',
    '- Above any heading.\n',
    '## New\n- A note\n  that wraps.\n',
    'Internal\n## New\n- Sorting.\n',
    `## New\n- ${'a'.repeat(101)}\n`,
    `## New\n${'- Sorting.\n'.repeat(6)}`,
  ]) {
    assert.throws(() => parseNotes('a.md', text), /^Error: a\.md: /, JSON.stringify(text))
  }
})

test('knows which files are part of the app', () => {
  for (const path of [
    'src/routes/index.tsx',
    'public/_headers',
    'vite.config.ts',
    'scripts/build-sw.mjs',
  ])
    assert.equal(isAppFile(path), true, path)
  for (const path of [
    'src/lib/history.test.ts',
    'README.md',
    'e2e/ui.spec.ts',
    '.github/workflows/ci.yml',
    'public/releases.json',
  ])
    assert.equal(isAppFile(path), false, path)
})

test('counts package.json only when its dependencies change', () => {
  const script = PACKAGE.replace('"dependencies"', '"scripts": {},\n  "dependencies"')
  const dependency = PACKAGE.replace('{}', '{ "vaul": "1" }')
  assert.equal(changesApp(['package.json'], PACKAGE, script), false)
  assert.equal(changesApp(['package.json'], PACKAGE, dependency), true)
  assert.equal(changesApp(['pnpm-lock.yaml'], PACKAGE, PACKAGE), true)
})

test('picks the version', () => {
  const change = { major: false, notes: NO_NOTES, appChanged: true }
  assert.equal(bumpFor({ ...change, notes: { ...NO_NOTES, new: ['a'], fixed: ['b'] } }), 'minor')
  assert.equal(bumpFor({ ...change, notes: { ...NO_NOTES, fixed: ['b'] } }), 'patch')
  assert.equal(bumpFor(change), 'patch')
  assert.equal(bumpFor({ ...change, appChanged: false }), null)
  assert.equal(bumpFor({ ...change, major: true, appChanged: false }), 'major')
  assert.equal(nextVersion('0.4.9', 'patch'), '0.4.10')
  assert.equal(nextVersion('0.4.2', 'minor'), '0.5.0')
  assert.equal(nextVersion('0.4.2', 'major'), '1.0.0')
  assert.throws(() => nextVersion('0.4', 'patch'))
  assert.equal(setVersion(PACKAGE, '0.5.0'), PACKAGE.replace('0.4.2', '0.5.0'))
})

test('groups commits by type and leaves out release commits', () => {
  const commits = parseCommits(
    'a1\tfix(ui): fit\na2\tfeat!: slabs\na3\tchore(release): v0.4.2\na4\tMinor tweaks',
  )
  assert.equal(
    changelogSection('0.5.0', '2026-12-22', commits),
    [
      '## 0.5.0 (2026-12-22)\n',
      '### Features\n\n- feat!: slabs (a2)\n',
      '### Fixes\n\n- fix(ui): fit (a1)\n',
      '### Other\n\n- Minor tweaks (a4)\n',
    ].join('\n'),
  )
  assert.deepEqual(parseCommits(''), [])
})

test('puts the newest release first, under the introduction', () => {
  assert.equal(
    addSection('# Changelog\n\nIntro.\n\n## 0.1.0\n\nOld.\n', '## 0.2.0\n\n- New\n'),
    '# Changelog\n\nIntro.\n\n## 0.2.0\n\n- New\n\n## 0.1.0\n\nOld.\n',
  )
})
