# TFlow 官网

TFlow 的产品官网，独立于管理端和表单设计器的一个 Umi 应用。

## 启动

```bash
npm install
npm run dev      # http://localhost:8000
```

如果端口被管理端占用，指定一个别的：

```bash
npm run dev -- --port 8001
```

构建产物：

```bash
npm run build    # 输出到 dist/
```

## 页面

| 路径 | 页面 | 说明 |
|---|---|---|
| `/` | 落地页 | Hero、六项核心能力、技术栈、收尾 CTA |
| `/features` | 产品能力 | 六个模块的详细拆解 |
| `/changelog` | 更新日志 | 按版本倒序 |
| `/about` | 关于 | 三个应用的关系、技术选型理由、分层 |

路由是 Umi 的约定式：`src/pages/*.tsx` 自动成为路由，`src/layouts/index.tsx` 是全站布局。

## 目录

```
website/
├── .umirc.ts              # Umi 配置（标题、favicon、meta）
├── public/                # 静态资源，logo 与管理端共用同一份
├── src/
│   ├── global.less        # 设计 token（CSS 变量）+ 基础样式
│   ├── layouts/           # 全站布局：顶部导航 + 页脚
│   └── pages/             # 页面，每个页面配一个同名 .module.less
└── tsconfig.json
```

## 几个约定

- **不引组件库**。官网靠排版和留白，不需要 antd，也能省掉一份大依赖。
- **颜色只走 CSS 变量**。全部定义在 `src/global.less` 的 `:root` 里，深色模式用
  `prefers-color-scheme` 覆盖同一组变量，组件里不写死色值。
- **logo 复用管理端那份**。`public/logo.svg` 是浅色版（深色文字背景上用），
  `logo-dark.svg` 是白色版（页脚深色区域用），改品牌时两边一起改。
- **文案写已经做到的事**。能力页和更新日志里不写路线图上的规划，避免官网和实际
  功能对不上。

## 和管理端、设计器的关系

三个应用各自安装依赖、各自发版：

```
<仓库根>
├── src/                     # 管理端（qiankun 主应用）
├── qiankun-form-designer/   # 表单设计器（微应用）
└── website/                 # 官网（本目录）
```

主项目和设计器都是 umi 应用，`website` 也是，但三者互为独立工程，互不 import
对方源码 —— 只共享 `public/` 下的 logo 资源。
