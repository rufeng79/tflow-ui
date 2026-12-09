/**
 * 附件能否在浏览器里直接预览，以及用哪种方式渲染。
 *
 * 判断依据只有两项：文件扩展名与后端给的 contentType —— 列表接口不一定带 MIME，
 * 所以扩展名优先，MIME 作为兜底（同时兼容 `image/png` 这类没有扩展名的数据）。
 */
export type PreviewKind = 'image' | 'pdf' | 'text' | 'video' | 'audio' | 'none';

export type PreviewFileMeta = {
  name?: string | null;
  /** 后端下的文件扩展名，可能没有 */
  ext?: string | null;
  /** MIME，可能没有 */
  contentType?: string | null;
  /** 字节数，字符串 / 数字都可能（Long 序列化成字符串） */
  size?: string | number | null;
};

/** 文本超过 2MB 就不整段读进内存渲染了，直接走下载 */
export const MAX_TEXT_PREVIEW_BYTES = 2 * 1024 * 1024;

const IMAGE_EXT = new Set([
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

const TEXT_EXT = new Set([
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
  'cfg',
  'properties',
  'sql',
  'js',
  'ts',
  'jsx',
  'tsx',
  'css',
  'less',
  'sh',
  'bat',
]);

const VIDEO_EXT = new Set(['mp4', 'webm', 'ogv', 'ogg', 'm4v']);

const AUDIO_EXT = new Set(['mp3', 'wav', 'oga', 'm4a', 'aac', 'flac', 'weba']);

const extensionOf = (file: PreviewFileMeta): string => {
  if (file.ext) return file.ext.replace(/^\./, '').toLowerCase();
  const name = file.name ?? '';
  const dot = name.lastIndexOf('.');
  return dot > -1 ? name.slice(dot + 1).toLowerCase() : '';
};

const mimeOf = (file: PreviewFileMeta): string =>
  (file.contentType ?? '').toLowerCase();

/**
 * 浏览器不渲染的类型（Office、压缩包、安装包…）返回 `none`，
 * 调用方据此改为直接下载 —— 弹一个空白预览框只会让人以为文件坏了。
 */
export function resolvePreviewKind(file: PreviewFileMeta): PreviewKind {
  const ext = extensionOf(file);
  const mime = mimeOf(file);

  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (IMAGE_EXT.has(ext) || mime.startsWith('image/')) return 'image';
  if (VIDEO_EXT.has(ext) || mime.startsWith('video/')) return 'video';
  if (AUDIO_EXT.has(ext) || mime.startsWith('audio/')) return 'audio';

  if (TEXT_EXT.has(ext) || mime.startsWith('text/')) {
    const size = Number(file.size);
    // 体积未知时按可预览处理：真读不动也就一个文件，比一律拒绝体验好
    if (Number.isFinite(size) && size > MAX_TEXT_PREVIEW_BYTES) return 'none';
    return 'text';
  }

  return 'none';
}
