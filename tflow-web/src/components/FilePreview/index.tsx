import {
  CompressOutlined,
  DownloadOutlined,
  ExpandOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Modal, Spin, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useCallback, useEffect, useState } from 'react';
import { fileContentUrl } from '@/services/runtime/runtime';
import { resolvePreviewKind } from './previewKind';

const useStyles = createStyles(({ token }) => ({
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  name: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  imageWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    overflow: 'auto',
    background: token.colorFillQuaternary,
  },
  image: {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain',
  },
  frame: { display: 'block', width: '100%', border: 0 },
  text: {
    margin: 0,
    padding: 16,
    overflow: 'auto',
    fontSize: 12,
    lineHeight: 1.7,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
    background: token.colorFillQuaternary,
  },
  mediaWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    background: token.colorFillQuaternary,
  },
  media: { maxWidth: '100%', maxHeight: '100%' },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flex: '0 0 auto',
  },
  center: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
  },
  fallback: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    height: 200,
  },
}));

/** 预览目标：附件 id 或完整地址二选一，其余字段只用于判断类型 / 拼标题 */
export type PreviewFile = {
  name: string;
  /** sys_file.id —— 有它就按后端内容接口取流 */
  fileId?: string | number;
  /** 老数据只存了地址时的回退 */
  url?: string;
  size?: string | number | null;
  contentType?: string | null;
  ext?: string | null;
};

const isBlank = (value: unknown) =>
  value === undefined || value === null || value === '';

/** 下载地址：后端默认返回 `Content-Disposition: attachment` */
export const fileDownloadUrl = (file: PreviewFile): string =>
  !isBlank(file.fileId)
    ? fileContentUrl(file.fileId as string | number)
    : (file.url ?? '');

/** 预览地址：`inline=true` 让浏览器直接内联渲染 */
export const filePreviewUrl = (file: PreviewFile): string =>
  !isBlank(file.fileId)
    ? fileContentUrl(file.fileId as string | number, true)
    : (file.url ?? '');

/**
 * 触发浏览器下载。
 *
 * 用临时 `<a>` 而不是 `window.open`：同源地址打开新标签页下载完会留一个空白页，
 * 而且部分浏览器会拦截非用户手势引起的 popup。
 */
