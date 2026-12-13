/**
 * 开发期 UI 预览
 *
 * 后端还没起来、或者只想调页面样式时，访问 `/?preview#/todo` 即可：
 * 跳过登录守卫，接口返回固定假数据。
 *
 * 生产构建里 `process.env.NODE_ENV !== 'development'` 会直接短路，
 * 下面的 mock 常量也会被 tree-shake 掉，不会进包。
 */

const PREVIEW_FLAG = 'preview';

export function isDevPreview(): boolean {
  if (process.env.NODE_ENV !== 'development') return false;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has(PREVIEW_FLAG);
}

/** 相对当前时间生成 mock 时间，让「10 分钟前」「剩余 2 小时」始终成立 */
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();
const hoursLater = (hours: number) =>
  new Date(Date.now() + hours * 3_600_000).toISOString();
/** 昨天某个时刻，用来验证列表按天分组（今天 / 昨天） */
const yesterdayAt = (hour: number, minute: number) => {
  const time = new Date();
  time.setDate(time.getDate() - 1);
  time.setHours(hour, minute, 0, 0);
  return time.toISOString();
};

const mockTasks = [
  {
    id: 'TASK-1001',
    processInstanceId: 'PROC-2001',
    flow_name: '采购申请',
    flowKey: 'purchase_request',
    category: 'purchase',
    taskName: '部门经理审批',
    taskKey: 'dept_manager',
    start_by_name: '张伟',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(10),
    sameAsStarter: 0,
    variables: {
      采购标题: '服务器扩容',
      申请事由:
        '华东生产环境集群 CPU 持续高位（近 7 日均值 87%），大促前需扩容 4 台应用服务器，缓解下单链路压力。',
      采购类型: '服务器 / 云资源',
      期望到货: '2026-12-15',
      使用期限: '12 个月',
      采购明细: [
        { 名称: '应用服务器 8C32G', 数量: 3, 金额: '96,000' },
        { 名称: '负载均衡实例', 数量: 1, 金额: '32,000' },
      ],
      附件: [
        {
          uid: 'f-1',
          name: '华东集群扩容方案.pdf',
          size: 1887437,
          ext: 'pdf',
          contentType: 'application/pdf',
          id: 101,
          url: '/api/bpm-server/files/101/content',
        },
        {
          uid: 'f-2',
          name: '三家供应商报价对比.xlsx',
          size: 251904,
          ext: 'xlsx',
          contentType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          id: 102,
          url: '/api/bpm-server/files/102/content',
        },
        {
          uid: 'f-3',
          name: '近 7 日 CPU 监控.png',
          size: 524288,
          ext: 'png',
          contentType: 'image/png',
          id: 103,
          url: '/api/bpm-server/files/103/content',
        },
      ],
      截止时间: hoursLater(22.3),
    },
    /**
     * 设计器配的按钮（通过1 / 通过2 / 拒绝）应该尽量放到底部操作栏，
     * 系统附加的（驳回 / 转办 / 代办）进「更多」—— 这里按后端口径造数据验证编排。
     */
    operations: [
      { code: 'pass', name: '通过1', buttonType: 'primary' as const },
      { code: 'pass2', name: '通过2', buttonType: 'primary' as const },
      { code: 'reject', name: '拒绝', buttonType: 'danger' as const },
      {
        code: 'return',
        name: '驳回',
        buttonType: 'default' as const,
        builtin: true,
      },
      {
        code: 'transfer',
        name: '转办',
        buttonType: 'default' as const,
        builtin: true,
      },
      {
        code: 'delegate',
        name: '代办',
        buttonType: 'default' as const,
        builtin: true,
      },
    ],
    nodeHistories: [
      {
        taskKey: '__start__',
        taskName: '发起申请',
        formSchema: '',
        variables: {},
        completedAt: '2026-12-01T14:20:00',
        completedBy: '张伟',
      },
      {
        taskKey: 'dept_manager',
        taskName: '部门经理审批',
        formSchema: '',
        variables: {},
      },
    ],
  },
  {
    id: 'TASK-1002',
    processInstanceId: 'PROC-2002',
    flow_name: '用章申请',
    flowKey: 'seal_request',
    category: 'admin',
    taskName: '法务审核',
    taskKey: 'legal_review',
    start_by_name: '李静',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(42),
    sameAsStarter: 0,
    variables: {
      用印标题: '销售合同盖章',
      用印类型: '合同章',
      紧急程度: '加急',
      截止时间: hoursLater(2),
    },
  },
  {
    id: 'TASK-1003',
    processInstanceId: 'PROC-2003',
    flow_name: '入职审批',
    flowKey: 'onboarding',
    category: 'hr',
    taskName: '用人部门确认',
    taskKey: 'hiring_manager',
    start_by_name: '王芳',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(120),
    sameAsStarter: 1,
    variables: {
      职位标题: '后端工程师（P6）',
      职级: 'P6',
      天数: 2,
    },
  },
  {
    id: 'TASK-1004',
    processInstanceId: 'PROC-2004',
    flow_name: '差旅报销',
    flowKey: 'travel_expense',
    category: 'finance',
    taskName: '财务复核',
    taskKey: 'finance_review',
    start_by_name: '陈明',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: yesterdayAt(17, 30),
    sameAsStarter: 0,
    variables: {
      报销标题: '深圳客户拜访',
      报销类型: '差旅费',
      报销金额: '6,480.00',
    },
  },
  {
    id: 'TASK-1005',
    processInstanceId: 'PROC-2005',
    flow_name: '需求评审',
    flowKey: 'requirement_review',
    category: 'rd',
    taskName: '技术评审',
    taskKey: 'tech_review',
    start_by_name: '赵雪',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: yesterdayAt(14, 8),
    sameAsStarter: 0,
    variables: {
      需求标题: '审批流重构',
    },
  },
  {
    id: 'TASK-1006',
    processInstanceId: 'PROC-2006',
    flow_name: '费用报销',
    flowKey: 'expense_claim',
    category: 'finance',
    taskName: '财务复核',
    taskKey: 'finance_review',
    // 后端 startByName 存的是登录名，撤销判断直接和 currentUser.username 比
    start_by_name: 'zhangsan',
    // 我发起的、当前停在别人手上 —— 详情页只读，但发起人可以撤销
    assignee: 'lisi',
    assigneeName: '李四',
    startBy: 1,
    createTime: minutesAgo(300),
    sameAsStarter: 0,
    variables: {
      报销标题: '上海客户现场支持',
      报销类型: '差旅费',
      报销金额: '2,340.00',
    },
  },
];

