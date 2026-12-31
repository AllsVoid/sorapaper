# Deploy and update SoraPaper

[SoraPaper](../README.md) · [中文](deployment.md)

[Deploy](#deploy) · [Update safely](#update-safely) · [Travel migration](#travel-feature-migration) · [Commands](#commands) · [More documentation](#more-documentation)

## Deploy

Set the public URL in `sorapaper.ts`. Use `/` for `base` if the site lives at the domain root.

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

For a GitHub Pages project site, use your account URL for `url` and the repository path for `base`.

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

Run `pnpm run doctor` before the checks below. Verify search and image links in the preview, then upload the entire `dist/` directory to your static host.

```bash
pnpm run check
pnpm run test
pnpm run build
pnpm preview
```

### Cloudflare Workers

Keep `wrangler.jsonc` in the repository. After building the site, deploy `dist/` with Wrangler.

```bash
npx wrangler deploy
```

For automatic deployments, set the Cloudflare build command to `pnpm run build` and the deploy command to `npx wrangler deploy`.

## Update safely

> [!WARNING]
> Earlier versions could expose the text and inline passphrase of an MDX `:::encrypted` block. If you used these blocks, rebuild and redeploy the site and search index after upgrading. Purge cached copies and replace any exposed secrets. Use [environment variables](writing.en.md#protected-sections) for private passphrases.

Back up the site, commit local changes and read the [changelog](../CHANGELOG.md). Updating the initializer leaves sites you created with `npm create` unchanged.

If you still use `astro.config.mjs`, merge custom settings into `astro.config.ts`. Review the changes before removing the old file. Update custom imports of renamed Markdown plugins to use `.ts`. Keep your `sorapaper.ts`, content and pnpm commands.

### Update a Git checkout

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

### Update a site created with npm create

Use three sibling directories. `my-site` contains your site and `original` holds a clean copy of the template you started with. From the new template directory (1.5 or later), run the first command to preview changes.

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# Back up your site and review the preview before applying changes
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

- The tool previews changes by default. With `--apply`, it adds new theme files and updates files that match the original template byte for byte. Without `--base`, it only adds missing files.
- It never deletes files or changes your configuration, content, `public/`, package manifests or lockfiles. It writes one file at a time and cannot roll back the whole batch.
- Exit code `2` means you still have `REVIEW` items to merge by hand. With `--apply`, the tool may already have written other files. Exit code `1` signals an error.

If your site already includes the tool, you can run it there with `--template ../new-template` in place of `--site ../my-site`. After merging, review the diff and run `pnpm install`, `pnpm run doctor` and `pnpm run build` in the site directory.

## Travel feature migration

Travel now lives in a separate project. The theme no longer includes `/travel/` routes, homepage travel cards, the travel collection, maps or sample entries. Move existing travel content to the standalone project before upgrading. Remove `featureFlags` (including `travel` and `japanTravelMap`), `ui.*.nav.travel` and `ui.*.pages.travel*` overrides. Post URLs and configuration merge rules stay the same.

## Commands

Run `pnpm install --frozen-lockfile` in the site directory to install the locked dependencies. Use `pnpm run cli` or `npm run cli` to list commands and `pnpm run cli --version` to check the local package version. Both examples preview the same draft.

```bash
pnpm run cli new post "Title" --dry-run
npm run cli -- new post "Title" --dry-run
```

If PowerShell resolves npm to `npm.ps1`, use `npm.cmd run cli -- new post "Title" --dry-run` or quote the separator as `'--'`. The `cli` script requires SoraPaper 1.6.11 or later. Merge `scripts.cli` if the upgrade tool flags `package.json` for review. The standalone scripts still work.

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
| `pnpm run build` | Check and build the site and generate the Pagefind index in `dist/` |
| `pnpm preview` | Preview the last build from `dist/` |
| `pnpm run release:check` | Run checks, tests, a production build and an npm packaging dry run |

## Bugs and feature requests

Search existing issues first. Remove passwords, tokens and other sensitive information from your report.

- [Report a bug](https://github.com/AllsVoid/sorapaper/issues/new/choose) with your version, environment, steps to reproduce, expected result and relevant logs.
- [Request a feature](https://github.com/AllsVoid/sorapaper/issues/new/choose) by describing the problem, the expected outcome and any alternatives you considered.

## More documentation

- [Configuration](configuration.en.md) · [Writing guide](writing.en.md)
- [Development guide](development-guide.md) for configuration, content models and extension points
- [Design handoff](design-handoff.md) for visual and accessibility guidelines
- [Changelog](../CHANGELOG.md) for release and upgrade notes
- [Legacy README](legacy-readme.md) for the original configuration and extension reference
