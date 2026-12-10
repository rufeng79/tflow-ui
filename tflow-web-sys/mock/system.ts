import type { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { waitTime } from './utils';
import type { SysPermission } from './system-data';
import { clientStore } from './client-data';
import {
  buildDeptTree,
  buildPermissionTree,
  deptFullName,
  deptStore,
  findDept,
  findPermission,
  findPosition,
  findRole,
  findUser,
  isDeptDescendant,
  isPermissionDescendant,
  isPositionDescendant,
  nextDeptId,
  nextPermissionId,
  nextPositionId,
  nextRoleId,
  nextUserId,
  permissionStore,
  positionRoleStore,
  positionStore,
  rolePermStore,
  roleStore,
  SYSTEM_CLIENT_ID,
  userExtraRoleStore,
  userPositionStore,
  userStore,
} from './system-data';

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

const now = () => new Date().toISOString();

/** 随机密码（仅 mock 用，真实后端有自己的密码策略） */
const randomPassword = () => {
  const chars =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let pwd = '';
  for (let i = 0; i < 10; i += 1) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
};

/** 权限新增/更新的请求体 */
type PermBody = {
  /** 归属 client（sys_oauth_client.id）。新建必填；更新时传了才会迁移 client */
  clientId?: number;
  permCode?: string;
  permName?: string;
  permType?: 'menu' | 'api' | 'button';
  /** 父级权限 id，null/undefined 表示顶级 */
  parentId?: number | null;
  icon?: string;
  component?: string;
  path?: string;
  httpMethod?: string;
  /** 是否只能平台使用：1 是 0 否；缺省按表字段默认值 1 */
  isPlatformOnly?: number;
  sort?: number;
};

/** 部门新增/更新的请求体 */
type DeptBody = {
  parentId?: number;
  deptName?: string;
  deptCode?: string;
  shortName?: string;
  deptType?: 'company' | 'subsidiary' | 'dept';
  phone?: string;
  fax?: string;
  address?: string;
  remark?: string;
  sort?: number;
};

/** 分页切片 */
const paginate = <T>(rows: T[], page: number, size: number) => {
  const total = rows.length;
  const start = (page - 1) * size;
  return { list: rows.slice(start, start + size), page, size, total };
};

// ─────────────────────── 导入 / 导出公共工具 ───────────────────────

/** 生成 xlsx 字节流 */
const buildXlsx = (
  rows: Array<Array<string | number>>,
  sheetName = 'Sheet1',
): Buffer => {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
};

/** 把 xlsx 作为附件返回 */
const sendXlsx = (
  res: Response,
  rows: Array<Array<string | number>>,
  filename: string,
  sheetName?: string,
) => {
  const buf = buildXlsx(rows, sheetName);
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buf);
};

/** 取 multipart 上传的文件字节 */
const readUploadFile = (req: Request): Buffer | undefined => {
  const files = (req as unknown as { files?: unknown }).files;
  const field = Array.isArray(files)
    ? (files as Array<{ fieldname: string; buffer: Buffer }>).find(
        (f) => f.fieldname === 'file',
      )
    : undefined;
  return field?.buffer;
};

/** 一行导入数据：Excel 行号 + 各列的文本 */
type ImportRow = { row: number; cells: string[] };

/**
 * 读上传的 xlsx：表头必须与 headers 完全一致，否则整份文件判为失败。
 * 整行空白直接跳过（不算错误）。
 */
const readImportRows = (
  buffer: Buffer,
  headers: string[],
): { rows: ImportRow[]; error?: string } => {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const wsName = wb.SheetNames[0];
  if (!wsName) return { rows: [], error: 'xlsx 没有 sheet' };
  // blankrows: true 保留空行，这样下标 + 1 就是 Excel 里的真实行号
  const aoa = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wsName], {
    header: 1,
    blankrows: true,
    defval: '',
  });
  if (!aoa.length) return { rows: [], error: 'xlsx 为空' };
  const header = (aoa[0] ?? []).map((h) => String(h).trim());
  const head = header.slice(0, headers.length);
  const extra = header.slice(headers.length);
  const headerOk =
    head.length === headers.length &&
    head.every((h, i) => h === headers[i]) &&
    extra.every((h) => h === '');
  if (!headerOk) {
    return { rows: [], error: `表头不正确，应为：${headers.join(' | ')}` };
  }

  const rows: ImportRow[] = [];
  for (let i = 1; i < aoa.length; i += 1) {
    const r = (aoa[i] ?? []) as Array<string | number | undefined>;
    const cells = headers.map((_, idx) => String(r[idx] ?? '').trim());
    // 整行空白 → 跳过，不算错误
    if (cells.every((c) => c === '')) continue;
    rows.push({ row: i + 1, cells });
  }
  return { rows };
};

/** 行级失败明细 */
type ImportFailure = { row: number; code: string; reason: string };

/** 导入统计 */
type ImportCounter = {
  imported: number;
  skipped: number;
  overwritten: number;
  failed: ImportFailure[];
};

const newCounter = (): ImportCounter => ({
  imported: 0,
  skipped: 0,
  overwritten: 0,
  failed: [],
});

/**
 * 找出批次内重复的编码：返回「行号 → 首次出现的行号」，
 * 只包含第二次及以后出现的行。
 */
const findDuplicateRows = (items: { row: number; key: string }[]) => {
  const firstSeen = new Map<string, number>();
  const dupes = new Map<number, number>();
  for (const item of items) {
    const prev = firstSeen.get(item.key);
    if (prev !== undefined) dupes.set(item.row, prev);
    else firstSeen.set(item.key, item.row);
  }
  return dupes;
};

/** 今天的日期串，用作导出文件名 */
const today = () => new Date().toISOString().slice(0, 10);

/** 把树拍平成「父在前、子在后」的有序数组 */
const flattenTree = <T extends { children?: T[] }>(nodes: T[]): T[] => {
  const out: T[] = [];
  const walk = (list: T[]) => {
    for (const node of list) {
      out.push(node);
      walk(node.children ?? []);
    }
  };
  walk(nodes);
  return out;
};

/** 部门导入/导出共用的表头（导出文件与导入模板同一套列） */
const DEPT_IMPORT_HEADERS = [
  '上级部门编码',
  '部门名称',
  '部门编码',
  '机构简称',
  '机构类型',
  '电话',
  '传真',
  '地址',
  '备注',
  '排序',
];

/** 职务导入/导出共用的表头 */
const POSITION_IMPORT_HEADERS = [
  '职务名称',
  '职务编码',
  '上级职务编码',
  '描述',
];

/** 用户导入/导出共用的表头 */
const USER_IMPORT_HEADERS = [
  '用户名',
  '姓名',
  '邮箱',
  '所属部门编码',
  '直属上级用户名',
  '状态',
];

/** 菜单（权限）导入/导出共用的表头 */
const PERMISSION_IMPORT_HEADERS = [
  '上级权限标识',
  '权限名称',
  '权限标识',
  '权限类型',
  '所属客户端',
  '图标',
  '组件',
  '路径',
  '请求方法',
  '排序',
];

