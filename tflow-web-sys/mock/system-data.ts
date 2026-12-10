/**
 * 新版「系统管理」模块的共享种子数据与内存存储。
 *
 * 表结构见 changelog-0.2.sql，权限链路是：
 *   用户 --user_position--> 职务 --position_role--> 角色 --role_perm--> 权限
 *   用户 --user_extra_role--> 角色（额外的、带过期时间的授权）
 *   部门是树（dept.parent_id）。
 */

export type SysDept = {
  id: number;
  parentId: number;
  deptName: string;
  deptCode: string;
  /** 机构简称 */
  shortName?: string;
  /** 机构类型：company 公司 / subsidiary 子公司 / dept 部门 */
  deptType?: 'company' | 'subsidiary' | 'dept';
  phone?: string;
  fax?: string;
  address?: string;
  remark?: string;
  sort: number;
  createTime: string;
};

export type SysPosition = {
  id: number;
  /** 上级业务职务，null 表示没有上级 */
  parentPositionId?: number | null;
  posName: string;
  posCode: string;
  description?: string;
  createTime: string;
};

export type SysUser = {
  id: number;
  username: string;
  displayName: string;
  email?: string;
  /** 人事主编制部门 */
  deptId?: number | null;
  /** 行政直接上级（用户 id） */
  leaderId?: number | null;
  /** 1 启用 0 禁用 */
  status: number;
  createTime: string;
};

export type SysRole = {
  id: number;
  roleName: string;
  roleCode: string;
  remark?: string;
};

export type SysPermission = {
  id: number;
  /** 归属 client（sys_oauth_client.id）—— (clientId, permCode) 唯一 */
  clientId: number;
  /** 父级权限 id，null 表示顶级菜单 */
  parentId?: number | null;
  permCode: string;
  permName: string;
  /** menu / api / button */
  permType: 'menu' | 'api' | 'button';
  /** 菜单图标（@ant-design/icons 导出名） */
  icon?: string;
  /** 组件路径 */
  component?: string;
  /** 路由路径（menu）或接口路径（api） */
  path?: string;
  /** 请求方法（仅 api 类型） */
  httpMethod?: string;
  /** 是否只能平台使用：1 是 0 否（表字段 is_platform_only，默认 1） */
  isPlatformOnly?: number;
  /** 排序，越小越靠前 */
  sort: number;
};

/** 权限树节点 */
export type SysPermissionNode = SysPermission & { children: SysPermissionNode[] };

export type SysUserPosition = {
  id: number;
  userId: number;
  positionId: number;
  startAt: string;
  endAt: string | null;
  /** 1 在职 0 离任 */
  status: number;
};

export type SysPositionRole = {
  id: number;
  positionId: number;
  roleId: number;
};

export type SysUserExtraRole = {
  id: number;
  userId: number;
  roleId: number;
  /** null 表示永久有效 */
  expireAt: string | null;
};

export type SysRolePerm = {
  id: number;
  roleId: number;
  permId: number;
};

/** 部门树节点 */
export type SysDeptNode = SysDept & { children: SysDeptNode[] };

export const deptStore: SysDept[] = [
  {
    id: 1,
    parentId: 0,
    deptName: '总公司',
    deptCode: 'ROOT',
    shortName: '总公司',
    deptType: 'company',
    phone: '010-88886666',
    fax: '010-88886677',
    address: '北京市朝阳区建国路 88 号',
    remark: '集团总部',
    sort: 1,
    createTime: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 2,
    parentId: 1,
    deptName: '研发中心',
    deptCode: 'RND',
    shortName: '研发',
    deptType: 'subsidiary',
    phone: '010-88886601',
    address: '北京市海淀区中关村大街 1 号',
    sort: 1,
    createTime: '2026-02-15T10:30:00+08:00',
  },
  {
    id: 3,
    parentId: 1,
    deptName: '综合部',
    deptCode: 'ADMIN',
    shortName: '综合',
    deptType: 'dept',
    phone: '010-88886602',
    sort: 2,
    createTime: '2026-03-10T14:20:00+08:00',
  },
  {
    id: 4,
    parentId: 2,
    deptName: '前端组',
    deptCode: 'RND_FE',
    shortName: '前端',
    deptType: 'dept',
    sort: 1,
    createTime: '2026-04-05T11:15:00+08:00',
  },
  {
    id: 5,
    parentId: 2,
    deptName: '后端组',
    deptCode: 'RND_BE',
    shortName: '后端',
    deptType: 'dept',
    sort: 2,
    createTime: '2026-05-20T16:45:00+08:00',
  },
  {
    id: 6,
    parentId: 2,
    deptName: '设计组',
    deptCode: 'RND_DESIGN',
    shortName: '设计',
    deptType: 'dept',
    sort: 3,
    createTime: '2026-06-01T08:30:00+08:00',
  },
  {
    id: 7,
    parentId: 3,
    deptName: '人力资源组',
    deptCode: 'HR',
    shortName: '人力',
    deptType: 'dept',
    sort: 1,
    createTime: '2026-07-01T10:00:00+08:00',
  },
];

