# 视觉回归测试

在仓库根目录用 Node.js 24、pnpm 和本机的 Google Chrome 运行。使用仓库默认配置、示例文章和完整的 Pagefind 索引。测试工具有独立的工作区和锁文件，安装主题时不会安装 Playwright。

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm --dir tests/visual install --frozen-lockfile
pnpm exec tsc -p tests/visual
pnpm --dir tests/visual test
```

测试会在本机临时端口预览已有的 `dist/`，结束后关闭服务。改动主题后先重新构建。只复查一个场景时可运行 `pnpm --dir tests/visual test -g "375 dark.*en home"`。

## 判断回归

共 33 项。`code-blocks.spec.ts` 另建临时站点，检查动态的普通标题锚点及解锁后脚注的双向跳转。另外 8 项在 375、1440、1920 和 2560 像素宽度下分别检查亮色和暗色。文章、公开动态及解锁后的代码块展开后都应变宽且不超出卡片，复制按钮写入模拟剪贴板，收起后恢复原宽度。

在 1440 × 900 和 375 × 812 两种视口分别测试中英文、亮色和暗色，共 24 项。测试检查导航、首页分栏、配色与明暗切换、键盘搜索、归档时间线与系列切换、带目录的 Markdown 文章和关闭目录的 MDX 文章。直达另一种语言的文章并点击单语言标签后，应能看到该标签的文章，界面仍使用读者保存的语言。手机英文首页还会阻止访问本地存储。

`layout.spec.ts` 的 `layouts` 用 CSS 像素记录各列的左边缘和宽度，实测值四舍五入后与基准比较。`palettes` 记录导航栏的文字色和玻璃背景色。测试还检查圆角、模糊、溢出、正文可见性和手机端的排列顺序。测试固定浏览器时间，减少动画，避免用跨平台字体差异明显的文字高度作为基准。

每次运行会重建 `tests/visual/output/`，其中的整页截图供人工复查，不参与逐像素比较。CI 日志会显示断言差异。布局有意改变时，先核对 [设计验收规则](../../docs/design-handoff.md) 和两种视口的截图，再修改对应基准并重跑全部测试。不要提交截图。
