import { EyeOutlined, PlayCircleOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Drawer, Tag } from 'antd';
import React, { useRef, useState } from 'react';
import { listStartableProcesses } from '@/services/runtime/runtime';
import FlowViewer from './components/FlowViewer';
import StartProcessDrawer from './components/StartProcessDrawer';
import './index.less';

/**
 * 发起流程（列表查询页）— /process/start
 *
 * 列出当前可发起的流程（已部署版本）。点击「发起」弹出填单抽屉，
 * 抽屉里按「流程版本的初始表单」渲染 formily 表单，点「发送」调用 `startProcess`
 * 真实创建实例，成功后跳转到 `/process/instance?instanceId=PROC-xxx` 进入流程实例处理页。
 */
const StartList: React.FC = () => {
  const intl = useIntl();
  const actionRef = useRef<ActionType | undefined>(undefined);
  /** 当前在「查看流程」Drawer 中展示的流程记录 */
  const [viewing, setViewing] = useState<Runtime.StartableProcess | null>(null);
  /** 当前在「发起流程」抽屉中填单的流程记录 */
  const [starting, setStarting] = useState<Runtime.StartableProcess | null>(
    null,
  );

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.process.start" defaultMessage="发起流程" />
        ),
        breadcrumb: {},
      }}
    >
      <ProTable<Runtime.StartableProcess>
        headerTitle={intl.formatMessage({
          id: 'pages.admin.start.title',
          defaultMessage: '可发起的流程',
        })}
        actionRef={actionRef}
        rowKey="id"
        columns={listColumns(intl, setViewing, setStarting)}
        request={async ({ current, pageSize, flowKey, name, category }) => {
          const res = await listStartableProcesses({
            page: current,
            size: pageSize,
            flowKey: flowKey as string | undefined,
            name: name as string | undefined,
            category: category as string | undefined,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <Drawer
        title={
          viewing
            ? intl.formatMessage(
                {
                  id: 'pages.admin.start.viewFlowTitle',
                  defaultMessage: '查看流程：{name}',
                },
                { name: viewing.name },
              )
            : ''
        }
        open={!!viewing}
        onClose={() => setViewing(null)}
        size="80vw"
        destroyOnHidden
      >
        <div style={{ height: 'calc(100vh - 180px)', minHeight: 480 }}>
          <FlowViewer versionId={viewing?.deployedVersionId} />
        </div>
      </Drawer>

      {/* 发起流程：按流程版本的初始表单填单 */}
      <StartProcessDrawer record={starting} onClose={() => setStarting(null)} />
    </PageContainer>
  );
};

export default StartList;

/** 列表列定义 */
function listColumns(
  intl: ReturnType<typeof useIntl>,
  setViewing: (record: Runtime.StartableProcess | null) => void,
  setStarting: (record: Runtime.StartableProcess | null) => void,
): ProColumns<Runtime.StartableProcess>[] {
  return [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.start.flowKey',
        defaultMessage: '流程编码',
      }),
      dataIndex: 'flowKey',
      width: 160,
      render: (_, r) => <Tag color="blue">{r.flowKey}</Tag>,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.start.flowName',
        defaultMessage: '流程名称',
      }),
      dataIndex: 'name',
      width: 220,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.start.category',
        defaultMessage: '分类',
      }),
      dataIndex: 'category',
      width: 120,
      valueType: 'select',
      fieldProps: { options: categoryOptions(intl), allowClear: true },
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.start.version',
        defaultMessage: '当前版本',
      }),
      dataIndex: 'deployedVersionName',
      width: 100,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.start.actions',
        defaultMessage: '操作',
      }),
      valueType: 'option',
      width: 180,
      render: (_, record) => {
        return [
          <Button
            key="view"
            type="link"
            icon={<EyeOutlined />}
            onClick={() => setViewing(record)}
          >
            {intl.formatMessage({
              id: 'pages.admin.start.viewFlow',
              defaultMessage: '查看流程',
            })}
          </Button>,
          <Button
            key="start"
            type="link"
            icon={<PlayCircleOutlined />}
            onClick={() => setStarting(record)}
          >
            {intl.formatMessage({
              id: 'pages.admin.start.start',
              defaultMessage: '发起',
            })}
          </Button>,
        ];
      },
    },
  ];
}

/** 流程分类选项（与 flows/index.tsx 的 CATEGORY_OPTIONS 对齐） */
const categoryOptions = (intl: ReturnType<typeof useIntl>) => [
  {
    value: '人事',
    label: intl.formatMessage({
      id: 'pages.admin.start.category.hr',
      defaultMessage: '人事',
    }),
  },
  {
    value: '财务',
    label: intl.formatMessage({
      id: 'pages.admin.start.category.finance',
      defaultMessage: '财务',
    }),
  },
  {
    value: '行政',
    label: intl.formatMessage({
      id: 'pages.admin.start.category.admin',
      defaultMessage: '行政',
    }),
  },
  { value: 'IT', label: 'IT' },
  {
    value: '其他',
    label: intl.formatMessage({
      id: 'pages.admin.start.category.other',
      defaultMessage: '其他',
    }),
  },
];
