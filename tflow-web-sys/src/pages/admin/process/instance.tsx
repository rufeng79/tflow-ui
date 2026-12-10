import { PageContainer } from '@ant-design/pro-components';
import { createForm } from '@formily/core';
import {
  history,
  useIntl,
  useLocation,
  useModel,
  useRequest,
} from '@umijs/max';
import {
  App,
  Button,
  Card,
  Col,
  Collapse,
  Divider,
  Empty,
  Flex,
  Input,
  Modal,
  Result,
  Row,
  Spin,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useMemo, useState } from 'react';
import FormilyForm from '@/components/FormilySchema';
import { collectUploadFileIds } from '@/components/FormilySchema/uploadValue';
import DesignerUserSelectModal from '@/pages/admin/flows/bpmn-designer/components/UserSelectModal';
import {
  approveTask,
  cancelProcessInstance,
  deleteFile,
  getProcessAttachments,
  getProcessDetail,
  getProcessDiagram,
  getProcessNodes,
  getReturnTargets,
  uploadFile,
} from '@/services/runtime/runtime';
import ApprovalPanel from './components/ApprovalPanel';
import AttachmentPanel from './components/AttachmentPanel';
import FlowPanel from './components/FlowPanel';
import { attachmentFileId } from './components/format';
import InstanceStatusTag from './components/InstanceStatusTag';
import NodeFormHistory from './components/NodeFormHistory';
import RecordPanel from './components/RecordPanel';
import ReturnNodeModal from './components/ReturnNodeModal';
import {
  countMissingRequired,
  hasSchemaFields,
  parseFormSchema,
  parseVariables,
  requiredPathsOf,
} from './components/schemaUtils';
import './instance.less';

/**
 * 已通过节点的审批意见（老口径）。
 *
 * 正常通过时后端把审批意见写进节点变量（`ApprovalParams.comment` → 流程变量 `comment` →
 * `biz_task.variables`），detail 的 `formData[].variables` 里就能取到。
 *
 * **驳回 / 拒绝不走引擎 complete**，变量快照不会生成，意见只落在 `biz_task.remark`；
 * 所以展示时要先看 `formData[].remark`，这里只作为老数据的兜底。
 */
const commentOfVariables = (variables?: Record<string, unknown>): string => {
  const value = variables?.comment;
  return typeof value === 'string' ? value.trim() : '';
};

/** 节点信息折叠条右侧的意见：优先 `biz_task.remark`（驳回 / 拒绝只有它），再退回变量里的 comment */
const commentOfNode = (form: Runtime.ProcessFormData): string => {
  const remark = form.remark?.trim();
  if (remark) {
    return remark;
  }
  return commentOfVariables(parseVariables(form.variables));
};

/**
 * 「节点信息」折叠条上节点标签的颜色。
 *
 * 驳回与拒绝在 `biz_task.task_status` 上都是 3，只能靠 `approve_result` 区分：
 * 通过绿 / 驳回黄 / 拒绝红 / 跳过灰，与「审批记录」时间轴同口径。
 */
const nodeTagColor = (
  approveResult?: string | null,
): 'success' | 'warning' | 'error' | 'default' => {
  switch (approveResult) {
    case 'reject':
      return 'error';
    case 'return':
      return 'warning';
    case 'skip':
    case 'cancel':
      return 'default';
    default:
      return 'success';
  }
};

/**
 * 节点名后面的动作标签：与「审批记录」时间轴同口径。
 *
 * 通过的节点不标（绿色标签已经说明），驳回 / 拒绝 / 跳过 / 撤销这些非成功节点
 * 补一个文字标签，光靠颜色不够明确。`formData` 没有 `taskStatus`，只能看
 * `approveResult` —— 跳过时后端落的是 `skip`。
 */
const nodeActionTag = (
  approveResult?: string | null,
  intl?: ReturnType<typeof useIntl>,
): { text: string; color: 'default' | 'warning' | 'error' } | null => {
  const text = (id: string, defaultMessage: string) =>
    intl ? intl.formatMessage({ id, defaultMessage }) : defaultMessage;
  switch (approveResult) {
    case 'return':
      return {
        text: text('pages.admin.process.approval.actionTag.return', '驳回'),
        color: 'warning',
      };
    case 'reject':
      return {
        text: text('pages.admin.process.approval.actionTag.reject', '拒绝'),
        color: 'error',
      };
    case 'skip':
      return {
        text: text('pages.admin.process.approval.actionTag.skip', '跳过'),
        color: 'default',
      };
    case 'cancel':
      return {
        text: text('pages.admin.process.approval.actionTag.cancel', '撤销'),
        color: 'default',
      };
    default:
      return null;
  }
};