const MOCK_BY_TYPE: Record<string, typeof mockTasks> = {
  todo: [mockTasks[0], mockTasks[1], mockTasks[2], mockTasks[3], mockTasks[4]],
  started: [mockTasks[5], mockTasks[3]],
  unassigned: [mockTasks[4]],
};

/** 字典 flow_category 的假数据，和上面任务里的 category 保持一致 */
const MOCK_FLOW_CATEGORY = [
  { label: '采购管理', value: 'purchase' },
  { label: '行政管理', value: 'admin' },
  { label: '人事管理', value: 'hr' },
  { label: '财务管理', value: 'finance' },
  { label: '研发管理', value: 'rd' },
];

/** 可发起的流程（GET /runtime/process/startable） */
const MOCK_STARTABLE = [
  {
    id: 1,
    flowKey: 'purchase',
    name: '采购申请',
    category: '采购管理',
    description: '部门经理 → 财务 → 分管副总 · 平均 2 天',
    deployedVersionId: 11,
    deployedVersionName: 'v3',
  },
  {
    id: 2,
    flowKey: 'expense',
    name: '差旅报销',
    category: '财务管理',
    description: '财务复核 → 出纳付款 · 平均 1 天',
    deployedVersionId: 21,
    deployedVersionName: 'v2',
  },
  {
    id: 3,
    flowKey: 'leave',
    name: '请假申请',
    category: '人事管理',
    description: '部门经理 → 人事备案 · 平均 4 小时',
    deployedVersionId: 31,
    deployedVersionName: 'v5',
  },
  {
    id: 4,
    flowKey: 'onboard',
    name: '转正申请',
    category: '人事管理',
    description: '直属主管 → 部门经理 → HRBP',
    deployedVersionId: 41,
    deployedVersionName: 'v1',
  },
  {
    id: 5,
    flowKey: 'release',
    name: '上线申请',
    category: '研发管理',
    description: '研发自测 → 测试验证 → 运维发布',
    deployedVersionId: 51,
    deployedVersionName: 'v4',
  },
  {
    id: 6,
    flowKey: 'seal',
    name: '用章申请',
    category: '行政管理',
    description: '行政审核 → 法务确认 · 平均 1 天',
    deployedVersionId: 61,
    deployedVersionName: 'v2',
  },
  {
    id: 7,
    flowKey: 'card',
    name: '名片印制申请',
    category: '行政管理',
    description: '行政审核 · 平均 1 天',
    deployedVersionId: 71,
    deployedVersionName: 'v1',
  },
];

