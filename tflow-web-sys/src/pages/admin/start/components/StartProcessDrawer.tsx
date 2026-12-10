import {
  FullscreenExitOutlined,
  FullscreenOutlined,
  PlusOutlined,
  SendOutlined,
} from '@ant-design/icons';
import type { IFormLayoutProps } from '@formily/antd-v5';
import type { Form as FormInstance } from '@formily/core';
import type { ISchema } from '@formily/react';
import { history, useIntl } from '@umijs/max';
import {
  App,
  Button,
  Divider,
  Drawer,
  Empty,
  Flex,
  Input,
  Space,
  Spin,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import FormilyForm from '@/components/FormilySchema';
import { collectUploadFileIds } from '@/components/FormilySchema/uploadValue';
import { getFlowVersion } from '@/services/flow/flows';
import { getForm } from '@/services/form/forms';
import {
  deleteFile,
  startProcess,
  uploadFile,
} from '@/services/runtime/runtime';

/** 单个附件大小上限（MB），与审批页附件一致 */
const MAX_ATTACHMENT_MB = 20;

/** 设计器产出的 schema 结构：{ form: 表单布局属性, schema: ISchema } */
type DesignSchema = {
  form?: Partial<IFormLayoutProps>;
  schema?: ISchema;
};

/** 初始表单（版本 → 初始表单 → 表单记录 → schema） */
type InitialForm = {
  formId: number;
  name: string;
  schema: ISchema;
  formProps?: Partial<IFormLayoutProps>;
};

/**
 * 发起流程抽屉 —— 按「流程版本的初始表单」渲染填单表单。
 *
 * 表单来源：已部署版本（deployedVersionId）的 initialFormId → 表单记录 → formSchema，
 * schema 是表单设计器产出的 formily 结构，用 formily 渲染。
 */
const StartProcessDrawer: React.FC<{
  /** 当前发起的流程；null 表示抽屉关闭 */
  record: Runtime.StartableProcess | null;
  onClose: () => void;
}> = ({ record, onClose }) => {
  const intl = useIntl();
  const { message } = App.useApp();

  const [initialForm, setInitialForm] = useState<InitialForm | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  /** 版本没配初始表单（此时跳过表单直接发起） */
  const [withoutInitialForm, setWithoutInitialForm] = useState(false);
  /** 初始表单加载失败 */
  const [loadFailed, setLoadFailed] = useState(false);
  /** formily 表单实例（「发送」按钮在抽屉头部，需要拿到实例才能触发提交） */
  const formRef = useRef<FormInstance | null>(null);
  /** 本次发起的附件（先上传拿 id，点「发送」时才随发起一起提交） */
  const [attachments, setAttachments] = useState<
    Runtime.ProcessAttachmentItem[]
  >([]);
  const [uploading, setUploading] = useState(false);
  /** 发起备注（选填）—— 随发起一起提交，落进流程变量 `start_remark` */
  const [remark, setRemark] = useState('');

  // 打开抽屉时按「版本 → 初始表单 → 表单记录」加载要渲染的表单
  useEffect(() => {
    if (!record) {
      setInitialForm(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setInitialForm(null);
    setWithoutInitialForm(false);
    setLoadFailed(false);
    setFullscreen(false);
    // 换流程 / 重开抽屉：上一单的附件草稿不能带过来
    setAttachments([]);
    setUploading(false);
    setRemark('');

    (async () => {
      try {
        const versionRes = await getFlowVersion(record.deployedVersionId);
        const initialFormId = versionRes?.data?.initialFormId ?? null;
        // 版本没配初始表单 —— 直接发起，不渲染表单
        if (!initialFormId) {
          if (!cancelled) setWithoutInitialForm(true);
          return;
        }

        const formRes = await getForm(initialFormId);
        const parsed: DesignSchema | undefined = formRes?.data?.formSchema
          ? (JSON.parse(formRes.data.formSchema) as DesignSchema)
          : undefined;
        if (cancelled) return;
        setInitialForm({
          formId: initialFormId,
          name: formRes?.data?.name ?? '',
          schema: parsed?.schema ?? {},
          formProps: parsed?.form,
        });
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setLoadFailed(true);
          message.error(
            intl.formatMessage({
              id: 'pages.admin.start.formLoadFailed',
              defaultMessage: '表单加载失败',
            }),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [record]);

  /** 上传发起附件：先入草稿，点「发送」时才随发起一起生效 */
  const handleUpload = async (file: File) => {
    if (file.size > MAX_ATTACHMENT_MB * 1024 * 1024) {
      message.error(
        intl.formatMessage(
          {
            id: 'pages.admin.start.attachmentTooLarge',
            defaultMessage: '单个文件不能超过 {size}MB',
          },
          { size: MAX_ATTACHMENT_MB },
        ),
      );
      return;
    }

    setUploading(true);
    try {
      const res = await uploadFile(file);
      if (res?.success && res.data?.id !== undefined) {
        setAttachments((prev) => [
          ...prev,
          {
            id: String(res.data?.id),
            name: res.data?.name || file.name,
            size: res.data?.size ?? file.size,
            category: 'start',
            status: 'draft',
          },
        ]);
        message.success(
          intl.formatMessage({
            id: 'pages.admin.start.attachmentAdded',
            defaultMessage: '已添加，发起后生效',
          }),
        );
      } else {
        message.error(
          intl.formatMessage({
            id: 'pages.admin.start.attachmentUploadFailed',
            defaultMessage: '上传失败，请重试',
          }),
        );
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    } finally {
      setUploading(false);
    }
  };

  /** 移除附件：清掉服务端的临时附件，避免留下孤儿文件 */
  const handleRemoveAttachment = async (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteFile(id);
    } catch {
      // 删不掉不影响页面（后端有临时附件清理任务兜底）
    }
  };

  /** 创建流程实例 */
  const doStart = async (
    formId: number | null,
    variables: Record<string, unknown> | null,
  ) => {
    if (!record) return;
    try {
      const res = await startProcess({
        flowDefinitionId: record.id,
        flowVersionId: record.deployedVersionId,
        formId,
        variables,
        // 「+ 添加附件」传的附件
        attachmentIds: attachments.map((item) => Number(item.id)),
        // 表单里 Upload 字段上传的文件：独立回传，后端一并绑到实例上，
        // 不然它们只算临时附件，会被清理任务删掉
        extAttachmentIds: collectUploadFileIds(variables),
        // 备注：后端以 `start_remark` 写进流程变量
        remark: remark.trim() || undefined,
      });
      if (res?.success && res.data) {
        message.success(
          intl.formatMessage({
            id: 'pages.admin.start.startSuccess',
            defaultMessage: '流程已发起',
          }),
        );
        onClose();
        history.push(
          `/process/instance?instanceId=${encodeURIComponent(res.data.id)}`,
        );
        return;
      }
      message.error(
        intl.formatMessage({
          id: 'pages.admin.start.startFailed',
          defaultMessage: '发起失败，请重试',
        }),
      );
    } catch (e) {
      console.error(e);
      message.error(
        intl.formatMessage({
          id: 'pages.admin.start.startFailed',
          defaultMessage: '发起失败，请重试',
        }),
      );
    }
  };

  /** 发送：先跑表单校验，通过后发起流程 */
  const handleSend = async () => {
    const form = formRef.current;
    // 没配初始表单就没有 form 实例可校验，空跑一次也没意义（按钮此时本就是禁用的）
    if (!form && !withoutInitialForm) return;

    // 转圈必须放在两个分支之外：跳过表单的那条路同样是一个网络请求，
    // 请求在飞的期间按钮要是可点，连点几下就会发起出好几个实例
    setSubmitting(true);
    try {
      if (!form) {
        // 版本没配初始表单 —— 跳过表单校验直接发起
        await doStart(null, null);
        return;
      }
      await form.submit(async (values) => {
        await doStart(
          initialForm?.formId ?? null,
          values as Record<string, unknown>,
        );
      });
    } catch {
      // 校验不通过 —— 字段上已有红色报错，这里不再重复弹提示
    } finally {
      setSubmitting(false);
    }
  };

  /** 表单还没加载好 / 加载失败时不允许发送 */
  const canSend =
    !loading && !loadFailed && (!!initialForm || withoutInitialForm);

  return (
    <Drawer
      title={initialForm?.name || record?.name || ''}
      open={!!record}
      onClose={onClose}
      size={fullscreen ? '100%' : 720}
      destroyOnHidden
      extra={
        <Space>
          <Button
            type="primary"
            color="green"
            icon={<SendOutlined />}
            loading={submitting}
            disabled={!canSend}
            onClick={handleSend}
          >
            {intl.formatMessage({
              id: 'pages.admin.start.send',
              defaultMessage: '发送',
            })}
          </Button>
          <Tooltip
            title={intl.formatMessage(
              fullscreen
                ? {
                    id: 'pages.admin.start.exitFullscreen',
                    defaultMessage: '退出全屏',
                  }
                : {
                    id: 'pages.admin.start.fullscreen',
                    defaultMessage: '全屏',
                  },
            )}
          >
            <Button
              type="text"
              icon={
                fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />
              }
              onClick={() => setFullscreen((v) => !v)}
            />
          </Tooltip>
        </Space>
      }
    >
      {loading ? (
        <div className="py-16 text-center">
          <Spin />
        </div>
      ) : initialForm ? (
        <FormilyForm
          key={initialForm.formId}
          ref={formRef}
          schema={initialForm.schema}
          formProps={initialForm.formProps}
        />
      ) : (
        <Empty
          description={intl.formatMessage(
            loadFailed
              ? {
                  id: 'pages.admin.start.formLoadFailed',
                  defaultMessage: '表单加载失败',
                }
              : {
                  id: 'pages.admin.start.noInitialForm',
                  defaultMessage: '该流程版本未配置初始表单，将直接发起流程',
                },
          )}
        />
      )}

      {/* 备注 / 附件：都不走表单字段，独立随发起一起提交 */}
      {!loading && (
        <div>
          <Divider style={{ margin: '20px 0 12px' }} />

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, marginBottom: 8 }}>
              {intl.formatMessage({
                id: 'pages.admin.start.remark',
                defaultMessage: '备注',
              })}
            </div>
            <Input.TextArea
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
              placeholder={intl.formatMessage({
                id: 'pages.admin.start.remarkPlaceholder',
                defaultMessage: '请输入备注（选填）',
              })}
              rows={4}
              maxLength={200}
              showCount
            />
          </div>

          <Flex align="center" gap={8} wrap>
            <span style={{ fontSize: 13 }}>
              {intl.formatMessage({
                id: 'pages.admin.start.attachments',
                defaultMessage: '附件',
              })}
            </span>
            <Upload
              showUploadList={false}
              multiple={false}
              beforeUpload={(file) => {
                handleUpload(file as unknown as File);
                return Upload.LIST_IGNORE;
              }}
            >
              <Button
                size="small"
                icon={<PlusOutlined />}
                loading={uploading}
                disabled={loadFailed}
              >
                {intl.formatMessage({
                  id: 'pages.admin.start.addAttachment',
                  defaultMessage: '添加附件',
                })}
              </Button>
            </Upload>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {intl.formatMessage({
                id: 'pages.admin.start.attachmentHint',
                defaultMessage: '随本次申请一起提交',
              })}
            </Typography.Text>
          </Flex>

          {attachments.map((item) => (
            <Flex
              key={item.id}
              align="center"
              justify="space-between"
              gap={8}
              style={{
                marginTop: 8,
                fontSize: 12,
                borderBottom: '1px solid rgba(5, 5, 5, 0.06)',
                paddingBottom: 6,
              }}
            >
              <span
                style={{
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.name}
              </span>
              <Flex align="center" gap={8} style={{ flex: '0 0 auto' }}>
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  {intl.formatMessage({
                    id: 'pages.admin.start.attachmentDraft',
                    defaultMessage: '待提交',
                  })}
                </Typography.Text>
                <Typography.Link
                  onClick={() => handleRemoveAttachment(item.id)}
                >
                  {intl.formatMessage({
                    id: 'pages.admin.start.attachmentRemove',
                    defaultMessage: '移除',
                  })}
                </Typography.Link>
              </Flex>
            </Flex>
          ))}
        </div>
      )}
    </Drawer>
  );
};

export default StartProcessDrawer;
