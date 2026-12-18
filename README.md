<img align="right" src="public/brand/mirrorchyan-logo.webp" width="88" alt="">

# Mirror 酱

Mirror 酱为开源应用提供下载加速和增量更新。这里是 [mirrorchyan.com](https://mirrorchyan.com) 的前端源码。

在[应用一览](https://mirrorchyan.com/zh/projects)里搜搜你常用的应用，比如 MAA 或三月七小助手。卡片上列出了支持的系统，点右上角的 ↗ 就能回到项目主页。

你可以继续从项目官方渠道免费下载，也可以在支持的应用里填入 Mirror 酱的订阅码（CDK）来加速更新。Mirror 酱只对下载加速收费，收益与项目开发者分享。

## 给自己的项目接入 Mirror 酱

试试[查询 MAA 的最新稳定版](https://mirrorchyan.com/api/resources/MAA/latest?cdk=&os=windows&arch=x64&channel=stable)（Windows x64）。点开就能看到版本号和更新日志，不需要 CDK。你的客户端也可以这样检查更新，再让用户选择下载源。

如果你用 GitHub Releases 发版，把仓库地址发给我们（QQ 1751971337），告诉我们要分发哪些文件。我们会提交一个 PR，配置自动上传和更新日志同步。你设置好上传 Token、审阅并合并 PR 后，照常发版就好。

[接入指南](https://github.com/MirrorChyan/docs) · [客户端集成](https://github.com/MirrorChyan/docs/blob/main/Integration.md) · [增量更新](https://github.com/MirrorChyan/docs/blob/main/Incremental.md)

## 参与前端开发

这个仓库使用 Next.js、React 和 TypeScript，按 [AGPL-3.0](LICENSE) 开源。欢迎提 [Issue](https://github.com/MirrorChyan/user-frontend/issues) 或 PR。

- 想改一句文案？中英文翻译都在 [messages](messages)。
- 想看看点「下载」之后发生了什么？从 [ProjectCard.tsx](src/components/ProjectCard.tsx) 开始，它负责选择平台、查询版本和获取下载地址。

### 本地运行

准备好 Node.js 和 pnpm（[CI](.github/workflows/release.yaml) 使用 Node.js 26，pnpm 版本见 [package.json](package.json)）。

将 [.env.example](.env.example) 复制为 `.env.local`，把示例域名换成可用的后端地址。`CLIENT_BACKEND` 用于转发浏览器的 `/api` 请求，`SERVER_BACKEND` 用于服务端请求。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

### 首页与 Projects

首页和应用一览共用 `page_group`。启动开发服务器后，点击下表中的链接即可切换布局。同一会话内跳转和切换语言都会保留所选组。

| 分组      | 首页                                             | Projects                                            | 组件目录                            |
| --------- | ------------------------------------------------ | --------------------------------------------------- | ----------------------------------- |
| B（默认） | [HomeB](http://localhost:3000/zh/get-start?_g=b) | [ProjectsB](http://localhost:3000/zh/projects?_g=b) | [design-b](src/components/design-b) |
| C         | [HomeC](http://localhost:3000/zh/get-start?_g=c) | [ProjectsC](http://localhost:3000/zh/projects?_g=c) | [design-c](src/components/design-c) |

[分组配置](src/config/group.ts)中的值与页面的 `data-page-design` 一致。收银台、查单、时长转移和开发者看板共用 [layout](src/components/layout) 下的页面框架。可查看[页面截图](preview/screenshots)或浏览[历史交互原型](preview/layout-lab)。

从 A/B 切换到 B/C 时，在 `SPLIT_SOURCE` 停用旧实验，为 B/C 使用新的实验 key，以免混合两轮曝光数据。包含已下线分组的实验规则会被整条跳过，未命中有效配置时默认展示 B。

## 交流与反馈

遇到订单或 CDK 问题，可以在[查询 CDK](https://mirrorchyan.com/zh/get-key) 页面点击「查询遇到问题？」加入售后 QQ 群。请勿在公开 Issue 或截图中贴出 CDK、订单号或完整下载链接。

[QQ 频道](https://pd.qq.com/g/MirrorChyan) · [B 站](https://space.bilibili.com/3546848463685966) · [官网备站](https://mirrorchyan.net)
