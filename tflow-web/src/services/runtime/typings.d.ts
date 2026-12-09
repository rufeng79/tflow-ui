// @ts-ignore
/* eslint-disable */

declare namespace Runtime {
  /** 流程运行时实例状态 */
  type ProcessStatus = 'running' | 'completed' | 'rejected' | 'cancelled';

  /** 1. 可发起的流程（流程定义 + 已部署版本） */
  type StartableProcess = {
    id: number;
    flowKey: string;
    name: string;
    category?: string;
    description?: string;
    /** 当前已部署版本（status=1）的 FlowVersion.id */
    deployedVersionId: number;
    deployedVersionName: string;
  };

  /** 2. 启动流程实例的请求 */
  type StartProcessParams = {
    flowDefinitionId: number;
    flowVersionId: number;
    /** 启动表单 id；流程未挂启动表单时为 `null`（非必填） */
    formId: number | null;
    /**
     * 由表单 schema 渲染出的数据，键值对；流程未挂启动表单时传 `null`
     * （避免前端 ProForm 隐藏字段 `_flowKey` 等冗余字段被一并提交）
     */
    variables: Record<string, unknown> | null;
    /**
     * 发起时用「添加附件」上传的附件 id（`POST /files` 返回的 `data.id`）。
     *
     * 后端把它们绑到实例上（`sys_file.biz_type=instance`），并写进实例的附件列表。
     */
    attachmentIds?: number[];
    /**
     * 表单里 Upload 字段上传的附件 id（从 `variables` 里收集）。
     *
     * 与「添加附件」的 `attachmentIds` 分开传：来源不同（填单时传的 vs 显式附的），
     * 后端只把它们绑到实例上（不写进附件列表）；不传的话它们只是临时附件，会被清理任务删掉。
     * 同一附件只能绑一次，重复提交已绑定的 id 后端会返回 `FILE-409`。
     */
    extAttachmentIds?: number[];
    /**
     * 发起备注（选填，最多 200 字）。
     *
     * 后端以 `start_remark` 写进流程变量 —— 后续节点 / 网关表达式可以引用，
     * 详情页发起节点的变量快照里会以 `remark` 出现。
     */
    remark?: string;
  };

  /** 2.1 根据 flowKey 拉取启动表单（含 schema） */
  type StartFormPayload = {
    flowDefinitionId: number;
    flowVersionId: number;
    formId: number;
    formName: string;
    /** 流程名称（冗余，便于填单页展示「流程基本信息」） */
    flowName: string;
    /** 流程分类（冗余，便于填单页展示） */
    category?: string;
    /** 已部署版本名称（冗余，如 `v2`） */
    versionName: string;
    /** 表单设计器产出的 schema JSON 字符串（与 Form.FormItem.formSchema 字段一致） */
    formSchema: string;
  };

  /** 3. 流程实例 */
  type ProcessInstance = {
    id: string;
    flowDefinitionId: number;
    flowVersionId: number;
    startBy: number;
    startByName: string;
    startTime: string;
    status: ProcessStatus;
    currentTaskName?: string;
  };

  /** 4. 我的任务（待办列表 + 详情） */
  type TaskItem = {
    id: string;
    processInstanceId: string;
    flowDefinitionId: number;
    /**
     * 启动该流程实例所用的版本 id。
     * 实例详情页用此 id 拉取 BPMN XML 渲染「查看流程」只读图。
     */
    flowVersionId: number;
    flowDefinitionName: string;
    flowKey: string;
    /** BPMN userTask name */
    taskName: string;
    /** BPMN userTask id；多个当前任务时用逗号拼起来 */
    taskKey: string;
    /** 当前各任务的处理人；多个当前任务时用逗号拼起来 */
    taskAssignee?: string;
    /** 发起人 */
    startBy: number;
    startByName: string;
    /** 当前处理人用户名 */
    assignee: string;
    assigneeName: string;
    /**
     * 处理人是否就是发起人：0 否 / 1 是
     *
     * 后端策略 `bpm.approval.same-assignee-policy` 决定怎么处理：
     * `auto_pass`（默认）任务会被直接自动通过并留痕，`mark` 时由本人审批、列表上提示「本人自审」，
     * `forbid` 时本人审批会被后端拒绝。
     */
    sameAsStarter?: number;
    /** 到达时间（任务创建时间） */
    createTime: string;
    /** 流程变量快照（用于详情页展示申请人填的表单内容） */
    variables: Record<string, unknown>;
    /** 当前审批节点对应的表单 schema（JSON 字符串）。审批页用它按只读方式渲染节点表单 */
    formSchema?: string;
    /**
     * 当前任务可执行操作（后端按 userTask 节点的 `flowable.operations` 字段展开）。
     * 仅详情接口（13.5 / 13.8）返回；列表接口不返回。审批页右上角按此列表渲染按钮，
     * 点击时把 `code` 作为 `action` 调 13.6 审批任务；空数组表示该任务不允许审批操作。
     */
    operations?: Operation[];
    /**
     * 历史节点信息（按执行顺序，包含启动节点 + 已完成审批节点）。
     * 详情页「申请内容」卡片按数组逐个渲染只读 ProForm。
     */
    nodeHistories?: NodeHistoryItem[];
  };

