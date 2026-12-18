## Mirror酱

### **使用Mirror酱更新你的App**

Mirror酱是一个第三方应用分发平台，让开源应用的更新更简单。  
用户付费使用，收益与开发者共享。此外，Mirror酱本身也是开源的。

## 官网

- 主站: [mirrorchyan.com](https://mirrorchyan.com)
- 备站: [mirrorchyan.net](https://mirrorchyan.net)

## 交流反馈

- B 站: [Mirror酱-Official](https://space.bilibili.com/3546848463685966)
- QQ 频道：[MirrorChyan](https://pd.qq.com/g/MirrorChyan)
- 用户售后 QQ 群：534984726
- 项目接入 QQ：1751971337

## 开发者文档

[Mirror酱服务集成指南](https://github.com/MirrorChyan/docs)

## 前端开发

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

### Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

### 首页与 Projects

两个页面共用 `page_group`。启动开发服务器后，点击下表中的页面链接即可切换布局。同一会话内跳转和切换语言都会保留所选组。

| 分组      | 首页                                             | Projects                                            | 组件目录                            |
| --------- | ------------------------------------------------ | --------------------------------------------------- | ----------------------------------- |
| B（默认） | [HomeB](http://localhost:3000/zh/get-start?_g=b) | [ProjectsB](http://localhost:3000/zh/projects?_g=b) | [design-b](src/components/design-b) |
| C         | [HomeC](http://localhost:3000/zh/get-start?_g=c) | [ProjectsC](http://localhost:3000/zh/projects?_g=c) | [design-c](src/components/design-c) |

[分组配置](src/config/group.ts)中的值与页面的 `data-page-design` 一致。收银台、查单、时长转移和开发者看板共用 [layout](src/components/layout) 下的页面框架。可查看[页面截图](preview/screenshots)或浏览[历史交互原型](preview/layout-lab)。

从 A/B 切换到 B/C 时，在 `SPLIT_SOURCE` 停用旧实验，为 B/C 使用新的实验 key，以免混合两轮曝光数据。包含已下线分组的实验规则会被整条跳过，未命中有效配置时默认展示 B。

### Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!
