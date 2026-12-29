# Changelog

The technical changelog: every commit, by release. `pnpm release` writes it, so don't edit it by hand. What users read is in `public/releases.json`; see [changelog/README.md](changelog/README.md).

## 0.2.2 (2026-12-29)

### Features

- feat(ui): move settings into a menu inside the composer (cc9a8e3)

### Fixes

- fix(ui): keep the composer controls on screen with wide fonts (5dfcb09)

## 0.2.1 (2026-12-29)

### Fixes

- fix(ui): keep the input above the iOS keyboard and even out its spacing (3ad47e4)

## 0.2.0 (2026-12-29)

### Features

- feat(ui): offer new versions in a bottom sheet with their notes (bfd0374)
- feat: updates (7d06863)
- feat: initial build (6d0bf9f)
- feat: initial commit (f1d682e)

### Documentation

- docs: describe releases, deploys and update notes (1ccd5ad)

### Build and CI

- ci: check pull requests, and release and deploy main to Cloudflare Pages (b26e225)
- build(release): pick versions and write both changelogs (bed5dde)
