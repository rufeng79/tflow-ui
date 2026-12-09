import { EyeOutlined, FileSearchOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl, useRequest } from '@umijs/max';
import type { FormInstance } from 'antd';
import { Button, Drawer, Empty, Flex, Typography } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import { listFlowDefinitions } from '@/services/flow/flows';
import {
  getProcessDiagram,
  listProcessInstances,
} from '@/services/runtime/runtime';
import { toUtcDayEndIso, toUtcDayStartIso } from '@/utils/timezone';
import FlowPanel from './components/FlowPanel';
import InstanceStatusTag from './components/InstanceStatusTag';

/** 状态筛选下拉：文案与详情页的状态标签同源 */
const STATUS_OPTIONS = [
  {
    value: 'running',
    id: 'pages.admin.process.approval.status.running',
    defaultMessage: '进行中',
  },
  {
    value: 'completed',
    id: 'pages.admin.process.approval.status.completed',
    defaultMessage: '已完成',
  },
  {
    value: 'rejected',
    id: 'pages.admin.process.approval.status.rejected',
    defaultMessage: '已拒绝',
  },
  {
    value: 'cancelled',
    id: 'pages.admin.process.approval.status.cancelled',
    defaultMessage: '已撤销',
  },
];

/** 「进行中」—— 与其它三个状态互斥，也决定后端查热表还是查历史表 */
const STATUS_RUNNING = 'running';

/**
 * 结束时间最多往回查两个月
 *
 * <p>已结束的流程查的是历史表（全量数据），不圈时间等于全表扫，
 * 所以前后端都限制在最近两个月内。
 */
const END_TIME_MONTHS = 2;

/**
 * 流程查询（/process/query）
 *
 * 查询条件：
 *   - 流程（下拉，值为 flowDefinitionId）
 *   - 实例 ID（包含匹配，PROC- 前缀可带可不带）
 *   - 发起人（登录名包含匹配）
 *   - 经办人（当前处理人登录名包含匹配，只命中运行中的实例）
 *   - 状态（**必选、可多选**；「进行中」与其它三个互斥）
 *   - 创建时间区间
 *   - 结束时间区间（**查已结束的状态时必选**，只能选最近两个月）
 *
 * 「结束时间必选」不是前端为难人：已结束的流程查的是历史表，
 * 历史表里是全量数据，不圈时间就是全表扫。只查「进行中」时这一项会禁用 ——
 * 进行中的实例还没有结束时间，带上它只会把结果筛空。
 *
 * 结果列表：实例 ID / 流程 / 发起人 / 经办人 / 状态 / 创建时间 / 结束时间 / 操作
 *
 * 「查看流程」用 Drawer 渲染该实例的流程图，并带上运行态高亮
 * （走过 / 当前节点着色，与「流程详情 → 流程」标签页同一个组件）；
 * 「流程详情」跳到审批详情页，页头返回按浏览器历史回退，能回到本页。
 */
