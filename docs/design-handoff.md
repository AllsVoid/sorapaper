# SoraPaper Design Handoff

This document keeps implementation aligned with the design direction.

For detailed architecture, development workflow, extension points and bug-fixing guidance, see `docs/development-guide.md`.

## Non-Negotiable Principles

- Content stays first. Article pages must remain calm, readable and fast.
- Visual atmosphere comes from soft gradients, glass cards, rounded corners and subtle decorative shapes.
- JavaScript stays optional and small. Static rendering is the default.
- Chinese and English experiences should stay structurally equivalent unless a page intentionally has locale-specific content.
- New UI must use design tokens from `src/styles/global.css`.

## Visual Tokens

Use these token categories instead of one-off values:

- Colors: `--bg`, `--bg-soft`, `--surface`, `--surface-strong`, `--text`, `--muted`, `--primary`, `--secondary`, `--accent`.
- Radius: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`.
- Shadow: `--shadow-card`, `--shadow-soft`.
- Width: `--container`, `--article`.
- Use `--font-site` for the interface, headings and prose. Use `--font-mono` for code, filenames and file trees. Keep `--font-sans` and `--font-serif` for reader preferences and older configurations.

See the [v1.6 design trial](v1.6-design.md) for the baseline and verification matrix. Use `glass` for raised cards, with a thin border and a 12px default blur. Light mode uses a soft shadow. Dark mode separates surfaces with borders. Use `--primary` for readable links, `--secondary` for the sky tint and `.page-title` for shared index headings.

## Page Requirements

Global layout:

- The background gradient reaches the top edge at scroll position zero. Fade it into the page color from 32rem to 40rem so neither edge has a seam. Keep the sticky header inset by 1rem.
- Main page containers should use the shared `--container` token and adapt to the viewport, targeting about 80% of desktop screen width instead of fixed pixel caps.
- Small screens may use near-full-width containers to preserve readability and avoid overly narrow content.

Homepage:

- Sticky glass navigation. Keep the brand and actions reachable with long link labels. The default English links including RSS must fit at 1025px. Only the link row may scroll horizontally for custom labels. A hidden navigation list leaves no empty row. At 64em and below (1024px with a 16px default font) use a native popover for links and keep the tools in one row. Keep the scrollable link row as the fallback for browsers without popover support. Close the menu on focus exit and return search focus to a visible control. A menu left open without scripts must not cover the desktop page.
- Use a solid heading in the site typeface, plain topics and an optional static folded paper plane with palette-aware fills. Omit blank eyebrow copy. Show the hero only on page one. On subsequent pages and when the hero is off, use the feed title as the page heading and h2 for post titles.
- Latest post list on the left. Put titles before summaries and metadata. Only pinned posts get a pin. Keep desktop covers at 3:2 and phone thumbnails square even when the summary wraps. At 375 × 812 the demo must show the full first title and the beginning of its summary without scrolling.
- Render the configured cards on the right, in order. With no cards, center the feed and align the hero to the same width.
- Sidebar moves below posts on tablet and mobile.
- On short pages the footer reaches the bottom of the viewport. On longer pages it follows the content in normal flow. Separate the copyright and localized attribution with a spaced middle dot.
- Keep the previous/next page links under the post list. On page one the demo places Moments below Now with a link to the full timeline. Both Moments and recent updates default to three items. Respect `home.momentsLimit`. Below 941px keep the sidebar after posts and link to Moments beside the feed heading when the card has entries. Wrap long card titles, tags and links.
- Check 24px and 32px browser defaults for reachable links and an undistorted logo. Custom palettes take precedence over matching built-in colors in both modes. Review contrast in both modes, including the fallback when no dark overrides are supplied. Check zero blur, scaled corners and reduced motion.
- Above the first page of posts, show at most one resume card for the active language. Omit it when there is no eligible history.

Article page:

- Align the title, description, tags, date and reading time to the centered reading column. Keep the title at 32–64px and balance long lines.
- Body width should remain close to `--article`.
- Floating TOC appears only above 1080px. At 1440px reserve 180px per side and a 20px gap around the 752px default reading column. Honor the reader’s width override.
- Article series navigation uses a sticky, internally scrollable left sidebar on wide screens, hides its scrollbar, clamps long post titles to two lines with full text on hover or focus, and moves below the article body on smaller screens. Keep the article before the series in keyboard order. Moving focus alone must not discard reading progress.
- Code blocks should use the Apple-style window chrome, readable Shiki colors, accessible copy controls, optional line numbers, highlighted lines and restrained diff colors in both themes. Check small code tokens against highlighted and diff backgrounds at 4.5∶1 or higher. Keep filename case and wrap long names. With a source link, move the actions to their own row below 21.25rem of code block width. Verify localized labels and 44px touch targets at 320, 360, 375 and 414px.
- Math formulas should use KaTeX rendering, keep inline formulas aligned with surrounding text, and allow wide block formulas to scroll horizontally without widening the article.
- Footnotes should remain quiet, readable and inside the article width, with clear back references and visible target states.
- Heading anchors should stay subtle, appear on hover or focus on larger screens, remain keyboard accessible, and avoid shifting heading layout. On phones reserve a position at the right of the first line so the anchor never wraps by itself.
- Standard Markdown images and `:::img` image blocks should stay centered, responsive and visually quiet; image block scaling should remain relative to the article body width. Live Photo blocks must keep a stable aspect ratio, show the still image without JavaScript, and only add subtle playback affordance.
- `:::gallery` should reuse `:::img` inside either a calm full-width carousel or a restrained playing-card stack. Controls must remain keyboard accessible, swipe gestures must not block vertical page scrolling, rear cards should stay visually secondary, rounded media must use a single clipping boundary without corner seams, `rounded="false"` must produce square corners, and all images must fall back to normal document flow without JavaScript.
- Standard Markdown blockquotes should use a compact article-surface card with a subtle quote mark, token-based border, soft shadow and a secondary type scale smaller than the article body; single-paragraph quotes must not inherit oversized vertical spacing, while multi-paragraph, list and nested content must remain readable.
- Markdown callouts must use a softly tinted title bar with a small standalone icon, keep the body on a plain article surface, distinguish note, info, tips, warning, success and error with restrained colors, and remain readable in both themes. Details and tabs should keep the same quiet article-surface treatment and work without client-side JavaScript.
- `::music` and `::video` embeds should use `provider` plus a platform-native `ref` as their canonical authoring form while retaining URL and legacy directive compatibility. NetEase, QQ Music and local audio use APlayer with a retry button on failure. Spotify and video use lazy official iframes. Keep a source link visible below every player. Music remains compact and video uses 16:9 with a minimum height of 200px for YouTube. Keep autoplay disabled and fit embeds within the article in both light and dark themes.
- Mermaid diagrams should render inside a quiet article-surface card, use existing color tokens for light and dark themes, keep wide diagrams scrollable within the article width, provide a keyboard-accessible SVG enlargement preview, and preserve readable source fallback when JavaScript is unavailable or rendering fails.
- Generated Open Graph images should reuse the SoraPaper visual language: soft gradients, glass-like card surfaces, readable title hierarchy, restrained decorative shapes and stable 1200x630 social-card dimensions.
- The article share panel should stay compact and optional, use the same glass card language, keep buttons keyboard accessible, and provide a QR fallback for WeChat instead of assuming platform-specific JavaScript SDK access.
- The article license notice should appear quietly at the end of the body, use the configured CC BY 4.0 or CC BY-NC 4.0 canonical license link, and remain readable in both themes and locales.
- Keep related links inside the reading column after adjacent-post navigation. Long titles wrap. Omit empty recommendations.
- Put mentioned posts and backlinks before adjacent-post navigation. Use one quiet card with a count for each nonempty direction. Stack columns on narrow screens and wrap long titles. Keep automatically recommended posts distinct from links already in the card.
- Use a subtle dotted underline on Wiki links and compact, numbered superscripts for citations. Reference entries include a separate return link per occurrence. Highlight the target and leave room above it for sticky navigation on desktop and mobile.
- Keep post previews inside the viewport on hover and keyboard focus. Escape dismisses the card without moving focus. A single tap follows the original link.
- Show revision history in a collapsed disclosure above the license. Keep dates readable when summaries wrap on a phone.
- Use numbered circles for tutorial steps and aligned folder and file icons for nested paths. Preserve ordered list numbering and keep narrow layouts free of page-level overflow.
- Anchor sharing to the metadata row. For viewports up to 760px wide or 500px tall, use two columns of touch targets at least 44px high. Expand the WeChat code on demand and keep it visible when the panel scrolls. On larger screens show the code when the panel opens. Keep the entire panel, its focused WeChat toggle and the expanded code in view after the heading reflows on rotation, including at 568 × 320. Ensure the entire code is visible on desktop. Offer a selected read-only URL and announce failures when the clipboard or QR code is unavailable. Escape restores focus to the trigger.
- Group sharing and reading settings together. Provide a live sample, keyboard-accessible options and reset. Default to the site font for both the sample and article. Check that a reader’s font override survives reload and leaves navigation and code unchanged. Keep a visible exit in focus mode while hiding the sticky navigation, series and contents.
- The article body must stay visible at mobile widths even with no headings. Progress prompts stay in flow and never override section links.
- Image previews should use the available viewport while retaining the image ratio. Keep controls reachable, focus the original image on close, and preserve taps on linked images. A swipe must not open a link or preview.
- Search supports Ctrl / Cmd + K, arrows, Enter and Escape. Keep the input and result count visible as the list scrolls. Use the muted text color at full opacity for the search placeholder. The clear-history action appears only when there are saved terms.

Archive, categories and tags:

- Keep one Archive link in the site navigation. Inside the archive, show a compact switch between Timeline and Series with a clear selected state. Series cards link to posts in reading order. Use the same localized count on the card and detail page, including the singular English form.
- Default to a compact timeline with fine row dividers, year markers, optional thumbnails, concise metadata and clipped summaries.
- Use soft page headers and generous spacing.
- Category cards show the name and localized post count. The grid collapses to one column on narrow screens. Detail pages reuse the post card.
- Use h2 for post titles on tag and series detail pages. Keep the localized tag count separate from any custom description. The tags page uses a weighted typography cloud: larger, stronger and more saturated words indicate higher post counts, while hover/focus can reveal the exact count.

About and friends:

- Use the same glass card language.
- Avoid dense grids on mobile. Friend names and tags wrap even without spaces, leaving the avatar intact.
- Keep personal sections under About. Group the enabled links in one panel with a single column on phones. Keep the profile and theme notes visually distinct. Wrap the section switcher on narrow screens and distinguish the current page with an outline and `aria-current`.
- Keep moments on a readable single track. Center single photos and limit sets of two or four to two columns. Let album photos retain their proportions and keep captions with each image. Ordinary photos use the article lightbox. Live Photos keep their fallback image when playback is unavailable.
- Check cards with long names, missing covers and no related links. Show numeric monthly counts on the writing heatmap. Its description stays visible when only the table scrolls horizontally. Give the table a subtle edge shadow while more months remain to the right.

## Content Model

Posts use the shared schema in `src/lib/content-schema.ts`. Required fields are `title`, `description` and `pubDate`. Optional fields provide richer theme behavior:

- `lang`
- `translationKey`
- `updatedDate`
- `tags`
- `category`
- `related`
- `references`
- `draft`
- `cover`
- `series`
- `seriesOrder`
- `toc`
- `pinned`
- `comments`

Friend links use the `friends` collection with `name`, `description`, `href`, optional `avatar` and `tags`.

Localized UI lives on clean routes without `/zh` or `/en` prefixes. The language toggle stores the current locale in `localStorage.locale`.

## Acceptance Criteria

- Review the production homepage in both languages. Keep the sky tint behind the hero, readable links and a distinct first post. Update the release preview after visual sign-off.
- Lighthouse performance should target 90+ after installing dependencies and building.
- No horizontal scrolling at 375px viewport width.
- Expanded code blocks should grow within the article or moment card. Keep copy and collapse controls visible after unlocking content and on wide screens.
- Light and dark modes must both pass practical readability checks.
- Search, RSS, archive, tag pages and post rendering should work without backend services.
- Search and RSS should remain available without backend services; Pagefind search assets are generated at `/pagefind/` and results are filtered by the current locale.
- New visual components should not introduce hard-coded color palettes outside the token system.

## Optional Integrations

- When comments are off, leave no placeholder or third-party requests. When on, show a short privacy notice and a keyboard-accessible load button at the end of the article. Announce failures and keep retry available.
- Keep Pagefind focused on article content. Exclude comment widgets, controls and navigation.
- Keep analytics opt-in and generate static Open Graph cards from post metadata.
