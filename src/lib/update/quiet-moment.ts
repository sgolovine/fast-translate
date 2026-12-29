import { OPEN_LAYERS, QUIET_CHECK_MS } from './const.ts'
import { isQuiet } from './util.ts'

/**
 * Resolves at the first moment, from `snoozedUntil` on, when the user isn't in
 * the middle of something: the app is on screen, nothing is open over the page,
 * `isBusy` says no, and they haven't touched it for a moment. Never resolves
 * once `signal` aborts.
 */
export function quietMoment(
  signal: AbortSignal,
  isBusy: () => boolean,
  snoozedUntil = 0,
): Promise<void> {
  return new Promise((resolve) => {
    const input = { last: Date.now() }
    const finished = new AbortController()
    const until = AbortSignal.any([signal, finished.signal])
    if (until.aborted) return
    const touched = () => {
      input.last = Date.now()
    }
    for (const type of ['pointerdown', 'pointerup', 'keydown', 'wheel', 'touchmove'])
      window.addEventListener(type, touched, { signal: until, passive: true, capture: true })

    const timer = setInterval(() => {
      const quiet = isQuiet({
        now: Date.now(),
        lastInput: input.last,
        snoozedUntil,
        visible: document.visibilityState === 'visible',
        busy: isBusy() || document.querySelector(OPEN_LAYERS) !== null,
      })
      if (!quiet) return
      finished.abort()
      resolve()
    }, QUIET_CHECK_MS)
    until.addEventListener('abort', () => clearInterval(timer), { once: true })
  })
}
