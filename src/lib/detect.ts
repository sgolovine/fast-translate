import type { Language } from './models'
import { EN, PT, SHARED } from './words.ts'

const withoutAccents = (word: string) => word.normalize('NFD').replace(/\p{M}/gu, '')

/** Runs of three letters, with the word's start and end marked. */
function trigrams(word: string) {
  const marked = `^${withoutAccents(word)}$`
  return Array.from({ length: marked.length - 2 }, (_, i) => marked.slice(i, i + 3))
}

/** Positive numbers lean Portuguese, negative ones English. */
function buildLeanings() {
  const words = new Map<string, number>()
  for (const word of SHARED.split(' ')) words.set(word, 0)
  for (const word of EN.split(' ')) words.set(word, -3)
  const portuguese = PT.split(' ')
  for (const word of portuguese) words.set(word, 3)
  // People often leave accents out: "voce", "amanha".
  for (const word of portuguese) {
    const plain = withoutAccents(word)
    if (!words.has(plain)) words.set(plain, 3)
  }

  const counts = new Map<string, { en: number; pt: number }>()
  for (const [word, leaning] of words) {
    if (leaning === 0) continue
    for (const trigram of trigrams(word)) {
      const count = counts.get(trigram) ?? { en: 0.5, pt: 0.5 }
      count[leaning > 0 ? 'pt' : 'en']++
      counts.set(trigram, count)
    }
  }
  return { words, counts }
}

// Built on first use, to keep the launch fast.
let leanings: ReturnType<typeof buildLeanings> | undefined

function leaningOf(word: string) {
  leanings ??= buildLeanings()
  const known = leanings.words.get(word)
  if (known !== undefined) return known
  if (/^\p{L}{2,}'\p{L}+$/u.test(word)) return -3 // "don't", "it's"
  if (/[ãõç]/.test(word)) return 3
  // Guess an unknown word from its spelling, with less say than a known one.
  let guess = 0
  for (const trigram of trigrams(word)) {
    const count = leanings.counts.get(trigram)
    if (count) guess += Math.log(count.pt / count.en)
  }
  return Math.max(-2, Math.min(2, guess))
}

/** The language `text` is written in, or undefined when it could be either. */
export function detectLanguage(text: string): Language | undefined {
  const words = text.normalize('NFC').toLowerCase().replaceAll('’', "'").match(/\p{L}+(?:'\p{L}+)*/gu)
  const leaning = (words ?? []).reduce((sum, word) => sum + leaningOf(word), 0)
  if (Math.abs(leaning) < 0.7) return undefined
  return leaning > 0 ? 'pt' : 'en'
}
