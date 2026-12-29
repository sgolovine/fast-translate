import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ModelCard } from '../components/ModelCard'
import { TranslationCard } from '../components/TranslationCard'
import { SettingsIcon, TranslateIcon } from '../components/icons'
import { useApp } from '../lib/app-state'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { status, modelError, target, draft, setDraft, busy, canTranslate, translate, ...app } =
    useApp()
  const { history } = app
  const [expandedId, setExpandedId] = useState<string>()
  const list = useRef<HTMLDivElement>(null)
  const needsModel = status === 'missing' || status === 'downloading'
  // While the model is missing, its card shows the model's errors.
  const error = app.error || (needsModel ? '' : modelError)

  // Bring a new translation into view.
  const newestId = history?.[0]?.id
  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
  }, [newestId])

  return (
    <main className="screen">
      <header>
        <h1 className="visually-hidden">Fast Translate</h1>
        <Link to="/settings" className="icon-button" aria-label="Settings">
          <SettingsIcon />
        </Link>
      </header>

      <div className="scroll" ref={list}>
        {needsModel && <ModelCard />}
        {history?.length === 0 && status === 'ready' && (
          <p className="empty">Your translations will appear here.</p>
        )}
        <ul className="history" aria-label="Translations" aria-live="polite">
          {history?.map((entry) => (
            <TranslationCard
              key={entry.id}
              entry={entry}
              expanded={entry.id === expandedId}
              onToggle={() => setExpandedId(entry.id === expandedId ? undefined : entry.id)}
            />
          ))}
        </ul>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          translate()
        }}
      >
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <textarea
          aria-label="Text to translate"
          placeholder={target === 'pt' ? 'Type in English' : 'Type in Portuguese'}
          rows={3}
          value={draft}
          readOnly={busy}
          lang={target === 'pt' ? 'en' : 'pt-BR'}
          enterKeyHint="go"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              translate()
            }
          }}
        />
        <div className="controls">
          <LanguageSwitch />
          <button
            type="submit"
            className="icon-button primary"
            aria-label={busy ? 'Translating…' : 'Translate'}
            disabled={!canTranslate}
          >
            {busy ? <span className="spinner" /> : <TranslateIcon />}
          </button>
        </div>
      </form>
    </main>
  )
}
