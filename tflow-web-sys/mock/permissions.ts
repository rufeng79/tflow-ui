import type { Request, Response } from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as XLSX from 'xlsx';
import { getAccess, waitTime } from './utils';

type PermissionRow = {
  id: number;
  clientId: number;
  bizFunctionId: number;
  permissionCode: string;
  permissionName: string;
  resourceType: 'menu' | 'button' | 'api' | 'data';
  parentId: number;
  path: string;
  sort: number;
  description: string;
  status: 0 | 1;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: PermissionRow[] = [
  {
    id: 1,
    clientId: 1,
    bizFunctionId: 1,
    permissionCode: 'user:menu:view',
    permissionName: '查看用户',
    resourceType: 'menu',
    parentId: 0,
    path: '',
    sort: 1,
    description: '用户管理菜单',
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    clientId: 1,
    bizFunctionId: 1,
    permissionCode: 'user:button:update',
    permissionName: '编辑用户',
    resourceType: 'button',
    parentId: 1,
    path: '',
    sort: 11,
    description: '编辑用户按钮',
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    clientId: 2,
    bizFunctionId: 1,
    permissionCode: 'user:button:delete',
    permissionName: '删除用户',
    resourceType: 'button',
    parentId: 1,
    path: '',
    sort: 12,
    description: '删除用户按钮',
    status: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    clientId: 2,
    bizFunctionId: 1,
    permissionCode: 'user:api:list',
    permissionName: '用户列表',
    resourceType: 'api',
    parentId: 1,
    path: '',
    sort: 100,
    description: '用户查询接口',
    status: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T11:15:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
  {
    id: 5,
    clientId: 3,
    bizFunctionId: 3,
    permissionCode: 'article:button:publish',
    permissionName: '文章发布',
    resourceType: 'button',
    parentId: 0,
    path: '',
    sort: 20,
    description: '发布/撤回文章按钮',
    status: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-05-20T16:45:00+08:00',
    updateTime: '2026-08-04T16:45:00+08:00',
  },
  {
    id: 6,
    clientId: 1,
    bizFunctionId: 5,
    permissionCode: 'data:data:dept',
    permissionName: '本部门数据',
    resourceType: 'data',
    parentId: 0,
    path: '',
    sort: 101,
    description: '仅可见本部门数据',
    status: 0,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-06-01T08:30:00+08:00',
    updateTime: '2026-08-04T08:30:00+08:00',
  },
];

const store: PermissionRow[] = [...seed];

let nextId = store.reduce((max, p) => Math.max(max, p.id), 0) + 1;
const newId = () => nextId++;

/**
 * 把 Excel 一行映射成可识别的字段。
 * 新模板列：业务功能编码 | 权限标识符 | 权限名称 | 资源类型 | 父级权限标识符 | 排序 | 状态 | 描述
 */
type ParsedRow = {
  row: number;
  functionCode: string;
  permissionCode: string;
  permissionName: string;
  resourceType: PermissionRow['resourceType'];
  parentCode: string;
  sort: number;
  status: 0 | 1;
  description: string;
};

const VALID_RESOURCE_TYPES: PermissionRow['resourceType'][] = [
  'menu',
  'button',
  'api',
  'data',
];

const PERMISSION_CODE_RE = /^[a-z][a-zA-Z0-9:_-]{1,63}$/;

function parseImportPayload(buffer: Buffer): {
  rows: ParsedRow[];
  failed: Array<{ row: number; permissionCode: string; reason: string }>;
} {
  const failed: Array<{ row: number; permissionCode: string; reason: string }> = [];
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const wsName = wb.SheetNames[0];
  if (!wsName) {
    return { rows: [], failed: [{ row: 0, permissionCode: '', reason: 'xlsx 没有 sheet' }] };
  }
  const ws = wb.Sheets[wsName];
  const aoa = XLSX.utils.sheet_to_json<string[]>(ws, {
    header: 1,
    blankrows: false,
    defval: '',
  });
  if (aoa.length < 1) {
    return { rows: [], failed: [{ row: 0, permissionCode: '', reason: 'xlsx 为空' }] };
  }
  const header = (aoa[0] ?? []).map((h) => String(h).trim());
  const expected = [
    '业务功能编码',
    '权限标识符',
    '权限名称',
    '资源类型',
    '父级权限标识符',
    '排序',
    '状态',
    '描述',
  ];
  if (header.length !== expected.length || header.some((h, i) => h !== expected[i])) {
    return {
      rows: [],
      failed: [
        {
          row: 1,
          permissionCode: '',
          reason: `表头不正确，应为：${expected.join(' | ')}`,
        },
      ],
    };
  }

  const rows: ParsedRow[] = [];
  for (let i = 1; i < aoa.length; i++) {
    const r = (aoa[i] ?? []) as Array<string | number | undefined>;
    const rowNum = i + 1; // Excel 行号
    const permissionCode = String(r[1] ?? '').trim();
    const functionCode = String(r[0] ?? '').trim();
    const permissionName = String(r[2] ?? '').trim();
    const resourceTypeRaw = String(r[3] ?? '').trim().toLowerCase();
    const parentCode = String(r[4] ?? '').trim();
    const sortNum = Number(r[5] ?? 0);
    const statusNum = Number(r[6] ?? 1);
    const description = String(r[7] ?? '').trim();

    const reasons: string[] = [];
    if (!functionCode) reasons.push('业务功能编码必填');
    if (!permissionCode) reasons.push('权限标识符必填');
    if (!permissionName) reasons.push('权限名称必填');
    if (!VALID_RESOURCE_TYPES.includes(resourceTypeRaw as PermissionRow['resourceType'])) {
      reasons.push(`资源类型必须是 ${VALID_RESOURCE_TYPES.join('/')}`);
    }
    if (!PERMISSION_CODE_RE.test(permissionCode)) {
      reasons.push('权限标识符格式不正确（小写字母开头，1-64 位）');
    }
    if (!Number.isFinite(sortNum)) reasons.push('排序必须是数字');
    if (![0, 1].includes(statusNum)) reasons.push('状态只能是 0 或 1');

    if (reasons.length > 0) {
      failed.push({
        row: rowNum,
        permissionCode: permissionCode || '-',
        reason: reasons.join('；'),
      });
      continue;
    }
    rows.push({
      row: rowNum,
      functionCode,
      permissionCode,
      permissionName,
      resourceType: resourceTypeRaw as PermissionRow['resourceType'],
      parentCode,
      sort: sortNum,
      status: statusNum as 0 | 1,
      description,
    });
  }
  return { rows, failed };
}

/**
 * 业务功能编码 → 业务功能 ID（与 mock/features.ts 对齐）。
 * 函数未识别时落到 fallback = 1。
 */
const functionCodeToId: Record<string, number> = {
  'user:query': 1,
  'role:manage': 2,
  authz: 3,
  'dept:manage': 4,
  'client:manage': 5,
  'biz-group:manage': 6,
  'biz-function:manage': 7,
  'permission:manage': 8,
  'role-permission:bind': 9,
  'flow:manage': 10,
  'form:manage': 11,
  'process:runtime': 12,
  mfa: 13,
  account: 14,
  'data:scope': 15,
};

export default {
  /** GET /api/permissions — 分页 + 过滤 */
  'GET /api/permissions': async (req: Request, res: Response) => {
    await waitTime(200);
    const {
      page = '1',
      size = '10',
      permissionName,
      permissionCode,
      resourceType,
      clientId,
      bizFunctionId,
      parentId,
      status,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (permissionName)
      rows = rows.filter((p) => p.permissionName.includes(permissionName));
    if (permissionCode)
      rows = rows.filter((p) => p.permissionCode.includes(permissionCode));
    if (resourceType) rows = rows.filter((p) => p.resourceType === resourceType);
    if (clientId !== undefined && clientId !== '') {
      rows = rows.filter((p) => String(p.clientId) === String(clientId));
    }
    if (bizFunctionId !== undefined && bizFunctionId !== '') {
      rows = rows.filter(
        (p) => String(p.bizFunctionId) === String(bizFunctionId),
      );
    }
    if (parentId !== undefined && parentId !== '') {
      rows = rows.filter((p) => String(p.parentId) === String(parentId));
    }
    if (status !== undefined && status !== '') {
      rows = rows.filter((p) => String(p.status) === String(status));
    }

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/biz-function/:id/permissions — 列出业务功能下全部权限（不分页） */
  'GET /api/biz-function/:id/permissions': async (req: Request, res: Response) => {
    await waitTime(150);
    const id = Number(req.params.id);
    const rows = store.filter((p) => p.bizFunctionId === id);
    res.send({ success: true, data: rows });
  },

  /** GET /api/permission/:id */
  'GET /api/permission/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((p) => p.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'PERM-404',
        errorMessage: '权限不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/permission — 新建 */
  'POST /api/permission': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as Partial<PermissionRow>;
    if (
      !body.permissionCode ||
      !body.permissionName ||
      !body.resourceType ||
      body.clientId === undefined ||
      body.bizFunctionId === undefined
    ) {
      res.send({
        success: false,
        errorCode: 'PERM-400',
        errorMessage:
          '权限编码、名称、类型、所属客户端和所属业务功能不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((p) => p.permissionCode === body.permissionCode)) {
      res.send({
        success: false,
        errorCode: 'PERM-409',
        errorMessage: '权限编码已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: PermissionRow = {
      id: newId(),
      clientId: body.clientId,
      bizFunctionId: body.bizFunctionId,
      permissionCode: body.permissionCode,
      permissionName: body.permissionName,
      resourceType: body.resourceType,
      parentId: body.parentId ?? 0,
      path: body.path ?? '',
      sort: body.sort ?? 0,
      description: body.description ?? '',
      status: body.status ?? 1,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    store.unshift(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/permission/:id — 更新 */
  'PUT /api/permission/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((p) => p.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'PERM-404',
        errorMessage: '权限不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<PermissionRow>;
    store[idx] = {
      ...store[idx],
      ...body,
      id: store[idx].id,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: new Date().toISOString(),
    };
    res.send({ success: true, data: store[idx] });
  },

  /** DELETE /api/permission/:id */
  'DELETE /api/permission/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((p) => p.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'PERM-404',
        errorMessage: '权限不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /**
   * GET /api/permissions/import-template — 返回 xlsx 模板字节流。
   * 真后端接 `Content-Disposition: attachment; filename=...`，前端用
   * `importPermissionsTemplate` 的下载逻辑落地。
   */
  'GET /api/permissions/import-template': (_req: Request, res: Response) => {
    const filePath = resolve(__dirname, '../public/templates/permissions-import-template.xlsx');
    if (!existsSync(filePath)) {
      res.status(404).send({ success: false, errorMessage: '模板文件不存在' });
      return;
    }
    const buf = readFileSync(filePath);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="permissions-import-template.xlsx"',
    );
    res.send(buf);
  },

  /**
   * POST /api/permissions/import — 批量导入（mock）。
   * multipart `file` 字段接收 .xlsx 文件，`overwriteExisting` 是普通表单字段。
   * Umi Max mock 中间件已经挂了 multer，handler 里可以直接读 `req.files`。
   */
  'POST /api/permissions/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const files = (req as unknown as { files?: unknown }).files;
    const fileField = Array.isArray(files)
      ? (files as Array<{ fieldname: string; buffer: Buffer }>).find(
          (f) => f.fieldname === 'file',
        )
      : undefined;
    if (!fileField?.buffer) {
      res.send({
        success: false,
        errorCode: 'PERM-400',
        errorMessage: '请上传 xlsx 文件',
        showType: 2,
      });
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';
    const buffer = fileField.buffer;

    const { rows, failed } = parseImportPayload(buffer);
    if (rows.length === 0 && failed.length > 0) {
      res.send({
        success: false,
        errorCode: 'PERM-400',
        errorMessage: failed.map((f) => `第${f.row}行：${f.reason}`).join('\n'),
        showType: 2,
      });
      return;
    }

    // 第二次扫描：本批内重复的 permissionCode 也算失败
    const codeSeen = new Map<string, number>();
    const dedupedRows: ParsedRow[] = [];
    for (const r of rows) {
      const prev = codeSeen.get(r.permissionCode);
      if (prev !== undefined) {
        failed.push({
          row: r.row,
          permissionCode: r.permissionCode,
          reason: `与第 ${prev} 行重复`,
        });
        continue;
      }
      codeSeen.set(r.permissionCode, r.row);
      dedupedRows.push(r);
    }

    let imported = 0;
    let skipped = 0;
    let overwritten = 0;

    // 两遍：先建 parent 为 0 的，再处理带 parent 的；顺序无关，parentId 是按 code 查找
    const codeToId = new Map<string, number>();
    for (const p of store) codeToId.set(p.permissionCode, p.id);

    for (const item of dedupedRows) {
      const bizFunctionId = functionCodeToId[item.functionCode] ?? 1;
      const existing = store.find((p) => p.permissionCode === item.permissionCode);
      if (existing) {
        if (!overwrite) {
          skipped++;
          continue;
        }
        const now = new Date().toISOString();
        Object.assign(existing, {
          permissionName: item.permissionName,
          resourceType: item.resourceType,
          bizFunctionId,
          sort: item.sort,
          description: item.description,
          status: item.status,
          updateBy: 1,
          updateByName: 'admin',
          updateTime: now,
        });
        overwritten++;
        continue;
      }
      const parentId = item.parentCode
        ? codeToId.get(item.parentCode) ?? 0
        : 0;
      const now = new Date().toISOString();
      const row: PermissionRow = {
        id: newId(),
        clientId: 1,
        bizFunctionId,
        permissionCode: item.permissionCode,
        permissionName: item.permissionName,
        resourceType: item.resourceType,
        parentId,
        path: '',
        sort: item.sort,
        description: item.description,
        status: item.status,
        createBy: 1,
        createByName: 'admin',
        updateBy: 1,
        updateByName: 'admin',
        createTime: now,
        updateTime: now,
      };
      store.unshift(row);
      codeToId.set(row.permissionCode, row.id);
      imported++;
    }

    res.send({ success: true, data: { imported, skipped, overwritten, failed } });
  },

  /**
   * POST /api/sys-server/permissions/check — 批量校验当前登录用户的权限码。
   *
   * Mock 端的角色矩阵独立于 mock/role-permission-bind.ts（后者服务于角色绑定 UI）：
   * - admin: 给全部 menu + 全部 button
   * - user: 给全部 menu 可见，但只读（不能 create/update/delete 等）
   * - 未登录: 全部 false（401 由 requestErrorConfig 处理）
   *
   * 真实后端接 RBAC 表查询即可。
   */
  'POST /api/sys-server/permissions/check': async (req: Request, res: Response) => {
    await waitTime(80);
    const body = req.body as { codes?: string[] };
    const codes = Array.isArray(body?.codes) ? body.codes : [];

    const role = getAccess(); // 'admin' | 'user' | ''
    const allCodes = [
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
    ];
    const allButtonCodes = [
      'user:button:create',
      'user:button:update',
      'user:button:delete',
      'user:button:resetPwd',
      'role:button:create',
      'role:button:update',
      'role:button:delete',
      'role:button:bind',
      'authz:button:create',
      'authz:button:delete',
      'dept:button:create',
      'dept:button:update',
      'dept:button:delete',
      'bizGroup:button:create',
      'bizGroup:button:update',
      'bizGroup:button:delete',
      'bizFunction:button:create',
      'bizFunction:button:update',
      'bizFunction:button:delete',
      'permission:button:create',
      'permission:button:update',
      'permission:button:delete',
      'permission:button:import',
      'client:button:create',
      'client:button:update',
      'client:button:delete',
      'client:button:resetSecret',
      'client:button:toggleStatus',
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
      'bpm:btn:form:create',
      'bpm:btn:form:update',
      'bpm:btn:form:delete',
      'bpm:btn:form:design',
      'roleBind:button:save',
    ];
    // 新版「系统管理」(/system/*) 与「客户端管理」(/clients) 的按钮码 + 接口码
    const systemPermCodes = [
      // 用户管理
      'user:btn:create',
      'user:btn:update',
      'user:btn:bindPosition',
      'user:btn:bindExtraRole',
      'user:btn:resetPwd',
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
      'position:btn:bindRole',
      // 菜单管理
      'permission:btn:create',
      'permission:btn:update',
      'permission:btn:delete',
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
      // 接口码（后端鉴权用，前端只登记）
      'permission:api:list',
      'permission:api:create',
      'permission:api:update',
      'permission:api:delete',
    ];

    const allowed = new Set<string>();
    if (role === 'admin') {
      for (const c of allCodes) allowed.add(c);
      for (const c of allButtonCodes) allowed.add(c);
      for (const c of systemPermCodes) allowed.add(c);
    } else if (role === 'user') {
      // 只读：能看菜单，但除个别只读 button 外不能写
      for (const c of allCodes) allowed.add(c);
      allowed.add('user:button:resetPwd'); // 自己重置密码
    }

    const map: Record<string, boolean> = {};
    for (const c of codes) map[c] = allowed.has(c);
    res.send({ success: true, data: map });
  },
};