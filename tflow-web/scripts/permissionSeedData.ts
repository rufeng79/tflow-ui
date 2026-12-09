/**
 * 权限导入模板种子 —— 覆盖 14 个域（与 src/services/ 一一对应）。
 *
 * 编码规则（与用户决定一致）：
 *   <module>:<resourceType>:<action>
 *   例：user:menu:view / user:button:create / user:api:list / data:data:dept
 *
 * 资源类型 ∈ {menu, button, api, data}
 *
 * 列：业务功能编码 | 权限标识符 | 权限名称 | 资源类型 | 父级权限标识符 | 排序 | 状态 | 描述
 *   - 业务功能编码：与 mock/features.ts 中的 functionCode 对齐，如 user:query
 *   - 客户端 ID 由后端按 session 注入，模板/导入不再带这一列
 *
 * 产物：
 *   public/templates/permissions-import-template.xlsx —— 空白导入模板
 *   public/templates/permissions-import-full.xlsx     —— 全部权限清单
 *   docs/bpm-permissions.sql                          —— BPM 域权限的 INSERT SQL
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUT_DIR = resolve(__dirname, '../public/templates');
/** BPM 域权限的 SQL 落盘位置 */
const SQL_OUT_PATH = resolve(__dirname, '../docs/bpm-permissions.sql');
/** BPM 域权限归属的客户端 ID */
const BPM_CLIENT_ID = 4;
/** BPM 域权限码前缀 */
const BPM_CODE_PREFIX = 'bpm:';
/**
 * 这些菜单在库里已经存在（老码 flow:menu:view / flow:definition:menu:view /
 * runtime:menu:start / runtime:menu:query），后端 changeset 是**就地改名**，
 * 改完 code 就和本文件一致了 —— 所以 SQL 里不再重复 INSERT，
 * 否则会撞唯一键 uk_client_perm(client_id, perm_code)。
 */
const RENAMED_BY_BACKEND = new Set([
  'bpm:menu:view',
  'bpm:menu:definition',
  'bpm:menu:start',
  'bpm:menu:query',
]);

type ResourceType = 'menu' | 'button' | 'api' | 'data';

type Seed = {
  /** 业务功能编码（与 BizFunction.feature.functionCode 对齐） */
  functionCode: string;
  /** 权限标识符：<module>:<resourceType>:<action> */
  permissionCode: string;
  /** 权限名称 */
  permissionName: string;
  resourceType: ResourceType;
  /** 父级权限标识符；顶级为空 */
  parentCode?: string;
  /** 排序，越小越靠前；默认 0 */
  sort?: number;
  /** 1 启用，0 禁用；默认 1 */
  status?: 0 | 1;
  /** 描述，可选 */
  description?: string;
  /** 菜单图标（仅 menu） */
  icon?: string;
  /** 菜单组件路径（仅 menu） */
  component?: string;
  /** 路由路径（menu）或接口路径（api）；api 存的是服务内部路径，不含网关前缀 */
  path?: string;
  /** 接口方法（仅 api）：GET / POST / PUT / DELETE */
  httpMethod?: string;
};

const ok = (s: Seed): Seed => ({ status: 1, sort: 0, ...s });

/* ===== 用户中心 / 用户查询 ===== */
const userQuery: Seed[] = [
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:menu:view',
    permissionName: '查看用户',
    resourceType: 'menu',
    sort: 1,
    description: '用户管理菜单',
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:button:create',
    permissionName: '新建用户',
    resourceType: 'button',
    parentCode: 'user:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:button:update',
    permissionName: '编辑用户',
    resourceType: 'button',
    parentCode: 'user:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:button:delete',
    permissionName: '删除用户',
    resourceType: 'button',
    parentCode: 'user:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:button:export',
    permissionName: '导出用户',
    resourceType: 'button',
    parentCode: 'user:menu:view',
    sort: 13,
    description: '导出用户列表',
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:list',
    permissionName: '用户列表',
    resourceType: 'api',
    parentCode: 'user:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:detail',
    permissionName: '用户详情',
    resourceType: 'api',
    parentCode: 'user:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:create',
    permissionName: '新建用户接口',
    resourceType: 'api',
    parentCode: 'user:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:update',
    permissionName: '更新用户接口',
    resourceType: 'api',
    parentCode: 'user:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:delete',
    permissionName: '删除用户接口',
    resourceType: 'api',
    parentCode: 'user:button:delete',
    sort: 104,
  }),
  ok({
    functionCode: 'user:query',
    permissionCode: 'user:api:search',
    permissionName: '用户搜索',
    resourceType: 'api',
    parentCode: 'user:menu:view',
    sort: 105,
  }),
];

