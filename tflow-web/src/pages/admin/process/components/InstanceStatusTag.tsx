import { useIntl } from '@umijs/max';
import { Tag } from 'antd';

/**
 * 实例状态 → 展示口径。
 *
 * 取值来自后端 `resolveInstanceStatus`：`running` / `completed` / `rejected`，
 * 与「实例状态」接口（§13.11）保持同一套字符串，前端不做二次枚举。
 */
const STATUS_META: Record<
  string,
  { color: string; id: string; defaultMessage: string }
> = {
  running: {
    color: 'processing',
    id: 'pages.admin.process.approval.status.running',
    defaultMessage: '进行中',
  },
  completed: {
    color: 'success',
    id: 'pages.admin.process.approval.status.completed',
    defaultMessage: '已完成',
  },
  rejected: {
    color: 'error',
    id: 'pages.admin.process.approval.status.rejected',
    defaultMessage: '已拒绝',
  },
  cancelled: {
    color: 'default',
    id: 'pages.admin.process.approval.status.cancelled',
    defaultMessage: '已撤销',
  },
};

type Props = {
  /** `detail.processInstanceStatus`；缺失时不渲染 */
  status?: string | null;
};

/**
 * 页头标题旁的实例状态标签。
 *
 * 未识别的取值原样透出（灰底），避免后端新增状态时前端静默吞掉。
 */
const InstanceStatusTag: React.FC<Props> = ({ status }) => {
  const intl = useIntl();
  if (!status) return null;

  const meta = STATUS_META[status];

  return (
    <Tag
      color={meta?.color ?? 'default'}
      style={{
        marginInlineEnd: 0,
        fontSize: 12,
        fontWeight: 400,
        lineHeight: '20px',
      }}
    >
      {meta
        ? intl.formatMessage({
            id: meta.id,
            defaultMessage: meta.defaultMessage,
          })
        : status}
    </Tag>
  );
};

export default InstanceStatusTag;
