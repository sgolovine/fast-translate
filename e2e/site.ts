import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import type { Release } from '../src/lib/update/types.ts'

const DIST = 'dist/client'
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
}

/** Serves the production build as any version, to put new ones live under an open app. */
export async function startSite(built: string, first: Release[]) {
  let releases = first
  const quoted = new RegExp(`(["'\`])${built.replaceAll('.', '\\.')}\\1`, 'g')

  /** A file as the live version: its version number and page revision differ, as in a real build. */
  const asLive = (text: string) =>
    text
      .replaceAll(quoted, `$1${releases[0].version}$1`)
      .replace(/(url:"\/",revision:")[^"]*/, `$1${releases[0].version}`)
      .replaceAll(/(assets\/[\w.-]+-[\w-]{8})\.js\b/g, `$1.v${releases[0].version}.js`)
      .replaceAll(/(\.\/[\w.-]+-[\w-]{8})\.js\b/g, `$1.v${releases[0].version}.js`)

  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    if (pathname === '/releases.json') {
      response.writeHead(200, { 'content-type': 'application/json' })
      return response.end(JSON.stringify(releases))
    }
    const file = join(DIST, pathname.replace(`.v${releases[0].version}.`, '.'))
    const found = existsSync(file) && statSync(file).isFile() ? file : join(DIST, 'index.html')
    const extension = extname(found)
    response.writeHead(200, {
      'content-type': TYPES[extension] ?? 'text/plain',
      'cache-control': 'no-cache',
    })
    const body = readFileSync(found)
    response.end(['.html', '.js'].includes(extension) ? asLive(body.toString()) : body)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/`,
    deploy: (next: Release[]) => {
      releases = next
    },
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
