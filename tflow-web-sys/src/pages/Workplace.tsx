import {
  CalendarOutlined,
  FileSearchOutlined,
  PlayCircleOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProCard, ProTable } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl, useModel } from '@umijs/max';
import { App, Card, Empty, Flex, Popconfirm, Segmented, Tag } from 'antd';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import { claimTask, listMyTasks } from '@/services/runtime/runtime';

/**
 * 工作台（/welcome）
 *
 * 三块布局：
 *  1. 欢迎卡片：问候语 + 当前用户
 *  2. 快捷入口：发起流程 / 流程查询 / 流程管理
 *  3. 我的任务：原 /tasks 列表内联到此（Segmented 切换待办/我发起/待认领）
 *
 * 任务表的操作列按 tab 变化：
 *  - 待我处理：查看 + 处理
 *  - 我发起的：查看；当前用户是 taskAssignee 之一时再加「处理」
 *  - 待认领：签收
 *
 * 原 /tasks 路由保留以便直接 URL 访问，仅从菜单中隐藏。
 */
const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};

const timeOfDay = (intl: ReturnType<typeof useIntl>): string => {
  const hour = new Date().getHours();
  const greeting = (id: string, defaultMessage: string) =>
    intl.formatMessage({ id, defaultMessage });
  if (hour < 6) return greeting('pages.workplace.greeting.early', '凌晨好');
  if (hour < 12) return greeting('pages.workplace.greeting.morning', '上午好');
  if (hour < 14) return greeting('pages.workplace.greeting.noon', '中午好');
  if (hour < 18)
    return greeting('pages.workplace.greeting.afternoon', '下午好');
  return greeting('pages.workplace.greeting.evening', '晚上好');
};

/**
 * 判断当前用户是不是该任务的处理人。
 *
 * `taskAssignee` 是后端下发的「当前各任务处理人」列表（多个用逗号拼起来），
 * 「我发起的」列表里只有自己命中时才允许处理。
 */
const assigneeIncludes = (taskAssignee?: string, username?: string) => {
  if (!taskAssignee || !username) return false;
  return taskAssignee
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .includes(username);
};

