/** Resolves to true once a newer version is downloaded and waiting to start. */
export async function checkForUpdate(): Promise<boolean> {
  const registration = await navigator.serviceWorker?.getRegistration()
  if (!registration) throw new Error('Updates are not available here.')
  // On a first visit, let the initial install finish so it isn't taken for an update.
  await navigator.serviceWorker.ready
  try {
    await registration.update()
  } catch {
    if (registration.waiting) return true
    throw new Error("Couldn't check for updates. Check your connection and try again.")
  }
  if (registration.installing) await installed(registration.installing)
  return registration.waiting !== null
}

function installed(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    function check() {
      if (worker.state === 'redundant') {
        reject(new Error("The update couldn't be downloaded. Try again."))
      } else if (worker.state !== 'installing') resolve()
    }
    worker.addEventListener('statechange', check)
    check()
  })
}

/** Switches to the waiting version and reloads into it. */
export async function restartToUpdate() {
  const registration = await navigator.serviceWorker.getRegistration()
  // Another tab may have activated the update already.
  if (!registration?.waiting) return location.reload()
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
    once: true,
  })
  registration.waiting.postMessage({ type: 'SKIP_WAITING' })
}
