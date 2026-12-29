/// <reference lib="webworker" />
import {
  ModelRegistry,
  env,
  pipeline,
  type TranslationPipeline,
} from '@huggingface/transformers'
import wasmFactoryUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { DIRECTIONS, MODELS, type Direction } from './models'
import { splitSentences } from './sentences'
import type { Request, Response } from './translator'

// Serve the runtime ourselves instead of from a CDN so it works offline. The
// service worker caches it, so transformers.js doesn't need to.
env.backends.onnx.wasm!.wasmPaths = {
  mjs: new URL(wasmFactoryUrl, self.location.origin).href,
  wasm: new URL(wasmUrl, self.location.origin).href,
}
env.useWasmCache = false

const OPTIONS = { dtype: 'q8', device: 'wasm' } as const

// Models load when first needed and then stay, so changing direction is instant.
const loaded = new Map<Direction, TranslationPipeline>()

async function unload() {
  const models = [...loaded.values()]
  loaded.clear()
  await Promise.all(models.map((model) => model.dispose()))
}

async function refuseFetch(): Promise<never> {
  throw new Error('Some model files are missing. Clear the model in Settings and download it again.')
}

async function load(direction: Direction, onProgress?: (fraction: number) => void) {
  const ready = loaded.get(direction)
  if (ready) return ready
  const { id, revision } = MODELS[direction]
  const translate = await pipeline('translation', id, {
    ...OPTIONS,
    revision,
    // Only an explicit download may touch the network.
    env: onProgress ? undefined : { fetch: refuseFetch },
    progress_callback: (event) => {
      if (event.status === 'progress_total') onProgress?.(event.progress / 100)
    },
  })
  loaded.set(direction, translate)
  return translate
}

async function isDownloaded() {
  const cached = await Promise.all(
    DIRECTIONS.map((d) =>
      ModelRegistry.is_pipeline_cached('translation', MODELS[d].id, {
        ...OPTIONS,
        revision: MODELS[d].revision,
      }),
    ),
  )
  return cached.every(Boolean)
}

async function download(report: (fraction: number) => void) {
  // Files are cached one by one, so a retry skips the ones already finished.
  // Loading each model also proves that it runs on this device.
  for (const [i, direction] of DIRECTIONS.entries()) {
    await unload()
    await load(direction, (fraction) => report((i + fraction) / DIRECTIONS.length))
  }
  await unload()
}

async function remove() {
  await unload()
  await caches.delete(env.cacheKey)
}

async function translate(direction: Direction, text: string) {
  const run = await load(direction)
  const { prefix } = MODELS[direction]
  const lines: string[] = []
  for (const sentences of splitSentences(text, direction.slice(0, 2))) {
    const translated: string[] = []
    for (const sentence of sentences) {
      const [result] = (await run(prefix + sentence)) as { translation_text: string }[]
      translated.push(result.translation_text)
    }
    lines.push(translated.join(' '))
  }
  return lines.join('\n')
}

function handle(request: Request, report: (fraction: number) => void) {
  switch (request.type) {
    case 'isDownloaded':
      return isDownloaded()
    case 'download':
      return download(report)
    case 'remove':
      return remove()
    case 'load':
      return load(request.direction).then(() => undefined)
    case 'translate':
      return translate(request.direction, request.text)
  }
}

const post = (response: Response) => self.postMessage(response)

// Requests run one at a time because they share the loaded model.
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<{ id: number; request: Request }>) => {
  const { id, request } = data
  queue = queue.then(async () => {
    try {
      const value = await handle(request, (progress) => post({ id, type: 'progress', progress }))
      post({ id, type: 'done', value })
    } catch (error) {
      post({ id, type: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  })
}
