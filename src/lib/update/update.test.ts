import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_NOTES } from './const.ts'
import { loadNews } from './news.ts'
import { offerFrom } from './snooze.ts'
import type { Release } from './types.ts'
import { compareVersions, isQuiet, newsOf, newsSince, nextDay } from './util.ts'

const release = (version: string, notes: Partial<Release['notes']> = {}): Release => ({
  version,
  date: '2026-12-22',
  notes: { ...NO_NOTES, ...notes },
})

test('compares versions by number, not by text', () => {
  assert.ok(compareVersions('0.10.0', '0.9.5') > 0)
  assert.ok(compareVersions('0.9.5', '1.0.0') < 0)
  assert.equal(compareVersions('0.4.2', '0.4.2'), 0)
})

test('gives one version with only its own notes', () => {
  const releases = [release('0.5.0', { new: ['Five.'] }), release('0.4.2', { new: ['Four.'] })]
  assert.deepEqual(newsOf(releases, '0.4.2'), {
    version: '0.4.2',
    notes: { ...NO_NOTES, new: ['Four.'] },
  })
  assert.equal(newsOf(releases, '0.4.1'), null)
  assert.equal(newsOf('<html>', '0.4.2'), null)
})

test('gathers every release the user skipped, newest first', () => {
  const releases = [
    release('0.6.0', { new: ['Six.'] }),
    release('0.5.1'),
    release('0.5.0', { new: ['Five.'], fixed: ['A fix.'] }),
    release('0.4.2', { new: ['Already there.'] }),
  ]
  assert.deepEqual(newsSince(releases, '0.4.2'), {
    version: '0.6.0',
    notes: { new: ['Six.', 'Five.'], improved: [], fixed: ['A fix.'] },
  })
  assert.equal(newsSince(releases, '0.4.2', '0.5.0')?.version, '0.5.0')
})

test('has no news from a list that is older or broken', () => {
  for (const releases of [
    [release('0.4.2')],
    { version: '0.5.0' },
    [{ version: '0.5.0' }],
    [release('next')],
  ])
    assert.equal(newsSince(releases, '0.4.2'), null)
})

test('has no news offline, on an error or for a page in place of the file', async () => {
  const good = async () => Response.json([release('0.5.0')])
  assert.equal((await loadNews('0.4.2', good))?.version, '0.5.0')
  for (const request of [
    async () => Promise.reject(new TypeError('Failed to fetch')),
    async () => new Response('', { status: 500 }),
    async () => new Response('<!doctype html>'),
  ])
    assert.equal(await loadNews('0.4.2', request), null)
})

test('waits for the user, for what they are doing and for the snooze', () => {
  const moment = { now: 10_000, lastInput: 8000, snoozedUntil: 0, visible: true, busy: false }
  assert.equal(isQuiet(moment), true)
  assert.equal(isQuiet({ ...moment, lastInput: 8001 }), false)
  assert.equal(isQuiet({ ...moment, busy: true }), false)
  assert.equal(isQuiet({ ...moment, visible: false }), false)
  assert.equal(isQuiet({ ...moment, snoozedUntil: 10_001 }), false)
})

test('puts off only the version "Later" was said to, until the next day', () => {
  const later = { version: '0.5.0', until: 5000 }
  assert.equal(offerFrom(null, { version: '0.5.0', notes: NO_NOTES }), 0)
  assert.equal(offerFrom(later, { version: '0.5.0', notes: NO_NOTES }), 5000)
  assert.equal(offerFrom(later, { version: '0.6.0', notes: NO_NOTES }), 0)
  assert.equal(offerFrom(later, null), 5000)
  assert.equal(nextDay(new Date(2026, 11, 31, 23, 59)), new Date(2027, 0, 1).getTime())
})