  /** 历史节点信息：包含该节点提交的 Form JSON 与变量快照 */
  type NodeHistoryItem = {
    /** BPMN userTask id；启动节点用 '__start__' */
    taskKey: string;
    /** 节点展示名（如「部门经理审批」「启动」），详情页用作小节标题 */
    taskName: string;
    /** 该节点的 formSchema（JSON 字符串） */
    formSchema: string;
    /** 该节点提交时的变量快照 */
    variables: Record<string, unknown>;
    /** 该节点提交时间（ISO） */
    completedAt?: string;
    /** 该节点处理人用户名（启动节点为流程发起人） */
    completedBy?: string;
    /** 该节点处理人用户名 */
    completedByName?: string;
  };

  /** 5. 审批动作：动态 operation code，由后端按 userTask 的 operations 字段下发 */
  type ApprovalAction = string;

  /**
   * 审批按钮定义：审批页右上角按钮列表的元素。
   * 后端根据 userTask 节点上的 `operations` 字段（如 ['pass','reject','return']，
   * 运行中的任务还会自动带上 transfer / delegate）
   * 渲染为带按钮样式的 Operation 列表下发；前端按此列表渲染按钮，
   * 提交时把 `code` 作为 action 传给后端。
   */
  type Operation = {
    /** 唯一编码（如 'pass' / 'reject' / 'return' / 'transfer' / 'delegate'），提交时作为 action 传回 */
    code: string;
    /** 显示名（如「通过」「拒绝」「退回」） */
    name: string;
    /** 按钮样式；不传时前端按 code 推断（pass→primary, reject→danger, 其余→default） */
    buttonType?: 'primary' | 'default' | 'danger' | 'dashed' | 'link';
    /** antd 图标名（Outlined 系列），前端按字符串映射到具体组件 */
    icon?: string;
    /**
     * 是否为系统自动附加的按钮（驳回 / 转办 / 代办 / 代办完成），
     * 不是流程设计时配在节点上的。审批页据此分组，中间加分隔线。
     */
    builtin?: boolean;
  };

  /** 5.1 列出我的待办任务时指定的查询类型 */
  type TaskListType = 'todo' | 'started' | 'unassigned';

  /**
   * 5.2 流程实例当前状态。
   *
   * 「我的任务」页点「查看」时用：拿到实例当前待办节点（`currentTasks[].taskKey`）、
   * 已走过的节点（`completedNodeIds`）与版本 id（`flowVersionId`），
   * 用版本 id 拉 BPMN XML 渲染流程图，再把当前节点 / 已完成节点标出来。
   */
  type ProcessInstanceStatus = {
    processInstanceId: string;
    flowDefinitionId: number;
    /** 渲染流程图用的版本 id */
    flowVersionId: number;
    status: ProcessStatus;
    /** 当前待办节点（并行网关时可能多个）；流程已结束时为空数组 */
    currentTasks: InstanceTaskState[];
    /** 已经走过的节点 id（BPMN element id，含开始事件）；用于把走过的节点标成绿色 */
    completedNodeIds: string[];
  };

  /** 5.3 实例当前待办节点 */
  type InstanceTaskState = {
    /** BPMN userTask id（用于在流程图上高亮该节点） */
    taskKey: string;
    /** BPMN userTask name */
    taskName: string;
    /** 处理人用户名；待认领（无人认领）时为空 */
    assignee?: string;
    assigneeName?: string;
  };

  /** 5.4 签收（认领）任务的结果 */
  type ClaimResult = {
    taskId: string;
    processInstanceId: string;
    /** 签收后的处理人用户名 */
    assignee: string;
    assigneeName: string;
  };

