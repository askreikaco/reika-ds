# Changelog

## 0.5.0

- New: `@reika-ds/data` 0.5.0. Framework-agnostic encrypted local-first store (IndexedDB per user, AES-GCM-256 at rest, outbox, LWW merge, expiry and revoke wipe, encrypted export). See `packages/data/README.md`.
- All packages move to 0.5.0 together (release tarballs are built as one version set).

## 0.4.2

- Web demo shell renders styled; `reika-ds.min.css` ships Carbon base CSS for plain HTML. React apps must not load it.
- Icon-only 3rem rail, centred header actions, full-height shell background.

## 0.4.1

- Deprecated: web `reika-ds.min.css` missed Carbon base CSS; use 0.4.2 or later.

## 0.4.0

- Breaking: `AppShell` navigation API changes. See the migration section in `README.md`.