/* ===== 用户中心 / 角色管理 ===== */
const roleManage: Seed[] = [
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:menu:view',
    permissionName: '查看角色',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:button:create',
    permissionName: '新建角色',
    resourceType: 'button',
    parentCode: 'role:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:button:update',
    permissionName: '编辑角色',
    resourceType: 'button',
    parentCode: 'role:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:button:delete',
    permissionName: '删除角色',
    resourceType: 'button',
    parentCode: 'role:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:button:bind',
    permissionName: '角色授权',
    resourceType: 'button',
    parentCode: 'role:menu:view',
    sort: 13,
    description: '管理角色绑定的权限',
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:list',
    permissionName: '角色列表',
    resourceType: 'api',
    parentCode: 'role:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:detail',
    permissionName: '角色详情',
    resourceType: 'api',
    parentCode: 'role:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:create',
    permissionName: '新建角色接口',
    resourceType: 'api',
    parentCode: 'role:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:update',
    permissionName: '更新角色接口',
    resourceType: 'api',
    parentCode: 'role:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:delete',
    permissionName: '删除角色接口',
    resourceType: 'api',
    parentCode: 'role:button:delete',
    sort: 104,
  }),
  ok({
    functionCode: 'role:manage',
    permissionCode: 'role:api:search',
    permissionName: '角色搜索',
    resourceType: 'api',
    parentCode: 'role:menu:view',
    sort: 105,
  }),
];

/* ===== 用户中心 / 用户授权（authorization） ===== */
const authz: Seed[] = [
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:menu:view',
    permissionName: '查看授权',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:button:grant',
    permissionName: '新增授权',
    resourceType: 'button',
    parentCode: 'authz:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:button:revoke',
    permissionName: '解除授权',
    resourceType: 'button',
    parentCode: 'authz:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:api:query',
    permissionName: '授权查询',
    resourceType: 'api',
    parentCode: 'authz:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:api:grant',
    permissionName: '批量授权',
    resourceType: 'api',
    parentCode: 'authz:button:grant',
    sort: 101,
  }),
  ok({
    functionCode: 'authz',
    permissionCode: 'authz:api:revoke',
    permissionName: '批量解除授权',
    resourceType: 'api',
    parentCode: 'authz:button:revoke',
    sort: 102,
  }),
];

/* ===== 用户中心 / 部门管理 ===== */
const dept: Seed[] = [
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:menu:view',
    permissionName: '查看部门',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:button:create',
    permissionName: '新建部门',
    resourceType: 'button',
    parentCode: 'dept:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:button:update',
    permissionName: '编辑部门',
    resourceType: 'button',
    parentCode: 'dept:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:button:delete',
    permissionName: '删除部门',
    resourceType: 'button',
    parentCode: 'dept:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:api:tree',
    permissionName: '部门树',
    resourceType: 'api',
    parentCode: 'dept:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:api:detail',
    permissionName: '部门详情',
    resourceType: 'api',
    parentCode: 'dept:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:api:create',
    permissionName: '新建部门接口',
    resourceType: 'api',
    parentCode: 'dept:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:api:update',
    permissionName: '更新部门接口',
    resourceType: 'api',
    parentCode: 'dept:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'dept:manage',
    permissionCode: 'dept:api:delete',
    permissionName: '删除部门接口',
    resourceType: 'api',
    parentCode: 'dept:button:delete',
    sort: 104,
  }),
];

/* ===== 用户中心 / 客户端管理 ===== */
const client: Seed[] = [
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:menu:view',
    permissionName: '查看客户端',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:button:create',
    permissionName: '新建客户端',
    resourceType: 'button',
    parentCode: 'client:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:button:update',
    permissionName: '编辑客户端',
    resourceType: 'button',
    parentCode: 'client:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:button:delete',
    permissionName: '删除客户端',
    resourceType: 'button',
    parentCode: 'client:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:button:copy',
    permissionName: '复制客户端',
    resourceType: 'button',
    parentCode: 'client:menu:view',
    sort: 13,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:button:reset-secret',
    permissionName: '重置客户端密钥',
    resourceType: 'button',
    parentCode: 'client:menu:view',
    sort: 14,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:api:list',
    permissionName: '客户端列表',
    resourceType: 'api',
    parentCode: 'client:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:api:detail',
    permissionName: '客户端详情',
    resourceType: 'api',
    parentCode: 'client:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:api:create',
    permissionName: '新建客户端接口',
    resourceType: 'api',
    parentCode: 'client:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:api:update',
    permissionName: '更新客户端接口',
    resourceType: 'api',
    parentCode: 'client:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'client:manage',
    permissionCode: 'client:api:delete',
    permissionName: '删除客户端接口',
    resourceType: 'api',
    parentCode: 'client:button:delete',
    sort: 104,
  }),
];

