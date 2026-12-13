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
      申请事由: '研发部采购 4 台 27 寸显示器，用于新入职同事工位',
      采购金额: '128,000.00',
      期望到货: '2026-12-15',
      供应商: '北京星辰科技有限公司',
      附件数量: '3',
    },
    operations: [
      { code: 'pass', name: '通过', buttonType: 'primary' as const },
      { code: 'reject', name: '拒绝', buttonType: 'danger' as const },
      { code: 'return', name: '退回', buttonType: 'default' as const },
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
    start_by_name: '张三',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(300),
    sameAsStarter: 1,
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
