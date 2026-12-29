import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ModelCard } from '../components/ModelCard'
import { BackIcon } from '../components/icons'
import { useApp } from '../lib/app-state'
import { checkForUpdate, restartToUpdate } from '../lib/updates'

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

type Update = 'idle' | 'checking' | 'current' | 'available' | 'restarting'

function Info() {
  const { status, busy } = useApp()
  const [update, setUpdate] = useState<Update>('idle')
  const [error, setError] = useState('')

  async function check() {
    setUpdate('checking')
    setError('')
    try {
      setUpdate((await checkForUpdate()) ? 'available' : 'current')
    } catch (e) {
      setUpdate('idle')
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function restart() {
    setUpdate('restarting')
    restartToUpdate()
  }

  const updateReady = update === 'available' || update === 'restarting'
  // Restarting would cut off a running download or translation.
  const working = busy || status === 'downloading'

  return (
    <section className="card" aria-labelledby="info">
      <h2 id="info">Info</h2>
      <p>Version {__APP_VERSION__}</p>
      <p role="status">
        {update === 'current' && "You're up to date."}
        {updateReady && 'An update is available.'}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {updateReady ? (
        <button className="primary" onClick={restart} disabled={working || update === 'restarting'}>
          Restart to update
        </button>
      ) : (
        <button onClick={check} disabled={update === 'checking' || !import.meta.env.PROD}>
          {update === 'checking' ? 'Checking…' : 'Check for update'}
        </button>
      )}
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