const Workplace: React.FC = () => {
  const intl = useIntl();
  const { message } = App.useApp();
  const { initialState } = useModel('@@initialState');
  const userName = initialState?.currentUser?.username ?? '';
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [tab, setTab] = useState<Runtime.TaskListType>('todo');
  /** 正在签收的任务 id */
  const [claimingId, setClaimingId] = useState<string | null>(null);

  /** 签收：把待认领任务的处理人置为自己 */
  const handleClaim = async (record: Runtime.TaskItem) => {
    setClaimingId(record.id);
    try {
      const res = await claimTask(record.id);
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.admin.tasks.claimSuccess',
            defaultMessage: '签收成功',
          }),
        );
        actionRef.current?.reload();
      } else {
        message.error(
          intl.formatMessage({
            id: 'pages.admin.tasks.claimFailed',
            defaultMessage: '签收失败，请重试',
          }),
        );
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    } finally {
      setClaimingId(null);
    }
  };

  const columns: ProColumns<Runtime.TaskItem>[] = [
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.taskName',
        defaultMessage: '任务节点',
      }),
      dataIndex: 'taskName',
      width: 140,
      render: (_, r) => <Tag color="blue">{r.taskName}</Tag>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.flowName',
        defaultMessage: '流程',
      }),
      dataIndex: 'flowDefinitionName',
      width: 180,
      render: (_, r) =>
        intl.formatMessage(
          {
            id: 'pages.workplace.flowNameWithKey',
            defaultMessage: '{name}（{key}）',
          },
          { name: r.flowDefinitionName, key: r.flowKey },
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.processInstanceId',
        defaultMessage: '实例 ID',
      }),
      dataIndex: 'processInstanceId',
      width: 140,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.startBy',
        defaultMessage: '发起人',
      }),
      dataIndex: 'startByName',
      width: 100,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.createTime',
        defaultMessage: '到达时间',
      }),
      dataIndex: 'createTime',
      width: 170,
      render: (_, r) => formatDateTime(r.createTime),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 140,
      render: (_, record) => {
        // 待认领：只给「签收」（气泡确认框）
        if (tab === 'unassigned') {
          return [
            <Popconfirm
              key="claim"
              title={intl.formatMessage({
                id: 'pages.admin.tasks.claimConfirmTitle',
                defaultMessage: '确认签收',
              })}
              description={intl.formatMessage(
                {
                  id: 'pages.admin.tasks.claimConfirmContent',
                  defaultMessage:
                    '签收后该任务将分配给你，确定要签收「{taskName}」吗？',
                },
                { taskName: record.taskName },
              )}
              okText={intl.formatMessage({
                id: 'pages.admin.tasks.claim',
                defaultMessage: '签收',
              })}
              cancelText={intl.formatMessage({
                id: 'common.cancel',
                defaultMessage: '取消',
              })}
              onConfirm={() => handleClaim(record)}
            >
              <a
                className={
                  claimingId === record.id
                    ? 'pointer-events-none opacity-50'
                    : undefined
                }
              >
                {intl.formatMessage({
                  id: 'pages.admin.tasks.claim',
                  defaultMessage: '签收',
                })}
              </a>
            </Popconfirm>,
          ];
        }

        // 「我发起的」：只有当前用户命中 taskAssignee 时才允许处理
        const canHandle =
          tab === 'todo' || assigneeIncludes(record.taskAssignee, userName);

        const actions = [
          <a
            key="view"
            onClick={() =>
              history.push(
                `/process/instance?instanceId=${encodeURIComponent(record.processInstanceId)}`,
              )
            }
          >
            {intl.formatMessage({
              id: 'pages.admin.tasks.view',
              defaultMessage: '查看',
            })}
          </a>,
        ];
        if (canHandle) {
          actions.push(
            <a
              key="handle"
              onClick={() =>
                history.push(
                  `/process/instance?instanceId=${encodeURIComponent(record.processInstanceId)}`,
                )
              }
            >
              {intl.formatMessage({
                id: 'pages.admin.tasks.handle',
                defaultMessage: '处理',
              })}
            </a>,
          );
        }
        return actions;
      },
    },
  ];

  const quickLinks = [
    {
      key: 'start',
      path: '/process/start',
      icon: <PlayCircleOutlined />,
      titleId: 'pages.workplace.quick.start',
      titleDefault: '发起流程',
      descId: 'pages.workplace.quick.startDesc',
      descDefault: '快速发起新的流程实例',
    },
    {
      key: 'query',
      path: '/process/query',
      icon: <FileSearchOutlined />,
      titleId: 'pages.workplace.quick.query',
      titleDefault: '流程查询',
      descId: 'pages.workplace.quick.queryDesc',
      descDefault: '按多条件查询流程实例',
    },
    {
      key: 'flows',
      path: '/process/flows',
      icon: <SettingOutlined />,
      titleId: 'pages.workplace.quick.flows',
      titleDefault: '流程定义',
      descId: 'pages.workplace.quick.flowsDesc',
      descDefault: '维护流程定义与版本',
    },
  ];

  return (
    <PageContainer
      header={{
        title: <FormattedMessage id="menu.welcome" defaultMessage="工作台" />,
        breadcrumb: {},
      }}
    >
      <Flex vertical gap={16}>
        {/* 欢迎卡片 */}
        <ProCard>
          <Flex align="center" gap={24}>
            <div style={{ fontSize: 48, lineHeight: 1 }}>
              <CalendarOutlined style={{ color: '#1677ff' }} />
            </div>
            <div>
              <h2 style={{ marginBottom: 4 }}>
                {timeOfDay(intl)}
                {userName
                  ? intl.formatMessage(
                      {
                        id: 'pages.workplace.greetingName',
                        defaultMessage: '，{name}',
                      },
                      { name: userName },
                    )
                  : ''}
              </h2>
              <p style={{ color: '#999', marginBottom: 0 }}>
                {intl.formatMessage({
                  id: 'pages.workplace.greetingSubtitle',
                  defaultMessage: '欢迎来到工作台，开启高效的一天',
                })}
              </p>
            </div>
          </Flex>
        </ProCard>

        {/* 快捷入口 */}
        <ProCard
          title={intl.formatMessage({
            id: 'pages.workplace.quickLinks',
            defaultMessage: '快捷入口',
          })}
          headerBordered
        >
          <Flex gap={16} wrap="wrap">
            {quickLinks.map((link) => (
              <Card
                key={link.key}
                hoverable
                style={{ width: 260 }}
                onClick={() => history.push(link.path)}
              >
                <Flex align="center" gap={12}>
                  <div style={{ fontSize: 24, color: '#1677ff' }}>
                    {link.icon}
                  </div>
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {intl.formatMessage({
                        id: link.titleId,
                        defaultMessage: link.titleDefault,
                      })}
                    </div>
                    <div style={{ color: '#999', fontSize: 12 }}>
                      {intl.formatMessage({
                        id: link.descId,
                        defaultMessage: link.descDefault,
                      })}
                    </div>
                  </div>
                </Flex>
              </Card>
            ))}
          </Flex>
        </ProCard>

        {/* 我的任务 */}
        <ProCard
          title={intl.formatMessage({
            id: 'pages.workplace.tasksTitle',
            defaultMessage: '我的任务',
          })}
          headerBordered
          extra={
            <Segmented
              value={tab}
              onChange={(v) => {
                setTab(v as Runtime.TaskListType);
                actionRef.current?.reload();
              }}
              options={[
                {
                  label: intl.formatMessage({
                    id: 'pages.admin.tasks.tab.todo',
                    defaultMessage: '待我处理',
                  }),
                  value: 'todo',
                },
                {
                  label: intl.formatMessage({
                    id: 'pages.admin.tasks.tab.started',
                    defaultMessage: '我发起的',
                  }),
                  value: 'started',
                },
                {
                  label: intl.formatMessage({
                    id: 'pages.admin.tasks.tab.unassigned',
                    defaultMessage: '待认领',
                  }),
                  value: 'unassigned',
                },
              ]}
            />
          }
        >
          <ProTable<Runtime.TaskItem>
            actionRef={actionRef}
            rowKey="id"
            search={false}
            options={false}
            columns={columns}
            request={async ({ current, pageSize }) => {
              const res = await listMyTasks({
                type: tab,
                page: current,
                size: pageSize,
              });
              return {
                data: res.data?.list ?? [],
                success: res.success,
                total: res.data?.total ?? 0,
              };
            }}
            locale={{
              emptyText: (
                <Empty
                  description={intl.formatMessage({
                    id: 'pages.admin.tasks.empty',
                    defaultMessage: '暂无待办任务',
                  })}
                />
              ),
            }}
            pagination={{ defaultPageSize: 10, showSizeChanger: true }}
          />
        </ProCard>
      </Flex>
    </PageContainer>
  );
};

export default Workplace;