  /** 6. 审批请求参数 */
  type ApprovalParams = {
    action: ApprovalAction;
    /** 审批意见 */
    comment?: string;
    /**
     * 驳回目标节点（userTask 的 taskDefKey）。
     * 只有 `action=return` 用；不传时后端退回上一个已完成节点。
     */
    targetTaskKey?: string;
    /**
     * 转办 / 代办的目标用户（登录名）。
     * `action=transfer` 改处理人；`action=delegate` 委派他人代办（办完回到原处理人）。
     */
    targetAssignee?: string;
    /** 当前审批节点表单的字段值（审批人可编辑后提交） */
    variables?: Record<string, unknown>;
    /**
     * 本次审批随附的附件 id（POST /files 返回的 `data.id`）。
     *
     * 先把文件传到 `/api/bpm-server/files` 拿 id，提交审批时回传；
     * 后端在审批事务里把附件绑到本次任务（`sys_file.biz_type=task`）。
     */
    attachmentIds?: (string | number)[];
    /**
     * 节点表单里 Upload 字段上传的附件 id（从 `variables` 里收集）。
     *
     * 后端只把它们绑到当前任务上（不写进附件列表）；不传的话它们只是临时附件，
     * 会被清理任务删掉。同一附件只能绑一次，重复提交已绑定的 id 后端会返回 `FILE-409`。
     */
    extAttachmentIds?: number[];
  };

  /** 7. 审批结果 */
  type ApprovalResult = {
    taskId: string;
    processInstanceId: string;
    action: ApprovalAction;
    /** approve 后：流程是否跑完 */
    finished: boolean;
    /** approve 且没跑完时，下一个 userTask 的 key */
    nextTaskKey?: string;
  };

  /** 8. 按 processInstanceId 拉取当前 userTask（发起人填单页专用） */
  type CurrentTaskPayload = {
    /** 关联的 TaskItem（若流程已结束/未启动则不存在） */
    task: TaskItem;
  };

  /** 9. 流程实例查询列表项（流程查询页专用） */
  type ProcessInstanceItem = {
    id: string;
    flowDefinitionId: number;
    flowVersionId: number;
    flowKey: string;
    flowDefinitionName: string;
    /** 发起人 */
    startBy: number;
    startByName: string;
    /** 发起时间（创建时间） */
    startTime: string;
    status: ProcessStatus;
    /** 当前处理人（仅 running 状态有值；completed / rejected 为空字符串） */
    currentAssignee?: number;
    currentAssigneeName?: string;
    /** 当前节点名称（仅 running 状态有值） */
    currentTaskName?: string;
    /** 流程结束时间（仅 completed / rejected 有值） */
    endTime?: string;
  };

  /**
   * 10. 审批页（全部按 processInstanceId 查询，一个 tab 一个接口）
   *
   * - 进入页面只调 detail（首屏）
   * - 切到「审批记录」调 nodes、「附件」调 attachments、「流程」调 diagram
   *
   * 字段与后端 DTO 一一对应（`com.tjava.app.bpm.server.dto.*`），
   * 注意 Long 由后端 LongModule 序列化成字符串（size / uploaderId / bizTaskId）。
   */

  /** 三类接口共用的实例抬头 */
  type ProcessBase = {
    /** 带 PROC- 前缀 */
    processInstanceId: string;
    processName: string;
    processVersion: number;
    /** 发起人用户 id（Long → 字符串） */
    startBy: string | number;
    startByName: string;
  };

  /**
   * 10.1 审批页主数据（GET /runtime/process/:instanceId/detail）
   *
   * 首屏唯一请求：页头、申请内容、各节点表单、当前待办（含审批按钮）。
   */
  type ProcessDetail = {
    processData: ProcessBase;
    /**
     * 流程实例状态：`running` / `completed` / `rejected`
     *
     * 与 10.9 实例状态接口取值一致，页面不必再调一次状态接口。
     */
    processInstanceStatus?: ProcessInstanceStatusValue | (string & {});
    /** 发起节点 + 已处理的审批节点（不含当前待办），按发生顺序 */
    formData: ProcessFormData[];
    /** 当前待办任务；流程已结束时为空数组，可能多个（会签 / 并行） */
    currentTask: ProcessCurrentTask[];
    /**
     * 附件总数：发起 + 各审批节点上传的，**不含**表单 Upload 字段里的附件
     *
     * 后端存在 `sys_flow_instance.attachment_count`，详情首屏就返回，
     * 「附件」页签不必等附件列表接口就能显示数字。
     */
    attachmentCount?: number;
  };

  /** 流程实例状态取值 */
  type ProcessInstanceStatusValue = 'running' | 'completed' | 'rejected' | 'cancelled';

