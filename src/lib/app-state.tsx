import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react'
import { detectLanguage } from './detect'
import { addEntry, loadHistory, saveHistory, type Entry } from './history'
import type { Direction, Language } from './models'
import { createTranslator, type Translator } from './translator'

type ModelStatus = 'checking' | 'missing' | 'downloading' | 'ready'

const TARGET_KEY = 'target'
/** How long typing must pause before the language is detected. */
const DETECT_DELAY_MS = 600

const directionTo = (target: Language): Direction => (target === 'pt' ? 'en-pt' : 'pt-en')
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** State that must survive moving between pages, such as a running download. */
function useAppState() {
  const translator = useRef<Translator>(null)
  const [status, setStatus] = useState<ModelStatus>('checking')
  const [progress, setProgress] = useState(0)
  const [modelError, setModelError] = useState('')
  const [offlineReady, setOfflineReady] = useState(false)
  const [target, setTarget] = useState<Language>('pt')
  const [draft, setDraft] = useState('')
  // Set when the user swaps the languages of a draft: detection then leaves it alone.
  const swapped = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Undefined until read, because the page shell is prerendered without storage.
  const [history, setHistory] = useState<Entry[]>()
  const latestHistory = useRef<Entry[]>([])

  useEffect(() => {
    const t = createTranslator()
    translator.current = t
    t.isDownloaded().then(
      (downloaded) => setStatus(downloaded ? 'ready' : 'missing'),
      (e) => {
        setStatus('missing')
        setModelError(messageOf(e))
      },
    )
    return () => t.terminate()
  }, [])

  // Load ahead of time so the next translation doesn't wait for the model.
  useEffect(() => {
    if (status !== 'ready') return
    translator.current!.load(directionTo(target)).catch((e) => setModelError(messageOf(e)))
  }, [status, target])

  useEffect(() => {
    function read() {
      latestHistory.current = loadHistory()
      setHistory(latestHistory.current)
    }
    read()
    if (localStorage.getItem(TARGET_KEY) === 'en') setTarget('en')
    // Fires when another tab changes the history.
    window.addEventListener('storage', read)
    return () => window.removeEventListener('storage', read)
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    // UpdatesProvider registers it.
    navigator.serviceWorker.ready.then(() => setOfflineReady(true))
  }, [])

  function updateHistory(next: Entry[]) {
    latestHistory.current = next
    setHistory(next)
    try {
      saveHistory(next)
    } catch {
      setError("Your history couldn't be saved on this device.")
    }
  }

  function changeTarget(next: Language) {
    setTarget(next)
    setError('')
    setModelError('')
    try {
      localStorage.setItem(TARGET_KEY, next)
    } catch {
      // Only the remembered choice is lost.
    }
  }

  function swapLanguages() {
    swapped.current = draft.trim() !== ''
    changeTarget(target === 'pt' ? 'en' : 'pt')
  }

  /** Points the switch away from the language of the draft, and returns the new target. */
  function detectTarget(): Language {
    const source = swapped.current ? undefined : detectLanguage(draft)
    const detected = source ? (source === 'pt' ? 'en' : 'pt') : target
    if (detected !== target) changeTarget(detected)
    return detected
  }

  useEffect(() => {
    if (draft.trim() === '') {
      swapped.current = false
      return
    }
    const timer = setTimeout(detectTarget, DETECT_DELAY_MS)
    return () => clearTimeout(timer)
    // Restarts with `target` too, or a stale one could look like a change and clear an error.
  }, [draft, target])

  async function download() {
    setModelError('')
    setProgress(0)
    setStatus('downloading')
    // Best effort: asks the browser not to evict the models.
    await navigator.storage?.persist?.().catch(() => false)
    try {
      await translator.current!.download(setProgress)
      setStatus('ready')
    } catch (e) {
      setStatus('missing')
      setModelError(messageOf(e))
    }
  }

  async function clearModel() {
    setModelError('')
    try {
      await translator.current!.remove()
      setStatus('missing')
    } catch (e) {
      setModelError(messageOf(e))
    }
  }

  const canTranslate = !busy && status === 'ready' && draft.trim() !== ''

  /** Resolves to whether it worked. The draft stays when it didn't. */
  async function translate() {
    if (!canTranslate) return false
    const text = draft.trim()
    const to = detectTarget() // The typing may not have paused yet.
    setBusy(true)
    setError('')
    try {
      const result = await translator.current!.translate(directionTo(to), text)
      const id = crypto.randomUUID()
      const entry: Entry =
        to === 'pt' ? { id, en: text, pt: result, to } : { id, en: result, pt: text, to }
      updateHistory(addEntry(latestHistory.current, entry))
      setDraft('')
      return true
    } catch (e) {
      setError(messageOf(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    status,
    progress,
    modelError,
    offlineReady,
    download,
    clearModel,
    target,
    swapLanguages,
    draft,
    setDraft,
    busy,
    canTranslate,
    translate,
    error,
    setError,
    history,
    deleteEntry: (id: string) => updateHistory(latestHistory.current.filter((e) => e.id !== id)),
  }
}

const AppContext = createContext<ReturnType<typeof useAppState> | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext value={useAppState()}>{children}</AppContext>
}

export function useApp() {
  const app = use(AppContext)
  if (!app) throw new Error('useApp must be used inside AppProvider')
  return app
}
