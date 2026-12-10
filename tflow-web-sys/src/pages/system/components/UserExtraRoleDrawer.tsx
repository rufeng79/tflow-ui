import {
  ModalForm,
  ProFormDatePicker,
  ProFormDependency,
  ProFormSelect,
} from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { App, Popconfirm, Space, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserExtraRole,
  deleteUserExtraRole,
  listUserExtraRoles,
  listUserPosts,
  updateUserExtraRole,
} from '@/services/system/relations';
import { listAllRoles } from '@/services/system/roles';
import { toUtcIso } from '@/utils/timezone';
import {
  DATA_SCOPE_DEFAULT,
  DataScopeTag,
  ScopeDeptField,
  useDataScopeOptions,
  useDeptTree,
} from '../dataScope';
import { formatDateTime } from '../utils';
import BindDrawer from './BindDrawer';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 目标用户 */
  user: Sys.User | undefined;
};

/**
 * 用户-额外角色：在岗位带来的角色之外，额外授予用户的角色。
 *
 * 授权要指定岗位（同一个人在不同岗位上可以拿不同角色），
 * 每条额外角色带自己的数据范围，选填部门可进一步限定。
 */
const UserExtraRoleDrawer: React.FC<Props> = ({ open, onClose, user }) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [items, setItems] = useState<Sys.UserExtraRole[]>([]);
  const [allRoles, setAllRoles] = useState<Sys.Role[]>([]);
  const [userPosts, setUserPosts] = useState<Sys.UserPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Sys.UserExtraRole | undefined>();

  const scopeOptions = useDataScopeOptions();
  const { options: deptOptions, nameById } = useDeptTree(open);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const res = await listUserExtraRoles(user.id);
    setItems(res?.data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!open || !user) return;
    load();
    listAllRoles().then((res) => setAllRoles(res?.data ?? []));
    listUserPosts(user.id).then((res) => {
      setUserPosts((res?.data ?? []).filter((p) => p.status === 1));
    });
  }, [open, user, load]);

  /** 岗位下拉：只列在岗岗位 */
  const postOptions = useMemo(
    () =>
      userPosts.map((p) => ({
        value: p.postId,
        label: p.deptName ? `${p.postName}（${p.deptName}）` : p.postName,
      })),
    [userPosts],
  );

  /** 同一岗位 + 同一角色已经绑过的，不再出现在可选项里 */
  const boundKeys = useMemo(
    () => new Set(items.map((i) => `${i.postId ?? 0}:${i.roleId}`)),
    [items],
  );

  const roleOptionsOf = useCallback(
    (postId?: number | null) =>
      allRoles
        .filter((r) => !boundKeys.has(`${postId ?? 0}:${r.id}`))
        .map((r) => ({ value: r.id, label: `${r.roleName}（${r.roleCode}）` })),
    [allRoles, boundKeys],
  );

  const handleRemove = async (id: number) => {
    const res = await deleteUserExtraRole(id);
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

  const columns: ColumnsType<Sys.UserExtraRole> = [
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.post',
        defaultMessage: '岗位',
      }),
      dataIndex: 'postName',
      render: (_, row) => row.postName ?? '-',
    },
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
        id: 'pages.system.bind.expireAt',
        defaultMessage: '过期时间',
      }),
      dataIndex: 'expireAt',
      render: (_, row) =>
        row.expireAt ? (
          formatDateTime(row.expireAt)
        ) : (
          <Tag color="blue">
            {intl.formatMessage({
              id: 'pages.system.bind.forever',
              defaultMessage: '永久',
            })}
          </Tag>
        ),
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
    <BindDrawer<Sys.UserExtraRole>
      open={open}
      onClose={onClose}
      title={`${intl.formatMessage({
        id: 'pages.system.user.extraRoleTitle',
        defaultMessage: '额外角色',
      })}${user ? ` - ${user.displayName}` : ''}`}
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
        if (!user) return false;
        const postId = values.postId ? Number(values.postId) : undefined;
        if (!postId) return false;
        const roleIds: number[] = (values.roleId ?? []).map(Number);
        if (roleIds.length === 0) return false;
        const dataScope: string = values.dataScope ?? DATA_SCOPE_DEFAULT;
        // 部门选填：填了就在范围基础上再限定
        const dataScopeDeptIds: number[] = (values.dataScopeDeptIds ?? []).map(
          Number,
        );
        const expireAt = toUtcIso(values.expireAt) ?? null;
        let ok = true;
        for (const roleId of roleIds) {
          const res = await createUserExtraRole({
            userId: user.id,
            postId,
            roleId,
            dataScope,
            dataScopeDeptIds,
            expireAt,
          });
          if (!res?.success) ok = false;
        }
        if (ok) load();
        return ok;
      }}
      addForm={
        <>
          <ProFormSelect
            name="postId"
            label={intl.formatMessage({
              id: 'pages.system.bind.post',
              defaultMessage: '岗位',
            })}
            options={postOptions}
            rules={[{ required: true }]}
            extra={intl.formatMessage({
              id: 'pages.system.dataScope.postHint',
              defaultMessage: '额外角色只在所选岗位上生效',
            })}
          />
          <ProFormDependency name={['postId']}>
            {({ postId }) => (
              <ProFormSelect
                name="roleId"
                mode="multiple"
                label={intl.formatMessage({
                  id: 'pages.system.bind.role',
                  defaultMessage: '角色',
                })}
                options={roleOptionsOf(postId)}
                rules={[{ required: true }]}
              />
            )}
          </ProFormDependency>
          <ProFormSelect
            name="dataScope"
            label={intl.formatMessage({
              id: 'pages.system.dataScope.title',
              defaultMessage: '数据范围',
            })}
            options={scopeOptions}
            initialValue={DATA_SCOPE_DEFAULT}
          />
          <ScopeDeptField deptOptions={deptOptions} />
          <ProFormDatePicker
            name="expireAt"
            label={intl.formatMessage({
              id: 'pages.system.bind.expireAt',
              defaultMessage: '过期时间',
            })}
            fieldProps={{ showTime: true }}
            extra={intl.formatMessage({
              id: 'pages.system.bind.foreverHint',
              defaultMessage: '不填表示永久有效',
            })}
          />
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
            postId: editing?.postId ?? undefined,
            dataScope: editing?.dataScope ?? DATA_SCOPE_DEFAULT,
            dataScopeDeptIds: editing?.dataScopeDeptIds ?? [],
            expireAt: editing?.expireAt ? dayjs(editing.expireAt) : undefined,
          }}
          onFinish={async (values) => {
            if (!editing) return false;
            const postId = values.postId ? Number(values.postId) : undefined;
            if (!postId) return false;
            const dataScope: string = values.dataScope ?? DATA_SCOPE_DEFAULT;
            const res = await updateUserExtraRole(editing.id, {
              postId,
              dataScope,
              dataScopeDeptIds: (values.dataScopeDeptIds ?? []).map(Number),
              expireAt: toUtcIso(values.expireAt) ?? null,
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
            name="postId"
            label={intl.formatMessage({
              id: 'pages.system.bind.post',
              defaultMessage: '岗位',
            })}
            options={postOptions}
            rules={[{ required: true }]}
          />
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
          <ProFormDatePicker
            name="expireAt"
            label={intl.formatMessage({
              id: 'pages.system.bind.expireAt',
              defaultMessage: '过期时间',
            })}
            fieldProps={{ showTime: true }}
            extra={intl.formatMessage({
              id: 'pages.system.bind.foreverHint',
              defaultMessage: '不填表示永久有效',
            })}
          />
        </ModalForm>
      }
    />
  );
};

export default UserExtraRoleDrawer;
