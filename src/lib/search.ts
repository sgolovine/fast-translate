import fuzzysort from 'fuzzysort'
import type { Entry } from './history'

const keys = ['en', 'pt']

/** The entries matching `query` in either language, best first. */
export function searchHistory(history: Entry[], query: string): Entry[] {
  const good = fuzzysort.go(query, history, { keys, limit: 0 })
  // Missing letters score as low as chance matches, so show those only when nothing else fits.
  const found = good.length > 0 ? good : fuzzysort.go(query, history, { keys, threshold: 0.2 })
  return found.map((result) => result.obj)
}
