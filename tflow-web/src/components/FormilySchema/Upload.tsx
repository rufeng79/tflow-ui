import { InboxOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import type { Field } from '@formily/core';
import { connect, mapProps, useField } from '@formily/react';
import { useIntl } from '@umijs/max';
import type { UploadFile, UploadProps } from 'antd';
import { Upload as AntdUpload, App, Button, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useEffect, useMemo, useRef } from 'react';
import FilePreview, { useFilePreview } from '@/components/FilePreview';
import {
  deleteFile,
  fileContentUrl,
  uploadFile,
} from '@/services/runtime/runtime';
import { formatSize } from '@/utils/format';

/** 单文件大小上限（MB），与审批附件保持一致 */
export const MAX_UPLOAD_MB = 20;

/**
 * 表单里存的附件值。
 *
 * 只留渲染 + 回传需要的字段：值要跟着 `variables` 一起 JSON 化进流程变量，
 * 所以不能塞 `File` / `originFileObj` 这类对象（序列化会整个丢掉）。
 */
export type FormUploadFile = {
  /** antd 列表用的唯一键 */
  uid: string;
  name: string;
  status?: UploadFile['status'];
  /** 附件 id（sys_file.id），后端按它找文件 */
  id?: string;
  size?: number;
  contentType?: string;
  ext?: string;
  /** 下载地址 /api/bpm-server/files/:id/content */
  url?: string;
  /** 上传进度（0-100），只在文件上传过程中有值 */
  percent?: number;
};

/** 从各种形态的 file 上取附件 id：上传完成后在 response.data.id，回填后直接挂 id */
const readFileId = (file: any): string | undefined => {
  const raw = file?.id ?? file?.response?.data?.id ?? file?.response?.id;
  if (raw === undefined || raw === null || raw === '') return undefined;
  return String(raw);
};

/**
 * 任意形态的值 → 表单值。
 *
 * 兼容三种来源：本组件写入的规范值、formily 原生 Upload 的 `{uid,name,url,status}`、
 * 以及老数据里直接存 URL 字符串的写法。
 */
export const toFormFile = (file: any, index: number): FormUploadFile => {
  const id = readFileId(file);
  const rawName =
    file?.name || file?.fileName || (typeof file === 'string' ? file : '');
  // 老数据可能直接存的就是地址
  const url =
    typeof file === 'string'
      ? file
      : file?.url || file?.downloadURL || (id ? fileContentUrl(id) : undefined);
  return {
    uid: String(file?.uid ?? id ?? index),
    name: rawName ? String(rawName).split('/').pop() || String(rawName) : '',
    status:
      (file?.status as UploadFile['status']) ??
      (id || url ? 'done' : undefined),
    id,
    size: typeof file?.size === 'number' ? file.size : undefined,
    contentType: file?.contentType ?? file?.type,
    ext: file?.ext,
    url,
    percent: typeof file?.percent === 'number' ? file.percent : undefined,
  };
};

const useStyles = createStyles(({ token }) => ({
  readList: { margin: 0, paddingInlineStart: 0, listStyle: 'none' },
  readItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
    lineHeight: '22px',
  },
  readName: {
    // 不撑满：文件名、大小、操作按钮依次紧挨着排，宽度不够时文件名先省略
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  readSize: { flex: '0 0 auto', fontSize: 12, color: token.colorTextTertiary },
}));

/** 设计器（qiankun-form-designer）里 Upload 可配的项，其余属性（action/headers…）忽略 */
export type UploadFieldProps = {
  /** formily 通过 mapProps 把字段值映射到这个 prop */
  fileList?: FormUploadFile[];
  onChange?: (value: FormUploadFile[]) => void;
  /** 触发区文案，设计器里可配 */
  textContent?: string;
  accept?: string;
  maxCount?: number;
  listType?: 'text' | 'picture' | 'picture-card' | 'picture-circle';
  multiple?: boolean;
  directory?: boolean;
  openFileDialogOnClick?: boolean;
  showUploadList?: boolean;
  disabled?: boolean;
  readPretty?: boolean;
};

type InnerProps = UploadFieldProps & {
  /** 渲染成拖拽区（对应设计器的 Upload.Dragger） */
  dragger?: boolean;
};

/**
 * 自定义 Upload：走后台既有的附件接口，不再让 formily 直接 XHR 到 `action`。
 *
 * - 上传：`POST /api/bpm-server/files`（multipart），成功后文件 id / 下载地址写进表单值
 * - 删除：`DELETE /api/bpm-server/files/:id`，只删本次会话上传的临时附件；
 *   表单里带回来的老附件已经绑定了业务，后端会拒绝（FILE-409），也就不必发这个请求
 * - 只读（readPretty）：文件名可点，弹预览框（右上角下载）；
 *   浏览器渲染不了的文件类型直接下载
 */
const UploadInner: React.FC<InnerProps> = ({
  fileList,
  onChange,
  textContent,
  accept,
  maxCount,
  listType,
  multiple,
  directory,
  openFileDialogOnClick,
  showUploadList,
  disabled,
  readPretty,
  dragger,
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { message } = App.useApp();
  const field = useField();
  const {
    open: openPreview,
    close: closePreview,
    file: previewFile,
  } = useFilePreview();
  /** 本次会话上传中的原始 File：值里不存，只用来给 picture 列表生成缩略图 */
  const rawFiles = useRef(new Map<string, File>());
  /** 本次会话上传成功的附件 id：移除时据此判断能不能删服务端文件 */
  const ownFileIds = useRef(new Set<string>());

  const files = useMemo(
    () => (fileList ?? []).map((file, index) => toFormFile(file, index)),
    [fileList],
  );

  // 只读态由 form 的 readPretty 驱动（`createForm({ readPretty: true })`）
  const isReadPretty = Boolean(readPretty ?? (field as any)?.readPretty);

  // 有文件还在传 / 上传失败时挂字段错误，避免带着半截附件提交
  const statusKey = files.map((file) => file.status ?? '').join('|');
  useEffect(() => {
    // useField 返回的是 GeneralField，setFeedback 只在 Field 上
    const activeField = field as unknown as Field | undefined;
    if (!activeField || isReadPretty) return;
    const uploading = files.some((file) => file.status === 'uploading');
    const failed = files.some((file) => file.status === 'error');
    if (!uploading && !failed) {
      // messages 传空数组 = 撤掉这个 code 的报错（文件被移除 / 重传成功后要清掉）
      activeField.setFeedback({
        type: 'error',
        code: 'UploadStatusError',
        messages: [],
      });
      return;
    }
    activeField.setFeedback({
      type: 'error',
      code: 'UploadStatusError',
      messages: [
        intl.formatMessage({
          id: failed
            ? 'components.upload.failed'
            : 'components.upload.uploading',
          defaultMessage: failed
            ? '有文件上传失败，请移除后重新上传'
            : '文件还在上传，请稍候',
        }),
      ],
    });
  }, [statusKey, files, field, isReadPretty, intl]);

  /** 体积超限的直接拦下，不进入列表（否则列表里留个红文件更困惑） */
  const handleBeforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      message.error(
        intl.formatMessage(
          {
            id: 'components.upload.tooLarge',
            defaultMessage: '单个文件不能超过 {size}MB',
          },
          { size: MAX_UPLOAD_MB },
        ),
      );
      return AntdUpload.LIST_IGNORE;
    }
    rawFiles.current.set(file.uid, file as unknown as File);
    return true;
  };

  const handleRequest: UploadProps['customRequest'] = async (options) => {
    const raw = options.file as File;
    try {
      const res = await uploadFile(raw, {
        onUploadProgress: (event: ProgressEvent) => {
          if (!event?.total) return;
          options.onProgress?.({
            percent: Math.round((event.loaded / event.total) * 100),
          });
        },
      });
      if (res?.success && res.data?.id !== undefined) {
        ownFileIds.current.add(String(res.data.id));
        options.onSuccess?.(res.data as any, raw as any);
      } else {
        message.error(
          intl.formatMessage({
            id: 'components.upload.failed',
            defaultMessage: '有文件上传失败，请移除后重新上传',
          }),
        );
        options.onError?.(new Error('UPLOAD_FAILED'));
      }
    } catch (error) {
      // 网络 / 业务错误已由全局 requestErrorConfig 提示，这里只把文件标红
      options.onError?.(error as Error);
    }
  };

  /** 移除：先清服务端临时附件，再让 antd 从列表里删（onChange 会写回表单值） */
  const handleRemove: UploadProps['onRemove'] = async (file) => {
    const id = readFileId(file);
    if (id && ownFileIds.current.delete(id)) {
      try {
        await deleteFile(id);
      } catch {
        // 删不掉不影响表单，后端有临时文件清理任务兜底
      }
    }
    rawFiles.current.delete(String(file.uid));
    return true;
  };

  const handleChange: UploadProps['onChange'] = (info) => {
    onChange?.(info.fileList.map((file, index) => toFormFile(file, index)));
  };

  if (isReadPretty) {
    if (files.length === 0) return <>-</>;
    return (
      <>
        <ul className={styles.readList}>
          {files.map((file) => {
            const clickable = Boolean(file.id || file.url);
            const content = file.name || file.url;
            return (
              <li key={file.uid} className={styles.readItem}>
                {clickable ? (
                  // 点击弹预览框；浏览器渲染不了的（Office / 压缩包）直接下载
                  <Typography.Link
                    className={styles.readName}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      openPreview({
                        name: file.name,
                        fileId: file.id,
                        url: file.url,
                        size: file.size,
                        contentType: file.contentType,
                        ext: file.ext,
                      })
                    }
                  >
                    {content}
                  </Typography.Link>
                ) : (
                  <span className={styles.readName}>{content}</span>
                )}
                {typeof file.size === 'number' && (
                  <span className={styles.readSize}>
                    {formatSize(file.size)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <FilePreview file={previewFile} onClose={closePreview} />
      </>
    );
  }

  // 设计器给 Upload 存的默认文案是英文的 `Upload`，直接渲染会混一句英文进界面，
  // 这里把它当「没填」处理，回落到当前语言的默认文案
  const text =
    (textContent && textContent.trim() !== 'Upload' ? textContent : '') ||
    intl.formatMessage({
      id: 'components.upload.text',
      defaultMessage: '点击上传',
    });

  const trigger =
    listType === 'picture-card' || listType === 'picture-circle' ? (
      <div>
        <PlusOutlined />
        <div style={{ marginTop: 8 }}>{text}</div>
      </div>
    ) : (
      <Button icon={<UploadOutlined />} disabled={disabled}>
        {text}
      </Button>
    );

  const uploadProps: UploadProps = {
    // 走自定义上传，不让 antd 自己发请求（设计器里的 action / headers 一律忽略）
    customRequest: handleRequest,
    beforeUpload: handleBeforeUpload,
    onChange: handleChange,
    onRemove: handleRemove,
    fileList: files.map((file) => ({
      ...file,
      // 只是给 picture 列表出缩略图，不写进表单值
      originFileObj: rawFiles.current.get(file.uid) as any,
    })),
    accept,
    maxCount,
    listType,
    multiple,
    directory,
    openFileDialogOnClick,
    showUploadList,
    disabled,
  };

  if (dragger) {
    return (
      <AntdUpload.Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">{text}</p>
      </AntdUpload.Dragger>
    );
  }

  return <AntdUpload {...uploadProps}>{trigger}</AntdUpload>;
};

/**
 * 注册给 SchemaField 的 `Upload`。
 *
 * `mapProps({ value: 'fileList' })` 与 formily 官方 Upload 一致：字段值 ↔ antd 的 fileList，
 * 组件里 `onChange(next)` 直接写回字段值。`Upload.Dragger` 靠组件对象上的子属性解析
 * （与 `Input.TextArea` 同一套规则），所以挂成静态属性即可。
 */
const UploadField = connect(UploadInner, mapProps({ value: 'fileList' }));

const UploadDragger = connect(
  (props: UploadFieldProps) => <UploadInner {...props} dragger />,
  mapProps({ value: 'fileList' }),
);

export const Upload = Object.assign(UploadField, { Dragger: UploadDragger });

/**
 * 提交表单时用 `collectUploadFileIds(form.values)` 收集本组件上传的附件 id，
 * 放进请求的 `extAttachmentIds`，后端才会把文件绑到实例 / 任务上。
 * 只存在 `variables` 里的文件引用不会自动绑定，会被临时附件清理任务删掉。
 */
export { collectUploadFileIds, readUploadFileId } from './uploadValue';

export default Upload;
