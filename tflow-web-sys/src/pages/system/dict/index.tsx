import { PlusOutlined, UnorderedListOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Drawer, Popconfirm, Tag } from 'antd';
import React, { useRef, useState } from 'react';
import {
  createDictItem,
  createDictType,
  deleteDictItem,
  deleteDictType,
  listDictItems,
  listDictTypes,
  updateDictItem,
  updateDictType,
} from '@/services/system/dicts';
import { formatDateTime } from '../utils';

/** 状态标签：1 启用 / 0 停用 */
const StatusTag: React.FC<{ status: number }> = ({ status }) => {
  const intl = useIntl();
  return status === 1 ? (
    <Tag color="success">
      {intl.formatMessage({
        id: 'pages.system.dict.enabled',
        defaultMessage: '启用',
      })}
    </Tag>
  ) : (
    <Tag color="default">
      {intl.formatMessage({
        id: 'pages.system.dict.disabled',
        defaultMessage: '停用',
      })}
    </Tag>
  );
};

/**
 * 字典项抽屉 —— 一个字典类型下的全部选项
 *
 * 业务表存的是 `itemValue`，`itemLabel` 只用于展示，所以两列都要给编辑入口。
 */
const DictItemDrawer: React.FC<{
  dictType?: Sys.DictType;
  onClose: () => void;
  onChanged: () => void;
}> = ({ dictType, onClose, onChanged }) => {
  const intl = useIntl();
  const access = useAccess();
  console.log(access)
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Sys.DictItem | undefined>();
  const [editOpen, setEditOpen] = useState(false);

  const reload = () => {
    actionRef.current?.reload();
    onChanged();
  };

  const handleDelete = async (id: number) => {
    const res = await deleteDictItem(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.system.common.deleteSuccess',
          defaultMessage: '删除成功',
        }),
      );
      reload();
    }
  };

  const columns: ProColumns<Sys.DictItem>[] = [
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.itemLabel',
        defaultMessage: '名称',
      }),
      dataIndex: 'itemLabel',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.itemValue',
        defaultMessage: '取值',
      }),
      dataIndex: 'itemValue',
      render: (_, record) => <Tag color="blue">{record.itemValue}</Tag>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.sort',
        defaultMessage: '排序',
      }),
      dataIndex: 'sort',
      width: 80,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      width: 90,
      render: (_, record) => <StatusTag status={record.status} />,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.remark',
        defaultMessage: '备注',
      }),
      dataIndex: 'remark',
      ellipsis: true,
      render: (_, record) => record.remark || '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 130,
      render: (_, record) => [
        <Access key="edit" accessible={access.canDictBtnUpdate}>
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
        <Access key="delete" accessible={access.canDictBtnDelete}>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.dict.itemDeleteConfirm',
              defaultMessage: '确认删除该字典项？已使用该取值的数据不会跟着变',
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

  const itemFormItems = (
    <>
      <ProFormText
        name="itemLabel"
        label={intl.formatMessage({
          id: 'pages.system.dict.itemLabel',
          defaultMessage: '名称',
        })}
        rules={[{ required: true }]}
        fieldProps={{ maxLength: 100 }}
      />
      <ProFormText
        name="itemValue"
        label={intl.formatMessage({
          id: 'pages.system.dict.itemValue',
          defaultMessage: '取值',
        })}
        rules={[{ required: true }]}
        fieldProps={{ maxLength: 100 }}
        extra={intl.formatMessage({
          id: 'pages.system.dict.itemValueHint',
          defaultMessage: '业务表里真正存的就是这个值，同一字典内不能重复',
        })}
      />
      <ProFormDigit
        name="sort"
        label={intl.formatMessage({
          id: 'pages.system.dict.sort',
          defaultMessage: '排序',
        })}
        min={0}
        initialValue={0}
        fieldProps={{ precision: 0 }}
        extra={intl.formatMessage({
          id: 'pages.system.dict.sortHint',
          defaultMessage: '数字越小越靠前',
        })}
      />
      <ProFormSelect
        name="status"
        label={intl.formatMessage({
          id: 'pages.system.dict.status',
          defaultMessage: '状态',
        })}
        initialValue={1}
        options={[
          {
            label: intl.formatMessage({
              id: 'pages.system.dict.enabled',
              defaultMessage: '启用',
            }),
            value: 1,
          },
          {
            label: intl.formatMessage({
              id: 'pages.system.dict.disabled',
              defaultMessage: '停用',
            }),
            value: 0,
          },
        ]}
      />
      <ProFormTextArea
        name="remark"
        label={intl.formatMessage({
          id: 'pages.system.dict.remark',
          defaultMessage: '备注',
        })}
        fieldProps={{ rows: 2, maxLength: 500 }}
      />
    </>
  );

  return (
    <Drawer
      title={
        dictType
          ? intl.formatMessage(
              {
                id: 'pages.system.dict.itemDrawerTitle',
                defaultMessage: '字典项：{name}（{code}）',
              },
              { name: dictType.dictName, code: dictType.dictCode },
            )
          : ''
      }
      open={!!dictType}
      onClose={onClose}
      size="70vw"
      destroyOnHidden
    >
      <ProTable<Sys.DictItem>
        actionRef={actionRef}
        rowKey="id"
        search={false}
        options={false}
        columns={columns}
        request={async () => {
          if (!dictType) return { data: [], success: true, total: 0 };
          const res = await listDictItems(dictType.dictCode);
          return {
            data: res.data ?? [],
            success: res.success,
            total: res.data?.length ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 20, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canDictBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.dict.addItem',
                defaultMessage: '新增字典项',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.dict.addItem',
          defaultMessage: '新增字典项',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!dictType) return false;
          const res = await createDictItem({
            dictCode: dictType.dictCode,
            itemLabel: values.itemLabel as string,
            itemValue: values.itemValue as string,
            sort: (values.sort as number | null) ?? 0,
            status: values.status as number,
            remark: values.remark as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            reload();
            return true;
          }
          return false;
        }}
      >
        {itemFormItems}
      </ModalForm>

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.dict.editItem',
          defaultMessage: '编辑字典项',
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
          const res = await updateDictItem(editing.id, {
            itemLabel: values.itemLabel as string,
            itemValue: values.itemValue as string,
            sort: (values.sort as number | null) ?? 0,
            status: values.status as number,
            remark: values.remark as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            reload();
            return true;
          }
          return false;
        }}
      >
        {itemFormItems}
      </ModalForm>
    </Drawer>
  );
};