/* ===== 权限中心 / 业务组 ===== */
const bizGroup: Seed[] = [
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:menu:view',
    permissionName: '查看业务组',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:button:create',
    permissionName: '新建业务组',
    resourceType: 'button',
    parentCode: 'bizGroup:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:button:update',
    permissionName: '编辑业务组',
    resourceType: 'button',
    parentCode: 'bizGroup:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:button:delete',
    permissionName: '删除业务组',
    resourceType: 'button',
    parentCode: 'bizGroup:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:api:list',
    permissionName: '业务组列表',
    resourceType: 'api',
    parentCode: 'bizGroup:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:api:all',
    permissionName: '业务组全量',
    resourceType: 'api',
    parentCode: 'bizGroup:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:api:create',
    permissionName: '新建业务组接口',
    resourceType: 'api',
    parentCode: 'bizGroup:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:api:update',
    permissionName: '更新业务组接口',
    resourceType: 'api',
    parentCode: 'bizGroup:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'biz-group:manage',
    permissionCode: 'bizGroup:api:delete',
    permissionName: '删除业务组接口',
    resourceType: 'api',
    parentCode: 'bizGroup:button:delete',
    sort: 104,
  }),
];

/* ===== 权限中心 / 业务功能 ===== */
const bizFunction: Seed[] = [
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:menu:view',
    permissionName: '查看业务功能',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:button:create',
    permissionName: '新建业务功能',
    resourceType: 'button',
    parentCode: 'bizFunction:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:button:update',
    permissionName: '编辑业务功能',
    resourceType: 'button',
    parentCode: 'bizFunction:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:button:delete',
    permissionName: '删除业务功能',
    resourceType: 'button',
    parentCode: 'bizFunction:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:api:list',
    permissionName: '业务功能列表',
    resourceType: 'api',
    parentCode: 'bizFunction:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:api:all',
    permissionName: '业务功能全量',
    resourceType: 'api',
    parentCode: 'bizFunction:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:api:create',
    permissionName: '新建业务功能接口',
    resourceType: 'api',
    parentCode: 'bizFunction:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:api:update',
    permissionName: '更新业务功能接口',
    resourceType: 'api',
    parentCode: 'bizFunction:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'biz-function:manage',
    permissionCode: 'bizFunction:api:delete',
    permissionName: '删除业务功能接口',
    resourceType: 'api',
    parentCode: 'bizFunction:button:delete',
    sort: 104,
  }),
];

/* ===== 权限中心 / 权限条目 ===== */
const permission: Seed[] = [
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:menu:view',
    permissionName: '查看权限',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:button:create',
    permissionName: '新建权限',
    resourceType: 'button',
    parentCode: 'permission:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:button:update',
    permissionName: '编辑权限',
    resourceType: 'button',
    parentCode: 'permission:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:button:delete',
    permissionName: '删除权限',
    resourceType: 'button',
    parentCode: 'permission:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:button:import',
    permissionName: '批量导入权限',
    resourceType: 'button',
    parentCode: 'permission:menu:view',
    sort: 13,
    description: '通过 Excel 批量导入',
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:api:list',
    permissionName: '权限列表',
    resourceType: 'api',
    parentCode: 'permission:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:api:detail',
    permissionName: '权限详情',
    resourceType: 'api',
    parentCode: 'permission:menu:view',
    sort: 101,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:api:create',
    permissionName: '新建权限接口',
    resourceType: 'api',
    parentCode: 'permission:button:create',
    sort: 102,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:api:update',
    permissionName: '更新权限接口',
    resourceType: 'api',
    parentCode: 'permission:button:update',
    sort: 103,
  }),
  ok({
    functionCode: 'permission:manage',
    permissionCode: 'permission:api:delete',
    permissionName: '删除权限接口',
    resourceType: 'api',
    parentCode: 'permission:button:delete',
    sort: 104,
  }),
];