export const positionStore: SysPosition[] = [
  {
    id: 1,
    parentPositionId: null,
    posName: '总经理',
    posCode: 'GM',
    description: '全面负责公司经营管理',
    createTime: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 2,
    parentPositionId: 1,
    posName: '研发总监',
    posCode: 'RD_DIRECTOR',
    description: '负责研发团队与技术创新',
    createTime: '2026-02-15T10:30:00+08:00',
  },
  {
    id: 3,
    parentPositionId: 2,
    posName: '前端工程师',
    posCode: 'FE_ENGINEER',
    description: '负责管理后台前端开发',
    createTime: '2026-03-10T14:20:00+08:00',
  },
  {
    id: 4,
    parentPositionId: 2,
    posName: '后端工程师',
    posCode: 'BE_ENGINEER',
    description: '负责服务端接口开发',
    createTime: '2026-04-05T11:15:00+08:00',
  },
  {
    id: 5,
    parentPositionId: 2,
    posName: '设计师',
    posCode: 'UI_DESIGNER',
    description: '负责界面与交互设计',
    createTime: '2026-05-20T16:45:00+08:00',
  },
  {
    id: 6,
    parentPositionId: 1,
    posName: '人事专员',
    posCode: 'HR_SPECIALIST',
    description: '负责招聘与人事事务',
    createTime: '2026-06-01T08:30:00+08:00',
  },
  {
    id: 7,
    parentPositionId: 1,
    posName: '行政专员',
    posCode: 'ADMIN_SPECIALIST',
    description: '负责行政与后勤事务',
    createTime: '2026-07-01T10:00:00+08:00',
  },
];

export const userStore: SysUser[] = [
  {
    id: 1,
    username: 'admin',
    displayName: '系统管理员',
    email: 'admin@tjava.local',
    deptId: 1,
    leaderId: null,
    status: 1,
    createTime: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 2,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@tjava.local',
    deptId: 2,
    leaderId: 1,
    status: 1,
    createTime: '2026-02-15T10:30:00+08:00',
  },
  {
    id: 3,
    username: 'lisi',
    displayName: '李四',
    email: 'lisi@tjava.local',
    deptId: 3,
    leaderId: 1,
    status: 1,
    createTime: '2026-03-10T14:20:00+08:00',
  },
  {
    id: 4,
    username: 'wangwu',
    displayName: '王五',
    email: 'wangwu@tjava.local',
    deptId: 2,
    leaderId: 2,
    status: 0,
    createTime: '2026-04-05T11:15:00+08:00',
  },
  {
    id: 5,
    username: 'zhaoliu',
    displayName: '赵六',
    email: 'zhaoliu@tjava.local',
    deptId: 7,
    leaderId: 3,
    status: 1,
    createTime: '2026-05-20T16:45:00+08:00',
  },
];

export const roleStore: SysRole[] = [
  {
    id: 1,
    roleName: '超级管理员',
    roleCode: 'super_admin',
    remark: '拥有系统全部权限',
  },
  {
    id: 2,
    roleName: '研发负责人',
    roleCode: 'rd_lead',
    remark: '研发部门负责人，拥有研发相关全部权限',
  },
  {
    id: 3,
    roleName: '普通员工',
    roleCode: 'employee',
    remark: '日常办公权限',
  },
  {
    id: 4,
    roleName: '人事专员',
    roleCode: 'hr_specialist',
    remark: '人事相关权限',
  },
  {
    id: 5,
    roleName: '访客',
    roleCode: 'guest',
    remark: '只读访客角色',
  },
];

/** 管理控制台自己的 client（与 mock/clients.ts 的 admin-console 对齐） */
export const SYSTEM_CLIENT_ID = 3;

