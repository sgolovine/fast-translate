import type { Language } from './models'

export type Entry = {
  id: string
  en: string
  pt: string
  /** The language it was translated to. Entries from before 0.4 don't have it. */
  to?: Language
}

const KEY = 'history'
const LIMIT = 200

export function addEntry(history: Entry[], entry: Entry): Entry[] {
  return [entry, ...history].slice(0, LIMIT)
}

export function parseHistory(raw: string | null): Entry[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) ? value.filter(isEntry) : []
  } catch {
    return []
  }
}

function isEntry(value: any): value is Entry {
  return (
    typeof value?.id === 'string' && typeof value.en === 'string' && typeof value.pt === 'string'
  )
}

export function loadHistory() {
  return parseHistory(localStorage.getItem(KEY))
}

export function saveHistory(history: Entry[]) {
  localStorage.setItem(KEY, JSON.stringify(history))
}
