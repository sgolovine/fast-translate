import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { ModelCard } from '../components/ModelCard'
import { UpdateSheet } from '../components/UpdateSheet'
import { useOfferUpdate, useWorking } from '../components/Updates'
import { BackIcon } from '../components/icons'
import { useApp } from '../lib/app-state'
import { checkForUpdate } from '../lib/update/check.ts'
import { APP_VERSION } from '../lib/update/const.ts'
import { loadNotes } from '../lib/update/news.ts'
import type { UpdateNews } from '../lib/update/types.ts'

export const Route = createFileRoute('/settings')({ component: Settings })

function Settings() {
  return (
    <main className="screen">
      <header>
        <Link to="/" className="icon-button" aria-label="Back">
          <BackIcon />
        </Link>
        <h1>Settings</h1>
      </header>
      <div className="scroll">
        <Info />
        <Model />
      </div>
    </main>
  )
}

const NOTES_FAILED = "Couldn't load the notes. Check your connection and try again."
const CHECK_FAILED = "Couldn't check for updates. Check your connection and try again."

function Info() {
  const offerUpdate = useOfferUpdate()
  const working = useWorking()
  const [loading, setLoading] = useState<'check' | 'notes'>()
  const [current, setCurrent] = useState(false)
  const [error, setError] = useState('')
  const [news, setNews] = useState<UpdateNews | null>(null)
  const [open, setOpen] = useState(false)
  // Neither sheet may open over a page the user has moved on to.
  const left = useRef(false)
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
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
    if (left.current) return
    setLoading(undefined)
    setCurrent(found === 'current')
    if (found === 'failed') setError(CHECK_FAILED)
    if (found === 'ready') offerUpdate()
  }

  async function showNotes() {
    start('notes')
    const loaded = await loadNotes()
    if (left.current) return
    setLoading(undefined)
    if (!loaded) return setError(NOTES_FAILED)
    setNews(loaded)
    setOpen(true)
  }

  return (
    <section className="card" aria-labelledby="info">
      <h2 id="info">Info</h2>
      <p>
        Version {APP_VERSION} ({__APP_COMMIT__})
      </p>
      <p role="status">{current && "You're up to date."}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="buttons">
        <button onClick={showNotes} disabled={loading !== undefined}>
          What's new
        </button>
        {/* An update ends in a reload, which would cut off a download or translation. */}
        <button onClick={check} disabled={loading !== undefined || working}>
          {loading === 'check' ? 'Checking…' : 'Check for update'}
        </button>
      </div>
      <UpdateSheet open={open} current={APP_VERSION} news={news} onClose={() => setOpen(false)} />
    </section>
  )
}

function Model() {
  const { status, modelError, offlineReady, clearModel, busy } = useApp()
  if (status === 'missing' || status === 'downloading') return <ModelCard />
  return (
    <section className="card" aria-labelledby="model">
      <h2 id="model">Translation model</h2>
      {status === 'checking' ? (
        <p>Checking…</p>
      ) : (
        <>
          <p>{offlineReady ? 'Downloaded, ready offline' : 'Downloaded'}</p>
          {modelError && (
            <p className="error" role="alert">
              {modelError}
            </p>
          )}
          <button
            className="danger"
            disabled={busy}
            onClick={() => {
              if (confirm('Clear the downloaded model? You need it to translate.')) clearModel()
            }}
          >
            Clear model
          </button>
        </>
      )}
    </section>
  )
}
