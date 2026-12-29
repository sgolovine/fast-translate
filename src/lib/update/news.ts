import { APP_VERSION, NEWS_TIMEOUT_MS, RELEASES_URL } from './const.ts'
import type { UpdateNews } from './types.ts'
import { newsOf, newsSince } from './util.ts'

/** Fetches the releases file as it is now, unchecked; `null` when it can't be loaded. */
export async function loadReleases(request: typeof fetch = fetch): Promise<unknown> {
  try {
    const response = await request(RELEASES_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(NEWS_TIMEOUT_MS),
    })
    return response.ok ? await response.json() : null
  } catch {
    // offline, too slow, or the host answered with a page instead of the file
    return null
  }
}

/**
 * Fetches what the update brings. The running app is the old version, so its
 * notes can only come from the network. `null` when they can't be loaded: the
 * update is offered all the same. `latest` leaves out releases after that one.
 */
export async function loadNews(
  current: string = APP_VERSION,
  request: typeof fetch = fetch,
  latest?: string,
): Promise<UpdateNews | null> {
  return newsSince(await loadReleases(request), current, latest)
}

/** Fetches the notes of the version the user is on; `null` when they can't be loaded. */
export async function loadNotes(
  version: string = APP_VERSION,
  request: typeof fetch = fetch,
): Promise<UpdateNews | null> {
  return newsOf(await loadReleases(request), version)
}
