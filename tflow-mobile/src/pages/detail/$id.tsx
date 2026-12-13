import { history, useParams } from '@@/exports';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog, DotLoading, Popup } from 'antd-mobile';
import dayjs from 'dayjs';
import type { ChangeEvent, ComponentType } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import FileItem from '@/components/FileItem';
import {
  AttachIcon,
  BackIcon,
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  EyeIcon,
  FileIcon,
  MoreIcon,
  ReturnIcon,
  SendIcon,
  SwapIcon,
  UserPlusIcon,
} from '@/components/icons';
import MobileForm from '@/components/MobileForm';
import UserPicker from '@/components/UserPicker';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { getCachedCurrentUser, getCurrentUser } from '@/services/auth';
import { FLOW_CATEGORY_DICT, listDictOptions } from '@/services/dict';
import {
  approveTask,
  cancelProcessInstance,
  getProcessAttachments,
  getProcessDetail,
  getProcessNodes,
  getReturnTargets,
  getTaskDetail,
  uploadFile,
} from '@/services/runtime';
import type {
  FileInfo,
  Operation,
  ProcessFormData,
  ProcessNodeRecord,
  TaskItem,
} from '@/services/types';
import { attachmentEnvReport } from '@/utils/attachment';
import {
  fieldsOf,
  fileListOf,
  getValueByPath,
  isEmptyValue,
  parseVariables,
  requiredPathsOf,
  type SchemaField,
  setValueByPath,
} from '@/utils/schema';
import {
  clockTime,
  detailTitle,
  formatRemainingDetailed,
  isUrgent,
  starterOf,
} from '@/utils/task';
import styles from './detail.module.css';

/** 审批意见长度上限，和设计稿的 0 / 500 一致 */
const MAX_COMMENT = 500;
/** 撤销原因上限，和 Web 端弹窗一致 */
const CANCEL_COMMENT_MAX = 200;
/** 审批随手附的附件上限 */
const MAX_ATTACHMENTS = 5;
/**
 * 底部操作栏最多放几个审批按钮（「更多」图标不算）。
 *
 * 设计器里配的按钮优先占位，最多两个；剩下的一个留给「拒绝」这类危险动作，
 * 免得自定义按钮多了以后拒绝被挤进「更多」。超过的部分收进「更多」。
 */
const MAX_BAR_BUTTONS = 3;
/** 底部操作栏里自定义按钮的席位上限 */
const MAX_BAR_CUSTOM = 2;

/** 通过 / 不同意两套快捷短语：按操作类型选一套 */
const PASS_PHRASES = [
  '同意，情况属实。',
  '同意，请按流程办理。',
  '已核实，可以办理。',
];
const REJECT_PHRASES = [
  '材料不全，请补充后重新提交。',
  '不符合规定，不予通过。',
  '请补充说明后重新提交。',
];

/** 需要先选人才能提交的操作（后端字段 targetAssignee） */
const NEEDS_TARGET_KEYWORDS = ['transfer', 'delegate'];

interface TraceItem {
  key: string;
  name: string;
  time: string;
  meta: string;
  comment?: string;
  /** done 完成 / current 当前待办 / reject 拒绝 / return 驳回退回 */
  state: 'done' | 'current' | 'reject' | 'return';
}

interface OperationMeta {
  Icon: ComponentType<{ size?: number }>;
  desc: string;
}

/** 操作码 → 图标 + 说明；后端没配说明，文案在前端兜底 */
const OPERATION_META: Array<OperationMeta & { match: string[] }> = [
  {
    match: ['pass', 'approve', 'agree'],
    Icon: CheckIcon,
    desc: '同意并流转至下一节点',
  },
  {
    match: ['reject', 'refuse'],
    Icon: CloseIcon,
    desc: '拒绝后流程直接结束',
  },
  {
    match: ['return', 'sendback'],
    Icon: ReturnIcon,
    desc: '退回到之前的某个节点重新处理',
  },
  {
    match: ['transfer'],
    Icon: SwapIcon,
    desc: '把本任务交给他人处理，自己退出',
  },
  {
    match: ['delegate'],
    Icon: SwapIcon,
    desc: '委派他人代办，办完回到自己',
  },
  {
    match: ['addsign', 'countersign'],
    Icon: UserPlusIcon,
    desc: '当前节点增加一位审批人',
  },
];

/** 节点处理结果 → 标签文案与配色 */
const RESULT_META: Record<string, { label: string; className: string }> = {
  pass: { label: '通过', className: styles.tagSuccess },
  reject: { label: '拒绝', className: styles.tagDanger },
  return: { label: '驳回', className: styles.tagWarning },
  skip: { label: '已跳过', className: styles.tagNeutral },
};

function metaOf(op: Operation): OperationMeta {
  const code = op.code.toLowerCase();
  const hit = OPERATION_META.find((item) =>
    item.match.some((keyword) => code.includes(keyword)),
  );
  return hit ?? { Icon: CheckIcon, desc: '' };
}

/** 拒绝 / 不同意：红色、意见必填 */
function isRejectLike(op: Operation): boolean {
  const code = op.code.toLowerCase();
  return (
    op.buttonType === 'danger' ||
    code.includes('reject') ||
    code.includes('refuse')
  );
}

function isPassLike(op: Operation): boolean {
  const code = op.code.toLowerCase();
  return (
    op.buttonType === 'primary' ||
    code.includes('pass') ||
    code.includes('approve') ||
    code.includes('agree')
  );
}

/** 拒绝、退回都要写理由；通过可以不写 */
function requiresComment(op: Operation): boolean {
  return isRejectLike(op) || op.code.toLowerCase().includes('return');
}

function needsTargetUser(op: Operation): boolean {
  const code = op.code.toLowerCase();
  return NEEDS_TARGET_KEYWORDS.some((keyword) => code.includes(keyword));
}

/** 驳回类操作：要选目标节点，意见必填 */
function isReturnLike(op: Operation): boolean {
  const code = op.code.toLowerCase();
  return (
    code.includes('return') ||
    code.includes('sendback') ||
    op.name.includes('驳回') ||
    op.name.includes('退回')
  );
}

/**
 * 系统自动附加的按钮（驳回 / 转办 / 代办）。
 *
 * 后端用 `builtin` 标记来源，前端不按 code 猜 —— 同一个 code 既可能是设计器
 * 配的，也可能是程序按任务状态附加的。`system` 是早期命名，留着兜底。
 */
