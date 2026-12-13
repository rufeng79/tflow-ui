/**
 * 附件打开 / 下载
 *
 * 统一走「先取 Blob 再处理」，不再依赖浏览器的「链接打开附件」：
 *   - 打开：页面内渲染（图片 / PDF / 文本 / 音视频），新标签页在 WebView 里经常只闪一下
 *   - 打开（渲染不了的类型）：交给系统分享面板 → WPS / Office / 文件，即「用其他应用打开」
 *   - 下载：先分享面板，拿不到就把下载地址交给浏览器（兜底，不依赖 JS 下载能力）
 *
 * 从「添加到主屏幕」的快捷方式打开时（standalone），iOS 的 `<a download>` 完全失效，
 * 所以最后一定会退到「浏览器原生下载」那条路，而不是赌一个静默失败的 API。
 *
 * 取内容失败（401 / 404 / 代理没配对）都能拿到具体原因，便于直接提示用户。
 */

import { getFileBlob } from '@/services/runtime';
import {
  fileContentUrl,
  fileDownloadUrl,
  fileExtOf,
  isIOS,
  isMobileDevice,
  isStandaloneApp,
  openExternal,
  saveBlob,
  shareBlob,
} from '@/utils/task';

/** 本身就是网页的文件，不能按「拿到网页 = 代理配错」处理 */
const PAGE_EXT = new Set(['html', 'htm', 'xhtml', 'mht', 'mhtml']);

/**
 * 保存结果：
 *   shared      系统分享面板接管（用户可「存储到文件」）
 *   saved       JS 主动下载（桌面浏览器）
 *   opened      交给浏览器打开下载地址（WebView / 独立窗口）
 *   unsupported 连下载地址都没有，只能退回 JS 下载
 */
export type SaveResult = 'shared' | 'saved' | 'opened' | 'unsupported';

export interface AttachmentRef {
  name: string;
  /** 后端附件是 `ATT-12`，表单 Upload 字段是 sys_file.id，两种都认 */
  fileId?: string;
  ext?: string;
  contentType?: string;
}

/** 取附件内容；inline 只影响后端响应头，对 Blob 本身没差别 */
export async function fetchAttachment(
  file: AttachmentRef,
  inline = true,
): Promise<Blob> {
  if (!file.fileId) {
    throw new Error('该附件没有文件 id，无法打开');
  }
  const url = inline
    ? fileContentUrl(file.fileId, true)
    : fileDownloadUrl(file.fileId);
  const blob = await getFileBlob(url, { name: file.name, ext: file.ext });

  // 接口代理没配对时，附件地址会落到前端路由上，回一整个 index.html。
  // 这种情况要报错，否则用户拿到的是「一个打不开的网页」而不是文件。
  const ext = (file.ext ?? fileExtOf({ name: file.name })).toLowerCase();
  if (
    blob.type.includes('text/html') &&
    blob.size > 512 &&
    !PAGE_EXT.has(ext)
  ) {
    throw new Error('附件地址返回的是网页而不是文件，请检查接口代理配置');
  }

  return blob;
}

/**
 * 预取（按下按钮时就开始拉）。
 *
 * iOS 的 `navigator.share()` 要求「用户手势」还在有效期内，
 * 边等下载边等分享容易超时失败，先把网络那一段提前跑掉。
 */
interface Prefetched {
  url: string;
  promise: Promise<Blob>;
  /** 已就绪的内容：命中时调用方可以同步使用，不产生任何 await 空窗 */
  value?: Blob;
}

let prefetched: Prefetched | null = null;

export function prefetchAttachment(file: AttachmentRef): void {
  if (!file.fileId) return;
  const url = fileDownloadUrl(file.fileId);
  if (prefetched?.url === url) return;

  const entry: Prefetched = {
    url,
    promise: fetchAttachment(file, false),
  };
  // 预取失败不主动报错，留给用户真正点下去时再提示
  entry.promise
    .then((blob) => {
      entry.value = blob;
    })
    .catch(() => undefined);
  prefetched = entry;

  // 只是为了让分享面板尽快弹出来，过一会儿就放开引用，避免大文件一直占着内存
  setTimeout(() => {
    if (prefetched === entry) prefetched = null;
  }, 60_000);
}