/* ===== 权限中心 / 角色权限绑定 ===== */
const roleBind: Seed[] = [
  ok({
    functionCode: 'role-permission:bind',
    permissionCode: 'roleBind:menu:view',
    permissionName: '查看角色权限绑定',
    resourceType: 'menu',
    sort: 1,
  }),
  ok({
    functionCode: 'role-permission:bind',
    permissionCode: 'roleBind:button:save',
    permissionName: '保存角色权限绑定',
    resourceType: 'button',
    parentCode: 'roleBind:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'role-permission:bind',
    permissionCode: 'roleBind:api:query',
    permissionName: '查询角色权限',
    resourceType: 'api',
    parentCode: 'roleBind:menu:view',
    sort: 100,
  }),
  ok({
    functionCode: 'role-permission:bind',
    permissionCode: 'roleBind:api:save',
    permissionName: '保存角色权限接口',
    resourceType: 'api',
    parentCode: 'roleBind:button:save',
    sort: 101,
  }),
];

/* ===== 流程中心 / 流程定义 ===== */
/**
 * BPM 域的权限码统一以 `bpm:` 开头：
 * - 流程定义与流程运行时共用 `bpm:` 根；表单域单独用 `bpm:form:`，避免与流程定义撞码
 * - api 记录的 path 是**服务内部路径**（网关的 /bpm 前缀已剥离），httpMethod 供后端接口鉴权
 */
const flow: Seed[] = [
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:menu:view',
    permissionName: '流程管理',
    resourceType: 'menu',
    icon: 'BranchesOutlined',
    component: 'layouts/default/index',
    path: '/process',
    sort: 5,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:menu:definition',
    permissionName: '流程定义',
    resourceType: 'menu',
    parentCode: 'bpm:menu:view',
    icon: 'TableOutlined',
    component: './admin/flows',
    path: '/process/flows',
    sort: 1,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:create',
    permissionName: '新建流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 10,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:update',
    permissionName: '编辑流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 11,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:delete',
    permissionName: '删除流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 12,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:design',
    permissionName: '设计流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 13,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:new-version',
    permissionName: '新建版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 14,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:copy-version',
    permissionName: '复制版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 15,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:deploy',
    permissionName: '部署版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 16,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:suspend',
    permissionName: '挂起版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 17,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:activate',
    permissionName: '激活版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 18,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:delete-version',
    permissionName: '删除版本',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 19,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:export',
    permissionName: '导出流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 20,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:button:import',
    permissionName: '导入流程',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 21,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:list',
    permissionName: '流程列表',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/definitions',
    httpMethod: 'GET',
    sort: 100,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:detail',
    permissionName: '流程详情',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/definition/:id',
    httpMethod: 'GET',
    sort: 101,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:create',
    permissionName: '新建流程接口',
    resourceType: 'api',
    parentCode: 'bpm:button:create',
    path: '/api/flow/definition',
    httpMethod: 'POST',
    sort: 102,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:update',
    permissionName: '更新流程接口',
    resourceType: 'api',
    parentCode: 'bpm:button:update',
    path: '/api/flow/definition/:id',
    httpMethod: 'PUT',
    sort: 103,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:delete',
    permissionName: '删除流程接口',
    resourceType: 'api',
    parentCode: 'bpm:button:delete',
    path: '/api/flow/definition/:id',
    httpMethod: 'DELETE',
    sort: 104,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:versions',
    permissionName: '流程版本列表',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/definition/:id/versions',
    httpMethod: 'GET',
    sort: 105,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:new-version',
    permissionName: '新建版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:new-version',
    path: '/api/flow/definition/:id/version',
    httpMethod: 'POST',
    sort: 106,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:copy-version',
    permissionName: '复制版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:copy-version',
    path: '/api/flow/version/:id/copy',
    httpMethod: 'POST',
    sort: 107,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:version-detail',
    permissionName: '版本详情接口',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/version/:id',
    httpMethod: 'GET',
    sort: 108,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:version-xml',
    permissionName: '拉取版本 BPMN XML',
    resourceType: 'api',
    parentCode: 'bpm:button:design',
    path: '/api/flow/version/:id/xml',
    httpMethod: 'GET',
    sort: 109,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:version-xml-save',
    permissionName: '保存版本 BPMN XML',
    resourceType: 'api',
    parentCode: 'bpm:button:design',
    path: '/api/flow/version/:id/xml',
    httpMethod: 'PUT',
    sort: 110,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:version-delete',
    permissionName: '删除版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:delete-version',
    path: '/api/flow/version/:id',
    httpMethod: 'DELETE',
    sort: 111,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:deploy',
    permissionName: '部署版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:deploy',
    path: '/api/flow/version/:id/deploy',
    httpMethod: 'POST',
    sort: 112,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:suspend',
    permissionName: '挂起版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:suspend',
    path: '/api/flow/version/:id/suspend',
    httpMethod: 'POST',
    sort: 113,
  }),
  ok({
    functionCode: 'flow:manage',
    permissionCode: 'bpm:api:activate',
    permissionName: '激活版本接口',
    resourceType: 'api',
    parentCode: 'bpm:button:activate',
    path: '/api/flow/version/:id/activate',
    httpMethod: 'POST',
    sort: 114,
  }),
];

