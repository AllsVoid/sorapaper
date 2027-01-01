# AGENTS.md

This file defines the working rules for AI agents and maintainers contributing to the **SoraPaper** Astro theme.

SoraPaper is a content-first Astro theme with a calm visual style, static-first architecture, low client-side JavaScript, and user-facing configuration centered in `sorapaper.ts`.

Follow this file as the canonical repository instruction. If a more specific `AGENTS.md` exists in a subdirectory, follow both, with the nearest file taking precedence for local rules.

---

## 1. Working Principles

For every change:

1. Read the relevant code, configuration, and documentation.
2. Identify the affected layer before editing.
3. Make the smallest correct change.
4. Preserve backward compatibility where practical.
5. Update tests, examples, and documentation when needed.
6. Run applicable checks.
7. Review the final diff before reporting completion.

Do not edit blindly, rewrite unrelated code, or claim checks passed without running them.

---

## 2. Files to Read First

General context:

- `README.md`
- `docs/development-guide.md`
- `docs/design-handoff.md`
- `package.json`
- `astro.config.ts`
- `sorapaper.ts`

Configuration and i18n:

- `src/config/theme.ts`
- `src/config/types.ts`
- `src/config/merge.ts`
- `src/i18n/ui.ts`
- `src/i18n/config.ts`

Content and posts:

- `src/content.config.ts`
- `src/lib/content-schema.ts`
- `src/content/blog/`
- `src/content/friends/`
- `src/lib/posts.ts`
- `public/assets/social/`

Pages and UI:

- `src/pages/`
- `src/layouts/BaseLayout.astro`
- `src/layouts/PostLayout.astro`
- `src/components/`
- `src/styles/global.css`

Read only the files relevant to the current task, but inspect existing implementations before creating new ones.

---

## 3. Repository Responsibilities

| Responsibility | Location |
|---|---|
| User-facing theme configuration | `sorapaper.ts` |
| Astro build settings | `astro.config.ts` |
| Internal theme defaults | `src/config/theme.ts` |
| Config types | `src/config/types.ts` |
| Config merge behavior | `src/config/merge.ts` |
| Built-in localized copy | `src/i18n/ui.ts` |
| Locale helpers | `src/i18n/config.ts` |
| Collection registration and shared schemas | `src/content.config.ts`, `src/lib/content-schema.ts` |
| Personal space routes, navigation and entries | `src/pages/[space].astro`, `src/pages/photos/[album].astro`, `src/layouts/SpaceLayout.astro`, `src/components/space/`, `src/lib/space.ts` |
| Public word counts and local photo metadata | `src/lib/markdown/rehype-word-count.ts`, `src/lib/photo-exif.ts` |
| Post queries and pure data helpers | `src/lib/posts.ts`, `src/lib/post-data.ts`, `src/lib/categories.ts`, `src/lib/related.ts` |
| Wiki links, references, backlinks and previews | `src/lib/markdown/remark-wiki-links.ts`, `src/lib/markdown/remark-citations.ts`, `src/lib/markdown/rehype-post-links.ts`, `src/lib/post-links.ts`, `src/components/PostConnections.astro`, `src/components/PostLinkPreview.astro` |
| Revision history | `src/lib/content-schema.ts`, `src/components/PostRevisions.astro` |
| Steps, file trees and local image dimensions | `src/lib/markdown/remark-callouts.ts`, `src/styles/list-blocks.css`, `src/lib/markdown/rehype-image-dimensions.ts` |
| Homepage, navigation and appearance | `src/config/presentation.ts`, `src/components/HomePage.astro`, `src/components/Sidebar.astro`, `src/lib/sidebar-card.ts`, `src/lib/navigation.ts`, `src/components/SiteHeader.astro` |
| Comment providers | `src/lib/comments.ts`, `src/lib/comments-client.ts`, `src/components/Comments.astro` |
| Author commands and upgrades | `scripts/cli.ts`, `scripts/new.ts`, `scripts/doctor.ts`, `scripts/upgrade.ts` |
| CI and visual regression | `.github/workflows/ci.yml`, `tests/visual/` |
| Manual npm releases | `.github/workflows/publish.yml`, `scripts/npm-package-lock.mjs` |
| Routes | `src/pages/` |
| Shared layout | `src/layouts/BaseLayout.astro` |
| Post layout | `src/layouts/PostLayout.astro` |
| Reading preferences and progress | `src/components/ReadingPreferences.astro`, `src/components/ReadingProgress.astro`, `src/components/ContinueReading.astro`, `src/lib/reading-progress.ts`, `src/lib/track-reading.ts` |
| Article media and gestures | `src/lib/article-media.ts`, `src/components/ImageLightbox.astro` and media loaders |
| Reusable components | `src/components/` |
| Global tokens and Markdown styles | `src/styles/global.css`, `src/styles/citations.css` |
| Social SVG icons | `public/assets/social/` |
| Product overview and quick start | `README.md`, `README.zh-CN.md` |
| Configuration, writing, deployment and upgrades | `docs/configuration.md`, `docs/writing.md`, `docs/deployment.md` and their `.en.md` counterparts |
| Architecture and contributor guidance | `docs/development-guide.md` |
| Visual acceptance rules | `docs/design-handoff.md` |

