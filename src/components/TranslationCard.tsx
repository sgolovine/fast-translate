import { useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/app-state'
import type { Entry } from '../lib/history'

type Props = { entry: Entry; expanded: boolean; onToggle: () => void }

export function TranslationCard({ entry, expanded, onToggle }: Props) {
  const { deleteEntry, setError } = useApp()
  const [copied, setCopied] = useState(false)
  const target = entry.to ?? 'pt'
  const row = useRef<HTMLLIElement>(null)
  const [swiped, setSwiped] = useState(false)
  const other = target === 'en' ? 'pt' : 'en'
  const langOf = (language: 'en' | 'pt') => (language === 'pt' ? 'pt-BR' : 'en')

  const unswipe = () => row.current?.scrollTo({ left: 0 })

  // Touching anything else puts a swiped card back.
  useEffect(() => {
    if (!swiped) return
    const touched = (e: PointerEvent) => {
      if (!row.current?.contains(e.target as Node)) unswipe()
    }
    document.addEventListener('pointerdown', touched)
    return () => document.removeEventListener('pointerdown', touched)
  }, [swiped])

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
    <li
      className="swipe-row"
      ref={row}
      tabIndex={-1}
      onScroll={(e) => setSwiped(e.currentTarget.scrollLeft > 0)}
    >
      <div className="card">
        <button className="card-text" aria-expanded={expanded} onClick={swiped ? unswipe : onToggle}>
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
      </div>
      <button className="swipe-delete" inert={!swiped} onClick={() => deleteEntry(entry.id)}>
        Delete
      </button>
    </li>
  )
}
