/**
 * 附件行：点名字打开 + 右侧独立下载按钮
 *
 * 打开 / 下载都不依赖浏览器的「链接打开附件」：
 *   - 图片 / PDF / 文本 / 音视频 → 页面内预览浮层（自己取 Blob 渲染）
 *   - Office、压缩包等渲染不了的 → 取回文件后交给系统分享面板
 *     （手机上就是「用其他应用打开」；不支持时退回下载）
 *
 * 这样移动端 WebView 里不会再出现「点了没反应 / 只闪一下 / 空白页」。
 */

import { SpinLoading } from 'antd-mobile';
import { type CSSProperties, useState } from 'react';
import FileViewer from '@/components/FileViewer';
import { DownloadIcon, FileIcon } from '@/components/icons';
import {
  type AttachmentRef,
  attachmentErrorText,
  prefetchAttachment,
  saveAttachment,
  UNSUPPORTED_SAVE_HINT,
  withMinDelay,
} from '@/utils/attachment';
import {
  fileExtOf,
  fileKindLabel,
  filePreviewKind,
  formatFileSize,
} from '@/utils/task';
import styles from './FileItem.module.css';

interface Props {
  name: string;
  /** 文件 id：后端附件是 `ATT-12`，表单 Upload 字段是 sys_file.id，两种都认 */
  fileId?: string;
  size?: number | string | null;
  ext?: string;
  contentType?: string;
  /** 第二行的补充信息，如「李四 · 部门经理审批 · 12-13 15:06」 */
  meta?: string;
  onNotice?: (message: string) => void;
}

export default function FileItem({
  name,
  fileId,
  size,
  ext,
  contentType,
  meta,
  onNotice,
}: Props) {
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState(false);

  const resolvedExt = ext ?? fileExtOf({ name });
  const kind = filePreviewKind({ name, ext: resolvedExt, contentType });
  const previewable = kind !== 'none';

  const detail = [fileKindLabel(resolvedExt), formatFileSize(size)]
    .filter(Boolean)
    .join(' · ');

  const ref: AttachmentRef = { name, fileId, ext: resolvedExt, contentType };

  const handleOpen = async () => {
    if (!fileId) {
      onNotice?.('该附件没有文件 id，无法打开');
      return;
    }
    if (previewable) {
      setPreviewing(true);
      return;
    }
    // 浏览器渲染不了的类型：直接交给系统应用，不再开一个空白标签页
    if (busy) return;
    setBusy(true);
    try {
      const result = await withMinDelay(() => saveAttachment(ref));
      if (result === 'unsupported') onNotice?.(UNSUPPORTED_SAVE_HINT);
    } catch (error) {
      onNotice?.(attachmentErrorText(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    if (!fileId) {
      onNotice?.('该附件没有文件 id，无法下载');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      // 分享面板 / 浏览器原生下载都有系统级反馈，成功就不再弹提示打扰用户；
      // 失败一定提示，绝不留「点了没反应」的状态
      const result = await withMinDelay(() => saveAttachment(ref));
      if (result === 'unsupported') onNotice?.(UNSUPPORTED_SAVE_HINT);
    } catch (error) {
      onNotice?.(attachmentErrorText(error));
    } finally {
      setBusy(false);
    }
  };

  /**
   * 按下就开始拉内容：独立窗口里分享面板要求「用户手势」还在有效期内，
   * 先跑掉网络那一段，点下去时才有机会直接弹分享。
   * 可预览的类型由浮层自己加载，不在这里重复请求。
   */
  const warmUp = () => {
    if (!previewable) prefetchAttachment(ref);
  };

  return (
    <div className={styles.row}>
      <button
        type="button"
        className={styles.main}
        disabled={busy}
        onPointerDown={warmUp}
        onClick={handleOpen}
      >
        <span className={styles.icon}>
          <FileIcon size={16} />
        </span>
        <span className={styles.text}>
          <span className={styles.name}>{name}</span>
          <span className={styles.meta}>
            {[detail, meta].filter(Boolean).join(' · ') || '未知大小'}
          </span>
        </span>
      </button>

      <button
        type="button"
        className={styles.download}
        disabled={busy}
        aria-label={`下载 ${name}`}
        aria-busy={busy}
        onPointerDown={warmUp}
        onClick={handleDownload}
      >
        {busy ? (
          <SpinLoading
            color="var(--brand-500)"
            style={{ '--size': '16px' } as CSSProperties}
          />
        ) : (
          <DownloadIcon size={17} />
        )}
      </button>

      <FileViewer
        file={previewing ? ref : null}
        onClose={() => setPreviewing(false)}
        onNotice={onNotice}
      />
    </div>
  );
}