/** 机构类型：Excel 里写中文或英文都认，空值按「部门」处理 */
const DEPT_TYPE_ALIASES: Record<string, 'company' | 'subsidiary' | 'dept'> = {
  '': 'dept',
  公司: 'company',
  company: 'company',
  子公司: 'subsidiary',
  subsidiary: 'subsidiary',
  部门: 'dept',
  dept: 'dept',
};

/** 机构类型 → 导出时写的中文名 */
const DEPT_TYPE_LABELS: Record<string, string> = {
  company: '公司',
  subsidiary: '子公司',
  dept: '部门',
};

/** 用户状态：中文 / 英文 / 0-1 都认，空值按「启用」处理 */
const USER_STATUS_ALIASES: Record<string, number | undefined> = {
  '': 1,
  启用: 1,
  enabled: 1,
  '1': 1,
  禁用: 0,
  disabled: 0,
  '0': 0,
};

/** 用户状态 → 导出时写的中文名 */
const USER_STATUS_LABELS: Record<number, string> = { 1: '启用', 0: '禁用' };

/** 权限类型：中文 / 英文都认 */
const PERM_TYPE_ALIASES: Record<string, 'menu' | 'button' | 'api'> = {
  菜单: 'menu',
  menu: 'menu',
  按钮: 'button',
  button: 'button',
  接口: 'api',
  api: 'api',
};

/** 权限类型 → 导出时写的中文名 */
const PERM_TYPE_LABELS: Record<string, string> = {
  menu: '菜单',
  button: '按钮',
  api: '接口',
};

/** 部门编码：字母开头，只能含字母、数字、下划线，最长 50 位 */
const DEPT_CODE_RE = /^[A-Za-z][A-Za-z0-9_]{0,49}$/;

