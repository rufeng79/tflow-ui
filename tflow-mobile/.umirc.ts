import { defineConfig } from 'umi';

/**
 * TFlow 移动端（H5 / PWA）
 *
 * 独立于管理端（根目录）和官网（website/）的第三个 umi 应用，依赖各自安装。
 * 产物是纯静态 H5：手机浏览器直接可用，也可以「添加到桌面」当作本地应用。
 */
export default defineConfig({
  title: 'TFlow',
  favicons: ['/favicon.svg'],
  npmClient: 'npm',

  // 产物带 hash，方便增量发布
  hash: true,

  // 工程不大，mfsu 带来的启动收益有限，反而多一层缓存要清
  mfsu: false,

  /**
   * esbuild 压缩时会把 helper 函数名压成同名短标识（如 `wt`、`V`），
   * 多个 chunk 里出现同名的不同实现就会互相覆盖 —— 加这个把它们包进 IIFE 隔离作用域。
   */
  esbuildMinifyIIFE: true,

  metas: [
    {
      name: 'viewport',
      content:
        'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover',
    },
    { name: 'theme-color', content: '#1677ff' },
    { name: 'description', content: 'TFlow 移动端 —— 审批、发起、查询' },
    // iOS 添加到主屏后以独立窗口打开，不显示 Safari 地址栏
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
    { name: 'apple-mobile-web-app-title', content: 'TFlow' },
    // 关掉 iOS 对数字串的自动识别，避免流程编号变成可拨打电话
    { name: 'format-detection', content: 'telephone=no' },
  ],

  links: [
    { rel: 'manifest', href: '/manifest.json' },
    { rel: 'apple-touch-icon', href: '/icons/icon-192.png' },
  ],

  /**
   * 开发期把 /api 转发到后端。
   * 手机访问电脑的 8002 时，/api 由 node 进程代理到 127.0.0.1:8000 ——
   * 手机本身不需要能访问后端。
   */
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      changeOrigin: true,
    },
  },

  // H5 用 hash 路由，nginx 不需要额外配 try_files，子路径部署也不会 404
  history: {
    type: 'hash',
  },
});
