# SoraPaper 部署与升级

[SoraPaper](../README.zh-CN.md) · [English](deployment.en.md)

[部署](#部署) · [安全更新](#安全更新) · [游记功能迁移](#游记功能迁移) · [常用命令](#常用命令) · [更多文档](#更多文档)

## 部署

部署前先检查站点，再将构建生成的 `dist/` 上传到静态托管服务。

在 `sorapaper.ts` 设置正式地址：

```ts
site: {
  url: "https://example.com",
  base: "/"
}
```

GitHub Pages 的项目站点通常需要账户地址和仓库路径：

```ts
site: {
  url: "https://username.github.io",
  base: "/repository-name"
}
```

运行以下检查和构建命令，在本地预览中确认搜索可用。

```bash
pnpm run check
pnpm run test
pnpm run build
pnpm preview
```

### Cloudflare Workers

保留提交的 `wrangler.jsonc`，构建完成后执行以下命令。

```bash
npx wrangler deploy
```

Cloudflare 的构建命令为 `pnpm run build`，部署命令为 `npx wrangler deploy`。

## 安全更新

> [!WARNING]
> **使用过 MDX 加密块的站点请注意。** 旧版本可能将加密块正文和内联口令写入公开页面。升级后请重新构建并部署站点和搜索索引，清理旧缓存，替换可能已公开的口令等敏感信息。私密口令建议使用环境变量。

SoraPaper 是完整的站点起始项目。请将自己的配置和内容与上游更新分开处理。

从旧版升级时，请将自定义 Astro 设置合并到 `astro.config.ts`，确认后移除旧的 `astro.config.mjs`。如果自行导入了改名的 Markdown 插件，请把导入路径更新为 `.ts`。`sorapaper.ts`、文章内容和 pnpm 命令保持不变。

先备份站点并提交自己的改动，阅读[更新日志](../CHANGELOG.md)。

### 从 Git 仓库更新

```bash
git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
```

### 升级 npm create 生成的站点

请在站点旁边准备一份干净的新模板和一份原版本模板。进入 **1.5 或更高版本的新模板目录**，运行以下命令。三个目录必须互相独立。

```bash
pnpm run upgrade:theme --site ../my-site --base ../original
# 备份站点并核对预览后，再执行写入
pnpm run upgrade:theme --site ../my-site --base ../original --apply
```

默认只预览。`--apply` 仅新增主题文件，或替换与原模板逐字节相同的主题源码。省略 `--base` 时只新增缺失文件。已有升级工具的站点也能从站点目录用 `--template ../new-template` 代替 `--site`。工具不删除文件，保留配置、内容、`public/`、包清单和锁文件。退出码 2 表示仍有 `REVIEW` 项需要手动合并，安全项可能已经写入。退出码 1 表示执行出错。逐文件写入不支持整体回滚。合并完成后在站点目录复核差异、安装依赖并运行 `pnpm run doctor` 和 `pnpm run build`。

## 游记功能迁移

游记功能已从主题中独立。主题不再提供 `/travel/` 路由、首页游记卡片、游记集合、地图数据及示例游记。升级前请将已有游记内容迁移到独立项目，并从旧配置中删除 `featureFlags`（含 `travel`、`japanTravelMap`）、`ui.*.nav.travel` 和 `ui.*.pages.travel*` 覆盖项。博客文章 URL 和配置合并规则保持不变。

## 常用命令

站点依赖仍使用 `pnpm install --frozen-lockfile` 安装。在站点根目录执行 `pnpm run cli` 或 `npm run cli` 可查看命令，`pnpm run cli --version` 读取本地站点包版本。下列两种写法等价。

```bash
pnpm run cli new post "标题" --dry-run
npm run cli -- new post "标题" --dry-run
```

在 PowerShell 中，如果 `npm` 指向 `npm.ps1`，请用 `npm.cmd run cli -- new post "标题" --dry-run` 或把分隔符写成 `'--'`。升级旧站时，若升级工具提示手动合并 `package.json`，请同步其中的 `scripts.cli`。原有独立命令仍可用。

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
| `pnpm run cli upgrade --help` | 统一入口，与 `upgrade:theme` 共用参数和退出码，默认只预览 |
| `pnpm run upgrade:theme --help` | 查看本地模板升级与预览选项 |
| `pnpm run build` | 将生产站点构建至 `dist/` |
| `pnpm run release:check` | 执行完整 npm 发行检查 |

## 提交 Bug 与功能建议

请使用 GitHub 表单，以便提供可处理的信息：

- [提交 Bug](https://github.com/AllsVoid/sorapaper/issues/new/choose)：请提供版本、运行环境、复现步骤、预期结果与相关日志。
- [提出功能建议](https://github.com/AllsVoid/sorapaper/issues/new/choose)：请说明问题、预期方案和已考虑的替代方案。

提交前请先搜索已有 Issue，且不要包含密码、令牌或其他敏感信息。

## 更多文档

- [主题配置](configuration.md) · [写作指南](writing.md)
- [开发指南](development-guide.md)：配置、内容模型与扩展点。
- [设计交接说明](design-handoff.md)：视觉与无障碍规则。
- [更新日志](../CHANGELOG.md)：发行与升级说明。
- [旧版 README](legacy-readme.md)：精简 GitHub 首页前保留的完整配置与扩展参考。
