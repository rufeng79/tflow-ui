/**
 * 表单值里「Upload 附件」的识别与提取。
 *
 * 自定义 Upload（./Upload.tsx）写回字段值的是
 * `{ uid, name, status, id, size, contentType, ext, url }` 这类可 JSON 化的附件引用，
 * 文件本身已经通过 `POST /api/bpm-server/files` 传好了，**提交表单时只回传 id**。
 *
 * 为什么不在提交时遍历 schema 找 Upload 字段：schema 里 Upload 可能被包在
 * ArrayCards / ArrayTable / FormTab 里，路径要自己拼；而值本身带 `uid` + `name` + `id`
 * 这组 Upload 独有的特征，按值识别更省事，也不会误伤普通字段。
 */

/** Upload 值的形状（与 Upload.tsx 的 FormUploadFile 保持一致，这里只取识别要用的字段） */
type UploadLike = {
  uid?: string | number;
  name?: string;
  status?: string;
  id?: string | number | null;
  url?: string;
  response?: { id?: string | number; data?: { id?: string | number } };
};

/** 从各种形态的附件值上取 id：上传完成后在 `response.data.id`，回填后直接挂 `id` */
export const readUploadFileId = (value: unknown): string | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const file = value as UploadLike;
  const raw = file.id ?? file.response?.data?.id ?? file.response?.id;
  if (raw === undefined || raw === null || raw === '') return undefined;
  return String(raw);
};

/**
 * 是否是 Upload 字段的值（而不是普通对象，比如表格行）。
 *
 * 三个条件同时成立才算：有附件 id、有 `uid`（antd Upload 必写）、`name` 是字符串。
 * 表格行 / 普通对象基本不会同时有这三样，所以不会把业务 id 误当附件 id。
 */
export const isUploadFileValue = (value: unknown): boolean => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const file = value as UploadLike;
  const hasUid = typeof file.uid === 'string' || typeof file.uid === 'number';
  return (
    hasUid &&
    typeof file.name === 'string' &&
    readUploadFileId(value) !== undefined
  );
};

/**
 * 递归收集表单值里所有 Upload 附件的 id（去重，按出现顺序）。
 *
 * 返回的是 `number[]`：后端 `extAttachmentIds` 是 `List<Long>`，
 * 直接传字符串形式的 id 也能被 Jackson 转，但数字更贴合接口契约。
 */
export const collectUploadFileIds = (values: unknown): number[] => {
  const ids: number[] = [];
  const seen = new Set<number>();
  // 表单值理论上不会有环，但容错一下（避免脏数据把页面卡死）
  const visited = new Set<object>();

  const walk = (value: unknown) => {
    if (!value || typeof value !== 'object') return;
    if (visited.has(value as object)) return;
    visited.add(value as object);

    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }

    if (isUploadFileValue(value)) {
      const id = Number(readUploadFileId(value));
      if (Number.isFinite(id) && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
      // 附件对象里没有嵌套的其它附件
      return;
    }

    for (const item of Object.values(value as Record<string, unknown>)) {
      walk(item);
    }
  };

  walk(values);
  return ids;
};
