import { PlusOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormDatePicker,
  ProFormSelect,
  ProFormSwitch,
} from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { App, Button, Drawer, Popconfirm, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { listAllPosts } from '@/services/system/posts';
import {
  createUserPost,
  deleteUserPost,
  listUserPosts,
  setDefaultUserPost,
  updateUserPost,
} from '@/services/system/relations';
import { toUtcIso } from '@/utils/timezone';
import { formatDateTime } from '../utils';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 目标用户 */
  user: Sys.User | undefined;
};

/**
 * 用户-岗位：抽屉内管理任职记录（分配 / 离任 / 取消）。
 *
 * 用户只能挂岗位，岗位本身绑定了部门与职务，所以一条记录同时说明了
 * 「在哪个部门、什么职务、拿哪些角色」。
 */
const UserPostDrawer: React.FC<Props> = ({ open, onClose, user }) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [items, setItems] = useState<Sys.UserPost[]>([]);
  const [allPosts, setAllPosts] = useState<Sys.Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const res = await listUserPosts(user.id);
    setItems(res?.data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!open || !user) return;
    load();
    listAllPosts().then((res) => setAllPosts(res?.data ?? []));
  }, [open, user, load]);

  /** 已分配给该用户的岗位 */
  const boundPostIds = useMemo(
    () => new Set(items.map((i) => i.postId)),
    [items],
  );

  /**
   * 岗位下拉：部门 / 岗位（职务）。
   * 已分配的置灰，避免重复分配。
   */
  const postOptions = useMemo(
    () =>
      allPosts
        .filter((p) => p.status !== 0)
        .map((p) => ({
          value: p.id,
          label: `${p.deptName ?? '-'} / ${p.postName}（${p.posName ?? '-'}）`,
          disabled: boundPostIds.has(p.id),
        })),
    [allPosts, boundPostIds],
  );

  /** 还能分配的岗位数 */
  const availableCount = useMemo(
    () =>
      allPosts.filter((p) => p.status !== 0 && !boundPostIds.has(p.id)).length,
    [allPosts, boundPostIds],
  );

  const handleRemove = async (id: number) => {
    const res = await deleteUserPost(id);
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

  const toggleDuty = async (row: Sys.UserPost) => {
    const leaving = row.status === 1;
    const res = await updateUserPost(row.id, {
      status: leaving ? 0 : 1,
      endAt: leaving ? new Date().toISOString() : null,
    });
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.system.common.updateSuccess',
          defaultMessage: '更新成功',
        }),
      );
      load();
    }
  };

  /**
   * 把某个岗位设为默认 —— 后台口径，只在用户当前岗位失效时兜底。
   * 用户正在用哪个岗位由他自己「切换岗位」决定，这里不会改变它。
   */
  const handleSetDefault = async (row: Sys.UserPost) => {
    const res = await setDefaultUserPost(row.id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.system.bind.setDefaultSuccess',
          defaultMessage: '已设为默认岗位',
        }),
      );
      load();
    }
  };

  const columns: ColumnsType<Sys.UserPost> = [
    {
      title: intl.formatMessage({
        id: 'pages.system.post.dept',
        defaultMessage: '部门',
      }),
      dataIndex: 'deptName',
      render: (_, row) => row.deptName ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.post',
        defaultMessage: '岗位',
      }),
      dataIndex: 'postName',
      render: (_, row) => (
        <span>
          {row.postName} <span style={{ color: '#999' }}>({row.postCode})</span>
        </span>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.isDefault',
        defaultMessage: '默认岗位',
      }),
      dataIndex: 'isDefault',
      width: 96,
      render: (_, row) =>
        row.isDefault === 1 ? (
          <Tag color="blue">
            {intl.formatMessage({
              id: 'pages.system.bind.defaultTag',
              defaultMessage: '默认',
            })}
          </Tag>
        ) : (
          '-'
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.isCurrent',
        defaultMessage: '登录岗位',
      }),
      dataIndex: 'isCurrent',
      width: 96,
      render: (_, row) =>
        row.isCurrent === 1 ? (
          <Tag color="green">
            {intl.formatMessage({
              id: 'pages.system.bind.currentTag',
              defaultMessage: '当前登录',
            })}
          </Tag>
        ) : (
          '-'
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.position',
        defaultMessage: '职务',
      }),
      dataIndex: 'posName',
      render: (_, row) => row.posName ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.startAt',
        defaultMessage: '任职开始时间',
      }),
      dataIndex: 'startAt',
      render: (_, row) => formatDateTime(row.startAt),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.bind.endAt',
        defaultMessage: '离任时间',
      }),
      dataIndex: 'endAt',
      render: (_, row) => formatDateTime(row.endAt),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      render: (_, row) =>
        row.status === 1 ? (
          <Tag color="green">
            {intl.formatMessage({
              id: 'pages.system.bind.onDuty',
              defaultMessage: '在职',
            })}
          </Tag>
        ) : (
          <Tag color="default">
            {intl.formatMessage({
              id: 'pages.system.bind.leftDuty',
              defaultMessage: '离任',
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
          {row.status === 1 && row.isDefault !== 1 && (
            <a onClick={() => handleSetDefault(row)}>
              {intl.formatMessage({
                id: 'pages.system.bind.setDefault',
                defaultMessage: '设为默认',
              })}
            </a>
          )}
          <a onClick={() => toggleDuty(row)}>
            {row.status === 1
              ? intl.formatMessage({
                  id: 'pages.system.bind.leave',
                  defaultMessage: '设为离任',
                })
              : intl.formatMessage({
                  id: 'pages.system.bind.reinstate',
                  defaultMessage: '恢复在职',
                })}
          </a>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.common.removeConfirm',
              defaultMessage: '确认取消该岗位？',
            })}
            onConfirm={() => handleRemove(row.id)}
          >
            <a style={{ color: '#ff4d4f' }}>
              {intl.formatMessage({
                id: 'pages.system.common.remove',
                defaultMessage: '取消岗位',
              })}
            </a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Drawer
      title={`${intl.formatMessage({
        id: 'pages.system.user.postTitle',
        defaultMessage: '分配岗位',
      })}${user ? ` - ${user.displayName}` : ''}`}
      open={open}
      onClose={onClose}
      size={960}
      destroyOnHidden
      extra={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          disabled={availableCount === 0}
          onClick={() => setAddOpen(true)}
        >
          {intl.formatMessage({
            id: 'pages.system.bind.addPost',
            defaultMessage: '添加岗位',
          })}
        </Button>
      }
    >
      <Table<Sys.UserPost>
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={items}
        pagination={false}
        locale={{ emptyText: '-' }}
      />

      <ModalForm
        title={intl.formatMessage({
          id: 'pages.system.bind.addPost',
          defaultMessage: '添加岗位',
        })}
        open={addOpen}
        onOpenChange={setAddOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!user) return false;
          const res = await createUserPost({
            userId: user.id,
            postId: Number(values.postId),
            startAt: toUtcIso(values.startAt),
            status: values.status ?? 1,
            isDefault: values.isDefault === true,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            load();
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
          fieldProps={{ showSearch: true, optionFilterProp: 'label' }}
          rules={[{ required: true }]}
        />
        <ProFormDatePicker
          name="startAt"
          label={intl.formatMessage({
            id: 'pages.system.bind.startAt',
            defaultMessage: '任职开始时间',
          })}
          fieldProps={{ showTime: true }}
        />
        <ProFormSelect
          name="status"
          label={intl.formatMessage({
            id: 'pages.system.common.status',
            defaultMessage: '状态',
          })}
          options={[
            {
              value: 1,
              label: intl.formatMessage({
                id: 'pages.system.bind.onDuty',
                defaultMessage: '在职',
              }),
            },
            {
              value: 0,
              label: intl.formatMessage({
                id: 'pages.system.bind.leftDuty',
                defaultMessage: '离任',
              }),
            },
          ]}
          initialValue={1}
        />
        <ProFormSwitch
          name="isDefault"
          label={intl.formatMessage({
            id: 'pages.system.bind.isDefault',
            defaultMessage: '默认岗位',
          })}
          tooltip={intl.formatMessage({
            id: 'pages.system.bind.isDefaultTip',
            defaultMessage:
              '默认岗位是后台口径：只在这里维护，不改变用户当前登录的岗位；用户还没有登录岗位时用它兜底',
          })}
        />
      </ModalForm>
    </Drawer>
  );
};

export default UserPostDrawer;
