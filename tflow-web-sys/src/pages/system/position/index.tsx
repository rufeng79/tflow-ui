import {
  DownloadOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormDigit,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Popconfirm } from 'antd';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import {
  createPosition,
  deletePosition,
  downloadPositionImportTemplate,
  exportPositions,
  importPositions,
  listPositions,
  updatePosition,
} from '@/services/system/positions';
import ImportExcelModal from '../components/ImportExcelModal';
import { formatDateTime } from '../utils';

/**
 * 职务管理 —— 职务是扁平字典：只有名称 / 编码 / 描述。
 *
 * 「部门 + 职务」的组合在「岗位管理」里维护，用户挂的是岗位。
 */
const Position: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Sys.Position | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 「批量导入职务」弹窗 */
  const [importOpen, setImportOpen] = useState(false);

  const handleDelete = async (id: number) => {
    const res = await deletePosition(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.system.common.deleteSuccess',
          defaultMessage: '删除成功',
        }),
      );
      actionRef.current?.reload();
    }
  };

  /** 导出职务（后端生成 xlsx，列与导入模板一致） */
  const handleExport = async () => {
    try {
      const blob = await exportPositions();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `positions-${dayjs().format('YYYYMMDD')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: 'pages.system.position.exportSuccess',
          defaultMessage: '导出成功',
        }),
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const columns: ProColumns<Sys.Position>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.posName',
        defaultMessage: '职务名称',
      }),
      dataIndex: 'posName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.posCode',
        defaultMessage: '职务编码',
      }),
      dataIndex: 'posCode',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.posLevel',
        defaultMessage: '职务等级',
      }),
      dataIndex: 'posLevel',
      width: 100,
      search: false,
      // 后端已按等级升序返回，这里只做展示，不再排序
      render: (_, record) => record.posLevel ?? 100,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.posLevelName',
        defaultMessage: '职务等级名称',
      }),
      dataIndex: 'posLevelName',
      width: 160,
      search: false,
      render: (_, record) => record.posLevelName || '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.description',
        defaultMessage: '描述',
      }),
      dataIndex: 'description',
      search: false,
      ellipsis: true,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.position.createTime',
        defaultMessage: '创建时间',
      }),
      dataIndex: 'createTime',
      search: false,
      width: 180,
      render: (_, record) => formatDateTime(record.createTime),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 160,
      render: (_, record) => [
        <Access key="edit" accessible={access.canPositionBtnUpdate}>
          <a
            onClick={() => {
              setEditing(record);
              setEditOpen(true);
            }}
          >
            {intl.formatMessage({
              id: 'pages.system.common.edit',
              defaultMessage: '编辑',
            })}
          </a>
        </Access>,
        <Access key="delete" accessible={access.canPositionBtnDelete}>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.common.deleteConfirm',
              defaultMessage: '确认删除？',
            })}
            onConfirm={() => handleDelete(record.id)}
          >
            <a style={{ color: '#ff4d4f' }}>
              {intl.formatMessage({
                id: 'pages.system.common.delete',
                defaultMessage: '删除',
              })}
            </a>
          </Popconfirm>
        </Access>,
      ],
    },
  ];

  /** 新建 / 编辑共用的表单字段 */
  const formItems = (
    <>
      <ProFormText
        name="posName"
        label={intl.formatMessage({
          id: 'pages.system.position.posName',
          defaultMessage: '职务名称',
        })}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="posCode"
        label={intl.formatMessage({
          id: 'pages.system.position.posCode',
          defaultMessage: '职务编码',
        })}
        rules={[{ required: true }]}
      />
      <ProFormDigit
        name="posLevel"
        label={intl.formatMessage({
          id: 'pages.system.position.posLevel',
          defaultMessage: '职务等级',
        })}
        min={0}
        max={9999}
        initialValue={100}
        fieldProps={{ precision: 0 }}
        extra={intl.formatMessage({
          id: 'pages.system.position.posLevelHint',
          defaultMessage: '数字越小等级越高，列表按等级升序展示',
        })}
      />
      <ProFormText
        name="posLevelName"
        label={intl.formatMessage({
          id: 'pages.system.position.posLevelName',
          defaultMessage: '职务等级名称',
        })}
        fieldProps={{ maxLength: 50 }}
        extra={intl.formatMessage({
          id: 'pages.system.position.posLevelNameHint',
          defaultMessage:
            '同一等级的职务共用一个名称（如 1 = 董事长级）；重复等级取其中最大值展示',
        })}
      />
      <ProFormTextArea
        name="description"
        label={intl.formatMessage({
          id: 'pages.system.position.description',
          defaultMessage: '描述',
        })}
        fieldProps={{ rows: 2 }}
      />
    </>
  );

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage
            id="menu.system.position"
            defaultMessage="职务管理"
          />
        ),
      }}
    >
      <ProTable<Sys.Position>
        headerTitle={intl.formatMessage({
          id: 'pages.system.position.title',
          defaultMessage: '职务列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const res = await listPositions({
            page: params.current,
            size: params.pageSize,
            posName: params.posName,
            posCode: params.posCode,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canPositionBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.position.add',
                defaultMessage: '新增职务',
              })}
            </Button>
          </Access>,
          <Access key="import" accessible={access.canPositionBtnImport}>
            <Button
              icon={<UploadOutlined />}
              onClick={() => setImportOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.position.import',
                defaultMessage: '导入',
              })}
            </Button>
          </Access>,
          <Access key="export" accessible={access.canPositionBtnExport}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              {intl.formatMessage({
                id: 'pages.system.position.export',
                defaultMessage: '导出',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.position.add',
          defaultMessage: '新增职务',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createPosition({
            posName: values.posName as string,
            posCode: values.posCode as string,
            posLevel: (values.posLevel as number | null) ?? undefined,
            posLevelName:
              (values.posLevelName as string | undefined) || undefined,
            description: values.description as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        {formItems}
      </ModalForm>

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.position.edit',
          defaultMessage: '编辑职务',
        })}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditing(undefined);
        }}
        initialValues={editing}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!editing) return false;
          const res = await updatePosition(editing.id, {
            posName: values.posName as string,
            posCode: values.posCode as string,
            posLevel: (values.posLevel as number | null) ?? undefined,
            posLevelName:
              (values.posLevelName as string | undefined) || undefined,
            description: values.description as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        {formItems}
      </ModalForm>

      <ImportExcelModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={() => actionRef.current?.reload()}
        title={intl.formatMessage({
          id: 'pages.system.position.importTitle',
          defaultMessage: '批量导入职务',
        })}
        templateFileName="positions-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: 'pages.system.position.posCode',
          defaultMessage: '职务编码',
        })}
        formatHint={intl.formatMessage({
          id: 'pages.system.position.importFormatHint',
          defaultMessage:
            '列顺序：职务名称 | 职务编码 | 职务等级 | 职务等级名称 | 描述。',
        })}
        upload={importPositions}
        downloadTemplate={downloadPositionImportTemplate}
      />
    </PageContainer>
  );
};

export default Position;
