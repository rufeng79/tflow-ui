import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Popconfirm } from 'antd';
import React, { useRef, useState } from 'react';
import {
  createRole,
  deleteRole,
  listRoles,
  updateRole,
} from '@/services/system/roles';
import RolePermDrawer from '../components/RolePermDrawer';

const Role: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Sys.Role | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 「分配权限」抽屉 */
  const [bindTarget, setBindTarget] = useState<Sys.Role | undefined>();
  const [bindOpen, setBindOpen] = useState(false);

  const handleDelete = async (id: number) => {
    const res = await deleteRole(id);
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

  const columns: ProColumns<Sys.Role>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.role.roleName',
        defaultMessage: '角色名称',
      }),
      dataIndex: 'roleName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.role.roleCode',
        defaultMessage: '角色编码',
      }),
      dataIndex: 'roleCode',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.remark',
        defaultMessage: '备注',
      }),
      dataIndex: 'remark',
      search: false,
      ellipsis: true,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.role.permCount',
        defaultMessage: '权限数',
      }),
      dataIndex: 'permCount',
      search: false,
      width: 90,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 200,
      render: (_, record) => [
        <Access key="bind" accessible={access.canRoleBtnBind}>
          <a
            onClick={() => {
              setBindTarget(record);
              setBindOpen(true);
            }}
          >
            {intl.formatMessage({
              id: 'pages.system.role.bindPerm',
              defaultMessage: '分配权限',
            })}
          </a>
        </Access>,
        <Access key="edit" accessible={access.canRoleBtnUpdate}>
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
        <Access key="delete" accessible={access.canRoleBtnDelete}>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.common.deleteConfirm',
              defaultMessage: '确认删除该角色？',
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

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.system.role" defaultMessage="角色管理" />
        ),
      }}
    >
      <ProTable<Sys.Role>
        headerTitle={intl.formatMessage({
          id: 'pages.system.role.title',
          defaultMessage: '角色列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const res = await listRoles({
            page: params.current,
            size: params.pageSize,
            roleName: params.roleName,
            roleCode: params.roleCode,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canRoleBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.role.createRole',
                defaultMessage: '新建角色',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Sys.Role>
        title={intl.formatMessage({
          id: 'pages.system.role.createRole',
          defaultMessage: '新建角色',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createRole({
            roleName: values.roleName as string,
            roleCode: values.roleCode as string,
            remark: values.remark,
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
        <ProFormText
          name="roleName"
          label={intl.formatMessage({
            id: 'pages.system.role.roleName',
            defaultMessage: '角色名称',
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="roleCode"
          label={intl.formatMessage({
            id: 'pages.system.role.roleCode',
            defaultMessage: '角色编码',
          })}
          rules={[{ required: true }]}
        />
        <ProFormTextArea
          name="remark"
          label={intl.formatMessage({
            id: 'pages.system.common.remark',
            defaultMessage: '备注',
          })}
        />
      </ModalForm>

      <ModalForm<Sys.Role>
        title={intl.formatMessage({
          id: 'pages.system.role.editRole',
          defaultMessage: '编辑角色',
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
          const res = await updateRole(editing.id, {
            roleName: values.roleName,
            roleCode: values.roleCode,
            remark: values.remark,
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
        <ProFormText
          name="roleName"
          label={intl.formatMessage({
            id: 'pages.system.role.roleName',
            defaultMessage: '角色名称',
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="roleCode"
          label={intl.formatMessage({
            id: 'pages.system.role.roleCode',
            defaultMessage: '角色编码',
          })}
          rules={[{ required: true }]}
        />
        <ProFormTextArea
          name="remark"
          label={intl.formatMessage({
            id: 'pages.system.common.remark',
            defaultMessage: '备注',
          })}
        />
      </ModalForm>

      <RolePermDrawer
        open={bindOpen}
        onClose={() => setBindOpen(false)}
        role={bindTarget}
      />
    </PageContainer>
  );
};

export default Role;
