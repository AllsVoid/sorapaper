# Deploy and update SoraPaper

[SoraPaper](../README.md) · [中文](deployment.md)

[Deploy](#deploy) · [Update safely](#update-safely) · [Travel migration](#travel-feature-migration) · [Commands](#commands) · [More documentation](#more-documentation)

## Deploy

Check the site and upload the generated `dist/` directory to a static host.

Before deployment, set the public address in `sorapaper.ts`:

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

For a GitHub Pages project site, use your account URL and repository path:

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

Run the checks and verify search in the local preview.

```bash
pnpm run check
pnpm run test
pnpm run build
pnpm preview
```

### Cloudflare Workers

Keep `wrangler.jsonc` committed and deploy the built site with this command.

```bash
npx wrangler deploy
```

In Cloudflare, set the build command to `pnpm run build` and the deploy command to `npx wrangler deploy`.

## Update safely

> [!WARNING]
> **Upgrading sites with encrypted MDX** — Earlier versions could expose the contents and inline passphrase of an MDX `:::encrypted` block. Rebuild and redeploy the site and search index, purge cached copies and replace any exposed secrets. Use environment variables for private passphrases.

SoraPaper is a complete site starter, so keep your configuration and content separate from upstream changes.

When upgrading from the JavaScript configuration, merge any custom Astro settings into `astro.config.ts` and remove the old `astro.config.mjs` after reviewing the changes. Update custom imports of renamed Markdown plugins to use `.ts`. Your `sorapaper.ts`, content and pnpm commands stay the same.

Back up your site, commit local changes, and read the [changelog](../CHANGELOG.md).

### Update a Git checkout

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

### Update a site created with npm create

Put clean copies of the new and original templates next to your site in separate directories. Run the commands below from **the new template directory (1.5 or later)**.

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# Back up your site and review the preview before applying changes
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

The default is a dry run. With `--apply`, the tool adds new theme files and updates files that match the original template byte for byte. Without `--base`, it only adds missing files. If your site already includes the tool, run it there with `--template ../new-template` instead of `--site`. It preserves content, configuration, `public/`, package manifests and lockfiles. It never deletes files. Exit code 2 means some items still require manual review even if safe changes were applied. Exit code 1 signals an error. Writes are per file with no batch rollback. Review the diff, merge the reported changes, install dependencies and run `pnpm run doctor` and `pnpm run build` in your site.

## Travel feature migration

Travel functionality has moved out of this theme. The `/travel/` routes, home-page travel cards, travel collection, bundled maps and sample entries have been removed. Move any existing travel content to the standalone project before upgrading. Remove `featureFlags` (including `travel` and `japanTravelMap`), `ui.*.nav.travel` and `ui.*.pages.travel*` overrides from older configurations. Blog post URLs and configuration merge behavior are unchanged.

## Commands

Install dependencies with `pnpm install --frozen-lockfile`. In the site directory, use `pnpm run cli` or `npm run cli` to list commands and `pnpm run cli --version` to read the local site's package version. These commands are equivalent.

```bash
pnpm run cli new post "Title" --dry-run
npm run cli -- new post "Title" --dry-run
```

If PowerShell resolves npm to `npm.ps1`, use `npm.cmd run cli -- new post "Title" --dry-run` or quote the separator as `'--'`. When upgrading an older site, merge `scripts.cli` if the tool flags `package.json` for review. Existing standalone scripts still work.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the local preview |
| `pnpm run check` | Run Astro type and content checks |
| `pnpm run test` | Test post data, language switching and Markdown rendering |
| `pnpm new --help` | List [content types and flags](writing.en.md#create-content) |
| `pnpm run new post "Title"` | Create a Markdown draft |
| `pnpm new moment "A small discovery"` | Create a moment draft |
| `pnpm run doctor` | Check configuration, content, internal links and local assets |
| `pnpm run cli doctor --json` | Report the post count, errors and warnings as JSON. Errors set exit code 1 |
| `pnpm run cli upgrade --help` | Same options and exit codes as `upgrade:theme`, with a dry run by default |
| `pnpm run upgrade:theme --help` | Show local template upgrade and preview options |
| `pnpm run build` | Create the production site in `dist/` |
| `pnpm run release:check` | Run the full npm release gate |

## Bugs and feature requests

Use the GitHub forms so reports include the details needed to act on them:

- [Report a bug](https://github.com/AllsVoid/sorapaper/issues/new/choose) — include the version, environment, reproduction steps, expected result, and relevant logs.
- [Request a feature](https://github.com/AllsVoid/sorapaper/issues/new/choose) — explain the problem, proposed outcome, and alternatives considered.

Please search existing issues first and never include passwords, tokens, or other sensitive data.

## More documentation

- [Configuration](configuration.en.md) · [Writing guide](writing.en.md)
- [Development guide](development-guide.md) — configuration, content model, and extension points.
- [Design handoff](design-handoff.md) — visual and accessibility rules.
- [Changelog](../CHANGELOG.md) — release notes and upgrade notes.
- [Legacy README](legacy-readme.md) — the detailed configuration and extension reference kept from before the homepage was simplified.
