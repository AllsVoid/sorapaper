# SoraPaper 部署与升级

[SoraPaper](../README.zh-CN.md) · [English](deployment.en.md)

[部署](#部署) · [安全更新](#安全更新) · [游记功能迁移](#游记功能迁移) · [常用命令](#常用命令) · [更多文档](#更多文档)

## 部署

在 `sorapaper.ts` 中填写正式网址。若站点位于域名根目录，`base` 保持为 `/`。

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

GitHub Pages 项目站点用账户域名作为 `url`，仓库路径作为 `base`。

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

先运行 `pnpm run doctor`，再检查并构建站点。预览时测试搜索和图片链接，确认后将整个 `dist/` 目录上传到静态托管服务。

```bash
pnpm run check
pnpm run test
pnpm run build
pnpm preview
```

### Cloudflare Workers

保留仓库中的 `wrangler.jsonc`，构建完成后部署 `dist/`。

```bash
npx wrangler deploy
```

使用 Cloudflare 自动部署时，构建命令填 `pnpm run build`，部署命令填 `npx wrangler deploy`。

## 安全更新

> [!WARNING]
> 旧版 MDX 可能将 `:::encrypted` 块的正文和内联口令写入公开页面。用过该功能的站点请在升级后重新构建并部署站点和搜索索引，清理旧缓存，替换可能泄露的口令等敏感信息。私密口令请用[环境变量](writing.md#加密内容)。

升级前先备份站点，提交本地改动，并查看[更新日志](../CHANGELOG.md)。用 `npm create` 建站后，更新创建器不会改变已有站点。

如果站点仍在用 `astro.config.mjs`，请将自定义设置合并到 `astro.config.ts`，核对后移除旧文件。自行导入过已改名的 Markdown 插件时，将导入路径改成 `.ts`。保留 `sorapaper.ts`、文章内容和现有 pnpm 命令。

### 从 Git 仓库更新

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

### 升级 npm create 生成的站点

准备三个互不嵌套的目录。`my-site` 是你的站点，`original` 是建站时所用版本的干净模板。进入同级的新模板目录（1.5 或更高版本），先运行第一条命令查看差异。

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# 备份站点并核对预览后，再执行写入
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

- 默认只预览。`--apply` 可新增主题文件，或替换与原模板逐字节相同的主题源码。省略 `--base` 时只新增缺失文件。
- 工具不删除文件，也不改动配置、内容、`public/`、包清单和锁文件。写入以文件为单位，无法整体回滚。
- 退出码 `2` 表示仍有 `REVIEW` 项要手动合并。若已加 `--apply`，其他文件可能已经写入。退出码 `1` 表示执行出错。

站点已有升级工具时，也可以在站点目录用 `--template ../new-template` 代替 `--site ../my-site`。合并后核对差异，在站点目录运行 `pnpm install`、`pnpm run doctor` 和 `pnpm run build`。

## 游记功能迁移

游记功能已从主题中独立。主题不再提供 `/travel/` 路由、首页游记卡片、游记集合、地图数据及示例游记。升级前请将已有游记内容迁移到独立项目，并从旧配置中删除 `featureFlags`（含 `travel`、`japanTravelMap`）、`ui.*.nav.travel` 和 `ui.*.pages.travel*` 覆盖项。博客文章 URL 和配置合并规则保持不变。

## 常用命令

在站点根目录运行 `pnpm install --frozen-lockfile` 安装锁定的依赖。用 `pnpm run cli` 或 `npm run cli` 查看命令，`pnpm run cli --version` 查看本地站点的包版本。下面两条命令都只预览草稿。

```bash
pnpm run cli new post "标题" --dry-run
npm run cli -- new post "标题" --dry-run
```

PowerShell 中若 `npm` 指向 `npm.ps1`，用 `npm.cmd run cli -- new post "标题" --dry-run`，或把分隔符写成 `'--'`。CLI 入口从 1.6.11 开始提供。升级时若 `package.json` 标为 `REVIEW`，记得合并 `scripts.cli`。原有独立命令仍可用。

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动本地预览 |
| `pnpm run check` | 执行 Astro 类型与内容检查 |
| `pnpm run test` | 检查文章数据、语言切换和 Markdown 渲染 |
| `pnpm new --help` | 查看[全部内容类型与参数](writing.md#创建内容) |
| `pnpm run new post "标题"` | 创建 Markdown 草稿 |
| `pnpm new moment "今天的小事"` | 创建随想草稿 |
| `pnpm run doctor` | 检查配置、文章、站内链接和本地资源 |
| `pnpm run cli doctor --json` | 输出自检 JSON，包含文章数、错误与警告。发现错误时退出码为 1 |
| `pnpm run cli upgrade --help` | 查看升级参数，与 `upgrade:theme` 共用参数和退出码，默认只预览 |
| `pnpm run upgrade:theme --help` | 查看本地模板升级与预览选项 |
| `pnpm run build` | 检查并构建站点，在 `dist/` 中生成 Pagefind 索引 |
| `pnpm preview` | 在本地预览上一次构建的 `dist/` |
| `pnpm run release:check` | 执行完整 npm 发行检查 |

## 提交 Bug 与功能建议

先搜索已有 Issue。提交时请删去密码、令牌等敏感信息。

- [提交 Bug](https://github.com/AllsVoid/sorapaper/issues/new/choose)时附上版本、运行环境、复现步骤、预期结果和相关日志。
- [提出功能建议](https://github.com/AllsVoid/sorapaper/issues/new/choose)时说明遇到的问题、预期方案和考虑过的替代方案。

## 更多文档

- [主题配置](configuration.md) · [写作指南](writing.md)
- [开发指南](development-guide.md)介绍配置、内容模型和扩展点。
- [设计交接说明](design-handoff.md)列出视觉和无障碍要求。
- [更新日志](../CHANGELOG.md)记录各版本的改动和升级事项。
- [旧版 README](legacy-readme.md)保留了早期的配置和扩展说明。