/* ===== 流程中心 / 表单管理 ===== */
/**
 * 表单域用 `bpm:form:` 子域段，与流程定义（`bpm:` 根）区分开，
 * 否则 create/update/delete/design 这几个动作会与流程定义撞码。
 */
const form: Seed[] = [
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:btn:form:create',
    permissionName: '新建表单',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 30,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:btn:form:update',
    permissionName: '编辑表单',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 31,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:btn:form:delete',
    permissionName: '删除表单',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 32,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:btn:form:design',
    permissionName: '设计表单',
    resourceType: 'button',
    parentCode: 'bpm:menu:view',
    sort: 33,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:list',
    permissionName: '表单列表',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/:flowId/version/:versionId/forms',
    httpMethod: 'GET',
    sort: 130,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:all',
    permissionName: '表单列表（全量）',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/flow/:flowId/version/:versionId/forms/all',
    httpMethod: 'GET',
    sort: 131,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:detail',
    permissionName: '表单详情',
    resourceType: 'api',
    parentCode: 'bpm:menu:view',
    path: '/api/form/:id',
    httpMethod: 'GET',
    sort: 132,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:create',
    permissionName: '新建表单接口',
    resourceType: 'api',
    parentCode: 'bpm:btn:form:create',
    path: '/api/flow/:flowId/version/:versionId/form',
    httpMethod: 'POST',
    sort: 133,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:update',
    permissionName: '更新表单接口',
    resourceType: 'api',
    parentCode: 'bpm:btn:form:update',
    path: '/api/form/:id',
    httpMethod: 'PUT',
    sort: 134,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:delete',
    permissionName: '删除表单接口',
    resourceType: 'api',
    parentCode: 'bpm:btn:form:delete',
    path: '/api/form/:id',
    httpMethod: 'DELETE',
    sort: 135,
  }),
  ok({
    functionCode: 'form:manage',
    permissionCode: 'bpm:form:api:save-schema',
    permissionName: '保存表单 Schema',
    resourceType: 'api',
    parentCode: 'bpm:btn:form:design',
    path: '/api/form/:id/schema',
    httpMethod: 'PUT',
    sort: 136,
  }),
];

/* ===== 流程中心 / 流程运行时 ===== */
/**
 * 运行时与流程定义共用 `bpm:` 根（动作名不冲突），菜单挂在「流程管理」下。
 */
const runtime: Seed[] = [
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:menu:start',
    permissionName: '发起流程',
    resourceType: 'menu',
    parentCode: 'bpm:menu:view',
    icon: 'RocketOutlined',
    component: './admin/start',
    path: '/process/start',
    sort: 2,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:menu:query',
    permissionName: '流程查询',
    resourceType: 'menu',
    parentCode: 'bpm:menu:view',
    icon: 'SearchOutlined',
    component: './admin/process/query',
    path: '/process/query',
    sort: 3,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:button:start',
    permissionName: '发起流程实例',
    resourceType: 'button',
    parentCode: 'bpm:menu:start',
    sort: 10,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:button:approve',
    permissionName: '审批任务',
    resourceType: 'button',
    parentCode: 'bpm:menu:query',
    sort: 11,
    description: '审批/退回/驳回',
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:startable',
    permissionName: '可发起流程',
    resourceType: 'api',
    parentCode: 'bpm:menu:start',
    path: '/api/runtime/process/startable',
    httpMethod: 'GET',
    sort: 100,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:start-form',
    permissionName: '启动表单',
    resourceType: 'api',
    parentCode: 'bpm:menu:start',
    path: '/api/runtime/process/:flowKey/start-form',
    httpMethod: 'GET',
    sort: 101,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:start',
    permissionName: '启动流程实例',
    resourceType: 'api',
    parentCode: 'bpm:button:start',
    path: '/api/runtime/process/start',
    httpMethod: 'POST',
    sort: 102,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:current-task',
    permissionName: '当前任务',
    resourceType: 'api',
    parentCode: 'bpm:button:start',
    path: '/api/runtime/process/:instanceId/current-task',
    httpMethod: 'GET',
    sort: 103,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:tasks',
    permissionName: '我的任务',
    resourceType: 'api',
    parentCode: 'bpm:menu:query',
    path: '/api/runtime/tasks',
    httpMethod: 'GET',
    sort: 104,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:task-detail',
    permissionName: '任务详情',
    resourceType: 'api',
    parentCode: 'bpm:menu:query',
    path: '/api/runtime/tasks/:id',
    httpMethod: 'GET',
    sort: 105,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:approve',
    permissionName: '审批接口',
    resourceType: 'api',
    parentCode: 'bpm:button:approve',
    path: '/api/runtime/tasks/:id/approval',
    httpMethod: 'POST',
    sort: 106,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:instances',
    permissionName: '流程实例查询',
    resourceType: 'api',
    parentCode: 'bpm:menu:query',
    path: '/api/runtime/process/instances',
    httpMethod: 'GET',
    sort: 107,
  }),
  ok({
    functionCode: 'process:runtime',
    permissionCode: 'bpm:api:operations',
    permissionName: '系统 Operation 目录',
    resourceType: 'api',
    parentCode: 'bpm:button:design',
    path: '/api/runtime/operations',
    httpMethod: 'GET',
    sort: 108,
  }),
];

