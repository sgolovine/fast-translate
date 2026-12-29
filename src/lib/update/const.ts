import type { NoteKind, ReleaseNotes } from './types.ts'

/** Every kind of note with its heading, in the order they are shown. */
export const NOTE_KINDS: readonly { readonly kind: NoteKind; readonly heading: string }[] = [
  { kind: 'new', heading: 'New' },
  { kind: 'improved', heading: 'Improved' },
  { kind: 'fixed', heading: 'Fixed' },
]

export const NO_NOTES: ReleaseNotes = { new: [], improved: [], fixed: [] }

/** The version this build is, from package.json. Node, which runs the scripts and tests, has none. */
export const APP_VERSION: string =
  typeof __APP_VERSION__ === 'undefined' ? '0.0.0' : __APP_VERSION__

/** The releases with their user notes. The service worker leaves it out, so it comes fresh. */
export const RELEASES_URL = '/releases.json'

/** How long to wait for the notes before offering the update without them. */
export const NEWS_TIMEOUT_MS = 5000

/** How long the user must have left the screen alone before the sheet opens. */
export const QUIET_MS = 2000

/** How often to look for a quiet moment while an update waits. */
export const QUIET_CHECK_MS = 1000

/** Anything open over the page: the sheet never opens on top of it. */
export const OPEN_LAYERS =
  'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
