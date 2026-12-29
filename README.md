# Fast Translate

Offline English ↔ Brazilian Portuguese translation PWA. OPUS-MT models run on
the device through transformers.js; nothing you type leaves it.

```sh
pnpm install
pnpm dev        # http://localhost:3000 (no service worker)
pnpm build
pnpm preview    # serves the build like Cloudflare Pages, http://localhost:8788
pnpm typecheck
pnpm test       # unit tests
pnpm test:e2e   # downloads the real models, then translates offline
```

The e2e tests need `pnpm exec playwright install --with-deps chromium webkit`.

## Releases and deploys

Every merge to `main` that changes the app gets a version, a tag, an entry in
[CHANGELOG.md](CHANGELOG.md) (from the commits) and one in
`public/releases.json` (user notes, from the file each PR adds to
`changelog/pending/`), then deploys to Cloudflare Pages. See
[changelog/README.md](changelog/README.md); `pnpm release --dry-run` shows what
comes next.

`.github/workflows/deploy.yml` does this with the repository secrets
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (_Cloudflare Pages: Edit_),
and creates the Pages project `fast-translate` on the first run. A push without
a release, such as a docs change, doesn't deploy; run the workflow by hand to
deploy anyway.

The open app looks for a new version on resume, on reconnecting and every five
minutes. Once it has downloaded, a sheet at the bottom shows its notes with
**Update now** and **Later** (`src/components/Updates.tsx`).

## Good to know

- Models come from Hugging Face on first download (about 240 MB), pinned to a
  revision in `src/lib/models.ts`.
- The app detects which language you type from the word lists in
  `src/lib/words.ts`, made by `scripts/build-words.mjs` from
  [FrequencyWords](https://github.com/hermitdave/FrequencyWords)
  (CC BY-SA 4.0, which also covers that file).
- `public/_headers` enables cross-origin isolation, which WASM threads require.
- `vite.config.ts` swaps in the CPU-only ONNX runtime because the default binary
  is over Pages' 25 MiB file limit.