Do not create a second source of truth for an existing responsibility.

---

## 4. Configuration Rules

`sorapaper.ts` is the user-facing configuration entry.

Use it for:

- site metadata;
- author information;
- avatar and social links;
- Now card;
- optional features exposed by the current config types;
- color schemes;
- navigation labels;
- hero text;
- page, search, footer, and article copy.
- social links. Their icons are matched from `public/assets/social/` by `icon` first, then by `label`.

Internal defaults live in:

- `src/config/theme.ts`
- `src/i18n/ui.ts`

Current merge rules:

- objects merge recursively;
- arrays are replaced by root configuration;
- primitive values are replaced by root configuration.

These rules are part of the public contract. Do not change them silently.

When adding a public config field:

1. Update `src/config/types.ts`.
2. Add the internal default.
3. Expose an example in `sorapaper.ts`.
4. Update all consumers.
5. Update README.
6. Consider old user configurations.
7. Run type and build checks.

Do not ask normal theme users to edit internal default files.

---

## 5. Routing and i18n

Keep routes without visible locale prefixes.

Current routes include:

- `/`
- `/archive/` (timeline) and `/archive/#series` (series overview)
- `/page/[page]/` (page 2 onward)
- `/categories/`
- `/categories/[category]/`
- `/tags/`
- `/tags/[tag]/`
- `/series/` (legacy redirect to the series view)
- `/series/[series]/`
- `/posts/[...slug]/`
- `/about/`
- Optional personal pages at `/moments/`, `/photos/`, `/photos/[album]/`, `/projects/`, `/collections/` and `/stats/`
- `/friends/`
- `/rss.xml`
- `/pagefind/`

Language behavior:

- Shared pages default to `site.defaultLocale` (Chinese by default). Articles have their own language.
- The active locale is stored in `localStorage.locale`.
- It is reflected on `html[data-locale]`.
- Shared pages may use `[data-lang]` visibility rules.
- Translated posts should share the same `translationKey`.

When adding translated content:

- set `lang: zh` or `lang: en`;
- reuse the same `translationKey`;
- keep language-specific tags consistent;
- handle missing translations safely.

Do not hard-code visible copy in reusable components when it belongs in configuration or i18n.

---

## 6. Astro and Component Rules

Prefer:

- static Astro pages;
- Content Collections;
- `.astro` components;
- build-time processing;
- CSS variables;
- small, focused components.

Add client-side JavaScript only when interaction requires it.

When JavaScript or hydration is necessary:

- keep it isolated;
- use the narrowest hydration strategy;
- prefer `client:visible` or `client:idle` over `client:load`;
- do not hydrate an entire page for a small interaction.

Before creating a component:

1. Search `src/components/`.
2. Inspect similar components.
3. Reuse or extend existing behavior when possible.

Avoid:

- duplicated components;
- page-specific assumptions in shared components;
- large components mixing unrelated responsibilities;
- hidden global side effects;
- unnecessary UI frameworks or dependencies.

---

## 7. Content and Post Rules

When adding or changing a post field:

1. Update the shared schema in `src/lib/content-schema.ts`. Keep loader registration in `src/content.config.ts`.
2. Update `src/lib/posts.ts` if behavior changes.
3. Update related layouts and components.
4. Update example frontmatter.
5. Update README and development documentation.
6. Check existing posts without the new field.
7. Check RSS and search output when relevant.
8. Run validation.

Do not silently rename frontmatter fields.

Keep link indexing after URL rewriting and encryption. Use the shared `indexPostLinks` diagnostics in both the build and doctor. Test Markdown and MDX with missing targets, draft posts, private content and a non-root base. Never derive public backlinks by scanning raw article text.

