/**
 * 权限码常量 — 前后端门控的单一真相。
 *
 * 命名规范：`<module>:<resourceType>:<action>`
 * - module: user / role / authz / dept / bizGroup / bizFunction /
 *           permission / roleBind / client / bpm
 * - resourceType: menu / button / api / data
 * - action: view / create / update / delete / ...（依业务而定）
 *
 * BPM（流程中心）：流程定义与流程运行时共用 `bpm:` 根，
 * 表单域用 `bpm:form:` 子域段（与流程定义的 create/update/delete/design 区分）。
 *
 * 真实后端契约见 docs/API.md §6.9 POST /api/sys-server/permissions/check。
 */

/** 菜单码（对应 routes.ts 中需要登录后展示的菜单） */
export const MENU_CODES = [
  'user:menu:view',
  'role:menu:view',
  'authz:menu:view',
  'dept:menu:view',
  'bizGroup:menu:view',
  'bizFunction:menu:view',
  'permission:menu:view',
  'roleBind:menu:view',
  'client:menu:view',
  'bpm:menu:view',
  'bpm:menu:start',
  'bpm:menu:query',
  'tenant:menu:view',
  'post:menu:view',
  'dict:menu:view',
] as const;

/** 按钮码（按资源聚合） */
export const BUTTON_CODES = {
  user: [
    'user:button:create',
    'user:button:update',
    'user:button:delete',
    'user:button:resetPwd',
  ],
  role: [
    'role:button:create',
    'role:button:update',
    'role:button:delete',
    'role:button:bind',
  ],
  authz: ['authz:button:create', 'authz:button:delete'],
  dept: ['dept:button:create', 'dept:button:update', 'dept:button:delete'],
  bizGroup: [
    'bizGroup:button:create',
    'bizGroup:button:update',
    'bizGroup:button:delete',
  ],
  bizFunction: [
    'bizFunction:button:create',
    'bizFunction:button:update',
    'bizFunction:button:delete',
  ],
  permission: [
    'permission:button:create',
    'permission:button:update',
    'permission:button:delete',
    'permission:button:import',
  ],
  client: [
    'client:button:create',
    'client:button:update',
    'client:button:delete',
    'client:button:resetSecret',
    'client:button:toggleStatus',
  ],
  /** BPM 流程定义 + 流程运行时（两个域共用 `bpm:` 根，动作名不冲突） */
  flow: [
    'bpm:btn:create',
    'bpm:btn:update',
    'bpm:btn:delete',
    'bpm:btn:design',
    'bpm:btn:new-version',
    'bpm:btn:copy-version',
    'bpm:btn:deploy',
    'bpm:btn:suspend',
    'bpm:btn:activate',
    'bpm:btn:delete-version',
    'bpm:btn:export',
    'bpm:btn:import',
    'bpm:btn:edit-version',
  ],
  /** BPM 表单域 */
  form: [
    'bpm:btn:form:create',
    'bpm:btn:form:update',
    'bpm:btn:form:delete',
    'bpm:btn:form:design',
  ],
  roleBind: ['roleBind:button:save'],
} as const;

/**
 * 新版「系统管理」(`/system/*`) 与「客户端管理」(`/clients`) 的按钮码。
 *
 * 注意命名和上面 BUTTON_CODES 里的 `*:button:*` 不是一套：
 * - `*:button:*` 是 /admin 旧版页面（走旧的 /api/permissions）用的；
 * - 这里 `*:btn:*` 是新版页面（走 /api/sys-server/*）用的。
 *
 * 两套码互不影响，各自对应各自的权限记录。
 * 后端权限记录见 db/changelog/sys-server 的 init-permission changeset。
 */
export const SYSTEM_BTN_CODES = [
  // 用户管理
  'user:btn:create',
  'user:btn:update',
  'user:btn:bindPosition',
  // 分配岗位（新码）；bindPosition 是历史命名，仍在用
  'user:btn:bindPost',
  'user:btn:bindExtraRole',
  'user:btn:resetPwd',
  'user:btn:import',
  'user:btn:export',
  // 角色管理
  'role:btn:create',
  'role:btn:update',
  'role:btn:delete',
  'role:btn:bind',
  // 部门管理
  'dept:btn:create',
  'dept:btn:update',
  'dept:btn:delete',
  'dept:btn:import',
  'dept:btn:export',
  // 职务管理
  'position:btn:create',
  'position:btn:update',
  'position:btn:delete',
  'position:btn:import',
  'position:btn:export',
  // 岗位管理（部门 + 职务）
  'post:btn:create',
  'post:btn:update',
  'post:btn:delete',
  'post:btn:bindRole',
  'post:btn:import',
  'post:btn:export',
  // 菜单管理
  'permission:btn:create',
  'permission:btn:update',
  'permission:btn:delete',
  'permission:btn:import',
  'permission:btn:export',
  // 客户端管理
  'client:btn:create',
  'client:btn:update',
  'client:btn:copy',
  'client:btn:resetSecret',
  'client:btn:delete',
  // 商户管理
  'tenant:btn:create',
  'tenant:btn:update',
  'tenant:btn:delete',
  'tenant:btn:import',
  'tenant:btn:export',
  // 字典数据
  'dict:btn:create',
  'dict:btn:update',
  'dict:btn:delete',
  // 流程授权（流程定义 → 授权，按岗位 / 用户）
  'bpm:btn:auth',
] as const;

/**
 * 新版「菜单管理」用到的接口码。
 *
 * 这批码由**后端**在接口层鉴权（按 path + http_method 匹配权限记录），
 * 前端只登记不消费 —— 前端的按钮显隐由上面的 `permission:btn:*` 控制。
 */
export const SYSTEM_PERM_API_CODES = [
  'permission:api:list',
  'permission:api:create',
  'permission:api:update',
  'permission:api:delete',
] as const;

/** 把所有关心的权限码展平成单一数组，方便一次性 POST /api/sys-server/permissions/check */
export const ALL_PERMISSION_CODES: readonly string[] = [
  ...MENU_CODES,
  ...Object.values(BUTTON_CODES).flat(),
  ...SYSTEM_BTN_CODES,
  ...SYSTEM_PERM_API_CODES,
];