/** mock/clients.ts 里的 web-app，用来演示「权限按 client 隔离」 */
const WEB_CLIENT_ID = 1;

/**
 * umi 会把 mock/ 目录下每个文件的具名导出都当成路由处理（GET /xxx），
 * 导出原始类型（比如 number）会直接报错。这里用 default 导出把本文件
 * 标记成纯数据模块，具名导出照常被其它 mock 文件引用。
 */
export default {};

/**
 * 权限树。id 1-12 保持不变（rolePermStore 引用了 permId 1..12）。
 * 这棵树对应 config/routes.ts 里的真实路由，默认全部归 admin-console 这个 client。
 */
const seedPermissions: (Omit<SysPermission, 'clientId'> & {
  clientId?: number;
})[] = [
  {
    id: 1,
    parentId: 13,
    permCode: 'user:menu:view',
    permName: '用户管理',
    permType: 'menu',
    icon: 'UserOutlined',
    component: './system/user',
    path: '/system/user',
    sort: 4,
  },
  {
    id: 2,
    parentId: 1,
    permCode: 'user:button:create',
    permName: '新建用户',
    permType: 'button',
    sort: 10,
  },
  {
    id: 3,
    parentId: 1,
    permCode: 'user:button:update',
    permName: '编辑用户',
    permType: 'button',
    sort: 11,
  },
  {
    id: 4,
    parentId: 1,
    permCode: 'user:button:delete',
    permName: '删除用户',
    permType: 'button',
    sort: 12,
  },
  {
    id: 5,
    parentId: 13,
    permCode: 'role:menu:view',
    permName: '角色管理',
    permType: 'menu',
    icon: 'SafetyOutlined',
    component: './system/role',
    path: '/system/role',
    sort: 5,
  },
  {
    id: 6,
    parentId: 5,
    permCode: 'role:button:bind',
    permName: '分配权限',
    permType: 'button',
    sort: 10,
  },
  {
    id: 7,
    parentId: 13,
    permCode: 'dept:menu:view',
    permName: '部门管理',
    permType: 'menu',
    icon: 'ApartmentOutlined',
    component: './system/dept',
    path: '/system/dept',
    sort: 2,
  },
  {
    id: 8,
    parentId: 13,
    permCode: 'position:menu:view',
    permName: '职务管理',
    permType: 'menu',
    icon: 'SolutionOutlined',
    component: './system/position',
    path: '/system/position',
    sort: 3,
  },
  {
    id: 9,
    parentId: 13,
    permCode: 'permission:menu:view',
    permName: '菜单管理',
    permType: 'menu',
    icon: 'KeyOutlined',
    component: './system/permission',
    path: '/system/permission',
    sort: 1,
  },
  {
    id: 10,
    parentId: 1,
    permCode: 'GET /api/sys-server/users',
    permName: '用户列表接口',
    permType: 'api',
    path: '/api/sys-server/users',
    httpMethod: 'GET',
    sort: 100,
  },
  {
    id: 11,
    parentId: 1,
    permCode: 'POST /api/sys-server/users',
    permName: '新建用户接口',
    permType: 'api',
    path: '/api/sys-server/users',
    httpMethod: 'POST',
    sort: 101,
  },
  {
    id: 12,
    parentId: null,
    permCode: 'bpm:menu:view',
    permName: '流程管理',
    permType: 'menu',
    icon: 'BranchesOutlined',
    component: 'layouts/default/index',
    path: '/process',
    sort: 5,
  },
  {
    id: 13,
    parentId: null,
    permCode: 'system:menu:view',
    permName: '系统管理',
    permType: 'menu',
    icon: 'SettingOutlined',
    component: 'layouts/default/index',
    path: '/system',
    sort: 4,
  },
  {
    id: 14,
    parentId: null,
    permCode: 'workbench:menu:view',
    permName: '工作台',
    permType: 'menu',
    icon: 'SmileOutlined',
    component: './Workplace',
    path: '/welcome',
    sort: 1,
  },
  {
    id: 15,
    parentId: null,
    permCode: 'client:menu:view',
    permName: '客户端管理',
    permType: 'menu',
    icon: 'ApiOutlined',
    component: './admin/clients',
    path: '/clients',
    sort: 2,
  },
  // ── 旧版 /admin 模块的菜单（与 config/routes.ts 里的 /admin 分组一致）──
  {
    id: 16,
    parentId: null,
    permCode: 'admin:menu:view',
    permName: '用户管理',
    permType: 'menu',
    icon: 'CrownOutlined',
    component: 'layouts/default/index',
    path: '/admin',
    sort: 3,
  },
  {
    id: 17,
    parentId: 16,
    permCode: 'admin:user:menu:view',
    permName: '用户管理',
    permType: 'menu',
    icon: 'UserOutlined',
    component: './admin/users',
    path: '/admin/users',
    sort: 1,
  },
  {
    id: 18,
    parentId: 16,
    permCode: 'admin:role:menu:view',
    permName: '角色管理',
    permType: 'menu',
    icon: 'SafetyOutlined',
    component: './admin/roles',
    path: '/admin/roles',
    sort: 2,
  },
  {
    id: 19,
    parentId: 16,
    permCode: 'admin:authz:menu:view',
    permName: '授权管理',
    permType: 'menu',
    icon: 'ControlOutlined',
    component: './admin/authorizations',
    path: '/admin/authorizations',
    sort: 3,
  },
  {
    id: 20,
    parentId: 16,
    permCode: 'admin:dept:menu:view',
    permName: '部门管理',
    permType: 'menu',
    icon: 'ApartmentOutlined',
    component: './admin/departments',
    path: '/admin/departments',
    sort: 4,
  },
  {
    id: 21,
    parentId: 16,
    permCode: 'admin:permission:menu:view',
    permName: '权限管理',
    permType: 'menu',
    icon: 'KeyOutlined',
    component: 'layouts/default/index',
    path: '/admin/permissions',
    sort: 5,
  },
  {
    id: 22,
    parentId: 21,
    permCode: 'admin:bizGroup:menu:view',
    permName: '业务组',
    permType: 'menu',
    icon: 'FolderOutlined',
    component: './admin/biz-groups',
    path: '/admin/permissions/biz-groups',
    sort: 1,
  },
  {
    id: 23,
    parentId: 21,
    permCode: 'admin:bizFunction:menu:view',
    permName: '业务功能',
    permType: 'menu',
    icon: 'ProfileOutlined',
    component: './admin/biz-functions',
    path: '/admin/permissions/biz-functions',
    sort: 2,
  },
  {
    id: 24,
    parentId: 21,
    permCode: 'admin:permissionList:menu:view',
    permName: '权限',
    permType: 'menu',
    icon: 'FileTextOutlined',
    component: './admin/permissions',
    path: '/admin/permissions/list',
    sort: 3,
  },
  // ── 流程管理的子菜单 ──
  {
    id: 25,
    parentId: 12,
    permCode: 'bpm:menu:definition',
    permName: '流程定义',
    permType: 'menu',
    icon: 'TableOutlined',
    component: './admin/flows',
    path: '/process/flows',
    sort: 1,
  },
  {
    id: 26,
    parentId: 12,
    permCode: 'bpm:menu:start',
    permName: '发起流程',
    permType: 'menu',
    icon: 'RocketOutlined',
    component: './admin/start',
    path: '/process/start',
    sort: 2,
  },
  {
    id: 27,
    parentId: 12,
    permCode: 'bpm:menu:query',
    permName: '流程查询',
    permType: 'menu',
    icon: 'SearchOutlined',
    component: './admin/process/query',
    path: '/process/query',
    sort: 3,
  },
  // ── qiankun 微应用入口 ──
  {
    id: 28,
    parentId: null,
    // `bpm:menu:view` 归流程管理（BPM 域），微应用入口另起一个码
    permCode: 'bpmApp:menu:view',
    permName: '客户端管理',
    permType: 'menu',
    icon: 'ApiOutlined',
    path: '/bpm/*',
    sort: 6,
  },
  // ── 另一个 client 的菜单，演示「同一份菜单按 client 隔离」 ──
  {
    id: 29,
    clientId: WEB_CLIENT_ID,
    parentId: null,
    permCode: 'web:menu:view',
    permName: 'Web 首页',
    permType: 'menu',
    icon: 'HomeOutlined',
    component: './Welcome',
    path: '/web/home',
    sort: 1,
  },
  {
    id: 30,
    clientId: WEB_CLIENT_ID,
    parentId: 29,
    permCode: 'GET /api/web/orders',
    permName: '订单列表接口',
    permType: 'api',
    path: '/api/web/orders',
    httpMethod: 'GET',
    sort: 100,
  },
];