/**
 * 启动表单（GET /runtime/process/:flowKey/start-form）
 *
 * 特意带一个 items.properties 的对象数组：发起页要能逐行填写明细，
 * 没有 items 的话只会渲染成一行文本输入框。
 */
const MOCK_LAUNCH_FORM = JSON.stringify({
  schema: {
    type: 'object',
    properties: {
      reason: {
        type: 'string',
        title: '申请事由',
        required: true,
        'x-component': 'Input.TextArea',
        'x-component-props': {
          placeholder: '说明申请背景与用途，不少于 10 个字',
        },
      },
      purchaseType: {
        type: 'string',
        title: '采购类型',
        required: true,
        'x-component': 'Select',
        enum: [
          { label: '服务器', value: 'server' },
          { label: '办公用品', value: 'office' },
          { label: '云资源', value: 'cloud' },
        ],
      },
      expectDate: {
        type: 'string',
        title: '期望到货日期',
        'x-component': 'DatePicker',
      },
      items: {
        type: 'array',
        title: '采购明细',
        'x-component': 'ArrayTable',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', title: '商品名称' },
            qty: { type: 'number', title: '数量' },
            amount: { type: 'number', title: '金额' },
          },
        },
      },
    },
  },
});

/** 流程实例列表（GET /runtime/process/instances） */
const MOCK_INSTANCES = [
  {
    id: 'PROC-622aa3e4-f6d3-11f1-8370-66ddbce6c94d',
    flowDefinitionId: 1,
    flowVersionId: 11,
    flowKey: 'purchase',
    flowDefinitionName: '采购申请',
    startBy: 1,
    startByName: '张伟',
    startTime: '2026-12-01T10:24:00.000Z',
    status: 'running',
    currentAssignee: 2,
    currentAssigneeName: '李四',
    currentTaskName: '部门经理审批',
  },
  {
    id: 'PROC-8f21c0a8-f6d3-11f1-8370-66ddbce6c94d',
    flowDefinitionId: 2,
    flowVersionId: 21,
    flowKey: 'expense',
    flowDefinitionName: '差旅报销',
    startBy: 3,
    startByName: '陈明',
    startTime: '2026-11-29T09:12:00.000Z',
    status: 'completed',
    endTime: '2026-11-30T16:40:00.000Z',
  },
  {
    id: 'PROC-1c9b7e32-f6d4-11f1-8370-66ddbce6c94d',
    flowDefinitionId: 6,
    flowVersionId: 61,
    flowKey: 'seal',
    flowDefinitionName: '用章申请',
    startBy: 4,
    startByName: '李静',
    startTime: '2026-12-01T09:42:00.000Z',
    status: 'running',
    currentAssignee: 1,
    currentAssigneeName: '张三',
    currentTaskName: '法务确认',
  },
  {
    id: 'PROC-3d5f9a10-f6d4-11f1-8370-66ddbce6c94d',
    flowDefinitionId: 5,
    flowVersionId: 51,
    flowKey: 'release',
    flowDefinitionName: '上线申请',
    startBy: 5,
    startByName: '赵雪',
    startTime: '2026-11-30T14:08:00.000Z',
    status: 'rejected',
    endTime: '2026-12-01T11:20:00.000Z',
  },
];

