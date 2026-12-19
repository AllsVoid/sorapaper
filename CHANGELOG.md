# Changelog

All notable changes to SoraPaper are documented in this file.

## 1.1.0 - 2026-12-19

- Add bilingual category pages, static pagination, recent updates and related posts.
- Add `pnpm run new post` for drafts and `pnpm run doctor` for local content checks.
- Keep the share panel within the article on small screens and support keyboard dismissal.

## 1.0.2 - 2026-12-19

- Reject nested encrypted blocks, encrypted directives inside Mermaid, and document-wide definitions in encrypted blocks. Use separate blocks and inline links.
- Fix duplicate pinned posts, article language selection, Pagefind after language switches, configured color schemes and copying shell commands.
- Validate conflicting published URLs and translation keys. Display and group dates in UTC.
- Respect the deployment base in internal routes and Markdown media, including Live Photos and local music.
- Travel content has moved to Tovia. See the migration notes in the README before upgrading.

## 1.0.1 - 2026-07-17

### Added

- A `create-sorapaper-astro-theme` CLI package for initializing a standalone
  SoraPaper site with `npm create sorapaper-astro-theme`.

### Changed

- Published template packages exclude repository documentation and development
  files.

## 1.0.0 - 2026-07-16

### Added

- Public npm package metadata, package-content allowlist and release checks.
- MIT license and npm installation and release documentation.

### Included

- The Astro blog theme source, public assets, sample content and user-facing
  configuration documentation.
