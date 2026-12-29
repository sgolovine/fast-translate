import { useId, useState } from 'react'
import { Drawer } from 'vaul'
import { NOTE_KINDS } from '../lib/update/const.ts'
import type { UpdateNews } from '../lib/update/types.ts'
import { hasNotes } from '../lib/update/util.ts'
import { ArrowIcon } from './icons'

interface UpdateSheetProps {
  open: boolean
  /** The version the user has, or had before an update that is already in. */
  current: string
  /** The version they get and its notes; `null` when those couldn't be loaded. */
  news: UpdateNews | null
  /** Starts the update, which ends in a reload. Left out when it is already in. */
  onUpdate?(): void
  /** A reload now would cut off a download or a translation. */
  updateDisabled?: boolean
  /** "Later", "Got it" or any other way of closing it. */
  onClose(): void
}

/**
 * A bottom sheet about a version that is ready, or already in: which one, what
 * it brings and, when it is only ready, the button to get it. With the news of
 * the version the user is on, it is that version's notes.
 */
export function UpdateSheet({
  open,
  current,
  news,
  onUpdate,
  updateDisabled,
  onClose,
}: UpdateSheetProps) {
  const [updating, setUpdating] = useState(false)
  const installedTitle = news?.version === current ? "What's new" : 'Fast Translate was updated'

  return (
    <Drawer.Root
      open={open}
      autoFocus
      onOpenChange={(next) => {
        // Once updating, the reload is on its way: closing wouldn't stop it.
        if (!next && !updating) onClose()
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-overlay" />
        <Drawer.Content
          className="sheet"
          onOpenAutoFocus={(event) => {
            // Start on the sheet itself, not on its first button.
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
          }}
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div className="sheet-title">
            <img src="/icon-192.png" alt="" width="56" height="56" />
            <div>
              <Drawer.Title>{onUpdate ? 'Update ready' : installedTitle}</Drawer.Title>
              <Drawer.Description asChild>
                <div>
                  <Versions current={current} next={news?.version} installed={!onUpdate} />
                </div>
              </Drawer.Description>
            </div>
          </div>
          <div className="sheet-notes">
            <Notes news={news} />
          </div>
          <div className="sheet-actions">
            {onUpdate ? (
              <>
                <button
                  className="primary"
                  disabled={updating || updateDisabled}
                  onClick={() => {
                    setUpdating(true)
                    onUpdate()
                  }}
                >
                  {updating ? 'Updating…' : 'Update now'}
                </button>
                <button disabled={updating} onClick={onClose}>
                  Later
                </button>
              </>
            ) : (
              <button className="primary" onClick={onClose}>
                Got it
              </button>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

function Versions(props: { current: string; next?: string; installed: boolean }) {
  const { current, next, installed } = props
  if (!next || next === current) return <>Version {current}</>
  return (
    <span className="versions">
      <span className="visually-hidden">{installed ? 'You had' : 'You have'}</span> {current}
      <ArrowIcon />
      <span className="visually-hidden">{installed ? 'you now have' : 'the update is'}</span> {next}
    </span>
  )
}

function Notes({ news }: { news: UpdateNews | null }) {
  const id = useId()
  if (!news) return <p>A new version of Fast Translate is ready.</p>
  if (!hasNotes(news.notes)) return <p>Small fixes and improvements.</p>
  return NOTE_KINDS.filter(({ kind }) => news.notes[kind].length > 0).map(({ kind, heading }) => (
    <section key={kind} aria-labelledby={`${id}-${kind}`}>
      <h3 id={`${id}-${kind}`}>{heading}</h3>
      <ul>
        {news.notes[kind].map((note, index) => (
          <li key={index}>{note}</li>
        ))}
      </ul>
    </section>
  ))
}
