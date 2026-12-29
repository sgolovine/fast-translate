import type { Direction } from './models'

export type Request =
  | { type: 'isDownloaded' }
  | { type: 'download' }
  | { type: 'remove' }
  | { type: 'load'; direction: Direction }
  | { type: 'translate'; direction: Direction; text: string }

export type Response =
  | { id: number; type: 'progress'; progress: number }
  | { id: number; type: 'done'; value: unknown }
  | { id: number; type: 'error'; message: string }

type Pending = {
  resolve: (value: any) => void
  reject: (error: Error) => void
  onProgress?: (fraction: number) => void
}

/** Main-thread client for the translation worker. */
export function createTranslator() {
  const worker = new Worker(new URL('./translator.worker.ts', import.meta.url), {
    type: 'module',
  })
  const pending = new Map<number, Pending>()
  let nextId = 0

  worker.onmessage = ({ data }: MessageEvent<Response>) => {
    const request = pending.get(data.id)
    if (!request) return
    if (data.type === 'progress') return request.onProgress?.(data.progress)
    pending.delete(data.id)
    if (data.type === 'done') request.resolve(data.value)
    else request.reject(new Error(data.message))
  }
  worker.onerror = (event) => {
    for (const { reject } of pending.values()) {
      reject(new Error(event.message || 'The translation worker crashed. Reload the app.'))
    }
    pending.clear()
  }

  function send<T>(request: Request, onProgress?: Pending['onProgress']) {
    return new Promise<T>((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject, onProgress })
      worker.postMessage({ id, request })
    })
  }

  return {
    isDownloaded: () => send<boolean>({ type: 'isDownloaded' }),
    download: (onProgress: (fraction: number) => void) =>
      send<void>({ type: 'download' }, onProgress),
    remove: () => send<void>({ type: 'remove' }),
    load: (direction: Direction) => send<void>({ type: 'load', direction }),
    translate: (direction: Direction, text: string) =>
      send<string>({ type: 'translate', direction, text }),
    terminate: () => worker.terminate(),
  }
}

export type Translator = ReturnType<typeof createTranslator>