const useStyles = createStyles(({ token }) => ({
  sectionTitle: {
    // 独立成行（原来靠 Flex 包裹才换行，去掉 meta 后需要显式 block）
    display: 'block',
    fontSize: 12,
    fontWeight: 500,
    color: token.colorText,
    marginBottom: 8,
  },
  nodeCard: {
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    overflow: 'hidden',
    marginBottom: 8,
    background: token.colorBgContainer,
  },
  nodeCardActive: {
    borderColor: token.colorPrimaryBorder,
    background: token.colorPrimaryBg,
  },
  nodeHead: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 12px',
  },
  nodeBody: { padding: '0 12px 10px' },
  nodeMeta: {
    marginLeft: 'auto',
    fontSize: 11,
    color: token.colorTextTertiary,
    whiteSpace: 'nowrap',
  },
  /**
   * 发起备注：不属于表单 schema，单独补一行。
   * 排版对齐 formily 的只读字段（标签 + 值同一行），长文本换行不撑破。
   */
  startRemarkRow: {
    display: 'flex',
    gap: 4,
    marginTop: 12,
    fontSize: 14,
    lineHeight: '22px',
  },
  startRemarkLabel: {
    flex: '0 0 auto',
    color: token.colorTextSecondary,
  },
  startRemarkValue: {
    flex: 1,
    minWidth: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    color: token.colorText,
  },
  /**
   * 节点名右侧的审批意见：单行省略，hover 用 Tooltip 看全文。
   *
   * 位置由外层 12 列网格决定（左块占 4 列，这里占剩下的列），不再用 `marginLeft`
   * 硬推 —— 硬推的偏移和左边内容的实际宽度无关，窄屏会顶到屏幕外。
   * 宽度受网格列约束，`maxWidth: 100%` + `overflow` 才能稳定出省略号。
   */
  nodeComment: {
    minWidth: 0,
    maxWidth: '100%',
    fontSize: 12,
    lineHeight: '20px',
    color: token.colorTextSecondary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  /**
   * 节点名右侧的处理人：弱化色、不换行。
   * 会签时同一个节点名会重复出现，靠它区分「这一条是谁处理的」。
   */
  nodeAssignee: {
    fontSize: 12,
    lineHeight: '20px',
    color: token.colorTextTertiary,
    whiteSpace: 'nowrap',
  },
}));

