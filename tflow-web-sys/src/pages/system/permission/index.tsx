import {
  DownloadOutlined,
  DownOutlined,
  ExpandAltOutlined,
  PlusOutlined,
  ShrinkOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormDependency,
  ProFormDigit,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProFormTreeSelect,
  ProTable,
} from '@ant-design/pro-components';
import { FormattedMessage, useAccess, useIntl, useModel } from '@umijs/max';
import type { MenuProps } from 'antd';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Dropdown,
  Modal,
  Select,
  Space,
  Tag,
} from 'antd';
import dayjs from 'dayjs';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { listAllClients, listSelfClients } from '@/services/client/clients';
import { listMenus } from '@/services/system/menus';
import {
  createPermission,
  deletePermissions,
  downloadPermissionImportTemplate,
  exportPermissions,
  importPermissions,
  listAllPermissions,
  updatePermission,
} from '@/services/system/permissions';
import { renderMenuIcon } from '@/utils/menuIcons';
import { getCurrentTenantId } from '@/utils/tenantContext';
import ImportExcelModal from '../components/ImportExcelModal';
import MenuIconSelect from '../components/MenuIconSelect';
import {
  buildPermissionTree,
  collectMatchedAncestorIds,
  collectPermissionIds,
  excludePermissionSubtree,
  filterPermissionTree,
  toPermissionTreeOptions,
} from '../utils';

/** 收集树中所有节点的 id */
const allPermissionIds = (nodes: Sys.PermissionNode[]): number[] =>
  nodes.flatMap((n) => [n.id, ...allPermissionIds(n.children ?? [])]);

/** 菜单类型：由 permType + 是否顶级推导 */
type MenuType = 'top' | 'sub' | 'button' | 'api' | 'data';

const menuTypeOf = (record: Sys.PermissionNode): MenuType => {
  if (record.permType === 'api') return 'api';
  if (record.permType === 'button') return 'button';
  if (record.permType === 'data') return 'data';
  return record.parentId ? 'sub' : 'top';
};

const menuTypeColor: Record<MenuType, string> = {
  top: 'blue',
  sub: 'cyan',
  button: 'green',
  api: 'purple',
  data: 'gold',
};

const methodColor: Record<string, string> = {
  GET: 'green',
  POST: 'blue',
  PUT: 'orange',
  DELETE: 'red',
  PATCH: 'purple',
};

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

/** 平台租户 id：只有平台用户能改「平台专属」 */
const PLATFORM_TENANT_ID = 1;

/**
 * 表单值：「平台专属」用 boolean（Switch），提交前再转成接口要的 1 / 0。
 */
type PermFormValues = Omit<Sys.Permission, 'isPlatformOnly'> & {
  isPlatformOnly?: boolean;
};

/** 下拉选项：client 主键 → clientId 字符串 */
type ClientOption = { value: number; label: string };

/**
 * 「平台专属」的值怎么取：
 * - 平台用户（tenantId=1）：取表单里的选择
 * - 非平台用户：新建固定「否」；编辑保持原值不动（只读 ≠ 把它改成否）
 */
const resolvePlatformOnly = (
  values: Partial<PermFormValues>,
  editing: Sys.Permission | undefined,
  canEdit: boolean,
): number => {
  if (canEdit) return values.isPlatformOnly ? 1 : 0;
  if (editing) return editing.isPlatformOnly ?? 0;
  return 0;
};

/** 提交前按权限类型裁剪字段：接口只要方法+路径，菜单/按钮才要图标和组件 */
const buildPayload = (
  values: Partial<PermFormValues>,
  editing: Sys.Permission | undefined,
  canEditPlatformOnly: boolean,
) => {
  const permType = values.permType ?? 'menu';
  const base = {
    clientId: values.clientId as number,
    permCode: values.permCode as string,
    permName: values.permName as string,
    permType,
    parentId: values.parentId ? Number(values.parentId) : null,
    path: values.path as string | undefined,
    isPlatformOnly: resolvePlatformOnly(values, editing, canEditPlatformOnly),
    sort: values.sort ?? 0,
  };
  if (permType === 'api') {
    return { ...base, httpMethod: values.httpMethod as string | undefined };
  }
  return {
    ...base,
    icon: values.icon as string | undefined,
    component: values.component as string | undefined,
  };
};

