import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  DrawerForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Form, Input, Tooltip } from 'antd';
import React, { useEffect, useMemo } from 'react';
import { getCurrentTenantId, isPlatformTenant } from '@/utils/tenantContext';
import type { TenantOption } from '../useTenantOptions';

interface ClientFormProps {
  open: boolean;
  current?: Partial<Client.Client> | null;
  /** 新建模式下预填字段（用于「复制为新客户端」流程） */
  initialValues?: Partial<Client.Client>;
  /** 商户下拉选项 —— 只有平台视角才有值 */
  tenantOptions?: TenantOption[];
  onFinish: (values: Partial<Client.Client>) => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
}

/**
 * 表单值：回调地址在界面上按行编辑（`redirectUris`），
 * 提交时再拼回接口用的逗号分隔字符串（`redirectUri`）。
 */
type ClientFormValues = Partial<Client.Client> & {
  /** 每行一个回调地址 */
  redirectUris?: string[];
};

/**
 * 逗号分隔的回调地址 → 每行一条。
 * 没有值时给一行空输入，打开抽屉就能直接填。
 */
const toRedirectRows = (value?: string | null): string[] => {
  const rows = (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return rows.length > 0 ? rows : [''];
};

/** 界面上的多行 → 接口用的逗号分隔字符串（空行丢弃） */
const toRedirectUri = (rows?: string[]): string =>
  (rows ?? [])
    .map((item) => item?.trim())
    .filter((item): item is string => Boolean(item))
    .join(',');

const PASSWORD_CHARSET =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@^~';
const PASSWORD_LENGTH = 16;

/** 从 a-zA-Z0-9#$%&@^~ 中随机生成 16 位密码 */
export const generatePassword = (length = PASSWORD_LENGTH): string => {
  let result = '';
  const chars = PASSWORD_CHARSET;
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const ClientForm: React.FC<ClientFormProps> = ({
  open,
  current,
  initialValues,
  tenantOptions,
  onFinish,
  onOpenChange,
}) => {
  const intl = useIntl();
  const isEdit = !!current?.id;
  const [form] = Form.useForm<ClientFormValues>();
  // 商户归属是平台视角才有的能力：普通商户只能建自己名下的 client。
  // 平台视角但拿不到商户列表（缺少 tenant:api:list）时也不显示 ——
  // 否则选项空着、又标了必填，新建会被卡死。这时提交不带 tenantId，
  // 后端落当前商户，行为和原来一致。
  const showTenant = isPlatformTenant() && (tenantOptions?.length ?? 0) > 0;

  /**
   * 编辑时记录可能属于别的商户（平台视角下列表是跨商户的）。
   * 如果商户列表没拉到（无 tenant:api:list 权限），至少把当前记录的那一项补上，
   * 免得下拉空白、用户以为数据丢了。
   */
  const tenantSelectOptions = useMemo<TenantOption[]>(() => {
    const options = tenantOptions ?? [];
    if (!current?.tenantId) return options;
    if (options.some((item) => item.value === current.tenantId)) return options;
    return [
      ...options,
      {
        value: current.tenantId,
        label: current.tenantName ?? `#${current.tenantId}`,
      },
    ];
  }, [tenantOptions, current]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    // 编辑 / 复制：把逗号分隔的回调地址拆成多行；新建：默认给一行空输入
    const source = current ?? initialValues;
    form.setFieldsValue(
      source
        ? {
            ...source,
            redirectUris: toRedirectRows(source.redirectUri),
          }
        : {
            redirectUris: [''],
            // 新建默认落在当前操作的商户（平台视角下顶栏选的那一家）
            tenantId: Number(getCurrentTenantId()) || undefined,
          },
    );
  }, [open, current, initialValues, form]);

  return (
    <DrawerForm<ClientFormValues>
      title={
        isEdit
          ? intl.formatMessage({
              id: 'pages.admin.clients.edit',
              defaultMessage: '编辑客户端',
            })
          : intl.formatMessage({
              id: 'pages.admin.clients.create',
              defaultMessage: '新建客户端',
            })
      }
      open={open}
      onOpenChange={onOpenChange}
      form={form}
      drawerProps={{ destroyOnHidden: true, width: 480 }}
      onFinish={async (values) => {
        const { redirectUris, ...rest } = values;
        // 多行 → 逗号分隔（后端 / auth-server 都按逗号拆分）
        const ok = await onFinish({
          ...rest,
          redirectUri: toRedirectUri(redirectUris),
        });
        return ok;
      }}
    >
      {showTenant && (
        <ProFormSelect
          name="tenantId"
          label={
            <FormattedMessage
              id="pages.admin.clients.tenant"
              defaultMessage="商户"
            />
          }
          options={tenantSelectOptions}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.clients.tenantRequired',
                defaultMessage: '请选择商户',
              }),
            },
          ]}
          // 归属建好后不给改：换个商户意味着换一份权限，挪动请到目标商户下重建
          disabled={isEdit}
          placeholder={intl.formatMessage({
            id: 'pages.admin.clients.tenantPlaceholder',
            defaultMessage: '请选择商户',
          })}
          tooltip={intl.formatMessage({
            id: 'pages.admin.clients.tenantTip',
            defaultMessage: '客户端归属于哪个商户。建好后归属不可修改。',
          })}
          fieldProps={{
            showSearch: true,
            // 选项值是数字 id，不指定按 label 过滤的话搜索框搜不到东西
            optionFilterProp: 'label',
          }}
        />
      )}
      <ProFormText
        name="clientId"
        label={
          <FormattedMessage
            id="pages.admin.clients.clientId"
            defaultMessage="客户端ID"
          />
        }
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.admin.clients.clientIdRequired',
              defaultMessage: '请输入客户端ID',
            }),
          },
        ]}
        disabled={isEdit}
        placeholder={intl.formatMessage({
          id: 'pages.admin.clients.clientIdPlaceholder',
          defaultMessage: '如: web-app',
        })}
      />
      {!isEdit && (
        <Form.Item
          name="clientSecret"
          label={
            <FormattedMessage
              id="pages.admin.clients.clientSecret"
              defaultMessage="客户端密钥"
            />
          }
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.admin.clients.clientSecretRequired',
                defaultMessage: '请输入客户端密钥',
              }),
            },
          ]}
        >
          <Input.Password
            placeholder={intl.formatMessage({
              id: 'pages.admin.clients.clientSecretRequired',
              defaultMessage: '请输入客户端密钥',
            })}
            addonAfter={
              <Button
                type="link"
                size="small"
                onClick={() =>
                  form.setFieldValue('clientSecret', generatePassword())
                }
              >
                <FormattedMessage
                  id="pages.admin.clients.generatePassword"
                  defaultMessage="生成"
                />
              </Button>
            }
          />
        </Form.Item>
      )}
      <ProFormText
        name="scope"
        label={
          <FormattedMessage
            id="pages.admin.clients.scope"
            defaultMessage="授权范围"
          />
        }
        tooltip={intl.formatMessage({
          id: 'pages.admin.clients.scopeTip',
          defaultMessage: '逗号分隔的 OAuth2 scope，如 user:read,order:write',
        })}
        placeholder={intl.formatMessage({
          id: 'pages.admin.clients.scopePlaceholder',
          defaultMessage: '如: user:read,order:read',
        })}
      />
      <ProFormText
        name="authorizedGrantTypes"
        label={
          <FormattedMessage
            id="pages.admin.clients.authorizedGrantTypes"
            defaultMessage="授权类型"
          />
        }
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.admin.clients.grantTypesRequired',
              defaultMessage: '请输入授权类型',
            }),
          },
        ]}
        tooltip={intl.formatMessage({
          id: 'pages.admin.clients.grantTypesTip',
          defaultMessage:
            '支持的授权类型: password, refresh_token, client_credentials, authorization_code, implicit',
        })}
        placeholder="password,refresh_token,client_credentials"
      />
      <Form.Item
        label={
          <FormattedMessage
            id="pages.admin.clients.redirectUri"
            defaultMessage="回调地址"
          />
        }
      >
        <Form.List name="redirectUris">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field) => (
                <div
                  key={field.key}
                  style={{ display: 'flex', gap: 8, marginBottom: 8 }}
                >
                  <Form.Item
                    name={field.name}
                    style={{ flex: 1, marginBottom: 0 }}
                  >
                    <Input
                      placeholder="https://example.com/callback"
                      allowClear
                    />
                  </Form.Item>
                  <Tooltip
                    title={intl.formatMessage({
                      id: 'pages.admin.clients.delete',
                      defaultMessage: '删除',
                    })}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(field.name)}
                    />
                  </Tooltip>
                </div>
              ))}
              <Button
                type="dashed"
                block
                icon={<PlusOutlined />}
                onClick={() => add('')}
              >
                <FormattedMessage
                  id="pages.admin.clients.redirectUriAdd"
                  defaultMessage="添加一行"
                />
              </Button>
            </>
          )}
        </Form.List>
      </Form.Item>
      <ProFormDigit
        name="accessTokenValidity"
        label={
          <FormattedMessage
            id="pages.admin.clients.accessTokenValidity"
            defaultMessage="Access Token 有效期(秒)"
          />
        }
        min={1}
        fieldProps={{ precision: 0 }}
      />
      <ProFormDigit
        name="refreshTokenValidity"
        label={
          <FormattedMessage
            id="pages.admin.clients.refreshTokenValidity"
            defaultMessage="Refresh Token 有效期(秒)"
          />
        }
        min={0}
        fieldProps={{ precision: 0 }}
      />
      <ProFormSelect
        name="status"
        label={
          <FormattedMessage
            id="pages.admin.clients.status"
            defaultMessage="状态"
          />
        }
        options={[
          {
            value: 1,
            label: intl.formatMessage({
              id: 'pages.admin.clients.statusEnabled',
              defaultMessage: '启用',
            }),
          },
          {
            value: 0,
            label: intl.formatMessage({
              id: 'pages.admin.clients.statusDisabled',
              defaultMessage: '禁用',
            }),
          },
        ]}
        initialValue={1}
      />
    </DrawerForm>
  );
};

export default ClientForm;