/**
 * 节点轨迹假数据（GET /runtime/process/:id/nodes）
 *
 * 只造「已经发生过」的节点：发起 + 当前待办，和真实接口口径一致 ——
 * 未到达的节点后端不下发，前端也不应该凭空画出来。
 */
const MOCK_NODE_TRACE: Record<string, unknown[]> = {
  'PROC-2001': [
    {
      nodeType: 'startEvent',
      nodeName: '发起申请',
      assignee: '张伟',
      startTime: yesterdayAt(10, 24),
      endTime: yesterdayAt(10, 24),
      taskStatus: 2,
    },
    {
      nodeType: 'userTask',
      bizTaskId: '9001',
      nodeName: '部门经理审批',
      assignee: 'zhangsan',
      startTime: yesterdayAt(10, 24),
      endTime: null,
      taskStatus: 1,
    },
  ],
  'PROC-622aa3e4-f6d3-11f1-8370-66ddbce6c94d': [
    {
      nodeType: 'startEvent',
      nodeName: '发起申请',
      assignee: '张伟',
      startTime: '2026-12-01T10:24:00.000Z',
      endTime: '2026-12-01T10:24:00.000Z',
      taskStatus: 2,
      remark: '申请采购服务器用于扩容',
    },
    {
      nodeType: 'userTask',
      bizTaskId: '9001',
      nodeName: '部门经理审批',
      assignee: 'lisi',
      startTime: '2026-12-01T10:25:00.000Z',
      endTime: null,
      taskStatus: 1,
    },
  ],
  'PROC-1c9b7e32-f6d4-11f1-8370-66ddbce6c94d': [
    {
      nodeType: 'startEvent',
      nodeName: '发起申请',
      assignee: '李静',
      startTime: '2026-12-01T09:42:00.000Z',
      endTime: '2026-12-01T09:42:00.000Z',
      taskStatus: 2,
    },
    {
      nodeType: 'userTask',
      bizTaskId: '9002',
      nodeName: '行政审核',
      assignee: 'zhangsan',
      startTime: '2026-12-01T09:45:00.000Z',
      endTime: '2026-12-01T10:10:00.000Z',
      taskStatus: 2,
      approveResult: 'pass',
      remark: '合同信息完整，同意用章',
    },
    {
      nodeType: 'userTask',
      bizTaskId: '9003',
      nodeName: '法务确认',
      assignee: 'zhangsan',
      startTime: '2026-12-01T10:11:00.000Z',
      endTime: null,
      taskStatus: 1,
    },
  ],
};

/**
 * 发起节点表单 schema（formily 结构）
 *
 * 有 title 才能验证「申请内容显示的是字段标题而不是 days / remark 这种键名」。
 */
const MOCK_START_FORM = JSON.stringify({
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', title: '申请标题', 'x-component': 'Input' },
      apply_type: {
        type: 'string',
        title: '申请类型',
        'x-component': 'Select',
        enum: [
          { label: '服务器采购', value: 'server' },
          { label: '云资源', value: 'cloud' },
        ],
      },
      days: {
        type: 'number',
        title: '申请天数',
        'x-component': 'InputNumber',
        required: true,
      },
      remark: {
        type: 'string',
        title: '申请说明',
        'x-component': 'Input.TextArea',
      },
      detail: {
        type: 'array',
        title: '采购明细',
        'x-component': 'ArrayTable',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', title: '商品名称' },
            qty: { type: 'number', title: '数量' },
            amount: { type: 'number', title: '金额' },
          },
        },
      },
    },
  },
});

/** 已审批节点表单 schema：节点信息卡片里展开看 */
const MOCK_APPROVAL_FORM = JSON.stringify({
  schema: {
    type: 'object',
    properties: {
      result: {
        type: 'string',
        title: '核对结果',
        'x-component': 'Radio.Group',
        enum: [
          { label: '一致', value: 'match' },
          { label: '不一致', value: 'mismatch' },
        ],
      },
      note: {
        type: 'string',
        title: '补充说明',
        'x-component': 'Input.TextArea',
      },
    },
  },
});