/** 邮箱格式校验 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  // ─────────────────────────── 部门 dept ───────────────────────────

  /** GET /api/sys-server/depts — 部门树（不分页） */
  'GET /api/sys-server/depts': async (_req: Request, res: Response) => {
    await waitTime(200);
    res.send({ success: true, data: buildDeptTree(deptStore) });
  },

  /** POST /api/sys-server/dept — 新建部门 */
  'POST /api/sys-server/dept': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as DeptBody;
    if (!body.deptName || !body.deptCode) {
      error(res, 'DEPT-400', '部门名称和部门编码不能为空');
      return;
    }
    if (deptStore.some((d) => d.deptCode === body.deptCode)) {
      error(res, 'DEPT-409', '部门编码已存在');
      return;
    }
    const parentId = body.parentId ?? 0;
    if (parentId !== 0 && !findDept(parentId)) {
      error(res, 'DEPT-400', '上级部门不存在');
      return;
    }
    const row = {
      id: nextDeptId(),
      parentId,
      deptName: body.deptName,
      deptCode: body.deptCode,
      shortName: body.shortName,
      deptType: body.deptType,
      phone: body.phone,
      fax: body.fax,
      address: body.address,
      remark: body.remark,
      sort: body.sort ?? 0,
      createTime: now(),
    };
    deptStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/dept/:id — 更新部门 */
  'PUT /api/sys-server/dept/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = deptStore.findIndex((d) => d.id === id);
    if (idx < 0) {
      error(res, 'DEPT-404', '部门不存在');
      return;
    }
    const body = req.body as DeptBody;
    if (
      body.deptCode &&
      deptStore.some((d) => d.deptCode === body.deptCode && d.id !== id)
    ) {
      error(res, 'DEPT-409', '部门编码已存在');
      return;
    }
    const parentId = body.parentId ?? deptStore[idx].parentId;
    if (parentId !== 0 && !findDept(parentId)) {
      error(res, 'DEPT-400', '上级部门不存在');
      return;
    }
    // 不能挂到自己的子孙节点下，否则会形成环
    if (parentId === id || isDeptDescendant(parentId, id)) {
      error(res, 'DEPT-400', '上级部门不能是自己或自己的下级');
      return;
    }
    deptStore[idx] = { ...deptStore[idx], ...body, parentId, id };
    res.send({ success: true, data: deptStore[idx] });
  },

  /** DELETE /api/sys-server/dept/:id — 删除部门 */
  'DELETE /api/sys-server/dept/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = deptStore.findIndex((d) => d.id === id);
    if (idx < 0) {
      error(res, 'DEPT-404', '部门不存在');
      return;
    }
    if (deptStore.some((d) => d.parentId === id)) {
      error(res, 'DEPT-409', '部门存在下级，无法删除');
      return;
    }
    const [removed] = deptStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /** GET /api/sys-server/dept/export — 导出部门树为 xlsx */
  'GET /api/sys-server/dept/export': async (_req: Request, res: Response) => {
    await waitTime(200);
    const rows = flattenTree(buildDeptTree(deptStore)).map((d) => {
      const parent = deptStore.find((p) => p.id === d.parentId);
      return [
        parent?.deptCode ?? '',
        d.deptName,
        d.deptCode,
        d.shortName ?? '',
        DEPT_TYPE_LABELS[d.deptType ?? 'dept'] ?? '',
        d.phone ?? '',
        d.fax ?? '',
        d.address ?? '',
        d.remark ?? '',
        d.sort ?? 0,
      ];
    });
    sendXlsx(
      res,
      [DEPT_IMPORT_HEADERS, ...rows],
      `depts-${today()}.xlsx`,
      'Depts',
    );
  },

  /** GET /api/sys-server/dept/import-template — 返回 xlsx 模板字节流（只有表头） */
  'GET /api/sys-server/dept/import-template': (_req: Request, res: Response) => {
    sendXlsx(
      res,
      [DEPT_IMPORT_HEADERS],
      'depts-import-template.xlsx',
      'Depts',
    );
  },

  /**
   * POST /api/sys-server/dept/import — 批量导入部门（mock）。
   * multipart `file` 字段接收 .xlsx 文件，`overwriteExisting` 是普通表单字段。
   */
  'POST /api/sys-server/dept/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const buffer = readUploadFile(req);
    if (!buffer) {
      error(res, 'DEPT-400', '请上传 xlsx 文件');
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';

    const { rows, error: readError } = readImportRows(
      buffer,
      DEPT_IMPORT_HEADERS,
    );
    if (readError) {
      error(res, 'DEPT-400', readError);
      return;
    }

    const counter = newCounter();
    // 逐行校验
    const items: {
      row: number;
      key: string;
      parentCode: string;
      deptName: string;
      deptCode: string;
      shortName: string;
      deptType: 'company' | 'subsidiary' | 'dept';
      phone: string;
      fax: string;
      address: string;
      remark: string;
      sort: number;
    }[] = [];
    for (const { row, cells } of rows) {
      const [
        parentCode,
        deptName,
        deptCode,
        shortName,
        deptTypeRaw,
        phone,
        fax,
        address,
        remark,
      ] = cells;
      const sortNum = Number(cells[9] ?? 0);
      const deptType = DEPT_TYPE_ALIASES[deptTypeRaw];

      const reasons: string[] = [];
      if (!deptName) reasons.push('部门名称必填');
      if (!deptCode) {
        reasons.push('部门编码必填');
      } else if (!DEPT_CODE_RE.test(deptCode)) {
        reasons.push('部门编码格式不正确（字母开头，只能含字母、数字、下划线）');
      }
      if (!deptType) reasons.push('机构类型必须是 公司/子公司/部门');
      if (!Number.isFinite(sortNum)) reasons.push('排序必须是数字');

      if (reasons.length > 0) {
        counter.failed.push({
          row,
          code: deptCode || '-',
          reason: reasons.join('；'),
        });
        continue;
      }
      items.push({
        row,
        key: deptCode,
        parentCode,
        deptName,
        deptCode,
        shortName,
        deptType: deptType!,
        phone,
        fax,
        address,
        remark,
        sort: sortNum,
      });
    }

    // 本批内部门编码重复 → 行级错误
    const dupes = findDuplicateRows(items);
    for (const item of items) {
      const dup = dupes.get(item.row);
      if (dup !== undefined) {
        counter.failed.push({
          row: item.row,
          code: item.deptCode,
          reason: `与第 ${dup} 行重复`,
        });
      }
    }
    const valid = items.filter((i) => !dupes.has(i.row));

    // 部门编码 → id：先收库里的，再给本批新建的行预留 id，
    // 这样即使父部门写在子部门后面也能解析出上级
    const codeToId = new Map<string, number>();
    deptStore.forEach((d) => codeToId.set(d.deptCode, d.id));
    let nextId = deptStore.reduce((max, d) => Math.max(max, d.id), 0) + 1;
    for (const item of valid) {
      if (!codeToId.has(item.deptCode)) {
        codeToId.set(item.deptCode, nextId);
        nextId += 1;
      }
    }

    for (const item of valid) {
      // 上级部门：留空为顶级；否则必须在库里或本批里存在
      let parentId = 0;
      if (item.parentCode) {
        if (item.parentCode === item.deptCode) {
          counter.failed.push({
            row: item.row,
            code: item.deptCode,
            reason: '上级部门不能是自己',
          });
          continue;
        }
        const parent = codeToId.get(item.parentCode);
        if (parent === undefined) {
          counter.failed.push({
            row: item.row,
            code: item.deptCode,
            reason: `上级部门编码不存在：${item.parentCode}`,
          });
          continue;
        }
        parentId = parent;
      }

      const existing = deptStore.find((d) => d.deptCode === item.deptCode);
      if (existing) {
        if (!overwrite) {
          counter.skipped += 1;
          continue;
        }
        // 不能挂到自己或自己的下级下，否则会形成环
        if (
          parentId === existing.id ||
          (parentId !== 0 && isDeptDescendant(parentId, existing.id))
        ) {
          counter.failed.push({
            row: item.row,
            code: item.deptCode,
            reason: '上级部门不能是自己或自己的下级',
          });
          continue;
        }
        Object.assign(existing, {
          parentId,
          deptName: item.deptName,
          shortName: item.shortName || undefined,
          deptType: item.deptType,
          phone: item.phone || undefined,
          fax: item.fax || undefined,
          address: item.address || undefined,
          remark: item.remark || undefined,
          sort: item.sort,
        });
        counter.overwritten += 1;
        continue;
      }

      deptStore.push({
        id: codeToId.get(item.deptCode)!,
        parentId,
        deptName: item.deptName,
        deptCode: item.deptCode,
        shortName: item.shortName || undefined,
        deptType: item.deptType,
        phone: item.phone || undefined,
        fax: item.fax || undefined,
        address: item.address || undefined,
        remark: item.remark || undefined,
        sort: item.sort,
        createTime: now(),
      });
      counter.imported += 1;
    }

    res.send({ success: true, data: counter });
  },

  // ─────────────────────────── 职务 position ───────────────────────────

  /** GET /api/sys-server/positions — 分页 + 过滤 */
  'GET /api/sys-server/positions': async (req: Request, res: Response) => {
    await waitTime(250);
    const {
      page = '1',
      size = '10',
      posName,
      posCode,
      parentPositionId,
    } = req.query as Record<string, string>;

    let rows = positionStore;
    if (posName) rows = rows.filter((p) => p.posName.includes(posName));
    if (posCode) rows = rows.filter((p) => p.posCode.includes(posCode));
    if (parentPositionId !== undefined && parentPositionId !== '') {
      rows = rows.filter(
        (p) => String(p.parentPositionId) === String(parentPositionId),
      );
    }

    const list = rows.map((p) => ({
      ...p,
      parentPositionName: p.parentPositionId
        ? (findPosition(p.parentPositionId)?.posName ?? '-')
        : '-',
    }));
    res.send({
      success: true,
      data: paginate(list, Number(page), Number(size)),
    });
  },

  /** GET /api/sys-server/positions/all — 全量职务（用于下拉选择） */
  'GET /api/sys-server/positions/all': async (_req: Request, res: Response) => {
    await waitTime(150);
    const list = positionStore.map((p) => ({
      ...p,
      parentPositionName: p.parentPositionId
        ? (findPosition(p.parentPositionId)?.posName ?? '-')
        : '-',
    }));
    res.send({ success: true, data: list });
  },

  /** POST /api/sys-server/position — 新建职务 */
  'POST /api/sys-server/position': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as {
      parentPositionId?: number | null;
      posName?: string;
      posCode?: string;
      description?: string;
    };
    if (!body.posName || !body.posCode) {
      error(res, 'POSITION-400', '职务名称和职务编码不能为空');
      return;
    }
    if (body.parentPositionId && !findPosition(body.parentPositionId)) {
      error(res, 'POSITION-400', '上级职务不存在');
      return;
    }
    if (positionStore.some((p) => p.posCode === body.posCode)) {
      error(res, 'POSITION-409', '职务编码已存在');
      return;
    }
    const row = {
      id: nextPositionId(),
      parentPositionId: body.parentPositionId ?? null,
      posName: body.posName,
      posCode: body.posCode,
      description: body.description,
      createTime: now(),
    };
    positionStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/position/:id — 更新职务 */
  'PUT /api/sys-server/position/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = positionStore.findIndex((p) => p.id === id);
    if (idx < 0) {
      error(res, 'POSITION-404', '职务不存在');
      return;
    }
    const body = req.body as {
      parentPositionId?: number | null;
      posName?: string;
      posCode?: string;
      description?: string;
    };
    const parentId =
      body.parentPositionId === undefined
        ? positionStore[idx].parentPositionId
        : body.parentPositionId;
    if (parentId) {
      if (!findPosition(parentId)) {
        error(res, 'POSITION-400', '上级职务不存在');
        return;
      }
      // 上级职务不能是自己或自己的下级，否则会形成环
      if (parentId === id || isPositionDescendant(parentId, id)) {
        error(res, 'POSITION-400', '上级职务不能是自己或自己的下级');
        return;
      }
    }
    if (
      body.posCode &&
      positionStore.some((p) => p.posCode === body.posCode && p.id !== id)
    ) {
      error(res, 'POSITION-409', '职务编码已存在');
      return;
    }
    positionStore[idx] = { ...positionStore[idx], ...body, parentPositionId: parentId, id };
    res.send({ success: true, data: positionStore[idx] });
  },

  /** DELETE /api/sys-server/position/:id — 删除职务 */
  'DELETE /api/sys-server/position/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = positionStore.findIndex((p) => p.id === id);
    if (idx < 0) {
      error(res, 'POSITION-404', '职务不存在');
      return;
    }
    if (userPositionStore.some((up) => up.positionId === id)) {
      error(res, 'POSITION-409', '职务已分配给用户，无法删除');
      return;
    }
    if (positionRoleStore.some((pr) => pr.positionId === id)) {
      error(res, 'POSITION-409', '职务已绑定角色，无法删除');
      return;
    }
    if (positionStore.some((p) => p.parentPositionId === id)) {
      error(res, 'POSITION-409', '职务存在下级职务，无法删除');
      return;
    }
    const [removed] = positionStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /** GET /api/sys-server/position/export — 导出职务为 xlsx */
  'GET /api/sys-server/position/export': async (_req: Request, res: Response) => {
    await waitTime(200);
    const rows = positionStore.map((p) => [
      p.posName,
      p.posCode,
      p.parentPositionId
        ? (findPosition(p.parentPositionId)?.posCode ?? '')
        : '',
      p.description ?? '',
    ]);
    sendXlsx(
      res,
      [POSITION_IMPORT_HEADERS, ...rows],
      `positions-${today()}.xlsx`,
      'Positions',
    );
  },

  /** GET /api/sys-server/position/import-template — 导入模板（只有表头） */
  'GET /api/sys-server/position/import-template': (
    _req: Request,
    res: Response,
  ) => {
    sendXlsx(
      res,
      [POSITION_IMPORT_HEADERS],
      'positions-import-template.xlsx',
      'Positions',
    );
  },

  /** POST /api/sys-server/position/import — 批量导入职务 */
  'POST /api/sys-server/position/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const buffer = readUploadFile(req);
    if (!buffer) {
      error(res, 'POSITION-400', '请上传 xlsx 文件');
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';

    const { rows, error: readError } = readImportRows(
      buffer,
      POSITION_IMPORT_HEADERS,
    );
    if (readError) {
      error(res, 'POSITION-400', readError);
      return;
    }

    const counter = newCounter();
    const items: {
      row: number;
      key: string;
      posName: string;
      posCode: string;
      parentPosCode: string;
      description: string;
    }[] = [];
    for (const { row, cells } of rows) {
      const [posName, posCode, parentPosCode, description] = cells;

      const reasons: string[] = [];
      if (!posName) reasons.push('职务名称必填');
      if (!posCode) reasons.push('职务编码必填');
      if (reasons.length > 0) {
        counter.failed.push({
          row,
          code: posCode || '-',
          reason: reasons.join('；'),
        });
        continue;
      }
      items.push({
        row,
        key: posCode,
        posName,
        posCode,
        parentPosCode,
        description,
      });
    }

    // 本批内职务编码重复 → 行级错误
    const dupes = findDuplicateRows(items);
    for (const item of items) {
      const dup = dupes.get(item.row);
      if (dup !== undefined) {
        counter.failed.push({
          row: item.row,
          code: item.posCode,
          reason: `与第 ${dup} 行重复`,
        });
      }
    }
    const valid = items.filter((i) => !dupes.has(i.row));

    // 职务编码 → id：先收库里的，再给本批新建的行预留 id，
    // 这样即使上级职务写在后面也能解析出来
    const codeToId = new Map<string, number>();
    positionStore.forEach((p) => codeToId.set(p.posCode, p.id));
    let nextId = positionStore.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    for (const item of valid) {
      if (!codeToId.has(item.posCode)) {
        codeToId.set(item.posCode, nextId);
        nextId += 1;
      }
    }

    for (const item of valid) {
      let parentPositionId: number | null = null;
      if (item.parentPosCode) {
        if (item.parentPosCode === item.posCode) {
          counter.failed.push({
            row: item.row,
            code: item.posCode,
            reason: '上级职务不能是自己',
          });
          continue;
        }
        const parentId = codeToId.get(item.parentPosCode);
        if (parentId === undefined) {
          counter.failed.push({
            row: item.row,
            code: item.posCode,
            reason: `上级职务编码不存在：${item.parentPosCode}`,
          });
          continue;
        }
        parentPositionId = parentId;
      }

      const existing = positionStore.find((p) => p.posCode === item.posCode);
      if (existing) {
        if (!overwrite) {
          counter.skipped += 1;
          continue;
        }
        // 不能挂到自己或自己的下级下，否则会形成环
        if (
          parentPositionId !== null &&
          (parentPositionId === existing.id ||
            isPositionDescendant(parentPositionId, existing.id))
        ) {
          counter.failed.push({
            row: item.row,
            code: item.posCode,
            reason: '上级职务不能是自己或自己的下级',
          });
          continue;
        }
        Object.assign(existing, {
          parentPositionId,
          posName: item.posName,
          description: item.description || undefined,
        });
        counter.overwritten += 1;
        continue;
      }

      positionStore.push({
        id: codeToId.get(item.posCode)!,
        parentPositionId,
        posName: item.posName,
        posCode: item.posCode,
        description: item.description || undefined,
        createTime: now(),
      });
      counter.imported += 1;
    }

    res.send({ success: true, data: counter });
  },

  // ─────────────────────────── 用户 user ───────────────────────────

  /** GET /api/sys-server/users — 分页 + 过滤 */
  'GET /api/sys-server/users': async (req: Request, res: Response) => {
    await waitTime(250);
    const {
      page = '1',
      size = '10',
      username,
      displayName,
      email,
      status,
      deptId,
      leaderId,
      positionId,
    } = req.query as Record<string, string>;

    let rows = userStore;
    if (username) rows = rows.filter((u) => u.username.includes(username));
    if (displayName) {
      rows = rows.filter((u) => u.displayName.includes(displayName));
    }
    if (email) rows = rows.filter((u) => u.email?.includes(email));
    if (status !== undefined && status !== '') {
      rows = rows.filter((u) => String(u.status) === String(status));
    }
    if (leaderId !== undefined && leaderId !== '') {
      rows = rows.filter((u) => String(u.leaderId) === String(leaderId));
    }
    if (deptId !== undefined && deptId !== '') {
      // 部门子树里的用户也算命中
      const dept = findDept(Number(deptId));
      const deptName = dept ? deptFullName(dept.id) : '';
      rows = rows.filter(
        (u) =>
          u.deptId !== undefined &&
          u.deptId !== null &&
          (String(u.deptId) === String(deptId) ||
            deptFullName(u.deptId).startsWith(deptName)),
      );
    }
    if (positionId !== undefined && positionId !== '') {
      // 该职务（含下级职务）上的在职用户
      const pid = Number(positionId);
      rows = rows.filter((u) =>
        userPositionStore.some(
          (up) =>
            up.userId === u.id &&
            up.status === 1 &&
            (up.positionId === pid || isPositionDescendant(up.positionId, pid)),
        ),
      );
    }

    const list = rows.map((u) => {
      const positionIds = userPositionStore
        .filter((up) => up.userId === u.id && up.status === 1)
        .map((up) => up.positionId);
      const extraRoleIds = userExtraRoleStore
        .filter((ur) => ur.userId === u.id)
        .map((ur) => ur.roleId);
      return {
        ...u,
        deptName: u.deptId ? (findDept(u.deptId)?.deptName ?? '-') : '-',
        leaderName: u.leaderId
          ? (findUser(u.leaderId)?.displayName ?? '-')
          : '-',
        positionIds,
        positionNames: positionIds
          .map((pid) => findPosition(pid)?.posName)
          .filter(Boolean)
          .join('、'),
        extraRoleNames: extraRoleIds
          .map((rid) => findRole(rid)?.roleName)
          .filter(Boolean)
          .join('、'),
      };
    });
    res.send({
      success: true,
      data: paginate(list, Number(page), Number(size)),
    });
  },

  /** GET /api/sys-server/users/all — 全量用户（用于下拉选择） */
  'GET /api/sys-server/users/all': async (_req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: userStore });
  },

  /** GET /api/sys-server/user/:id — 用户详情 */
  'GET /api/sys-server/user/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = findUser(id);
    if (!row) {
      error(res, 'USER-404', '用户不存在');
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/sys-server/user — 新建用户 */
  'POST /api/sys-server/user': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as {
      username?: string;
      displayName?: string;
      email?: string;
      deptId?: number | null;
      leaderId?: number | null;
      status?: number;
    };
    if (!body.username || !body.displayName) {
      error(res, 'USER-400', '用户名和姓名不能为空');
      return;
    }
    if (!body.email) {
      error(res, 'USER-400', '邮箱不能为空');
      return;
    }
    if (userStore.some((u) => u.username === body.username)) {
      error(res, 'USER-409', '用户名已存在');
      return;
    }
    if (body.deptId && !findDept(body.deptId)) {
      error(res, 'USER-400', '所属部门不存在');
      return;
    }
    if (body.leaderId && !findUser(body.leaderId)) {
      error(res, 'USER-400', '直属上级不存在');
      return;
    }
    const row = {
      id: nextUserId(),
      username: body.username,
      displayName: body.displayName,
      email: body.email,
      deptId: body.deptId ?? null,
      leaderId: body.leaderId ?? null,
      status: body.status ?? 1,
      createTime: now(),
    };
    userStore.push(row);
    // 初始密码只随本次响应返回，不落库
    res.send({ success: true, data: { ...row, password: randomPassword() } });
  },

  /** PUT /api/sys-server/user/:id — 更新用户 */
  'PUT /api/sys-server/user/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userStore.findIndex((u) => u.id === id);
    if (idx < 0) {
      error(res, 'USER-404', '用户不存在');
      return;
    }
    const body = req.body as {
      username?: string;
      displayName?: string;
      email?: string;
      deptId?: number | null;
      leaderId?: number | null;
      status?: number;
    };
    if (
      body.username &&
      userStore.some((u) => u.username === body.username && u.id !== id)
    ) {
      error(res, 'USER-409', '用户名已存在');
      return;
    }
    const deptId =
      body.deptId === undefined ? userStore[idx].deptId : body.deptId;
    const leaderId =
      body.leaderId === undefined ? userStore[idx].leaderId : body.leaderId;
    if (deptId && !findDept(deptId)) {
      error(res, 'USER-400', '所属部门不存在');
      return;
    }
    if (leaderId) {
      if (!findUser(leaderId)) {
        error(res, 'USER-400', '直属上级不存在');
        return;
      }
      if (leaderId === id) {
        error(res, 'USER-400', '直属上级不能是自己');
        return;
      }
    }
    userStore[idx] = {
      ...userStore[idx],
      ...body,
      deptId: deptId ?? null,
      leaderId: leaderId ?? null,
      id,
    };
    res.send({ success: true, data: userStore[idx] });
  },

  /** DELETE /api/sys-server/user/:id — 删除用户 */
  'DELETE /api/sys-server/user/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userStore.findIndex((u) => u.id === id);
    if (idx < 0) {
      error(res, 'USER-404', '用户不存在');
      return;
    }
    if (userStore.some((u) => u.leaderId === id)) {
      error(res, 'USER-409', '该用户是其他用户的直属上级，无法删除');
      return;
    }
    const [removed] = userStore.splice(idx, 1);
    // 级联清理该用户的授权关系
    for (let i = userPositionStore.length - 1; i >= 0; i -= 1) {
      if (userPositionStore[i].userId === id) userPositionStore.splice(i, 1);
    }
    for (let i = userExtraRoleStore.length - 1; i >= 0; i -= 1) {
      if (userExtraRoleStore[i].userId === id) userExtraRoleStore.splice(i, 1);
    }
    res.send({ success: true, data: removed });
  },

  /** PUT /api/sys-server/user/:id/password — 重置密码 */
  'PUT /api/sys-server/user/:id/password': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const row = findUser(id);
    if (!row) {
      error(res, 'USER-404', '用户不存在');
      return;
    }
    // 新版用户表没有密码列，mock 不落库，只回传一个随机密码
    res.send({
      success: true,
      data: {
        id: row.id,
        username: row.username,
        password: randomPassword(),
      },
    });
  },

  /** GET /api/sys-server/user/export — 导出用户为 xlsx */
  'GET /api/sys-server/user/export': async (_req: Request, res: Response) => {
    await waitTime(200);
    const rows = userStore.map((u) => [
      u.username,
      u.displayName,
      u.email ?? '',
      u.deptId ? (findDept(u.deptId)?.deptCode ?? '') : '',
      u.leaderId ? (findUser(u.leaderId)?.username ?? '') : '',
      USER_STATUS_LABELS[u.status] ?? '启用',
    ]);
    sendXlsx(res, [USER_IMPORT_HEADERS, ...rows], `users-${today()}.xlsx`, 'Users');
  },

  /** GET /api/sys-server/user/import-template — 导入模板（只有表头） */
  'GET /api/sys-server/user/import-template': (_req: Request, res: Response) => {
    sendXlsx(res, [USER_IMPORT_HEADERS], 'users-import-template.xlsx', 'Users');
  },

  /** POST /api/sys-server/user/import — 批量导入用户 */
  'POST /api/sys-server/user/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const buffer = readUploadFile(req);
    if (!buffer) {
      error(res, 'USER-400', '请上传 xlsx 文件');
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';

    const { rows, error: readError } = readImportRows(buffer, USER_IMPORT_HEADERS);
    if (readError) {
      error(res, 'USER-400', readError);
      return;
    }

    const counter = newCounter();
    const items: {
      row: number;
      key: string;
      username: string;
      displayName: string;
      email: string;
      deptCode: string;
      leaderUsername: string;
      status: number;
    }[] = [];
    for (const { row, cells } of rows) {
      const [username, displayName, email, deptCode, leaderUsername, statusRaw] =
        cells;

      const reasons: string[] = [];
      if (!username) reasons.push('用户名必填');
      if (!displayName) reasons.push('姓名必填');
      if (!email) reasons.push('邮箱必填');
      else if (!EMAIL_RE.test(email)) reasons.push('邮箱格式不正确');
      const status = USER_STATUS_ALIASES[statusRaw];
      if (status === undefined) reasons.push('状态只能是 启用 / 禁用');
      if (reasons.length > 0) {
        counter.failed.push({
          row,
          code: username || '-',
          reason: reasons.join('；'),
        });
        continue;
      }
      items.push({
        row,
        key: username,
        username,
        displayName,
        email,
        deptCode,
        leaderUsername,
        status: status!,
      });
    }

    // 本批内用户名重复 → 行级错误
    const dupes = findDuplicateRows(items);
    for (const item of items) {
      const dup = dupes.get(item.row);
      if (dup !== undefined) {
        counter.failed.push({
          row: item.row,
          code: item.username,
          reason: `与第 ${dup} 行重复`,
        });
      }
    }
    const valid = items.filter((i) => !dupes.has(i.row));

    const deptByCode = new Map(deptStore.map((d) => [d.deptCode, d]));
    // 用户名 → id：先收库里的，再给本批新建的行预留 id，
    // 这样直属上级写在后面也能解析出来
    const codeToId = new Map<string, number>();
    userStore.forEach((u) => codeToId.set(u.username, u.id));
    let nextId = userStore.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    for (const item of valid) {
      if (!codeToId.has(item.username)) {
        codeToId.set(item.username, nextId);
        nextId += 1;
      }
    }

    for (const item of valid) {
      let deptId: number | null = null;
      if (item.deptCode) {
        const dept = deptByCode.get(item.deptCode);
        if (!dept) {
          counter.failed.push({
            row: item.row,
            code: item.username,
            reason: `所属部门编码不存在：${item.deptCode}`,
          });
          continue;
        }
        deptId = dept.id;
      }

      let leaderId: number | null = null;
      if (item.leaderUsername) {
        if (item.leaderUsername === item.username) {
          counter.failed.push({
            row: item.row,
            code: item.username,
            reason: '直属上级不能是自己',
          });
          continue;
        }
        const leaderIdOf = codeToId.get(item.leaderUsername);
        if (leaderIdOf === undefined) {
          counter.failed.push({
            row: item.row,
            code: item.username,
            reason: `直属上级用户名不存在：${item.leaderUsername}`,
          });
          continue;
        }
        leaderId = leaderIdOf;
      }

      const existing = userStore.find((u) => u.username === item.username);
      if (existing) {
        if (!overwrite) {
          counter.skipped += 1;
          continue;
        }
        Object.assign(existing, {
          displayName: item.displayName,
          email: item.email,
          deptId,
          leaderId,
          status: item.status,
        });
        counter.overwritten += 1;
        continue;
      }

      userStore.push({
        id: codeToId.get(item.username)!,
        username: item.username,
        displayName: item.displayName,
        email: item.email,
        deptId,
        leaderId,
        status: item.status,
        createTime: now(),
      });
      counter.imported += 1;
    }

    res.send({ success: true, data: counter });
  },

  // ─────────────────────────── 角色 role ───────────────────────────

  /** GET /api/sys-server/roles — 分页 + 过滤 */
  'GET /api/sys-server/roles': async (req: Request, res: Response) => {
    await waitTime(250);
    const { page = '1', size = '10', roleName, roleCode } = req.query as Record<
      string,
      string
    >;

    let rows = roleStore;
    if (roleName) rows = rows.filter((r) => r.roleName.includes(roleName));
    if (roleCode) rows = rows.filter((r) => r.roleCode.includes(roleCode));

    const list = rows.map((r) => ({
      ...r,
      permCount: rolePermStore.filter((rp) => rp.roleId === r.id).length,
    }));
    res.send({
      success: true,
      data: paginate(list, Number(page), Number(size)),
    });
  },

  /** GET /api/sys-server/roles/all — 全量角色（用于下拉选择） */
  'GET /api/sys-server/roles/all': async (_req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: roleStore });
  },

  /** POST /api/sys-server/role — 新建角色 */
  'POST /api/sys-server/role': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as {
      roleName?: string;
      roleCode?: string;
      remark?: string;
    };
    if (!body.roleName || !body.roleCode) {
      error(res, 'ROLE-400', '角色名称和角色编码不能为空');
      return;
    }
    if (roleStore.some((r) => r.roleCode === body.roleCode)) {
      error(res, 'ROLE-409', '角色编码已存在');
      return;
    }
    const row = {
      id: nextRoleId(),
      roleName: body.roleName,
      roleCode: body.roleCode,
      remark: body.remark,
    };
    roleStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/role/:id — 更新角色 */
  'PUT /api/sys-server/role/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = roleStore.findIndex((r) => r.id === id);
    if (idx < 0) {
      error(res, 'ROLE-404', '角色不存在');
      return;
    }
    const body = req.body as {
      roleName?: string;
      roleCode?: string;
      remark?: string;
    };
    if (
      body.roleCode &&
      roleStore.some((r) => r.roleCode === body.roleCode && r.id !== id)
    ) {
      error(res, 'ROLE-409', '角色编码已存在');
      return;
    }
    roleStore[idx] = { ...roleStore[idx], ...body, id };
    res.send({ success: true, data: roleStore[idx] });
  },

  /** DELETE /api/sys-server/role/:id — 删除角色 */
  'DELETE /api/sys-server/role/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = roleStore.findIndex((r) => r.id === id);
    if (idx < 0) {
      error(res, 'ROLE-404', '角色不存在');
      return;
    }
    if (positionRoleStore.some((pr) => pr.roleId === id)) {
      error(res, 'ROLE-409', '角色已绑定职务，无法删除');
      return;
    }
    if (rolePermStore.some((rp) => rp.roleId === id)) {
      error(res, 'ROLE-409', '角色已分配权限，无法删除');
      return;
    }
    const [removed] = roleStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  // ─────────────────────────── 权限 permission ───────────────────────────

  /** GET /api/sys-server/permissions — 分页 + 过滤 */
  'GET /api/sys-server/permissions': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(250);
    const {
      page = '1',
      size = '10',
      permName,
      permCode,
      permType,
      clientId,
    } = req.query as Record<string, string>;

    let rows = permissionStore;
    if (clientId !== undefined && clientId !== '') {
      rows = rows.filter((p) => p.clientId === Number(clientId));
    }
    if (permName) rows = rows.filter((p) => p.permName.includes(permName));
    if (permCode) rows = rows.filter((p) => p.permCode.includes(permCode));
    if (permType !== undefined && permType !== '') {
      rows = rows.filter((p) => p.permType === permType);
    }
    // 注意 rows 可能仍是 permissionStore 的别名，排序要复制一份再排
    const sorted = [...rows].sort((a, b) => a.sort - b.sort || a.id - b.id);

    res.send({
      success: true,
      data: paginate(sorted, Number(page), Number(size)),
    });
  },

  /** GET /api/sys-server/permissions/all — 全量权限（用于下拉选择，可按 client 过滤） */
  'GET /api/sys-server/permissions/all': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(150);
    const { clientId } = req.query as Record<string, string>;
    let rows = permissionStore;
    if (clientId !== undefined && clientId !== '') {
      rows = rows.filter((p) => p.clientId === Number(clientId));
    }
    const sorted = [...rows].sort(
      (a, b) => a.sort - b.sort || a.id - b.id,
    );
    res.send({ success: true, data: sorted });
  },

  /**
   * GET /api/sys-server/menus — 当前用户的菜单树（侧边栏数据源）
   *
   * 只返回菜单类型，按 parentId 组装成树，sort 越小越靠前。
   * 真实后端固定用 sys-server 自己的 client 作用域，并按登录用户的权限过滤。
   */
  'GET /api/sys-server/menus': async (_req: Request, res: Response) => {
    await waitTime(150);
    const menus = permissionStore.filter(
      (p) => p.permType === 'menu' && p.clientId === SYSTEM_CLIENT_ID,
    );
    res.send({ success: true, data: buildPermissionTree(menus) });
  },

  /** GET /api/sys-server/permission/:id — 权限详情 */
  'GET /api/sys-server/permission/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = findPermission(id);
    if (!row) {
      error(res, 'PERM-404', '权限不存在');
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/sys-server/permission — 新建权限 */
  'POST /api/sys-server/permission': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as PermBody;
    if (body.clientId === undefined || body.clientId === null) {
      error(res, 'PERM-400', '必须指定归属客户端');
      return;
    }
    if (!body.permCode || !body.permName || !body.permType) {
      error(res, 'PERM-400', '权限标识、权限名称和权限类型不能为空');
      return;
    }
    // 唯一性按 client 作用域判断：(clientId, permCode) 唯一
    if (
      permissionStore.some(
        (p) => p.clientId === body.clientId && p.permCode === body.permCode,
      )
    ) {
      error(res, 'PERM-409', '权限标识已存在');
      return;
    }
    const parentId = body.parentId ?? null;
    if (parentId !== null) {
      const parent = findPermission(parentId);
      if (!parent) {
        error(res, 'PERM-400', '上级权限不存在');
        return;
      }
      if (parent.clientId !== body.clientId) {
        error(res, 'PERM-400', '上级权限必须属于同一个客户端');
        return;
      }
    }
    const row: SysPermission = {
      id: nextPermissionId(),
      clientId: body.clientId,
      parentId,
      permCode: body.permCode,
      permName: body.permName,
      permType: body.permType,
      icon: body.icon,
      component: body.component,
      path: body.path,
      httpMethod: body.httpMethod,
      // 缺省跟表字段默认值一致：平台专属
      isPlatformOnly: body.isPlatformOnly ?? 1,
      sort: body.sort ?? 0,
    };
    permissionStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/permission/:id — 更新权限 */
  'PUT /api/sys-server/permission/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = permissionStore.findIndex((p) => p.id === id);
    if (idx < 0) {
      error(res, 'PERM-404', '权限不存在');
      return;
    }
    const body = req.body as PermBody;
    const current = permissionStore[idx];
    // 传了 clientId 等于把这条权限搬到另一个 client 作用域
    const targetClientId = body.clientId ?? current.clientId;
    const targetCode = body.permCode ?? current.permCode;
    if (
      permissionStore.some(
        (p) =>
          p.id !== id &&
          p.clientId === targetClientId &&
          p.permCode === targetCode,
      )
    ) {
      error(res, 'PERM-409', '权限标识已存在');
      return;
    }
    if (body.parentId !== undefined && body.parentId !== null) {
      if (body.parentId === id) {
        error(res, 'PERM-400', '上级权限不能是自己或自己的下级');
        return;
      }
      const parent = findPermission(body.parentId);
      if (!parent) {
        error(res, 'PERM-400', '上级权限不存在');
        return;
      }
      if (isPermissionDescendant(body.parentId, id)) {
        error(res, 'PERM-400', '上级权限不能是自己或自己的下级');
        return;
      }
      if (parent.clientId !== targetClientId) {
        error(res, 'PERM-400', '上级权限必须属于同一个客户端');
        return;
      }
    }
    // 只覆盖 body 里真正带上的字段，避免 undefined 把原值抹掉
    const patch: Record<string, unknown> = {};
    (Object.keys(body) as (keyof PermBody)[]).forEach((key) => {
      if (body[key] !== undefined) patch[key] = body[key];
    });
    permissionStore[idx] = {
      ...permissionStore[idx],
      ...patch,
      id,
    } as SysPermission;
    res.send({ success: true, data: permissionStore[idx] });
  },

  /** DELETE /api/sys-server/permission — 删除权限（支持批量 / 级联 / 解绑角色） */
  'DELETE /api/sys-server/permission': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = (req.body ?? {}) as {
      ids?: number[];
      cascade?: boolean;
      unbindRoles?: boolean;
    };
    const ids = (Array.isArray(body.ids) ? body.ids : [])
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) {
      error(res, 'PERM-400', '请至少选择一个权限');
      return;
    }
    const cascade = body.cascade === true;
    const unbindRoles = body.unbindRoles === true;

    // 全有或全无：有一个 id 不存在就整批不删
    if (ids.some((id) => !findPermission(id))) {
      error(res, 'PERM-404', '权限不存在');
      return;
    }

    // 待删集合：ids 本身，加上（开了级联时）它们的所有后代
    const toDelete = new Set<number>(ids);
    if (cascade) {
      for (const p of permissionStore) {
        if (toDelete.has(p.id)) continue;
        let cur: SysPermission | undefined = p;
        let guard = 0;
        while (cur && guard < 20) {
          if (cur.parentId && toDelete.has(cur.parentId)) {
            toDelete.add(p.id);
            break;
          }
          cur = cur.parentId ? findPermission(cur.parentId) : undefined;
          guard += 1;
        }
      }
    }

    // 还有下级留在外面 → 拒绝
    if (
      permissionStore.some(
        (p) => p.parentId && toDelete.has(p.parentId) && !toDelete.has(p.id),
      )
    ) {
      error(res, 'PERM-409', '存在下级权限，无法删除');
      return;
    }
    if (!unbindRoles && rolePermStore.some((rp) => toDelete.has(rp.permId))) {
      error(res, 'PERM-409', '权限已分配给角色，无法删除');
      return;
    }

    const removedIds: number[] = [];
    for (let i = permissionStore.length - 1; i >= 0; i -= 1) {
      if (toDelete.has(permissionStore[i].id)) {
        removedIds.push(permissionStore[i].id);
        permissionStore.splice(i, 1);
      }
    }
    if (unbindRoles) {
      for (let i = rolePermStore.length - 1; i >= 0; i -= 1) {
        if (toDelete.has(rolePermStore[i].permId)) rolePermStore.splice(i, 1);
      }
    }
    res.send({
      success: true,
      data: {
        requested: ids.length,
        deleted: removedIds.length,
        ids: removedIds,
      },
    });
  },

  /** GET /api/sys-server/permission/export — 导出菜单（权限）为 xlsx */
  'GET /api/sys-server/permission/export': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(200);
    const { clientId } = req.query as Record<string, string>;
    let rows = permissionStore;
    if (clientId !== undefined && clientId !== '') {
      rows = rows.filter((p) => p.clientId === Number(clientId));
    }
    // 按树序（父在前）导出，人看起来更顺
    const rows2 = flattenTree(buildPermissionTree(rows)).map((p) => [
      p.parentId ? (findPermission(p.parentId)?.permCode ?? '') : '',
      p.permName,
      p.permCode,
      PERM_TYPE_LABELS[p.permType] ?? p.permType,
      clientStore.find((c) => c.id === p.clientId)?.clientId ?? '',
      p.icon ?? '',
      p.component ?? '',
      p.path ?? '',
      p.httpMethod ?? '',
      p.sort ?? 0,
    ]);
    sendXlsx(
      res,
      [PERMISSION_IMPORT_HEADERS, ...rows2],
      `permissions-${today()}.xlsx`,
      'Permissions',
    );
  },

  /** GET /api/sys-server/permission/import-template — 导入模板（只有表头） */
  'GET /api/sys-server/permission/import-template': (
    _req: Request,
    res: Response,
  ) => {
    sendXlsx(
      res,
      [PERMISSION_IMPORT_HEADERS],
      'permissions-import-template.xlsx',
      'Permissions',
    );
  },

  /** POST /api/sys-server/permission/import — 批量导入菜单（权限） */
  'POST /api/sys-server/permission/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const buffer = readUploadFile(req);
    if (!buffer) {
      error(res, 'PERM-400', '请上传 xlsx 文件');
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';

    const { rows, error: readError } = readImportRows(
      buffer,
      PERMISSION_IMPORT_HEADERS,
    );
    if (readError) {
      error(res, 'PERM-400', readError);
      return;
    }

    const counter = newCounter();
    const items: {
      row: number;
      key: string;
      parentPermCode: string;
      permName: string;
      permCode: string;
      permType: 'menu' | 'button' | 'api';
      clientId: number;
      icon: string;
      component: string;
      path: string;
      httpMethod: string;
      sort: number;
    }[] = [];
    for (const { row, cells } of rows) {
      const [
        parentPermCode,
        permName,
        permCode,
        permTypeRaw,
        clientKey,
        icon,
        component,
        path,
        httpMethod,
        sortRaw,
      ] = cells;

      const reasons: string[] = [];
      if (!permName) reasons.push('权限名称必填');
      if (!permCode) reasons.push('权限标识必填');
      const permType = PERM_TYPE_ALIASES[permTypeRaw];
      if (!permType) reasons.push('权限类型只能是 菜单 / 按钮 / 接口');
      const client = clientStore.find((c) => c.clientId === clientKey);
      if (!clientKey) reasons.push('所属客户端必填');
      else if (!client) reasons.push(`所属客户端不存在：${clientKey}`);
      const sort = sortRaw === '' ? 0 : Number(sortRaw);
      if (Number.isNaN(sort)) reasons.push('排序必须是数字');
      if (reasons.length > 0) {
        counter.failed.push({
          row,
          code: permCode || '-',
          reason: reasons.join('；'),
        });
        continue;
      }
      items.push({
        row,
        // 权限标识在同一 client 下唯一
        key: `${client!.id}:${permCode}`,
        parentPermCode,
        permName,
        permCode,
        permType,
        clientId: client!.id,
        icon,
        component,
        path,
        httpMethod,
        sort,
      });
    }

    // 本批内 (client, permCode) 重复 → 行级错误
    const dupes = findDuplicateRows(items);
    for (const item of items) {
      const dup = dupes.get(item.row);
      if (dup !== undefined) {
        counter.failed.push({
          row: item.row,
          code: item.permCode,
          reason: `与第 ${dup} 行重复`,
        });
      }
    }
    const valid = items.filter((i) => !dupes.has(i.row));

    // (clientId, permCode) → id：先收库里的，再给本批新建的行预留 id，
    // 这样上级权限写在后面也能解析出来
    const codeToId = new Map<string, number>();
    permissionStore.forEach((p) =>
      codeToId.set(`${p.clientId}:${p.permCode}`, p.id),
    );
    let nextId = permissionStore.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    for (const item of valid) {
      const key = `${item.clientId}:${item.permCode}`;
      if (!codeToId.has(key)) {
        codeToId.set(key, nextId);
        nextId += 1;
      }
    }
    // 上级权限必须是菜单
    const typeByKey = new Map<string, string>();
    permissionStore.forEach((p) =>
      typeByKey.set(`${p.clientId}:${p.permCode}`, p.permType),
    );
    valid.forEach((i) =>
      typeByKey.set(`${i.clientId}:${i.permCode}`, i.permType),
    );

    for (const item of valid) {
      let parentId: number | null = null;
      if (item.parentPermCode) {
        if (item.parentPermCode === item.permCode) {
          counter.failed.push({
            row: item.row,
            code: item.permCode,
            reason: '上级权限不能是自己',
          });
          continue;
        }
        const parentKey = `${item.clientId}:${item.parentPermCode}`;
        const parentIdOf = codeToId.get(parentKey);
        if (parentIdOf === undefined) {
          counter.failed.push({
            row: item.row,
            code: item.permCode,
            reason: `上级权限不存在或不属于同一客户端：${item.parentPermCode}`,
          });
          continue;
        }
        if (typeByKey.get(parentKey) !== 'menu') {
          counter.failed.push({
            row: item.row,
            code: item.permCode,
            reason: `上级权限必须是菜单：${item.parentPermCode}`,
          });
          continue;
        }
        parentId = parentIdOf;
      }

      const existing = permissionStore.find(
        (p) => p.clientId === item.clientId && p.permCode === item.permCode,
      );
      if (existing) {
        if (!overwrite) {
          counter.skipped += 1;
          continue;
        }
        // 不能挂到自己或自己的下级下，否则会形成环
        if (
          parentId !== null &&
          (parentId === existing.id ||
            isPermissionDescendant(parentId, existing.id))
        ) {
          counter.failed.push({
            row: item.row,
            code: item.permCode,
            reason: '上级权限不能是自己或自己的下级',
          });
          continue;
        }
        Object.assign(existing, {
          parentId,
          permName: item.permName,
          permType: item.permType,
          icon: item.icon || undefined,
          component: item.component || undefined,
          path: item.path || undefined,
          httpMethod: item.httpMethod || undefined,
          sort: item.sort,
        });
        counter.overwritten += 1;
        continue;
      }

      permissionStore.push({
        id: codeToId.get(`${item.clientId}:${item.permCode}`)!,
        clientId: item.clientId,
        parentId,
        permCode: item.permCode,
        permName: item.permName,
        permType: item.permType,
        icon: item.icon || undefined,
        component: item.component || undefined,
        path: item.path || undefined,
        httpMethod: item.httpMethod || undefined,
        sort: item.sort,
      });
      counter.imported += 1;
    }

    res.send({ success: true, data: counter });
  },
};
