import { useState } from 'react'
import { useApp } from '../lib/app-state'
import type { Entry } from '../lib/history'

type Props = { entry: Entry; expanded: boolean; onToggle: () => void }

export function TranslationCard({ entry, expanded, onToggle }: Props) {
  const { deleteEntry, setError } = useApp()
  const [copied, setCopied] = useState(false)
  const target = entry.to ?? 'pt'
  const other = target === 'en' ? 'pt' : 'en'
  const langOf = (language: 'en' | 'pt') => (language === 'pt' ? 'pt-BR' : 'en')

  async function copy() {
    try {
      await navigator.clipboard.writeText(entry[target])
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setError("The text couldn't be copied.")
    }
  }

  return (
    <li className="card">
      <button className="card-text" aria-expanded={expanded} onClick={onToggle}>
        <span className="other" lang={langOf(other)}>
          {entry[other]}
        </span>
        <span className="selected" lang={langOf(target)}>
          {entry[target]}
        </span>
      </button>
      {expanded && (
        <div className="card-actions">
          <button onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          <button className="danger" onClick={() => deleteEntry(entry.id)}>
            Delete
          </button>
        </div>
      )}
    </li>
  )
}
