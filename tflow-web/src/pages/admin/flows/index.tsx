import {
  CloudServerOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownOutlined,
  ExclamationCircleFilled,
  EyeOutlined,
  FormOutlined,
  PartitionOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import {
  Access,
  FormattedMessage,
  history,
  useAccess,
  useIntl,
} from '@umijs/max';
import type { MenuProps } from 'antd';
import { App, Button, Dropdown, Popconfirm, Tag } from 'antd';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import {
  activateFlowVersion,
  copyFlowVersion,
  createFlowDefinition,
  createFlowVersion,
  deleteFlowDefinition,
  deleteFlowVersion,
  deployFlowVersion,
  listFlowDefinitions,
  listFlowVersions,
  suspendFlowVersion,
  updateFlowDefinition,
  updateFlowVersion,
} from '@/services/flow/flows';
import { listAllForms } from '@/services/form/forms';
import { listDictOptions } from '@/services/system/dicts';
import FlowAuthDrawer from './components/FlowAuthDrawer';

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};

/** 流程分类的字典编码 —— 选项由「字典数据」页维护（人事 / 财务 / 行政 / IT / 其他） */
const FLOW_CATEGORY_DICT = 'flow_category';

/** flowKey 规则：小写字母、数字、点、横线、下划线，长度 1-50 */
const FLOW_KEY_PATTERN = /^[a-z0-9._-]{1,50}$/;

// 版本状态标签：0=草稿 default / 1=已部署 success / 2=挂起 warning
const STATUS_TAG_COLOR: Record<Flow.FlowVersionStatus, string> = {
  0: 'default',
  1: 'success',
  2: 'warning',
};