/** 新增 / 编辑弹窗共用的字段 */
const PermFields: React.FC<{
  /** 全量权限（菜单 + 按钮 + 接口），上级权限下拉从这里按 client 组树 */
  permRows: Sys.Permission[];
  clientOptions: ClientOption[];
  /** 编辑时传记录 id：上级权限里要剔除自己和自己的下级，避免形成环 */
  editingId?: number;
  /** 编辑时不允许改归属 client（后端支持迁移，但菜单管理页不做搬移） */
  clientDisabled?: boolean;
  /** 「平台专属」能不能改：只有平台用户（tenantId=1）能改 */
  canEditPlatformOnly?: boolean;
}> = ({
  permRows,
  clientOptions,
  editingId,
  clientDisabled,
  canEditPlatformOnly,
}) => {
  const intl = useIntl();

  const typeOptions = [
    {
      value: 'menu',
      label: intl.formatMessage({
        id: 'pages.system.permission.typeMenu',
        defaultMessage: '菜单',
      }),
    },
    {
      value: 'button',
      label: intl.formatMessage({
        id: 'pages.system.permission.typeButton',
        defaultMessage: '按钮',
      }),
    },
    {
      value: 'api',
      label: intl.formatMessage({
        id: 'pages.system.permission.typeApi',
        defaultMessage: '接口',
      }),
    },
    {
      value: 'data',
      label: intl.formatMessage({
        id: 'pages.system.permission.typeData',
        defaultMessage: '数据',
      }),
    },
  ];

  const methodOptions = HTTP_METHODS.map((m) => ({ value: m, label: m }));

  return (
    <>
      <ProFormText
        name="permName"
        label={intl.formatMessage({
          id: 'pages.system.permission.permName',
          defaultMessage: '权限名称',
        })}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="permCode"
        label={intl.formatMessage({
          id: 'pages.system.permission.permCode',
          defaultMessage: '权限标识',
        })}
        rules={[{ required: true }]}
      />
      <ProFormSelect
        name="clientId"
        label={intl.formatMessage({
          id: 'pages.system.permission.client',
          defaultMessage: '所属客户端',
        })}
        placeholder={intl.formatMessage({
          id: 'pages.system.permission.clientPlaceholder',
          defaultMessage: '请选择所属客户端',
        })}
        options={clientOptions}
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.system.permission.clientRequired',
              defaultMessage: '请选择所属客户端',
            }),
          },
        ]}
        disabled={clientDisabled}
      />
      <ProFormDependency name={['clientId']}>
        {({ clientId }: { clientId?: number }) => {
          // 上级权限必须是同一个 client 下的菜单（接口/按钮不能作为上级），
          // 所以按当前选择的 client 过滤出菜单再组树；编辑时还要剔掉自己和
          // 自己的下级，避免形成环
          const menus = permRows.filter(
            (p) =>
              p.permType === 'menu' &&
              (clientId === undefined || p.clientId === clientId),
          );
          const menuTree = buildPermissionTree(menus);
          const excluded =
            editingId === undefined
              ? undefined
              : collectPermissionIds(menuTree, editingId);
          return (
            <ProFormTreeSelect
              name="parentId"
              label={intl.formatMessage({
                id: 'pages.system.permission.parentPerm',
                defaultMessage: '上级权限',
              })}
              allowClear
              fieldProps={{
                treeData: toPermissionTreeOptions(
                  excluded
                    ? excludePermissionSubtree(menuTree, excluded)
                    : menuTree,
                ),
                treeDefaultExpandAll: true,
                showSearch: { treeNodeFilterProp: 'label' },
              }}
            />
          );
        }}
      </ProFormDependency>
      <ProFormSelect
        name="permType"
        label={intl.formatMessage({
          id: 'pages.system.permission.permType',
          defaultMessage: '权限类型',
        })}
        options={typeOptions}
        rules={[{ required: true }]}
      />
      <ProFormDependency name={['permType']}>
        {({ permType }: { permType?: string }) =>
          permType === 'api' ? (
            <>
              <ProFormSelect
                name="httpMethod"
                label={intl.formatMessage({
                  id: 'pages.system.permission.httpMethod',
                  defaultMessage: '请求方法',
                })}
                options={methodOptions}
                rules={[{ required: true }]}
              />
              <ProFormText
                name="path"
                label={intl.formatMessage({
                  id: 'pages.system.permission.apiPath',
                  defaultMessage: '接口路径',
                })}
                rules={[{ required: true }]}
              />
            </>
          ) : permType === 'data' ? null : (
            <>
              <MenuIconSelect
                name="icon"
                label={intl.formatMessage({
                  id: 'pages.system.permission.icon',
                  defaultMessage: '图标',
                })}
              />
              <ProFormText
                name="component"
                label={intl.formatMessage({
                  id: 'pages.system.permission.component',
                  defaultMessage: '组件',
                })}
              />
              <ProFormText
                name="path"
                label={intl.formatMessage({
                  id: 'pages.system.permission.path',
                  defaultMessage: '路径',
                })}
              />
            </>
          )
        }
      </ProFormDependency>
      <ProFormSwitch
        name="isPlatformOnly"
        label={intl.formatMessage({
          id: 'pages.system.permission.isPlatformOnly',
          defaultMessage: '平台专属',
        })}
        checkedChildren={intl.formatMessage({
          id: 'pages.system.permission.yes',
          defaultMessage: '是',
        })}
        unCheckedChildren={intl.formatMessage({
          id: 'pages.system.permission.no',
          defaultMessage: '否',
        })}
        tooltip={intl.formatMessage({
          id: 'pages.system.permission.isPlatformOnlyTip',
          defaultMessage: '仅平台可用的权限；非平台用户只能查看，不能修改',
        })}
        fieldProps={{ disabled: !canEditPlatformOnly }}
      />
      <ProFormDigit
        name="sort"
        label={intl.formatMessage({
          id: 'pages.system.permission.sort',
          defaultMessage: '排序',
        })}
        min={0}
      />
    </>
  );
};

