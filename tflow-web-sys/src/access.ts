/**
 * @see https://umijs.org/docs/max/access#access
 *
 * 把后端权限码翻译成 useAccess() 可消费的布尔对象。
 *
 * 数据来源：登录后由 `app.tsx` 的 `getInitialState` 调用
 * `POST /api/sys-server/permissions/check`，把结果 `{code→boolean}` 缓存到
 * `initialState.permissionMap`，本工厂从这里同步读取。
 *
 * 权限码定义在 `src/access/permissionCodes.ts`。
 * */

import type { ALL_PERMISSION_CODES } from './access/permissionCodes';
import { isPlatformTenant } from './utils/tenantContext';

type AccessState =
  | {
      currentUser?: User.CurrentUser;
      permissionMap?: Record<string, boolean>;
    }
  | undefined;

export default function access(initialState: AccessState) {
  const map = initialState?.permissionMap ?? {};
  const bool = (code: string): boolean => !!map[code];

  // 始终返回完整对象：未登录时所有 bool 为 false（保留 canAdmin 字段向后兼容）
  return {
    canAdmin: bool('user:menu:view'),

    // menu
    canUserView: bool('user:menu:view'),
    canRoleView: bool('role:menu:view'),
    canAuthzView: bool('authz:menu:view'),
    canDeptView: bool('dept:menu:view'),
    canBizGroupView: bool('bizGroup:menu:view'),
    canBizFunctionView: bool('bizFunction:menu:view'),
    canPermissionView: bool('permission:menu:view'),
    canRoleBindView: bool('roleBind:menu:view'),
    canClientView: bool('client:menu:view'),
    canFlowView: bool('bpm:menu:view'),
    canRuntimeStart: bool('bpm:menu:start'),
    canRuntimeQuery: bool('bpm:menu:query'),
    // 商户管理是平台自己的功能：平台用户切到某个商户后不再可见
    canTenantView: bool('tenant:menu:view') && isPlatformTenant(),
    // 数据归档：跨租户搬数据，只有「当前操作商户 = 平台」时才可见（后端另要求超级管理员）
    canArchiveView: isPlatformTenant(),

    // user
    canUserCreate: bool('user:button:create'),
    canUserUpdate: bool('user:button:update'),
    canUserDelete: bool('user:button:delete'),
    canUserResetPwd: bool('user:button:resetPwd'),

    // role
    canRoleCreate: bool('role:button:create'),
    canRoleUpdate: bool('role:button:update'),
    canRoleDelete: bool('role:button:delete'),
    canRoleBind: bool('role:button:bind'),

    // authz
    canAuthzCreate: bool('authz:button:create'),
    canAuthzDelete: bool('authz:button:delete'),

    // dept
    canDeptCreate: bool('dept:button:create'),
    canDeptUpdate: bool('dept:button:update'),
    canDeptDelete: bool('dept:button:delete'),

    // bizGroup
    canBizGroupCreate: bool('bizGroup:button:create'),
    canBizGroupUpdate: bool('bizGroup:button:update'),
    canBizGroupDelete: bool('bizGroup:button:delete'),

    // bizFunction
    canBizFunctionCreate: bool('bizFunction:button:create'),
    canBizFunctionUpdate: bool('bizFunction:button:update'),
    canBizFunctionDelete: bool('bizFunction:button:delete'),

    // permission（/admin 旧版权限页）
    canPermissionCreate: bool('permission:button:create'),
    canPermissionUpdate: bool('permission:button:update'),
    canPermissionDelete: bool('permission:button:delete'),
    canPermissionImport: bool('permission:button:import'),

    // 新版系统管理（/system/*）与客户端管理（/clients）：*:btn:* 控制按钮显隐
    // 用户管理
    canUserBtnCreate: bool('user:btn:create'),
    canUserBtnUpdate: bool('user:btn:update'),
    // 分配岗位：优先新码，兼容老码（历史数据里配的是 bindPosition）
    canUserBtnBindPost:
      bool('user:btn:bindPost') || bool('user:btn:bindPosition'),
    canUserBtnBindExtraRole: bool('user:btn:bindExtraRole'),
    canUserBtnResetPwd: bool('user:btn:resetPwd'),
    canUserBtnImport: bool('user:btn:import'),
    canUserBtnExport: bool('user:btn:export'),
    // 角色管理
    canRoleBtnCreate: bool('role:btn:create'),
    canRoleBtnUpdate: bool('role:btn:update'),
    canRoleBtnDelete: bool('role:btn:delete'),
    canRoleBtnBind: bool('role:btn:bind'),
    // 部门管理
    canDeptBtnCreate: bool('dept:btn:create'),
    canDeptBtnUpdate: bool('dept:btn:update'),
    canDeptBtnDelete: bool('dept:btn:delete'),
    canDeptBtnImport: bool('dept:btn:import'),
    canDeptBtnExport: bool('dept:btn:export'),
    // 职务管理
    canPositionBtnCreate: bool('position:btn:create'),
    canPositionBtnUpdate: bool('position:btn:update'),
    canPositionBtnDelete: bool('position:btn:delete'),
    canPositionBtnImport: bool('position:btn:import'),
    canPositionBtnExport: bool('position:btn:export'),
    // 岗位管理（/system/post）：岗位 = 部门 + 职务
    canPostView: bool('post:menu:view'),
    canPostBtnCreate: bool('post:btn:create'),
    canPostBtnUpdate: bool('post:btn:update'),
    canPostBtnDelete: bool('post:btn:delete'),
    canPostBtnBindRole: bool('post:btn:bindRole'),
    canPostBtnImport: bool('post:btn:import'),
    canPostBtnExport: bool('post:btn:export'),
    // 菜单管理（/system/permission）
    canPermBtnCreate: bool('permission:btn:create'),
    canPermBtnUpdate: bool('permission:btn:update'),
    canPermBtnDelete: bool('permission:btn:delete'),
    canPermBtnImport: bool('permission:btn:import'),
    canPermBtnExport: bool('permission:btn:export'),
    // 客户端管理（/clients）
    canClientBtnCreate: bool('client:btn:create'),
    canClientBtnUpdate: bool('client:btn:update'),
    canClientBtnCopy: bool('client:btn:copy'),
    canClientBtnResetSecret: bool('client:btn:resetSecret'),
    canClientBtnDelete: bool('client:btn:delete'),
    // 商户管理（/tenants）
    canTenantBtnCreate: bool('tenant:btn:create'),
    canTenantBtnUpdate: bool('tenant:btn:update'),
    canTenantBtnDelete: bool('tenant:btn:delete'),
    canTenantBtnImport: bool('tenant:btn:import'),
    canTenantBtnExport: bool('tenant:btn:export'),
    // 字典数据（/system/dict）
    canDictView: bool('dict:menu:view'),
    canDictBtnCreate: bool('dict:btn:create'),
    canDictBtnUpdate: bool('dict:btn:update'),
    canDictBtnDelete: bool('dict:btn:delete'),

    // client
    canClientCreate: bool('client:button:create'),
    canClientUpdate: bool('client:button:update'),
    canClientDelete: bool('client:button:delete'),
    canClientResetSecret: bool('client:button:resetSecret'),
    canClientToggleStatus: bool('client:button:toggleStatus'),

    // flow（BPM 流程定义）
    canFlowCreate: bool('bpm:btn:create'),
    canFlowUpdate: bool('bpm:btn:update'),
    canFlowDelete: bool('bpm:btn:delete'),
    canFlowDeploy: bool('bpm:btn:deploy'),
    // 挂起版本（历史命名 undeploy）
    canFlowUndeploy: bool('bpm:btn:suspend'),
    canFlowExport: bool('bpm:btn:export'),
    canFlowImport: bool('bpm:btn:import'),
    canFlowCopy: bool('bpm:btn:copy-version'),
    canFlowVersion: bool('bpm:btn:new-version'),
    canFlowEditVersion: bool('bpm:btn:edit-version'),
    // 设计流程（历史命名 diagram）
    canFlowDiagram: bool('bpm:btn:design'),
    // 流程授权（按岗位 / 用户授权谁能发起）
    canFlowAuth: bool('bpm:btn:auth'),

    // form（BPM 表单）
    canFormCreate: bool('bpm:btn:form:create'),
    canFormUpdate: bool('bpm:btn:form:update'),
    canFormDelete: bool('bpm:btn:form:delete'),
    canFormDesign: bool('bpm:btn:form:design'),

    // roleBind
    canRoleBindSave: bool('roleBind:button:save'),
  } satisfies Record<
    (typeof ALL_PERMISSION_CODES)[number] | 'canAdmin',
    boolean
  >;
}
