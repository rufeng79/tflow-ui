import { ModalForm, ProFormSelect } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { App, Popconfirm, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createPostRole,
  deletePostRole,
  listPostRoles,
  updatePostRole,
} from '@/services/system/relations';
import { listAllRoles } from '@/services/system/roles';
import {
  DATA_SCOPE_DEFAULT,
  DataScopeTag,
  ScopeDeptField,
  useDataScopeOptions,
  useDeptTree,
} from '../dataScope';
import BindDrawer from './BindDrawer';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 目标岗位 */
  post: Sys.Post | undefined;
};

/** 岗位-角色：岗位通过 post_role 拿到角色，角色再带权限与数据范围 */
const PostRoleDrawer: React.FC<Props> = ({ open, onClose, post }) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [items, setItems] = useState<Sys.PostRole[]>([]);
  const [allRoles, setAllRoles] = useState<Sys.Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Sys.PostRole | undefined>();

  const scopeOptions = useDataScopeOptions();
  const { options: deptOptions, nameById } = useDeptTree(open);

  const load = useCallback(async () => {
    if (!post) return;
    setLoading(true);
    const res = await listPostRoles(post.id);
    setItems(res?.data ?? []);
    setLoading(false);
  }, [post]);

  useEffect(() => {
    if (!open || !post) return;
    load();
    listAllRoles().then((res) => setAllRoles(res?.data ?? []));
  }, [open, post, load]);

  const boundRoleIds = useMemo(
    () => new Set(items.map((i) => i.roleId)),
    [items],
  );
  const roleOptions = useMemo(
    () =>
      allRoles
        .filter((r) => !boundRoleIds.has(r.id))
        .map((r) => ({ value: r.id, label: `${r.roleName}（${r.roleCode}）` })),
    [allRoles, boundRoleIds],
  );

  const handleRemove = async (id: number) => {
    const res = await deletePostRole(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.system.common.removeSuccess',
          defaultMessage: '移除成功',
        }),
      );
      load();
    }
  };

  const columns: ColumnsType<Sys.PostRole> = [
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.role',
        defaultMessage: '角色',
      }),
      dataIndex: 'roleName',
      render: (_, row) => (
        <span>
          {row.roleName} <span style={{ color: '#999' }}>({row.roleCode})</span>
        </span>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dataScope.title',
        defaultMessage: '数据范围',
      }),
      dataIndex: 'dataScope',
      render: (_, row) => (
        <DataScopeTag
          scope={row.dataScope}
          deptIds={row.dataScopeDeptIds}
          nameById={nameById}
        />
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.remark',
        defaultMessage: '备注',
      }),
      dataIndex: 'remark',
      ellipsis: true,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      key: 'actions',
      render: (_, row) => (
        <Space size="middle">
          <a onClick={() => setEditing(row)}>
            {intl.formatMessage({
              id: 'pages.system.dataScope.edit',
              defaultMessage: '修改范围',
            })}
          </a>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.common.removeConfirm',
              defaultMessage: '确认移除该角色？',
            })}
            onConfirm={() => handleRemove(row.id)}
          >
            <a style={{ color: '#ff4d4f' }}>
              {intl.formatMessage({
                id: 'pages.system.common.remove',
                defaultMessage: '移除',
              })}
            </a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <BindDrawer<Sys.PostRole>
      open={open}
      onClose={onClose}
      title={`${intl.formatMessage({
        id: 'pages.system.post.roleTitle',
        defaultMessage: '分配角色',
      })}${post ? ` - ${post.postName}` : ''}`}
      items={items}
      loading={loading}
      rowKey="id"
      columns={columns}
      addText={intl.formatMessage({
        id: 'pages.system.bind.addRole',
        defaultMessage: '添加角色',
      })}
      addSuccessText={intl.formatMessage({
        id: 'pages.system.common.createSuccess',
        defaultMessage: '创建成功',
      })}
      onAdd={async (values) => {
        if (!post) return false;
        const roleIds: number[] = (values.roleId ?? []).map(Number);
        if (roleIds.length === 0) return false;
        const dataScope: string = values.dataScope ?? DATA_SCOPE_DEFAULT;
        // 部门选填：填了就在范围基础上再限定
        const dataScopeDeptIds: number[] = (values.dataScopeDeptIds ?? []).map(
          Number,
        );
        let ok = true;
        for (const roleId of roleIds) {
          const res = await createPostRole({
            postId: post.id,
            roleId,
            dataScope,
            dataScopeDeptIds,
          });
          if (!res?.success) ok = false;
        }
        if (ok) load();
        return ok;
      }}
      addForm={
        <>
          <ProFormSelect
            name="roleId"
            mode="multiple"
            label={intl.formatMessage({
              id: 'pages.system.bind.role',
              defaultMessage: '角色',
            })}
            options={roleOptions}
            rules={[{ required: true }]}
          />
          <ProFormSelect
            name="dataScope"
            label={intl.formatMessage({
              id: 'pages.system.dataScope.title',
              defaultMessage: '数据范围',
            })}
            options={scopeOptions}
            initialValue={DATA_SCOPE_DEFAULT}
            rules={[{ required: true }]}
          />
          <ScopeDeptField deptOptions={deptOptions} />
        </>
      }
      extraContent={
        <ModalForm
          key={editing?.id ?? 'none'}
          title={intl.formatMessage({
            id: 'pages.system.dataScope.editTitle',
            defaultMessage: '修改数据范围',
          })}
          open={!!editing}
          onOpenChange={(o) => {
            if (!o) setEditing(undefined);
          }}
          modalProps={{ destroyOnHidden: true }}
          initialValues={{
            dataScope: editing?.dataScope ?? DATA_SCOPE_DEFAULT,
            dataScopeDeptIds: editing?.dataScopeDeptIds ?? [],
          }}
          onFinish={async (values) => {
            if (!editing) return false;
            const dataScope: string = values.dataScope ?? DATA_SCOPE_DEFAULT;
            const res = await updatePostRole(editing.id, {
              dataScope,
              dataScopeDeptIds: (values.dataScopeDeptIds ?? []).map(Number),
            });
            if (res?.success) {
              message.success(
                intl.formatMessage({
                  id: 'pages.system.common.updateSuccess',
                  defaultMessage: '更新成功',
                }),
              );
              load();
              setEditing(undefined);
              return true;
            }
            return false;
          }}
        >
          <ProFormSelect
            name="dataScope"
            label={intl.formatMessage({
              id: 'pages.system.dataScope.title',
              defaultMessage: '数据范围',
            })}
            options={scopeOptions}
            rules={[{ required: true }]}
          />
          <ScopeDeptField deptOptions={deptOptions} />
        </ModalForm>
      }
    />
  );
};

export default PostRoleDrawer;