/** 菜单管理：菜单 / 按钮 / 接口权限合并成一棵树 */
const Permission: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const { initialState, setInitialState } = useModel('@@initialState');
  const actionRef = useRef<ActionType | undefined>(undefined);
  /** 完整权限树（菜单 + 按钮 + 接口） */
  const [tree, setTree] = useState<Sys.PermissionNode[]>([]);
  /** 当前作用域的全量权限（菜单 + 按钮 + 接口），弹窗里按 client 重新组树 */
  const [rows, setRows] = useState<Sys.Permission[]>([]);
  /** 页面上的 client 过滤；undefined = 全部 client */
  const [clientId, setClientId] = useState<number | undefined>();
  const [clientOptions, setClientOptions] = useState<ClientOption[]>([]);
  /**
   * 接口返回的全部 client（本商户的 + 平台公共的）。
   *
   * <p>只用于把表格里的 {@code clientId} 显示成名字 —— 下拉里只留当前商户的，
   * 但「全部客户端」视图仍可能带着平台 client 的行，名字得能查出来。
   */
  const [clients, setClients] = useState<Client.Client[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  /** 删除弹窗 */
  const [deleteOpen, setDeleteOpen] = useState(false);
  /** 待删除的权限 id */
  const [deleteIds, setDeleteIds] = useState<number[]>([]);
  /** 单个删除时展示的权限名 */
  const [deleteName, setDeleteName] = useState('');
  /** 是否级联删除下级权限 */
  const [deleteCascade, setDeleteCascade] = useState(false);
  /** 是否解除权限与角色的关联关系 */
  const [deleteUnbindRoles, setDeleteUnbindRoles] = useState(false);
  /** 删除进行中 */
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState<Sys.Permission | undefined>();
  /** 新增时的上级菜单 */
  const [createParent, setCreateParent] = useState<
    Sys.Permission | undefined
  >();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 「批量导入菜单」弹窗 */
  const [importOpen, setImportOpen] = useState(false);

  /**
   * 「平台专属」能不能改：只有平台（tenantId=1）能改。
   * 拿不到 tenantId 时按非平台处理（字段锁定），避免误开放。
   */
  const canEditPlatformOnly =
    Number(initialState?.currentUser?.tenantId) === PLATFORM_TENANT_ID;

  /**
   * 当前视角的商户 id —— 平台用户取顶栏选中的商户，其他用户取自己所属的商户。
   *
   * <p>菜单只配自己名下的 client：{@code /clients/all} 为了「角色授权」
   * （商户可以给自己分配平台 client 的权限）会一并返回平台公共 client，
   * 这里按 {@code tenantId} 过滤掉。拿不到租户时不筛，避免下拉直接空掉。
   */
  const currentTenantId = useMemo(() => {
    const own = Number(initialState?.currentUser?.tenantId);
    if (!Number.isFinite(own)) {
      return undefined;
    }
    return own === PLATFORM_TENANT_ID
      ? Number(getCurrentTenantId() ?? PLATFORM_TENANT_ID)
      : own;
  }, [initialState?.currentUser?.tenantId]);

  const load = useCallback(async (scopeClientId?: number) => {
    const res = await listAllPermissions(
      scopeClientId === undefined ? undefined : { clientId: scopeClientId },
    );
    const rows = res?.data ?? [];
    setRows(rows);
    const next = buildPermissionTree(rows);
    setTree(next);
    return next;
  }, []);

  /** client 下拉选项：只留当前商户的 client（平台公共 client 不进菜单管理） */
  useEffect(() => {
    listSelfClients().then((res) => {
      const list = res?.data ?? [];
      setClients(list);
      const options = list
        .filter(
          (c) =>
            currentTenantId === undefined ||
            Number(c.tenantId) === currentTenantId,
        )
        .map((c) => ({ value: c.id, label: c.clientId }));
      setClientOptions(options);
      // 默认选中第一个 client
      setClientId((prev) => prev ?? options[0]?.value);
    });
  }, [currentTenantId]);

  /** 新增弹窗的初始值：父级取自「新增子菜单」的来源菜单 */
  const createInitialValues = useMemo(
    () => ({
      parentId: createParent?.id,
      // 从某一行的「新增子菜单」进来时，默认跟来源菜单同一个 client
      clientId: createParent?.clientId ?? clientId,
      permType: 'menu' as const,
      // 新建一律默认「否」；平台用户可以改成「是」，非平台用户改不了
      isPlatformOnly: false,
      sort: 0,
    }),
    [createParent, clientId],
  );

  /** 菜单改动后同步刷新侧边栏（侧边栏渲染的就是这份数据） */
  const refreshMenu = useCallback(async () => {
    const res = await listMenus();
    setInitialState((s) => ({ ...s, menuTree: res?.data ?? [] }));
  }, [setInitialState]);

  /**
   * 删除权限。单个删除和批量删除共用一个弹窗，
   * 弹窗里的两个开关对应后端的 cascade / unbindRoles 参数。
   */
  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await deletePermissions({
        ids: deleteIds,
        cascade: deleteCascade,
        unbindRoles: deleteUnbindRoles,
      });
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.system.common.deleteSuccess',
            defaultMessage: '删除成功',
          }),
        );
        setDeleteOpen(false);
        setDeleteIds([]);
        setSelectedRowKeys([]);
        await refreshMenu();
        actionRef.current?.reload();
      }
    } catch {
      // 失败提示由全局 errorHandler 统一处理，弹窗保留，方便改开关重试
    } finally {
      setDeleting(false);
    }
  };

  /** 打开删除弹窗；单个删除时带上权限名 */
  const openDelete = (ids: number[], name?: string) => {
    setDeleteIds(ids);
    setDeleteName(name ?? '');
    setDeleteOpen(true);
  };

  /** 导出权限（后端生成 xlsx，列与导入模板一致；跟随页面上的 client 过滤） */
  const handleExport = async () => {
    try {
      const blob = await exportPermissions(
        clientId === undefined ? undefined : { clientId },
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `permissions-${dayjs().format('YYYYMMDD')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: 'pages.system.permission.exportSuccess',
          defaultMessage: '导出成功',
        }),
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const menuTypeLabel = (type: MenuType) => {
    const map: Record<MenuType, { id: string; defaultMessage: string }> = {
      top: {
        id: 'pages.system.permission.typeTopMenu',
        defaultMessage: '一级菜单',
      },
      sub: {
        id: 'pages.system.permission.typeSubMenu',
        defaultMessage: '子菜单',
      },
      button: {
        id: 'pages.system.permission.typeButton',
        defaultMessage: '按钮',
      },
      api: {
        id: 'pages.system.permission.typeApi',
        defaultMessage: '接口',
      },
      data: {
        id: 'pages.system.permission.typeData',
        defaultMessage: '数据',
      },
    };
    return intl.formatMessage(map[type]);
  };

  const columns: ProColumns<Sys.PermissionNode>[] = [
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.menuName',
        defaultMessage: '菜单名称',
      }),
      dataIndex: 'permName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.permCode',
        defaultMessage: '权限标识',
      }),
      dataIndex: 'permCode',
      ellipsis: true,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.client',
        defaultMessage: '所属客户端',
      }),
      dataIndex: 'clientId',
      search: false,
      width: 140,
      render: (_, record) =>
        clients.find((c) => c.id === record.clientId)?.clientId ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.menuType',
        defaultMessage: '菜单类型',
      }),
      dataIndex: 'permType',
      search: false,
      width: 100,
      render: (_, record) => {
        const type = menuTypeOf(record);
        return <Tag color={menuTypeColor[type]}>{menuTypeLabel(type)}</Tag>;
      },
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.icon',
        defaultMessage: '图标',
      }),
      dataIndex: 'icon',
      search: false,
      width: 70,
      render: (_, record) => renderMenuIcon(record.icon) ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.component',
        defaultMessage: '组件',
      }),
      dataIndex: 'component',
      search: false,
      ellipsis: true,
      render: (_, record) => record.component ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.path',
        defaultMessage: '路径',
      }),
      dataIndex: 'path',
      search: false,
      ellipsis: true,
      render: (_, record) => {
        if (!record.path) return '-';
        if (record.permType !== 'api') return record.path;
        return (
          <Space size={4}>
            {record.httpMethod ? (
              <Tag color={methodColor[record.httpMethod] ?? 'default'}>
                {record.httpMethod}
              </Tag>
            ) : null}
            <span>{record.path}</span>
          </Space>
        );
      },
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.permission.sort',
        defaultMessage: '排序',
      }),
      dataIndex: 'sort',
      search: false,
      width: 80,
    },
    {
      title: intl.formatMessage({
        id: 'pages.system.common.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 140,
      render: (_, record) => {
        const actions: React.ReactNode[] = [];
        if (access.canPermBtnUpdate) {
          actions.push(
            <a
              key="edit"
              onClick={() => {
                setEditing(record);
                setEditOpen(true);
              }}
            >
              {intl.formatMessage({
                id: 'pages.system.common.edit',
                defaultMessage: '编辑',
              })}
            </a>,
          );
        }

        const moreItems: MenuProps['items'] = [];
        // 只有菜单能作为上级，接口/按钮行不提供「新增子菜单」
        if (access.canPermBtnCreate && record.permType === 'menu') {
          moreItems.push({
            key: 'addChild',
            label: intl.formatMessage({
              id: 'pages.system.permission.addChildMenu',
              defaultMessage: '新增子菜单',
            }),
          });
        }
        if (access.canPermBtnDelete) {
          moreItems.push({
            key: 'delete',
            danger: true,
            label: intl.formatMessage({
              id: 'pages.system.common.delete',
              defaultMessage: '删除',
            }),
          });
        }
        if (moreItems.length > 0) {
          actions.push(
            <Dropdown
              key="more"
              menu={{
                items: moreItems,
                onClick: ({ key }) => {
                  if (key === 'addChild') {
                    setCreateParent(record);
                    setCreateOpen(true);
                    return;
                  }
                  if (key === 'delete')
                    openDelete([record.id], record.permName);
                },
              }}
            >
              <a>
                {intl.formatMessage({
                  id: 'pages.system.permission.more',
                  defaultMessage: '更多',
                })}
                <DownOutlined style={{ marginInlineStart: 4 }} />
              </a>
            </Dropdown>,
          );
        }
        return actions;
      },
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage
            id="menu.system.permission"
            defaultMessage="菜单管理"
          />
        ),
      }}
    >
      <div className="[&_.ant-pro-table-alert]:bg-transparent [&_.ant-pro-table-alert-container]:p-0">
        <ProTable<Sys.PermissionNode>
          actionRef={actionRef}
          rowKey="id"
          search={{ labelWidth: 'auto' }}
          columns={columns}
          pagination={false}
          // client 过滤放在这里：值变化会自动触发重新请求
          params={{ clientId }}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys),
          }}
          tableAlertOptionRender={false}
          tableAlertRender={({ selectedRowKeys: keys }) => (
            <Alert
              type="info"
              showIcon
              title={
                keys.length > 0
                  ? intl.formatMessage(
                      {
                        id: 'pages.system.permission.selectedCount',
                        defaultMessage: '已选中 {count} 项',
                      },
                      { count: keys.length },
                    )
                  : intl.formatMessage({
                      id: 'pages.system.permission.noSelection',
                      defaultMessage: '未选中任何数据',
                    })
              }
              action={
                access.canPermBtnDelete ? (
                  <Button danger onClick={() => openDelete(keys.map(Number))}>
                    {intl.formatMessage({
                      id: 'pages.system.permission.batchDelete',
                      defaultMessage: '批量删除',
                    })}
                  </Button>
                ) : null
              }
            />
          )}
          expandable={{
            expandedRowKeys: expandedKeys,
            onExpandedRowsChange: (keys) => setExpandedKeys(keys as number[]),
          }}
          request={async (params) => {
            // client 下拉还没加载出来时先不请求：避免先渲染一遍「全部客户端」的树
            if (!clientOptions.length) {
              return { data: [], success: true, total: 0 };
            }
            const next = await load(params.clientId);
            const search = {
              permName: params.permName ?? '',
              permCode: params.permCode ?? '',
            };
            const filtered = filterPermissionTree(next, search);
            // 默认全部折叠；带条件时展开命中路径，否则匹配到的子节点藏在父节点里看不见
            setExpandedKeys(
              search.permName || search.permCode
                ? collectMatchedAncestorIds(filtered, search)
                : [],
            );
            return {
              data: filtered,
              success: true,
              total: filtered.length,
            };
          }}
          toolbar={{
            title: (
              <Space>
                <Select
                  allowClear
                  style={{ minWidth: 180 }}
                  placeholder={intl.formatMessage({
                    id: 'pages.system.permission.clientAll',
                    defaultMessage: '全部客户端',
                  })}
                  value={clientId}
                  options={clientOptions}
                  onChange={(next) => {
                    setClientId(next);
                    setSelectedRowKeys([]);
                  }}
                />
                {access.canPermBtnCreate ? (
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setCreateParent(undefined);
                      setCreateOpen(true);
                    }}
                  >
                    {intl.formatMessage({
                      id: 'pages.system.permission.addMenu',
                      defaultMessage: '新增菜单',
                    })}
                  </Button>
                ) : null}
                <Button
                  icon={<ExpandAltOutlined />}
                  onClick={() => setExpandedKeys(allPermissionIds(tree))}
                >
                  {intl.formatMessage({
                    id: 'pages.system.permission.expandAll',
                    defaultMessage: '展开全部',
                  })}
                </Button>
                <Button
                  icon={<ShrinkOutlined />}
                  onClick={() => setExpandedKeys([])}
                >
                  {intl.formatMessage({
                    id: 'pages.system.permission.collapseAll',
                    defaultMessage: '折叠全部',
                  })}
                </Button>
                {access.canPermBtnImport ? (
                  <Button
                    icon={<UploadOutlined />}
                    onClick={() => setImportOpen(true)}
                  >
                    {intl.formatMessage({
                      id: 'pages.system.permission.import',
                      defaultMessage: '导入',
                    })}
                  </Button>
                ) : null}
                {access.canPermBtnExport ? (
                  <Button icon={<DownloadOutlined />} onClick={handleExport}>
                    {intl.formatMessage({
                      id: 'pages.system.permission.export',
                      defaultMessage: '导出',
                    })}
                  </Button>
                ) : null}
              </Space>
            ),
          }}
        />
      </div>

      <ModalForm<PermFormValues>
        title={intl.formatMessage({
          id: 'pages.system.permission.addMenu',
          defaultMessage: '新增菜单',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        initialValues={createInitialValues}
        onFinish={async (values) => {
          const res = await createPermission(
            buildPayload(values, undefined, canEditPlatformOnly),
          );
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.createSuccess',
                defaultMessage: '创建成功',
              }),
            );
            await refreshMenu();
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        <PermFields
          permRows={rows}
          clientOptions={clientOptions}
          canEditPlatformOnly={canEditPlatformOnly}
        />
      </ModalForm>

      <ModalForm<PermFormValues>
        title={intl.formatMessage({
          id: 'pages.system.permission.editMenu',
          defaultMessage: '编辑菜单',
        })}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditing(undefined);
        }}
        initialValues={
          editing
            ? { ...editing, isPlatformOnly: Boolean(editing.isPlatformOnly) }
            : undefined
        }
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!editing) return false;
          const res = await updatePermission(
            editing.id,
            buildPayload(values, editing, canEditPlatformOnly),
          );
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.system.common.updateSuccess',
                defaultMessage: '更新成功',
              }),
            );
            await refreshMenu();
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        <PermFields
          permRows={rows}
          clientOptions={clientOptions}
          editingId={editing?.id}
          clientDisabled
          canEditPlatformOnly={canEditPlatformOnly}
        />
      </ModalForm>

      <Modal
        open={deleteOpen}
        title={intl.formatMessage({
          id: 'pages.system.permission.deleteTitle',
          defaultMessage: '删除权限',
        })}
        okText={intl.formatMessage({
          id: 'pages.system.common.delete',
          defaultMessage: '删除',
        })}
        okButtonProps={{ danger: true }}
        confirmLoading={deleting}
        onOk={handleDelete}
        onCancel={() => setDeleteOpen(false)}
        destroyOnHidden
      >
        <div className="mb-2">
          {deleteIds.length > 1
            ? intl.formatMessage(
                {
                  id: 'pages.system.permission.batchDeleteConfirm',
                  defaultMessage: '确认删除选中的 {count} 项权限？',
                },
                { count: deleteIds.length },
              )
            : intl.formatMessage({
                id: 'pages.system.common.deleteConfirm',
                defaultMessage: '确认删除？',
              })}
        </div>
        {deleteName ? (
          <div className="mb-2 break-all text-gray-500">{deleteName}</div>
        ) : null}
        <Checkbox
          className="block"
          checked={deleteCascade}
          onChange={(e) => setDeleteCascade(e.target.checked)}
        >
          {intl.formatMessage({
            id: 'pages.system.permission.cascadeDelete',
            defaultMessage: '同时删除这些权限的所有下级权限',
          })}
        </Checkbox>
        <Checkbox
          className="block"
          checked={deleteUnbindRoles}
          onChange={(e) => setDeleteUnbindRoles(e.target.checked)}
        >
          {intl.formatMessage({
            id: 'pages.system.permission.unbindRoles',
            defaultMessage: '同时解除这些权限与角色的关联关系',
          })}
        </Checkbox>
      </Modal>

      <ImportExcelModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={async () => {
          await refreshMenu();
          actionRef.current?.reload();
        }}
        title={intl.formatMessage({
          id: 'pages.system.permission.importTitle',
          defaultMessage: '批量导入菜单',
        })}
        templateFileName="permissions-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: 'pages.system.permission.permCode',
          defaultMessage: '权限标识',
        })}
        formatHint={intl.formatMessage({
          id: 'pages.system.permission.importFormatHint',
          defaultMessage:
            '列顺序：上级权限标识 | 权限名称 | 权限标识 | 权限类型 | 所属客户端 | 图标 | 组件 | 路径 | 请求方法 | 排序。上级权限标识留空表示顶级菜单，填了则必须是同一客户端下的菜单权限标识；权限类型填 菜单 / 按钮 / 接口；所属客户端填客户端 ID（如 admin-console）。',
        })}
        upload={importPermissions}
        downloadTemplate={downloadPermissionImportTemplate}
      />
    </PageContainer>
  );
};

export default Permission;
