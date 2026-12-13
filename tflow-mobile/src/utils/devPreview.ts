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

/** 相对当前时间生成 mock 时间，让“10 分钟前”“剩余 2 小时”始终成立 */
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();
const hoursLater = (hours: number) =>
  new Date(Date.now() + hours * 3_600_000).toISOString();

const mockTasks = [
  {
    id: 'TASK-1001',
    processInstanceId: 'PROC-2001',
    flowDefinitionName: '采购申请',
    flowKey: 'purchase_request',
    taskName: '部门经理审批',
    taskKey: 'dept_manager',
    startByName: '李静',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(10),
    sameAsStarter: 0,
    variables: {
      申请事由: '研发部采购 4 台 27 寸显示器，用于新入职同事工位',
      采购金额: '12,800.00',
      期望到货: '2026-12-15',
      供应商: '北京星辰科技有限公司',
      紧急程度: '加急',
      附件数量: '3',
      截止时间: hoursLater(2),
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
        completedBy: '李静',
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
    flowDefinitionName: '年假申请',
    flowKey: 'leave_request',
    taskName: '直属主管审批',
    taskKey: 'supervisor',
    startByName: '王磊',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(42),
    sameAsStarter: 0,
    variables: {
      请假类型: '年假',
      开始时间: '2026-12-08',
      结束时间: '2026-12-10',
      请假天数: '3 天',
      请假事由: '回老家办理房产手续',
    },
  },
  {
    id: 'TASK-1003',
    processInstanceId: 'PROC-2003',
    flowDefinitionName: '费用报销',
    flowKey: 'expense_claim',
    taskName: '财务复核',
    taskKey: 'finance_review',
    startByName: '张三',
    assignee: 'zhangsan',
    assigneeName: '张三',
    startBy: 1,
    createTime: minutesAgo(120),
    sameAsStarter: 1,
    variables: {
      报销类型: '差旅费',
      报销金额: '2,340.00',
      出差事由: '上海客户现场支持',
    },
  },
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
    const type = params?.type;
    const list =
      type === 'todo' ? mockTasks : type === 'started' ? [mockTasks[2]] : [];
    return { list, page: 1, size: 20, total: list.length };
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
