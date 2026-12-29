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

## Deploying to Cloudflare Pages

Run `pnpm run deploy`, or connect the repository with build command `pnpm build`
and output directory `dist/client`.

## Good to know

- Models come from Hugging Face on first download (about 240 MB), pinned to a
  revision in `src/lib/models.ts`.
- `public/_headers` enables cross-origin isolation, which WASM threads require.
- `vite.config.ts` swaps in the CPU-only ONNX runtime because the default binary
  is over Pages' 25 MiB file limit.