export const permissionStore: SysPermission[] = seedPermissions.map((p) => ({
  ...p,
  clientId: p.clientId ?? SYSTEM_CLIENT_ID,
  // 种子里的权限都属于平台自己的 client，默认「平台专属」（与表字段默认值一致）
  isPlatformOnly: p.isPlatformOnly ?? 1,
}));

export const userPositionStore: SysUserPosition[] = [
  {
    id: 1,
    userId: 1,
    positionId: 1,
    startAt: '2026-01-01T09:00:00+08:00',
    endAt: null,
    status: 1,
  },
  {
    id: 2,
    userId: 2,
    positionId: 2,
    startAt: '2026-02-15T10:30:00+08:00',
    endAt: null,
    status: 1,
  },
  {
    id: 3,
    userId: 2,
    positionId: 3,
    startAt: '2026-03-10T14:20:00+08:00',
    endAt: null,
    status: 1,
  },
  {
    id: 4,
    userId: 3,
    positionId: 6,
    startAt: '2026-03-10T14:20:00+08:00',
    endAt: null,
    status: 1,
  },
  {
    id: 5,
    userId: 4,
    positionId: 4,
    startAt: '2026-04-05T11:15:00+08:00',
    endAt: '2026-08-01T18:00:00+08:00',
    status: 0,
  },
  {
    id: 6,
    userId: 5,
    positionId: 5,
    startAt: '2026-05-20T16:45:00+08:00',
    endAt: null,
    status: 1,
  },
];

