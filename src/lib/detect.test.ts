import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detectLanguage } from './detect.ts'

const detectsAll = (language: 'en' | 'pt' | undefined, texts: string[]) => {
  for (const text of texts) assert.equal(detectLanguage(text), language, text)
}

test('detects single words', () => {
  detectsAll('en', ['work', 'Work', 'dogs', 'fridge', 'the', "don't", 'don’t', 'taking'])
  detectsAll('pt', ['tomar', 'Tomar', 'cachorro', 'geladeira', 'não', 'saudade', 'obrigado'])
})

test('detects Portuguese without accents', () => {
  detectsAll('pt', ['voce', 'amanha', 'nao sei onde esta'])
})

test('detects sentences with words of the other language', () => {
  detectsAll('en', ['Where is the bathroom?', 'I love São Paulo', 'What time is it?\nIt is late.'])
  detectsAll('pt', ['Onde fica o banheiro?', 'Eu gosto de pizza', 'O show foi legal'])
})

test('guesses words that are not listed from their spelling', () => {
  detectsAll('en', ['thoughtfulness', 'worthwhile'])
  detectsAll('pt', ['desembrulhando', 'cafezinhos', 'inovações'])
})

test("doesn't pick a side without evidence", () => {
  detectsAll(undefined, ['', '  ', '123', '?!', 'hospital', 'banana'])
})
