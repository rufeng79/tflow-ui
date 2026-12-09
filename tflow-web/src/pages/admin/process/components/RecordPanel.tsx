import { useIntl } from '@umijs/max';
import { Empty, Flex, Popover, Spin, Tag, Timeline, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import { formatDateTime, formatDuration } from './format';

const useStyles = createStyles(({ token }) => ({
  wrap: { padding: '16px 4px 0' },
  head: { fontSize: 13 },
  who: { fontSize: 11, color: token.colorTextSecondary },
  time: { fontSize: 11, color: token.colorTextTertiary, marginTop: 2 },
  center: { padding: '40px 0', textAlign: 'center' },
  /**
   * 审批备注：单独一行放在时间下面。
   *
   * 不用「行内右对齐」——那要靠 flex 的 `margin-left: auto` + 百分比宽度，
   * 遇到时间轴的嵌套布局容易被挤成 0 宽（文本直接看不见）。块级 + 换行最稳。
   */
  remark: {
    margin: '6px 0',
    fontSize: 12,
    lineHeight: '20px',
    color: token.colorTextSecondary,
    wordBreak: 'break-word',
  },
  logTitle: {
    marginTop: 20,
    marginBottom: 12,
    fontSize: 12,
    fontWeight: 500,
    color: token.colorText,
  },
  /** 自动节点的「执行上下文」入口 */
  contextLink: {
    fontSize: 12,
  },
  /** 上下文 JSON：等宽、限高可滚，长值不会把气泡撑到屏幕外 */
  contextJson: {
    margin: 0,
    maxWidth: 460,
    maxHeight: 320,
    overflow: 'auto',
    fontSize: 12,
    lineHeight: '18px',
    color: token.colorText,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
}));

/** 任务状态：跳过（没有可用处理人，节点被自动跳过） */
const TASK_STATUS_SKIPPED = 6;

/**
 * 一条记录的颜色：`dot` 给时间轴的圆点，`text` 给节点名 / 动作名。
 *
 * 圆点用饱和色，文字用深一档 —— 黄色 #faad14 直接当文字色在白底上太浅看不清。
 */
export type RecordColor = { dot: string; text: string };

const COLORS = {
  /** 通过（含发起、没有 action 的老数据） */
  pass: { dot: '#52c41a', text: '#389e0d' },
  /** 驳回：退回历史节点，流程还活着 */
  return: { dot: '#faad14', text: '#d48806' },
  /** 拒绝：整单结束 */
  reject: { dot: '#ff4d4f', text: '#cf1322' },
  /** 转办 / 代办：只换处理人，流程不动 */
  handover: { dot: '#1677ff', text: '#0958d9' },
  /** 跳过：没有匹配到处理人 */
  skipped: { dot: '#bfbfbf', text: '#8c8c8c' },
  /** 撤销：整单作废 */
  cancel: { dot: '#8c8c8c', text: '#595959' },
} satisfies Record<string, RecordColor>;

/**
 * 节点轨迹的颜色。
 *
 * 驳回与拒绝在 `taskStatus` 上都是 3，只能看 `approveResult`：
 * 通过绿 / 驳回黄 / 拒绝红。还在跑的任务保持蓝色，跳过灰。
 */
export const colorOfNode = (node: Runtime.ProcessNodeRecord): RecordColor => {
  if (!node.endTime && node.taskStatus !== TASK_STATUS_SKIPPED)
    return COLORS.handover;
  if (node.taskStatus === TASK_STATUS_SKIPPED) return COLORS.skipped;
  // 4 撤销 / 5 终止：没被人处理过，灰着
  if (node.taskStatus === 4 || node.taskStatus === 5) return COLORS.cancel;
  switch (node.approveResult) {
    case 'return':
      return COLORS.return;
    case 'reject':
      return COLORS.reject;
    case 'cancel':
      return COLORS.cancel;
    default:
      return COLORS.pass;
  }
};

/** 流转日志的颜色：驳回黄 / 拒绝红 / 转办与代办蓝 / 撤销灰 */
export const colorOfLog = (log: Runtime.ProcessTaskLog): RecordColor => {
  switch (log.action) {
    case 'return':
      return COLORS.return;
    case 'reject':
      return COLORS.reject;
    case 'transfer':
    case 'delegate':
    case 'delegate_finish':
      return COLORS.handover;
    case 'cancel':
      return COLORS.cancel;
    default:
      return COLORS.pass;
  }
};

/**
 * 自动执行的节点（serviceTask / scriptTask / callActivity …）。
 *
 * 这些节点没有 `biz_task`，`assignee` / `taskStatus` / `approveResult` 都是空，
 * 不能按「待认领」展示，也不能当成人审过的节点。
 */
const isAutoNode = (node: Runtime.ProcessNodeRecord) =>
  node.nodeType !== 'startEvent' && node.nodeType !== 'userTask';

/**
 * 节点轨迹上的状态标签。
 *
 * 「开始」后面的「发起」是这类标签的第一个：成功通过的节点不用再标（绿点已经说明），
 * 但**非成功的特殊节点**光靠圆点颜色不够明确 —— 驳回 / 拒绝 / 跳过 / 撤销 / 终止
 * 都补一个文字标签，和颜色一起看。
 */
export type NodeTag = {
  text: string;
  color: 'default' | 'warning' | 'error';
};

type IntlShape = ReturnType<typeof useIntl>;

/** 未传 intl 时保留中文原文，兼容直接调用这些纯函数的场景 */
const tr = (
  intl: IntlShape | undefined,
  id: string,
  defaultMessage: string,
  values?: Record<string, string>,
): string => {
  if (intl) return intl.formatMessage({ id, defaultMessage }, values);
  return defaultMessage.replace(/\{(\w+)\}/g, (_, key) => values?.[key] ?? '');
};

export const tagOfNode = (
  node: Runtime.ProcessNodeRecord,
  intl?: IntlShape,
): NodeTag | null => {
  if (node.nodeType === 'startEvent')
    return {
      text: tr(intl, 'pages.admin.process.record.start', '发起'),
      color: 'default',
    };
  // 系统自动执行的节点（服务任务 / 脚本任务 …）
  if (isAutoNode(node))
    return {
      text: tr(intl, 'pages.admin.process.record.auto', '自动执行'),
      color: 'default',
    };
  // 没有可用处理人，节点被自动跳过
  if (node.taskStatus === TASK_STATUS_SKIPPED) {
    return {
      text: tr(intl, 'pages.admin.process.approval.actionTag.skip', '跳过'),
      color: 'default',
    };
  }
  // 4 撤销 / 5 终止：没被人处理过
  if (node.taskStatus === 4)
    return {
      text: tr(intl, 'pages.admin.process.approval.actionTag.cancel', '撤销'),
      color: 'default',
    };
  if (node.taskStatus === 5)
    return {
      text: tr(intl, 'pages.admin.process.record.terminate', '终止'),
      color: 'default',
    };
  // 驳回与拒绝在 task_status 上都是 3，只能看 approve_result
  switch (node.approveResult) {
    case 'return':
      return {
        text: tr(intl, 'pages.admin.process.approval.actionTag.return', '驳回'),
        color: 'warning',
      };
    case 'reject':
      return {
        text: tr(intl, 'pages.admin.process.approval.actionTag.reject', '拒绝'),
        color: 'error',
      };
    case 'cancel':
      return {
        text: tr(intl, 'pages.admin.process.approval.actionTag.cancel', '撤销'),
        color: 'default',
      };
    default:
      // 通过 / 自动通过：不额外标注，避免每条都挂一串标签
      return null;
  }
};

/**
 * 流转动作 → 一句人话（动作的接收方在日志里，节点名单独一行展示）
 */
const describeLog = (log: Runtime.ProcessTaskLog, intl?: IntlShape) => {
  switch (log.action) {
    case 'transfer':
      return tr(
        intl,
        'pages.admin.process.record.log.transfer',
        '转办给 {user}',
        { user: log.toUser || '-' },
      );
    case 'delegate':
      return tr(
        intl,
        'pages.admin.process.record.log.delegate',
        '委派 {user} 代办',
        { user: log.toUser || '-' },
      );
    case 'delegate_finish':
      return tr(
        intl,
        'pages.admin.process.record.log.delegateFinish',
        '代办完成，已交回原处理人',
      );
    case 'return':
      return tr(
        intl,
        'pages.admin.process.record.log.return',
        '驳回至 {node}',
        { node: log.targetNodeName || '-' },
      );
    case 'reject':
      return tr(
        intl,
        'pages.admin.process.record.log.reject',
        '拒绝，流程终止',
      );
    case 'cancel':
      return tr(intl, 'pages.admin.process.approval.cancel', '撤销流程');
    default:
      return log.actionName || log.action;
  }
};

type Props = {
  nodes?: Runtime.ProcessNodeRecord[];
  /** 流转日志：转办 / 代办 / 驳回 / 拒绝 / 撤销 */
  logs?: Runtime.ProcessTaskLog[];
  loading?: boolean;
};

/**
 * 「审批记录」标签页：按时间顺序列出实例走过的节点。
 *
 * 数据来自 nodes 接口（懒加载，只在切到本 tab 时请求）。
 * 后端给「节点名 + 处理人 + 起止时间 + 任务状态 + 备注」，`endTime` 为空表示仍在处理中；
 * 备注是审批意见（跳过时是跳过原因），节点表单里的变量快照不在这里。
 */
const RecordPanel: React.FC<Props> = ({ nodes, logs, loading }) => {
  const { styles } = useStyles();
  const intl = useIntl();
  const contextLabel = intl.formatMessage({
    id: 'pages.admin.process.record.context',
    defaultMessage: '执行上下文',
  });
  const remarkPrefix = intl.formatMessage({
    id: 'pages.admin.process.record.remarkPrefix',
    defaultMessage: '备注：',
  });

  if (loading && !nodes) {
    return (
      <div className={styles.center}>
        <Spin />
      </div>
    );
  }

  if (!nodes?.length) {
    return (
      <div className={styles.center}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={intl.formatMessage({
            id: 'pages.admin.process.record.empty',
            defaultMessage: '暂无流转记录',
          })}
        />
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <Timeline
        items={nodes.map((node, index) => {
          // 跳过也是「已经走完」，但没有处理人 —— 不能当待认领，也不能报处理中
          const skipped = node.taskStatus === TASK_STATUS_SKIPPED;
          const auto = isAutoNode(node);
          const running = !node.endTime && !skipped;
          const tag = tagOfNode(node, intl);
          const duration = formatDuration(
            node.startTime ?? undefined,
            node.endTime,
          );
          const tone = colorOfNode(node);
          return {
            key:
              node.bizTaskId ??
              `${node.nodeType}-${node.nodeName}-${node.startTime ?? index}`,
            color: tone.dot,
            content: (
              <div>
                <Flex align="center" gap={8} wrap>
                  <span className={styles.head} style={{ color: tone.text }}>
                    {node.nodeName}
                  </span>
                  {tag && (
                    <Tag color={tag.color} style={{ marginInlineEnd: 0 }}>
                      {tag.text}
                    </Tag>
                  )}
                  {running && (
                    <Tag color="processing" style={{ marginInlineEnd: 0 }}>
                      {intl.formatMessage({
                        id: 'pages.admin.process.record.processing',
                        defaultMessage: '处理中',
                      })}
                    </Tag>
                  )}
                  <span className={styles.who}>
                    {node.assignee ||
                      (skipped || auto
                        ? '-'
                        : intl.formatMessage({
                            id: 'pages.admin.tasks.tab.unassigned',
                            defaultMessage: '待认领',
                          }))}
                  </span>
                  {auto && node.context && (
                    <Popover
                      trigger="click"
                      placement="right"
                      title={contextLabel}
                      content={
                        <pre className={styles.contextJson}>
                          {JSON.stringify(node.context, null, 2)}
                        </pre>
                      }
                    >
                      <a className={styles.contextLink}>{contextLabel}</a>
                    </Popover>
                  )}
                </Flex>
                {node.remark && (
                  <Tooltip
                    title={node.remark}
                    placement="topLeft"
                    mouseEnterDelay={0.2}
                  >
                    <div className={styles.remark}>
                      {remarkPrefix}
                      {node.remark}
                    </div>
                  </Tooltip>
                )}
                <div className={styles.time}>
                  {formatDateTime(node.startTime)}
                  {' → '}
                  {running
                    ? intl.formatMessage({
                        id: 'pages.admin.process.approval.status.running',
                        defaultMessage: '进行中',
                      })
                    : formatDateTime(node.endTime)}
                  {duration
                    ? ` · ${intl.formatMessage(
                        {
                          id: 'pages.admin.process.record.duration',
                          defaultMessage: '耗时 {duration}',
                        },
                        { duration },
                      )}`
                    : ''}
                </div>
              </div>
            ),
          };
        })}
      />

      {/*
        流转日志：转办 / 代办 / 驳回 / 拒绝 / 撤销。
        这些动作不产生新任务，nodeData 里看不到，单独一段列在时间轴下面。
      */}
      {logs && logs.length > 0 && (
        <>
          <div className={styles.logTitle}>
            {intl.formatMessage({
              id: 'pages.admin.process.record.logTitle',
              defaultMessage: '流转日志',
            })}
          </div>
          <Timeline
            items={logs.map((log, index) => {
              const tone = colorOfLog(log);
              return {
                key: `${log.action}-${log.createTime ?? index}`,
                color: tone.dot,
                content: (
                  <div>
                    <Flex align="center" gap={8} wrap>
                      <span
                        className={styles.head}
                        style={{ color: tone.text }}
                      >
                        {log.actionName}
                      </span>
                      <span className={styles.who}>{log.fromUser || '-'}</span>
                      {log.taskName && (
                        <Tag style={{ marginInlineEnd: 0 }}>{log.taskName}</Tag>
                      )}
                    </Flex>
                    <div className={styles.remark}>
                      {describeLog(log, intl)}
                    </div>
                    {log.comment && (
                      <div className={styles.remark}>
                        {remarkPrefix}
                        {log.comment}
                      </div>
                    )}
                    <div className={styles.time}>
                      {formatDateTime(log.createTime)}
                    </div>
                  </div>
                ),
              };
            })}
          />
        </>
      )}
    </div>
  );
};

export default RecordPanel;
