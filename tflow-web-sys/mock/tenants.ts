/**
 * 商户（租户）管理的 mock。
 *
 * 对应 sys_server.tenant 表（changelog-0.3.sql）：
 *   tenant_code 全局唯一，是业务标识；status 1 正常 / 0 禁用 / -1 注销。
 *
 * 导入 / 导出与部门、职务、用户、菜单几个模块共用同一套约定：
 *   - 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端；
 *   - 导出文件与导入模板共用同一套列，改一改就能再导回来。
 */
import type { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { waitTime } from './utils';

/** 随机的管理员初始密码（仅 mock 用，真实后端有自己的密码策略） */
const randomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let pwd = '';
  for (let i = 0; i < 10; i += 1) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
};

type SysTenant = {
  id: number;
  tenantName: string;
  tenantCode: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  logo?: string;
  address?: string;
  businessLicense?: string;
  /** 1 正常 0 禁用 -1 注销 */
  status: number;
  /** 到期时间，null 表示长期有效 */
  expireTime?: string | null;
  remark?: string;
  createTime: string;
  updateTime: string;
};

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

const now = () => new Date().toISOString();

/** 今天的日期串，用作导出文件名 */
const today = () => new Date().toISOString().slice(0, 10);

/** 分页切片 */
const paginate = <T>(rows: T[], page: number, size: number) => {
  const total = rows.length;
  const start = (page - 1) * size;
  return { list: rows.slice(start, start + size), page, size, total };
};

const tenantStore: SysTenant[] = [
  {
    id: 1,
    tenantName: '平台管理',
    tenantCode: 'admin',
    contactName: '管理员',
    contactPhone: '13800000000',
    email: 'admin@tjava.com',
    logo: '',
    address: '北京市海淀区',
    businessLicense: '91110000MA01PLATFORM',
    status: 1,
    expireTime: null,
    remark: '平台管理商户',
    createTime: '2026-01-01T09:00:00.000Z',
    updateTime: '2026-01-01T09:00:00.000Z',
  },
  {
    id: 2,
    tenantName: '示例商户',
    tenantCode: 'demo',
    contactName: '张三',
    contactPhone: '13900000001',
    email: 'demo@tjava.com',
    logo: '',
    address: '上海市浦东新区',
    businessLicense: '91310000MA01DEMO01',
    status: 1,
    expireTime: '2027-12-31',
    remark: '演示用商户',
    createTime: '2026-02-01T09:00:00.000Z',
    updateTime: '2026-02-01T09:00:00.000Z',
  },
];

const nextTenantId = (): number =>
  tenantStore.reduce((max, t) => Math.max(max, t.id), 0) + 1;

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

/** 导入模板的列：导出文件与导入模板共用 */
const TENANT_IMPORT_HEADERS = [
  '商户名称',
  '商户编码',
  '联系人',
  '联系电话',
  '商户邮箱',
  '商户Logo地址',
  '商户地址',
  '营业执照编号',
  '状态',
  '到期时间',
  '备注',
];

/** Excel 里填的状态文案 → 数据库里的状态值 */
const TENANT_STATUS_ALIASES: Record<string, number | undefined> = {
  正常: 1,
  启用: 1,
  禁用: 0,
  停用: 0,
  注销: -1,
};

/** 数据库里的状态值 → 导出时写进 Excel 的文案 */
const TENANT_STATUS_LABELS: Record<number, string> = {
  1: '正常',
  0: '禁用',
  '-1': '注销',
};

const TENANT_CODE_RE = /^[A-Za-z][A-Za-z0-9_]{0,49}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 商户新增/更新的请求体 */
type TenantBody = {
  tenantName?: string;
  tenantCode?: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  logo?: string;
  address?: string;
  businessLicense?: string;
  status?: number;
  expireTime?: string | null;
  remark?: string;
};