/* ===== 账户中心 / MFA ===== */
const mfa: Seed[] = [
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:button:enroll',
    permissionName: '绑定 MFA 因子',
    resourceType: 'button',
    sort: 10,
    description: 'TOTP / EMAIL / PHONE',
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:button:unbind',
    permissionName: '解绑 MFA 因子',
    resourceType: 'button',
    sort: 11,
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:api:list',
    permissionName: 'MFA 因子列表',
    resourceType: 'api',
    sort: 100,
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:api:enroll',
    permissionName: '发起绑定',
    resourceType: 'api',
    parentCode: 'mfa:button:enroll',
    sort: 101,
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:api:verify-enroll',
    permissionName: '校验绑定',
    resourceType: 'api',
    parentCode: 'mfa:button:enroll',
    sort: 102,
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:api:unbind-send-code',
    permissionName: '解绑发验证码',
    resourceType: 'api',
    parentCode: 'mfa:button:unbind',
    sort: 103,
  }),
  ok({
    functionCode: 'mfa',
    permissionCode: 'mfa:api:unbind',
    permissionName: '解绑',
    resourceType: 'api',
    parentCode: 'mfa:button:unbind',
    sort: 104,
  }),
];

/* ===== 账户中心 / 个人设置 ===== */
const account: Seed[] = [
  ok({
    functionCode: 'account',
    permissionCode: 'account:menu:settings',
    permissionName: '个人设置',
    resourceType: 'menu',
    sort: 1,
  }),
];

/* ===== 数据范围（特殊 module = data）==== */
const data: Seed[] = [
  ok({
    functionCode: 'data:scope',
    permissionCode: 'data:data:all',
    permissionName: '全部数据',
    resourceType: 'data',
    sort: 100,
    description: '可见全部数据',
  }),
  ok({
    functionCode: 'data:scope',
    permissionCode: 'data:data:dept',
    permissionName: '本部门数据',
    resourceType: 'data',
    sort: 101,
    description: '仅可见本部门及下级数据',
  }),
  ok({
    functionCode: 'data:scope',
    permissionCode: 'data:data:self',
    permissionName: '仅本人数据',
    resourceType: 'data',
    sort: 102,
    description: '仅可见本人相关数据',
  }),
];

export const ALL_PERMISSIONS: Seed[] = [
  ...userQuery,
  ...roleManage,
  ...authz,
  ...dept,
  ...client,
  ...bizGroup,
  ...bizFunction,
  ...permission,
  ...roleBind,
  ...flow,
  ...form,
  ...runtime,
  ...mfa,
  ...account,
  ...data,
];

const HEADERS = [
  '业务功能编码',
  '权限标识符',
  '权限名称',
  '资源类型',
  '父级权限标识符',
  '排序',
  '状态',
  '描述',
] as const;

function toRow(s: Seed): (string | number)[] {
  return [
    s.functionCode,
    s.permissionCode,
    s.permissionName,
    s.resourceType,
    s.parentCode ?? '',
    s.sort ?? 0,
    s.status ?? 1,
    s.description ?? '',
  ];
}

