# KLB瓷砖家具美容官网

工艺修补工作室展示型官网，Vite + React + TypeScript + TailwindCSS，中英双语，部署在 Cloudflare Pages。

线上地址：<https://klb-tile-beauty.pages.dev/>

## 技术栈

| 层级 | 技术 |
|------|------|
| 构建工具 | Vite 6（多页面：`index.html` + `cases.html`） |
| 框架 | React 18 + TypeScript |
| 样式 | TailwindCSS 3 + CSS 变量主题 |
| 动效 | Framer Motion 11 |
| 图标 | Lucide React |
| 字体 | Fraunces（Google Fonts，仅 400–700 字重） |

## 本地开发

```bash
npm install      # 安装依赖
npm run dev      # 开发服务器 http://localhost:5173
npm run build    # 生产构建，产物输出至 dist/
npm run preview  # 本地预览构建产物
npm run check    # TypeScript 类型检查
npm run lint     # ESLint
```

## 项目结构

```
src/
├── components/   # 通用组件（Navbar、Footer、BackToTop、WhatsAppFAB、语言切换等）
├── sections/     # 首页区块（Hero、Services、Materials、Contact）
├── pages/        # 页面（Home、Cases）
├── hooks/        # useSmoothScroll（桌面端整页缓动滚动）
├── i18n/         # LanguageContext（zh / en / bi 三种模式，默认 bi）
├── data/         # content.ts —— 所有文案与联系方式
└── lib/          # asset()、cn()、motion 预设、锚点滚动
public/
├── assets/       # 站点图片（不带 hash，替换即生效）
├── _headers      # Cloudflare 安全头 + 缓存策略
├── _redirects    # /cases、/whatsapp 短链
├── robots.txt / sitemap.xml / site.webmanifest / 404.html
```

## 内容修改

所有文案、联系方式、服务与材质数据集中在 `src/data/content.ts`，改完即可，无需动组件。
更换图片：直接替换 `public/assets/` 下的同名文件（文件名不带 hash，缓存 1 天内生效）。

## 图片压缩（重要）

`public/assets/cases/` 的原图是手机直出，单张 1.6–3.2 MB，整页约 17 MB。
每次新增案例图后请跑一次压缩：

```bash
npm i -D sharp
node scripts/optimize-images.mjs
```

脚本会限宽 1600px、转成渐进式 JPEG，并顺带清掉 EXIF（手机照片里可能带 GPS 定位）。

## 部署（Cloudflare Pages）

Git 集成，push 到 `main` 自动构建：

- 构建命令：`npm run build`
- 输出目录：`dist`
- 环境变量：无

手动直传：

```bash
npm run build
npx wrangler pages deploy dist --project-name=klb-workshop
```

`base: './'` 使用相对路径，因此同一份产物也能放到 GitHub Pages 子路径下。

## 安全与缓存

`public/_headers` 已配置：

- `Content-Security-Policy`（脚本仅限同源，字体白名单 Google Fonts）
- `Strict-Transport-Security`、`X-Frame-Options`、`X-Content-Type-Options`
- `Referrer-Policy`、`Permissions-Policy`、`Cross-Origin-Opener-Policy`
- `/build/*`（带 hash 的构建产物）强缓存一年 immutable；`/assets/*` 图片 1 天；HTML 不缓存

> 注意：页面里如果要新增内联 `<script>`，会被 CSP 拦下。请写成模块放进 `src/`。

## 联系表单

纯静态托管没有后端，表单提交会把内容拼成 WhatsApp 预填消息并打开对话，
线索直接进 WhatsApp（`src/sections/Contact.tsx`）。表单带蜜罐字段防机器人。
如果以后想收邮件，可以接 Cloudflare Pages Functions 或 Formspree。

## 可访问性

- 语义化 HTML5 + 跳到主内容链接
- ARIA 标签、键盘可达、`:focus-visible` 焦点环
- `prefers-reduced-motion` 时关闭动效与滚动接管
- 超出视口高度的区块不会被整页滚动劫持