  /** 10.1.1 节点表单快照 */
  type ProcessFormData = {
    /** start：发起时填的；approval：审批节点提交的 */
    nodeType: 'start' | 'approval' | (string & {});
    nodeName: string;
    /** BPMN element id（开始事件 id / userTask 的 taskDefinitionKey） */
    nodeId: string;
    /**
     * 对应的业务任务 id（`biz_task.id`）；发起节点为空
     *
     * 会签 / 并行时同一个 `nodeId` 会有多条（每人一条），`nodeId` 不足以区分，
     * 列表用它做唯一 key。
     */
    bizTaskId?: string | number | null;
    /**
     * 处理人登录名；发起节点是发起人，待认领 / 被自动跳过的审批节点为空
     *
     * 与「审批记录」的 `assignee` 同口径（登录名，不是展示名）。
     */
    assignee?: string | null;
    /** 表单 schema（JSON 字符串）；节点没配表单时为 null */
    formSchema?: string | null;
    /**
     * 该节点提交的变量快照。
     * 发起节点是实例上的全量变量；审批节点是提交那一刻的快照；未提交过为空对象。
     */
    variables?: Record<string, unknown>;
    /**
     * 处理结果（`biz_task.approve_result`）：`pass` / `return` / `reject` / `skip`；
     * 发起节点为空。节点信息 / 审批记录的标签按它上色（通过绿、驳回黄、拒绝红）。
     */
    approveResult?: string | null;
    /**
     * 审批备注（`biz_task.remark`）；发起节点为空。
     *
     * 与 `variables.comment` 同源，但驳回 / 拒绝不走引擎 complete，意见只落在这个字段上
     * （任务没提交过，`variables` 里没有 `comment`），节点信息要优先读它。
     */
    remark?: string | null;
  };

  /**
   * 10.1.2 当前待办任务
   *
   * 后端只给处理人登录名，没有节点名 —— 所以页头 / 审批面板都不展示节点名，
   * 节点名请从「审批记录」（nodes 接口）里取。
   */
  type ProcessCurrentTask = {
    /** 带 TASK- 前缀 */
    taskId: string;
    /** 处理人登录名；候选池任务还没认领时为空 */
    taskAssignee?: string | null;
    /** 任务 owner（登录名）；代办时是原处理人 */
    taskOwner?: string | null;
    /** 是否处于「代办中」（被委派、还没交回原处理人） */
    delegated?: boolean;
    /** 当前节点表单 schema（JSON 字符串） */
    formSchema?: string | null;
    /** 当前节点可执行的操作，审批按钮按此渲染 */
    operations: Operation[];
  };

  /** 10.2 节点轨迹（GET /runtime/process/:instanceId/nodes） */
  type ProcessNodeTrace = ProcessBase & {
    /** 开始事件 + 各用户任务，按发生顺序；会签 / 并行同一节点多行 */
    nodeData: ProcessNodeRecord[];
    /** 流转日志：转办 / 代办 / 驳回 / 拒绝 / 撤销，按操作时间正序 */
    logs?: ProcessTaskLog[];
  };

  /** 流转日志（转办 / 代办 / 驳回 / 拒绝 / 撤销） */
  type ProcessTaskLog = {
    /** transfer / delegate / delegate_finish / return / reject / cancel */
    action: string;
    /** 展示名：转办 / 代办 / 代办完成 / 驳回 / 拒绝 / 撤销 */
    actionName: string;
    /** 发生动作的节点名称；流程级撤销为空 */
    taskName?: string | null;
    /** 操作人登录名 */
    fromUser?: string | null;
    /** 接收人登录名（转办 / 代办） */
    toUser?: string | null;
    /** 驳回目标节点名称 */
    targetNodeName?: string | null;
    /** 意见 / 说明 */
    comment?: string | null;
    /** 操作时间 */
    createTime?: string | null;
  };

  /** 驳回目标节点（GET /runtime/process/:instanceId/return-targets） */
  type ReturnTarget = {
    /** 节点定义 key，驳回时回传为 targetTaskKey */
    taskKey: string;
    taskName: string;
    /** 该节点最近一次的处理人 */
    assignee?: string | null;
    /** 该节点最近一次的完成时间 */
    completeTime?: string | null;
  };