function isBuiltinOp(op: Operation): boolean {
  return op.builtin === true || op.system === true;
}

/** 时间线节点状态的样式映射：圆点颜色 / 意见气泡配色 */
const TRACE_STATE_CLASS: Record<TraceItem['state'], string> = {
  done: styles.tlDone,
  current: styles.tlCurrent,
  reject: styles.tlReject,
  return: styles.tlReturn,
};

const TRACE_COMMENT_CLASS: Record<TraceItem['state'], string> = {
  done: '',
  current: '',
  reject: styles.tlCommentDanger,
  return: styles.tlCommentWarning,
};

/** 节点轨迹接口 → 时间线。只有已经发生过的节点，不虚构后续节点 */
function traceFromNodes(
  nodes: ProcessNodeRecord[],
  starter: string,
  hasActions: boolean,
): TraceItem[] {
  return nodes.map((node, index) => {
    // 拒绝 → 整单结束（红）；驳回 → 退回前面节点（黄）；其余按完成情况判断
    const rejected = node.approveResult === 'reject';
    const returned = node.approveResult === 'return';
    const finished =
      Boolean(node.endTime) || node.taskStatus === 2 || node.taskStatus === 6;
    const automated =
      node.nodeType !== 'startEvent' && node.nodeType !== 'userTask';
    const isStart = node.nodeType === 'startEvent';
    const state: TraceItem['state'] = rejected
      ? 'reject'
      : returned
        ? 'return'
        : finished
          ? 'done'
          : 'current';

    let meta: string;
    if (automated) meta = '系统自动处理';
    else if (isStart) meta = `${node.assignee || starter} 发起`;
    else if (node.assignee) meta = `处理人：${node.assignee}`;
    else meta = '待认领';

    if (node.approveResult === 'skip') meta = `${meta} · 已跳过`;

    return {
      key: `${node.nodeName}-${node.bizTaskId ?? index}`,
      name: node.nodeName,
      time: node.endTime
        ? clockTime(node.endTime)
        : state === 'current'
          ? '待处理'
          : '',
      meta,
      comment:
        node.remark?.trim() ||
        (state === 'current'
          ? hasActions
            ? '等待你的审批意见'
            : '等待当前处理人处理'
          : undefined),
      state,
    };
  });
}

/** 轨迹接口不可用时的兜底：用任务详情里的 nodeHistories */
function traceFromHistories(task: TaskItem, hasActions: boolean): TraceItem[] {
  const starter = starterOf(task);
  return (task.nodeHistories ?? []).map((item, index) => {
    const finished = Boolean(item.completedAt);
    return {
      key: `${item.taskKey}-${item.completedAt ?? index}`,
      name: item.taskName,
      time: finished ? clockTime(item.completedAt as string) : '待处理',
      meta: finished
        ? index === 0
          ? `${item.completedBy || starter} 发起`
          : `处理人：${item.completedBy || ''}`
        : '待认领',
      comment: finished || !hasActions ? undefined : '等待你的审批意见',
      state: finished ? 'done' : 'current',
    };
  });
}

/** 节点表单里 Upload 字段的文件 id：提交时单独回传，后端绑到本次任务 */
function collectUploadIds(
  fields: SchemaField[],
  values: Record<string, unknown>,
): Array<string | number> | undefined {
  const ids: Array<string | number> = [];
  fields.forEach((field) => {
    if (field.component !== 'upload') return;
    fileListOf(getValueByPath(values, field.path)).forEach((file) => {
      if (!file.fileId) return;
      // 后端接口要 Long；非数字 id（极少数实现）原样透传
      const num = Number(file.fileId);
      ids.push(Number.isFinite(num) ? num : file.fileId);
    });
  });
  return ids.length > 0 ? ids : undefined;
}

