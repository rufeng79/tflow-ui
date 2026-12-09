export default [
  {
    path: '/app',
    name: 'menu.designer',
    hideInMenu: true,
    routes: [
      {
        path: '/app/form-designer',
        name: 'menu.admin.formDesigner',
        component: './admin/flows/form-designer',
        hideInMenu: true,
      },
    ],
  },
  {
    path: '/user',
    layout: false,
    routes: [
      {
        name: 'login',
        path: '/user/login',
        component: './user/login',
      },
    ],
  },
  {
    path: '/welcome',
    name: 'welcome',
    icon: 'smile',
    component: './Workplace',
  },
  {
    // 客户端管理：单独顶级菜单
    path: '/clients',
    name: 'clients',
    icon: 'api',
    access: 'canClientView',
    component: './admin/clients',
  },
  {
    // 系统管理：新版 RBAC 模型（dept / position / user / role / permission）
    // 与上面的 /admin 旧版页面并存，走独立的 mock 接口，后续由后端切换
    path: '/system',
    name: 'system',
    icon: 'setting',
    routes: [
      {
        path: '/system',
        redirect: '/system/permission',
      },
      {
        path: 'permission',
        name: 'permission',
        component: './system/permission',
      },
      {
        path: 'dept',
        name: 'dept',
        component: './system/dept',
      },
      {
        path: 'position',
        name: 'position',
        component: './system/position',
      },
      {
        // 岗位：部门 + 职务的组合，用户挂岗位，岗位挂角色
        path: 'post',
        name: 'post',
        component: './system/post',
      },
      {
        path: 'user',
        name: 'user',
        component: './system/user',
      },
      {
        path: 'role',
        name: 'role',
        component: './system/role',
      },
      {
        // 字典数据：系统里的枚举下拉统一在这里维护（流程分类等）
        path: 'dict',
        name: 'dict',
        component: './system/dict',
      },
    ],
  },
  {
    // 流程管理：顶级分组，含流程定义 / 发起流程 / 流程查询
    path: '/process',
    name: 'process',
    icon: 'branches',
    access: 'canFlowView',
    routes: [
      {
        path: '/process',
        redirect: '/process/flows',
      },
      {
        path: '/process/flows',
        name: 'flows',
        access: 'canFlowView',
        component: './admin/flows',
      },
      {
        path: '/process/start',
        name: 'start',
        access: 'canRuntimeStart',
        component: './admin/start',
      },
      {
        // 我的任务：原 /admin/tasks，从菜单隐藏但保留直接 URL 访问
        path: '/process/tasks',
        name: 'tasks',
        access: 'canRuntimeStart',
        component: './admin/tasks',
      },
      {
        path: '/process/instance',
        access: 'canRuntimeStart',
        component: './admin/process/instance',
        hideInMenu: true,
      },
      {
        path: '/process/query',
        name: 'query',
        access: 'canRuntimeQuery',
        component: './admin/process/query',
      },
      {
        // BPMN 设计器（bpmn-js）：流程定义 → 版本操作 →「设计流程」进入
        path: '/process/flows/bpmn-designer',
        access: 'canFlowDiagram',
        component: './admin/flows/bpmn-designer',
        hideInMenu: true,
      },
      {
        // BPMN 设计器（bpmn-js）：流程定义 → 版本操作 →「设计流程」进入
        path: '/process/flows/forms',
        access: 'canFormDesign',
        component: './admin/flows/forms',
        hideInMenu: true,
      },
    ],
  },
  {
    // 商户管理：顶级菜单，平台侧维护商户（租户）基础信息
    path: '/tenants',
    name: 'tenants',
    icon: 'shop',
    access: 'canTenantView',
    component: './system/tenant',
  },
  {
    // 数据归档：流程业务表按天搬到 *_his 的流水，平台自己的运维页面
    path: '/archive',
    name: 'archive',
    icon: 'database',
    access: 'canArchiveView',
    component: './admin/archive',
  },
  {
    // 个人设置（AvatarDropdown → /account/settings 直接跳转）
    path: '/account/settings',
    component: './account/settings',
    hideInMenu: true,
  },
  {
    path: '/',
    redirect: '/welcome',
  },
  // 异常页：声明顺序必须在 catch-all ./* 之前，避免被通配吞掉
  {
    path: '/exception/403',
    component: './exception/403',
    layout: false,
    name: 'exception.403',
    hideInMenu: true,
  },
  {
    path: '/exception/404',
    component: './exception/404',
    layout: false,
    name: 'exception.not-find',
    hideInMenu: true,
  },
  {
    path: '/exception/500',
    component: './exception/500',
    layout: false,
    name: 'exception.server-error',
    hideInMenu: true,
  },
  {
    component: './exception/404',
    layout: false,
    path: './*',
  },
];