export const positionRoleStore: SysPositionRole[] = [
  { id: 1, positionId: 1, roleId: 1 },
  { id: 2, positionId: 2, roleId: 2 },
  { id: 3, positionId: 2, roleId: 3 },
  { id: 4, positionId: 3, roleId: 3 },
  { id: 5, positionId: 4, roleId: 3 },
  { id: 6, positionId: 5, roleId: 3 },
  { id: 7, positionId: 6, roleId: 4 },
  { id: 8, positionId: 7, roleId: 3 },
];

export const userExtraRoleStore: SysUserExtraRole[] = [
  { id: 1, userId: 3, roleId: 3, expireAt: '2026-12-31T23:59:59+08:00' },
  { id: 2, userId: 5, roleId: 4, expireAt: null },
];

export const rolePermStore: SysRolePerm[] = [
  { id: 1, roleId: 1, permId: 1 },
  { id: 2, roleId: 1, permId: 2 },
  { id: 3, roleId: 1, permId: 3 },
  { id: 4, roleId: 1, permId: 4 },
  { id: 5, roleId: 1, permId: 5 },
  { id: 6, roleId: 1, permId: 6 },
  { id: 7, roleId: 1, permId: 7 },
  { id: 8, roleId: 1, permId: 8 },
  { id: 9, roleId: 1, permId: 9 },
  { id: 10, roleId: 1, permId: 10 },
  { id: 11, roleId: 1, permId: 11 },
  { id: 12, roleId: 1, permId: 12 },
  { id: 13, roleId: 2, permId: 1 },
  { id: 14, roleId: 2, permId: 2 },
  { id: 15, roleId: 2, permId: 3 },
  { id: 16, roleId: 2, permId: 5 },
  { id: 17, roleId: 2, permId: 6 },
  { id: 18, roleId: 2, permId: 7 },
  { id: 19, roleId: 2, permId: 8 },
  { id: 20, roleId: 2, permId: 9 },
  { id: 21, roleId: 3, permId: 1 },
  { id: 22, roleId: 3, permId: 5 },
  { id: 23, roleId: 3, permId: 7 },
  { id: 24, roleId: 3, permId: 8 },
  { id: 25, roleId: 3, permId: 9 },
  { id: 26, roleId: 4, permId: 1 },
  { id: 27, roleId: 4, permId: 5 },
  { id: 28, roleId: 4, permId: 7 },
  { id: 29, roleId: 5, permId: 1 },
  { id: 30, roleId: 5, permId: 5 },
];

/** 各表自增 id 分配器 */
export const nextDeptId = (): number =>
  deptStore.reduce((max, d) => Math.max(max, d.id), 0) + 1;
export const nextPositionId = (): number =>
  positionStore.reduce((max, p) => Math.max(max, p.id), 0) + 1;
