import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Popconfirm, Tag } from 'antd';
import dayjs from 'dayjs';
import React, { useMemo, useRef, useState } from 'react';
import {
  createClient,
  deleteClient,
  listClients,
  updateClient,
} from '@/services/client/clients';
import { isPlatformTenant } from '@/utils/tenantContext';
import ClientForm from './components/ClientForm';
import ResetPasswordForm from './components/ResetPasswordForm';
import { useTenantOptions } from './useTenantOptions';

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};

const Clients: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Partial<Client.Client> | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<Client.Client | undefined>();
  /** 「复制为新客户端」时把源记录的字段塞进新建表单 */
  const [duplicateSource, setDuplicateSource] = useState<
    Partial<Client.Client> | undefined
  >();
  /** 平台视角才能跨商户：查全部、按商户筛、新建时指定归属 */
  const platformView = isPlatformTenant();
  const tenantOptions = useTenantOptions();

  const handleDelete = async (id: number) => {
    const res = await deleteClient(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.clients.deleteSuccess',
          defaultMessage: '删除成功',
        }),
      );
      actionRef.current?.reload();
    }
  };

  const columns: ProColumns<Client.Client>[] = useMemo(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        width: 60,
        search: false,
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.tenant',
          defaultMessage: '商户',
        }),
        dataIndex: 'tenantId',
        valueType: 'select',
        width: 160,
        // 查询区按 id 筛，表格里单独有一列显示名称
        hideInTable: true,
        // 普通商户只有自己一家，没有筛选的意义
        hideInSearch: !platformView,
        fieldProps: {
          options: tenantOptions,
          showSearch: true,
          optionFilterProp: 'label',
          allowClear: true,
        },
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.tenant',
          defaultMessage: '商户',
        }),
        dataIndex: 'tenantName',
        width: 160,
        search: false,
        hideInTable: !platformView,
        ellipsis: true,
        // 商户被删掉时名称会缺，退回显示 id，不留空白
        render: (_, record) =>
          record.tenantName || (record.tenantId ? `#${record.tenantId}` : '-'),
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.clientId',
          defaultMessage: '客户端ID',
        }),
        dataIndex: 'clientId',
        copyable: true,
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.scope',
          defaultMessage: '授权范围',
        }),
        dataIndex: 'scope',
        search: false,
        ellipsis: true,
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.authorizedGrantTypes',
          defaultMessage: '授权类型',
        }),
        dataIndex: 'authorizedGrantTypes',
        search: false,
        ellipsis: true,
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.accessTokenValidity',
          defaultMessage: 'Access Token 有效期',
        }),
        dataIndex: 'accessTokenValidity',
        search: false,
        render: (_, record) =>
          record.accessTokenValidity
            ? intl.formatMessage(
                {
                  id: 'pages.admin.clients.seconds',
                  defaultMessage: '{count}秒',
                },
                { count: record.accessTokenValidity },
              )
            : '-',
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.status',
          defaultMessage: '状态',
        }),
        dataIndex: 'status',
        valueType: 'select',
        valueEnum: {
          1: {
            text: intl.formatMessage({
              id: 'pages.admin.clients.statusEnabled',
              defaultMessage: '启用',
            }),
            status: 'Success',
          },
          0: {
            text: intl.formatMessage({
              id: 'pages.admin.clients.statusDisabled',
              defaultMessage: '禁用',
            }),
            status: 'Default',
          },
        },
        render: (_, record) => (
          <Tag color={record.status === 1 ? 'green' : 'default'}>
            {record.status === 1
              ? intl.formatMessage({
                  id: 'pages.admin.clients.statusEnabled',
                  defaultMessage: '启用',
                })
              : intl.formatMessage({
                  id: 'pages.admin.clients.statusDisabled',
                  defaultMessage: '禁用',
                })}
          </Tag>
        ),
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.createTime',
          defaultMessage: '创建时间',
        }),
        dataIndex: 'createTime',
        valueType: 'dateTime',
        search: false,
        width: 170,
        render: (_, record) => formatDateTime(record.createTime),
      },
      {
        title: intl.formatMessage({
          id: 'pages.admin.clients.actions',
          defaultMessage: '操作',
        }),
        valueType: 'option',
        width: 240,
        render: (_, record) => {
          const items: React.ReactNode[] = [];
          if (access.canClientBtnUpdate) {
            items.push(
              <a
                key="edit"
                onClick={() => {
                  setEditing(record);
                  setEditOpen(true);
                }}
              >
                {intl.formatMessage({
                  id: 'pages.admin.common.edit',
                  defaultMessage: '编辑',
                })}
              </a>,
            );
          }
          if (access.canClientBtnCopy) {
            items.push(
              <a
                key="copy"
                onClick={() => {
                  // 复制当前记录（剔除主键与审计字段）→ 打开新建表单预填
                  const {
                    id,
                    createBy,
                    createByName,
                    updateBy,
                    updateByName,
                    createTime,
                    updateTime,
                    ...rest
                  } = record;
                  setDuplicateSource(rest);
                  setCreateOpen(true);
                }}
              >
                {intl.formatMessage({
                  id: 'pages.admin.clients.copy',
                  defaultMessage: '复制',
                })}
              </a>,
            );
          }
          if (access.canClientBtnResetSecret) {
            items.push(
              <a key="reset" onClick={() => setResetTarget(record)}>
                {intl.formatMessage({
                  id: 'pages.admin.clients.resetPassword',
                  defaultMessage: '重置密码',
                })}
              </a>,
            );
          }
          if (access.canClientBtnDelete) {
            items.push(
              <Popconfirm
                key="delete"
                title={intl.formatMessage({
                  id: 'pages.admin.clients.deleteConfirm',
                  defaultMessage: '确认删除该客户端？',
                })}
                onConfirm={() => handleDelete(record.id)}
              >
                <a style={{ color: '#ff4d4f' }}>
                  {intl.formatMessage({
                    id: 'pages.admin.clients.delete',
                    defaultMessage: '删除',
                  })}
                </a>
              </Popconfirm>,
            );
          }
          return items;
        },
      },
    ],
    [
      intl,
      platformView,
      tenantOptions,
      access.canClientBtnUpdate,
      access.canClientBtnCopy,
      access.canClientBtnResetSecret,
      access.canClientBtnDelete,
    ],
  );

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.clients" defaultMessage="客户端管理" />
        ),
      }}
    >
      <ProTable<Client.Client>
        headerTitle={intl.formatMessage({
          id: 'pages.admin.clients.title',
          defaultMessage: '客户端列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const { current, pageSize, clientId, status, tenantId } = params as {
            current?: number;
            pageSize?: number;
            clientId?: string;
            status?: number;
            tenantId?: number;
          };
          const res = await listClients({
            page: current,
            size: pageSize,
            clientId,
            // 非平台视角后端会忽略这个值，仍然只返回自己商户的 client
            tenantId: tenantId === undefined ? undefined : Number(tenantId),
            status: status === undefined ? undefined : Number(status),
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canClientBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.admin.clients.create',
                defaultMessage: '新建客户端',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ClientForm
        open={createOpen}
        initialValues={duplicateSource}
        tenantOptions={tenantOptions}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setDuplicateSource(undefined);
        }}
        onFinish={async (values) => {
          const res = await createClient({
            clientId: values.clientId,
            clientSecret: values.clientSecret,
            // 平台视角可指定归属；普通商户不传，后端落当前商户
            tenantId: values.tenantId,
            scope: values.scope,
            authorizedGrantTypes: values.authorizedGrantTypes,
            redirectUri: values.redirectUri,
            accessTokenValidity: values.accessTokenValidity,
            refreshTokenValidity: values.refreshTokenValidity,
            status: values.status ?? 1,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.clients.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      />

      <ClientForm
        open={editOpen}
        current={editing ?? null}
        tenantOptions={tenantOptions}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditing(undefined);
        }}
        onFinish={async (values) => {
          if (!editing?.id) return false;
          const res = await updateClient(editing.id, {
            clientId: editing.clientId,
            scope: values.scope,
            authorizedGrantTypes: values.authorizedGrantTypes,
            redirectUri: values.redirectUri,
            accessTokenValidity: values.accessTokenValidity,
            refreshTokenValidity: values.refreshTokenValidity,
            status: values.status,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.clients.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      />

      <ResetPasswordForm
        open={!!resetTarget}
        clientName={resetTarget?.clientId}
        onOpenChange={(open) => {
          if (!open) setResetTarget(undefined);
        }}
        onFinish={async (clientSecret) => {
          if (!resetTarget) return false;
          const res = await updateClient(resetTarget.id, { clientSecret });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.clients.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      />
    </PageContainer>
  );
};

export default Clients;
