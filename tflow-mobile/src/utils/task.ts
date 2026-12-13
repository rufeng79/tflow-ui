/**
 * 任务展示用的格式化工具
 *
 * 后端表单字段名由流程设计器决定，并不固定（「采购金额」/「报销金额」/「amount」…），
 * 所以这里统一用「关键字命中第一个字段」的宽松策略取数；取不到就不渲染，
 * 交给后端补字段，而不是在前端硬编某个流程的字段名。
 *
 * 工作台和待办页共用，避免两份规则跑偏。
 */

import dayjs from 'dayjs';
import type { TaskItem } from '@/services/types';

export const EMPTY_VALUE = '—';

/** 业务标题关键字：标题/事由/名称… 优先级按数组顺序 */
const TITLE_KEYWORDS = [
  '标题',
  '事由',
  '名称',
  '题目',
  'title',
  'subject',
  'reason',
];
const AMOUNT_KEYWORDS = ['金额', 'amount'];
const ATTACHMENT_KEYWORDS = ['附件'];
const URGENT_KEYWORDS = ['紧急', 'urgency', 'priority'];
const DEADLINE_KEYWORDS = ['截止', '期限', 'due'];

/** 标题里的业务名截断长度，超过就省略，避免长事由把整行撑爆 */
const TITLE_SNIPPET = 18;

export function pickVariable(
  variables: Record<string, unknown> | undefined,
  keywords: string[],
): unknown {
  if (!variables) return undefined;
  const hit = Object.entries(variables).find(([key]) =>
    keywords.some((keyword) =>
      key.toLowerCase().includes(keyword.toLowerCase()),
    ),
  );
  return hit?.[1];
}

/** 业务标题，如「服务器扩容」 */
export function businessTitle(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, TITLE_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const text = String(raw).trim();
  if (text.length <= TITLE_SNIPPET) return text;
  return `${text.slice(0, TITLE_SNIPPET)}…`;
}

/** 不截断的业务标题，详情页标题用（列表才需要为了不撑爆一行而截断） */
export function fullBusinessTitle(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, TITLE_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  return String(raw).trim();
}

/** 详情页标题：流程名 · 完整业务标题 */
export function detailTitle(task: TaskItem): string {
  const name = flowNameOf(task);
  const suffix = fullBusinessTitle(task.variables);
  return suffix ? `${name} · ${suffix}` : name;
}

/** 流程名称（后端字段 flow_name；旧字段兜底，字段切换期不会出现空标题） */
export function flowNameOf(task: TaskItem): string {
  return task.flow_name || task.flowDefinitionName || '';
}

/** 发起人姓名（后端字段 start_by_name，同上） */
export function starterOf(task: TaskItem): string {
  return task.start_by_name || task.startByName || '';
}

/** 列表标题：流程名称 · 业务标题；没有业务标题时只显示流程名 */
export function taskTitle(task: TaskItem): string {
  const suffix = businessTitle(task.variables);
  const name = flowNameOf(task);
  return suffix ? `${name} · ${suffix}` : name;
}