export default function TaskDetailPage() {
  const ready = useAuthGuard();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  /** 当前弹出审批面板的操作 */
  const [activeOp, setActiveOp] = useState<Operation | null>(null);
  const [moreVisible, setMoreVisible] = useState(false);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [uploading, setUploading] = useState(false);
  /** 转办 / 代办：先选人，选中后再提交 */
  const [userPick, setUserPick] = useState<{
    open: boolean;
    op: Operation | null;
  }>({ open: false, op: null });
  /** 当前节点表单的填写值 */
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [showFormErrors, setShowFormErrors] = useState(false);
  /**
   * 节点信息里展开了哪一条。
   *
   * 默认全部折叠 —— 节点多的时候一进页面就被第一条的表单撑开，
   * 反而看不到后面的节点；空串表示「一个都没展开」。手风琴式，同时只开一个。
   */
  const [expandedNode, setExpandedNode] = useState('');
  /** 轻提示统一走受控 Dialog —— React 19 下 Toast 的命令式调用会挂载失败 */
  const [notice, setNotice] = useState('');
  /** 撤销流程：二次确认面板（发起人专有，实例级动作） */
  const [cancelVisible, setCancelVisible] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  /** 驳回：选中的目标节点（targetTaskKey），空表示还没选 */
  const [returnTargetKey, setReturnTargetKey] = useState('');
  /** 附件下载不生效时的环境诊断弹层 */
  const [debugVisible, setDebugVisible] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: task,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['task', id],
    queryFn: () => getTaskDetail(id as string),
    enabled: ready && Boolean(id),
  });

  const { data: trace } = useQuery({
    queryKey: ['process-nodes', task?.processInstanceId],
    queryFn: () => getProcessNodes(task?.processInstanceId as string),
    enabled: ready && Boolean(task?.processInstanceId),
    retry: false,
  });

  /**
   * 流程详情：申请内容的表单 schema、各审批节点的表单快照都从这里来。
   * 权限和任务详情分开（instance-detail），拿不到就退回任务数据，页面不空。
   */
  const { data: detail } = useQuery({
    queryKey: ['process-detail', task?.processInstanceId],
    queryFn: () => getProcessDetail(task?.processInstanceId as string),
    enabled: ready && Boolean(task?.processInstanceId),
    retry: false,
    staleTime: 30_000,
  });

  /**
   * 流程附件：发起时上传的 + 各审批节点补充的，一次拿全。
   * 权限同 instance-detail，取不到就整块不渲染（申请内容里仍能看到表单内的附件）。
   */
  const { data: attachmentPayload } = useQuery({
    queryKey: ['process-attachments', task?.processInstanceId],
    queryFn: () => getProcessAttachments(task?.processInstanceId as string),
    enabled: ready && Boolean(task?.processInstanceId),
    retry: false,
    staleTime: 30_000,
  });

  const { data: categoryDict } = useQuery({
    queryKey: ['dict', FLOW_CATEGORY_DICT],
    queryFn: () => listDictOptions(FLOW_CATEGORY_DICT),
    enabled: ready && Boolean(task?.category),
    staleTime: 5 * 60_000,
  });

  /**
   * 驳回目标节点：只有驳回类操作才需要，弹层打开时才拉。
   * 选项是已经走过的 userTask（第一项就是上一节点），默认选中第一项。
   */
  const { data: returnTargets, isLoading: returnLoading } = useQuery({
    queryKey: ['return-targets', task?.processInstanceId],
    queryFn: () => getReturnTargets(task?.processInstanceId as string),
    enabled:
      ready &&
      Boolean(task?.processInstanceId) &&
      Boolean(activeOp && isReturnLike(activeOp)),
    retry: false,
    staleTime: 30_000,
  });

  // 数据晚到 / 切换任务时补一次默认值，用户选过的不覆盖。
  // activeOp 进依赖：第二次打开驳回弹层时走的是缓存数据，也要重新选上第一项
  useEffect(() => {
    if (!activeOp || !isReturnLike(activeOp)) return;
    const first = returnTargets?.[0]?.taskKey;
    if (!first) return;
    setReturnTargetKey((previous) =>
      previous && returnTargets?.some((item) => item.taskKey === previous)
        ? previous
        : first,
    );
  }, [activeOp, returnTargets]);

  /** 登录用户：判断审批按钮归属要用 username（登录名），不是展示名 */
  const { data: me, isError: meError } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => getCurrentUser({ silent: true }),
    enabled: ready,
    retry: false,
    staleTime: 5 * 60_000,
  });

  const mutation = useMutation({
    mutationFn: (payload: {
      taskId: string;
      action: string;
      comment?: string;
      targetAssignee?: string;
      targetTaskKey?: string;
      variables?: Record<string, unknown>;
      attachmentIds?: Array<string | number>;
      extAttachmentIds?: Array<string | number>;
    }) =>
      approveTask(payload.taskId, {
        action: payload.action,
        comment: payload.comment,
        targetAssignee: payload.targetAssignee,
        targetTaskKey: payload.targetTaskKey,
        variables: payload.variables,
        attachmentIds: payload.attachmentIds,
        extAttachmentIds: payload.extAttachmentIds,
      }),
    onSuccess: () => {
      // 待办列表可能少了一条，回去要看到最新结果
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['process-nodes'] });
      queryClient.invalidateQueries({ queryKey: ['process-detail'] });
      queryClient.invalidateQueries({ queryKey: ['process-attachments'] });
      queryClient.invalidateQueries({ queryKey: ['return-targets'] });
      setActiveOp(null);
      setUserPick({ open: false, op: null });
      history.back();
    },
    onError: (mutationError: Error) => {
      setNotice(mutationError.message || '操作失败，请重试');
    },
  });

  /** 撤销流程：实例级动作，成功后整个流程结束，未办任务作废 */
  const cancelMutation = useMutation({
    mutationFn: (payload: { processInstanceId: string; comment?: string }) =>
      cancelProcessInstance(payload.processInstanceId, payload.comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['process-nodes'] });
      queryClient.invalidateQueries({ queryKey: ['process-detail'] });
      queryClient.invalidateQueries({ queryKey: ['process-attachments'] });
      setCancelVisible(false);
      setCancelComment('');
      history.back();
    },
    onError: (cancelError: Error) => {
      setNotice(cancelError.message || '撤销失败，请重试');
    },
  });

  /** 发起节点（申请内容）与已审批节点 */
  const formData = useMemo<ProcessFormData[]>(
    () => detail?.formData ?? [],
    [detail],
  );
  const startForm = useMemo(
    () => formData.find((item) => item.nodeType === 'start'),
    [formData],
  );
  const approvalForms = useMemo(
    () => formData.filter((item) => item.nodeType !== 'start'),
    [formData],
  );

  /**
   * 流程附件：接口一次给全，这里按来源分组。
   * `category` 缺失的按「发起时提交」处理（老实例没写这个字段）。
   */
  const attachments = attachmentPayload?.attachementData ?? [];
  const attachmentGroups = [
    {
      key: 'start',
      title: '发起时提交',
      list: attachments.filter((item) => item.category !== 'approval'),
    },
    {
      key: 'approval',
      title: '审批过程补充',
      list: attachments.filter((item) => item.category === 'approval'),
    },
  ].filter((group) => group.list.length > 0);

  /**
   * 只读表单里去掉 upload 字段：
   * 这些文件已经在「流程附件」卡片里按上传人 / 节点列出来了，同一批文件在
   * 一屏里出现两次很像 bug。附件接口拿不到（权限不足）时仍然展示表单内的文件。
   * 注意只用于只读表单，「当前节点表单」要保留上传入口。
   */
  const readOnlyFields = (fields: SchemaField[]) =>
    attachments.length > 0
      ? fields.filter((field) => field.component !== 'upload')
      : fields;

  /** 申请内容的展示值：优先发起节点快照，没有就用任务上的变量 */
  const startVariables = startForm
    ? parseVariables(startForm.variables)
    : (task?.variables ?? {});
  /**
   * 申请内容字段：**只取发起节点 schema 里定义的字段**，和 Web 端
   * NodeFormHistory 一致。流程变量里还有大量引擎写入的 key
   * （applyUserId、Activity_xxx_action / _yijian / _comment …），
   * 按变量表补行会把这些内部字段泄漏到页面上。
   */
  const startFields = fieldsOf(startForm?.formSchema);
  /** 发起备注：不在 schema 里，Web 端单独补一行 */
  const startRemark = String(startVariables.remark ?? '').trim();

  /** 当前节点表单：优先用流程详情里的当前待办（字段更全），回退任务详情 */
  const currentNode = detail?.currentTask?.find(
    (item) => item.taskId === task?.id,
  );
  const nodeFields = fieldsOf(currentNode?.formSchema ?? task?.formSchema);

  /**
   * 当前节点表单的预填值：detail 不带当前节点变量，
   * 退回最近一次提交的快照（和 Web 端审批页一致）。
   */
  const initialValues = useMemo(() => {
    const last =
      approvalForms.length > 0
        ? approvalForms[approvalForms.length - 1]
        : startForm;
    return last ? parseVariables(last.variables) : (task?.variables ?? {});
  }, [approvalForms, startForm, task?.variables]);

  // 首次拿到预填值（或切换任务）时灌进表单，用户开始输入后不再覆盖
  const seedKey = `${task?.id ?? ''}:${JSON.stringify(initialValues)}`;
  const seededRef = useRef('');
  useEffect(() => {
    if (seededRef.current === seedKey) return;
    seededRef.current = seedKey;
    setFormValues(initialValues);
  }, [seedKey, initialValues]);

  if (!ready) return null;

  /**
   * 审批权限：与 Web 端 `pages/admin/process/instance.tsx` 的 canApprove 同一口径 ——
   * 当前待办的 assignee（登录名，会签时后端用逗号拼接）里有当前用户才允许审批。
   * 待认领（assignee 为空）按「不是我的」处理，需先到列表里认领。
   */
  const currentUsername =
    me?.username ?? getCachedCurrentUser()?.username ?? '';
  const assignees = [
    currentNode?.taskAssignee,
    task?.taskAssignee,
    task?.assignee,
  ]
    .filter((item): item is string => Boolean(item))
    .join(',')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  /** 后端下发的可执行操作；只有任务归我处理时才采纳 */
  const backendOps = task?.operations ?? [];
  /**
   * currentUser 接口异常时退回后端 operations 的判定，
   * 否则 currentUser 一挂整页就退化成只读，审批按钮全没了。
   */
  const canApprove = currentUsername
    ? assignees.includes(currentUsername)
    : meError && backendOps.length > 0;
  const operations = canApprove ? backendOps : [];
  const hasActions = operations.length > 0;

  /** 只在诊断弹层打开时才算，避免每次渲染都做一遍能力探测 */
  const debugReport = debugVisible ? attachmentEnvReport() : '';

  /**
   * 撤销入口：与 Web 端同口径 —— 只有发起人、且流程还在跑。
   *
   * 后端 `startByName` 存的是发起人登录名（RuntimeServiceImpl 里 setStartByName(username)），
   * 所以这里直接和 currentUser.username 比。撤销是实例级动作，不挂节点，
   * 发起人常常不是当前处理人，所以入口放在「更多」里而不是底部操作栏。
   */
  const processStartBy =
    detail?.processData?.startByName || task?.start_by_name || '';
  /** 详情拿不到时（权限不足）按「任务还在手上」认为流程在跑 */
  const processRunning = detail
    ? detail.processInstanceStatus === 'running'
    : Boolean(task);
  const canCancel =
    Boolean(currentUsername) &&
    processRunning &&
    Boolean(processStartBy) &&
    processStartBy === currentUsername;

  /** 只读原因：区分「别人的任务」「没人认领」「确实没权限」 */
  const readonlyReason = (() => {
    if (hasActions) return '';
    if (!currentUsername) {
      return '你在本流程中没有审批权限，页面为只读态。';
    }
    if (assignees.length === 0) {
      return '当前任务还没有处理人（待认领），认领后才能审批。';
    }
    const base = `当前节点由 ${task?.assigneeName || assignees.join('、')} 处理，你只能查看。`;
    return canCancel ? `${base}如需终止流程，可在「更多」里撤销。` : base;
  })();

  /**
   * 底部操作栏的按钮编排。
   *
   * 设计器里配的按钮（通过 / 拒绝 / 通过2 这类自定义动作）是流程作者特意
   * 让人点的，优先放到底栏 —— 藏进「更多」要多点一步，很容易被漏看。
   * 系统按任务状态附加的（驳回 / 转办 / 代办）不是每条流程都有，放「更多」。
   *
   * 席位：自定义按钮最多占两个，超过的收进「更多」；剩下一个席位留给
   * 「拒绝」这类危险动作。通过类排前面 —— 底栏最右边那个才是主按钮。
   */
  const customOps = operations.filter((op) => !isBuiltinOp(op));
  const orderedCustomOps = [
    ...customOps.filter((op) => op.buttonType === 'primary' || isPassLike(op)),
    ...customOps.filter(
      (op) => !(op.buttonType === 'primary' || isPassLike(op)),
    ),
  ];
  const barOps: Operation[] = orderedCustomOps.slice(0, MAX_BAR_CUSTOM);
  const dangerOp = operations.find(
    (op) => isRejectLike(op) && !barOps.includes(op),
  );
  // 「拒绝」往前站：破坏性动作放左边，主操作始终在右手边
  if (dangerOp && barOps.length < MAX_BAR_BUTTONS) barOps.unshift(dangerOp);
  // 一个自定义按钮都没有（只有转办 / 代办这类）时，至少把第一个动作露出来
  if (barOps.length === 0 && operations.length > 0) barOps.push(operations[0]);

  /** 最后一个按钮是主操作：蓝色（或拒绝的红色），比其余按钮宽 */
  const leadOp =
    barOps.find((op) => op.buttonType === 'primary') ??
    barOps.find((op) => isPassLike(op)) ??
    barOps[barOps.length - 1];
  const moreOps = operations.filter((op) => !barOps.includes(op));

  const remaining = formatRemainingDetailed(task?.variables);
  const urgent = isUrgent(task?.variables);
  const categoryLabel = task?.category
    ? categoryDict?.find((option) => option.value === task.category)?.label
    : undefined;

  const traces: TraceItem[] = trace?.nodeData?.length
    ? traceFromNodes(trace.nodeData, starterOf(task as TaskItem), hasActions)
    : task
      ? traceFromHistories(task, hasActions)
      : [];

  const headCells = task
    ? [
        { label: '发起人', value: starterOf(task) },
        { label: '当前节点', value: task.taskName },
        {
          label: '发起时间',
          value: dayjs(task.createTime).format('MM-DD HH:mm'),
        },
        { label: '流程分类', value: categoryLabel ?? '' },
      ].filter((cell) => Boolean(cell.value))
    : [];

  const openSheet = (op: Operation) => {
    setCommentError('');
    // 换操作就重置目标节点：驳回默认「上一节点」，其余清空
    setReturnTargetKey(
      isReturnLike(op) ? (returnTargets?.[0]?.taskKey ?? '') : '',
    );
    // 通过类操作预填一句常用意见，省得每次手打；拒绝必须自己写
    if (!comment && isPassLike(op)) setComment(PASS_PHRASES[0]);
    setActiveOp(op);
  };

  const closeSheet = () => {
    if (mutation.isPending) return;
    setActiveOp(null);
    setCommentError('');
  };

  const handleSubmit = () => {
    if (!activeOp || !task) return;
    const text = comment.trim();
    if (requiresComment(activeOp) && !text) {
      setCommentError('请填写审批意见');
      return;
    }

    const returnOp = isReturnLike(activeOp);
    // 有可选节点就必须选一个：默认第一项，用户清空过则要求重选
    if (returnOp && (returnTargets?.length ?? 0) > 0 && !returnTargetKey) {
      setCommentError('请选择要驳回的节点');
      return;
    }

    // 只有「通过」承接本节点表单；拒绝 / 退回 / 转办不继续流转，不强求填表
    let variables: Record<string, unknown> | undefined;
    if (isPassLike(activeOp) && nodeFields.length > 0) {
      const missing = requiredPathsOf(nodeFields).filter((path) =>
        isEmptyValue(getValueByPath(formValues, path)),
      );
      if (missing.length > 0) {
        setShowFormErrors(true);
        setActiveOp(null);
        setNotice('请先完成「当前节点表单」中的必填项');
        return;
      }
      variables = formValues;
    }

    mutation.mutate({
      taskId: task.id,
      action: activeOp.code,
      comment: text || undefined,
      // 没选到节点就不传，后端默认退回上一节点
      targetTaskKey: returnOp ? returnTargetKey || undefined : undefined,
      variables,
      attachmentIds: files.length ? files.map((file) => file.id) : undefined,
      extAttachmentIds: collectUploadIds(nodeFields, formValues),
    });
  };

  /** 底栏 / 更多里点按钮：要先选人的走选人，其余开审批弹层 */
  const handleOp = (op: Operation) => {
    if (needsTargetUser(op)) {
      setUserPick({ open: true, op });
      return;
    }
    openSheet(op);
  };

  const handleMoreOp = (op: Operation) => {
    setMoreVisible(false);
    handleOp(op);
  };

  /** 转办 / 代办：选完人直接提交，意见可留空 */
  const handleUserPick = (username: string) => {
    if (!task || !userPick.op) return;
    mutation.mutate({
      taskId: task.id,
      action: userPick.op.code,
      comment: comment.trim() || undefined,
      targetAssignee: username,
      attachmentIds: files.length ? files.map((file) => file.id) : undefined,
    });
  };

  const handleCopyNo = async () => {
    const text = task?.processInstanceId || task?.id || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('单号已复制');
    } catch {
      setNotice(`复制失败，请手动复制：${text}`);
    }
  };

  const handleShare = async () => {
    const link = window.location.href;
    setMoreVisible(false);
    try {
      await navigator.clipboard.writeText(link);
      setNotice('链接已复制，可以粘贴到 IM 发给同事');
    } catch {
      setNotice(`复制失败，请手动复制：${link}`);
    }
  };

  /** 撤销：先收起「更多」，再弹二次确认 */
  const openCancel = () => {
    setMoreVisible(false);
    setCancelComment('');
    setCancelVisible(true);
  };

  const closeCancel = () => {
    if (cancelMutation.isPending) return;
    setCancelVisible(false);
  };

  const submitCancel = () => {
    if (!task) return;
    cancelMutation.mutate({
      processInstanceId: task.processInstanceId,
      comment: cancelComment.trim() || undefined,
    });
  };

  const handlePickFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    // 选完就清空，否则选同一个文件不会再触发 change
    event.target.value = '';
    if (picked.length === 0) return;

    const room = MAX_ATTACHMENTS - files.length;
    if (room <= 0) {
      setNotice(`最多添加 ${MAX_ATTACHMENTS} 个附件`);
      return;
    }

    setUploading(true);
    try {
      const uploaded: FileInfo[] = [];
      for (const file of picked.slice(0, room)) {
        uploaded.push(await uploadFile(file));
      }
      setFiles((previous) => [...previous, ...uploaded]);
    } catch (uploadError) {
      setNotice((uploadError as Error).message || '附件上传失败');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (fileId: FileInfo['id']) => {
    setFiles((previous) => previous.filter((file) => file.id !== fileId));
  };

  const dangerLike = activeOp ? isRejectLike(activeOp) : false;
  const returnLike = activeOp ? isReturnLike(activeOp) : false;
  const sheetPhrases = dangerLike || returnLike ? REJECT_PHRASES : PASS_PHRASES;

  /** 弹层顶部的后果说明：拒绝结束、驳回退回、通过往下走 */
  const sheetHintText = dangerLike
    ? '提交后流程直接结束，发起人需重新提交，意见必填。'
    : returnLike
      ? '提交后流程退回到所选节点重新审批，意见必填。'
      : '提交后流程将流转至下一处理节点。';

  return (
    <div className={styles.page}>
      <header className={styles.navbar}>
        <button
          type="button"
          className={styles.navButton}
          aria-label="返回"
          onClick={() => history.back()}
        >
          <BackIcon size={22} />
        </button>
        <h1 className={styles.navTitle}>审批详情</h1>
        <button
          type="button"
          className={styles.navButton}
          aria-label="更多"
          onClick={() => setMoreVisible(true)}
        >
          <MoreIcon size={22} />
        </button>
      </header>

      <div className={styles.scroll}>
        {isLoading && (
          <div className={styles.center}>
            <DotLoading color="primary" /> 加载中
          </div>
        )}

        {isError && (
          <div className={styles.center}>
            {(error as Error)?.message || '加载失败'}
          </div>
        )}

        {task && (
          <>
            {/* ==================== 顶部信息 ==================== */}
            <section className={styles.head}>
              <div className={styles.badges}>
                <span className={`${styles.tag} ${styles.tagWarning}`}>
                  {hasActions ? '待你审批' : '仅可查看'}
                </span>
                {urgent && (
                  <span className={`${styles.tag} ${styles.tagDanger}`}>
                    加急
                  </span>
                )}
              </div>

              <h2 className={styles.title}>{detailTitle(task)}</h2>
              <div className={styles.no}>
                <span>单号 {task.processInstanceId || task.id}</span>
                <button
                  type="button"
                  className={styles.copyBtn}
                  aria-label="复制单号"
                  onClick={handleCopyNo}
                >
                  <CopyIcon size={14} />
                </button>
              </div>

              {headCells.length > 0 && (
                <div className={styles.grid}>
                  {headCells.map((cell) => (
                    <div key={cell.label}>
                      <span>{cell.label}</span>
                      <b>{cell.value}</b>
                    </div>
                  ))}
                </div>
              )}

              {remaining && (
                <div className={styles.deadline}>
                  <ClockIcon size={14} />
                  {remaining}
                </div>
              )}
            </section>

            <div className={styles.body}>
              {/* ==================== 申请内容 ==================== */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <span className={styles.cardTitle}>申请内容</span>
                  <span className={styles.cardExtra}>
                    {starterOf(task)} 填写
                  </span>
                </div>
                <div className={styles.cardBody}>
                  {startFields.length === 0 ? (
                    <div className={styles.empty}>没有表单内容</div>
                  ) : (
                    <>
                      <MobileForm
                        fields={readOnlyFields(startFields)}
                        values={startVariables}
                        readOnly
                        onNotice={setNotice}
                      />
                      {startRemark && (
                        <div className={styles.startRemark}>
                          <span className={styles.startRemarkLabel}>备注</span>
                          <span className={styles.startRemarkValue}>
                            {startRemark}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>

              {/* ==================== 节点信息 ==================== */}
              {approvalForms.length > 0 && (
                <section className={styles.card}>
                  <div className={styles.cardHead}>
                    <span className={styles.cardTitle}>节点信息</span>
                    <span className={styles.cardExtra}>
                      共 {approvalForms.length} 个节点
                    </span>
                  </div>
                  <div className={styles.cardBody}>
                    {approvalForms.map((form, index) => {
                      const key = form.bizTaskId
                        ? `task-${form.bizTaskId}`
                        : `${form.nodeId || form.nodeName}-${index}`;
                      const open = expandedNode === key;
                      const fields = fieldsOf(form.formSchema);
                      const variables = parseVariables(form.variables);
                      const result = form.approveResult
                        ? RESULT_META[form.approveResult]
                        : undefined;

                      return (
                        <div className={styles.nodeCard} key={key}>
                          <button
                            type="button"
                            className={styles.nodeHead}
                            onClick={() => setExpandedNode(open ? '' : key)}
                          >
                            <span className={styles.nodeName}>
                              {form.nodeName}
                            </span>
                            {result && (
                              <span
                                className={`${styles.tag} ${result.className}`}
                              >
                                {result.label}
                              </span>
                            )}
                            <span className={styles.nodeAssignee}>
                              {form.assignee || '—'}
                            </span>
                            <span
                              className={`${styles.nodeArrow} ${
                                open ? styles.nodeArrowOpen : ''
                              }`}
                            >
                              <ChevronRightIcon size={14} />
                            </span>
                          </button>

                          {open && (
                            <div className={styles.nodeBody}>
                              {form.remark?.trim() && (
                                <div className={styles.nodeRemark}>
                                  {form.remark}
                                </div>
                              )}
                              {fields.length > 0 ? (
                                <MobileForm
                                  fields={readOnlyFields(fields)}
                                  values={variables}
                                  readOnly
                                  onNotice={setNotice}
                                />
                              ) : (
                                <div className={styles.empty}>
                                  该节点未配置表单
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ==================== 流程附件 ==================== */}
              {attachmentGroups.length > 0 && (
                <section className={styles.card}>
                  <div className={styles.cardHead}>
                    <span className={styles.cardTitle}>流程附件</span>
                    <span className={styles.cardExtra}>
                      共 {attachments.length} 个 ·{' '}
                      <button
                        type="button"
                        className={styles.cardLink}
                        onClick={() => setDebugVisible(true)}
                      >
                        下载不了？
                      </button>
                    </span>
                  </div>
                  <div className={styles.cardBody}>
                    {attachmentGroups.map((group) => (
                      <div className={styles.fileGroup} key={group.key}>
                        <div className={styles.fileGroupTitle}>
                          {group.title}
                          <span className={styles.fileGroupCount}>
                            {group.list.length}
                          </span>
                        </div>
                        {group.list.map((item) => (
                          <FileItem
                            key={item.id}
                            name={item.name}
                            fileId={item.id}
                            size={item.size}
                            meta={[
                              item.uploaderName,
                              item.nodeName,
                              item.uploadedAt
                                ? dayjs(item.uploadedAt).format('MM-DD HH:mm')
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                            onNotice={setNotice}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ==================== 流程轨迹 ==================== */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <span className={styles.cardTitle}>流程轨迹</span>
                  <span className={styles.cardExtra}>
                    共 {traces.length} 个节点
                  </span>
                </div>
                <div className={styles.cardBody}>
                  {traces.length === 0 ? (
                    <div className={styles.empty}>暂无流程轨迹</div>
                  ) : (
                    <div className={styles.timeline}>
                      {traces.map((item, index) => (
                        <div
                          key={item.key}
                          className={`${styles.tlItem} ${
                            TRACE_STATE_CLASS[item.state]
                          }`}
                        >
                          <div className={styles.tlRail}>
                            <span className={styles.tlDot} />
                            {index < traces.length - 1 && (
                              <span className={styles.tlLine} />
                            )}
                          </div>
                          <div className={styles.tlBody}>
                            <div className={styles.tlHead}>
                              <span className={styles.tlName}>{item.name}</span>
                              {item.time && (
                                <span className={styles.tlTime}>
                                  {item.time}
                                </span>
                              )}
                            </div>
                            <div className={styles.tlMeta}>{item.meta}</div>
                            {item.comment && (
                              <div
                                className={`${styles.tlComment} ${
                                  TRACE_COMMENT_CLASS[item.state]
                                }`}
                              >
                                {item.comment}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* ==================== 当前节点表单 ==================== */}
              {hasActions && nodeFields.length > 0 && (
                <section className={styles.card}>
                  <div className={styles.cardHead}>
                    <span className={styles.cardTitle}>当前节点表单</span>
                    <span className={styles.cardExtra}>
                      {task.taskName} · 待填写
                    </span>
                  </div>
                  <div className={styles.cardBody}>
                    <MobileForm
                      fields={nodeFields}
                      values={formValues}
                      showErrors={showFormErrors}
                      onChange={(path, value) => {
                        setFormValues((previous) =>
                          setValueByPath(previous, path, value),
                        );
                        setShowFormErrors(false);
                      }}
                      onNotice={setNotice}
                    />
                  </div>
                </section>
              )}

              {/* ============ 审批意见：只有任务归我审批时才出现 ============ */}
              {hasActions && (
                <section className={styles.card}>
                  <div className={styles.cardHead}>
                    <span className={styles.cardTitle}>审批意见</span>
                    <span className={styles.cardExtra}>选填</span>
                  </div>
                  <div className={styles.cardBody}>
                    <textarea
                      className={styles.textarea}
                      value={comment}
                      maxLength={MAX_COMMENT}
                      placeholder="填写审批意见，拒绝时必填"
                      onChange={(event) => {
                        setComment(event.target.value);
                        setCommentError('');
                      }}
                    />

                    <div className={styles.quickReply}>
                      {PASS_PHRASES.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          className={styles.quickChip}
                          onClick={() => setComment(phrase)}
                        >
                          {phrase.replace(/。$/, '')}
                        </button>
                      ))}
                    </div>

                    <div className={styles.attachRow}>
                      <button
                        type="button"
                        className={styles.attachButton}
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <AttachIcon size={16} />
                        <span>
                          {uploading
                            ? '附件上传中…'
                            : `添加附件（最多 ${MAX_ATTACHMENTS} 个）`}
                        </span>
                      </button>
                      <span className={styles.counter}>
                        {comment.length} / {MAX_COMMENT}
                      </span>
                    </div>

                    {files.length > 0 && (
                      <div className={styles.uploadList}>
                        {files.map((file) => (
                          <span className={styles.uploadItem} key={file.id}>
                            <FileIcon size={13} />
                            <span className={styles.uploadName}>
                              {file.name}
                            </span>
                            <button
                              type="button"
                              className={styles.uploadRemove}
                              aria-label="移除附件"
                              onClick={() => removeFile(file.id)}
                            >
                              <CloseIcon size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      hidden
                      onChange={handlePickFiles}
                    />
                  </div>
                </section>
              )}

              {!hasActions && (
                <div className={`${styles.banner} ${styles.bannerInfo}`}>
                  <EyeIcon size={14} />
                  <span>{readonlyReason}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ==================== 底部操作栏 ==================== */}
      {task && hasActions && (
        <div className={styles.actionbar}>
          <button
            type="button"
            className={styles.iconAction}
            onClick={() => setMoreVisible(true)}
          >
            <MoreIcon size={20} />
            <span>更多</span>
          </button>

          {barOps
            .filter((op) => op !== leadOp)
            .map((op) => (
              <button
                key={op.code}
                type="button"
                className={`${styles.btnGhost} ${
                  barOps.length >= MAX_BAR_BUTTONS ? styles.btnCompact : ''
                }`}
                onClick={() => handleOp(op)}
              >
                {op.name}
              </button>
            ))}

          {leadOp && (
            <button
              type="button"
              className={`${
                // 孤零零一个「拒绝」当主按钮时不该是蓝色
                isRejectLike(leadOp) ? styles.btnDanger : styles.btnPrimary
              } ${styles.btnLead} ${
                barOps.length >= MAX_BAR_BUTTONS ? styles.btnCompact : ''
              }`}
              onClick={() => handleOp(leadOp)}
            >
              {leadOp.name}
            </button>
          )}
        </div>
      )}

      {/* ==================== 审批面板 ==================== */}
      <Popup
        visible={Boolean(activeOp)}
        onMaskClick={closeSheet}
        destroyOnClose
        bodyStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        {activeOp && (
          <div className={styles.sheet}>
            <div className={styles.grabber} />
            <div className={styles.sheetHead}>
              <span className={styles.sheetTitle}>{activeOp.name}</span>
              <button
                type="button"
                className={styles.sheetClose}
                aria-label="关闭"
                onClick={closeSheet}
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className={styles.sheetBody}>
              <div
                className={`${styles.banner} ${
                  dangerLike
                    ? styles.bannerDanger
                    : returnLike
                      ? styles.bannerWarn
                      : styles.bannerInfo
                }`}
              >
                {dangerLike ? (
                  <CloseIcon size={14} />
                ) : returnLike ? (
                  <ReturnIcon size={14} />
                ) : (
                  <ChevronRightIcon size={14} />
                )}
                <span>{sheetHintText}</span>
              </div>

              {/* 驳回：先选退回到哪个节点，默认「上一节点」 */}
              {returnLike && (
                <div className={styles.returnBlock}>
                  <div className={styles.returnLabel}>
                    驳回到
                    <span className={styles.returnLabelExtra}>
                      {returnLoading
                        ? '正在获取可退回的节点…'
                        : '流程会从该节点重新走一遍'}
                    </span>
                  </div>

                  {(returnTargets?.length ?? 0) > 0 ? (
                    <div className={styles.returnList}>
                      {returnTargets?.map((target, index) => {
                        const active = returnTargetKey === target.taskKey;
                        return (
                          <button
                            key={target.taskKey}
                            type="button"
                            className={`${styles.returnRow} ${
                              active ? styles.returnRowActive : ''
                            }`}
                            onClick={() => {
                              setReturnTargetKey(target.taskKey);
                              setCommentError('');
                            }}
                          >
                            <span className={styles.returnRadio} />
                            <span className={styles.returnMain}>
                              <span className={styles.returnName}>
                                {target.taskName}
                              </span>
                              <span className={styles.returnMeta}>
                                {[
                                  target.assignee,
                                  target.completeTime
                                    ? clockTime(target.completeTime)
                                    : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || '已完成'}
                              </span>
                            </span>
                            {index === 0 && (
                              <span className={styles.returnTag}>上一节点</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.sheetHint}>
                      {returnLoading
                        ? '正在获取可退回的节点…'
                        : '没有可选的节点，提交后将退回上一节点。'}
                    </div>
                  )}
                </div>
              )}

              {nodeFields.length > 0 && isPassLike(activeOp) && (
                <div className={styles.sheetHint}>
                  提交时会带上「当前节点表单」的填写内容
                </div>
              )}

              <textarea
                className={`${styles.textarea} ${
                  dangerLike ? styles.textareaDanger : ''
                } ${commentError ? styles.textareaError : ''}`}
                value={comment}
                maxLength={MAX_COMMENT}
                placeholder={
                  dangerLike || returnLike
                    ? '请填写审批意见（必填）'
                    : '审批意见（选填）'
                }
                onChange={(event) => {
                  setComment(event.target.value);
                  setCommentError('');
                }}
              />

              {commentError && (
                <div className={styles.errorText}>{commentError}</div>
              )}

              <div className={styles.quickReply}>
                {sheetPhrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    className={styles.quickChip}
                    onClick={() => {
                      setComment(phrase);
                      setCommentError('');
                    }}
                  >
                    {phrase.replace(/。$/, '')}
                  </button>
                ))}
              </div>

              {files.length > 0 && (
                <div className={styles.sheetFiles}>
                  已随本次审批附 {files.length} 个附件
                </div>
              )}
            </div>

            <div className={styles.sheetFoot}>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={closeSheet}
              >
                取消
              </button>
              <button
                type="button"
                className={dangerLike ? styles.btnDanger : styles.btnPrimary}
                disabled={mutation.isPending}
                onClick={handleSubmit}
              >
                {mutation.isPending ? '提交中…' : `确认${activeOp.name}`}
              </button>
            </div>
          </div>
        )}
      </Popup>

      {/* ==================== 更多操作 ==================== */}
      <Popup
        visible={moreVisible}
        onMaskClick={() => setMoreVisible(false)}
        destroyOnClose
        bodyStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        <div className={styles.sheet}>
          <div className={styles.grabber} />
          <div className={styles.sheetHead}>
            <span className={styles.sheetTitle}>更多操作</span>
            <button
              type="button"
              className={styles.sheetClose}
              aria-label="关闭"
              onClick={() => setMoreVisible(false)}
            >
              <CloseIcon size={20} />
            </button>
          </div>

          <div className={styles.sheetBody}>
            <div className={styles.moreList}>
              {moreOps.map((op) => {
                const meta = metaOf(op);
                return (
                  <button
                    key={op.code}
                    type="button"
                    className={styles.moreRow}
                    onClick={() => handleMoreOp(op)}
                  >
                    <span className={styles.moreIcon}>
                      <meta.Icon size={19} />
                    </span>
                    <span className={styles.moreMain}>
                      <span className={styles.moreTitle}>{op.name}</span>
                      {meta.desc && (
                        <span className={styles.moreDesc}>{meta.desc}</span>
                      )}
                    </span>
                    <span className={styles.arrow}>
                      <ChevronRightIcon size={16} />
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                className={styles.moreRow}
                onClick={handleShare}
              >
                <span className={styles.moreIcon}>
                  <SendIcon size={19} />
                </span>
                <span className={styles.moreMain}>
                  <span className={styles.moreTitle}>分享给同事</span>
                  <span className={styles.moreDesc}>
                    复制链接，在 IM 中发给相关人
                  </span>
                </span>
                <span className={styles.arrow}>
                  <ChevronRightIcon size={16} />
                </span>
              </button>

              {/* 发起人专有：撤销后整条流程结束 */}
              {canCancel && (
                <button
                  type="button"
                  className={`${styles.moreRow} ${styles.moreRowDanger}`}
                  onClick={openCancel}
                >
                  <span className={styles.moreIcon}>
                    <CloseIcon size={19} />
                  </span>
                  <span className={styles.moreMain}>
                    <span className={styles.moreTitle}>撤销流程</span>
                    <span className={styles.moreDesc}>
                      流程立即结束，未办待办全部作废
                    </span>
                  </span>
                  <span className={styles.arrow}>
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className={styles.sheetFoot}>
            <button
              type="button"
              className={`${styles.btnGhost} ${styles.btnBlock}`}
              onClick={() => setMoreVisible(false)}
            >
              取消
            </button>
          </div>
        </div>
      </Popup>

      {/* ==================== 撤销流程：二次确认 ==================== */}
      <Popup
        visible={cancelVisible}
        onMaskClick={closeCancel}
        destroyOnClose
        bodyStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        <div className={styles.sheet}>
          <div className={styles.grabber} />
          <div className={styles.sheetHead}>
            <span className={styles.sheetTitle}>撤销流程</span>
            <button
              type="button"
              className={styles.sheetClose}
              aria-label="关闭"
              onClick={closeCancel}
            >
              <CloseIcon size={20} />
            </button>
          </div>

          <div className={styles.sheetBody}>
            <div className={`${styles.banner} ${styles.bannerDanger}`}>
              <CloseIcon size={14} />
              <span>
                撤销后流程立即结束，未办理的待办全部作废，且无法恢复。
              </span>
            </div>

            <textarea
              className={`${styles.textarea} ${styles.textareaDanger}`}
              value={cancelComment}
              maxLength={CANCEL_COMMENT_MAX}
              placeholder="撤销原因（选填）"
              onChange={(event) => setCancelComment(event.target.value)}
            />

            <div className={styles.sheetFiles}>
              撤销原因会记入流程轨迹，方便其他处理人了解情况 ·{' '}
              {cancelComment.length} / {CANCEL_COMMENT_MAX}
            </div>
          </div>

          <div className={styles.sheetFoot}>
            <button
              type="button"
              className={styles.btnGhost}
              disabled={cancelMutation.isPending}
              onClick={closeCancel}
            >
              取消
            </button>
            <button
              type="button"
              className={styles.btnDanger}
              disabled={cancelMutation.isPending}
              onClick={submitCancel}
            >
              {cancelMutation.isPending ? '撤销中…' : '确认撤销'}
            </button>
          </div>
        </div>
      </Popup>

      {/* ==================== 转办 / 代办选人 ==================== */}
      <UserPicker
        visible={userPick.open}
        title={userPick.op?.name ?? '选择处理人'}
        excludeUsername={task?.taskAssignee}
        confirmLoading={mutation.isPending}
        onClose={() => {
          if (mutation.isPending) return;
          setUserPick({ open: false, op: null });
        }}
        onConfirm={handleUserPick}
      />

      <Dialog
        visible={Boolean(notice)}
        content={notice}
        closeOnAction
        onClose={() => setNotice('')}
        actions={[{ key: 'ok', text: '知道了', bold: true }]}
      />

      {/* 附件下载不生效时，让用户能一键取到环境信息，便于定位是哪一层没通 */}
      <Dialog
        visible={debugVisible}
        title="附件环境诊断"
        content={<pre className={styles.debugText}>{debugReport}</pre>}
        closeOnAction
        onClose={() => setDebugVisible(false)}
        actions={[
          { key: 'copy', text: '复制信息' },
          { key: 'close', text: '关闭', bold: true },
        ]}
        onAction={(action) => {
          if (action.key === 'copy') {
            void navigator.clipboard
              ?.writeText(debugReport)
              .then(() => setNotice('已复制，发给开发即可'))
              .catch(() => setNotice('复制失败，请截图本页'));
            return;
          }
          setDebugVisible(false);
        }}
      />
    </div>
  );
}
