import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { Direction } from '../lib/models'
import { createTranslator, type Translator } from '../lib/translator'

export const Route = createFileRoute('/')({ component: Home })

type ModelStatus = 'checking' | 'missing' | 'downloading' | 'ready'

function Home() {
  const translator = useRef<Translator>(null)
  const [status, setStatus] = useState<ModelStatus>('checking')
  const [progress, setProgress] = useState(0)
  const [offlineReady, setOfflineReady] = useState(false)
  const [direction, setDirection] = useState<Direction>('en-pt')
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = createTranslator()
    translator.current = t
    t.isDownloaded().then(
      (downloaded) => {
        setStatus(downloaded ? 'ready' : 'missing')
        if (downloaded) t.load('en-pt').catch(showError)
      },
      (e) => {
        setStatus('missing')
        showError(e)
      },
    )
    return () => t.terminate()
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(showError)
    navigator.serviceWorker.ready.then(() => setOfflineReady(true))
  }, [])

  function showError(e: unknown) {
    setError(e instanceof Error ? e.message : String(e))
  }

  async function download() {
    setError('')
    setProgress(0)
    setStatus('downloading')
    // Best effort: asks the browser not to evict the models.
    await navigator.storage?.persist?.().catch(() => false)
    try {
      await translator.current!.download(setProgress)
      setStatus('ready')
      await translator.current!.load(direction)
    } catch (e) {
      setStatus('missing')
      showError(e)
    }
  }

  async function remove() {
    if (!confirm('Delete the downloaded models?')) return
    setError('')
    try {
      await translator.current!.remove()
      setStatus('missing')
    } catch (e) {
      showError(e)
    }
  }

  function swap() {
    const next = direction === 'en-pt' ? 'pt-en' : 'en-pt'
    setDirection(next)
    setText(result)
    setResult('')
    setError('')
    // Load in the background so the next translation doesn't wait for it.
    if (status === 'ready') translator.current!.load(next).catch(showError)
  }

  async function translate() {
    if (busy || status !== 'ready' || !text.trim()) return
    setBusy(true)
    setError('')
    setResult('')
    try {
      setResult(await translator.current!.translate(direction, text))
    } catch (e) {
      showError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Fast Translate</h1>

      <section aria-label="Models">
        {status === 'checking' && <p>Checking models…</p>}
        {status === 'missing' && (
          <button onClick={download}>Download models (about 240 MB)</button>
        )}
        {status === 'downloading' && (
          <p>
            Downloading… {Math.round(progress * 100)}%
            <progress value={progress} />
          </p>
        )}
        {status === 'ready' && (
          <p>
            {offlineReady ? 'Ready offline' : 'Models ready'}{' '}
            <button onClick={remove} disabled={busy}>
              Delete models
            </button>
          </p>
        )}
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          translate()
        }}
      >
        <p>
          <button type="button" onClick={swap} disabled={busy}>
            {direction === 'en-pt' ? 'English → Português' : 'Português → English'} ⇄
          </button>
        </p>
        <textarea
          aria-label="Text to translate"
          rows={4}
          value={text}
          lang={direction === 'en-pt' ? 'en' : 'pt-BR'}
          enterKeyHint="go"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              translate()
            }
          }}
        />
        <button type="submit" disabled={busy || status !== 'ready' || !text.trim()}>
          {busy ? 'Translating…' : 'Translate'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      <output lang={direction === 'en-pt' ? 'pt-BR' : 'en'}>{result}</output>
      {result && (
        <button onClick={() => navigator.clipboard.writeText(result).catch(showError)}>
          Copy
        </button>
      )}
    </main>
  )
}
