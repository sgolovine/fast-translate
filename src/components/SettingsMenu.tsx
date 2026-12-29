import { useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/app-state'
import { checkForUpdate } from '../lib/update/check.ts'
import { APP_VERSION } from '../lib/update/const.ts'
import { loadNotes } from '../lib/update/news.ts'
import type { UpdateNews } from '../lib/update/types.ts'
import { SettingsIcon } from './icons'
import { UpdateSheet } from './UpdateSheet'
import { useOfferUpdate, useWorking } from './Updates'

const NOTES_FAILED = "Couldn't load the notes. Check your connection and try again."
const CHECK_FAILED = "Couldn't check for updates. Check your connection and try again."

/** The settings button, and the menu it opens above the composer. */
export function SettingsMenu() {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [news, setNews] = useState<UpdateNews | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)

  function close() {
    setOpen(false)
    button.current?.focus()
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className="icon-button"
        aria-label="Settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <SettingsIcon />
      </button>
      {open && (
        <>
          {/* Takes the tap that closes the menu, so it doesn't also press what is below. */}
          <div className="menu-backdrop" onClick={close} />
          <Menu
            onClose={close}
            onNotes={(loaded) => {
              close()
              setNews(loaded)
              setNotesOpen(true)
            }}
          />
        </>
      )}
      <UpdateSheet
        open={notesOpen}
        current={APP_VERSION}
        news={news}
        onClose={() => setNotesOpen(false)}
      />
    </>
  )
}

function Menu({ onClose, onNotes }: { onClose(): void; onNotes(news: UpdateNews): void }) {
  const { status, busy, clearModel } = useApp()
  const offerUpdate = useOfferUpdate()
  const working = useWorking()
  const panel = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState<'check' | 'notes'>()
  const [current, setCurrent] = useState(false)
  const [error, setError] = useState('')
  // Neither sheet may open once the user has closed the menu.
  const closed = useRef(false)
  useEffect(() => {
    closed.current = false
    panel.current?.focus()
    return () => {
      closed.current = true
    }
  }, [])

  function start(what: 'check' | 'notes') {
    setLoading(what)
    setCurrent(false)
    setError('')
  }

  async function check() {
    start('check')
    const found = await checkForUpdate()
    if (closed.current) return
    setLoading(undefined)
    setCurrent(found === 'current')
    if (found === 'failed') setError(CHECK_FAILED)
    if (found === 'ready') {
      onClose()
      offerUpdate()
    }
  }

  async function showNotes() {
    start('notes')
    const loaded = await loadNotes()
    if (closed.current) return
    setLoading(undefined)
    if (loaded) onNotes(loaded)
    else setError(NOTES_FAILED)
  }

  return (
    <div
      ref={panel}
      className="menu"
      role="dialog"
      aria-label="Settings"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      onBlur={(e) => {
        // Tabbing out closes it. A disabled button or a tap elsewhere has no new target.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onClose()
      }}
    >
      <div className="menu-info">
        <p>
          Version {APP_VERSION} ({__APP_COMMIT__})
        </p>
        <ModelState />
        <p role="status">{current && "You're up to date."}</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <button type="button" onClick={showNotes} disabled={loading !== undefined}>
        What's new
      </button>
      {/* An update ends in a reload, which would cut off a download or translation. */}
      <button type="button" onClick={check} disabled={loading !== undefined || working}>
        {loading === 'check' ? 'Checking…' : 'Check for update'}
      </button>
      {status === 'ready' && (
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={() => {
            if (!confirm('Clear the downloaded model? You need it to translate.')) return
            onClose()
            clearModel()
          }}
        >
          Clear model
        </button>
      )}
    </div>
  )
}

function ModelState() {
  const { status, progress, offlineReady } = useApp()
  if (status === 'checking') return null
  if (status === 'missing') return <p>Translation model not downloaded</p>
  if (status === 'downloading') return <p>Downloading model… {Math.round(progress * 100)}%</p>
  return <p>{offlineReady ? 'Model downloaded, ready offline' : 'Model downloaded'}</p>
}