When changing the encryption or link pipeline, include an Astro build with an encrypted MDX fixture. Astro's MDX integration normalizes data attributes differently from the Markdown processor used by doctor. Verify that the public output excludes private text, links and inline passphrases.

Prefer optional fields with safe defaults when possible.

---

## 8. Visual Rules

Preserve the SoraPaper style:

- content first;
- soft gradients;
- glass-like cards;
- large rounded corners;
- gentle shadows;
- calm typography;
- restrained animation;
- comfortable reading width;
- low client-side JavaScript.

Reuse tokens from `src/styles/global.css`, including:

- `--bg`
- `--bg-soft`
- `--surface`
- `--surface-strong`
- `--border`
- `--text`
- `--muted`
- `--primary`
- `--secondary`
- `--accent`
- `--tag`
- `--radius-*`
- `--shadow-*`
- `--container`
- `--article`

Do not:

- hard-code a second color system in components;
- add heavy animations;
- widen article pages excessively;
- redesign unrelated areas;
- hide duplicated markup with CSS when it should be removed.

Check visual changes in:

- light and dark mode;
- mobile and desktop;
- Chinese and English;
- long text and missing optional content.

Update `docs/design-handoff.md` when the visual contract changes.

---

## 9. Accessibility and SEO

UI changes must preserve:

- semantic HTML;
- keyboard access;
- visible focus states;
- heading hierarchy;
- accessible labels;
- meaningful image `alt` text;
- sufficient contrast;
- reduced-motion support.

When changing routes, layouts, or post metadata, check:

- page title;
- description;
- canonical URL;
- Open Graph metadata;
- language metadata;
- RSS;
- search index;
- sitemap behavior if configured.

Do not duplicate metadata already generated by existing layouts.

---

## 10. Development Workflow

Use TypeScript for theme code, Astro configuration, Markdown plugins, author tools and tests. For modules run directly by Node, use erasable syntax, type-only imports and explicit relative `.ts` extensions. Keep the packaging hook (`scripts/npm-package-lock.mjs`) in JavaScript. Test the template with the published npm initializer in `tests/initializer.ts`. Astro `is:inline` scripts must remain valid browser JavaScript.

Before editing:

1. Inspect `git status`.
2. Identify whether the task affects config, i18n, content, routes, layouts, components, styles, build, or docs.
3. Read the nearest implementation.
4. Search for similar behavior.
5. Identify compatibility and documentation impact.
6. Avoid touching unrelated files.

Before choosing whether to introduce a dependency for a new feature:

1. If the feature is core to SoraPaper's writing, rendering, configuration, or reading experience, prefer owning the implementation when detailed control over performance, security, output, or UX matters. If a third-party package is still useful, wrap it behind a local adapter.
2. If the feature is not core and a mature, maintained, widely used package exists, prefer that package over reimplementing complex behavior.
3. If a custom implementation would have many edge cases or high correctness risk, prefer a proven package.
4. If the package is too heavy, too invasive, poorly licensed, or mismatched with the static-first style, build a lighter local version or choose a smaller package.
5. If the solution may be replaced later, hide the dependency behind a narrow adapter or helper boundary; otherwise keep direct usage centralized.

During implementation:

- keep changes focused;
- update types with implementation;
- update tests with behavior;
- prefer existing patterns;
- avoid speculative refactoring;
- avoid repository-wide formatting;
- do not overwrite unrelated user changes;
- do not edit plan files unless explicitly asked.

Do not manually edit generated files such as:

- `.astro/`
- `dist/`
- generated type files
- generated RSS or search output

---

## 11. Documentation Rules

Keep both READMEs focused on the product overview and quick start. Update the relevant Chinese and English guides in `docs/` alongside the README links when users need to know about the following topics.

- setup;
- commands;
- configuration;
- frontmatter;
- features;
- deployment;
- migration.

Update `docs/development-guide.md` when changing:

- architecture;
- extension points;
- content flow;
- config flow;
- debugging or contributor workflow.

Update `docs/design-handoff.md` when changing:

- visual language;
- design tokens;
- reusable UI rules;
- acceptance criteria.

Update `AGENTS.md` when the repository structure or required development process changes.

If a meaningful change does not require documentation updates, explain why existing docs remain accurate.

---

## 12. Validation

Use repository scripts from `package.json`.

Preferred commands:

```bash
pnpm run check
pnpm exec astro build
```

Run additional scripts when available and relevant:

```bash
pnpm run lint
pnpm run test
pnpm run doctor
pnpm run format:check
```

Minimum expectations:

