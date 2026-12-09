import * as AntdIcons from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Avatar, Button, Card, Flex, Input, Typography, Upload } from 'antd';
import { createStyles } from 'antd-style';

const useStyles = createStyles(({ token }) => ({
  nodeLabel: {
    fontSize: 11,
    color: token.colorTextTertiary,
    marginBottom: 2,
  },
  who: { marginBottom: 14 },
  name: {
    fontSize: 13,
    fontWeight: 500,
    color: token.colorText,
    lineHeight: 1.4,
  },
  role: { fontSize: 11, color: token.colorTextTertiary },
  label: {
    fontSize: 12,
    fontWeight: 500,
    color: token.colorText,
    marginBottom: 6,
  },
  chips: { margin: '8px 0 10px' },
  chip: { fontSize: 11, height: 22, padding: '0 8px' },
  attBar: { marginBottom: 6 },
  attHint: { fontSize: 10, color: token.colorTextTertiary },
  draft: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 11,
    color: token.colorTextSecondary,
    background: token.colorFillQuaternary,
    borderRadius: token.borderRadiusSM,
    padding: '4px 8px',
    marginBottom: 5,
  },
  pending: { fontSize: 10, color: token.colorTextTertiary },
  need: {
    fontSize: 11,
    lineHeight: 1.55,
    color: token.colorWarningText,
    background: token.colorWarningBg,
    borderRadius: token.borderRadiusSM,
    padding: '7px 9px',
    margin: '8px 0',
  },
  error: { fontSize: 12, display: 'block', margin: '8px 0' },
  delegated: {
    fontSize: 11,
    lineHeight: 1.55,
    color: token.colorInfoText,
    background: token.colorInfoBg,
    borderRadius: token.borderRadiusSM,
    padding: '7px 9px',
    marginBottom: 10,
  },
  note: { fontSize: 11, display: 'block', marginTop: 8 },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
    marginTop: 10,
  },
  dividerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    margin: '12px 0 8px',
    fontSize: 11,
    color: token.colorTextTertiary,
  },
  divider: {
    border: 0,
    height: 1,
    flex: 1,
    background: token.colorSplit,
    margin: 0,
  },
}));

/** Operation.icon 是字符串（如 'CheckCircleOutlined'），解析成组件 */
const resolveIcon = (iconName?: string) => {
  if (!iconName) return undefined;
  return (AntdIcons as unknown as Record<string, React.ComponentType>)[
    iconName
  ];
};

type ButtonStyle = {
  type: 'primary' | 'default' | 'dashed' | 'link';
  danger: boolean;
};

/**
 * 按钮样式取设计器里配的 `buttonType`（后端原样下发）。
 *
 * antd 的「危险」不是 type 而是独立的 `danger` 开关，所以 danger 要拆成
 * `type=default + danger`；其余 dashed / link 直接对应 antd 的 type。
 * 老数据 / 没配样式时按 code 兜底：通过类 → primary，拒绝 → danger。
 */
const buttonStyleOf = (op: Runtime.Operation): ButtonStyle => {
  switch (op.buttonType) {
    case 'primary':
    case 'default':
    case 'dashed':
    case 'link':
      return { type: op.buttonType, danger: false };
    case 'danger':
      return { type: 'default', danger: true };
    default:
      return {
        type:
          op.code === 'pass' || op.code === 'approve' ? 'primary' : 'default',
        danger: op.code === 'reject',
      };
  }
};

type Props = {
  /** 当前处理人用户名；空表示待认领 */
  assignee?: string;
  /** 是否代办中（任务被委派、还没交回原处理人） */
  delegated?: boolean;
  /** 代办时的原处理人 */
  delegatedOwner?: string;
  operations: Runtime.Operation[];
  submitting: boolean;
  /**
   * 正在提交的那个操作的 code。
   *
   * 只让它转圈，其余按钮置灰 —— 五个动作共用一次提交，全转圈的话
   * 看不出点的是哪个，也拦不住一只手连点第二个动作。
   */
  submittingOperation?: string;
  comment: string;
  onCommentChange: (value: string) => void;
  requiredMissing: number;
  error?: string;
  drafts: Runtime.ProcessAttachmentItem[];
  uploading: boolean;
  onUpload: (file: File) => void;
  onRemoveDraft: (id: string) => void;
  onSubmit: (op: Runtime.Operation) => void;
};