export default {
  // ─────────────────────────── 商户 tenant ───────────────────────────

  /** GET /api/sys-server/tenants — 商户列表（分页 + 过滤） */
  'GET /api/sys-server/tenants': async (req: Request, res: Response) => {
    await waitTime(250);
    const {
      page = '1',
      size = '10',
      tenantName,
      tenantCode,
      status,
    } = req.query as Record<string, string>;

    let rows = tenantStore;
    if (tenantName) {
      rows = rows.filter((t) => t.tenantName.includes(tenantName));
    }
    if (tenantCode) {
      rows = rows.filter((t) => t.tenantCode.includes(tenantCode));
    }
    if (status !== undefined && status !== '') {
      rows = rows.filter((t) => t.status === Number(status));
    }

    res.send({
      success: true,
      data: paginate(rows, Number(page), Number(size)),
    });
  },

  /** GET /api/sys-server/tenants/all — 全量商户（用于下拉选择，不分页） */
  'GET /api/sys-server/tenants/all': async (_req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: tenantStore });
  },

  /** POST /api/sys-server/tenant — 新建商户 */
  'POST /api/sys-server/tenant': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as TenantBody;
    if (!body.tenantName || !body.tenantCode) {
      error(res, 'TENANT-400', '商户名称和商户编码不能为空');
      return;
    }
    if (!TENANT_CODE_RE.test(body.tenantCode)) {
      error(res, 'TENANT-400', '商户编码格式不正确（字母开头，只能含字母、数字、下划线）');
      return;
    }
    if (
      tenantStore.some((t) => t.tenantCode === body.tenantCode)
    ) {
      error(res, 'TENANT-409', '商户编码已存在');
      return;
    }
    const row: SysTenant = {
      id: nextTenantId(),
      tenantName: body.tenantName,
      tenantCode: body.tenantCode,
      contactName: body.contactName,
      contactPhone: body.contactPhone,
      email: body.email,
      logo: body.logo,
      address: body.address,
      businessLicense: body.businessLicense,
      status: body.status ?? 1,
      expireTime: body.expireTime ?? null,
      remark: body.remark,
      createTime: now(),
      updateTime: now(),
    };
    tenantStore.push(row);
    // 管理员初始密码只随本次响应返回，不落库
    res.send({
      success: true,
      data: { ...row, adminUsername: 'admin', adminPassword: randomPassword() },
    });
  },

  /** PUT /api/sys-server/tenant/:id — 更新商户 */
  'PUT /api/sys-server/tenant/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = tenantStore.findIndex((t) => t.id === id);
    if (idx < 0) {
      error(res, 'TENANT-404', '商户不存在');
      return;
    }
    const body = req.body as TenantBody;
    if (body.tenantCode && !TENANT_CODE_RE.test(body.tenantCode)) {
      error(res, 'TENANT-400', '商户编码格式不正确（字母开头，只能含字母、数字、下划线）');
      return;
    }
    if (
      body.tenantCode &&
      tenantStore.some((t) => t.tenantCode === body.tenantCode && t.id !== id)
    ) {
      error(res, 'TENANT-409', '商户编码已存在');
      return;
    }
    tenantStore[idx] = {
      ...tenantStore[idx],
      ...body,
      id: tenantStore[idx].id,
      expireTime:
        body.expireTime === undefined
          ? tenantStore[idx].expireTime
          : body.expireTime,
      updateTime: now(),
    };
    res.send({ success: true, data: tenantStore[idx] });
  },

  /** DELETE /api/sys-server/tenant/:id — 删除商户 */
  'DELETE /api/sys-server/tenant/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = tenantStore.findIndex((t) => t.id === id);
    if (idx < 0) {
      error(res, 'TENANT-404', '商户不存在');
      return;
    }
    const [removed] = tenantStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /** GET /api/sys-server/tenant/export — 导出商户为 xlsx */
  'GET /api/sys-server/tenant/export': async (_req: Request, res: Response) => {
    await waitTime(200);
    const rows = tenantStore.map((t) => [
      t.tenantName,
      t.tenantCode,
      t.contactName ?? '',
      t.contactPhone ?? '',
      t.email ?? '',
      t.logo ?? '',
      t.address ?? '',
      t.businessLicense ?? '',
      TENANT_STATUS_LABELS[t.status] ?? '',
      t.expireTime ?? '',
      t.remark ?? '',
    ]);
    sendXlsx(
      res,
      [TENANT_IMPORT_HEADERS, ...rows],
      `tenants-${today()}.xlsx`,
      'Tenants',
    );
  },

  /** GET /api/sys-server/tenant/import-template — 返回 xlsx 模板字节流（只有表头） */
  'GET /api/sys-server/tenant/import-template': (
    _req: Request,
    res: Response,
  ) => {
    sendXlsx(res, [TENANT_IMPORT_HEADERS], 'tenants-import-template.xlsx', 'Tenants');
  },

  /**
   * POST /api/sys-server/tenant/import — 批量导入商户（mock）。
   * multipart `file` 字段接收 .xlsx 文件，`overwriteExisting` 是普通表单字段。
   */
  'POST /api/sys-server/tenant/import': async (req: Request, res: Response) => {
    await waitTime(300);
    const buffer = readUploadFile(req);
    if (!buffer) {
      error(res, 'TENANT-400', '请上传 xlsx 文件');
      return;
    }
    const overwrite = String(req.body?.overwriteExisting ?? '') === 'true';

    const { rows, error: readError } = readImportRows(
      buffer,
      TENANT_IMPORT_HEADERS,
    );
    if (readError) {
      error(res, 'TENANT-400', readError);
      return;
    }

    const counter = newCounter();
    const items: {
      row: number;
      key: string;
      tenantName: string;
      tenantCode: string;
      contactName: string;
      contactPhone: string;
      email: string;
      logo: string;
      address: string;
      businessLicense: string;
      status: number;
      expireTime: string | null;
      remark: string;
    }[] = [];

    for (const { row, cells } of rows) {
      const [
        tenantName,
        tenantCode,
        contactName,
        contactPhone,
        email,
        logo,
        address,
        businessLicense,
        statusRaw,
        expireTime,
        remark,
      ] = cells;

      const reasons: string[] = [];
      if (!tenantName) reasons.push('商户名称必填');
      if (!tenantCode) {
        reasons.push('商户编码必填');
      } else if (!TENANT_CODE_RE.test(tenantCode)) {
        reasons.push('商户编码格式不正确（字母开头，只能含字母、数字、下划线）');
      }
      if (email && !EMAIL_RE.test(email)) reasons.push('邮箱格式不正确');
      if (statusRaw && TENANT_STATUS_ALIASES[statusRaw] === undefined) {
        reasons.push('状态必须是 正常/禁用/注销');
      }
      if (expireTime && !DATE_RE.test(expireTime)) {
        reasons.push('到期时间格式必须是 yyyy-MM-dd');
      }

      if (reasons.length > 0) {
        counter.failed.push({
          row,
          code: tenantCode || '-',
          reason: reasons.join('；'),
        });
        continue;
      }
      items.push({
        row,
        key: tenantCode,
        tenantName,
        tenantCode,
        contactName,
        contactPhone,
        email,
        logo,
        address,
        businessLicense,
        status: TENANT_STATUS_ALIASES[statusRaw] ?? 1,
        expireTime: expireTime || null,
        remark,
      });
    }

    // 本批内商户编码重复 → 行级错误
    const dupes = findDuplicateRows(items);
    for (const item of items) {
      const dup = dupes.get(item.row);
      if (dup !== undefined) {
        counter.failed.push({
          row: item.row,
          code: item.tenantCode,
          reason: `与第 ${dup} 行重复`,
        });
      }
    }
    const valid = items.filter((i) => !dupes.has(i.row));

    for (const item of valid) {
      const existing = tenantStore.find((t) => t.tenantCode === item.tenantCode);
      if (existing) {
        if (!overwrite) {
          counter.skipped += 1;
          continue;
        }
        Object.assign(existing, {
          tenantName: item.tenantName,
          contactName: item.contactName || undefined,
          contactPhone: item.contactPhone || undefined,
          email: item.email || undefined,
          logo: item.logo || undefined,
          address: item.address || undefined,
          businessLicense: item.businessLicense || undefined,
          status: item.status,
          expireTime: item.expireTime,
          remark: item.remark || undefined,
          updateTime: now(),
        });
        counter.overwritten += 1;
        continue;
      }

      tenantStore.push({
        id: nextTenantId(),
        tenantName: item.tenantName,
        tenantCode: item.tenantCode,
        contactName: item.contactName || undefined,
        contactPhone: item.contactPhone || undefined,
        email: item.email || undefined,
        logo: item.logo || undefined,
        address: item.address || undefined,
        businessLicense: item.businessLicense || undefined,
        status: item.status,
        expireTime: item.expireTime,
        remark: item.remark || undefined,
        createTime: now(),
        updateTime: now(),
      });
      counter.imported += 1;
    }

    res.send({ success: true, data: counter });
  },
};