export function formatAmount(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, AMOUNT_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const text = String(raw).replace(/,/g, '').trim();
  const num = Number(text);
  if (!Number.isFinite(num)) return String(raw);
  return `¥ ${num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
}

export function formatAttachments(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, ATTACHMENT_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  if (Array.isArray(raw)) {
    return raw.length > 0 ? `${raw.length} 个附件` : '';
  }
  const text = String(raw);
  return /个$/.test(text) ? text : `${text} 个附件`;
}

export function isUrgent(variables?: Record<string, unknown>): boolean {
  const raw = pickVariable(variables, URGENT_KEYWORDS);
  if (raw === undefined || raw === null) return false;
  const text = String(raw);
  return ['紧急', '加急', '高', 'urgent', 'high'].some((key) =>
    text.includes(key),
  );
}

/** 截止时间倒计时；没有截止字段就不展示，等后端补 SLA 信息 */
export function formatRemaining(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, DEADLINE_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const due = dayjs(String(raw));
  if (!due.isValid()) return '';
  const minutes = due.diff(dayjs(), 'minute');
  if (minutes < 0) return '已超时';
  if (minutes < 60) return `剩余 ${Math.max(1, minutes)} 分钟`;
  const hours = Math.ceil(minutes / 60);
  if (hours < 48) return `剩余 ${hours} 小时`;
  return `剩余 ${Math.floor(hours / 24)} 天`;
}

/**
 * 详情页的倒计时：比列表更细，小时后面带分钟
 * （「剩余 22 小时 18 分」，列表位置太窄只显示到小时）
 */
export function formatRemainingDetailed(
  variables?: Record<string, unknown>,
): string {
  const raw = pickVariable(variables, DEADLINE_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const due = dayjs(String(raw));
  if (!due.isValid()) return '';
  const minutes = due.diff(dayjs(), 'minute');
  if (minutes < 0) return '已超时';
  if (minutes < 60) return `剩余 ${Math.max(1, minutes)} 分钟`;
  if (minutes < 60 * 48) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `剩余 ${hours} 小时 ${rest} 分` : `剩余 ${hours} 小时`;
  }
  const days = Math.floor(minutes / 60 / 24);
  const hours = Math.floor((minutes - days * 24 * 60) / 60);
  return hours ? `剩余 ${days} 天 ${hours} 小时` : `剩余 ${days} 天`;
}

/** 「10 分钟前」这类相对时间，工作台最近待办用 */
export function relativeTime(value: string): string {
  if (!value) return '';
  const time = dayjs(value);
  if (!time.isValid()) return '';
  const minutes = dayjs().diff(time, 'minute');
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = dayjs().diff(time, 'hour');
  if (hours < 24) return `${hours} 小时前`;
  const days = dayjs().diff(time, 'day');
  if (days < 7) return `${days} 天前`;
  return time.format('MM-DD');
}

/** 列表里的时间戳：今天只给时分，昨天带「昨天」，更早给月日 */
export function clockTime(value: string): string {
  if (!value) return '';
  const time = dayjs(value);
  if (!time.isValid()) return '';
  const today = dayjs();
  if (time.isSame(today, 'day')) return time.format('HH:mm');
  if (time.isSame(today.subtract(1, 'day'), 'day')) {
    return `昨天 ${time.format('HH:mm')}`;
  }
  return time.format('MM-DD HH:mm');
}

/** 按天分组的 key，用于待办列表「今天 / 昨天 / 12-11」分组 */
export function dayKey(value: string): string {
  const time = dayjs(value);
  return time.isValid() ? time.format('YYYY-MM-DD') : '';
}

export function dayLabel(key: string): string {
  const today = dayjs();
  if (key === today.format('YYYY-MM-DD')) return '今天';
  if (key === today.subtract(1, 'day').format('YYYY-MM-DD')) return '昨天';
  const time = dayjs(key);
  if (!time.isValid()) return '更早';
  return time.isSame(today, 'year')
    ? time.format('MM-DD')
    : time.format('YYYY-MM-DD');
}

export interface TaskGroup {
  key: string;
  label: string;
  tasks: TaskItem[];
}

/** 按创建时间把任务分组，保持后端返回的顺序（新的在前） */
export function groupByDay(tasks: TaskItem[]): TaskGroup[] {
  const groups: TaskGroup[] = [];
  const index = new Map<string, TaskGroup>();

  tasks.forEach((task) => {
    const key = dayKey(task.createTime);
    let group = index.get(key);
    if (!group) {
      group = { key, label: dayLabel(key), tasks: [] };
      index.set(key, group);
      groups.push(group);
    }
    group.tasks.push(task);
  });

  return groups;
}

/* ==========================================================================
   详情页：流程变量拆解
   ==========================================================================
   同一个 variables 里可能混着三类值：
     1. 普通标量      → 只读行「字段名 / 值」
     2. 对象数组      → 明细表（采购明细这类，设计稿是一张带合计的小表格）
     3. 附件数组      → 文件列表（Upload 字段写回的是 { uid, name, id, ... }）
   拆一次给页面用，避免三个地方各写一套判断。
   ========================================================================== */

/** Upload 字段值（与 web-sys FormilySchema/uploadValue 同口径） */
interface UploadValue {
  uid?: string | number;
  name?: string;
  size?: number | string | null;
  ext?: string;
  contentType?: string;
  id?: string | number | null;
  url?: string;
  response?: { id?: string | number; data?: { id?: string | number } };
}

export interface TableColumn {
  key: string;
  label: string;
  align: 'left' | 'right';
  /** 金额列：单元格走 ¥ 格式，并参与合计 */
  amount: boolean;
}

export interface ArrayTable {
  columns: TableColumn[];
  /** 与 columns 对齐的单元格文本 */
  rows: string[][];
  /** 金额列合计；没有金额列就没有 */
  total?: string;
}

/** 明细表最多展示的列数，手机上再多就挤了 */
const MAX_TABLE_COLUMNS = 4;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** 附件 id：上传完成在 response.data.id，回填后直接挂 id */
function fileIdOf(value: UploadValue): string | undefined {
  const raw = value.id ?? value.response?.data?.id ?? value.response?.id;
  if (raw === undefined || raw === null || raw === '') return undefined;
  return String(raw);
}

/**
 * 是否是附件值。
 *
 * 只有 id + name 还不够（业务明细里也可能有这两个字段），
 * 再要求带 Upload 独有特征：uid / contentType / files 下载地址。
 */
function isUploadValue(value: unknown): value is UploadValue {
  if (!isPlainObject(value)) return false;
  if (typeof value.name !== 'string') return false;
  if (fileIdOf(value) === undefined) return false;
  const hasUid = typeof value.uid === 'string' || typeof value.uid === 'number';
  const hasContentType = typeof value.contentType === 'string';
  const hasFileUrl =
    typeof value.url === 'string' && value.url.includes('/files/');
  return hasUid || hasContentType || hasFileUrl;
}

/** 附件 id 形如 ATT-12；文件接口要的是后面的 sys_file.id */
export function attachmentFileId(id: string): string {
  return id.includes('-') ? (id.split('-').pop() ?? id) : id;
}

/** 文件内容地址：inline=true 让浏览器直接在标签页里预览 */
export function fileContentUrl(fileId: string, inline = false): string {
  return `/api/bpm-server/files/${encodeURIComponent(
    attachmentFileId(fileId),
  )}/content${inline ? '?inline=true' : ''}`;
}

/** 下载地址：不带 inline，后端默认 `Content-Disposition: attachment` */
export function fileDownloadUrl(fileId: string): string {
  return fileContentUrl(fileId, false);
}

/**
 * 附件能不能在浏览器里直接打开，用什么方式打开。
 *
 * 和 Web 端 `components/FilePreview/previewKind.ts` 同一套判断：扩展名优先
 * （列表接口不一定带 MIME），MIME 兜底。Office / 压缩包这类浏览器渲染不了的
 * 返回 `none`，调用方改为下载 —— 交给系统用本地应用打开，而不是弹一个空白页。
 */
export type FilePreviewKind =
  | 'image'
  | 'pdf'
  | 'text'
  | 'video'
  | 'audio'
  | 'none';

const PREVIEW_IMAGE_EXT = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'bmp',
  'webp',
  'svg',
  'ico',
  'avif',
]);
const PREVIEW_TEXT_EXT = new Set([
  'txt',
  'log',
  'md',
  'markdown',
  'json',
  'csv',
  'tsv',
  'xml',
  'yml',
  'yaml',
  'ini',
  'conf',
  'properties',
  'sql',
]);
const PREVIEW_VIDEO_EXT = new Set(['mp4', 'webm', 'ogv', 'ogg', 'm4v']);
const PREVIEW_AUDIO_EXT = new Set(['mp3', 'wav', 'oga', 'm4a', 'aac', 'flac']);

/** 扩展名：后端给了 ext 就用，没给从文件名兜 */
export function fileExtOf(file: {
  name?: string | null;
  ext?: string | null;
}): string {
  if (file.ext) return file.ext.replace(/^\./, '').toLowerCase();
  const name = file.name ?? '';
  const dot = name.lastIndexOf('.');
  return dot > -1 ? name.slice(dot + 1).toLowerCase() : '';
}

export function filePreviewKind(file: {
  name?: string | null;
  ext?: string | null;
  contentType?: string | null;
}): FilePreviewKind {
  const ext = fileExtOf(file);
  const mime = (file.contentType ?? '').toLowerCase();

  if (ext === 'pdf' || mime.includes('pdf')) return 'pdf';
  if (PREVIEW_IMAGE_EXT.has(ext) || mime.startsWith('image/')) return 'image';
  if (PREVIEW_VIDEO_EXT.has(ext) || mime.startsWith('video/')) return 'video';
  if (PREVIEW_AUDIO_EXT.has(ext) || mime.startsWith('audio/')) return 'audio';
  if (
    PREVIEW_TEXT_EXT.has(ext) ||
    mime.startsWith('text/') ||
    mime.includes('json') ||
    mime.includes('xml')
  ) {
    return 'text';
  }
  return 'none';
}

/**
 * 是否从「添加到主屏幕」的独立窗口打开（iOS web clip / PWA）。
 *
 * 这种模式下没有浏览器的下载管理，iOS 的 `<a download>` 是彻底失效的：
 * 点了毫无反应，也没有任何报错。必须换一条路（系统分享面板）才能落盘。
 */
export function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches
  );
}

/** iOS / iPadOS（iPad 的 Safari 会伪装成 Mac，用触摸点区分，Mac 的 maxTouchPoints 是 0） */
export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return true;
  return /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}

/** 移动端（含鸿蒙 / 微信内置浏览器） */
export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent);
}

/**
 * 交给浏览器自己打开地址，不经过任何 JS 下载能力。
 *
 * 这是 `<a download>` 完全失效时的最后一条路：独立窗口 / 各家 WebView 里
 * `window.open` 会走「应用内浏览器」，那里有完整的下载和分享能力；被拦截时
 * 退成直接导航（后端回 `Content-Disposition: attachment`，浏览器下载而不跳页）。
 */
export function openExternal(url: string): boolean {
  if (typeof window === 'undefined' || !url) return false;
  // 不能用 window.open(url, '_blank', 'noopener')：带 noopener 时返回 null，
  // 就没法判断有没有被拦截了
  const win = window.open(url, '_blank');
  if (win) {
    try {
      win.opener = null;
    } catch {
      // 跨域窗口改不了 opener，忽略
    }
    return true;
  }
  window.location.href = url;
  return true;
}

/**
 * 存盘：Blob → objectURL → 临时 `<a download>`。
 *
 * 比直接给附件地址可靠：不依赖后端有没有设 `Content-Disposition`，
 * 也不受「链接打开附件」在各家 WebView 里的差异影响。
 */
export function saveBlob(blob: Blob, name: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name || '附件';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 立刻 revoke 会让部分浏览器拿不到内容，留出下载启动的时间
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * 扩展名 → MIME。
 *
 * 分享面板靠 MIME 决定给不给「存储到文件 / 用其他应用打开」：
 * 后端常统一回 `application/octet-stream`，iOS 拿到这个会当成未知文件，
 * 选项少一半。所以按扩展名纠正一遍，和预览判断同一套「扩展名优先」。
 */
const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
  heic: 'image/heic',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  log: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  xml: 'application/xml',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
};

/** 按文件名推断 MIME，推断不出来才用兜底值 */
export function mimeOfFile(name: string, fallback?: string): string {
  const byExt = MIME_BY_EXT[fileExtOf({ name })];
  if (byExt) return byExt;
  return fallback && fallback !== 'application/octet-stream'
    ? fallback
    : 'application/octet-stream';
}

/**
 * 交给系统分享面板（手机上就是「用其他应用打开」那一步）。
 *
 * 返回 true 表示已经由系统接管，调用方不要再自己下载一遍。
 * Web Share Level 2 才支持传文件，不支持时返回 false 走下载。
 */
export async function shareBlob(blob: Blob, name: string): Promise<boolean> {
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };
  if (typeof nav.share !== 'function') return false;

  const file = new File([blob], name || '附件', {
    type: mimeOfFile(name, blob.type),
  });
  if (typeof nav.canShare === 'function' && !nav.canShare({ files: [file] })) {
    return false;
  }
  try {
    await nav.share({ files: [file], title: name });
    return true;
  } catch (error) {
    // 用户自己取消了分享，不再补一次下载
    return (error as DOMException)?.name === 'AbortError';
  }
}

export function formatFileSize(size?: number | string | null): string {
  if (size === undefined || size === null || size === '') return '';
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const FILE_KIND: Record<string, string> = {
  pdf: 'PDF',
  xls: 'Excel',
  xlsx: 'Excel',
  csv: 'Excel',
  doc: 'Word',
  docx: 'Word',
  ppt: 'PPT',
  pptx: 'PPT',
  png: '图片',
  jpg: '图片',
  jpeg: '图片',
  gif: '图片',
  webp: '图片',
  heic: '图片',
  zip: '压缩包',
  rar: '压缩包',
  '7z': '压缩包',
  txt: '文本',
  md: '文本',
};

/** 扩展名 → 人话，如 pdf → PDF、xlsx → Excel */
export function fileKindLabel(ext?: string): string {
  const key = (ext ?? '').toLowerCase();
  if (!key) return '文件';
  return FILE_KIND[key] ?? key.toUpperCase();
}

/** 金额文本：¥ 128,000 */
export function formatMoney(value: number): string {
  return `¥ ${value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
}

function numericOf(value: unknown): number | undefined {
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/[,¥￥\s元]/g, '').trim();
  if (!text) return undefined;
  const num = Number(text);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * 对象数组 → 明细表；不是对象数组就返回 undefined 交给标量渲染
 *
 * 列顺序按对象里 key 出现的顺序，最多 4 列；金额列右对齐并算合计。
 */
export function buildArrayTable(
  value: unknown,
  /**
   * 列名映射：schema 里明细子字段的 title。
   * 不传就只能拿键名当表头（name / qty / amount），业务上没法看。
   */
  labels?: Record<string, string>,
): ArrayTable | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const objects = value.filter(isPlainObject);
  if (objects.length !== value.length) return undefined;
  // 附件数组不是明细
  if (objects.some((item) => isUploadValue(item))) return undefined;

  const keyOrder: string[] = [];
  objects.forEach((item) => {
    Object.keys(item).forEach((key) => {
      if (!keyOrder.includes(key)) keyOrder.push(key);
    });
  });
  const keys = keyOrder.slice(0, MAX_TABLE_COLUMNS);
  if (keys.length === 0) return undefined;

  const columns: TableColumn[] = keys.map((key) => {
    const amount = AMOUNT_KEYWORDS.some((keyword) =>
      key.toLowerCase().includes(keyword.toLowerCase()),
    );
    const numeric =
      amount || objects.every((item) => numericOf(item[key]) !== undefined);
    return {
      key,
      label: labels?.[key] ?? key,
      align: numeric ? 'right' : 'left',
      amount,
    };
  });

  const rows = objects.map((item) =>
    columns.map((column) => {
      const raw = item[column.key];
      const num = numericOf(raw);
      if (column.amount && num !== undefined) return formatMoney(num);
      if (raw === undefined || raw === null || raw === '') return EMPTY_VALUE;
      return String(raw);
    }),
  );

  const amountColumn = columns.find((column) => column.amount);
  let total: string | undefined;
  if (amountColumn) {
    const sum = objects.reduce(
      (acc, item) => acc + (numericOf(item[amountColumn.key]) ?? 0),
      0,
    );
    if (sum > 0) total = formatMoney(sum);
  }

  return { columns, rows, total };
}
