import { useApp } from '../lib/app-state'

/** Asks for the model, then shows its download. */
export function ModelCard() {
  const { status, progress, modelError, download } = useApp()
  const percent = Math.round(progress * 100)
  return (
    <section className="card model-card" aria-label="Translation model">
      {status === 'downloading' ? (
        <>
          <h2>Downloading model… {percent}%</h2>
          <progress value={progress} aria-label="Model download" />
          <p>Keep the app open until this finishes.</p>
        </>
      ) : (
        <>
          <h2>Translation model needed</h2>
          <p>Download it once to start translating. After that, it works offline.</p>
          {modelError && (
            <p className="error" role="alert">
              {modelError}
            </p>
          )}
          <button className="primary" onClick={download}>
            {modelError ? 'Try again' : 'Download'} (about 240 MB)
          </button>
        </>
      )}
    </section>
  )
}
