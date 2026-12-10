import {
  DownloadOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormDatePicker,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Tag } from 'antd';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import {
  createTenant,
  deleteTenant,
  downloadTenantImportTemplate,
  exportTenants,
  importTenants,
  listTenants,
  updateTenant,
} from '@/services/system/tenants';
import ImportExcelModal from '../components/ImportExcelModal';
import type { PasswordResult } from '../components/PasswordResultModal';
import PasswordResultModal from '../components/PasswordResultModal';
import { formatDateTime } from '../utils';

/** 商户状态：1 正常 0 禁用 -1 注销 */
const getStatusOptions = (intl: ReturnType<typeof useIntl>) => [
  {
    value: 1,
    label: intl.formatMessage({
      id: 'pages.system.tenant.statusNormal',
      defaultMessage: '正常',
    }),
  },
  {
    value: 0,
    label: intl.formatMessage({
      id: 'pages.system.common.disabled',
      defaultMessage: '禁用',
    }),
  },
  {
    value: -1,
    label: intl.formatMessage({
      id: 'pages.system.tenant.statusCancelled',
      defaultMessage: '注销',
    }),
  },
];

/**
 * 表单值：到期时间用 dayjs，提交前转成 yyyy-MM-dd 字符串。
 * 接口返回的是字符串，所以回显时要把字符串转回 dayjs 才能被 DatePicker 认出来。
 */
type TenantFormValues = Omit<
  Sys.Tenant,
  'expireTime' | 'createTime' | 'updateTime'
> & {
  expireTime?: dayjs.Dayjs;
};

/** 弹框里除了账号密码，还要带上当前场景的文案 */
type PasswordPrompt = PasswordResult & {
  title: string;
  description: string;
};

/** 商户表单字段（新建 / 编辑共用） */
const TenantFormFields: React.FC = () => {
  const intl = useIntl();

  return (
    <>
      <ProFormText
        name="tenantName"
        label={intl.formatMessage({
          id: 'pages.system.tenant.tenantName',
          defaultMessage: '商户名称',
        })}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="tenantCode"
        label={intl.formatMessage({
          id: 'pages.system.tenant.tenantCode',
          defaultMessage: '商户编码',
        })}
        rules={[
          { required: true },
          {
            pattern: /^[A-Za-z][A-Za-z0-9_]{0,49}$/,
            message: intl.formatMessage({
              id: 'pages.system.tenant.tenantCodePattern',
              defaultMessage: '字母开头，只能含字母、数字、下划线',
            }),
          },
        ]}
      />
      <ProFormText
        name="contactName"
        label={intl.formatMessage({
          id: 'pages.system.tenant.contactName',
          defaultMessage: '联系人',
        })}
      />
      <ProFormText
        name="contactPhone"
        label={intl.formatMessage({
          id: 'pages.system.tenant.contactPhone',
          defaultMessage: '联系电话',
        })}
      />
      <ProFormText
        name="email"
        label={intl.formatMessage({
          id: 'pages.system.tenant.email',
          defaultMessage: '商户邮箱',
        })}
        // 商户邮箱必填，写法与用户管理的邮箱字段保持一致
        rules={[{ type: 'email', required: true }]}
      />
      <ProFormText
        name="logo"
        label={intl.formatMessage({
          id: 'pages.system.tenant.logo',
          defaultMessage: '商户 Logo 地址',
        })}
      />
      <ProFormText
        name="address"
        label={intl.formatMessage({
          id: 'pages.system.tenant.address',
          defaultMessage: '商户地址',
        })}
      />
      <ProFormText
        name="businessLicense"
        label={intl.formatMessage({
          id: 'pages.system.tenant.businessLicense',
          defaultMessage: '营业执照编号',
        })}
      />
      <ProFormSelect
        name="status"
        label={intl.formatMessage({
          id: 'pages.system.common.status',
          defaultMessage: '状态',
        })}
        options={getStatusOptions(intl)}
        initialValue={1}
      />
      <ProFormDatePicker
        name="expireTime"
        label={intl.formatMessage({
          id: 'pages.system.tenant.expireTime',
          defaultMessage: '到期时间',
        })}
        fieldProps={{
          placeholder: intl.formatMessage({
            id: 'pages.system.tenant.expireTimePlaceholder',
            defaultMessage: '留空表示长期有效',
          }),
        }}
      />
      <ProFormTextArea
        name="remark"
        label={intl.formatMessage({
          id: 'pages.system.common.remark',
          defaultMessage: '备注',
        })}
        fieldProps={{ rows: 2 }}
      />
    </>
  );
};