/** 当前节点表单 schema：移动端可填写的部分 */
const MOCK_CURRENT_FORM = JSON.stringify({
  schema: {
    type: 'object',
    properties: {
      grid: {
        type: 'void',
        'x-component': 'FormGrid',
        properties: {
          check_result: {
            type: 'string',
            title: '核对结果',
            'x-component': 'Radio.Group',
            required: true,
            enum: [
              { label: '一致', value: 'match' },
              { label: '不一致', value: 'mismatch' },
            ],
          },
        },
      },
      check_remark: {
        type: 'string',
        title: '补充说明',
        'x-component': 'Input.TextArea',
        'x-component-props': { placeholder: '选填，说明差异点' },
      },
      check_date: {
        type: 'string',
        title: '核对日期',
        'x-component': 'DatePicker',
      },
    },
  },
});

/**
 * 预览模式下的附件内容占位。
 *
 * `?preview` 时后端可能根本没起来，但附件打开 / 下载的交互仍要能点通：
 * 图片给一张带文件名的 SVG，其它类型给一段文本。
 */
export function devMockFileBlob(
  url: string,
  hint?: { name?: string; ext?: string },
): Blob | undefined {
  if (!isDevPreview()) return undefined;
  if (!/\/api\/bpm-server\/files\/[^/]+\/content/.test(url)) return undefined;

  const name = hint?.name || '附件';
  const ext = (hint?.ext || name.split('.').pop() || '').toLowerCase();
  const imageExt = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'];
  if (imageExt.includes(ext)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420">
      <rect width="100%" height="100%" fill="#eef3ff"/>
      <text x="50%" y="47%" text-anchor="middle" font-size="22" fill="#3d6bd8">预览占位图</text>
      <text x="50%" y="57%" text-anchor="middle" font-size="16" fill="#7a8ba8">${name}</text>
    </svg>`;
    return new Blob([svg], { type: 'image/svg+xml' });
  }

  return new Blob([`预览模式占位内容\n文件名：${name}\n大小：${0} 字节`], {
    type: 'text/plain;charset=utf-8',
  });
}

/**
 * 流程附件：发起时 3 个 + 审批过程中补 1 个。
 *
 * 字段名照抄后端的 `attachementData`（拼写就是错的，别改）。
 */
function mockProcessAttachments(processInstanceId: string) {
  const task =
    mockTasks.find((item) => item.processInstanceId === processInstanceId) ??
    mockTasks[0];

  return {
    processInstanceId: task.processInstanceId,
    processName: task.flow_name,
    attachementData: [
      {
        id: 'ATT-101',
        name: '华东集群扩容方案.pdf',
        size: 1887437,
        category: 'start',
        uploaderId: 1,
        uploaderName: task.start_by_name,
        nodeId: '',
        nodeName: '发起申请',
        uploadedAt: task.createTime,
      },
      {
        id: 'ATT-102',
        name: '三家供应商报价对比.xlsx',
        size: 251904,
        category: 'start',
        uploaderId: 1,
        uploaderName: task.start_by_name,
        nodeId: '',
        nodeName: '发起申请',
        uploadedAt: task.createTime,
      },
      {
        id: 'ATT-103',
        name: '近 7 日 CPU 监控.png',
        size: 524288,
        category: 'start',
        uploaderId: 1,
        uploaderName: task.start_by_name,
        nodeId: '',
        nodeName: '发起申请',
        uploadedAt: task.createTime,
      },
      {
        id: 'ATT-104',
        name: '财务预算复核意见.pdf',
        size: 96256,
        category: 'approval',
        uploaderId: 2,
        uploaderName: '李四',
        nodeId: 'dept_manager',
        nodeName: '部门经理审批',
        uploadedAt: task.createTime,
      },
    ],
  };
}

/** 流程详情：申请内容 + 已审批节点 + 当前待办 */
function mockProcessDetail(processInstanceId: string) {
  const task =
    mockTasks.find((item) => item.processInstanceId === processInstanceId) ??
    mockTasks[0];

  return {
    processData: {
      processInstanceId: task.processInstanceId,
      processName: task.flow_name,
      startBy: 1,
      startByName: task.start_by_name,
    },
    processInstanceStatus: 'running',
    formData: [
      {
        nodeType: 'start',
        nodeName: '发起申请',
        nodeId: 'start',
        assignee: task.start_by_name,
        formSchema: MOCK_START_FORM,
        // 引擎顺手塞进变量的内部字段：applyUserId 是全局的，
        // Activity_xxx_action / _yijian / _comment 是各审批节点写回的。
        // 这些都不该出现在「申请内容」里（只渲染发起节点 schema 的字段）。
        variables: {
          ...task.variables,
          title: task.flow_name,
          apply_type: 'server',
          days: 5,
          remark: '大促前扩容，请尽快审批',
          detail: [
            { name: '应用服务器 8C32G', qty: 3, amount: 96000 },
            { name: '负载均衡实例', qty: 1, amount: 32000 },
          ],
          applyUserId: 53,
          Activity_19rm86j_action: 'pass1',
          Activity_19rm86j_yijian: '111',
          Activity_19rm86j_comment: '同意，情况属实。',
        },
        approveResult: null,
        remark: null,
      },
      {
        nodeType: 'approval',
        nodeName: '部门经理审批',
        nodeId: 'dept_manager',
        bizTaskId: '9001',
        assignee: 'lisi',
        formSchema: MOCK_APPROVAL_FORM,
        variables: { result: 'match', note: '材料齐全' },
        approveResult: 'pass',
        remark: '同意，无异议',
      },
    ],
    currentTask: [
      {
        taskId: task.id,
        // 和任务自身的处理人保持一致，预览时能看到「别人的任务只读」这条路径
        taskAssignee: task.assignee,
        formSchema: MOCK_CURRENT_FORM,
        operations: 'operations' in task ? task.operations : [],
      },
    ],
    attachmentCount: 0,
  };
}

/** 驳回目标节点：已经走过的 userTask，第一项是「上一节点」 */
const MOCK_RETURN_TARGETS = [
  {
    taskKey: 'dept_manager',
    taskName: '部门经理审批',
    assignee: 'zhangsan',
    completeTime: yesterdayAt(16, 20),
  },
  {
    taskKey: '__start__',
    taskName: '发起申请',
    assignee: '张伟',
    completeTime: yesterdayAt(10, 24),
  },
];

/** 选人弹窗的假数据 */
const MOCK_USERS = [
  {
    id: 2,
    username: 'lisi',
    displayName: '李四',
    deptId: 10,
    deptName: '研发中心',
  },
  {
    id: 3,
    username: 'wangwu',
    displayName: '王五',
    deptId: 20,
    deptName: '财务部',
  },
  {
    id: 4,
    username: 'zhaoliu',
    displayName: '赵六',
    deptId: 11,
    deptName: '研发中心 / 前端组',
  },
  {
    id: 5,
    username: 'chenqi',
    displayName: '陈七',
    deptId: 30,
    deptName: '人力资源部',
  },
  {
    id: 6,
    username: 'zhangsan',
    displayName: '张三',
    deptId: 10,
    deptName: '研发中心',
  },
];

const MOCK_DEPTS = [
  {
    id: 10,
    deptName: '研发中心',
    children: [{ id: 11, deptName: '前端组', children: [] }],
  },
  { id: 20, deptName: '财务部', children: [] },
  { id: 30, deptName: '人力资源部', children: [] },
];

/**
 * 按 URL 返回假数据；匹配不到返回 undefined 让调用方走真实请求
 */
export function devMockResponse(
  url: string,
  params?: Record<string, unknown>,
): unknown {
  if (!isDevPreview()) return undefined;

  if (url === '/api/bpm-server/runtime/tasks') {
    const keyword = String(params?.keyword ?? '')
      .trim()
      .toLowerCase();
    const category = params?.category ? String(params.category) : '';

    let list = MOCK_BY_TYPE[String(params?.type)] ?? [];
    if (category) {
      list = list.filter((task) => task.category === category);
    }
    if (keyword) {
      list = list.filter((task) =>
        `${task.flow_name}${task.start_by_name}`
          .toLowerCase()
          .includes(keyword),
      );
    }
    return { list, page: 1, size: 20, total: list.length };
  }

  if (url.startsWith('/api/sys-server/dict/options/')) {
    const dictCode = url.split('/').pop();
    return dictCode === 'flow_category' ? MOCK_FLOW_CATEGORY : [];
  }

  if (url === '/api/sys-server/depts') {
    return MOCK_DEPTS;
  }

  if (url === '/api/sys-server/users') {
    const keyword = String(params?.displayName ?? '')
      .trim()
      .toLowerCase();
    const deptId = params?.deptId ? Number(params.deptId) : null;
    const list = MOCK_USERS.filter(
      (user) =>
        (!keyword || user.displayName.toLowerCase().includes(keyword)) &&
        (!deptId || user.deptId === deptId),
    );
    return { list, page: 1, size: 50, total: list.length };
  }

  // ---- 发起流程 / 流程查询 ----
  // 这几个路径都落在 /runtime/process 下，必须在下面的 :instanceId 分支之前拦掉
  if (url === '/api/bpm-server/runtime/process/startable') {
    const keyword = String(params?.name ?? '')
      .trim()
      .toLowerCase();
    const category = String(params?.category ?? '').trim();
    const list = MOCK_STARTABLE.filter(
      (flow) =>
        (!category || flow.category === category) &&
        (!keyword || flow.name.toLowerCase().includes(keyword)),
    );
    return { list, page: 1, size: 50, total: list.length };
  }

  if (url === '/api/bpm-server/runtime/process/start') {
    return { id: `PROC-mock-${Date.now().toString(36)}` };
  }

  if (url === '/api/bpm-server/runtime/process/instances') {
    const status = String(params?.status ?? '').trim();
    const no = String(params?.processInstanceId ?? '')
      .trim()
      .toLowerCase();
    const starter = String(params?.startByName ?? '')
      .trim()
      .toLowerCase();
    const list = MOCK_INSTANCES.filter(
      (item) =>
        (!status || item.status === status) &&
        (!no || item.id.toLowerCase().includes(no)) &&
        (!starter || item.startByName.toLowerCase().includes(starter)),
    );
    return { list, page: 1, size: 20, total: list.length };
  }

  if (url.endsWith('/start-form')) {
    const flowKey = url.split('/').slice(-2)[0] ?? 'purchase';
    const flow =
      MOCK_STARTABLE.find((item) => item.flowKey === flowKey) ??
      MOCK_STARTABLE[0];
    return {
      flowDefinitionId: flow.id,
      flowVersionId: flow.deployedVersionId,
      formId: 900 + flow.id,
      formName: flow.name,
      flowName: flow.name,
      category: flow.category,
      versionName: flow.deployedVersionName,
      formSchema: MOCK_LAUNCH_FORM,
    };
  }

  if (url.startsWith('/api/bpm-server/runtime/process/')) {
    const segments = url.split('/');
    const processInstanceId = segments[segments.length - 2] ?? '';
    // .../process/:processInstanceId/attachments
    if (url.endsWith('/attachments')) {
      return mockProcessAttachments(processInstanceId);
    }
    // .../process/:processInstanceId/detail
    if (url.endsWith('/detail')) {
      return mockProcessDetail(processInstanceId);
    }
    // .../process/:processInstanceId/return-targets
    if (url.endsWith('/return-targets')) {
      return MOCK_RETURN_TARGETS;
    }
    return {
      processInstanceId,
      processName: '采购申请',
      startByName: '张伟',
      nodeData: MOCK_NODE_TRACE[processInstanceId] ?? [],
    };
  }

  if (url.startsWith('/api/bpm-server/runtime/tasks/')) {
    const id = url.split('/').pop();
    return mockTasks.find((task) => task.id === id) ?? mockTasks[0];
  }

  if (url === '/api/sys-server/currentUser') {
    return {
      id: 1,
      username: 'zhangsan',
      displayName: '张三',
      email: 'zhangsan@tflow.dev',
      phone: '138****8888',
      tenantId: '1',
    };
  }

  return undefined;
}
