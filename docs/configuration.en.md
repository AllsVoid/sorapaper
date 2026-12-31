# Configure SoraPaper

[SoraPaper](../README.md) · [中文](configuration.md)

Edit [`sorapaper.ts`](../sorapaper.ts) in the site root. Objects merge field by field. Arrays replace the entire list. The examples show only the fields to change.

[Homepage](#homepage-and-navigation) · [Appearance](#custom-appearance) · [Comments](#article-comments) · [Reading and search](#reading-and-search) · [Personal space](#personal-space)

## Site and language

- Set the name and description in `site` and your profile, avatar, and social links in `author`. See [deployment](deployment.en.md#deploy) for the public URL and base path.
- Shared pages start in `site.defaultLocale`. Direct article links use the article language. Customize interface text in `ui.zh` and `ui.en`.
- Set `footer.startedAt` to the site launch date or leave it blank to hide the uptime counter. Use `footer.icp.number`, `footer.publicSecurity.number` and `footer.publicSecurity.href` for Chinese registration details.
- Set `codeBlocks.copyButton` and `codeBlocks.lineNumbers` to show or hide the copy button and line numbers. The toolbar follows the post or moment language. Moments without a language use `site.defaultLocale`.

| Interface text | Fields |
| --- | --- |
| `ui.zh.search`, `ui.en.search` | `error` sets the search error message. `ariaClose` names the close button for screen readers. |
| `ui.zh.article`, `ui.en.article` | `copyManually` appears when clipboard access fails and `qrUnavailable` when the QR code fails to load. Readers can copy the link in either case. |
| `ui.zh.code`, `ui.en.code` | `source` labels the source link unless the code fence sets `linkText`. `copy` and `copyLabel` set the visible and accessible labels for the copy button. `expand` and `collapse` label the size controls. |

## Homepage and navigation

The default site shows navigation, a hero and six posts per page. On narrow screens, use the menu button to open the navigation links.

```ts
home: {
  postsPerPage: 8,
  momentsLimit: 3,
  hero: { enabled: true, artwork: false },
  sidebar: [
    "profile", "moments", "tags", "recentUpdates",
    { title: { zh: "精选", en: "Picks" }, markdown: "[Series](/archive/#series)" }
  ]
},
navigation: [
  "home", "archive", "categories", "projects", "about", "rss",
  { label: { zh: "代码", en: "Code" }, href: "https://github.com/", newTab: true }
],
```

- Set `postsPerPage` to a positive integer. Rebuild and replace the deployed directory to remove old pages. The hero appears only on page one. Set `hero.enabled` to `false` to hide it or `artwork` to `false` to hide just the paper plane.
- In `ui.zh` and `ui.en`, set `hero.eyebrow` to the line above the title or an empty string to omit it. Use `hero.chips` for the topic list or `[]` to hide it. Set `home.pinned` for the accessible label on the pin icon.
- `home.sidebar` sets the card order. The demo uses `profile`, `now`, `moments`, `categories`, `recentUpdates`. Edit the top-level `now` fields to change the Now card. Add `tags` for popular tags. Empty cards disappear. Use `[]` for a single column. Only page one shows moments and up to three recent updates.
- Enable `space.moments` and add `"moments"` to `home.sidebar`. The sidebar shows moments in the current language. Set `home.momentsLimit` to a positive integer (default 3). On phones, a link beside Latest posts opens the timeline when there are moments to show. Edit `ui.en.sidebar.browseAllMoments` to change the "View all moments" label.
- Custom cards accept a string or a `{ zh, en }` pair for both `title` and `markdown`. Use paragraphs, lists, emphasis, inline code and links. Raw HTML is disabled. Keep headings, images and fenced code in articles.
- Navigation accepts `home`, `archive`, `categories`, `tags`, `series`, `about`, `friends`, `rss` and personal page names. Series opens the archive's series view. Disabled personal sections are omitted. An empty list keeps the brand and controls. Custom links take a shared or bilingual `label` and a site-root path, fragment, HTTP(S) or mailto URL. Omit the deployment prefix in site paths.

## Custom appearance

`appearance.glassBlur` defaults to 12px. Upgrades keep explicit settings, including 0 and 18px.

Try `colorSchemes: ["forest", "paper"]` to enable the bundled forest example. The first entry is the default. Keep one scheme to hide the switcher. Define your own palettes in `customSchemes`.

```ts
customSchemes: {
  moss: {
    primary: "#38715c", background: "#f4f8f5", backgroundSoft: "#e3f1ec",
    dark: { primary: "#95d5b2", background: "#12241f", backgroundSoft: "#19372d" }
  }
},
colorSchemes: ["moss", "paper"],
appearance: {
  fonts: {
    site: '"HarmonyOS Sans", "HarmonyOS Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    mono: '"Maple Mono", "Maple Mono NF CN", "Maple Mono CN", "Maple Mono NF", Consolas, monospace'
  },
  radiusScale: 0.8, glassBlur: 12, reduceMotion: true
},
```

Use letters, numbers, underscores and hyphens in palette names. Both light and `dark` accept `primary`, `secondary`, `accent`, `background`, `backgroundSoft`, `text` and `muted` in `#RGB` or `#RRGGBB` format. Missing tokens keep the base value for that mode. Check text contrast in both modes. Radius scale ranges from 0 to 2 and glass blur from 0 to 48 pixels. The system reduced-motion preference still applies.

### Fonts

`appearance.fonts.site` applies to navigation, headings, pages and articles. Use `mono` for inline code, code blocks, filenames and file trees. The example prefers HarmonyOS Sans and Maple Mono and also supports HarmonyOS Sans SC and Maple Mono NF CN. Browsers try the installed families in order. The theme does not download fonts automatically.

If you omit `site`, the theme tries your `sans` setting, then `serif`, then the built-in sans-serif stack. Both `sans` and `serif` remain available in Reading settings. Readers keep their saved choices. Selecting Default under Typeface restores the site font without changing other preferences.

## Article comments

Comments default to `provider: "none"`. Set up a service first, then add its public settings to `sorapaper.ts`.

```ts
comments: {
  provider: "giscus",
  giscus: { repo: "owner/repo", repoId: "REPO_ID", category: "Announcements", categoryId: "CATEGORY_ID" }
},
```

- Find repository and category IDs in [Giscus setup](https://giscus.app/).
- For Twikoo, use `provider: "twikoo"` and `twikoo: { envId: "https://comments.example.org" }` or a CloudBase environment ID.
- For Waline, use `provider: "waline"` and `waline: { serverURL: "https://comments.example.org" }`.

The page loads the comment service when a reader clicks the button. Readers can retry if it fails. Each post path, including the deployment prefix, has its own thread. Translations have separate threads. If you change paths, you may need to move discussions at the provider.

Keep credentials out of the configuration. Third-party scripts can read unlocked content on the page. Set `comments: false` in the frontmatter of sensitive posts.

## Reading and search

These options default to `true` even in older configurations. Set a field to `false` to turn it off.

| Setting | Reader controls |
| --- | --- |
| `article.readingPreferences` | Open Reading settings below the title to preview text size, spacing, column width, typeface and background or reset them. Focus mode hides site navigation, series and contents. Press Escape or select Exit focus to return. |
| `article.rememberProgress` | Continue the latest unfinished article from the homepage or clear the current language’s history. A direct visit offers to resume. Section links take priority. |
| `article.lightbox` | Click a regular or gallery image, or press Enter or Space on it. Swipe, press the arrow keys or use the buttons to browse. Escape closes the preview. Linked images and Live Photos keep their original behavior. |
| `search.rememberRecent` | Opening a result saves the search term. Clear the input to reuse or delete the last five searches. Search still works with history off. |

Use Ctrl + K (⌘ + K on macOS) to open search, Up and Down to move, Enter to open a result and Escape to close. Load more results in batches of eight.

With `pnpm dev`, the first search builds a temporary index of published posts. This can take a moment on larger sites. Run `pnpm run build` and `pnpm preview` to verify the production index. Include `dist/pagefind/` when deploying.

Preferences stay in the current browser, scoped to the deployment path. Focus mode lasts only for the current page. Reading and search histories are separate for each language. Progress stores up to 20 paths and reading percentages, dropping each article when you reach the end. Layout or content changes can shift the restored position. If storage is blocked, search and temporary reading adjustments still work.

## Personal space

The demo lists all five sections on the About page. Omitting `space` disables them all. To show only photos and writing stats, replace the top-level `space` block in `sorapaper.ts` with this one.

```ts
space: { photos: true, stats: true, photoDownloads: false },
```

Use the [author commands](writing.en.md#create-content) or copy an example under `src/content/`. Each entry has its own `.md` file. Only moments need a Markdown body. Set `draft: true` to hide an entry. Names, captions and descriptions accept a string or a pair such as `{ zh: 天空, en: Sky }`. Edit labels in `ui.zh.space` and `ui.en.space`. Run `pnpm run doctor` before publishing.

| Page | Folder | What to write |
| --- | --- | --- |
| [Moments](writing.en.md#write-a-moment) `/moments/` | `moments/` | Set `date` and optionally `lang`, `mood`, `tags` and a public `summary`. The language defaults to the site language. Without a summary, the sidebar shows up to 55 characters of public text after encryption. If none remains, it shows the mood, tags or date. |
| `/photos/` | `photos/` | Set `src`, `alt` and `date`. Set `album: autumn` to create `/photos/autumn/`. Add an optional `albumTitle` or a paired `live` video. |
| `/projects/` | `projects/` | Supply `name` and `description`. Optional fields include `status` (active, paused, archived), `order` (ascending), `tech`, `cover`, `repository`, `demo` and `related`. |
| `/collections/` | `collections/` | Supply `name` and `kind` (book, movie, music). Add `creator`, `status` (planned, current, finished), `rating` (0 to 5), `date`, `note`, `cover`, `href` or `related`. |
| `/stats/` | Generated from posts | View monthly totals in UTC, public word counts, translation coverage, tags, categories, series and recent updates for the selected language. |

Use site-root paths for local files. For a local photo, opt in with `exif: true` to read camera, lens and exposure from its header at build time. Manually entered `camera`, `lens` and `exposure` take priority. GPS coordinates are excluded from the display. **Files in `public/` are served unchanged**, even when a photo is a draft or the download link is off. Remove sensitive metadata before uploading.

Use post slugs in `related: [astro-theme-design]` to link projects and shelf entries to articles. The theme uses `translationKey` to find a published translation in the current language.

Set `seriesTotal: 4` on one published post per series in each language to show progress. Without a target, stats show only the published count. Word counts include each Han character and each run of letters or digits in public prose. They exclude code, diagrams and encrypted text. RSS and search include only blog posts.