| Change | Required checks |
|---|---|
| Config or types | check and build |
| Content schema | check, build, representative content |
| Component or layout | check, build, visual review |
| Route | check, build, route review |
| i18n | check, build, both locales |
| Style | check, build, responsive and theme review |
| Build config | check, build, deployment behavior |

PowerShell fallback when pnpm requires CI mode:

```powershell
$env:CI="true"; pnpm run check
$env:CI="true"; pnpm exec astro build
```

Known notes:

- Astro or Zod deprecation messages may be non-blocking warnings.
- If `.astro/content.d.ts` causes a generated-file write error, remove `.astro/` and retry.
- Never commit `.astro/`.

When a check fails:

1. Determine whether the current change caused it.
2. Fix related failures.
3. Re-run the failed command.
4. Re-run the full applicable validation.
5. Report unrelated failures accurately.

---

## 13. Git and File Safety

Before finishing, review:

```bash
git status
git diff --check
git diff --stat
git diff
```

Check for:

- unrelated changes;
- generated files;
- duplicated code;
- debug output;
- secrets;
- accidental lockfile changes;
- stale implementations.

Do not:

- commit unless explicitly asked;
- revert unrelated changes;
- force-push or rewrite history unless asked;
- switch package managers;
- manually edit lockfiles;
- commit `node_modules/`, `.astro/`, or `dist/`;
- upgrade unrelated dependencies;
- silently introduce breaking changes.

---

## 14. Common Task Checklist

### Add site copy

1. Update `sorapaper.ts`.
2. Add types if needed.
3. Add internal defaults.
4. Update all locales.
5. Update docs if the config shape changed.
6. Run check and build.

### Add a page

1. Add the route under `src/pages/`.
2. Use `BaseLayout`.
3. Use config or i18n for visible text.
4. Reuse existing components.
5. Update navigation and defaults if built in.
6. Update docs.
7. Check locales, themes, metadata, and responsive behavior.
8. Run validation.

### Add a post field

1. Update the content schema.
2. Update helpers and consumers.
3. Add example frontmatter.
4. Preserve old content where possible.
5. Update docs.
6. Check RSS and search if relevant.
7. Run validation.

Keep local link checks in `scripts/doctor.ts` aligned with new static routes.

After building the default demo, follow `tests/visual/README.md` for Chrome regression checks. Keep Playwright in its own workspace. Test upgrade writes only in disposable site copies and preserve dry-run behavior. Verify that comments make no third-party requests before a reader opts in.

Use `enabledPages` and `getAlbums` for the About navigation, personal routes and doctor. Keep disabled collections optional. Derive writing stats from published posts after encryption and test both Markdown and MDX. Only expose the allowed photo metadata when a local photo opts in.

For article enhancements, check a post without headings and one with content added after unlock. Reuse `onArticleMedia` for media initialization. Keep auxiliary controls out of the Pagefind index and verify reading and search still work with storage blocked.

### Add an optional feature

1. Add the type.
2. Add the default.
3. Expose it in `sorapaper.ts`.
4. Gate behavior at the narrowest boundary.
5. Test enabled and disabled states.
6. Update docs.
7. Run validation.

---

## 15. Completion Checklist

Before declaring completion:

- [ ] Relevant code and documentation were read.
- [ ] The change is focused.
- [ ] Existing patterns were reused.
- [ ] Config, types, defaults, and consumers remain synchronized.
- [ ] i18n keys and locales remain synchronized.
- [ ] Content schema and helpers remain synchronized.
- [ ] Backward compatibility was considered.
- [ ] Tests or representative validation were added when applicable.
- [ ] `pnpm run check` was run or accurately reported.
- [ ] Production build was run or accurately reported.
- [ ] Visual behavior was reviewed when applicable.
- [ ] Mobile, desktop, light, dark, zh, and en were considered.
- [ ] Documentation remains accurate.
- [ ] Generated files are not included.
- [ ] The final diff contains no unrelated changes.

---

## 16. Final Response Format

Report:

### Summary

What changed.

### Main Files

Which files matter and why.

### Behavior and Compatibility

User-visible behavior, config impact, and migration needs.

### Documentation

What documentation changed, or why no update was required.

### Validation

Commands actually executed and their results.

Example:

```text
PASS     pnpm run check
PASS     pnpm exec astro build
NOT RUN  visual regression tests — not configured
```

### Remaining Risks

Warnings, limitations, pre-existing failures, or follow-up work.

Never mark an unexecuted command as passed.
