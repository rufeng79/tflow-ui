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
  ProFormSelect,
  ProFormText,
  ProFormTreeSelect,
  ProTable,
} from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Popconfirm, Tag } from 'antd';
import dayjs from 'dayjs';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { listDeptTree } from '@/services/system/depts';
import { listAllPositions } from '@/services/system/positions';
import {
  createPost,
  deletePost,
  downloadPostImportTemplate,
  exportPosts,
  importPosts,
  listPosts,
  updatePost,
} from '@/services/system/posts';
import ImportExcelModal from '../components/ImportExcelModal';
import PostRoleDrawer from '../components/PostRoleDrawer';
import { toDeptTreeOptions } from '../utils';

/**
 * 岗位管理 —— 岗位 = 部门 + 职务。
 *
 * 职务是扁平字典（在「职务管理」里维护），岗位挂在部门下并关联一个职务；
 * 用户分配的是岗位，岗位再绑定角色，权限链路是「用户 → 岗位 → 角色 → 权限」。
 */
const Post: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [deptTree, setDeptTree] = useState<Sys.DeptNode[]>([]);
  const [allPositions, setAllPositions] = useState<Sys.Position[]>([]);
  const [editing, setEditing] = useState<Sys.Post | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 「分配角色」抽屉 */
  const [bindTarget, setBindTarget] = useState<Sys.Post | undefined>();
  const [bindOpen, setBindOpen] = useState(false);
  /** 「批量导入岗位」弹窗 */
  const [importOpen, setImportOpen] = useState(false);

  const loadOptions = useCallback(async () => {
    const [deptRes, posRes] = await Promise.all([
      listDeptTree().catch(() => undefined),
      listAllPositions().catch(() => undefined),
    ]);
    setDeptTree(deptRes?.data ?? []);
    setAllPositions(posRes?.data ?? []);
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const deptOptions = useMemo(() => toDeptTreeOptions(deptTree), [deptTree]);
  const positionOptions = useMemo(
    () =>
      allPositions.map((p) => ({
        value: p.id,
        label: `${p.posName}（${p.posCode}）`,
      })),
    [allPositions],
  );

  const handleDelete = async (id: number) => {
    const res = await deletePost(id);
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

  /** 导出岗位（后端生成 xlsx，列与导入模板一致） */
  const handleExport = async () => {
    try {
      const blob = await exportPosts();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `posts-${dayjs().format('YYYYMMDD')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: 'pages.system.post.exportSuccess',
          defaultMessage: '导出成功',
        }),
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const columns: ProColumns<Sys.Post>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.dept',
        defaultMessage: '部门',
      }),
      dataIndex: 'deptId',
      valueType: 'treeSelect',
      fieldProps: {
        treeData: deptOptions,
        treeDefaultExpandAll: true,
        showSearch: true,
        treeNodeFilterProp: 'label',
      },
      render: (_, record) => record.deptName ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.postName',
        defaultMessage: '岗位名称',
      }),
      dataIndex: 'postName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.postCode',
        defaultMessage: '岗位编码',
      }),
      dataIndex: 'postCode',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.position',
        defaultMessage: '职务',
      }),
      dataIndex: 'positionId',
      valueType: 'select',
      fieldProps: { options: positionOptions, showSearch: true },
      render: (_, record) =>
        record.posName ? (
          <span>
            {record.posName}{' '}
            <span style={{ color: '#999' }}>({record.posCode})</span>
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.post.userCount',
        defaultMessage: '在职人数',
      }),
      dataIndex: 'userCount',
      search: false,
      width: 100,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      valueType: 'select',
      fieldProps: {
        options: [
          {
            value: 1,
            label: intl.formatMessage({
              id: 'pages.system.common.enabled',
              defaultMessage: '启用',
            }),
          },
          {
            value: 0,
            label: intl.formatMessage({
              id: 'pages.system.common.disabled',
              defaultMessage: '停用',
            }),
          },
        ],
      },
      render: (_, record) =>
        record.status === 1 ? (
          <Tag color="green">
            {intl.formatMessage({
              id: 'pages.system.common.enabled',
              defaultMessage: '启用',
            })}
          </Tag>
        ) : (
          <Tag color="default">
            {intl.formatMessage({
              id: 'pages.system.common.disabled',
              defaultMessage: '停用',
            })}
          </Tag>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 200,
      render: (_, record) => [
        <Access key="bind" accessible={access.canPostBtnBindRole}>
          <a
            onClick={() => {
              setBindTarget(record);
              setBindOpen(true);
            }}
          >
            {intl.formatMessage({
              id: 'pages.system.post.bindRole',
              defaultMessage: '分配角色',
            })}
          </a>
        </Access>,
        <Access key="edit" accessible={access.canPostBtnUpdate}>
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
        <Access key="delete" accessible={access.canPostBtnDelete}>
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
      <ProFormTreeSelect
        name="deptId"
        label={intl.formatMessage({
          id: 'pages.system.post.dept',
          defaultMessage: '部门',
        })}
        fieldProps={{
          treeData: deptOptions,
          treeDefaultExpandAll: true,
          showSearch: true,
          treeNodeFilterProp: 'label',
        }}
        rules={[{ required: true }]}
      />
      <ProFormSelect
        name="positionId"
        label={intl.formatMessage({
          id: 'pages.system.post.position',
          defaultMessage: '职务',
        })}
        options={positionOptions}
        fieldProps={{ showSearch: true, optionFilterProp: 'label' }}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="postName"
        label={intl.formatMessage({
          id: 'pages.system.post.postName',
          defaultMessage: '岗位名称',
        })}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="postCode"
        label={intl.formatMessage({
          id: 'pages.system.post.postCode',
          defaultMessage: '岗位编码',
        })}
        rules={[{ required: true }]}
      />
      <ProFormDigit
        name="sort"
        label={intl.formatMessage({
          id: 'pages.system.post.sort',
          defaultMessage: '排序',
        })}
        min={0}
        initialValue={0}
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
              id: 'pages.system.common.enabled',
              defaultMessage: '启用',
            }),
          },
          {
            value: 0,
            label: intl.formatMessage({
              id: 'pages.system.common.disabled',
              defaultMessage: '停用',
            }),
          },
        ]}
        initialValue={1}
      />
    </>
  );

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.system.post" defaultMessage="岗位管理" />
        ),
      }}
    >
      <ProTable<Sys.Post>
        headerTitle={intl.formatMessage({
          id: 'pages.system.post.title',
          defaultMessage: '岗位列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const res = await listPosts({
            page: params.current,
            size: params.pageSize,
            postName: params.postName,
            postCode: params.postCode,
            deptId: params.deptId ? Number(params.deptId) : undefined,
            positionId: params.positionId
              ? Number(params.positionId)
              : undefined,
            status:
              params.status === undefined || params.status === ''
                ? undefined
                : Number(params.status),
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canPostBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.post.add',
                defaultMessage: '新增岗位',
              })}
            </Button>
          </Access>,
          <Access key="import" accessible={access.canPostBtnImport}>
            <Button
              icon={<UploadOutlined />}
              onClick={() => setImportOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.post.import',
                defaultMessage: '导入',
              })}
            </Button>
          </Access>,
          <Access key="export" accessible={access.canPostBtnExport}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              {intl.formatMessage({
                id: 'pages.system.post.export',
                defaultMessage: '导出',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.post.add',
          defaultMessage: '新增岗位',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createPost({
            deptId: Number(values.deptId),
            positionId: Number(values.positionId),
            postName: values.postName as string,
            postCode: values.postCode as string,
            sort: values.sort ? Number(values.sort) : 0,
            status: values.status ?? 1,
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
          id: 'pages.system.post.edit',
          defaultMessage: '编辑岗位',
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
          const res = await updatePost(editing.id, {
            deptId: Number(values.deptId),
            positionId: Number(values.positionId),
            postName: values.postName as string,
            postCode: values.postCode as string,
            sort: values.sort ? Number(values.sort) : 0,
            status: values.status,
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
          id: 'pages.system.post.importTitle',
          defaultMessage: '批量导入岗位',
        })}
        templateFileName="posts-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: 'pages.system.post.postCode',
          defaultMessage: '岗位编码',
        })}
        formatHint={intl.formatMessage({
          id: 'pages.system.post.importFormatHint',
          defaultMessage:
            '列顺序：部门编码 | 岗位名称 | 岗位编码 | 职务编码 | 角色编码 | 排序 | 状态。部门、职务、角色必须是已存在的编码；角色可填多个，逗号分隔。',
        })}
        upload={importPosts}
        downloadTemplate={downloadPostImportTemplate}
      />

      <PostRoleDrawer
        open={bindOpen}
        onClose={() => setBindOpen(false)}
        post={bindTarget}
      />
    </PageContainer>
  );
};

export default Post;
