/**
 * Splits text into lines of sentences. OPUS-MT is trained on single sentences
 * and tends to drop content when given several at once.
 */
export function splitSentences(text: string, locale: string): string[][] {
  const segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' })
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) =>
      Array.from(segmenter.segment(line), (s) => s.segment.trim()).filter(Boolean),
    )
}
