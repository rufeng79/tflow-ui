import { FormOutlined, PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import {
  Access,
  history,
  useAccess,
  useIntl,
  useLocation,
  useRequest,
} from '@umijs/max';
import { App, Button, Empty, Popconfirm, Tag } from 'antd';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import { getFlowDefinition, getFlowVersion } from '@/services/flow/flows';
import {
  createForm,
  deleteForm,
  listForms,
  updateForm,
} from '@/services/form/forms';
import './index.less';

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};

/** 表单 Key 规则：小写字母、数字、点、横线、下划线 */
const FORM_KEY_PATTERN = /^[a-z0-9._-]{1,50}$/;

type FormValues = {
  formKey: string;
  name: string;
  description?: string;
};

const Forms: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const location = useLocation();
  const actionRef = useRef<ActionType | undefined>(undefined);

  /** 从 URL query 读取流程 ID / 版本 ID */
  const params = new URLSearchParams(location.search);
  const flowId = params.get('flowId') ?? '';
  const versionId = params.get('versionId') ?? '';

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Form.FormItem | undefined>();

  /** 已部署/挂起的版本：禁用新建/编辑/删除，仅允许查看 */
  const { data: versionRes } = useRequest(
    () => getFlowVersion(Number(versionId)),
    { ready: !!versionId, refreshDeps: [versionId] },
  );
  const readOnly = versionRes?.status === 1 || versionRes?.status === 2;

  /** 流程主记录：标题栏展示流程名称 + 流程编码 */
  const { data: definitionRes } = useRequest(
    () => getFlowDefinition(Number(flowId)),
    { ready: !!flowId },
  );
  const flowName = definitionRes?.name ?? '';
  const flowKey = definitionRes?.flowKey ?? '';
  const flowVersion = versionRes?.version;

  const reload = () => actionRef.current?.reload();

  const handleDelete = async (id: number) => {
    const res = await deleteForm(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.forms.deleteSuccess',
          defaultMessage: '删除成功',
        }),
      );
      reload();
    }
  };

  if (!flowId || !versionId) {
    return (
      <PageContainer
        header={{
          title: intl.formatMessage({
            id: 'pages.admin.forms.title',
            defaultMessage: '表单管理',
          }),
        }}
      >
        <Empty
          description={intl.formatMessage({
            id: 'pages.admin.forms.missingContext',
            defaultMessage: '缺少流程上下文',
          })}
        />
      </PageContainer>
    );
  }

  const columns: ProColumns<Form.FormItem>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.forms.formKey',
        defaultMessage: '表单 Key',
      }),
      dataIndex: 'formKey',
      width: 180,
      render: (_, record) => <Tag color="blue">{record.formKey}</Tag>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.forms.formName',
        defaultMessage: '表单名称',
      }),
      dataIndex: 'name',
      width: 180,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.forms.description',
        defaultMessage: '描述',
      }),
      dataIndex: 'description',
      ellipsis: true,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.forms.createTime',
        defaultMessage: '创建时间',
      }),
      dataIndex: 'createTime',
      valueType: 'dateTime',
      width: 170,
      search: false,
      render: (_, record) => formatDateTime(record.createTime),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.forms.updateTime',
        defaultMessage: '更新时间',
      }),
      dataIndex: 'updateTime',
      valueType: 'dateTime',
      width: 170,
      search: false,
      render: (_, record) => formatDateTime(record.updateTime),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.users.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 280,
      render: (_, record) => {
        const items: React.ReactNode[] = [];
        if (access.canFormDesign) {
          items.push(
            <a
              key="design"
              onClick={() =>
                history.push(
                  `/app/form-designer?formId=${encodeURIComponent(String(record.id))}&flowId=${encodeURIComponent(flowId)}&versionId=${encodeURIComponent(versionId)}`,
                )
              }
            >
              <FormOutlined />{' '}
              {intl.formatMessage({
                id: readOnly
                  ? 'pages.admin.forms.view'
                  : 'pages.admin.forms.design',
                defaultMessage: readOnly ? '查看表单' : '设计表单',
              })}
            </a>,
          );
        }
        if (!readOnly && access.canFormUpdate) {
          items.push(
            <a
              key="edit"
              onClick={() => {
                setEditing(record);
                setEditOpen(true);
              }}
            >
              {intl.formatMessage({
                id: 'pages.admin.forms.edit',
                defaultMessage: '编辑',
              })}
            </a>,
          );
        }
        if (!readOnly && access.canFormDelete) {
          items.push(
            <Popconfirm
              key="delete"
              title={intl.formatMessage({
                id: 'pages.admin.forms.deleteConfirm',
                defaultMessage: '确认删除该表单？',
              })}
              onConfirm={() => handleDelete(record.id)}
            >
              <a style={{ color: '#ff4d4f' }}>
                {intl.formatMessage({
                  id: 'pages.admin.forms.delete',
                  defaultMessage: '删除',
                })}
              </a>
            </Popconfirm>,
          );
        }
        return items;
      },
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <span className="flex flex-wrap items-center gap-x-2">
            {intl.formatMessage({
              id: 'pages.admin.forms.title',
              defaultMessage: '表单管理',
            })}
            {flowName && (
              <span className="font-normal text-gray-500">
                {flowName}
                {flowKey ? ` (${flowKey})` : ''}
              </span>
            )}
            {flowVersion !== undefined && (
              <span className="font-normal text-gray-500">v{flowVersion}</span>
            )}
          </span>
        ),
        breadcrumb: {},
      }}
    >
      <ProTable<Form.FormItem>
        headerTitle={intl.formatMessage({
          id: 'pages.admin.forms.title',
          defaultMessage: '表单管理',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={false}
        columns={columns}
        request={async (p) => {
          const { current, pageSize } = p;
          const res = await listForms(Number(flowId), Number(versionId), {
            page: current,
            size: pageSize,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          !readOnly && (
            <Access key="add" accessible={access.canFormCreate}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setCreateOpen(true)}
              >
                {intl.formatMessage({
                  id: 'pages.admin.forms.create',
                  defaultMessage: '新建表单',
                })}
              </Button>
            </Access>
          ),
        ]}
      />

      <ModalForm<FormValues>
        title={intl.formatMessage({
          id: 'pages.admin.forms.create',
          defaultMessage: '新建表单',
        })}
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setEditing(undefined);
        }}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createForm(Number(flowId), Number(versionId), {
            formKey: values.formKey,
            name: values.name,
            description: values.description,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.forms.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            reload();
            return true;
          }
          return false;
        }}
      >
        <ProFormText
          name="formKey"
          label={intl.formatMessage({
            id: 'pages.admin.forms.formKey',
            defaultMessage: '表单 Key',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.forms.keyRequired',
                defaultMessage: '请输入表单 Key',
              }),
            },
            {
              pattern: FORM_KEY_PATTERN,
              message: intl.formatMessage({
                id: 'pages.admin.forms.keyPattern',
                defaultMessage: '仅支持小写字母、数字、点、短横线、下划线',
              }),
            },
          ]}
        />
        <ProFormText
          name="name"
          label={intl.formatMessage({
            id: 'pages.admin.forms.formName',
            defaultMessage: '表单名称',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.forms.nameRequired',
                defaultMessage: '请输入表单名称',
              }),
            },
          ]}
        />
        <ProFormTextArea
          name="description"
          label={intl.formatMessage({
            id: 'pages.admin.forms.description',
            defaultMessage: '描述',
          })}
          fieldProps={{ rows: 2 }}
        />
      </ModalForm>

      <ModalForm<FormValues>
        title={intl.formatMessage({
          id: 'pages.admin.forms.edit',
          defaultMessage: '编辑表单',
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
          const res = await updateForm(editing.id, {
            formKey: values.formKey,
            name: values.name,
            description: values.description,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.forms.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            reload();
            return true;
          }
          return false;
        }}
      >
        <ProFormText
          name="formKey"
          label={intl.formatMessage({
            id: 'pages.admin.forms.formKey',
            defaultMessage: '表单 Key',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.forms.keyRequired',
                defaultMessage: '请输入表单 Key',
              }),
            },
            {
              pattern: FORM_KEY_PATTERN,
              message: intl.formatMessage({
                id: 'pages.admin.forms.keyPattern',
                defaultMessage: '仅支持小写字母、数字、点、短横线、下划线',
              }),
            },
          ]}
        />
        <ProFormText
          name="name"
          label={intl.formatMessage({
            id: 'pages.admin.forms.formName',
            defaultMessage: '表单名称',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.forms.nameRequired',
                defaultMessage: '请输入表单名称',
              }),
            },
          ]}
        />
        <ProFormTextArea
          name="description"
          label={intl.formatMessage({
            id: 'pages.admin.forms.description',
            defaultMessage: '描述',
          })}
          fieldProps={{ rows: 2 }}
        />
      </ModalForm>
    </PageContainer>
  );
};

export default Forms;