export function triggerDownload(url: string) {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * 附件预览状态。
 *
 * 调用方只管 `open(file)`：浏览器渲染得了的弹框预览，渲染不了（Office / 压缩包…）
 * 直接下载，不留空白框；`file` / `close` 交给 `<FilePreview>`。
 */
export function useFilePreview() {
  const [file, setFile] = useState<PreviewFile | null>(null);

  const open = useCallback((next: PreviewFile) => {
    if (isBlank(next.fileId) && !next.url) return;
    if (resolvePreviewKind(next) === 'none') {
      triggerDownload(fileDownloadUrl(next));
      return;
    }
    setFile(next);
  }, []);

  const close = useCallback(() => setFile(null), []);

  return { open, close, file };
}

type Props = {
  /** 为 null 时不展示 */
  file: PreviewFile | null;
  onClose: () => void;
};

/**
 * 附件预览弹框：标题栏放文件名 + 放大 / 下载按钮，内容按类型渲染。
 *
 * 图片 / 音视频交给浏览器原生能力（img、video、audio 直接吃地址）；
 * 文本与 PDF 用 fetch 取回来再渲染 —— 文本是因为 iframe 打开 text/plain 各浏览器表现不一致
 * （有的直接下载），PDF 是因为附件接口带 `X-Frame-Options: DENY`，iframe 直连会被浏览器拦成
 * 破损图标；转成 blob URL 后不走网络响应，浏览器内置 PDF 查看器可以正常渲染。
 */
const FilePreview: React.FC<Props> = ({ file, onClose }) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const [text, setText] = useState<string | null>(null);
  /** PDF 的 blob 地址（直连地址会被 X-Frame-Options 拦掉） */
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  /** 放大：铺满整个视口，看 PDF / 长图时不用来回拖 |
   *  关闭时复位，下次打开还是正常大小 */
  const [maximized, setMaximized] = useState(false);

  const kind = file ? resolvePreviewKind(file) : 'none';
  const previewUrl = file ? filePreviewUrl(file) : '';
  const downloadUrl = file ? fileDownloadUrl(file) : '';
  /** 内容区高度：放大后由弹框的 flex 布局撑开，否则固定 72vh */
  const contentHeight = maximized ? '100%' : '72vh';

  // 换文件就重置内容态，避免上一个文件的正文闪一下
  useEffect(() => {
    setText(null);
    setPdfUrl(null);
    setFailed(false);
    if (!file || !previewUrl) return;
    // 图片 / 音视频由标签自己流式加载，不需要预读
    if (kind !== 'text' && kind !== 'pdf') return;

    let cancelled = false;
    let objectUrl: string | null = null;

    const load = async () => {
      const res = await fetch(previewUrl, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      if (kind === 'text') {
        const content = await res.text();
        if (!cancelled) setText(content);
        return;
      }

      const blob = await res.blob();
      const type = blob.type.toLowerCase();
      // 断言失败 / 被重定向到登录页时，回的是 JSON、HTML 或纯文本，别当 PDF 塞给查看器
      if (
        type.startsWith('text/') ||
        type.includes('json') ||
        type.includes('html')
      ) {
        throw new Error('NOT_PDF');
      }
      // 库里 contentType 缺失时后端按 octet-stream 返回，这里按扩展名补正，否则浏览器会当文件下载
      const pdfBlob = type.includes('pdf')
        ? blob
        : new Blob([blob], { type: 'application/pdf' });

      if (cancelled) return;
      objectUrl = URL.createObjectURL(pdfBlob);
      setPdfUrl(objectUrl);
    };

    load().catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, kind, previewUrl]);

  const downloadText = intl.formatMessage({
    id: 'components.file.download',
    defaultMessage: '下载',
  });

  const maximizeText = intl.formatMessage(
    maximized
      ? { id: 'components.file.restore', defaultMessage: '还原' }
      : { id: 'components.file.maximize', defaultMessage: '放大' },
  );

  const handleClose = () => {
    setMaximized(false);
    onClose();
  };

  /** 预览不出来时的兜底：说明 + 下载入口（不让用户对着一片空白） */
  const renderFallback = () => (
    <div className={styles.fallback}>
      <Typography.Text type="secondary">
        {intl.formatMessage({
          id: 'components.file.previewFailed',
          defaultMessage: '无法预览该文件，请下载后查看',
        })}
      </Typography.Text>
      <Button
        type="primary"
        icon={<DownloadOutlined />}
        onClick={() => triggerDownload(downloadUrl)}
      >
        {downloadText}
      </Button>
    </div>
  );

  const renderBody = () => {
    if (!file) return null;
    if (failed) return renderFallback();

    switch (kind) {
      case 'image':
        return (
          <div className={styles.imageWrap} style={{ height: contentHeight }}>
            <img
              className={styles.image}
              src={previewUrl}
              alt={file.name}
              onError={() => setFailed(true)}
            />
          </div>
        );
      case 'pdf':
        if (!pdfUrl) {
          return (
            <div className={styles.center}>
              <Spin />
            </div>
          );
        }
        return (
          <iframe
            className={styles.frame}
            style={{ height: contentHeight }}
            src={pdfUrl}
            title={file.name}
          />
        );
      case 'text':
        if (text === null) {
          return (
            <div className={styles.center}>
              <Spin />
            </div>
          );
        }
        return (
          <pre className={styles.text} style={{ height: contentHeight }}>
            {text}
          </pre>
        );
      case 'video':
        return (
          <div className={styles.mediaWrap} style={{ height: contentHeight }}>
            {/* biome-ignore lint/a11y/useMediaCaption: 附件预览没有字幕轨 */}
            <video className={styles.media} src={previewUrl} controls />
          </div>
        );
      case 'audio':
        return (
          <div className={styles.mediaWrap} style={{ height: contentHeight }}>
            {/* biome-ignore lint/a11y/useMediaCaption: 附件预览没有字幕轨 */}
            <audio className={styles.media} src={previewUrl} controls />
          </div>
        );
      default:
        return renderFallback();
    }
  };

  return (
    <Modal
      open={Boolean(file)}
      onCancel={handleClose}
      footer={null}
      width={maximized ? '100vw' : 900}
      // 放大后贴住视口四角，不再居中留白
      centered={!maximized}
      style={maximized ? { top: 0, paddingBottom: 0, margin: 0 } : undefined}
      destroyOnHidden
      title={
        file ? (
          <div className={styles.header}>
            <span className={styles.name} title={file.name}>
              {file.name}
            </span>
            <div className={styles.actions}>
              <Button
                size="small"
                icon={maximized ? <CompressOutlined /> : <ExpandOutlined />}
                onClick={() => setMaximized((prev) => !prev)}
              >
                {maximizeText}
              </Button>
              <Button
                size="small"
                icon={<DownloadOutlined />}
                onClick={() => triggerDownload(downloadUrl)}
              >
                {downloadText}
              </Button>
            </div>
          </div>
        ) : null
      }
      styles={{
        // 右上角的关闭按钮是绝对定位的，给标题栏留出位置，按钮才不会压在它下面
        header: { paddingInlineEnd: 40 },
        body: maximized
          ? { padding: 0, flex: 1, minHeight: 0, overflow: 'hidden' }
          : { padding: 0 },
        ...(maximized
          ? {
              container: {
                display: 'flex',
                flexDirection: 'column',
                height: '100vh',
                maxWidth: '100vw',
                borderRadius: 0,
              },
            }
          : {}),
      }}
    >
      {renderBody()}
    </Modal>
  );
};

export default FilePreview;
