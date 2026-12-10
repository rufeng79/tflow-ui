/**
 * 批量导入（Excel）弹窗 —— 部门 / 职务 / 用户 / 菜单四个模块共用。
 *
 * 前端不做解析与校验：上传后立刻把整个 .xlsx 通过 FormData 推给
 * `POST /api/sys-server/{资源}/import`，由后端完成解析、校验、批写入，
 * 再把 `{ imported, skipped, overwritten, failed[] }` 返回来展示。
 */
import { CloudUploadOutlined, DownloadOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Modal,
  Space,
  Statistic,
  Table,
  Upload,
  type UploadProps,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useState } from 'react';
import type {
  ImportFailure,
  ImportResult,
} from '@/services/system/importExport';

type Phase = 'idle' | 'submitting' | 'result';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 导入成功后由页面刷新自己的数据 */
  onSuccess: () => void;
  /** 弹窗标题 */
  title: React.ReactNode;
  /** 模板文件名，如 depts-import-template.xlsx */
  templateFileName: string;
  /** 列顺序 / 填写规则提示 */
  formatHint: React.ReactNode;
  /** 失败明细第二列的表头（部门编码 / 职务编码 / 用户名 / 权限标识） */
  codeLabel: React.ReactNode;
  /** 上传并导入 */
  upload: (payload: {
    file: File;
    overwriteExisting: boolean;
  }) => Promise<{ success: boolean; data?: ImportResult }>;
  /** 下载导入模板 */
  downloadTemplate: () => Promise<Blob>;
};

