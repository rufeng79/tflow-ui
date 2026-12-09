import { defineConfig } from "umi";

export default defineConfig({
  headScripts: [ // 可以查看 qianku 注入的 public path 是什么，排查资源加载问题
    {
      src: '',
      content: `
        if(window.__POWERED_BY_QIANKUN__){
          console.log('PUBLIC PATH', window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__)
        }
    `
    }
  ],
  base: '/form-designer',
  publicPath: '/form-designer/',
  qiankun: {
    slave: {},
  },
  routes: [
    {
      path: "/",
      component: "form-designer"
    },
    { path: "/docs", component: "docs" },
  ],
  npmClient: 'pnpm',
  // utoopack: {},
  plugins: [
    '@umijs/plugins/dist/qiankun',
    '@umijs/plugins/dist/model',
  ],
  model: {},
  mfsu: false
});
