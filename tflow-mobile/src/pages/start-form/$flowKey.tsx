/**
 * 发起流程 · 填单页
 *
 * 结构照设计稿 start-form.html，逻辑照 Web 端 `admin/start` 的 StartProcessDrawer：
 *   - 表单来自「流程启动表单」的 schema（GET /runtime/process/:flowKey/start-form）
 *   - 提交走 POST /runtime/process/start，带 flowDefinitionId + flowVersionId + formId
 *   - 备注（start_remark）与附件（attachmentIds）都不走表单字段，单独提交
 *
 * 没有配置启动表单的流程，直接显示「无需填写，点击提交即可发起」。
 */

import { history, useParams } from '@@/exports';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog, DotLoading, Empty } from 'antd-mobile';
import { type ChangeEvent, Fragment, useMemo, useRef, useState } from 'react';
import { BackIcon, CloseIcon, FileIcon, PlusIcon } from '@/components/icons';
import MobileForm from '@/components/MobileForm';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import {
  getProcessStartForm,
  startProcess,
  uploadFile,
} from '@/services/runtime';
import type { FileInfo } from '@/services/types';
import {
  collectUploadIds,
  fieldsOf,
  getValueByPath,
  isEmptyValue,
  requiredPathsOf,
  type SchemaField,
  setValueByPath,
} from '@/utils/schema';
import { formatFileSize } from '@/utils/task';
import styles from './start-form.module.css';

/** 备注上限，与 Web 端发起抽屉一致 */
const REMARK_MAX = 200;
/** 独立附件上限，与审批页一致 */
const MAX_ATTACHMENTS = 5;