const Tenant: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message, modal } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Sys.Tenant | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 「批量导入商户」弹窗 */
  const [importOpen, setImportOpen] = useState(false);
  /** 创建商户成功后的一次性管理员密码弹窗 */
  const [passwordPrompt, setPasswordPrompt] = useState<PasswordPrompt>();
  const [passwordOpen, setPasswordOpen] = useState(false);

  /** 导出商户（后端生成 xlsx，列与导入模板一致） */
  const handleExport = async () => {
    try {
      const blob = await exportTenants();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tenants-${dayjs().format('YYYYMMDD')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: 'pages.system.tenant.exportSuccess',
          defaultMessage: '导出成功',
        }),
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const handleDelete = (record: Sys.Tenant) => {
    modal.confirm({
      title: intl.formatMessage({
        id: 'pages.system.common.deleteConfirm',
        defaultMessage: '确认删除？',
      }),
      content: record.tenantName,
      onOk: async () => {
        const res = await deleteTenant(record.id);
        if (res?.success) {
          message.success(
            intl.formatMessage({
              id: 'pages.system.common.deleteSuccess',
              defaultMessage: '删除成功',
            }),
          );
          actionRef.current?.reload();
        }
      },
    });
  };

  const columns: ProColumns<Sys.Tenant>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.tenantName',
        defaultMessage: '商户名称',
      }),
      dataIndex: 'tenantName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.tenantCode',
        defaultMessage: '商户编码',
      }),
      dataIndex: 'tenantCode',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.contactName',
        defaultMessage: '联系人',
      }),
      dataIndex: 'contactName',
      search: false,
      render: (_, record) =>
        record.contactName ? (
          record.contactName
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.contactPhone',
        defaultMessage: '联系电话',
      }),
      dataIndex: 'contactPhone',
      search: false,
      render: (_, record) =>
        record.contactPhone ? (
          record.contactPhone
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.email',
        defaultMessage: '商户邮箱',
      }),
      dataIndex: 'email',
      search: false,
      render: (_, record) =>
        record.email ? record.email : <span style={{ color: '#999' }}>-</span>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.businessLicense',
        defaultMessage: '营业执照编号',
      }),
      dataIndex: 'businessLicense',
      search: false,
      render: (_, record) =>
        record.businessLicense ? (
          record.businessLicense
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: {
        1: {
          text: intl.formatMessage({
            id: 'pages.system.tenant.statusNormal',
            defaultMessage: '正常',
          }),
          status: 'Success',
        },
        0: {
          text: intl.formatMessage({
            id: 'pages.system.common.disabled',
            defaultMessage: '禁用',
          }),
          status: 'Default',
        },
        '-1': {
          text: intl.formatMessage({
            id: 'pages.system.tenant.statusCancelled',
            defaultMessage: '注销',
          }),
          status: 'Danger',
        },
      },
      render: (_, record) => {
        const colorMap: Record<number, string> = {
          1: 'green',
          0: 'default',
          '-1': 'red',
        };
        const labelMap: Record<number, string> = {
          1: intl.formatMessage({
            id: 'pages.system.tenant.statusNormal',
            defaultMessage: '正常',
          }),
          0: intl.formatMessage({
            id: 'pages.system.common.disabled',
            defaultMessage: '禁用',
          }),
          '-1': intl.formatMessage({
            id: 'pages.system.tenant.statusCancelled',
            defaultMessage: '注销',
          }),
        };
        return (
          <Tag color={colorMap[record.status] ?? 'default'}>
            {labelMap[record.status] ?? '-'}
          </Tag>
        );
      },
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.tenant.expireTime',
        defaultMessage: '到期时间',
      }),
      dataIndex: 'expireTime',
      search: false,
      width: 120,
      render: (_, record) =>
        record.expireTime ? (
          record.expireTime
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.createTime',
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
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 120,
      render: (_, record) => [
        <Access key="edit" accessible={access.canTenantBtnUpdate}>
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
        <Access key="delete" accessible={access.canTenantBtnDelete}>
          <a onClick={() => handleDelete(record)}>
            {intl.formatMessage({
              id: 'pages.system.common.delete',
              defaultMessage: '删除',
            })}
          </a>
        </Access>,
      ],
    },
  ];

  return (
    <PageContainer
      header={{
        title: <FormattedMessage id="menu.tenants" defaultMessage="商户管理" />,
      }}
    >
      <ProTable<Sys.Tenant>
        headerTitle={intl.formatMessage({
          id: 'pages.system.tenant.title',
          defaultMessage: '商户列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        request={async (params) => {
          const res = await listTenants({
            page: params.current,
            size: params.pageSize,
            tenantName: params.tenantName,
            tenantCode: params.tenantCode,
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
          <Access key="add" accessible={access.canTenantBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.tenant.createTenant',
                defaultMessage: '新建商户',
              })}
            </Button>
          </Access>,
          <Access key="import" accessible={access.canTenantBtnImport}>
            <Button
              icon={<UploadOutlined />}
              onClick={() => setImportOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.system.tenant.import',
                defaultMessage: '导入',
              })}
            </Button>
          </Access>,
          <Access key="export" accessible={access.canTenantBtnExport}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              {intl.formatMessage({
                id: 'pages.system.tenant.export',
                defaultMessage: '导出',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<TenantFormValues>
        title={intl.formatMessage({
          id: 'pages.system.tenant.createTenant',
          defaultMessage: '新建商户',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createTenant({
            tenantName: values.tenantName as string,
            tenantCode: values.tenantCode as string,
            contactName: values.contactName as string | undefined,
            contactPhone: values.contactPhone as string | undefined,
            email: values.email as string | undefined,
            logo: values.logo as string | undefined,
            address: values.address as string | undefined,
            businessLicense: values.businessLicense as string | undefined,
            status: values.status ?? 1,
            expireTime: values.expireTime
              ? values.expireTime.format('YYYY-MM-DD')
              : null,
            remark: values.remark as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            if (res.data?.adminPassword) {
              setPasswordPrompt({
                username: res.data.adminUsername ?? 'admin',
                password: res.data.adminPassword,
                title: intl.formatMessage({
                  id: 'pages.system.tenant.createSuccessTitle',
                  defaultMessage: '商户创建成功',
                }),
                description: intl.formatMessage({
                  id: 'pages.system.tenant.adminCredentialTip',
                  defaultMessage: '管理员账号已创建，请保存以下登录信息。',
                }),
              });
              setPasswordOpen(true);
            }
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        <TenantFormFields />
      </ModalForm>

      <ModalForm<TenantFormValues>
        title={intl.formatMessage({
          id: 'pages.system.tenant.editTenant',
          defaultMessage: '编辑商户',
        })}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditing(undefined);
        }}
        initialValues={
          editing
            ? {
                ...editing,
                // 接口给的是字符串，DatePicker 只认 dayjs
                expireTime: editing.expireTime
                  ? dayjs(editing.expireTime)
                  : undefined,
              }
            : undefined
        }
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!editing) return false;
          const res = await updateTenant(editing.id, {
            tenantName: values.tenantName as string,
            tenantCode: values.tenantCode as string,
            contactName: values.contactName as string | undefined,
            contactPhone: values.contactPhone as string | undefined,
            email: values.email as string | undefined,
            logo: values.logo as string | undefined,
            address: values.address as string | undefined,
            businessLicense: values.businessLicense as string | undefined,
            status: values.status ?? 1,
            expireTime: values.expireTime
              ? values.expireTime.format('YYYY-MM-DD')
              : null,
            remark: values.remark as string | undefined,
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
        <TenantFormFields />
      </ModalForm>

      <ImportExcelModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={() => actionRef.current?.reload()}
        title={intl.formatMessage({
          id: 'pages.system.tenant.importTitle',
          defaultMessage: '批量导入商户',
        })}
        templateFileName="tenants-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: 'pages.system.tenant.tenantCode',
          defaultMessage: '商户编码',
        })}
        formatHint={intl.formatMessage({
          id: 'pages.system.tenant.importFormatHint',
          defaultMessage:
            '列顺序：商户名称 | 商户编码 | 联系人 | 联系电话 | 商户邮箱 | 商户Logo地址 | 商户地址 | 营业执照编号 | 状态 | 到期时间 | 备注。商户编码全局唯一；状态填 正常 / 禁用 / 注销；到期时间填 yyyy-MM-dd，留空表示长期有效。',
        })}
        upload={importTenants}
        downloadTemplate={downloadTenantImportTemplate}
      />

      <PasswordResultModal
        open={passwordOpen}
        title={passwordPrompt?.title}
        description={passwordPrompt?.description}
        result={passwordPrompt}
        onClose={() => setPasswordOpen(false)}
      />
    </PageContainer>
  );
};

export default Tenant;
