import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl, useModel } from '@umijs/max';
import { App, Empty, Popconfirm, Segmented, Tag } from 'antd';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import { claimTask, listMyTasks } from '@/services/runtime/runtime';
import './index.less';

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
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

/**
 * 我的任务页（/tasks）
 *
 * - Segmented 切换：待我处理 / 我发起的 / 待认领
 * - 操作列按 tab 变化：
 *   - 待我处理：查看 + 处理
 *   - 我发起的：查看；当前用户是 taskAssignee 之一时再加「处理」
 *   - 待认领：签收
 * - 「查看」与「处理」都跳 `/process/instance?instanceId=xxx` 通用流程实例页：
 *   处理人是自己时可编辑提交，否则页面按只读渲染
 */
const Tasks: React.FC = () => {
  const intl = useIntl();
  const { message } = App.useApp();
  const { initialState } = useModel('@@initialState');
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [tab, setTab] = useState<Runtime.TaskListType>('todo');
  /** 正在签收的任务 id */
  const [claimingId, setClaimingId] = useState<string | null>(null);

  /** 当前登录用户名 —— 判断「我发起的」里的任务能不能处理 */
  const currentUsername = initialState?.currentUser?.username ?? '';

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
      width: 160,
      render: (_, r) => (
        <>
          <Tag color="blue">{r.taskName}</Tag>
          {/* 处理人就是发起人：后端策略为 mark / forbid / ignore 时会留在这里等人处理 */}
          {r.sameAsStarter === 1 && (
            <Tag color="warning">
              {intl.formatMessage({
                id: 'pages.admin.tasks.selfApprove',
                defaultMessage: '本人自审',
              })}
            </Tag>
          )}
        </>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.flowName',
        defaultMessage: '流程',
      }),
      dataIndex: 'flowDefinitionName',
      width: 180,
      render: (_, r) => `${r.flowDefinitionName}（${r.flowKey}）`,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.processInstanceId',
        defaultMessage: '实例 ID',
      }),
      dataIndex: 'processInstanceId',
      width: 140,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.startBy',
        defaultMessage: '发起人',
      }),
      dataIndex: 'startByName',
      width: 100,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.tasks.createTime',
        defaultMessage: '到达时间',
      }),
      dataIndex: 'createTime',
      width: 170,
      search: false,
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
          tab === 'todo' ||
          assigneeIncludes(record.taskAssignee, currentUsername);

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

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.admin.tasks" defaultMessage="我的任务" />
        ),
        breadcrumb: {},
      }}
    >
      <ProTable<Runtime.TaskItem>
        headerTitle={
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
        actionRef={actionRef}
        rowKey="id"
        search={false}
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
    </PageContainer>
  );
};

export default Tasks;
