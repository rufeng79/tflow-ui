// https://umijs.org/config/
import { join } from 'node:path';
import { defineConfig } from '@umijs/max';
import defaultSettings from './defaultSettings';
import proxy from './proxy';
import routes from './routes';

const { UMI_ENV = 'dev' } = process.env;

export default defineConfig({
  alias: {
    '@root': join(__dirname, '..'),
  },
  hash: true,
  // 与 tflow-web-sys 的 /sys-server 并列，两个应用可共用同源 cookie
  base: '/auth-server',
  publicPath: '/auth-server/',
  esbuildMinifyIIFE: true,
  routes,
  ignoreMomentLocale: true,
  proxy: proxy[UMI_ENV as keyof typeof proxy],
  fastRefresh: true,
  title: 'TFlow',
  favicons: ['/auth-server/favicon.svg'],
  layout: {
    locale: true,
    ...defaultSettings,
  },
  moment2dayjs: {
    preset: 'antd',
  },
  locale: {
    default: 'zh-CN',
    antd: true,
    baseNavigator: true,
  },
  request: {},
  antd: {
    appConfig: {},
    configProvider: {
      variant: 'filled',
      theme: {
        token: {
          fontFamily: 'AlibabaSans, sans-serif',
        },
      },
    },
  },
  headScripts: [
    { src: join('/auth-server/', 'scripts/loading.js'), async: true },
  ],
  define: {
    'process.env.CI': process.env.CI,
    __APP_VERSION__: require('./../package.json').version,
    __UMI_VERSION__: require('@umijs/max/package.json').version,
  },
  tailwindcss: {},
});