function buildSheet(wb: XLSX.WorkBook, sheetName: string, rows: Seed[]): void {
  const aoa: (string | number)[][] = [[...HEADERS], ...rows.map(toRow)];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 22 }, // 业务功能编码
    { wch: 30 }, // 权限标识符
    { wch: 22 }, // 权限名称
    { wch: 12 }, // 资源类型
    { wch: 30 }, // 父级权限标识符
    { wch: 8 }, // 排序
    { wch: 8 }, // 状态
    { wch: 32 }, // 描述
  ];
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
}

/** SQL 字面量：空值写成 NULL，字符串单引号转义 */
function sqlValue(v: string | number | undefined): string {
  if (v === undefined || v === '') return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}

/**
 * 生成 BPM 域权限的 INSERT SQL。
 *
 * - 只取 `bpm:` 前缀的权限（流程定义 / 表单 / 运行时），client_id 写死 BPM_CLIENT_ID
 * - parent_id 用子查询按 perm_code 找父级，不依赖具体 id，父级必须先插入
 * - path 存服务内部路径（网关的 /bpm 前缀已剥离），httpMethod 供后端接口鉴权
 */
function buildBpmSql(): string {
  const rows = ALL_PERMISSIONS.filter(
    (s) =>
      s.permissionCode.startsWith(BPM_CODE_PREFIX) &&
      !RENAMED_BY_BACKEND.has(s.permissionCode),
  );
  const columns =
    '(`client_id`, `parent_id`, `perm_code`, `perm_name`, `perm_type`, `icon`, `component`, `path`, `http_method`, `sort`)';

  const lines: string[] = [];
  lines.push(
    '-- =============================================================',
  );
  lines.push(`-- BPM 流程中心权限（client_id = ${BPM_CLIENT_ID}）`);
  lines.push('--');
  lines.push('-- 由 scripts/permissionSeedData.ts 生成，请勿手改；');
  lines.push('-- 改完种子数据后跑 `npm run template:permissions` 重新生成。');
  lines.push('--');
  lines.push('-- 执行顺序（重要）：');
  lines.push(
    '--   1) 先执行后端 changeset：docs/bpm-permissions-changelog-0.7.sql',
  );
  lines.push(
    '--      （拷到 liquibase-sql/tjava/auth-server-local/changelog/changelog-0.7.sql 跑）',
  );
  lines.push(
    '--      —— 它把库里的老码就地改名，并给微应用入口腾出 bpm:menu:view；',
  );
  lines.push('--   2) 再执行本文件 —— 补齐新增的按钮 / 接口权限。');
  lines.push('--');
  lines.push('-- 说明：');
  lines.push(
    '-- 1. 权限码统一 `bpm:` 开头；表单域用 `bpm:form:` 子域段与流程定义区分。',
  );
  lines.push(
    '-- 2. 下面这 4 条菜单由后端 changeset 就地改名（库里已有，改名后 code 与这里一致），',
  );
  lines.push(
    '--    本文件不再重复 INSERT，否则会撞唯一键 uk_client_perm(client_id, perm_code)：',
  );
  for (const code of RENAMED_BY_BACKEND) {
    lines.push(`--      - ${code}`);
  }
  lines.push(
    '-- 3. parent_id 用子查询按 perm_code 定位，**必须按文件顺序执行**（父级在前）；',
  );
  lines.push(
    '--    子查询套了派生表（AS p），绕开 MySQL 的 ERROR 1093（不能在 INSERT 里引用目标表）。',
  );
  lines.push('-- 4. api 行的 path 是服务内部路径（不含网关的 /bpm 前缀）。');
  lines.push(
    '--    若网关不剥离 /bpm 前缀，执行完文件末尾的 UPDATE 把 path 补上前缀。',
  );
  lines.push(
    '-- 5. 重复执行会报 Duplicate entry（client_id + perm_code 唯一），先跑下面的自检。',
  );
  lines.push(
    '-- =============================================================',
  );
  lines.push('');
  lines.push('-- ---------- 0) 导入前自检：确认目标编码未被占用 ----------');
  lines.push(
    'SELECT id, client_id, perm_code, perm_name, perm_type, parent_id, path, http_method',
  );
  lines.push('FROM `permission`');
  lines.push(`WHERE client_id = ${BPM_CLIENT_ID}`);
  lines.push("  AND (perm_code LIKE 'bpm:%'");
  lines.push("       OR perm_code LIKE 'flow:%'");
  lines.push("       OR perm_code LIKE 'form:%'");
  lines.push("       OR perm_code LIKE 'runtime:%')");
  lines.push('ORDER BY perm_code;');
  lines.push('');
  lines.push(
    '-- 注意：微应用入口菜单（path = /bpm/*）的老码也是 bpm:menu:view，',
  );
  lines.push(
    '-- 后端 changeset 已把它改成 bpmApp:menu:view（给流程管理腾出这个码）。',
  );
  lines.push(
    `-- 若自检发现本 client 仍有 bpm:menu:view + path = /bpm/*，先手动改名：`,
  );
  lines.push(
    `-- UPDATE \`permission\` SET perm_code = 'bpmApp:menu:view' WHERE client_id = ${BPM_CLIENT_ID} AND perm_code = 'bpm:menu:view' AND path = '/bpm/*';`,
  );
  lines.push('');

  for (const s of rows) {
    // 父级用派生表包一层：MySQL 不允许在 INSERT 的子查询里直接引用目标表
    // （ERROR 1093: You can't specify target table 'permission' for update in FROM clause），
    // 派生表会先物化成临时表，绕开这个限制。
    const parent = s.parentCode
      ? `(SELECT id FROM (SELECT id FROM \`permission\` WHERE client_id = ${BPM_CLIENT_ID} AND perm_code = '${s.parentCode}') AS p)`
      : '0';
    const values = [
      String(BPM_CLIENT_ID),
      parent,
      sqlValue(s.permissionCode),
      sqlValue(s.permissionName),
      sqlValue(s.resourceType),
      sqlValue(s.icon),
      sqlValue(s.component),
      sqlValue(s.path),
      sqlValue(s.httpMethod),
      String(s.sort ?? 0),
    ].join(', ');
    lines.push(`INSERT INTO \`permission\` ${columns}`);
    lines.push(`VALUES (${values});`);
    lines.push('');
  }

  lines.push(
    '-- =============================================================',
  );
  lines.push(
    '-- 授予超级管理员（role_id = 1），跟后端 changelog-0.6 的做法一致；',
  );
  lines.push('-- INSERT IGNORE 保证重复执行不报错（uk_role_perm 唯一键）。');
  lines.push('INSERT IGNORE INTO `role_perm` (`role_id`, `perm_id`)');
  lines.push('SELECT 1, `id` FROM `permission`');
  lines.push(` WHERE client_id = ${BPM_CLIENT_ID}`);
  lines.push("   AND (perm_code LIKE 'bpm:%' OR perm_code LIKE 'bpmApp:%');");
  lines.push('');

  lines.push(
    '-- =============================================================',
  );
  lines.push(
    '-- 网关不剥离 /bpm 前缀时执行（把内部路径补成前端实际请求的路径）',
  );
  lines.push('-- UPDATE `permission`');
  lines.push("--    SET path = CONCAT('/bpm', path)");
  lines.push(`--  WHERE client_id = ${BPM_CLIENT_ID}`);
  lines.push("--    AND perm_type = 'api'");
  lines.push("--    AND path LIKE '/api/%';");
  lines.push(
    '-- =============================================================',
  );

  return `${lines.join('\n')}\n`;
}