export const nextUserId = (): number =>
  userStore.reduce((max, u) => Math.max(max, u.id), 0) + 1;
export const nextRoleId = (): number =>
  roleStore.reduce((max, r) => Math.max(max, r.id), 0) + 1;
export const nextPermissionId = (): number =>
  permissionStore.reduce((max, p) => Math.max(max, p.id), 0) + 1;
export const nextUserPositionId = (): number =>
  userPositionStore.reduce((max, r) => Math.max(max, r.id), 0) + 1;
export const nextPositionRoleId = (): number =>
  positionRoleStore.reduce((max, r) => Math.max(max, r.id), 0) + 1;
export const nextUserExtraRoleId = (): number =>
  userExtraRoleStore.reduce((max, r) => Math.max(max, r.id), 0) + 1;
export const nextRolePermId = (): number =>
  rolePermStore.reduce((max, r) => Math.max(max, r.id), 0) + 1;

/** 由扁平部门列表构造部门树 */
export const buildDeptTree = (rows: SysDept[]): SysDeptNode[] => {
  const byId = new Map<number, SysDeptNode>();
  rows.forEach((r) => byId.set(r.id, { ...r, children: [] }));
  const roots: SysDeptNode[] = [];
  byId.forEach((node) => {
    if (node.parentId === 0 || !byId.has(node.parentId)) {
      roots.push(node);
    } else {
      byId.get(node.parentId)!.children.push(node);
    }
  });
  const sortRec = (list: SysDeptNode[]) => {
    list.sort((a, b) => a.sort - b.sort || a.id - b.id);
    list.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
};

export const findDept = (id: number): SysDept | undefined =>
  deptStore.find((d) => d.id === id);

/** 由扁平权限列表构造权限树（按 parentId 挂载，sort 再 id 排序） */
export const buildPermissionTree = (
  rows: SysPermission[],
): SysPermissionNode[] => {
  const byId = new Map<number, SysPermissionNode>();
  rows.forEach((r) => byId.set(r.id, { ...r, children: [] }));
  const roots: SysPermissionNode[] = [];
  byId.forEach((node) => {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortRec = (list: SysPermissionNode[]) => {
    list.sort((a, b) => a.sort - b.sort || a.id - b.id);
    list.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
};

export const findPosition = (id: number): SysPosition | undefined =>
  positionStore.find((p) => p.id === id);

export const findUser = (id: number): SysUser | undefined =>
  userStore.find((u) => u.id === id);

export const findRole = (id: number): SysRole | undefined =>
  roleStore.find((r) => r.id === id);

export const findPermission = (id: number): SysPermission | undefined =>
  permissionStore.find((p) => p.id === id);

/** 部门全路径名，如「总公司 / 研发中心 / 前端组」 */
export const deptFullName = (id: number): string => {
  const names: string[] = [];
  let cur = findDept(id);
  let guard = 0;
  while (cur && guard < 20) {
    names.unshift(cur.deptName);
    cur = cur.parentId ? findDept(cur.parentId) : undefined;
    guard += 1;
  }
  return names.join(' / ');
};

/** candidateId 是否是 ancestorId 的下级（含多层） */
export const isDeptDescendant = (candidateId: number, ancestorId: number) => {
  let cur = findDept(candidateId);
  let guard = 0;
  while (cur && guard < 20) {
    if (cur.parentId === ancestorId) return true;
    cur = cur.parentId ? findDept(cur.parentId) : undefined;
    guard += 1;
  }
  return false;
};

/** candidateId 是否是 ancestorId 的下级职务（沿 parent_position_id 向上找） */
export const isPositionDescendant = (
  candidateId: number,
  ancestorId: number,
) => {
  let cur = findPosition(candidateId);
  let guard = 0;
  while (cur && guard < 20) {
    if (cur.parentPositionId === ancestorId) return true;
    cur = cur.parentPositionId
      ? findPosition(cur.parentPositionId)
      : undefined;
    guard += 1;
  }
  return false;
};

/** candidateId 是否是 ancestorId 的下级权限（沿 parent_id 向上找） */
export const isPermissionDescendant = (
  candidateId: number,
  ancestorId: number,
) => {
  let cur = findPermission(candidateId);
  let guard = 0;
  while (cur && guard < 20) {
    if (cur.parentId === ancestorId) return true;
    cur = cur.parentId ? findPermission(cur.parentId) : undefined;
    guard += 1;
  }
  return false;
};