// 版本记录子表：每条主记录展开时显示
// refreshKey 由父组件传入：自增即触发版本列表重新拉取，
// 用于父级操作（新建版本/删除主记录等）刷新嵌套子表。
const VersionTable: React.FC<{
  definition: Flow.FlowDefinition;
  refreshKey: number;
  onChange: () => void;
}> = ({ definition, refreshKey, onChange }) => {
  const intl = useIntl();
  const access = useAccess();
  const { message, modal } = App.useApp();
  const [versions, setVersions] = useState<Flow.FlowVersion[]>([]);
  const [loading, setLoading] = useState(true);
  // 正在编辑的版本（弹窗里的版本描述）
  const [editingVersion, setEditingVersion] = useState<
    Flow.FlowVersion | undefined
  >();
  const [editVersionOpen, setEditVersionOpen] = useState(false);

  // 进入时拉取版本列表；并通过简单 effect 在依赖变化时刷新
  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listFlowVersions(definition.id).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (res?.success) setVersions(res.data ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [definition.id, refreshKey]);

  const reload = () => {
    setLoading(true);
    listFlowVersions(definition.id).then((res) => {
      setLoading(false);
      if (res?.success) {
        setVersions(res.data ?? []);
        onChange();
      }
    });
  };

  const handleCopy = async (versionId: number) => {
    const res = await copyFlowVersion(versionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.copySuccess',
          defaultMessage: '复制成功',
        }),
      );
      reload();
    }
  };

  const handleDeploy = async (versionId: number) => {
    const res = await deployFlowVersion(versionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.deploySuccess',
          defaultMessage: '部署成功',
        }),
      );
      reload();
    }
  };

  const handleSuspend = async (versionId: number) => {
    const res = await suspendFlowVersion(versionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.suspendSuccess',
          defaultMessage: '挂起成功',
        }),
      );
      reload();
    }
  };

  const handleActivate = async (versionId: number) => {
    const res = await activateFlowVersion(versionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.activateSuccess',
          defaultMessage: '激活成功',
        }),
      );
      reload();
    }
  };

  const handleDeleteVersion = async (versionId: number) => {
    const res = await deleteFlowVersion(versionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.deleteVersionSuccess',
          defaultMessage: '版本删除成功',
        }),
      );
      reload();
    }
  };

  /** 更新版本信息（描述 + 初始表单）；返回是否成功（决定编辑弹窗是否关闭） */
  const handleUpdateVersion = async (
    versionId: number,
    values: { description?: string; initialFormId?: number | null },
  ): Promise<boolean> => {
    const res = await updateFlowVersion(versionId, {
      description: values.description,
      // 清空初始表单时传 null（后端按 null = 清空处理）
      initialFormId: values.initialFormId ?? null,
    });
    if (!res?.success) return false;
    message.success(
      intl.formatMessage({
        id: 'pages.admin.flows.updateVersionSuccess',
        defaultMessage: '版本更新成功',
      }),
    );
    reload();
    return true;
  };

  const versionColumns: ProColumns<Flow.FlowVersion>[] = [
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.version',
        defaultMessage: '版本号',
      }),
      dataIndex: 'version',
      width: 90,
      render: (_, record) => `v${record.version}`,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      width: 100,
      render: (_, record) => {
        const label =
          record.status === 0
            ? intl.formatMessage({
                id: 'pages.admin.flows.draft',
                defaultMessage: '草稿',
              })
            : record.status === 1
              ? intl.formatMessage({
                  id: 'pages.admin.flows.deployed',
                  defaultMessage: '已部署',
                })
              : intl.formatMessage({
                  id: 'pages.admin.flows.suspended',
                  defaultMessage: '挂起',
                });
        return <Tag color={STATUS_TAG_COLOR[record.status]}>{label}</Tag>;
      },
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.versionDescription',
        defaultMessage: '版本描述',
      }),
      dataIndex: 'description',
      width: 200,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.initialForm',
        defaultMessage: '初始表单',
      }),
      dataIndex: 'initialFormName',
      width: 180,
      render: (_, record) => record.initialFormName ?? '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.deployTime',
        defaultMessage: '部署时间',
      }),
      dataIndex: 'deployedAt',
      width: 170,
      render: (_, record) => formatDateTime(record.deployedAt),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 160,
      render: (_, record) => {
        // 当前生效版本（后端 latestVersion = 已部署版本中 version 最大的一条）
        const isLatest = record.version === definition.latestVersion;
        const isDraft = record.status === 0;
        const isDeployed = record.status === 1;
        const isSuspended = record.status === 2;
        // 管理表单 / 设计流程：仅草稿版本可进入（已部署/挂起版本已固化，不开放设计入口）
        // BPMN 设计器（bpmn-js）：「设计流程」入口
        const bpmnDesignerUrl = `/process/flows/bpmn-designer?flowId=${encodeURIComponent(String(definition.id))}&versionId=${encodeURIComponent(String(record.id))}`;
        const formsUrl = `/process/flows/forms?flowId=${encodeURIComponent(String(definition.id))}&versionId=${encodeURIComponent(String(record.id))}`;

        // 「更多」下拉：管理表单 / 设计流程 / 复制 / 部署 / 挂起 / 激活 / 删除 / 查看
        const items: MenuProps['items'] = [];
        if (isDraft && access.canFlowUpdate) {
          items.push({
            key: 'manageForms',
            icon: <FormOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.manageForms',
              defaultMessage: '管理表单',
            }),
          });
        }
        if (isDraft && access.canFlowDiagram) {
          items.push({
            key: 'designFlow',
            icon: <PartitionOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.designFlow',
              defaultMessage: '设计流程',
            }),
          });
        }
        if (!isDraft && access.canFlowCopy) {
          items.push({
            key: 'copy',
            icon: <CopyOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.copy',
              defaultMessage: '复制',
            }),
          });
        }
        if (isDraft && access.canFlowDeploy) {
          items.push({
            key: 'deploy',
            icon: <CloudServerOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.deployVersion',
              defaultMessage: '部署版本',
            }),
          });
        }
        if (isDeployed && isLatest && access.canFlowUndeploy) {
          items.push({
            key: 'suspend',
            icon: <PauseOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.suspend',
              defaultMessage: '挂起',
            }),
          });
        }
        if (isSuspended && access.canFlowDeploy) {
          items.push({
            key: 'activate',
            icon: <PlayCircleOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.activateVersion',
              defaultMessage: '激活版本',
            }),
          });
        }
        if (isDraft && access.canFlowDelete) {
          items.push({
            key: 'deleteVersion',
            icon: <DeleteOutlined />,
            danger: true,
            label: intl.formatMessage({
              id: 'pages.admin.flows.deleteVersion',
              defaultMessage: '删除版本',
            }),
          });
        }
        // 已部署/挂起版本：打开流程设计器 / 表单列表（只读）
        if (!isDraft && access.canFlowDiagram) {
          items.push({
            key: 'viewFlow',
            icon: <EyeOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.viewFlow',
              defaultMessage: '查看流程',
            }),
          });
          items.push({
            key: 'viewForms',
            icon: <EyeOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.viewForms',
              defaultMessage: '查看表单',
            }),
          });
        }

        // 下拉菜单项里放不了 Popconfirm（菜单一收起气泡就跟着卸载），
        // 需要二次确认的操作统一走确认弹窗
        const onMenuClick: MenuProps['onClick'] = ({ key }) => {
          if (key === 'manageForms' || key === 'viewForms') {
            history.push(formsUrl);
          } else if (key === 'designFlow') {
            history.push(bpmnDesignerUrl);
          } else if (key === 'viewFlow') {
            // 已部署 / 挂起版本：进同一个设计器页面，只读模式（画布可看，写操作不可用）
            history.push(`${bpmnDesignerUrl}&mode=view`);
          } else if (key === 'copy') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.copyConfirm',
                defaultMessage: '确认基于此版本创建新草稿版本?',
              }),
              icon: <ExclamationCircleFilled />,
              onOk: () => handleCopy(record.id),
            });
          } else if (key === 'deploy') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.deployConfirm',
                defaultMessage: '确认部署此版本?',
              }),
              icon: <ExclamationCircleFilled />,
              onOk: () => handleDeploy(record.id),
            });
          } else if (key === 'suspend') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.suspendConfirm',
                defaultMessage: '确认挂起此版本?',
              }),
              icon: <ExclamationCircleFilled />,
              onOk: () => handleSuspend(record.id),
            });
          } else if (key === 'activate') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.activateConfirm',
                defaultMessage: '确认激活此版本?',
              }),
              icon: <ExclamationCircleFilled />,
              onOk: () => handleActivate(record.id),
            });
          } else if (key === 'deleteVersion') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.deleteVersionConfirm',
                defaultMessage: '确认删除该草稿版本?',
              }),
              icon: <ExclamationCircleFilled />,
              okType: 'danger',
              onOk: () => handleDeleteVersion(record.id),
            });
          }
        };

        return [
          access.canFlowEditVersion ? (
            <a
              key="editVersion"
              onClick={() => {
                setEditingVersion(record);
                setEditVersionOpen(true);
              }}
            >
              {intl.formatMessage({
                id: 'pages.admin.flows.edit',
                defaultMessage: '编辑',
              })}
            </a>
          ) : null,
          items.length > 0 ? (
            <Dropdown
              key="more"
              trigger={['click']}
              menu={{ items, onClick: onMenuClick }}
            >
              <a>
                {intl.formatMessage({
                  id: 'pages.system.common.more',
                  defaultMessage: '更多',
                })}
                <DownOutlined style={{ marginInlineStart: 4 }} />
              </a>
            </Dropdown>
          ) : null,
        ];
      },
    },
  ];

  return (
    <>
      <ProTable<Flow.FlowVersion>
        size="small"
        loading={loading}
        dataSource={versions}
        rowKey="id"
        pagination={false}
        search={false}
        options={false}
        columns={versionColumns}
        locale={{
          emptyText: intl.formatMessage({
            id: 'pages.admin.flows.noVersions',
            defaultMessage: '暂无版本',
          }),
        }}
      />

      <ModalForm<Flow.FlowVersion>
        title={intl.formatMessage({
          id: 'pages.admin.flows.editVersion',
          defaultMessage: '编辑版本',
        })}
        open={editVersionOpen}
        onOpenChange={(open) => {
          setEditVersionOpen(open);
          if (!open) setEditingVersion(undefined);
        }}
        initialValues={editingVersion}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!editingVersion) return false;
          return handleUpdateVersion(editingVersion.id, {
            description: values.description as string | undefined,
            initialFormId: values.initialFormId as number | null | undefined,
          });
        }}
      >
        <ProFormTextArea
          name="description"
          label={intl.formatMessage({
            id: 'pages.admin.flows.versionDescription',
            defaultMessage: '版本描述',
          })}
        />
        {/* 初始表单：只能从当前版本下的表单里选 */}
        <ProFormSelect
          name="initialFormId"
          label={intl.formatMessage({
            id: 'pages.admin.flows.initialForm',
            defaultMessage: '初始表单',
          })}
          placeholder={intl.formatMessage({
            id: 'pages.admin.flows.initialFormPlaceholder',
            defaultMessage: '请选择当前版本下的表单',
          })}
          showSearch
          allowClear
          fieldProps={{ filterOption: true }}
          request={async () => {
            if (!editingVersion) return [];
            const res = await listAllForms(definition.id, editingVersion.id);
            return (res?.data ?? []).map((form) => ({
              label: `${form.name} (${form.formKey})`,
              value: form.id,
            }));
          }}
        />
      </ModalForm>
    </>
  );
};

