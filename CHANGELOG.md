# Changelog

All notable changes to SoraPaper are documented in this file.

## Unreleased

## 1.6.11

- Run `pnpm run cli` or `npm run cli` to discover author commands, check the local version and preview template upgrades.
- Create Markdown or MDX posts, moments, photos, projects, shelf items and friend links. Use `--dry-run` to preview the path and contents before writing.
- Export diagnostics with `doctor --json` and keep the existing exit codes for automation.

## 1.6.10

- Show recent moments below Now in the demo. Set `home.momentsLimit` or use the default of three. Missing summaries use public prose after encryption.
- Create drafts with `pnpm new moment "Text"`. Open the timeline from the sidebar or mobile feed heading. Shared moment links reveal the target language.

## 1.6.9

- Build the Pagefind index on the first search during local development. Search works before a production build and picks up article edits.
- Wait for playback before loading audio. Keep the source link visible, stop on a failed track and let readers retry. Preserve NetEase playlist, album and artist links and handle missing or inline lyrics for local audio.
- Keep a source link below Spotify, Bilibili and YouTube embeds. Preserve Bilibili part numbers and video start times, support mobile YouTube links and keep YouTube players at least 200px tall.
- Show all gallery images and captions in order when JavaScript is unavailable.

## 1.6.8

- Use HarmonyOS Sans across the interface, page titles and articles, with Maple Mono for code. Set `appearance.fonts.site` for site text and `appearance.fonts.mono` for code.
- Reading settings now start with the site font. Saved serif and sans-serif choices remain available, and resetting the font restores the site default.

## 1.6.7

- Keep filenames readable in narrow code blocks. Localize the source, copy and resize controls for posts and moments, including content revealed after unlock.
- Improve the contrast of light-theme keywords and added lines in diffs. Keep the existing dark syntax colors.
- Fade the sky into the page background without a visible seam in all four palettes.

## 1.6.6

- Keep the share panel and its focused WeChat button in view after the article heading reflows on rotation.

## 1.6.5

- Extend the production checks to cover local link destinations, custom tag descriptions and QR module download failures.

## 1.6.4

- Keep feed covers proportional and long friend names inside their cards. Fix tag counts and detail heading levels, and remove the example profile link with no destination.

## 1.6.3

- Keep sharing controls and the WeChat code visible after rotation. Offer a selectable article link when clipboard access or QR rendering fails.

## 1.6.2

- Honor custom colors on named dark palettes and keep navigation usable with large browser fonts.

## 1.6.1

- Keep keyboard focus visible when leaving navigation or closing search. Preserve reading progress during keyboard traversal and contain the open navigation without scripts.

## 1.6.0

- Refresh the paper plane homepage, mobile navigation, post typography, personal space, and sharing controls. Start subsequent feed pages with posts and retain existing appearance settings.

## 1.5.0 - 2026-12-26

- Update `create-sorapaper-astro-theme` to 1.0.1 so new sites use SoraPaper 1.5.0 or a compatible 1.x release.
- Configure the homepage hero, page size, sidebar order, popular tags, public moment summaries and bilingual Markdown cards.
- Customize header links, light and dark palettes, fonts, corner radii, glass blur and reduced motion in `sorapaper.ts`.
- Add opt-in Giscus, Twikoo and Waline comments. Readers choose when to load them. Set `comments: false` on individual posts to opt out.
- Preview local template upgrades with `pnpm run upgrade:theme`. Apply clean changes with `--apply` and review conflicts separately.
- Add a read-only CI workflow and Chrome layout checks for desktop and mobile in both languages and themes.

## 1.4.0 - 2026-12-26

- Add optional moments, photo albums, projects, a book/film/music shelf and writing stats under About. The example site enables these sections. Existing sites can opt in individually in `sorapaper.ts`.
- Support local photo metadata, optional EXIF display, Live Photos and an optional original file link. Files in `public/` remain public.
- Add optional `seriesTotal` targets and per-language statistics based on published posts after encryption. Extend `pnpm run doctor` to check personal pages, album links and media.
- Move the Astro configuration, Markdown plugins, shared helpers, author tools and tests to TypeScript. Keep the standalone npm initializer and package hooks in JavaScript. Merge custom Astro settings into `astro.config.ts` before removing the old configuration.

## 1.3.1 - 2026-12-21

- Fix plaintext and inline passphrases reaching public output from encrypted MDX blocks. Rebuild affected sites and indexes, clear cached copies and rotate exposed secrets.
- Preview linked posts on hover or keyboard focus and validate Wiki links in Astro's MDX pipeline.
- Add optional revision histories, numbered steps and file trees.
- Reserve space for local article images at build time and respect the deployment base for static MDX images.
- Merge the series index into the archive and fix the gap above the header.

## 1.3.0 - 2026-12-20

- Add Wiki links with optional section IDs and labels, plus a two-way links panel for published posts.
- Add numbered citations and a reference list with links back to each occurrence.
- Validate Wiki targets, headings and citations during static builds and in `pnpm run doctor`. Parse MDX without evaluating expressions in doctor.
- Keep linked headings and citations clear of sticky navigation on small screens and reveal deep links inside tabs.

## 1.2.0 - 2026-12-19

- Add reading preferences, focus mode and local progress with a homepage resume link.
- Add keyboard search, result counts, pagination and optional recent searches. Exclude article controls and navigation from the index.
- Add a keyboard and swipe image viewer. Preserve links on gallery taps and initialize media after protected content opens.
- Localize the article contents heading and section link labels.
- Keep the article body visible on mobile when there are no headings to list.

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
