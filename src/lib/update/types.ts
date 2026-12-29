/** The kinds of user note, in the order they are shown. */
export type NoteKind = 'new' | 'improved' | 'fixed'

/** User notes by kind, one short line each. */
export type ReleaseNotes = Readonly<Record<NoteKind, readonly string[]>>

/** One release in public/releases.json. An internal release has no notes. */
export interface Release {
  readonly version: string
  /** The day it was released, as YYYY-MM-DD. */
  readonly date: string
  readonly notes: ReleaseNotes
}

/** What an update brings: the version it goes to, and the notes of every release up to it. */
export interface UpdateNews {
  readonly version: string
  readonly notes: ReleaseNotes
}

/** What a check the user asked for found; `ready` is a version that can go in now. */
export type UpdateCheck = 'ready' | 'current' | 'failed'

/** A "Later" on the update sheet. */
export interface Snooze {
  /** The version it was said to; `null` when that wasn't known. */
  readonly version: string | null
  /** When to offer that version again, in epoch milliseconds. */
  readonly until: number
}

/** What decides whether the update sheet can open; times are in epoch milliseconds. */
export interface Moment {
  readonly now: number
  /** The user's last tap or key press. */
  readonly lastInput: number
  readonly snoozedUntil: number
  readonly visible: boolean
  /** A dialog is open, or a reload would lose what the user is doing. */
  readonly busy: boolean
}
