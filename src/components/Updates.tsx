import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useApp } from '../lib/app-state'
import { APP_VERSION } from '../lib/update/const.ts'
import { loadLastVersion, saveLastVersion } from '../lib/update/last-version.ts'
import { loadNews } from '../lib/update/news.ts'
import { quietMoment } from '../lib/update/quiet-moment.ts'
import { registerServiceWorker } from '../lib/update/service-worker.ts'
import { loadSnooze, offerFrom, saveSnooze } from '../lib/update/snooze.ts'
import type { UpdateNews } from '../lib/update/types.ts'
import { compareVersions, hasNotes, nextDay } from '../lib/update/util.ts'
import { UpdateSheet } from './UpdateSheet'

/** The update for a page without a service worker: a reload gets the new version. */
const RELOAD = { accept: () => window.location.reload() }

const OfferUpdateContext = createContext<() => void>(() => undefined)

/** Opens the update sheet right away, for a user who looked for an update and got one. */
export const useOfferUpdate = () => use(OfferUpdateContext)

/** Registers the service worker and tells the user about new versions. */
export function UpdatesProvider({ children }: { children: ReactNode }) {
  // A new object for each new version that has downloaded; accept() activates it and reloads.
  const [update, setUpdate] = useState<{ accept(): void } | null>(null)
  // How often the user looked for an update and got one: each opens the sheet at once.
  const [asked, setAsked] = useState(0)
  const offered = update ?? (asked > 0 ? RELOAD : null)
  // The news of the version that is in comes before the offer of the next one.
  const [caughtUp, setCaughtUp] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    registerServiceWorker({
      signal: controller.signal,
      onUpdate: (accept) => setUpdate({ accept }),
    })
    return () => controller.abort()
  }, [])

  return (
    <OfferUpdateContext value={() => setAsked((times) => times + 1)}>
      {children}
      <WhatsNew onDone={() => setCaughtUp(true)} />
      {offered && caughtUp && <UpdatePrompt update={offered} asked={asked} />}
    </OfferUpdateContext>
  )
}

/** Whether a reload now would cut off a download or a translation. */
export function useWorking() {
  const { status, busy } = useApp()
  return busy || status === 'downloading'
}

/** Says, for `quietMoment`, whether work is running or a text is half typed. */
function useIsBusy() {
  const { draft } = useApp()
  const busy = useWorking() || draft.trim() !== ''
  const latest = useRef(busy)
  useEffect(() => {
    latest.current = busy
  }, [busy])
  return () => latest.current
}

/**
 * Offers a version that has downloaded: opens the sheet at the next quiet
 * moment. "Later" puts that version off to the next day; a newer one, which
 * comes as a new `update` object, is offered at once. A user who looks for an
 * update themselves gets it right away, also one they put off.
 */
function UpdatePrompt({ update, asked }: { update: { accept(): void }; asked: number }) {
  // The last of those that a closed sheet answered.
  const [answered, setAnswered] = useState(0)
  const [snooze, setSnooze] = useState(loadSnooze)
  const [open, setOpen] = useState(false)
  const [news, setNews] = useState<UpdateNews | null>(null)
  const working = useWorking()
  const isBusy = useEffectEvent(useIsBusy())

  useEffect(() => {
    if (open) return
    const controller = new AbortController()
    async function offer() {
      const loaded = await loadNews()
      if (asked === answered) {
        await quietMoment(controller.signal, () => isBusy(), offerFrom(snooze, loaded))
      }
      if (controller.signal.aborted) return
      setNews(loaded)
      setOpen(true)
    }
    offer()
    return () => controller.abort()
  }, [open, snooze, update, asked, answered])

  return (
    <UpdateSheet
      open={open}
      current={APP_VERSION}
      news={news}
      updateDisabled={working}
      onUpdate={() => {
        // They have read these notes, so WhatsNew needn't show them after the reload.
        if (news) saveLastVersion(news.version)
        update.accept()
      }}
      onClose={() => {
        const later = { version: news?.version ?? null, until: nextDay(new Date()) }
        saveSnooze(later)
        setSnooze(later)
        setAnswered(asked)
        setOpen(false)
      }}
    />
  )
}

/**
 * Shows the notes of an update that went in without the prompt: a downloaded
 * version installs itself once the app is fully closed. Calls `onDone` when
 * there is nothing (more) to tell.
 */
function WhatsNew({ onDone }: { onDone(): void }) {
  const [told, setTold] = useState<{ last: string; news: UpdateNews } | null>(null)
  const [open, setOpen] = useState(false)
  const done = useEffectEvent(onDone)
  const isBusy = useEffectEvent(useIsBusy())

  useEffect(() => {
    const last = loadLastVersion()
    if (!last || compareVersions(APP_VERSION, last) <= 0) {
      saveLastVersion(APP_VERSION)
      done()
      return
    }
    const controller = new AbortController()
    async function tell(last: string) {
      const news = await loadNews(last, fetch, APP_VERSION)
      if (controller.signal.aborted) return
      if (news && hasNotes(news.notes)) {
        await quietMoment(controller.signal, () => isBusy())
        setTold({ last, news })
        setOpen(true)
      } else done()
      // Only now: an app closed before this tells it at the next launch.
      saveLastVersion(APP_VERSION)
    }
    tell(last)
    return () => controller.abort()
  }, [])

  if (!told) return null
  return (
    <UpdateSheet
      open={open}
      current={told.last}
      news={told.news}
      onClose={() => {
        setOpen(false)
        onDone()
      }}
    />
  )
}
