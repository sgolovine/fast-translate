import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ModelCard } from '../components/ModelCard'
import { SettingsMenu } from '../components/SettingsMenu'
import { TranslationCard } from '../components/TranslationCard'
import { TranslateIcon } from '../components/icons'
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
      <h1 className="visually-hidden">Fast Translate</h1>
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
        <div className="composer">
          {/* The hidden copy of the text in ::after makes the box grow with it. */}
          <div className="grow" data-text={draft}>
            <textarea
              aria-label="Text to translate"
              placeholder={target === 'pt' ? 'Type in English' : 'Type in Portuguese'}
              rows={2}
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
          </div>
          <div className="controls">
            <SettingsMenu />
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
        </div>
      </form>
    </main>
  )
}
