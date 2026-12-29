# Changelog

The technical changelog: every commit, by release. `pnpm release` writes it, so don't edit it by hand. What users read is in `public/releases.json`; see [changelog/README.md](changelog/README.md).

## 0.5.0 (2026-12-29)

### Features

- feat(ui): swipe a translation left to delete it (04b5344)

## 0.4.1 (2026-12-29)

### Tests

- test: remove the Playwright browser tests (6aa3160)

## 0.4.0 (2026-12-29)

### Features

- feat(ui): switch direction to match the typed language (a24a22f)
- feat(detect): tell English from Portuguese on the device (f30c5a5)

### Fixes

- fix(ui): keep a translation error when detection runs late (4f6cbb2)

### Performance

- perf(translator): keep both models loaded after first use (d84d839)

### Tests

- test(ui): cover language detection and swapping by hand (bb32723)

## 0.3.1 (2026-12-29)

### Features

- feat(ui): type in a full-screen editor opened from the text box (03f2829)

### Tests

- test(ui): cover the full-screen editor with a stand-in for the models (0e43ca4)

## 0.3.0 (2026-12-29)

### Features

- feat(ui): add a header with translation search and settings (bbd5b41)
- feat(search): match saved translations in both languages with fuzzysort (1da9186)

### Fixes

- revert(ui): move settings out of the composer and back to its page (ba6f6c4)

### Tests

- test(ui): cover the composer hiding during a phone search (653eb57)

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