/**
 * 右侧审批面板：当前处理人 + 审批意见 + 附件 + 操作按钮。
 *
 * **只在「当前待办里有我」时才渲染**（由页面判断 `currentTask[].taskAssignee`），
 * 不是我的任务就整块隐藏，页面只剩只读信息。
 *
 * 左侧「节点信息」展示**已通过节点**的历史（节点名 + 审批意见 + 表单快照），
 * 本次要填的意见 / 附件 / 按钮都收在右栏，避免与历史混在一起。
 *
 * 后端 detail 接口的 currentTask 不带节点名，所以这里不展示节点名 ——
 * 节点名去「审批记录」里看。按钮由 `currentTask[].operations` 驱动，前端不枚举动作。
 */
const ApprovalPanel: React.FC<Props> = ({
  assignee,
  delegated,
  delegatedOwner,
  operations,
  submitting,
  submittingOperation,
  comment,
  onCommentChange,
  requiredMissing,
  error,
  drafts,
  uploading,
  onUpload,
  onRemoveDraft,
  onSubmit,
}) => {
  const { styles, theme } = useStyles();
  const intl = useIntl();

  const assigneeText =
    assignee ||
    intl.formatMessage({
      id: 'pages.admin.tasks.tab.unassigned',
      defaultMessage: '待认领',
    });
  const quickPhrases = [
    intl.formatMessage({
      id: 'pages.admin.process.approval.quickAgree',
      defaultMessage: '同意，无异议',
    }),
    intl.formatMessage({
      id: 'pages.admin.process.approval.quickMaterials',
      defaultMessage: '材料齐全，予以通过',
    }),
    intl.formatMessage({
      id: 'pages.admin.process.approval.quickNeedInfo',
      defaultMessage: '请补充说明',
    }),
  ];

  /**
   * 按钮分两组：流程设计时配在节点上的（通过 / 拒绝 / 自定义…），
   * 和后端按任务状态自动附加的（驳回 / 转办 / 代办）。
   *
   * 后端用 `builtin` 标记来源，而不是前端按 code 猜 ——
   * 这些动作同样可以在设计器里显式配上，那种情况算设计者的按钮。
   */
  const configuredOperations = operations.filter((op) => !op.builtin);
  const builtinOperations = operations.filter((op) => op.builtin);
  /** 两组都有按钮时才画分组标题，单组时不额外加线 */
  const showGroupTitles =
    configuredOperations.length > 0 && builtinOperations.length > 0;

  /** 分割线：两条细线中间夹一行分组文字（节点操作 / 系统操作） */
  const renderGroupDivider = (text: string) => (
    <div className={styles.dividerRow}>
      <hr className={styles.divider} />
      <span>{text}</span>
      <hr className={styles.divider} />
    </div>
  );

  /**
   * 单按钮时占满两列会太宽、只占一列又偏左：改成一列居中，
   * 宽度从原来的一半加到 75%（加一半），和截图里的视觉重心一致。
   */
  const renderButtons = (list: Runtime.Operation[], centerSingle = false) => (
    <div
      className={styles.grid}
      style={
        centerSingle && list.length === 1
          ? { gridTemplateColumns: '1fr', justifyItems: 'center' }
          : undefined
      }
    >
      {list.map((op) => {
        const IconComp = resolveIcon(op.icon);
        const { type, danger } = buttonStyleOf(op);
        /** 只有点下去的那个按钮转圈 */
        const isSubmitting = submitting && op.code === submittingOperation;
        return (
          <Button
            key={op.code}
            type={type}
            danger={danger}
            icon={IconComp ? <IconComp /> : undefined}
            loading={isSubmitting}
            // 提交中把其余动作置灰：这几秒里再点一个就是第二个请求
            disabled={submitting && !isSubmitting}
            style={
              centerSingle && list.length === 1 ? { width: '75%' } : undefined
            }
            onClick={() => onSubmit(op)}
          >
            {op.name}
          </Button>
        );
      })}
    </div>
  );

  return (
    <Card styles={{ body: { padding: 14 } }}>
      <div className={styles.nodeLabel}>
        {intl.formatMessage({
          id: 'pages.admin.process.approval.currentNodeLabel',
          defaultMessage: '当前节点',
        })}
      </div>
      <Flex align="center" gap={8} className={styles.who}>
        <Avatar
          size={26}
          style={{
            background: theme.colorPrimaryBg,
            color: theme.colorPrimaryText,
            fontSize: 12,
          }}
        >
          {assigneeText.slice(0, 1)}
        </Avatar>
        <div>
          <div className={styles.name}>{assigneeText}</div>
          <div className={styles.role}>
            {delegated
              ? intl.formatMessage(
                  {
                    id: 'pages.admin.process.approval.delegating',
                    defaultMessage: '代办中 · 原处理人 {owner}',
                  },
                  { owner: delegatedOwner || '-' },
                )
              : intl.formatMessage({
                  id: 'pages.admin.process.approval.currentNodeHint',
                  defaultMessage: '待你审批',
                })}
          </div>
        </div>
      </Flex>

      {delegated && (
        <div className={styles.delegated}>
          {intl.formatMessage({
            id: 'pages.admin.process.approval.delegatedHint',
            defaultMessage:
              '该任务由原处理人委派给你代办：提交后任务会交回原处理人，由他决定通过 / 驳回 / 拒绝。',
          })}
        </div>
      )}

      <div className={styles.label}>
        {intl.formatMessage({
          id: 'pages.admin.process.approval.comment',
          defaultMessage: '审批意见',
        })}
      </div>
      <Input.TextArea
        value={comment}
        onChange={(event) => onCommentChange(event.target.value)}
        placeholder={intl.formatMessage({
          id: 'pages.admin.process.approval.commentPlaceholder',
          defaultMessage: '请输入审批意见，驳回 / 拒绝时必填',
        })}
        rows={4}
        maxLength={200}
        showCount
      />

      <Flex gap={6} wrap="wrap" className={styles.chips}>
        {quickPhrases.map((phrase) => (
          <Button
            key={phrase}
            size="small"
            className={styles.chip}
            onClick={() => onCommentChange(phrase)}
          >
            {phrase}
          </Button>
        ))}
      </Flex>

      <Flex align="center" gap={8} className={styles.attBar}>
        <Upload
          showUploadList={false}
          multiple={false}
          beforeUpload={(file: File) => {
            onUpload(file);
            return Upload.LIST_IGNORE as unknown as boolean;
          }}
        >
          <Button size="small" loading={uploading}>
            {intl.formatMessage({
              id: 'pages.admin.process.approval.addAttachment',
              defaultMessage: '+ 添加附件',
            })}
          </Button>
        </Upload>
        <span className={styles.attHint}>
          {intl.formatMessage({
            id: 'pages.admin.process.approval.attachmentHint',
            defaultMessage: '随本次意见一起提交',
          })}
        </span>
      </Flex>

      {drafts.map((item) => (
        <div key={item.id} className={styles.draft}>
          <span>{item.name}</span>
          <Flex align="center" gap={6}>
            <span className={styles.pending}>
              {intl.formatMessage({
                id: 'pages.admin.process.approval.draft',
                defaultMessage: '待提交',
              })}
            </span>
            <Typography.Link onClick={() => onRemoveDraft(item.id)}>
              {intl.formatMessage({
                id: 'common.remove',
                defaultMessage: '移除',
              })}
            </Typography.Link>
          </Flex>
        </div>
      ))}

      {requiredMissing > 0 && (
        <div className={styles.need}>
          {intl.formatMessage(
            {
              id: 'pages.admin.process.approval.needFill',
              defaultMessage:
                '当前节点还有 {count} 项必填未填完，完成后才能提交审批结果。',
            },
            { count: requiredMissing },
          )}
        </div>
      )}

      {error && (
        <Typography.Text type="danger" className={styles.error}>
          {error}
        </Typography.Text>
      )}

      {configuredOperations.length > 0 && (
        <>
          {showGroupTitles &&
            renderGroupDivider(
              intl.formatMessage({
                id: 'pages.admin.process.approval.nodeOperations',
                defaultMessage: '节点操作',
              }),
            )}
          {renderButtons(configuredOperations, true)}
        </>
      )}
      {builtinOperations.length > 0 && (
        <>
          {showGroupTitles &&
            renderGroupDivider(
              intl.formatMessage({
                id: 'pages.admin.process.approval.systemOperations',
                defaultMessage: '系统操作',
              }),
            )}
          {renderButtons(builtinOperations)}
        </>
      )}

      {operations.length === 0 && (
        <Typography.Text type="secondary" className={styles.note}>
          {intl.formatMessage({
            id: 'pages.admin.process.approval.noOperations',
            defaultMessage: '当前节点未配置可执行操作，仅供查看。',
          })}
        </Typography.Text>
      )}
    </Card>
  );
};

export default ApprovalPanel;