const Flows: React.FC = () => {
  const intl = useIntl();
  const requiredMessage = intl.formatMessage({
    id: 'pages.admin.flows.required',
    defaultMessage: '必填',
  });
  const flowKeyPatternMessage = intl.formatMessage({
    id: 'pages.admin.flows.flowKeyPattern',
    defaultMessage: '仅小写字母、数字、. _ - ，长度 1-50',
  });
  const access = useAccess();
  const { message, modal } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Flow.FlowDefinition | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<readonly React.Key[]>([]);
  // 分类下拉来自字典 flow_category —— 在「字典数据」页维护，这里不再写死
  const [categoryOptions, setCategoryOptions] = useState<
    { label: string; value: string }[]
  >([]);
  // 授权抽屉的目标流程定义
  const [authTarget, setAuthTarget] = useState<
    Flow.FlowDefinition | undefined
  >();

  React.useEffect(() => {
    listDictOptions(FLOW_CATEGORY_DICT).then((res) => {
      setCategoryOptions(res?.data ?? []);
    });
  }, []);
  // 嵌套子表刷新触发器：key 自增即触发对应 definition 的版本表重新拉取
  const [versionRefreshKey, setVersionRefreshKey] = useState<
    Record<number, number>
  >({});
  const bumpVersionRefresh = (definitionId: number) =>
    setVersionRefreshKey((prev) => ({
      ...prev,
      [definitionId]: (prev[definitionId] ?? 0) + 1,
    }));

  // 创建新版本：服务端校验最新版本非草稿，否则返回 FLOW-400
  const handleCreateVersion = async (definitionId: number) => {
    const res = await createFlowVersion(definitionId);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.newVersionSuccess',
          defaultMessage: '新版本创建成功',
        }),
      );
      // 主表刷新 + 嵌套子表刷新（针对此 definition）
      bumpVersionRefresh(definitionId);
      actionRef.current?.reload();
    }
  };

  const handleDelete = async (id: number) => {
    const res = await deleteFlowDefinition(id);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.deleteSuccess',
          defaultMessage: '删除成功',
        }),
      );
      // 同步移除展开键
      setExpandedKeys((keys) => keys.filter((k) => k !== id));
      actionRef.current?.reload();
    }
  };

  const columns: ProColumns<Flow.FlowDefinition>[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.flowKey',
        defaultMessage: '流程编码',
      }),
      dataIndex: 'flowKey',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.name',
        defaultMessage: '流程名称',
      }),
      dataIndex: 'name',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.category',
        defaultMessage: '分类',
      }),
      dataIndex: 'category',
      valueType: 'select',
      fieldProps: { options: categoryOptions, allowClear: true },
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.currentVersion',
        defaultMessage: '当前版本',
      }),
      dataIndex: 'latestVersion',
      valueType: 'digit',
      search: false,
      width: 80,
      // latestVersion 是「当前生效（已部署）的版本号」，一个生效版本都没有时为 null
      render: (_, record) =>
        record.latestVersion ? `v${record.latestVersion}` : '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.createTime',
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
        id: 'pages.admin.flows.lastDeployedAt',
        defaultMessage: '上次部署时间',
      }),
      dataIndex: 'lastDeployedAt',
      valueType: 'dateTime',
      search: false,
      width: 170,
      render: (_, record) => formatDateTime(record.lastDeployedAt),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 220,
      render: (_, record) => {
        // 「更多」下拉：授权 / 删除（列上只留「编辑流程」「新建版本」两个高频操作）
        const items: MenuProps['items'] = [];
        if (access.canFlowAuth) {
          items.push({
            key: 'auth',
            icon: <SafetyCertificateOutlined />,
            label: intl.formatMessage({
              id: 'pages.admin.flows.auth',
              defaultMessage: '授权',
            }),
          });
        }
        if (access.canFlowDelete) {
          items.push({
            key: 'delete',
            icon: <DeleteOutlined />,
            danger: true,
            label: intl.formatMessage({
              id: 'pages.admin.flows.delete',
              defaultMessage: '删除',
            }),
          });
        }

        // 下拉菜单项里放不了 Popconfirm（菜单一收起气泡就跟着卸载），删除走确认弹窗
        const onMenuClick: MenuProps['onClick'] = ({ key }) => {
          if (key === 'auth') {
            setAuthTarget(record);
          } else if (key === 'delete') {
            modal.confirm({
              title: intl.formatMessage({
                id: 'pages.admin.flows.deleteConfirm',
                defaultMessage: '确认删除该流程?',
              }),
              icon: <ExclamationCircleFilled />,
              okType: 'danger',
              onOk: () => handleDelete(record.id),
            });
          }
        };

        return [
          access.canFlowUpdate ? (
            <a
              key="edit"
              onClick={() => {
                setEditing(record);
                setEditOpen(true);
              }}
            >
              {intl.formatMessage({
                id: 'pages.admin.flows.edit',
                defaultMessage: '编辑',
              })}
            </a>
          ) : null,
          access.canFlowVersion ? (
            <Popconfirm
              key="newVersion"
              title={intl.formatMessage({
                id: 'pages.admin.flows.newVersionConfirm',
                defaultMessage: '确认基于最新版本创建新草稿版本?',
              })}
              onConfirm={() => handleCreateVersion(record.id)}
            >
              <a>
                <PlusOutlined />{' '}
                {intl.formatMessage({
                  id: 'pages.admin.flows.newVersion',
                  defaultMessage: '新建版本',
                })}
              </a>
            </Popconfirm>
          ) : null,
          items.length > 0 ? (
            <Dropdown
              key="more"
              trigger={['click']}
              menu={{ items, onClick: onMenuClick }}
            >
              <a>
                {intl.formatMessage({
                  id: 'pages.system.common.more',
                  defaultMessage: '更多',
                })}
                <DownOutlined style={{ marginInlineStart: 4 }} />
              </a>
            </Dropdown>
          ) : null,
        ];
      },
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.process.flows" defaultMessage="流程定义" />
        ),
      }}
    >
      <ProTable<Flow.FlowDefinition>
        headerTitle={intl.formatMessage({
          id: 'pages.admin.flows.title',
          defaultMessage: '流程列表',
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 'auto' }}
        columns={columns}
        expandable={{
          expandedRowKeys: expandedKeys,
          onExpand: (expanded, record) => {
            setExpandedKeys((prev) =>
              expanded
                ? [...prev, record.id]
                : prev.filter((k) => k !== record.id),
            );
          },
          expandedRowRender: (record) => (
            <VersionTable
              definition={record}
              refreshKey={versionRefreshKey[record.id] ?? 0}
              onChange={() => actionRef.current?.reload()}
            />
          ),
        }}
        request={async (params) => {
          const { current, pageSize, name, flowKey, category } = params;
          const res = await listFlowDefinitions({
            page: current,
            size: pageSize,
            name,
            flowKey,
            category,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canFlowCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: 'pages.admin.flows.create',
                defaultMessage: '新建流程',
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Flow.FlowDefinition>
        title={intl.formatMessage({
          id: 'pages.admin.flows.create',
          defaultMessage: '新建流程',
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createFlowDefinition({
            flowKey: values.flowKey as string,
            name: values.name as string,
            category: values.category as string,
            description: values.description as string | undefined,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.flows.createSuccess',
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
          name="flowKey"
          label={intl.formatMessage({
            id: 'pages.admin.flows.flowKey',
            defaultMessage: '流程编码',
          })}
          rules={[
            { required: true, message: requiredMessage },
            {
              pattern: FLOW_KEY_PATTERN,
              message: flowKeyPatternMessage,
            },
          ]}
        />
        <ProFormText
          name="name"
          label={intl.formatMessage({
            id: 'pages.admin.flows.name',
            defaultMessage: '流程名称',
          })}
          rules={[{ required: true, message: requiredMessage }]}
        />
        <ProFormSelect
          name="category"
          label={intl.formatMessage({
            id: 'pages.admin.flows.category',
            defaultMessage: '分类',
          })}
          options={categoryOptions}
          rules={[{ required: true, message: requiredMessage }]}
        />
        <ProFormTextArea
          name="description"
          label={intl.formatMessage({
            id: 'pages.admin.flows.description',
            defaultMessage: '描述',
          })}
        />
      </ModalForm>

      <ModalForm<Flow.FlowDefinition>
        title={intl.formatMessage({
          id: 'pages.admin.flows.edit',
          defaultMessage: '编辑流程',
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
          const res = await updateFlowDefinition(editing.id, {
            name: values.name,
            category: values.category,
            description: values.description,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: 'pages.admin.flows.updateSuccess',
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
          name="flowKey"
          label={intl.formatMessage({
            id: 'pages.admin.flows.flowKey',
            defaultMessage: '流程编码',
          })}
          readonly
        />
        <ProFormText
          name="name"
          label={intl.formatMessage({
            id: 'pages.admin.flows.name',
            defaultMessage: '流程名称',
          })}
          rules={[{ required: true, message: requiredMessage }]}
        />
        <ProFormSelect
          name="category"
          label={intl.formatMessage({
            id: 'pages.admin.flows.category',
            defaultMessage: '分类',
          })}
          options={categoryOptions}
          rules={[{ required: true, message: requiredMessage }]}
        />
        <ProFormTextArea
          name="description"
          label={intl.formatMessage({
            id: 'pages.admin.flows.description',
            defaultMessage: '描述',
          })}
        />
      </ModalForm>

      {/* 授权：按岗位 / 用户指定谁能发起这个流程 */}
      <FlowAuthDrawer
        definition={authTarget}
        onClose={() => setAuthTarget(undefined)}
        onSaved={() => actionRef.current?.reload()}
      />
    </PageContainer>
  );
};

export default Flows;
