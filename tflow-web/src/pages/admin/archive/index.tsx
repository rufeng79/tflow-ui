import { ReloadOutlined, SyncOutlined, TableOutlined } from "@ant-design/icons";
import type { ActionType, ProColumns } from "@ant-design/pro-components";
import {
  ModalForm,
  PageContainer,
  ProFormDateTimeRangePicker,
  ProTable,
} from "@ant-design/pro-components";
import { FormattedMessage, useIntl } from "@umijs/max";
import type { DescriptionsProps } from "antd";
import {
  Alert,
  App,
  Button,
  Descriptions,
  Drawer,
  Form,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import dayjs from "dayjs";
import React, { useRef, useState } from "react";
import type { ArchiveJob, ArchiveStatus } from "@/services/archive/archives";
import {
  createHisTables,
  getArchiveStatus,
  listArchiveJobs,
  rerunArchiveJob,
  runArchive,
} from "@/services/archive/archives";
import { toUtcDayEndIso, toUtcDayStartIso } from "@/utils/timezone";
import type { RunFormValues, RangeValue } from "./run";
import { deleteWindowLimit, toDayjs, toRunBody } from "./run";

/**
 * 数据归档（`bpm_archive_job`）
 *
 * 一次归档调用做两件事，所以列表里每一行有两个窗口、两段进度：
 *   备份：把 end_time 落在 [windowStart, windowEnd) 的实例复制进 bpm_*_his（不删热表）
 *   清理：把 [deleteStart, deleteEnd) 里已备份的数据从热表删掉（比备份窗口早「保留天数」）
 *
 * 状态是「这次任务最后走到了哪一步」：备份没跑完就停在「备份未完成」，不会去删数据；
 * 备份成功后才进清理，最后落在「清理成功 / 清理未完成 / 清理失败」。
 *
 * 「立即归档」弹框里两个时间都能填、也都能留空：留空的备份窗口接着上次位点往后一天，
 * 留空的清理窗口由备份窗口往前推保留天数。所以「只想补备份」就只填备份时间，
 * 「只想清一批老数据」就只填清理时间，两个都不填 = 完全按位点自动往后跑。
 *
 * 没成功的行都能「重跑」——后端沿用这一行当时的两个窗口，只补没做完的部分
 * （复制是 INSERT IGNORE，删除按历史表 id，都幂等）。
 *
 * 只有平台商户能用：路由的 access 是 `canArchiveView`（= 当前操作商户是平台），
 * 后端接口还额外要求超级管理员。
 */

/** 状态：0 进行中 / 1-3 备份 成功/未完成/失败 / 4-6 清理 成功/未完成/失败 */
const STATUS_META: Record<
  number,
  { id: string; defaultMessage: string; color: string }
> = {
  0: {
    id: "pages.admin.archive.statusRunning",
    defaultMessage: "进行中",
    color: "processing",
  },
  1: {
    id: "pages.admin.archive.statusBackupSuccess",
    defaultMessage: "备份成功",
    color: "cyan",
  },
  2: {
    id: "pages.admin.archive.statusBackupIncomplete",
    defaultMessage: "备份未完成",
    color: "orange",
  },
  3: {
    id: "pages.admin.archive.statusBackupFailed",
    defaultMessage: "备份失败",
    color: "red",
  },
  4: {
    id: "pages.admin.archive.statusPurgeSuccess",
    defaultMessage: "清理成功",
    color: "green",
  },
  5: {
    id: "pages.admin.archive.statusPurgeIncomplete",
    defaultMessage: "清理未完成",
    color: "orange",
  },
  6: {
    id: "pages.admin.archive.statusPurgeFailed",
    defaultMessage: "清理失败",
    color: "red",
  },
};

const statusOf = (status: number) =>
  STATUS_META[status] ?? {
    id: "pages.admin.archive.statusUnknown",
    defaultMessage: "未知",
    color: "default",
  };

/**
 * 「创建历史表」一次往后铺几个季度（含当前季度）
 *
 * 一年四个季度，够用到下次维护；接口幂等，点多了也只是「已存在」。
 */
const HIS_TABLE_QUARTERS = 4;

/** 按本地时区格式化时间（与系统管理页同一口径） */
const formatTime = (value?: string | null): string => {
  if (!value) return "-";
  const tz = localStorage.getItem("timezone") || "UTC";
  return dayjs(value).tz(tz).format("YYYY-MM-DD HH:mm");
};

/** 耗时：两个时间点之间的秒数，超过一分钟按「分 秒」显示 */
const formatCost = (
  intl: ReturnType<typeof useIntl>,
  start?: string | null,
  finish?: string | null,
): string => {
  if (!start || !finish) return "-";
  const seconds = dayjs(finish).diff(dayjs(start), "second");
  if (seconds < 0) return "-";
  if (seconds < 60) {
    return intl.formatMessage(
      { id: "pages.admin.archive.costSeconds", defaultMessage: "{count} 秒" },
      { count: seconds },
    );
  }
  const minutes = Math.floor(seconds / 60);
  return intl.formatMessage(
    {
      id: "pages.admin.archive.costMinutesSeconds",
      defaultMessage: "{minutes} 分 {seconds} 秒",
    },
    { minutes, seconds: seconds % 60 },
  );
};

/** 一个窗口：起 ~ 止，两行显示 */
const WindowCell: React.FC<{ from?: string | null; to?: string | null }> = ({
  from,
  to,
}) => (
  <div style={{ lineHeight: 1.5 }}>
    <div>{formatTime(from)}</div>
    <div style={{ color: "#999" }}>{formatTime(to)}</div>
  </div>
);

/** 一段进度：已做 / 需要，还剩多少用橙色标出来 */
const ProgressCell: React.FC<{
  done: number;
  total: number;
  pending: number;
}> = ({ done, total, pending }) => {
  const intl = useIntl();
  return (
    <div style={{ lineHeight: 1.5 }}>
      <div>
        {done} / {total}
      </div>
      {pending > 0 ? (
        <div style={{ color: "#d46b08" }}>
          {intl.formatMessage(
            {
              id: "pages.admin.archive.progressRemaining",
              defaultMessage: "还剩 {pending}",
            },
            { pending },
          )}
        </div>
      ) : (
        <div style={{ color: "#999" }}>
          {intl.formatMessage({
            id: "pages.admin.archive.progressDone",
            defaultMessage: "已完成",
          })}
        </div>
      )}
    </div>
  );
};

/** 归档流水列表 + 「立即归档」（两个窗口都可选）+ 未成功任务的「重跑」 */
const ArchivePage: React.FC = () => {
  const intl = useIntl();
  const { message, modal } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [form] = Form.useForm<RunFormValues>();
  /** 「立即归档」弹框开着 */
  const [runOpen, setRunOpen] = useState(false);
  /** 「立即归档」在跑（一次调用可能要跑几十秒，按钮要挡住重复点击） */
  const [running, setRunning] = useState(false);
  /** 位点与下一次的两个窗口：弹框里用来提示「留空会跑哪一段」 */
  const [archiveStatus, setArchiveStatus] = useState<
    ArchiveStatus | undefined
  >();
  /** 正在重跑的任务 id */
  const [rerunningId, setRerunningId] = useState<number | null>(null);
  /** 正在建历史表 */
  const [creatingTables, setCreatingTables] = useState(false);
  /** 详情抽屉 */
  const [detail, setDetail] = useState<ArchiveJob | undefined>();

  /** 打开弹框时顺手取一次位点，把「留空会跑哪一段」摆出来 */
  const openRun = () => {
    setRunOpen(true);
    getArchiveStatus()
      .then((res) => {
        if (res?.success) setArchiveStatus(res.data);
      })
      .catch(() => {
        // 位点拿不到不影响归档本身，弹框里退化成通用文案
      });
  };

  /**
   * 清理窗口最多只能到「已备份到哪儿」（备份位点），再往后就是还没备份的数据，
   * 后端会以「热表有、历史表没有」中止。位点未知时不做这个判断。
   */
  const handleRun = async (values: RunFormValues) => {
    const limit = deleteWindowLimit(archiveStatus?.nextWindowStart);
    const deleteEnd = toDayjs(values.deleteWindow?.[1]);
    if (limit && deleteEnd?.isAfter(limit)) {
      form.setFields([
        {
          name: "deleteWindow",
          errors: [
            intl.formatMessage(
              {
                id: "pages.admin.archive.deleteAfterWatermark",
                defaultMessage:
                  "清理时间不能晚于备份位点（{watermark}）：再往后是最近的数据，要留在热表里",
              },
              { watermark: formatTime(archiveStatus?.nextWindowStart) }
            ),
          ],
        },
      ]);
      return false;
    }

    setRunning(true);
    try {
      const res = await runArchive(toRunBody(values));
      if (!res?.success || !res.data) return false;
      message.success(
        intl.formatMessage(
          {
            id: "pages.admin.archive.runSuccess",
            defaultMessage: "归档完成：{status}",
          },
          { status: res.data.statusText }
        )
      );
      actionRef.current?.reload();
      return true;
    } catch {
      // 错误提示由请求层统一弹，这里只负责别把弹框关掉
      return false;
    } finally {
      setRunning(false);
    }
  };

  /**
   * 创建历史分表：HIS 按完成时间每三个月一张，表不会自己长出来。
   *
   * 归档本身在写之前也会自动补当前窗口的季度表，这里只是提前把未来一年铺好，
   * 免得跨季度的第一天才发现「表不存在」。接口幂等，连点也只是「已存在」。
   */
  const handleCreateHisTables = async () => {
    setCreatingTables(true);
    try {
      const res = await createHisTables(HIS_TABLE_QUARTERS);
      if (!res?.success || !res.data) return;
      const { created, existing } = res.data;
      if (created.length > 0) {
        message.success(
          intl.formatMessage(
            {
              id: "pages.admin.archive.createHisTablesDone",
              defaultMessage:
                "已创建 {count} 张历史表（当前季度起 {quarters} 个季度）",
            },
            { count: created.length, quarters: HIS_TABLE_QUARTERS }
          )
        );
      } else {
        message.info(
          intl.formatMessage(
            {
              id: "pages.admin.archive.createHisTablesExist",
              defaultMessage:
                "未来 {quarters} 个季度的历史表都已存在（共 {count} 张），无需创建",
            },
            { quarters: HIS_TABLE_QUARTERS, count: existing.length }
          )
        );
      }
    } finally {
      setCreatingTables(false);
    }
  };

  const handleRerun = (record: ArchiveJob) => {
    modal.confirm({
      title: intl.formatMessage({
        id: "pages.admin.archive.rerunConfirmTitle",
        defaultMessage: "重跑这个任务？",
      }),
      content: intl.formatMessage(
        {
          id: "pages.admin.archive.rerunConfirmContent",
          defaultMessage:
            "会按原窗口（备份 {from} ~ {to}）重新跑一遍，只补没做完的部分，已处理的数据不会重复。",
        },
        {
          from: formatTime(record.windowStart),
          to: formatTime(record.windowEnd),
        }
      ),
      onOk: async () => {
        setRerunningId(record.jobId);
        try {
          const res = await rerunArchiveJob(record.jobId);
          if (res?.success && res.data) {
            if (res.data.rerunnable) {
              message.warning(
                intl.formatMessage(
                  {
                    id: "pages.admin.archive.rerunNotDone",
                    defaultMessage: "重跑结束，仍为「{status}」，可再次重跑",
                  },
                  { status: res.data.statusText }
                )
              );
            } else {
              message.success(
                intl.formatMessage({
                  id: "pages.admin.archive.rerunSuccess",
                  defaultMessage: "重跑完成",
                })
              );
            }
            actionRef.current?.reload();
          }
        } finally {
          setRerunningId(null);
        }
      },
    });
  };

  const columns: ProColumns<ArchiveJob>[] = [
    {
      title: "ID",
      dataIndex: "jobId",
      width: 70,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.status",
        defaultMessage: "状态",
      }),
      dataIndex: "status",
      width: 110,
      valueType: "select",
      valueEnum: {
        0: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusRunning",
            defaultMessage: "进行中",
          }),
        },
        1: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusBackupSuccess",
            defaultMessage: "备份成功",
          }),
        },
        2: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusBackupIncomplete",
            defaultMessage: "备份未完成",
          }),
        },
        3: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusBackupFailed",
            defaultMessage: "备份失败",
          }),
        },
        4: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusPurgeSuccess",
            defaultMessage: "清理成功",
          }),
        },
        5: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusPurgeIncomplete",
            defaultMessage: "清理未完成",
          }),
        },
        6: {
          text: intl.formatMessage({
            id: "pages.admin.archive.statusPurgeFailed",
            defaultMessage: "清理失败",
          }),
        },
      },
      render: (_, record) => {
        const meta = statusOf(record.status);
        return (
          <Tag color={meta.color}>
            {intl.formatMessage({
              id: meta.id,
              defaultMessage: meta.defaultMessage,
            })}
          </Tag>
        );
      },
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.window",
        defaultMessage: "备份窗口",
      }),
      dataIndex: "windowStart",
      width: 150,
      search: false,
      render: (_, record) => (
        <WindowCell from={record.windowStart} to={record.windowEnd} />
      ),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.deleteWindow",
        defaultMessage: "清理窗口",
      }),
      dataIndex: "deleteStart",
      width: 150,
      search: false,
      render: (_, record) => (
        <WindowCell from={record.deleteStart} to={record.deleteEnd} />
      ),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.archiveProgress",
        defaultMessage: "备份进度",
      }),
      dataIndex: "instanceCount",
      width: 110,
      search: false,
      render: (_, record) => (
        <ProgressCell
          done={record.instanceCount}
          total={record.archiveTotal}
          pending={record.archivePending}
        />
      ),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.purgeProgress",
        defaultMessage: "清理进度",
      }),
      dataIndex: "deletedCount",
      width: 110,
      search: false,
      render: (_, record) => (
        <ProgressCell
          done={record.deletedCount}
          total={record.purgeTotal}
          pending={record.purgePending}
        />
      ),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.startAt",
        defaultMessage: "开始时间",
      }),
      dataIndex: "startAt",
      width: 140,
      search: false,
      render: (_, record) => formatTime(record.startAt),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.cost",
        defaultMessage: "耗时",
      }),
      dataIndex: "finishAt",
      width: 90,
      search: false,
      render: (_, record) => formatCost(intl, record.startAt, record.finishAt),
    },
    {
      title: intl.formatMessage({
        id: "pages.admin.archive.errorMsg",
        defaultMessage: "错误信息",
      }),
      dataIndex: "errorMsg",
      search: false,
      ellipsis: true,
      render: (_, record) =>
        record.errorMsg ? (
          <Tooltip title={record.errorMsg}>
            <Typography.Text type="danger" ellipsis style={{ maxWidth: 240 }}>
              {record.errorMsg}
            </Typography.Text>
          </Tooltip>
        ) : (
          <span style={{ color: "#999" }}>-</span>
        ),
    },
    {
      // 搜索项：按备份窗口的日期区间筛（后端要 ISO-8601，这里转换）
      title: intl.formatMessage({
        id: "pages.admin.archive.windowRange",
        defaultMessage: "备份日期",
      }),
      dataIndex: "windowRange",
      valueType: "dateRange",
      hideInTable: true,
      search: {
        transform: (value: [string, string]) => ({
          windowStartFrom: toUtcDayStartIso(value[0]),
          windowEndTo: toUtcDayEndIso(value[1]),
        }),
      },
    },
    {
      title: intl.formatMessage({
        id: "pages.system.common.actions",
        defaultMessage: "操作",
      }),
      valueType: "option",
      width: 110,
      fixed: "right",
      render: (_, record) => [
        record.rerunnable ? (
          <a
            key="rerun"
            onClick={() => {
              if (rerunningId !== null) return;
              handleRerun(record);
            }}
          >
            {rerunningId === record.jobId
              ? intl.formatMessage({
                  id: "pages.admin.archive.rerunning",
                  defaultMessage: "重跑中…",
                })
              : intl.formatMessage({
                  id: "pages.admin.archive.rerun",
                  defaultMessage: "重跑",
                })}
          </a>
        ) : null,
        <a key="detail" onClick={() => setDetail(record)}>
          {intl.formatMessage({
            id: "pages.admin.archive.detail",
            defaultMessage: "详情",
          })}
        </a>,
      ],
    },
  ];

  const detailStatus = detail ? statusOf(detail.status) : undefined;

  /** 详情抽屉的字段（antd v6 的 Descriptions 走 items） */
  const detailItems: DescriptionsProps["items"] = detail
    ? [
        {
          key: "status",
          label: intl.formatMessage({
            id: "pages.admin.archive.status",
            defaultMessage: "状态",
          }),
          children: detailStatus ? (
            <Tag color={detailStatus.color}>
              {intl.formatMessage({
                id: detailStatus.id,
                defaultMessage: detailStatus.defaultMessage,
              })}
            </Tag>
          ) : (
            "-"
          ),
        },
        {
          key: "window",
          label: intl.formatMessage({
            id: "pages.admin.archive.window",
            defaultMessage: "备份窗口",
          }),
          children: `${formatTime(detail.windowStart)} ~ ${formatTime(
            detail.windowEnd
          )}`,
        },
        {
          key: "deleteWindow",
          label: intl.formatMessage({
            id: "pages.admin.archive.deleteWindow",
            defaultMessage: "清理窗口",
          }),
          children: `${formatTime(detail.deleteStart)} ~ ${formatTime(
            detail.deleteEnd
          )}`,
        },
        {
          key: "archiveProgress",
          label: intl.formatMessage({
            id: "pages.admin.archive.archiveProgress",
            defaultMessage: "备份进度",
          }),
          children: intl.formatMessage(
            {
              id: "pages.admin.archive.progressText",
              defaultMessage: "需要 {total}，已备份 {done}，未备份 {pending}",
            },
            {
              total: detail.archiveTotal,
              done: detail.instanceCount,
              pending: detail.archivePending,
            }
          ),
        },
        {
          key: "purgeProgress",
          label: intl.formatMessage({
            id: "pages.admin.archive.purgeProgress",
            defaultMessage: "清理进度",
          }),
          children: intl.formatMessage(
            {
              id: "pages.admin.archive.purgeProgressText",
              defaultMessage: "需要 {total}，已删除 {done}，未删除 {pending}",
            },
            {
              total: detail.purgeTotal,
              done: detail.deletedCount,
              pending: detail.purgePending,
            }
          ),
        },
        {
          key: "startAt",
          label: intl.formatMessage({
            id: "pages.admin.archive.startAt",
            defaultMessage: "开始时间",
          }),
          children: formatTime(detail.startAt),
        },
        {
          key: "finishAt",
          label: intl.formatMessage({
            id: "pages.admin.archive.finishAt",
            defaultMessage: "结束时间",
          }),
          children: formatTime(detail.finishAt),
        },
        {
          key: "cost",
          label: intl.formatMessage({
            id: "pages.admin.archive.cost",
            defaultMessage: "耗时",
          }),
          children: formatCost(intl, detail.startAt, detail.finishAt),
        },
        {
          key: "errorMsg",
          label: intl.formatMessage({
            id: "pages.admin.archive.errorMsg",
            defaultMessage: "错误信息",
          }),
          children: detail.errorMsg ? (
            <Typography.Text type="danger">{detail.errorMsg}</Typography.Text>
          ) : (
            <span style={{ color: "#999" }}>
              {intl.formatMessage({
                id: "pages.admin.archive.noError",
                defaultMessage: "无",
              })}
            </span>
          ),
        },
      ]
    : [];

  /** 弹框里的两行提示：把「留空会跑哪一段」直接写出来，比让人猜保留天数好 */
  /** 位点两端相同 = 已经追平，这时提示「没有可备份的」比显示一个空区间清楚 */
  const backupHint = (() => {
    const start = toDayjs(archiveStatus?.nextWindowStart);
    const end = toDayjs(archiveStatus?.nextWindowEnd);
    if (!start || !end) {
      return intl.formatMessage({
        id: "pages.admin.archive.backupHintEmpty",
        defaultMessage:
          "留空 = 接着上次备份位点往后一天，从没备份过就回补昨天一整天",
      });
    }
    if (start.isSame(end)) {
      return intl.formatMessage({
        id: "pages.admin.archive.backupHintNothing",
        defaultMessage: "留空 = 已经追到最新，本次没有可备份的数据",
      });
    }
    return intl.formatMessage(
      {
        id: "pages.admin.archive.backupHint",
        defaultMessage: "留空 = {from} ~ {to}（接着上次备份位点往后一天）",
      },
      {
        from: formatTime(archiveStatus?.nextWindowStart),
        to: formatTime(archiveStatus?.nextWindowEnd),
      }
    );
  })();

  const purgeHint = (() => {
    const start = toDayjs(archiveStatus?.nextDeleteStart);
    const end = toDayjs(archiveStatus?.nextDeleteEnd);
    if (!start || !end) {
      return intl.formatMessage({
        id: "pages.admin.archive.purgeHintEmpty",
        defaultMessage: "留空 = 备份窗口往前推保留天数，只删已经备份过的那一段",
      });
    }
    if (start.isSame(end)) {
      return intl.formatMessage({
        id: "pages.admin.archive.purgeHintNothing",
        defaultMessage: "留空 = 暂时没有到期的数据可清理（保留期内的不动）",
      });
    }
    return intl.formatMessage(
      {
        id: "pages.admin.archive.purgeHint",
        defaultMessage: "留空 = {from} ~ {to}（备份窗口往前推保留天数）",
      },
      {
        from: formatTime(archiveStatus?.nextDeleteStart),
        to: formatTime(archiveStatus?.nextDeleteEnd),
      }
    );
  })();

  return (
    <PageContainer
      header={{
        title: <FormattedMessage id="menu.archive" defaultMessage="数据归档" />,
      }}
    >
      <ProTable<ArchiveJob>
        headerTitle={intl.formatMessage({
          id: "pages.admin.archive.title",
          defaultMessage: "归档任务",
        })}
        rowKey="jobId"
        actionRef={actionRef}
        columns={columns}
        scroll={{ x: 1200 }}
        search={{ labelWidth: "auto" }}
        request={async (params) => {
          const res = await listArchiveJobs({
            page: params.current,
            size: params.pageSize,
            status:
              params.status === undefined || params.status === ""
                ? undefined
                : Number(params.status),
            windowStartFrom: params.windowStartFrom,
            windowEndTo: params.windowEndTo,
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Button
            key="run"
            type="primary"
            icon={<SyncOutlined />}
            onClick={openRun}
          >
            {intl.formatMessage({
              id: "pages.admin.archive.runNow",
              defaultMessage: "立即归档",
            })}
          </Button>,
          <Button
            key="refresh"
            icon={<ReloadOutlined />}
            onClick={() => actionRef.current?.reload()}
          >
            {intl.formatMessage({
              id: "pages.system.common.refresh",
              defaultMessage: "刷新",
            })}
          </Button>,
          // 历史分表按季度建，不点也不会自己长出来；归档前也会自动补，这里只是提前铺
          <Button
            key="his-tables"
            icon={<TableOutlined />}
            loading={creatingTables}
            onClick={handleCreateHisTables}
          >
            {intl.formatMessage({
              id: "pages.admin.archive.createHisTables",
              defaultMessage: "创建历史表",
            })}
          </Button>,
        ]}
      />

      {/* 两个窗口都可留空：只填一个就等于「只做那一件事」 */}
      <ModalForm<RunFormValues>
        title={intl.formatMessage({
          id: "pages.admin.archive.runTitle",
          defaultMessage: "立即归档",
        })}
        open={runOpen}
        onOpenChange={(open) => {
          setRunOpen(open);
          if (!open) form.resetFields();
        }}
        form={form}
        width={560}
        modalProps={{ destroyOnHidden: true, maskClosable: false }}
        submitter={{
          searchConfig: {
            submitText: intl.formatMessage({
              id: "pages.admin.archive.runSubmit",
              defaultMessage: "确定",
            }),
            resetText: intl.formatMessage({
              id: "pages.system.common.cancel",
              defaultMessage: "取消",
            }),
          },
          submitButtonProps: { loading: running },
        }}
        onFinish={handleRun}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={intl.formatMessage({
            id: "pages.admin.archive.runTip",
            defaultMessage:
              "备份只把实例复制进历史表、不删热表；清理只删已经备份过的那一段。耗时可能较长，期间页面可以关掉。",
          })}
        />

        <ProFormDateTimeRangePicker
          name="archiveWindow"
          label={intl.formatMessage({
            id: "pages.admin.archive.backupTime",
            defaultMessage: "备份时间（可选）",
          })}
          width="xl"
          extra={backupHint}
          fieldProps={{
            showTime: true,
            format: "YYYY-MM-DD HH:mm",
            style: { width: "100%" },
            placeholder: [
              intl.formatMessage({
                id: "pages.admin.archive.startAt",
                defaultMessage: "开始时间",
              }),
              intl.formatMessage({
                id: "pages.admin.archive.finishAt",
                defaultMessage: "结束时间",
              }),
            ],
          }}
          rules={[
            {
              validator: (_, value?: [RangeValue, RangeValue]) => {
                const start = toDayjs(value?.[0]);
                const end = toDayjs(value?.[1]);
                if (!start || !end) return Promise.resolve();
                if (!end.isAfter(start)) {
                  return Promise.reject(
                    new Error(
                      intl.formatMessage({
                        id: "pages.admin.archive.windowOrder",
                        defaultMessage: "结束时间要晚于开始时间",
                      })
                    )
                  );
                }
                if (end.isAfter(dayjs().startOf("day"))) {
                  return Promise.reject(
                    new Error(
                      intl.formatMessage({
                        id: "pages.admin.archive.windowToday",
                        defaultMessage:
                          "备份时间不能选到今天：今天的实例要等明天",
                      })
                    )
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        />

        <ProFormDateTimeRangePicker
          name="deleteWindow"
          label={intl.formatMessage({
            id: "pages.admin.archive.purgeTime",
            defaultMessage: "清理时间（可选）",
          })}
          width="xl"
          extra={purgeHint}
          fieldProps={{
            showTime: true,
            format: "YYYY-MM-DD HH:mm",
            style: { width: "100%" },
            placeholder: [
              intl.formatMessage({
                id: "pages.admin.archive.startAt",
                defaultMessage: "开始时间",
              }),
              intl.formatMessage({
                id: "pages.admin.archive.finishAt",
                defaultMessage: "结束时间",
              }),
            ],
          }}
          rules={[
            {
              validator: (_, value?: [RangeValue, RangeValue]) => {
                const start = toDayjs(value?.[0]);
                const end = toDayjs(value?.[1]);
                if (!start || !end) return Promise.resolve();
                if (!end.isAfter(start)) {
                  return Promise.reject(
                    new Error(
                      intl.formatMessage({
                        id: "pages.admin.archive.windowOrder",
                        defaultMessage: "结束时间要晚于开始时间",
                      })
                    )
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        />
      </ModalForm>

      <Drawer
        width={560}
        open={!!detail}
        onClose={() => setDetail(undefined)}
        title={intl.formatMessage(
          {
            id: "pages.admin.archive.detailTitle",
            defaultMessage: "归档任务 #{id}",
          },
          { id: detail?.jobId }
        )}
        extra={
          detail?.rerunnable ? (
            <Button
              size="small"
              onClick={() => {
                if (!detail) return;
                setDetail(undefined);
                handleRerun(detail);
              }}
            >
              {intl.formatMessage({
                id: "pages.admin.archive.rerun",
                defaultMessage: "重跑",
              })}
            </Button>
          ) : null
        }
      >
        <Descriptions column={1} size="small" bordered items={detailItems} />
      </Drawer>
    </PageContainer>
  );
};

export default ArchivePage;