/**
 * 字典数据维护 —— /system/dict
 *
 * 系统里的枚举下拉统一由这里维护：一类下拉 = 一个「字典类型」，
 * 下拉里的每条 = 一个「字典项」。业务代码按 `dictCode` 取启用状态的选项。
 */
const Dict: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Sys.DictType | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [itemType, setItemType] = useState<Sys.DictType | undefined>();

  const handleDelete = async (id: number) => {
    const res = await deleteDictType(id);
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

  const columns: ProColumns<Sys.DictType>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.dictCode',
        defaultMessage: '字典编码',
      }),
      dataIndex: 'dictCode',
      render: (_, record) => <Tag color="blue">{record.dictCode}</Tag>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.dictName',
        defaultMessage: '字典名称',
      }),
      dataIndex: 'dictName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.itemCount',
        defaultMessage: '字典项数',
      }),
      dataIndex: 'itemCount',
      width: 100,
      search: false,
      render: (_, record) => record.itemCount ?? 0,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      width: 100,
      valueType: 'select',
      fieldProps: {
        options: [
          {
            label: intl.formatMessage({
              id: 'pages.system.dict.enabled',
              defaultMessage: '启用',
            }),
            value: 1,
          },
          {
            label: intl.formatMessage({
              id: 'pages.system.dict.disabled',
              defaultMessage: '停用',
            }),
            value: 0,
          },
        ],
        allowClear: true,
      },
      render: (_, record) => <StatusTag status={record.status} />,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.remark',
        defaultMessage: '备注',
      }),
      dataIndex: 'remark',
      search: false,
      ellipsis: true,
      render: (_, record) => record.remark || '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.dict.createTime',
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
      width: 200,
      render: (_, record) => [
        <a key="items" onClick={() => setItemType(record)}>
          <UnorderedListOutlined />{' '}
          {intl.formatMessage({
            id: 'pages.system.dict.manageItems',
            defaultMessage: '字典项',
          })}
        </a>,
        <Access key="edit" accessible={access.canDictBtnUpdate}>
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
        <Access key="delete" accessible={access.canDictBtnDelete}>
          <Popconfirm
            title={intl.formatMessage({
              id: 'pages.system.dict.typeDeleteConfirm',
              defaultMessage: '确认删除该字典？其下所有字典项会一起删除',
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
          <FormattedMessage id="menu.system.dict" defaultMessage="字典数据" />
        ),
      }}
    >
      <ProTable<Sys.DictType>
        headerTitle={intl.formatMessage({
          id: 'pages.system.dict.title',
          defaultMessage: '字典列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const res = await listDictTypes({
            page: params.current,
            size: params.pageSize,
            dictCode: params.dictCode,
            dictName: params.dictName,
            status: params.status as number | undefined,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canDictBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.dict.addType',
                defaultMessage: '新增字典',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.dict.addType',
          defaultMessage: '新增字典',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createDictType({
            dictCode: values.dictCode as string,
            dictName: values.dictName as string,
            remark: values.remark as string | undefined,
            status: values.status as number,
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
          name="dictCode"
          label={intl.formatMessage({
            id: 'pages.system.dict.dictCode',
            defaultMessage: '字典编码',
          })}
          rules={[
            { required: true },
            {
              pattern: /^[a-z][a-z0-9_]{0,63}$/,
              message: intl.formatMessage({
                id: 'pages.system.dict.dictCodeHint',
                defaultMessage:
                  '小写字母开头，可含小写字母、数字、下划线，最长 64 位',
              }),
            },
          ]}
          extra={intl.formatMessage({
            id: 'pages.system.dict.dictCodeExtra',
            defaultMessage: '业务代码按这个编码取选项，建好之后不能修改',
          })}
        />
        <ProFormText
          name="dictName"
          label={intl.formatMessage({
            id: 'pages.system.dict.dictName',
            defaultMessage: '字典名称',
          })}
          rules={[{ required: true }]}
          fieldProps={{ maxLength: 100 }}
        />
        <ProFormSelect
          name="status"
          label={intl.formatMessage({
            id: 'pages.system.dict.status',
            defaultMessage: '状态',
          })}
          initialValue={1}
          options={[
            {
              label: intl.formatMessage({
                id: 'pages.system.dict.enabled',
                defaultMessage: '启用',
              }),
              value: 1,
            },
            {
              label: intl.formatMessage({
                id: 'pages.system.dict.disabled',
                defaultMessage: '停用',
              }),
              value: 0,
            },
          ]}
        />
        <ProFormTextArea
          name="remark"
          label={intl.formatMessage({
            id: 'pages.system.dict.remark',
            defaultMessage: '备注',
          })}
          fieldProps={{ rows: 2, maxLength: 500 }}
        />
      </ModalForm>

      <ModalForm<Record<string, any>>
        title={intl.formatMessage({
          id: 'pages.system.dict.editType',
          defaultMessage: '编辑字典',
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
          const res = await updateDictType(editing.id, {
            dictName: values.dictName as string,
            remark: values.remark as string | undefined,
            status: values.status as number,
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
          name="dictCode"
          label={intl.formatMessage({
            id: 'pages.system.dict.dictCode',
            defaultMessage: '字典编码',
          })}
          readonly
        />
        <ProFormText
          name="dictName"
          label={intl.formatMessage({
            id: 'pages.system.dict.dictName',
            defaultMessage: '字典名称',
          })}
          rules={[{ required: true }]}
          fieldProps={{ maxLength: 100 }}
        />
        <ProFormSelect
          name="status"
          label={intl.formatMessage({
            id: 'pages.system.dict.status',
            defaultMessage: '状态',
          })}
          options={[
            {
              label: intl.formatMessage({
                id: 'pages.system.dict.enabled',
                defaultMessage: '启用',
              }),
              value: 1,
            },
            {
              label: intl.formatMessage({
                id: 'pages.system.dict.disabled',
                defaultMessage: '停用',
              }),
              value: 0,
            },
          ]}
        />
        <ProFormTextArea
          name="remark"
          label={intl.formatMessage({
            id: 'pages.system.dict.remark',
            defaultMessage: '备注',
          })}
          fieldProps={{ rows: 2, maxLength: 500 }}
        />
      </ModalForm>

      <DictItemDrawer
        dictType={itemType}
        onClose={() => setItemType(undefined)}
        onChanged={() => actionRef.current?.reload()}
      />
    </PageContainer>
  );
};

export default Dict;