const ImportExcelModal: React.FC<Props> = ({
  open,
  onOpenChange,
  onSuccess,
  title,
  templateFileName,
  formatHint,
  codeLabel,
  upload,
  downloadTemplate,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();

  const [phase, setPhase] = useState<Phase>('idle');
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  const reset = () => {
    setPhase('idle');
    setOverwriteExisting(false);
    setImportResult(null);
    setErrorMessage(null);
    setFilename(null);
  };

  const handleClose = () => {
    onOpenChange(false);
    window.setTimeout(reset, 300);
  };

  const handleBeforeUpload: UploadProps['beforeUpload'] = async (file) => {
    if (!(file instanceof File)) return false;
    setFilename(file.name);
    setErrorMessage(null);
    setImportResult(null);
    setPhase('submitting');
    try {
      const res = await upload({ file, overwriteExisting });
      if (res?.success) {
        setImportResult(res.data ?? null);
        setPhase('result');
        onSuccess();
        if ((res.data?.imported ?? 0) > 0 || (res.data?.overwritten ?? 0) > 0) {
          message.success(
            intl.formatMessage({
              id: 'pages.system.import.success',
              defaultMessage: '导入完成',
            }),
          );
        } else {
          message.warning(
            intl.formatMessage({
              id: 'pages.system.import.partialSuccess',
              defaultMessage: '导入未产生任何新数据',
            }),
          );
        }
      } else {
        const msg =
          res && 'errorMessage' in res
            ? String((res as { errorMessage: string }).errorMessage)
            : intl.formatMessage({
                id: 'pages.system.import.failed',
                defaultMessage: '导入失败',
              });
        setErrorMessage(msg);
        setPhase('idle');
      }
    } catch (e) {
      // 全局 errorHandler 已经弹过 toast，这里只在弹窗里补充说明
      setErrorMessage(
        (e as Error)?.message ??
          intl.formatMessage({
            id: 'pages.system.import.failed',
            defaultMessage: '导入失败',
          }),
      );
      setPhase('idle');
    }
    return false;
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await downloadTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = templateFileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      message.error(
        (e as Error).message ??
          intl.formatMessage({
            id: 'pages.system.import.templateDownloadFailed',
            defaultMessage: '模板下载失败',
          }),
      );
    }
  };

  const failedColumns: ColumnsType<ImportFailure> = [
    {
      title: intl.formatMessage({
        id: 'pages.system.import.excelRow',
        defaultMessage: 'Excel 行号',
      }),
      dataIndex: 'row',
      width: 100,
    },
    {
      title: codeLabel,
      dataIndex: 'code',
      width: 220,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.import.reason',
        defaultMessage: '原因',
      }),
      dataIndex: 'reason',
    },
  ];

  const showUploader = phase !== 'result';
  const uploaderDisabled = phase === 'submitting';

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      width={760}
      destroyOnHidden
      title={title}
      footer={null}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {showUploader ? (
            <Upload.Dragger
              beforeUpload={handleBeforeUpload}
              maxCount={1}
              accept=".xlsx"
              showUploadList={false}
              disabled={uploaderDisabled}
              style={{ flex: 1 }}
            >
              <p className="ant-upload-drag-icon">
                <CloudUploadOutlined />
              </p>
              <p className="ant-upload-text">
                {intl.formatMessage({
                  id: 'pages.system.import.dropHint',
                  defaultMessage: '点击或拖拽 .xlsx 文件到此区域上传',
                })}
              </p>
              <p className="ant-upload-hint" style={{ color: '#999' }}>
                {filename
                  ? `${filename}`
                  : intl.formatMessage({
                      id: 'pages.system.import.description',
                      defaultMessage:
                        '仅支持通过模板生成的 Excel 文件，将整体提交给后端解析与入库',
                    })}
              </p>
            </Upload.Dragger>
          ) : (
            <div
              style={{
                flex: 1,
                padding: '12px 16px',
                background: '#fafafa',
                border: '1px dashed #d9d9d9',
                borderRadius: 4,
                color: '#666',
              }}
            >
              {filename}
            </div>
          )}
          <Button
            icon={<DownloadOutlined />}
            onClick={handleDownloadTemplate}
            disabled={uploaderDisabled}
          >
            <FormattedMessage
              id="pages.system.import.downloadTemplate"
              defaultMessage="下载模板"
            />
          </Button>
        </div>

        <Alert type="info" showIcon title={formatHint} />

        <Checkbox
          checked={overwriteExisting}
          onChange={(e) => setOverwriteExisting(e.target.checked)}
          disabled={uploaderDisabled}
        >
          {intl.formatMessage({
            id: 'pages.system.import.overwriteExisting',
            defaultMessage: '覆盖已存在的记录',
          })}
        </Checkbox>

        {errorMessage ? (
          <Alert type="error" showIcon title={errorMessage} />
        ) : null}

        {phase === 'result' && importResult ? (
          <>
            <Space size="large" wrap>
              <Statistic
                title={intl.formatMessage({
                  id: 'pages.system.import.imported',
                  defaultMessage: '已导入',
                })}
                value={importResult.imported}
                styles={{ content: { color: '#52c41a' } }}
              />
              <Statistic
                title={intl.formatMessage({
                  id: 'pages.system.import.skipped',
                  defaultMessage: '已跳过',
                })}
                value={importResult.skipped}
                styles={{ content: { color: '#faad14' } }}
              />
              <Statistic
                title={intl.formatMessage({
                  id: 'pages.system.import.overwritten',
                  defaultMessage: '已覆盖',
                })}
                value={importResult.overwritten}
                styles={{ content: { color: '#1677ff' } }}
              />
              <Statistic
                title={intl.formatMessage({
                  id: 'pages.system.import.failedCount',
                  defaultMessage: '失败',
                })}
                value={importResult.failed.length}
                styles={{ content: { color: '#ff4d4f' } }}
              />
            </Space>
            {importResult.failed.length > 0 ? (
              <Table
                size="small"
                rowKey={(r) => `${r.row}-${r.code}`}
                pagination={{ pageSize: 10 }}
                dataSource={importResult.failed}
                columns={failedColumns}
              />
            ) : null}
            <Space
              style={{ width: '100%', justifyContent: 'flex-end' }}
              size="middle"
            >
              <Button onClick={reset}>
                <FormattedMessage
                  id="pages.system.import.again"
                  defaultMessage="再导入一批"
                />
              </Button>
              <Button type="primary" onClick={handleClose}>
                <FormattedMessage
                  id="pages.system.import.done"
                  defaultMessage="完成"
                />
              </Button>
            </Space>
          </>
        ) : null}
      </Space>
    </Modal>
  );
};

export default ImportExcelModal;