function build(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  // 1) 空白模板（仅表头）
  const templateWb = XLSX.utils.book_new();
  const templateWs = XLSX.utils.aoa_to_sheet([[...HEADERS]]);
  templateWs['!cols'] = [
    { wch: 22 },
    { wch: 30 },
    { wch: 22 },
    { wch: 12 },
    { wch: 30 },
    { wch: 8 },
    { wch: 8 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(templateWb, templateWs, 'Permissions');
  const templatePath = resolve(OUT_DIR, 'permissions-import-template.xlsx');
  writeFileSync(
    templatePath,
    new Uint8Array(XLSX.write(templateWb, { type: 'array', bookType: 'xlsx' })),
  );
  console.log(`[generate] template (blank) -> ${templatePath}`);

  // 2) 完整导入清单（覆盖现有 14 个域，可直接导入数据库）
  const fullWb = XLSX.utils.book_new();
  buildSheet(fullWb, 'Permissions', ALL_PERMISSIONS);
  const fullPath = resolve(OUT_DIR, 'permissions-import-full.xlsx');
  writeFileSync(
    fullPath,
    new Uint8Array(XLSX.write(fullWb, { type: 'array', bookType: 'xlsx' })),
  );
  console.log(
    `[generate] full import list (${ALL_PERMISSIONS.length} rows) -> ${fullPath}`,
  );

  // 3) BPM 域权限的 INSERT SQL
  writeFileSync(SQL_OUT_PATH, buildBpmSql(), 'utf8');
  console.log(`[generate] bpm permission sql -> ${SQL_OUT_PATH}`);
}

build();