  type ProcessNodeRecord = {
    /**
     * `startEvent` / `userTask`；自动节点是 BPMN 类型原值（`serviceTask` / `scriptTask` /
     * `callActivity` …）。
     *
     * 自动节点没有 `biz_task`，`assignee` / `taskStatus` / `approveResult` 都为空，
     * 不能按「待认领」展示。
     */
    nodeType: 'startEvent' | 'userTask' | (string & {});
    /** 业务任务 id（biz_task.id，Long → 字符串）；开始节点为空 */
    bizTaskId?: string | number | null;
    nodeName: string;
    /** 处理人登录名；待认领时为空 */
    assignee?: string | null;
    startTime?: string | null;
    /** 为空表示仍在处理中 */
    endTime?: string | null;
    /**
     * 任务状态（biz_task.task_status）；开始节点没有任务，为空。
     *
     * 0 待认领 / 1 处理中 / 2 已完成 / 3 驳回 / 5 终止 / 6 跳过。
     * 6（跳过）时 assignee 也是空，不能按「待认领」展示。
     */
    taskStatus?: number | null;
    /** 审批备注 / 审批意见；跳过时是跳过原因。开始节点为空 */
    remark?: string | null;
    /**
     * 处理结果（`biz_task.approve_result`）：`pass` / `return` / `reject` / `skip` 等。
     *
     * 驳回与拒绝的 `taskStatus` 都是 3，颜色要靠这个字段区分；开始节点 / 未处理完为空。
     */
    approveResult?: string | null;
    /**
     * 执行上下文（仅自动节点）：`{ input: {...}, output: {...} }`。
     *
     * `input` 是进入节点时的流程变量快照，`output` 是执行后新增 / 变化的变量；
     * 敏感键名已掩码、超长值已截断。`userTask` / 开始节点为空。
     */
    context?: Record<string, unknown> | null;
  };

  /**
   * 10.3 附件（GET /runtime/process/:instanceId/attachments）
   *
   * 注意字段名 `attachementData` 是后端拼写，不要改。
   */
  type ProcessAttachmentPayload = ProcessBase & {
    attachementData: ProcessAttachmentItem[];
  };

  /** 附件来源：start 发起时上传 / approval 审批过程中上传 */
  type AttachmentCategory = 'start' | 'approval';

  type ProcessAttachmentItem = {
    /** 形如 ATT-12（后缀就是 sys_file.id，取文件内容时要去掉前缀） */
    id: string;
    name: string;
    /** 字节数（Long → 字符串） */
    size?: string | number | null;
    category: AttachmentCategory;
    uploaderId?: string | number | null;
    uploaderName?: string;
    /** 上传所在节点的 BPMN id；发起附件为空串 */
    nodeId?: string;
    /** 上传所在节点名；发起附件为「发起申请」 */
    nodeName?: string;
    uploadedAt?: string | null;
    /** 前端本地草稿标记，后端不下发 */
    status?: 'draft' | 'submitted';
  };

  /** 10.4 流程图 + 节点状态（GET /runtime/process/:instanceId/diagram） */
  type ProcessDiagram = ProcessBase & {
    /** Flowable 流程定义 id（如 leave_request:3:xxx） */
    processId?: string;
    /** 流程定义 key（业务 flowKey） */
    processDefKey?: string;
    processData: { bpmnXml?: string | null };
    /** 实例走过的全部 activity（事件 / 网关 / 服务任务 / 用户任务） */
    activityData: ProcessActivity[];
  };

  type ProcessActivity = {
    /** BPMN 元素 id，与 bpmn-js 的 element id 一致 */
    actId?: string;
    /** 与 actId 同值 */
    activityId?: string;
    /** startEvent / userTask / exclusiveGateway ...（bpmn-js 的 $type 去掉 bpmn: 前缀） */
    actType: string;
    actName?: string;
    assignee?: string | null;
    startTime?: string | null;
    endTime?: string | null;
    /**
     * 0 进行中 / 1 已完成 / 2 已取消 / 3 跳过（没有匹配到处理人，节点被自动跳过）/
     * 4 已拒绝（处理人点了「拒绝」，整单结束）
     */
    status?: 0 | 1 | 2 | 3 | 4 | number;
    /**
     * 处理动作：pass / reject / return / skip
     *
     * 只有 userTask 有。老数据（本次升级前跳过的节点）`status` 还是 1，
     * 前端按 `action === 'skip'` 兼容识别。
     */
    action?: string | null;
  };

  /** 10.5 附件元数据（POST /files 的返回，也是文件接口的元素） */
  type FileInfo = {
    /** sys_file.id；审批提交时作为 attachmentIds 回传 */
    id: string | number;
    name: string;
    size?: string | number | null;
    contentType?: string;
    /** 扩展名（小写，不含点） */
    ext?: string;
    /** 相对下载地址，如 /api/bpm-server/files/12/content */
    url?: string;
    uploaderName?: string;
    createTime?: string;
  };
}
