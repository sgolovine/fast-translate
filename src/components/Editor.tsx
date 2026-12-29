import { useRef } from 'react'
import { useApp } from '../lib/app-state'
import { CloseIcon } from './icons'

type Props = {
  error: string
  /** Resolves to whether the text was translated. */
  onTranslate: () => Promise<boolean>
}

/** The text box, which only opens a full-screen editor. Closing that keeps the text. */
export function Editor({ error, onTranslate }: Props) {
  const { status, target, draft, setDraft, busy, canTranslate, setError } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const lang = target === 'pt' ? 'en' : 'pt-BR'
  const placeholder = target === 'pt' ? 'Type in English' : 'Type in Portuguese'

  function open() {
    setError('')
    // iOS only shows the keyboard for a focus during the tap itself, so don't wait for a render.
    dialog.current!.showModal()
    input.current!.focus()
    input.current!.setSelectionRange(draft.length, draft.length)
  }

  async function submit() {
    if (await onTranslate()) dialog.current?.close()
  }

  return (
    <>
      <button type="button" className="text-box" aria-haspopup="dialog" onClick={open}>
        <span className="visually-hidden">Text to translate: </span>
        {draft ? (
          <span className="text-box-text" lang={lang}>
            {draft}
          </span>
        ) : (
          <span className="text-box-text placeholder">{placeholder}</span>
        )}
      </button>

      <dialog ref={dialog} className="editor" aria-label="Translate text">
        <button
          type="button"
          className="icon-button"
          aria-label="Close"
          onClick={() => dialog.current!.close()}
        >
          <CloseIcon />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <textarea
            ref={input}
            aria-label="Text to translate"
            placeholder={placeholder}
            value={draft}
            readOnly={busy}
            lang={lang}
            enterKeyHint="go"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                submit()
              }
            }}
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {status === 'missing' && <p>Close this and download the translation model first.</p>}
          {status === 'downloading' && <p>The translation model is still downloading.</p>}
          <button type="submit" className="primary" disabled={!canTranslate}>
            {busy && <span className="spinner" />}
            {busy ? 'Translating…' : 'Translate'}
          </button>
        </form>
      </dialog>
    </>
  )
}