function takePrefetched(url: string): Promise<Blob> | undefined {
  if (prefetched?.url !== url) return undefined;
  const { promise } = prefetched;
  prefetched = null;
  return promise;
}

/** 预取已完成时才返回（同步），用来保住用户手势 */
function peekPrefetched(url: string): Blob | undefined {
  return prefetched?.url === url ? prefetched.value : undefined;
}

/** 拿到附件内容：有缓存就同步给，没有才走网络 */
function resolveBlob(file: AttachmentRef): Promise<Blob> | Blob {
  if (!file.fileId) return fetchAttachment(file, false);
  const url = fileDownloadUrl(file.fileId);
  return (
    peekPrefetched(url) ?? takePrefetched(url) ?? fetchAttachment(file, false)
  );
}

/**
 * 保存附件。
 *
 * 这里的每一层都可能「静默失败」——用户点完什么都不会发生：
 *   1. `navigator.share({ files })`：iOS 16.4+ / Android Chrome 才有，
 *      部分 WebView 有 share 但传不了文件
 *   2. `<a download>`：iOS 独立窗口里彻底失效，国产 WebView 里也常被忽略
 *
 * 所以最后一定退到「把下载地址交给浏览器」（openExternal）：
 * 那条路径由浏览器内核处理 `Content-Disposition`，不依赖任何 JS 能力。
 */
export async function saveAttachment(
  file: AttachmentRef,
  options?: { blob?: Blob },
): Promise<SaveResult> {
  const blob = options?.blob ?? resolveBlob(file);

  const resolved = await blob;
  const mobile = isMobileDevice();

  // 移动端先试系统分享：这是唯一能直接「存储到文件 / 用其他应用打开」的路径
  if (mobile && (await shareBlob(resolved, file.name))) {
    return 'shared';
  }

  // 桌面浏览器的 blob 下载是可靠的，直接落盘最省事
  if (!mobile) {
    saveBlob(resolved, file.name || '附件');
    return 'saved';
  }

  // 移动端拿不到分享面板：不赌 `<a download>`，把地址交给浏览器自己处理
  if (file.fileId) {
    openExternal(fileDownloadUrl(file.fileId));
    return 'opened';
  }

  saveBlob(resolved, file.name || '附件');
  return 'unsupported';
}

/**
 * 让「点下去有反应」：内容走缓存时几十毫秒就结束，加载态一闪而过，
 * 用户会以为没点上。至少让 loading 露一下脸。
 */
export async function withMinDelay<T>(
  task: () => Promise<T>,
  ms = 420,
): Promise<T> {
  const started = Date.now();
  try {
    return await task();
  } finally {
    const rest = ms - (Date.now() - started);
    if (rest > 0) {
      await new Promise((resolve) => setTimeout(resolve, rest));
    }
  }
}

/**
 * 环境诊断：下载不生效时，把这几行发给开发就能定位到底是哪一层没通。
 */
export function attachmentEnvReport(): string {
  if (typeof window === 'undefined') return '';
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };
  let canShareFiles = false;
  try {
    const probe = new File(['probe'], 'probe.txt', { type: 'text/plain' });
    canShareFiles =
      typeof nav.canShare === 'function' && nav.canShare({ files: [probe] });
  } catch {
    canShareFiles = false;
  }
  const yes = (value: boolean) => (value ? '是' : '否');
  return [
    `UA: ${navigator.userAgent}`,
    `独立窗口: ${yes(isStandaloneApp())}`,
    `iOS: ${yes(isIOS())}`,
    `移动端: ${yes(isMobileDevice())}`,
    `支持文件分享: ${yes(canShareFiles)}`,
    `协议: ${location.protocol}`,
  ].join('\n');
}

/** 统一的错误文案：BizError / Error 都带 message */
export function attachmentErrorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return '附件获取失败，请稍后重试';
}

/** 独立窗口里存不下来时的提示（给出可执行的动作） */
export const UNSUPPORTED_SAVE_HINT =
  '桌面快捷方式里无法直接保存文件，请在浏览器中打开本页后再下载';
