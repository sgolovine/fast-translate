import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addEntry, parseHistory, type Entry } from './history.ts'

const entry = (id: string): Entry => ({ id, en: `en ${id}`, pt: `pt ${id}` })

test('puts new entries first', () => {
  assert.deepEqual(addEntry([entry('a')], entry('b')), [entry('b'), entry('a')])
})

test('drops the oldest entries past the limit', () => {
  let history: Entry[] = []
  for (let i = 0; i < 205; i++) history = addEntry(history, entry(String(i)))
  assert.equal(history.length, 200)
  assert.equal(history[0].id, '204')
  assert.equal(history[199].id, '5')
})

test('reads saved history and ignores unusable data', () => {
  assert.deepEqual(parseHistory(JSON.stringify([entry('a')])), [entry('a')])
  assert.deepEqual(parseHistory(JSON.stringify([null, { id: 'x' }, entry('a')])), [entry('a')])
  assert.deepEqual(parseHistory(null), [])
  assert.deepEqual(parseHistory('{not json'), [])
  assert.deepEqual(parseHistory('{}'), [])
})
