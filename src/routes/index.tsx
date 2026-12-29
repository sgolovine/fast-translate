import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Editor } from '../components/Editor'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ModelCard } from '../components/ModelCard'
import { SearchBar } from '../components/SearchBar'
import { TranslationCard } from '../components/TranslationCard'
import { SettingsIcon, TranslateIcon } from '../components/icons'
import { useApp } from '../lib/app-state'
import { searchHistory } from '../lib/search'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { status, modelError, busy, canTranslate, translate, ...app } = useApp()
  const { history } = app
  const [expandedId, setExpandedId] = useState<string>()
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  const shown = searching ? searchHistory(history ?? [], query.trim()) : history
  const list = useRef<HTMLDivElement>(null)
  const needsModel = status === 'missing' || status === 'downloading'
  // While the model is missing, its card shows the model's errors.
  const error = app.error || (needsModel ? '' : modelError)

  // Bring a new translation or the best match into view.
  const newestId = history?.[0]?.id
  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
  }, [newestId, query])

  async function submit() {
    if (!canTranslate) return false
    setQuery('') // Or the search could hide the new translation.
    return translate()
  }

  return (
    <main className="screen">
      <header>
        <div className="brand">
          <img src="/icon-192.png" alt="" width="36" height="36" />
          <h1>Fast Translate</h1>
        </div>
        <SearchBar query={query} onChange={setQuery} />
        <Link to="/settings" className="icon-button" aria-label="Settings">
          <SettingsIcon />
        </Link>
      </header>

      <div className="scroll" ref={list}>
        {needsModel && !searching && <ModelCard />}
        {!searching && history?.length === 0 && status === 'ready' && (
          <p className="empty">Your translations will appear here.</p>
        )}
        {searching && shown?.length === 0 && (
          <p className="empty" role="status">
            No translations found.
          </p>
        )}
        <ul
          className="history"
          aria-label="Translations"
          aria-live={searching ? 'off' : 'polite'}
        >
          {shown?.map((entry) => (
            <TranslationCard
              key={entry.id}
              entry={entry}
              expanded={entry.id === expandedId}
              onToggle={() => setExpandedId(entry.id === expandedId ? undefined : entry.id)}
            />
          ))}
        </ul>
      </div>

      <div className="composer">
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Editor error={error} onTranslate={submit} />
        <div className="controls">
          <LanguageSwitch />
          <button
            type="button"
            className="icon-button primary"
            aria-label={busy ? 'Translating…' : 'Translate'}
            disabled={!canTranslate}
            onClick={submit}
          >
            {busy ? <span className="spinner" /> : <TranslateIcon />}
          </button>
        </div>
      </div>
    </main>
  )
}
