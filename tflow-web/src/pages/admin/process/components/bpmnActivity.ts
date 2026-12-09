/**
 * 把 diagram 接口的「activity 轨迹」映射到 BPMN 元素 id。
 *
 * 上色优先看后端给的 `status`
 * （0 进行中 / 1 已完成 / 2 已取消 / 3 跳过 / 4 已拒绝），
 * 老数据没有 status 时退回按 `endTime` 是否为空判断。
 * bpmn-js 的高亮只认 element id，所以优先用 `actId`；缺失时按
 * (actType, actName) 去 XML 里反查，再退化成只按名字匹配。
 */

/** 参与高亮的元素类型（与 activityData.actType 同名） */
const ELEMENT_RE =
  /<bpmn:(startEvent|userTask|endEvent|serviceTask|exclusiveGateway|parallelGateway|inclusiveGateway|callActivity|subProcess)\b([^>]*)>/g;

/** 连线：要 sourceRef / targetRef 才知道它挂在哪个节点上 */
const SEQUENCE_FLOW_RE = /<bpmn:sequenceFlow\b([^>]*)>/g;

/** 任务状态：跳过（没有匹配到处理人，节点被自动跳过） */
const STATUS_SKIPPED = 3;

/** 任务状态：已拒绝（处理人点了「拒绝」，整单结束） */
const STATUS_REJECTED = 4;

/** 处理动作：跳过 —— 老数据没有 status=3，靠它兼容识别 */
const ACTION_SKIP = 'skip';

/** 处理动作：拒绝 —— 老数据没有 status=4，靠它兼容识别 */
const ACTION_REJECT = 'reject';

type BpmnElement = {
  type: string;
  id: string;
  name?: string;
};

const attrOf = (attrs: string, name: string): string | undefined =>
  new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1];

/** 从 XML 里抽出「有 id 的流程节点」 */
const parseElements = (xml: string): BpmnElement[] => {
  const list: BpmnElement[] = [];
  for (const match of xml.matchAll(ELEMENT_RE)) {
    const attrs = match[2];
    const id = attrOf(attrs, 'id');
    if (!id) continue;
    list.push({ type: match[1], id, name: attrOf(attrs, 'name') });
  }
  return list;
};

/** 从 XML 里抽出「连线 id → 两端节点 id」 */
const parseFlows = (
  xml: string,
): Map<string, { source?: string; target?: string }> => {
  const flows = new Map<string, { source?: string; target?: string }>();
  for (const match of xml.matchAll(SEQUENCE_FLOW_RE)) {
    const attrs = match[1];
    const id = attrOf(attrs, 'id');
    if (!id) continue;
    flows.set(id, {
      source: attrOf(attrs, 'sourceRef'),
      target: attrOf(attrs, 'targetRef'),
    });
  }
  return flows;
};

export type ActivityHighlight = {
  /** 当前所在节点（黄底橙边） */
  activeNodeIds: string[];
  /** 已经走过的节点（绿底绿边） */
  completedNodeIds: string[];
  /** 被自动跳过的节点（灰底灰边 + 虚线框） */
  skippedNodeIds: string[];
  /** 挂在跳过节点两端的连线（虚线） */
  skippedFlowIds: string[];
  /** 被拒绝的节点（红底红边）—— 整单结束的那个节点 */
  rejectedNodeIds: string[];
};

/** 跳过：新数据看 status，老数据看处理动作 */
const isSkipped = (act: Runtime.ProcessActivity): boolean =>
  act.status === STATUS_SKIPPED || act.action === ACTION_SKIP;

/** 拒绝：新数据看 status，老数据看处理动作 */
const isRejected = (act: Runtime.ProcessActivity): boolean =>
  act.status === STATUS_REJECTED || act.action === ACTION_REJECT;

/**
 * 解析活动轨迹得出高亮节点。
 *
 * 同一节点可能多行（会签每人一行、驳回后重走），所以先按元素聚合：
 * 只要有一行是「进行中」就标当前节点，否则判断是否全部结束。
 * `status = 2`（已取消）的行不参与上色 —— 那是流程终止 / 撤回留下的残留。
 * 跳过（`status = 3`）单独一组，不能混进「已完成」里上绿色。
 * 拒绝（`status = 4`）也单独一组，上红色。
 * 找不到对应元素的轨迹直接跳过，不影响其余节点上色。
 */
export const resolveActivityHighlight = (
  xml?: string | null,
  activities?: Runtime.ProcessActivity[],
): ActivityHighlight => {
  if (!xml || !activities?.length) {
    return {
      activeNodeIds: [],
      completedNodeIds: [],
      skippedNodeIds: [],
      skippedFlowIds: [],
      rejectedNodeIds: [],
    };
  }

  const elements = parseElements(xml);
  const byId = new Map(elements.map((element) => [element.id, element]));
  const active = new Set<string>();
  const completed = new Set<string>();
  const skipped = new Set<string>();
  const rejected = new Set<string>();

  for (const act of activities) {
    const element =
      (act.actId ? byId.get(act.actId) : undefined) ??
      (act.activityId ? byId.get(act.activityId) : undefined) ??
      elements.find(
        (item) => item.type === act.actType && item.name === act.actName,
      ) ??
      elements.find((item) => item.name === act.actName);
    if (!element) continue;

    // 已取消（流程终止 / 撤回时的残留节点）不上色
    if (act.status === 2) continue;

    // 跳过优先：这些节点没有人工审批，不能算「已完成」
    if (isSkipped(act)) {
      skipped.add(element.id);
      active.delete(element.id);
      completed.delete(element.id);
      rejected.delete(element.id);
      continue;
    }

    // 拒绝：整单在这里结束，单独上红色，不算「已完成」
    if (isRejected(act)) {
      rejected.add(element.id);
      active.delete(element.id);
      completed.delete(element.id);
      skipped.delete(element.id);
      continue;
    }

    // 进行中的优先级最高：会签里只要有人还没处理，这个节点就是「当前」
    const running = act.status === 0 || (!act.status && !act.endTime);
    if (running) {
      active.add(element.id);
      completed.delete(element.id);
      rejected.delete(element.id);
    } else if (!active.has(element.id) && !rejected.has(element.id)) {
      // 被拒绝过的节点不再算「已完成」—— 除非之后重走又完成了一次
      // （驳回后重新审批会插新的一行，那时 rejected 已经被上面的分支清掉了）
      completed.add(element.id);
    }
  }

  // 跳过节点两端的连线也画虚线：这一段是「自动过的」，人工痕迹为 0。
  // 只按 BPMN 拓扑算（sourceRef / targetRef 落在跳过节点上即算），
  // 不看轨迹里有没有 sequenceFlow 行 —— 老实例的轨迹里可能根本没记连线，
  // 那样跳过的节点是虚线框、两端连线却是实线，看着像走过了。
  const skippedFlowIds: string[] = [];
  if (skipped.size > 0) {
    for (const [flowId, flow] of parseFlows(xml)) {
      const touchesSkipped =
        (flow.source !== undefined && skipped.has(flow.source)) ||
        (flow.target !== undefined && skipped.has(flow.target));
      if (touchesSkipped) {
        skippedFlowIds.push(flowId);
      }
    }
  }

  return {
    activeNodeIds: Array.from(active),
    completedNodeIds: Array.from(completed),
    skippedNodeIds: Array.from(skipped),
    skippedFlowIds,
    rejectedNodeIds: Array.from(rejected),
  };
};
