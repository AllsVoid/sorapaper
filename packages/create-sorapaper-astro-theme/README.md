# create-sorapaper-astro-theme

Create a standalone, editable SoraPaper Astro blog:

```bash
npm create sorapaper-astro-theme@latest my-blog
```

Or use `pnpm create sorapaper-astro-theme@latest my-blog`. Choose a new or empty directory.

Then start the site:

```bash
cd my-blog
pnpm install
pnpm dev
```

Run `pnpm run cli` or `npm run cli` in the site directory for author commands. Use `pnpm new --help` to see all content types and `pnpm new post "First post" --dry-run` to preview a file.

The generated project owns its configuration, content and dependencies. It is
not coupled to this initializer after creation.
