# Configure SoraPaper

[SoraPaper](../README.md) · [中文](configuration.md)

Edit [`sorapaper.ts`](../sorapaper.ts) in the site root. Objects merge recursively and arrays replace the entire list. The snippets below show fields inside the configuration object.

[Homepage](#homepage-and-navigation) · [Appearance](#custom-appearance) · [Comments](#article-comments) · [Reading and search](#reading-and-search) · [Personal space](#personal-space)

## Site and language

- Set the name and description in `site` and your profile, avatar, and social links in `author`. See [deployment](deployment.en.md#deploy) for the public URL and base path.
- Shared pages start in `site.defaultLocale`. Direct article links use the article language. Customize interface text in `ui.zh` and `ui.en`.
- Set `error` and `ariaClose` under `ui.zh.search` and `ui.en.search` for search errors and the close button’s accessible label.
- Under `ui.zh.article` and `ui.en.article`, set `copyManually` and `qrUnavailable` to customize the messages shown with a selectable link when clipboard access or QR rendering fails.
- Under `ui.zh.code` and `ui.en.code`, set `source`, `copy`, `copyLabel` (accessible name), `expand` and `collapse`. A fence’s `linkText` overrides the source label. Controls follow the language of the post or moment. Moments without a language use `site.defaultLocale`.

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

- Use a positive integer for `postsPerPage`. Rebuild and replace the deployed output to retire obsolete pages. The hero appears only on the first page. Later pages start with the feed. Set `hero.enabled` to `false` to start the first page with the feed too or set `artwork` to `false` to hide the paper plane.
- In `ui.zh` and `ui.en`, set `hero.eyebrow` to the line above the title or an empty string to omit it. Use `hero.chips` for the topic list or `[]` to hide it. Set `home.pinned` for the accessible label on the pin icon.
- The demo `sidebar` order is `profile`, `now`, `moments`, `categories`, `recentUpdates`. Add `tags` for popular tags. Moments and recent updates appear on page one only. Recent updates show up to three posts. Empty modules disappear. Use `[]` for a single column.
- Enable `space.moments` and add `"moments"` to `home.sidebar` to show recent moments in the current language. Set `home.momentsLimit` to a positive integer (default 3). On mobile, a link beside the feed heading opens the timeline. Customize “View all moments” under `ui.en.sidebar.browseAllMoments`.
- Custom cards accept a string or a `{ zh, en }` pair for both `title` and `markdown`. Use paragraphs, lists, emphasis, inline code and links. Raw HTML is disabled. Keep headings, images and fenced code in articles.
- Navigation accepts `home`, `archive`, `categories`, `tags`, `series`, `about`, `friends`, `rss` and personal page names. Series opens the archive's series view. Disabled personal sections are omitted. An empty list keeps the brand and controls. Custom links take a shared or bilingual `label` and a site-root path, fragment, HTTP(S) or mailto URL. Omit the deployment prefix in site paths.

## Custom appearance

The default glass blur is 12px. Explicit `appearance.glassBlur` values, including 0 and the previous 18px setting, still take precedence after an upgrade.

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

Existing configurations still work. Without `site`, the theme uses a configured `sans`, then a configured `serif`, then the built-in sans-serif stack. The `sans` and `serif` stacks also supply the alternate typefaces in Reading settings. Saved choices persist. Select Default under Typeface to follow the site again without changing other reading preferences.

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

Third-party resources load only when a reader clicks the button. Failed loads can be retried. Threads use the article path including the deployment prefix. Translations have separate threads. Changing paths may require migrating discussions at the provider. Keep credentials out of the configuration. Third-party scripts run on the page and can access unlocked content. Set `comments: false` in the frontmatter of sensitive posts.

## Reading and search

These options default to `true`, including on sites with older configuration files. Set individual fields to `false` in the corresponding object in `sorapaper.ts` to opt out.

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

Open **About** to browse the five optional sections. The example site enables all five. Existing configurations without `space` keep them off. To publish only photos and writing stats, replace the top-level `space` block in `sorapaper.ts` with this one.

```ts
space: { photos: true, stats: true, photoDownloads: false },
```

Each enabled section loads one `.md` file per item from its folder under `src/content/`. Use the [author commands](writing.en.md#create-content) or copy the bundled examples, set `draft: true` to hide unfinished entries and run `pnpm run doctor`. Only moments use a Markdown body. Names, captions and descriptions accept a string or a pair such as `{ zh: 天空, en: Sky }`. Customize interface text in `ui.zh.space` and `ui.en.space`.

| Page | Folder | What to write |
| --- | --- | --- |
| `/moments/` | `moments/` | Give each note a `date` and optional `lang`, `mood`, `tags` and public `summary`. The language defaults to the site language. If you omit `summary`, the sidebar shows up to 55 characters of public prose after encryption, falling back to mood, tags or date. |
| `/photos/` | `photos/` | Set `src`, `alt` and `date`. Set `album: autumn` to create `/photos/autumn/`. Add an optional `albumTitle` or a paired `live` video. |
| `/projects/` | `projects/` | Supply `name` and `description`. Optional fields include `status` (active, paused, archived), `order` (ascending), `tech`, `cover`, `repository`, `demo` and `related`. |
| `/collections/` | `collections/` | Supply `name` and `kind` (book, movie, music). Add `creator`, `status` (planned, current, finished), `rating` (0–5), `date`, `note`, `cover`, `href` or `related`. |
| `/stats/` | Generated from posts | View monthly totals in UTC, public word counts, translation coverage, tags, categories, series and recent updates for the selected language. |

Use site-root paths for local files. For a local photo, opt in with `exif: true` to read camera, lens and exposure from its header at build time. Manually entered `camera`, `lens` and `exposure` take priority. GPS coordinates are excluded from the display. **Files in `public/` are served unchanged**, even when a photo is a draft or the download link is off. Remove sensitive metadata before uploading.

Project and shelf entries can link to posts with `related: [astro-theme-design]`. The theme looks up published translations by `translationKey`. Set `seriesTotal: 4` on one post per language to show a series target. Without a target, stats show only the published count. Word counts estimate visible prose after encryption, counting each Han character and each run of letters or digits. Code, diagrams and private blocks are excluded. RSS and search remain focused on articles.
