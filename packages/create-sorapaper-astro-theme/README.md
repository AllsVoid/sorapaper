# create-sorapaper-astro-theme

Create a SoraPaper blog in a new or empty directory. We recommend Node.js 24 and pnpm 11.

```bash
npm create sorapaper-astro-theme@latest my-blog
```

You can also use `pnpm create sorapaper-astro-theme@latest my-blog`.

Install the dependencies and start the site.

```bash
cd my-blog
pnpm install
pnpm dev
```

Open <http://localhost:4321> and edit `sorapaper.ts` to change the site name and author. In a second terminal, run `pnpm run cli` or `npm run cli` from the site directory to list commands.

Use `pnpm new --help` to list content types and `pnpm new post "First post" --dry-run` to preview a draft. Remove `--dry-run` to create the file.

Your site has its own configuration, content and dependencies. Updating the initializer leaves existing sites unchanged.
