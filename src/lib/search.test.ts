import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchHistory } from './search.ts'

const history = [
  { id: 'morning', en: 'Good morning', pt: 'Bom dia' },
  { id: 'station', en: 'Where is the train station?', pt: 'Onde fica a estação de trem?' },
  { id: 'coffee', en: 'A coffee and a sandwich, please.', pt: 'Um café e um sanduíche, por favor.' },
]
const search = (query: string) => searchHistory(history, query).map((entry) => entry.id)

test('finds words in both languages', () => {
  assert.deepEqual(search('morning'), ['morning'])
  assert.deepEqual(search('bom'), ['morning'])
  assert.deepEqual(search('trem onde'), ['station'])
})

test('ignores case and accents', () => {
  assert.deepEqual(search('ESTACAO'), ['station'])
  assert.deepEqual(search('café'), ['coffee'])
  assert.deepEqual(search('cafe'), ['coffee'])
})

test('forgives missing letters', () => {
  assert.equal(search('sandwch')[0], 'coffee')
  assert.equal(search('gd mrng')[0], 'morning')
})

test('finds nothing for unrelated text', () => {
  assert.deepEqual(search('xyz'), [])
})
