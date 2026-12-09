import { defineConfig } from 'umi';

/**
 * TFlow 官网
 *
 * 独立于管理端（根目录）和表单设计器（qiankun-form-designer）的一个 umi 应用，
 * 三个项目的依赖各自安装，互不干扰。
 *
 * 用约定式路由 + src/layouts 做全站布局，没有引 antd —— 官网主要靠排版和
 * 视觉表现力，不需要组件库，也省掉一份大依赖。
 */
export default defineConfig({
  title: 'TFlow · 流程与表单一体化平台',
  favicons: ['/favicon.svg'],
  npmClient: 'npm',

  // 产物带 hash，方便增量发布
  hash: true,

  metas: [
    {
      name: 'description',
      content:
        'TFlow 是流程与表单一体化平台：BPMN 流程设计器、Formily 表单引擎、Flowable 审批运行时、按季度分表的数据归档。',
    },
    { name: 'keywords', content: 'BPM,工作流,流程引擎,表单设计器,Flowable,审批系统' },
    { name: 'theme-color', content: '#1677ff' },
  ],

  mfsu: false,

  /**
   * 站点按根路径部署；如果要放到子路径（比如 /website），
   * 改这里同时改 nginx 的 location 即可。
   */
  base: '/',
  publicPath: '/',
});