export default function StartFormPage() {
  const ready = useAuthGuard();
  const { flowKey = '' } = useParams<{ flowKey: string }>();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<Record<string, unknown>>({});
  const [remark, setRemark] = useState('');
  const [attachments, setAttachments] = useState<FileInfo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [notice, setNotice] = useState('');
  const [started, setStarted] = useState(false);

  const {
    data: form,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['start-form', flowKey],
    queryFn: () => getProcessStartForm(flowKey),
    enabled: ready && Boolean(flowKey),
    staleTime: 5 * 60_000,
  });

  const fields = useMemo(() => fieldsOf(form?.formSchema), [form?.formSchema]);
  /** 普通字段（含上传），数组明细单独成卡 */
  const scalarFields = fields.filter((field) => field.component !== 'array');
  const arrayFields = fields.filter((field) => field.component === 'array');
  /** 表单里的上传字段：有的话就不额外给「添加附件」，避免两处上传重复 */
  const hasUploadField = fields.some((field) => field.component === 'upload');

  const mutation = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('流程信息还没加载好');
      const variables: Record<string, unknown> = { ...values };
      // 明细数组里空行（用户加了行又没填）直接提交没意义，剔掉
      arrayFields.forEach((field) => {
        const list = getValueByPath(variables, field.path);
        if (!Array.isArray(list)) return;
        setValueByPath(
          variables,
          field.path,
          list.filter((item) => {
            if (!item || typeof item !== 'object') return false;
            return Object.values(item as Record<string, unknown>).some(
              (value) => !isEmptyValue(value),
            );
          }),
        );
      });

      return startProcess({
        flowDefinitionId: form.flowDefinitionId,
        flowVersionId: form.flowVersionId,
        formId: form.formId ?? null,
        variables: fields.length > 0 ? variables : null,
        attachmentIds: attachments.length
          ? attachments.map((file) => Number(file.id))
          : undefined,
        extAttachmentIds: collectUploadIds(
          fields.filter((field) => field.component === 'upload'),
          variables,
        ),
        remark: remark.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['startable'] });
      setStarted(true);
    },
    onError: (error: Error) => {
      setNotice(error.message || '发起失败，请重试');
    },
  });

  const setFieldValue = (path: string, value: unknown) => {
    // setValueByPath 返回的是新对象，必须用它替换整个 values（丢掉返回值就等于没改）
    setValues((previous) => setValueByPath(previous, path, value));
  };

  const handleSubmit = () => {
    if (mutation.isPending) return;
    const required = requiredPathsOf(fields);
    const missing = required.filter((path) =>
      isEmptyValue(getValueByPath(values, path)),
    );
    if (missing.length > 0) {
      setShowErrors(true);
      setNotice('请先填写必填项');
      return;
    }
    mutation.mutate();
  };

  const handlePickFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;
    if (attachments.length + picked.length > MAX_ATTACHMENTS) {
      setNotice(`最多添加 ${MAX_ATTACHMENTS} 个附件`);
      return;
    }
    setUploading(true);
    try {
      const uploaded: FileInfo[] = [];
      for (const file of picked) {
        uploaded.push(await uploadFile(file));
      }
      setAttachments((previous) => [...previous, ...uploaded]);
    } catch (error) {
      setNotice((error as Error).message || '附件上传失败');
    } finally {
      setUploading(false);
    }
  };

  if (!ready) return null;

  const renderCard = (
    title: string,
    extra: string,
    children: React.ReactNode,
  ) => (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardTitle}>{title}</span>
        {extra && <span className={styles.cardExtra}>{extra}</span>}
      </div>
      <div className={styles.cardBody}>{children}</div>
    </section>
  );

  return (
    <div className={styles.page}>
      <header className={styles.navbar}>
        <button
          type="button"
          className={styles.navButton}
          aria-label="返回"
          onClick={() => history.back()}
        >
          <BackIcon size={22} />
        </button>
        <div className={styles.navMain}>
          <span className={styles.navTitle}>
            {form?.formName?.trim() || form?.flowName || '发起流程'}
          </span>
          {form?.versionName && (
            <span className={styles.navSub}>{form.versionName}</span>
          )}
        </div>
        <span className={styles.navSide} />
      </header>

      <div className={styles.body}>
        {isLoading ? (
          <div className={styles.loading}>
            <DotLoading color="primary" />
          </div>
        ) : isError ? (
          <Empty
            className={styles.empty}
            description={(error as Error)?.message || '流程信息加载失败'}
          />
        ) : (
          <>
            {fields.length === 0 ? (
              <div className={styles.tip}>
                该流程没有需要填写的表单，点击下方「提交」即可发起。
              </div>
            ) : (
              <>
                {scalarFields.length > 0 &&
                  renderCard(
                    '基本信息',
                    '',
                    <MobileForm
                      fields={scalarFields}
                      values={values}
                      onChange={setFieldValue}
                      showErrors={showErrors}
                      onNotice={setNotice}
                    />,
                  )}

                {arrayFields.map((field) => (
                  <Fragment key={field.path}>
                    {renderCard(
                      field.label,
                      field.required ? '必填' : '',
                      <SingleArrayForm
                        field={field}
                        values={values}
                        onChange={setFieldValue}
                        showErrors={showErrors}
                        onNotice={setNotice}
                      />,
                    )}
                  </Fragment>
                ))}
              </>
            )}

            {renderCard(
              '备注',
              '选填',
              <textarea
                className={styles.remark}
                value={remark}
                maxLength={REMARK_MAX}
                placeholder="补充说明（选填），会随申请一起提交"
                onChange={(event) => setRemark(event.target.value)}
              />,
            )}

            {!hasUploadField &&
              renderCard(
                '附件',
                `选填 · 最多 ${MAX_ATTACHMENTS} 个`,
                <div>
                  <div className={styles.files}>
                    {attachments.map((file) => (
                      <div className={styles.fileRow} key={String(file.id)}>
                        <span className={styles.fileIcon}>
                          <FileIcon size={15} />
                        </span>
                        <span className={styles.fileMain}>
                          <span className={styles.fileName}>{file.name}</span>
                          <span className={styles.fileMeta}>
                            {formatFileSize(file.size) || '未知大小'}
                          </span>
                        </span>
                        <button
                          type="button"
                          className={styles.fileRemove}
                          aria-label={`移除 ${file.name}`}
                          onClick={() =>
                            setAttachments((previous) =>
                              previous.filter((item) => item.id !== file.id),
                            )
                          }
                        >
                          <CloseIcon size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    hidden
                    onChange={handlePickFiles}
                  />
                  <button
                    type="button"
                    className={styles.addFile}
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <PlusIcon size={14} />
                    {uploading ? '上传中…' : '添加附件'}
                  </button>
                </div>,
              )}
          </>
        )}
      </div>

      <div className={styles.actionbar}>
        <button
          type="button"
          className={styles.submit}
          disabled={mutation.isPending || isLoading || isError}
          onClick={handleSubmit}
        >
          {mutation.isPending ? '提交中…' : '提交'}
        </button>
      </div>

      <Dialog
        visible={Boolean(notice)}
        content={notice}
        closeOnAction
        onClose={() => setNotice('')}
        actions={[{ key: 'ok', text: '知道了', bold: true }]}
      />

      <Dialog
        visible={started}
        title="流程已发起"
        content="可以在「待办 · 我发起的」里查看进度"
        closeOnAction
        onClose={() => setStarted(false)}
        actions={[
          { key: 'stay', text: '继续发起' },
          {
            key: 'view',
            text: '查看进度',
            bold: true,
          },
        ]}
        onAction={(action) => {
          setStarted(false);
          if (action.key === 'view') history.replace('/todo?type=started');
        }}
      />
    </div>
  );
}

/**
 * 单个数组字段的表单。
 *
 * MobileForm 一次渲染整张表单，而明细字段要单独成卡，
 * 所以这里把「一个 array 字段」包成只含该字段的 fields 传进去。
 */
function SingleArrayForm({
  field,
  values,
  onChange,
  showErrors,
  onNotice,
}: {
  field: SchemaField;
  values: Record<string, unknown>;
  onChange: (path: string, value: unknown) => void;
  showErrors: boolean;
  onNotice?: (message: string) => void;
}) {
  return (
    <MobileForm
      fields={[field]}
      values={values}
      onChange={onChange}
      showErrors={showErrors}
      onNotice={onNotice}
      // 卡片标题已经写了字段名，行内再标一次就是重复
      hideLabel
    />
  );
}
