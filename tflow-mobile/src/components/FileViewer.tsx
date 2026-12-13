/**
 * 附件预览浮层
 *
 * 为什么不用新标签页打开：移动端 WebView（微信 / 钉钉 / 各家浏览器）对
 * 「链接指向 attachment 或浏览器渲染不了的类型」的处理差异极大，常见表现是
 * 闪一下就回退、或留一个空白页，用户完全不知道发生了什么。
 *
 * 这里自己取回 Blob，按类型在页面内渲染：
 *   - 图片 / 视频 / 音频：<img> / <video> / <audio> 直接吃 objectURL
 *   - PDF：<iframe> 加载 objectURL（直连地址会被 X-Frame-Options 拦成破损图标）
 *   - 文本：读成字符串用 <pre> 展示，避免各浏览器对 text/plain 一个显示一个下载
 *
 * 渲染不了的类型不会进到这个浮层（调用方直接走「交给系统应用」）。
 */

import { SpinLoading } from 'antd-mobile';
import { useEffect, useState } from 'react';
import { CloseIcon, DownloadIcon } from '@/components/icons';
import {
  type AttachmentRef,
  attachmentErrorText,
  fetchAttachment,
  saveAttachment,
  UNSUPPORTED_SAVE_HINT,
  withMinDelay,
} from '@/utils/attachment';
import { filePreviewKind } from '@/utils/task';
import styles from './FileViewer.module.css';

interface Props {
  file: AttachmentRef | null;
  onClose: () => void;
  onNotice?: (message: string) => void;
}

type State =
  | { status: 'loading' }
  | { status: 'ready'; url?: string; text?: string; blob?: Blob }
  | { status: 'error'; message: string };

export default function FileViewer({ file, onClose, onNotice }: Props) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [saving, setSaving] = useState(false);
  /** 重新取内容的开关：失败后点「重试」递增 */
  const [attempt, setAttempt] = useState(0);

  const fileId = file?.fileId;
  const name = file?.name ?? '';
  const ext = file?.ext;
  const kind = file
    ? filePreviewKind({ name, ext, contentType: file.contentType })
    : 'none';

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt 只用于「重试」时强制重新拉取
  useEffect(() => {
    if (!fileId) return;

    let cancelled = false;
    let objectUrl: string | null = null;
    setState({ status: 'loading' });

    const run = async () => {
      try {
        const blob = await fetchAttachment(
          { name, fileId, ext, contentType: file?.contentType },
          true,
        );
        if (cancelled) return;

        if (kind === 'text') {
          const text = await blob.text();
          if (!cancelled) setState({ status: 'ready', text, blob });
          return;
        }

        objectUrl = URL.createObjectURL(blob);
        setState({ status: 'ready', url: objectUrl, blob });
      } catch (error) {
        if (!cancelled) {
          setState({ status: 'error', message: attachmentErrorText(error) });
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId, name, ext, kind, file?.contentType, attempt]);

  if (!file) return null;

  const handleDownload = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await withMinDelay(() =>
        // 浮层里已经有一份内容了，直接复用，不再等第二次网络
        saveAttachment(file, {
          blob: state.status === 'ready' ? state.blob : undefined,
        }),
      );
      if (result === 'unsupported') onNotice?.(UNSUPPORTED_SAVE_HINT);
    } catch (error) {
      onNotice?.(attachmentErrorText(error));
    } finally {
      setSaving(false);
    }
  };

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <div className={styles.center}>
          <SpinLoading color="primary" />
          <span className={styles.tip}>正在加载附件…</span>
        </div>
      );
    }

    if (state.status === 'error') {
      return (
        <div className={styles.center}>
          <span className={styles.errorText}>{state.message}</span>
          <button
            type="button"
            className={styles.retry}
            onClick={() => setAttempt((value) => value + 1)}
          >
            重试
          </button>
        </div>
      );
    }

    if (kind === 'text') {
      return <pre className={styles.text}>{state.text ?? ''}</pre>;
    }

    if (!state.url) return null;

    if (kind === 'image') {
      return <img className={styles.image} src={state.url} alt={name} />;
    }
    if (kind === 'video') {
      // 用户上传的附件没有字幕轨，这里不要求 captions
      // biome-ignore lint/a11y/useMediaCaption: 附件视频没有字幕文件
      return <video className={styles.media} src={state.url} controls />;
    }
    if (kind === 'audio') {
      // biome-ignore lint/a11y/useMediaCaption: 附件音频没有字幕文件
      return <audio className={styles.audio} src={state.url} controls />;
    }

    // PDF：objectURL 内联渲染；安卓 Chrome 不支持内置 PDF 时，提示改用下载
    return (
      <div className={styles.frameWrap}>
        <iframe className={styles.frame} src={state.url} title={name} />
        <div className={styles.frameTip}>
          PDF 无法显示时，请点右上角下载后用其他应用打开
        </div>
      </div>
    );
  };

  return (
    <div className={styles.mask} onClick={onClose}>
      <div
        className={styles.panel}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <span className={styles.title}>{name}</span>
          <button
            type="button"
            className={styles.action}
            aria-label="下载"
            disabled={saving}
            onClick={handleDownload}
          >
            <DownloadIcon size={18} />
          </button>
          <button
            type="button"
            className={styles.action}
            aria-label="关闭"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </header>
        <div className={styles.body}>{renderBody()}</div>
      </div>
    </div>
  );
}