const ProcessInstance: React.FC = () => {
  const intl = useIntl();
  const { message, modal } = App.useApp();
  const { styles } = useStyles();
  const location = useLocation();
  const { initialState } = useModel('@@initialState');

  const instanceId =
    new URLSearchParams(location.search ?? '').get('instanceId') ?? '';
  const currentUsername = initialState?.currentUser?.username ?? '';

  const [activeTab, setActiveTab] = useState('form');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  /** 正在提交的按钮（`operation.code`）：审批面板只让这一个转圈 */
  const [submittingOperation, setSubmittingOperation] = useState<
    string | null
  >(null);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<Runtime.ProcessAttachmentItem[]>([]);

  /** 转办 / 代办：选人弹窗（记住点的是哪个按钮） */
  const [userPick, setUserPick] = useState<{
    open: boolean;
    op?: Runtime.Operation;
  }>({ open: false });
  /** 驳回：目标节点弹窗 */
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnTargets, setReturnTargets] = useState<Runtime.ReturnTarget[]>(
    [],
  );
  const [returnLoading, setReturnLoading] = useState(false);
  /** 撤销流程：二次确认 + 说明 */
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  /**
   * 数据版本号：审批提交后自增，四个接口的 `refreshDeps` 跟着重拉，
   * 相当于「刷新当前页面」—— 提交完停在原地看结果，不跳走。
   */
  const [reloadKey, setReloadKey] = useState(0);

  /**
   * 首屏只调 detail：页头、申请内容、节点表单、当前待办都在这里。
   * 另外三个接口按 tab 懒加载（`ready` 为 false 时不发请求）。
   */
  const {
    data: detail,
    loading,
    refresh,
  } = useRequest(
    () => (instanceId ? getProcessDetail(instanceId) : undefined),
    { refreshDeps: [instanceId, reloadKey] },
  );

  const nodesQuery = useRequest(() => getProcessNodes(instanceId), {
    ready: Boolean(instanceId) && activeTab === 'history',
    refreshDeps: [instanceId, reloadKey],
  });
  const attachmentsQuery = useRequest(() => getProcessAttachments(instanceId), {
    ready: Boolean(instanceId) && activeTab === 'attachments',
    refreshDeps: [instanceId, reloadKey],
  });
  const diagramQuery = useRequest(() => getProcessDiagram(instanceId), {
    ready: Boolean(instanceId) && activeTab === 'flow',
    refreshDeps: [instanceId, reloadKey],
  });

  // 注意：umi 的 useRequest 内置 `formatResult: res => res.data`，拿到的就是 data
  const processData = detail?.processData;
  const formData = useMemo(() => detail?.formData ?? [], [detail]);
  const currentTasks = useMemo(() => detail?.currentTask ?? [], [detail]);
  const attachments = attachmentsQuery.data?.attachementData ?? [];

  const startForm = useMemo(
    () => formData.find((item) => item.nodeType === 'start'),
    [formData],
  );
  /** 已经提交过的审批节点（不含当前待办，detail 不返回未提交节点） */
  const approvalForms = useMemo(
    () => formData.filter((item) => item.nodeType !== 'start'),
    [formData],
  );

  /**
   * 发起时的备注（发起接口的 `remark` → 变量 `start_remark`，
   * 后端读发起节点变量时已去掉前缀，这里拿到的是 `remark`）
   */
  const startRemark = useMemo(() => {
    const value = parseVariables(startForm?.variables).remark;
    return typeof value === 'string' ? value.trim() : '';
  }, [startForm]);

  /**
   * 审批区是否展示：当前待办的处理人里包含当前登录用户才展示。
   *
   * 后端 `currentTask[].taskAssignee` 是处理人登录名；候选池任务还没人认领时为空，
   * 这种情况按「不是我的」处理（需先认领，认领入口在任务列表）。
   */
  const myTask = useMemo(
    () =>
      currentTasks.find(
        (item) => item.taskAssignee && item.taskAssignee === currentUsername,
      ),
    [currentTasks, currentUsername],
  );
  const canApprove = Boolean(myTask);

  /**
   * 撤销入口：只有发起人、且流程还在跑。
   *
   * 撤销是实例级动作，不挂在某个节点上 —— 发起人不一定是当前处理人，
   * 所以放在页头而不是右侧审批区。
   */
  const canCancel =
    detail?.processInstanceStatus === 'running' &&
    Boolean(processData?.startByName) &&
    processData?.startByName === currentUsername;

  /** 当前节点表单 schema：只有自己的任务才会渲染，用 `myTask` 即可 */
  const nodeSchema = useMemo(
    () => parseFormSchema(myTask?.formSchema),
    [myTask?.formSchema],
  );
  const hasNodeFields = hasSchemaFields(nodeSchema?.schema);

  /** 预填值：detail 不带当前节点的 variables，回退到最近一次提交的快照 */
  const initialValues = useMemo(() => {
    const lastForm = approvalForms.at(-1) ?? startForm;
    return parseVariables(lastForm?.variables);
  }, [approvalForms, startForm]);

  /**
   * 当前节点的可编辑表单实例。
   *
   * 提交按钮在右侧审批区、不在表单内部，只能靠这个实例做校验与取值，
   * 所以实例由页面持有；切到别的任务时（taskId 变化）重建。
   */
  const nodeForm = useMemo(
    () =>
      canApprove && hasNodeFields
        ? createForm({ validateFirst: true, values: initialValues })
        : undefined,
    // initialValues 只在建实例时灌一次，后续由下面的 effect 同步
    [myTask?.taskId, canApprove, hasNodeFields],
  );

  // detail 刷新后同步预填值（同一任务内实例不重建）
  useEffect(() => {
    nodeForm?.setValues(initialValues);
  }, [nodeForm, initialValues]);

  const requiredPaths = useMemo(
    () => requiredPathsOf(nodeSchema?.schema),
    [nodeSchema],
  );

  /** 还没填完的必填项数量：订阅 formily 生命周期，随输入实时重算 */
  const [requiredMissing, setRequiredMissing] = useState(0);
  useEffect(() => {
    if (!nodeForm || requiredPaths.length === 0) {
      setRequiredMissing(0);
      return undefined;
    }
    const recalc = () =>
      setRequiredMissing(
        countMissingRequired(
          requiredPaths,
          nodeForm.values as Record<string, unknown>,
        ),
      );
    recalc();
    const subscriberId = nodeForm.subscribe(() => recalc());
    return () => nodeForm.unsubscribe(subscriberId);
  }, [nodeForm, requiredPaths]);

  /**
   * 附件数：详情首屏就带回来（后端存的 `attachment_count`），
   * 再加上本地还没提交的草稿 —— 不用等附件列表接口。
   */
  const attachmentCount = (detail?.attachmentCount ?? 0) + drafts.length;

  /**
   * 返回来源页。
   *
   * 入口不唯一（工作台 / 我的任务 / 流程查询 / 站内消息），不能写死 `/tasks`：
   * 直接回退一步；如果是直接打开的链接（没有上一页），兜底回任务列表。
   */
  const goBack = () => {
    if (window.history.length > 1) {
      history.back();
    } else {
      history.push('/process/tasks');
    }
  };

  /** 上传审批附件：先入草稿，提交审批时才随意见一起生效 */
  const handleUpload = async (file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      message.error(
        intl.formatMessage({
          id: 'pages.admin.process.approval.fileTooLarge',
          defaultMessage: '单个文件不能超过 20MB',
        }),
      );
      return;
    }

    setUploading(true);
    try {
      const res = await uploadFile(file);
      if (res?.success && res.data?.id !== undefined) {
        const fileId = String(res.data.id);
        setDrafts((prev) => [
          ...prev,
          {
            id: fileId,
            name: res.data?.name || file.name,
            size: res.data?.size ?? file.size,
            category: 'approval',
            uploaderName: currentUsername,
            uploadedAt: new Date().toISOString(),
            status: 'draft',
          },
        ]);
        message.success(
          intl.formatMessage({
            id: 'pages.admin.process.approval.uploadDrafted',
            defaultMessage: '已添加，提交审批后生效',
          }),
        );
      } else {
        message.error(
          intl.formatMessage({
            id: 'pages.admin.process.approval.uploadFailed',
            defaultMessage: '上传失败，请重试',
          }),
        );
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    } finally {
      setUploading(false);
    }
  };

  /** 移除草稿：调 DELETE /files/:id 清掉临时附件，避免留下孤儿文件 */
  const handleRemoveDraft = async (id: string) => {
    setDrafts((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteFile(attachmentFileId(id));
    } catch {
      // 删除失败不影响页面（后端有临时附件清理任务）
    }
  };

  /**
   * 提交审批。
   *
   * 五个动作共用一条链路：先校验节点表单与意见，再按动作补参数 ——
   * 转办 / 代办带目标处理人，驳回带目标节点；通过 / 拒绝直接提交。
   */
  const submitApproval = async (
    op: Runtime.Operation,
    extra?: { targetAssignee?: string; targetTaskKey?: string },
  ): Promise<boolean> => {
    if (!myTask) return false;
    setError(undefined);

    // 驳回 / 拒绝必须写清理由；转办 / 代办只是换人，意见可选
    const needsComment = op.code === 'reject' || op.code === 'return';
    if (needsComment && !comment.trim()) {
      setError(
        intl.formatMessage({
          id: 'pages.admin.process.approval.commentRequired',
          defaultMessage: '请填写审批意见',
        }),
      );
      return false;
    }

    let variables: Record<string, unknown> | undefined;
    if (nodeForm) {
      // 只有「通过」真正承接本节点表单，必须填完整；
      // 转办 / 代办 / 驳回 / 拒绝不继续往下走，不强求填当前节点的表单项
      if (op.code === 'pass') {
        try {
          // 校验不通过会抛错，字段上已有红字提示
          await nodeForm.validate();
        } catch {
          setError(
            intl.formatMessage({
              id: 'pages.admin.process.approval.formInvalid',
              defaultMessage: '请先完成「当前节点表单」中的必填项',
            }),
          );
          setActiveTab('form');
          return false;
        }
      }
      variables = nodeForm.values as Record<string, unknown>;
    }

    setSubmitting(true);
    setSubmittingOperation(op.code);
    try {
      const res = await approveTask(myTask.taskId, {
        action: op.code,
        comment: comment.trim() || undefined,
        variables,
        targetAssignee: extra?.targetAssignee,
        targetTaskKey: extra?.targetTaskKey,
        // 附件 id 来自 POST /files，审批时随意见一起回传
        attachmentIds: drafts.map((item) => Number(attachmentFileId(item.id))),
        // 节点表单里 Upload 字段上传的文件：单独回传，后端绑到本次任务
        extAttachmentIds: collectUploadFileIds(variables),
      });
      if (res?.success) {
        message.success(
          intl.formatMessage(
            {
              id: 'pages.admin.process.approval.operationSucceeded',
              defaultMessage: '{name}成功',
            },
            { name: op.name },
          ),
        );
        if (res.data?.finished) {
          message.success(
            intl.formatMessage({
              id: 'pages.admin.tasks.processFinished',
              defaultMessage: '流程已完成',
            }),
          );
        }
        // 不跳转：清掉本节点的意见 / 附件草稿，再刷新当前页面数据
        // （detail + 当前 tab 的懒加载接口），停在原页看最新的节点信息
        setComment('');
        setDrafts([]);
        setError(undefined);
        setReloadKey((key) => key + 1);
        return true;
      }
      message.error(
        intl.formatMessage({
          id: 'pages.admin.tasks.actionFailed',
          defaultMessage: '操作失败，请重试',
        }),
      );
      refresh();
      return false;
    } catch {
      // 错误已由全局 requestErrorConfig 提示
      return false;
    } finally {
      setSubmitting(false);
      setSubmittingOperation(null);
    }
  };

  /**
   * 点审批按钮：需要额外输入的先弹窗（转办 / 代办选人、驳回选节点），其余直接提交。
   */
  const handleSubmit = (op: Runtime.Operation) => {
    if (!myTask) return;
    // 是否自定义按钮只看来源：builtin=true 是程序按状态附加，false/未标记是设计器配置的按钮。
    // 不按 code 判断——同一个 code 既可能由设计器配置，也可能由程序附加。
    if (!op.builtin) {
      modal.confirm({
        title: intl.formatMessage(
          {
            id: 'pages.admin.process.approval.customOperationConfirmTitle',
            defaultMessage: '确认执行「{name}」？',
          },
          { name: op.name },
        ),
        content: intl.formatMessage({
          id: 'pages.admin.process.approval.customOperationConfirmHint',
          defaultMessage: '确认后提交当前操作。',
        }),
        okText: intl.formatMessage({
          id: 'pages.admin.process.approval.customOperationConfirm',
          defaultMessage: '确认执行',
        }),
        cancelText: intl.formatMessage({
          id: 'common.cancel',
          defaultMessage: '取消',
        }),
        onOk: () => submitApproval(op),
      });
      return;
    }
    if (op.code === 'transfer' || op.code === 'delegate') {
      setUserPick({ open: true, op });
      return;
    }
    if (op.code === 'return') {
      // 意见先校验：驳回理由必填，弹窗里再选目标节点
      if (!comment.trim()) {
        setError(
          intl.formatMessage({
            id: 'pages.admin.process.approval.commentRequired',
            defaultMessage: '请填写审批意见',
          }),
        );
        return;
      }
      setError(undefined);
      setReturnOpen(true);
      setReturnLoading(true);
      getReturnTargets(instanceId)
        .then((res) => setReturnTargets(res?.data ?? []))
        .catch(() => setReturnTargets([]))
        .finally(() => setReturnLoading(false));
      return;
    }
    if (op.code === 'reject') {
      // 拒绝会直接结束整个流程，二次确认；意见在 submitApproval 里校验
      modal.confirm({
        title: intl.formatMessage({
          id: 'pages.admin.process.approval.rejectConfirmTitle',
          defaultMessage: '确认拒绝该申请？',
        }),
        content: intl.formatMessage({
          id: 'pages.admin.process.approval.rejectConfirmHint',
          defaultMessage: '拒绝后流程立即结束，不能继续流转，也不能再退回。',
        }),
        okText: intl.formatMessage({
          id: 'pages.admin.process.approval.rejectConfirm',
          defaultMessage: '确认拒绝',
        }),
        okButtonProps: { danger: true },
        cancelText: intl.formatMessage({
          id: 'common.cancel',
          defaultMessage: '取消',
        }),
        onOk: () => submitApproval(op),
      });
      return;
    }
    submitApproval(op);
  };

  /** 转办 / 代办：选定人员后提交（选人弹窗回传用户名数组） */
  const handleUserPick = async (usernames: string[]) => {
    const targetAssignee = usernames[0];
    const op = userPick.op;
    if (!op || !targetAssignee) return;
    const ok = await submitApproval(op, { targetAssignee });
    if (ok) {
      setUserPick({ open: false });
    }
  };

  /** 驳回：选定目标节点后提交 */
  const handleReturnPick = async (targetKey: string) => {
    const op = myTask?.operations.find((item) => item.code === 'return');
    if (!op) return;
    const ok = await submitApproval(op, { targetTaskKey: targetKey });
    if (ok) {
      setReturnOpen(false);
    }
  };

  /** 撤销流程：仅发起人、流程未结束时可用 */
  const handleCancel = async () => {
    setCancelSubmitting(true);
    try {
      const res = await cancelProcessInstance(
        instanceId,
        cancelComment.trim() || undefined,
      );
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.admin.process.approval.cancelSuccess',
            defaultMessage: '流程已撤销',
          }),
        );
        setCancelOpen(false);
        setCancelComment('');
        setReloadKey((key) => key + 1);
      } else {
        message.error(
          intl.formatMessage({
            id: 'pages.admin.tasks.actionFailed',
            defaultMessage: '操作失败，请重试',
          }),
        );
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    } finally {
      setCancelSubmitting(false);
    }
  };

  const title =
    processData?.processName ??
    intl.formatMessage({
      id: 'pages.admin.process.approval.title',
      defaultMessage: '流程审批',
    });

  return (
    <PageContainer
      header={{
        title: (
          <Flex align="center" gap={8}>
            {/* 流程名过长时自己省略，别把状态标签挤出可视区 */}
            <span
              style={{
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {title}
            </span>
            <InstanceStatusTag status={detail?.processInstanceStatus} />
          </Flex>
        ),
        breadcrumb: {},
        onBack: goBack,
        extra: canCancel ? (
          <Button danger onClick={() => setCancelOpen(true)}>
            {intl.formatMessage({
              id: 'pages.admin.process.approval.cancel',
              defaultMessage: '撤销流程',
            })}
          </Button>
        ) : undefined,
      }}
    >
      <Spin spinning={loading}>
        {detail ? (
          <Row gutter={[12, 12]}>
            <Col xs={24} xl={canApprove ? 16 : 24}>
              <Card styles={{ body: { padding: 0 } }}>
                <Tabs
                  activeKey={activeTab}
                  onChange={setActiveTab}
                  tabBarStyle={{ padding: '0 16px', marginBottom: 0 }}
                  items={[
                    {
                      key: 'form',
                      label: intl.formatMessage({
                        id: 'pages.admin.process.approval.tab.form',
                        defaultMessage: '表单信息',
                      }),
                      children: (
                        <div style={{ padding: 16 }}>
                          {startForm && (
                            <>
                              <span className={styles.sectionTitle}>
                                {intl.formatMessage({
                                  id: 'pages.admin.process.approval.requestTitle',
                                  defaultMessage: '申请内容',
                                })}
                              </span>
                              <NodeFormHistory
                                formSchema={startForm.formSchema}
                                variables={parseVariables(startForm.variables)}
                              />
                              {/* 发起备注：不在表单 schema 里，单独补一行（与表单字段同一排版） */}
                              {startRemark && (
                                <div className={styles.startRemarkRow}>
                                  <span className={styles.startRemarkLabel}>
                                    {intl.formatMessage({
                                      id: 'pages.admin.process.approval.startRemark',
                                      defaultMessage: '备注：',
                                    })}
                                  </span>
                                  <span className={styles.startRemarkValue}>
                                    {startRemark}
                                  </span>
                                </div>
                              )}
                              <Divider style={{ margin: '16px 0' }} />
                            </>
                          )}

                          {(approvalForms.length > 0 ||
                            canApprove ||
                            currentTasks.length === 0) && (
                            <span className={styles.sectionTitle}>
                              {intl.formatMessage({
                                id: 'pages.admin.process.approval.nodeInfo',
                                defaultMessage: '节点信息',
                              })}
                            </span>
                          )}

                          {approvalForms.length > 0 && (
                            <Collapse
                              ghost
                              style={{ marginBottom: 8 }}
                              items={approvalForms.map((form, index) => {
                                const variables = parseVariables(
                                  form.variables,
                                );
                                const comment = commentOfNode(form);
                                const actionTag = nodeActionTag(
                                  form.approveResult,
                                  intl,
                                );
                                // 节点没配（或有但为空的）表单时，展开也是空壳 —— 干脆不给展开
                                const expandable = hasSchemaFields(
                                  parseFormSchema(form.formSchema)?.schema,
                                );
                                return {
                                  /**
                                   * key 必须唯一：会签 / 并行时同一节点会出现多条
                                   * （`nodeId` 相同、处理人不同），用 `nodeId` 会让
                                   * 折叠条互相串联（展开一个另一个跟着展开）。
                                   * 正常数据用 `bizTaskId`；老数据没有该字段时退回
                                   * 「节点 id + 下标」，至少保证互不干扰。
                                   */
                                  key: form.bizTaskId
                                    ? `task-${form.bizTaskId}`
                                    : `${form.nodeId || form.nodeName}-${index}`,
                                  /**
                                   * 标题行：左边节点名 + 处理人，右侧同排放审批意见。
                                   *
                                   * 用 12 列网格：左块 `span 3`、意见 `span 9`。
                                   * 意见列从第 4 列开始，所有行的意见自然左对齐在同一位置，
                                   * 不再用 `marginLeft` 硬推。列宽是 `minmax(0, 1fr)`，
                                   * 长意见不会把 rc-collapse 的 `header-text` 撑破，
                                   * 省略号才出得来。
                                   */
                                  label: (
                                    <div
                                      style={{
                                        display: 'grid',
                                        gridTemplateColumns:
                                          'repeat(12, minmax(0, 1fr))',
                                        alignItems: 'center',
                                        columnGap: 8,
                                        width: '100%',
                                      }}
                                    >
                                      <Flex
                                        align="center"
                                        gap={8}
                                        style={{
                                          // 左块固定占 3 列，内容贴左
                                          gridColumn: 'span 3',
                                          justifySelf: 'start',
                                          minWidth: 0,
                                        }}
                                      >
                                        <Tag
                                          color={nodeTagColor(
                                            form.approveResult,
                                          )}
                                          style={{ marginInlineEnd: 0 }}
                                        >
                                          {form.nodeName}
                                        </Tag>
                                        {actionTag && (
                                          <Tag
                                            color={actionTag.color}
                                            style={{ marginInlineEnd: 0 }}
                                          >
                                            {actionTag.text}
                                          </Tag>
                                        )}
                                        {/* 处理人：待认领 / 被自动跳过的任务为空，用 - 占位 */}
                                        <span className={styles.nodeAssignee}>
                                          {form.assignee || '-'}
                                        </span>
                                      </Flex>
                                      {comment && (
                                        <Tooltip
                                          title={comment}
                                          placement="topLeft"
                                          mouseEnterDelay={0.2}
                                        >
                                          <span
                                            className={styles.nodeComment}
                                            style={{ gridColumn: 'span 9' }}
                                          >
                                            {comment}
                                          </span>
                                        </Tooltip>
                                      )}
                                    </div>
                                  ),
                                  // 没配表单：禁用折叠 + 隐藏箭头，标题行就当作一条只读记录。
                                  // antd 对 disabled 项给的是 `cursor: not-allowed`（禁止光标），
                                  // 这里用行内样式盖回普通箭头 —— 它本来就不是「点了会失败」的操作。
                                  collapsible: expandable
                                    ? 'header'
                                    : 'disabled',
                                  showArrow: expandable,
                                  styles: expandable
                                    ? undefined
                                    : { header: { cursor: 'default' } },
                                  children: expandable ? (
                                    <NodeFormHistory
                                      formSchema={form.formSchema}
                                      variables={variables}
                                    />
                                  ) : null,
                                };
                              })}
                            />
                          )}

                          {/*
                            当前节点：仅当本节点归当前用户处理时展示。
                            这里只放**待填的节点表单**；审批意见 / 附件 / 动作按钮在右侧，
                            左侧这一块与上面「已提交节点」保持同一种形态（表单快照）。
                          */}
                          {canApprove && myTask && (
                            <div
                              className={`${styles.nodeCard} ${styles.nodeCardActive}`}
                            >
                              <div className={styles.nodeHead}>
                                <Tag
                                  color="processing"
                                  style={{ marginInlineEnd: 0 }}
                                >
                                  {intl.formatMessage({
                                    id: 'pages.admin.process.approval.current',
                                    defaultMessage: '当前节点',
                                  })}
                                </Tag>
                                <span className={styles.nodeMeta}>
                                  {myTask.taskAssignee}
                                  {requiredMissing > 0
                                    ? ` · ${intl.formatMessage(
                                        {
                                          id: 'pages.admin.process.approval.toFill',
                                          defaultMessage: '还需补充 {count} 项',
                                        },
                                        { count: requiredMissing },
                                      )}`
                                    : ''}
                                </span>
                              </div>
                              <div className={styles.nodeBody}>
                                {hasNodeFields && nodeSchema && nodeForm ? (
                                  // formily 可编辑表单，实例由页面持有，提交时统一校验取值
                                  <FormilyForm
                                    form={nodeForm}
                                    schema={nodeSchema.schema}
                                    formProps={nodeSchema.form}
                                  />
                                ) : (
                                  // 没配表单就一行说明，不用整块 Empty 占高度
                                  <Typography.Text
                                    type="secondary"
                                    style={{ fontSize: 12 }}
                                  >
                                    {intl.formatMessage({
                                      id: 'pages.admin.tasks.nodeFormEmpty',
                                      defaultMessage: '当前审批节点未配置表单',
                                    })}
                                  </Typography.Text>
                                )}
                              </div>
                            </div>
                          )}

                          {currentTasks.length === 0 && (
                            <Empty
                              image={Empty.PRESENTED_IMAGE_SIMPLE}
                              description={intl.formatMessage({
                                id: 'pages.admin.process.approval.noCurrentTask',
                                defaultMessage: '流程已结束，没有待办节点',
                              })}
                            />
                          )}
                        </div>
                      ),
                    },
                    {
                      key: 'history',
                      label: intl.formatMessage({
                        id: 'pages.admin.process.approval.tab.history',
                        defaultMessage: '审批记录',
                      }),
                      children: (
                        <RecordPanel
                          nodes={nodesQuery.data?.nodeData}
                          logs={nodesQuery.data?.logs}
                          loading={nodesQuery.loading}
                        />
                      ),
                    },
                    {
                      key: 'attachments',
                      // 详情还没回来时只显示「附件」，不先报个 0
                      label: detail
                        ? intl.formatMessage(
                            {
                              id: 'pages.admin.process.approval.tab.attachments',
                              defaultMessage: '附件 {count}',
                            },
                            { count: attachmentCount },
                          )
                        : intl.formatMessage({
                            id: 'pages.admin.process.approval.tab.attachmentsBare',
                            defaultMessage: '附件',
                          }),
                      children: (
                        <AttachmentPanel
                          items={attachments}
                          drafts={drafts}
                          loading={attachmentsQuery.loading}
                          onRemoveDraft={handleRemoveDraft}
                        />
                      ),
                    },
                    {
                      key: 'flow',
                      label: intl.formatMessage({
                        id: 'pages.admin.process.approval.tab.flow',
                        defaultMessage: '流程',
                      }),
                      children: (
                        <div
                          style={{
                            padding: 12,
                            height: 'clamp(460px, calc(100vh - 340px), 720px)',
                          }}
                        >
                          <FlowPanel
                            xml={diagramQuery.data?.processData?.bpmnXml}
                            activities={diagramQuery.data?.activityData}
                            loading={diagramQuery.loading}
                          />
                        </div>
                      ),
                    },
                  ]}
                />
              </Card>
            </Col>

            {/* 审批区：只有当前待办的处理人包含当前用户时才展示 */}
            {canApprove && (
              <Col xs={24} xl={8}>
                <Flex vertical gap={12}>
                  <ApprovalPanel
                    assignee={myTask?.taskAssignee ?? undefined}
                    delegated={myTask?.delegated}
                    delegatedOwner={myTask?.taskOwner ?? undefined}
                    operations={myTask?.operations ?? []}
                    submitting={submitting}
                    submittingOperation={submittingOperation ?? undefined}
                    comment={comment}
                    onCommentChange={setComment}
                    requiredMissing={requiredMissing}
                    error={error}
                    drafts={drafts}
                    uploading={uploading}
                    onUpload={handleUpload}
                    onRemoveDraft={handleRemoveDraft}
                    onSubmit={handleSubmit}
                  />

                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 11, paddingLeft: 2 }}
                  >
                    {intl.formatMessage(
                      {
                        id: 'pages.admin.process.approval.versionLine',
                        defaultMessage:
                          '流程版本 v{version} · 发起人 {startBy}',
                      },
                      {
                        version: processData?.processVersion ?? '-',
                        startBy: processData?.startByName ?? '-',
                      },
                    )}
                  </Typography.Text>
                </Flex>
              </Col>
            )}
          </Row>
        ) : (
          !loading && (
            <Result
              status="warning"
              title={intl.formatMessage({
                id: 'pages.admin.tasks.notFound',
                defaultMessage: '任务不存在或已处理',
              })}
              extra={
                <Button
                  type="primary"
                  onClick={() => history.push('/process/tasks')}
                >
                  {intl.formatMessage({
                    id: 'pages.admin.tasks.back',
                    defaultMessage: '返回列表',
                  })}
                </Button>
              }
            />
          )
        )}
      </Spin>

      {/* 转办 / 代办：与设计器候选人共用的选人弹窗，这里强制单选 */}
      <DesignerUserSelectModal
        open={userPick.open}
        multiple={false}
        requireSelection
        title={
          userPick.op?.code === 'delegate'
            ? intl.formatMessage({
                id: 'pages.admin.process.approval.delegateTo',
                defaultMessage: '代办给',
              })
            : intl.formatMessage({
                id: 'pages.admin.process.approval.transferTo',
                defaultMessage: '转办给',
              })
        }
        excludeUsername={myTask?.taskAssignee ?? undefined}
        confirmLoading={submitting}
        onCancel={() => setUserPick({ open: false })}
        onOk={handleUserPick}
      />

      {/* 驳回：选目标节点 */}
      <ReturnNodeModal
        open={returnOpen}
        targets={returnTargets}
        loading={returnLoading}
        confirmLoading={submitting}
        onCancel={() => setReturnOpen(false)}
        onOk={handleReturnPick}
      />

      {/* 撤销流程：二次确认 */}
      <Modal
        title={intl.formatMessage({
          id: 'pages.admin.process.approval.cancel',
          defaultMessage: '撤销流程',
        })}
        open={cancelOpen}
        onCancel={() => setCancelOpen(false)}
        onOk={handleCancel}
        okText={intl.formatMessage({
          id: 'pages.admin.process.approval.cancelConfirm',
          defaultMessage: '确认撤销',
        })}
        cancelText={intl.formatMessage({
          id: 'common.cancel',
          defaultMessage: '取消',
        })}
        okButtonProps={{ danger: true }}
        confirmLoading={cancelSubmitting}
        destroyOnHidden
      >
        <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
          {intl.formatMessage({
            id: 'pages.admin.process.approval.cancelHint',
            defaultMessage:
              '撤销后流程立即结束，未办理的待办全部作废，且无法恢复。',
          })}
        </Typography.Paragraph>
        <Input.TextArea
          value={cancelComment}
          onChange={(event) => setCancelComment(event.target.value)}
          placeholder={intl.formatMessage({
            id: 'pages.admin.process.approval.cancelComment',
            defaultMessage: '撤销原因（可选）',
          })}
          rows={3}
          maxLength={200}
          showCount
        />
      </Modal>
    </PageContainer>
  );
};

export default ProcessInstance;