const ProcessQuery: React.FC = () => {
  const intl = useIntl();
  const actionRef = useRef<ActionType | undefined>(undefined);
  /** 当前在「查看流程」Drawer 中查看的实例（null 表示未打开） */
  const [viewingInstance, setViewingInstance] =
    useState<Runtime.ProcessInstanceItem | null>(null);
  /** 只查「进行中」：结束时间这一项要禁用（进行中的实例没有结束时间） */
  const [onlyRunning, setOnlyRunning] = useState(true);
  /** 搜索表单实例 —— 状态互斥要回写表单值 */
  const searchFormRef = useRef<FormInstance | undefined>(undefined);
  /** 流程下拉只加载一次，避免每次重渲染都打一次接口 */
  const flowOptionsRef = useRef<
    Promise<{ label: string; value: number }[]> | undefined
  >(undefined);

  /** 结束时间最早只能选到两个月前 */
  const endTimeFloor = dayjs()
    .subtract(END_TIME_MONTHS, 'month')
    .startOf('day');

  /**
   * 状态多选里「进行中」和别的互斥。
   *
   * antd 的多选值按选择顺序排列，最后一个是刚点的那个 —— 用它判断用户这次点的是谁：
   * 新点的是「进行中」就只留它；点的是别的就去掉「进行中」。
   */
  const handleStatusChange = (next?: string[]) => {
    const nextValues = next ?? [];
    const latest = nextValues[nextValues.length - 1];
    let final = nextValues;
    if (latest === STATUS_RUNNING) {
      final = [STATUS_RUNNING];
    } else if (nextValues.includes(STATUS_RUNNING) && nextValues.length > 1) {
      final = nextValues.filter((value) => value !== STATUS_RUNNING);
    }

    const changed =
      final.length !== nextValues.length ||
      final.some((value, index) => value !== nextValues[index]);
    if (changed) {
      searchFormRef.current?.setFieldValue('status', final);
    }

    const runningOnly = final.length === 1 && final[0] === STATUS_RUNNING;
    setOnlyRunning(runningOnly);
    if (runningOnly) {
      // 进行中的实例没有结束时间，留着这个条件只会把结果筛空
      searchFormRef.current?.setFieldValue('endTime', undefined);
    }
  };

  const loadFlowOptions = () => {
    if (!flowOptionsRef.current) {
      flowOptionsRef.current = listFlowDefinitions({ page: 1, size: 200 })
        .then((res) =>
          (res.data?.list ?? []).map((def) => ({
            label: def.flowKey ? `${def.name}（${def.flowKey}）` : def.name,
            value: def.id,
          })),
        )
        // 没有流程定义查看权限时下拉为空即可，不影响其余条件下拉
        .catch(() => []);
    }
    return flowOptionsRef.current;
  };

  const columns: ProColumns<Runtime.ProcessInstanceItem>[] = [
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.processInstanceId',
        defaultMessage: '实例 ID',
      }),
      dataIndex: 'processInstanceId',
      width: 250,
      render: (_, r) => (
        <Typography.Text
          copyable={{ text: r.id }}
          ellipsis={{ tooltip: r.id }}
          style={{ maxWidth: 210 }}
        >
          {r.id}
        </Typography.Text>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.flowDefinitionName',
        defaultMessage: '流程',
      }),
      // 搜索项按流程定义 id 过滤，列表里仍展示名称
      dataIndex: 'flowDefinitionId',
      width: 220,
      valueType: 'select',
      request: loadFlowOptions,
      fieldProps: {
        showSearch: true,
        allowClear: true,
        optionFilterProp: 'label',
      },
      render: (_, r) => (
        <Flex vertical>
          <span>{r.flowDefinitionName ?? '-'}</span>
          {r.flowKey && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {r.flowKey}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.startByName',
        defaultMessage: '发起人',
      }),
      dataIndex: 'startByName',
      width: 110,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.currentAssigneeName',
        defaultMessage: '经办人',
      }),
      dataIndex: 'currentAssigneeName',
      width: 120,
      render: (_, r) =>
        r.status === 'running' ? (r.currentAssigneeName ?? '-') : '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.status',
        defaultMessage: '状态',
      }),
      dataIndex: 'status',
      width: 100,
      valueType: 'select',
      // 必选：不给清空，「进行中」默认选中，页面一进来就有数据
      initialValue: [STATUS_RUNNING],
      fieldProps: {
        mode: 'multiple',
        allowClear: false,
        placeholder: intl.formatMessage({
          id: 'pages.admin.processQuery.statusPlaceholder',
          defaultMessage: '请选择状态（可多选）',
        }),
        options: STATUS_OPTIONS.map((item) => ({
          value: item.value,
          label: intl.formatMessage({
            id: item.id,
            defaultMessage: item.defaultMessage,
          }),
        })),
        onChange: handleStatusChange,
      },
      formItemProps: {
        // required 只负责 label 前那颗红星：rules 里的 required 在 ProTable 的搜索区
        // 不会渲染必填样式，必须显式给 Form.Item 传 required
        required: true,
        rules: [
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.admin.processQuery.statusRequired',
              defaultMessage: '请选择状态',
            }),
          },
        ],
      },
      render: (_, r) => <InstanceStatusTag status={r.status} />,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.startTime',
        defaultMessage: '创建时间',
      }),
      dataIndex: 'startTime',
      width: 170,
      valueType: 'dateRange',
      search: {
        transform: (value) => ({
          startTimeStart: toUtcDayStartIso(value?.[0] as string),
          startTimeEnd: toUtcDayEndIso(value?.[1] as string),
        }),
      },
      render: (_, r) => formatDateTime(r.startTime),
    },
    {
      // 已结束的流程查历史表，必须圈时间；只能选最近两个月
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.endTime',
        defaultMessage: '结束时间',
      }),
      dataIndex: 'endTime',
      width: 170,
      valueType: 'dateRange',
      search: {
        transform: (value) => ({
          endTimeStart: toUtcDayStartIso(value?.[0] as string),
          endTimeEnd: toUtcDayEndIso(value?.[1] as string),
        }),
      },
      fieldProps: {
        disabled: onlyRunning,
        disabledDate: (current: Dayjs) =>
          current.isBefore(endTimeFloor, 'day') ||
          current.isAfter(dayjs(), 'day'),
      },
      formItemProps: {
        // 只查「进行中」时这一项是禁用的，所以红星也跟着去掉；
        // 一旦选了已结束的状态，这里就必须填（校验在 rules 的 validator 里）
        required: !onlyRunning,
        dependencies: ['status'],
        extra: intl.formatMessage(
          {
            id: 'pages.admin.processQuery.endTimeHint',
            defaultMessage: '只能查最近 {months} 个月内结束的流程',
          },
          { months: END_TIME_MONTHS },
        ),
        rules: [
          ({ getFieldValue }) => ({
            validator: (_, value?: [string, string]) => {
              const status = (getFieldValue('status') as string[]) ?? [];
              const runningOnly =
                status.length === 1 && status[0] === STATUS_RUNNING;
              if (runningOnly) return Promise.resolve();
              if (!value?.[0] || !value?.[1]) {
                return Promise.reject(
                  new Error(
                    intl.formatMessage({
                      id: 'pages.admin.processQuery.endTimeRequired',
                      defaultMessage: '查询已结束的流程必须选择结束时间',
                    }),
                  ),
                );
              }
              return Promise.resolve();
            },
          }),
        ],
      },
      render: (_, r) => formatDateTime(r.endTime),
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.processQuery.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 170,
      render: (_, record) => [
        <Button
          key="view"
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => setViewingInstance(record)}
        >
          {intl.formatMessage({
            id: 'pages.admin.processQuery.viewFlow',
            defaultMessage: '查看流程',
          })}
        </Button>,
        <Button
          key="detail"
          type="link"
          size="small"
          icon={<FileSearchOutlined />}
          onClick={() =>
            history.push(
              `/process/instance?instanceId=${encodeURIComponent(record.id)}`,
            )
          }
        >
          {intl.formatMessage({
            id: 'pages.admin.processQuery.detail',
            defaultMessage: '流程详情',
          })}
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.process.query" defaultMessage="流程查询" />
        ),
        breadcrumb: {},
      }}
    >
      <ProTable<Runtime.ProcessInstanceItem>
        headerTitle={intl.formatMessage({
          id: 'pages.admin.processQuery.title',
          defaultMessage: '流程实例查询',
        })}
        actionRef={actionRef}
        formRef={searchFormRef}
        rowKey="id"
        columns={columns}
        search={{
          labelWidth: 'auto',
          defaultCollapsed: false,
        }}
        scroll={{ x: 1260 }}
        // 查询页只有读取，不需要新建按钮
        toolBarRender={false}
        request={async ({
          current,
          pageSize,
          flowDefinitionId,
          processInstanceId,
          startByName,
          currentAssigneeName,
          status,
          startTimeStart,
          startTimeEnd,
          endTimeStart,
          endTimeEnd,
        }) => {
          // 状态是多选，接口收逗号串（running,completed）
          const statusList = Array.isArray(status)
            ? (status as string[])
            : status
              ? [status as string]
              : [];
          const runningOnly =
            statusList.length === 1 && statusList[0] === STATUS_RUNNING;
          // 用户可能刚点了「重置」：让禁用态跟着实际查询条件走
          if (runningOnly !== onlyRunning) {
            setOnlyRunning(runningOnly);
          }
          const res = await listProcessInstances({
            page: current,
            size: pageSize,
            flowDefinitionId:
              typeof flowDefinitionId === 'number'
                ? flowDefinitionId
                : Number(flowDefinitionId) || undefined,
            processInstanceId: processInstanceId as string | undefined,
            startByName: startByName as string | undefined,
            assigneeName: currentAssigneeName as string | undefined,
            status: statusList.join(','),
            startTimeStart: startTimeStart as string | undefined,
            startTimeEnd: startTimeEnd as string | undefined,
            // 只查进行中时后端会忽略结束时间（进行中的实例没有 end_time）
            endTimeStart: runningOnly
              ? undefined
              : (endTimeStart as string | undefined),
            endTimeEnd: runningOnly
              ? undefined
              : (endTimeEnd as string | undefined),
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
                id: 'pages.admin.processQuery.empty',
                defaultMessage: '暂无流程实例',
              })}
            />
          ),
        }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
        }}
      />

      <Drawer
        title={
          <Flex gap={8} align="baseline">
            <span>
              {intl.formatMessage({
                id: 'pages.admin.processQuery.viewFlowTitle',
                defaultMessage: '查看流程',
              })}
            </span>
            {viewingInstance?.flowDefinitionName && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {viewingInstance.flowDefinitionName}
              </Typography.Text>
            )}
          </Flex>
        }
        open={viewingInstance !== null}
        onClose={() => setViewingInstance(null)}
        width="80vw"
        destroyOnHidden
      >
        {viewingInstance && (
          <div style={{ height: 'calc(100vh - 180px)', minHeight: 480 }}>
            <InstanceFlow key={viewingInstance.id} instance={viewingInstance} />
          </div>
        )}
      </Drawer>
    </PageContainer>
  );
};

export default ProcessQuery;

/**
 * 抽屉里的实例流程图。
 *
 * 只有抽屉打开（本组件挂载）时才拉 diagram：BPMN XML + 该实例走过的
 * activity 轨迹，交给 FlowPanel 按状态上色（已走过绿、当前黄）。
 * 与「流程详情 → 流程」标签页是同一套渲染，不再按 versionId 取静态图。
 */
const InstanceFlow: React.FC<{ instance: Runtime.ProcessInstanceItem }> = ({
  instance,
}) => {
  // umi 的 useRequest 内置 `formatResult: res => res.data`
  const { data, loading } = useRequest(() => getProcessDiagram(instance.id));

  return (
    <FlowPanel
      xml={data?.processData?.bpmnXml}
      activities={data?.activityData}
      loading={loading}
    />
  );
};

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};
