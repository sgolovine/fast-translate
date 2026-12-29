import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splitSentences } from './sentences.ts'

test('splits sentences and keeps line breaks', () => {
  assert.deepEqual(splitSentences(' Oi! Tudo bem?\n\nAté logo. ', 'pt'), [
    ['Oi!', 'Tudo bem?'],
    [],
    ['Até logo.'],
  ])
})

test('keeps a phrase without punctuation whole', () => {
  assert.deepEqual(splitSentences('see you later', 'en'), [['see you later']])
})
