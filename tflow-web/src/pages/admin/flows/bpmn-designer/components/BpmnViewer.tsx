import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';
import type Canvas from 'diagram-js/lib/core/Canvas';
import type ElementRegistry from 'diagram-js/lib/core/ElementRegistry';
import type EventBus from 'diagram-js/lib/core/EventBus';
import type GraphicsFactory from 'diagram-js/lib/core/GraphicsFactory';
import type { ElementLike } from 'diagram-js/lib/model/Types';
import React, { useEffect, useRef } from 'react';
import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';
import { flowableModdle } from '../moddle/flowable';
import { fitViewport } from './fitViewport';
import './BpmnViewer.less';

/** 当前所在节点：黄底 + 橙边 */
const ACTIVE_COLOR = { fill: '#ffd566', stroke: '#ff7722' };
/** 已完成节点：绿底 + 绿边 */
const COMPLETED_COLOR = { fill: '#d4edda', stroke: '#28a745' };
/** 被自动跳过的节点：浅灰底 + 深灰边（框另由 CSS 打虚线） */
const SKIPPED_COLOR = { fill: '#f5f5f5', stroke: '#8c8c8c' };
/** 被拒绝的节点：浅红底 + 红边 —— 整单在这个节点结束 */
const REJECTED_COLOR = { fill: '#fff1f0', stroke: '#cf1322' };
/** 越过的连线（跳过节点两端）：深灰，比「没走到」的浅灰重一点，配 CSS 虚线 */
const SKIPPED_STROKE = '#8c8c8c';
/** 还没走到的连线 */
const PENDING_STROKE = '#bfbfbf';

/**
 * 渲染优先级：必须比 bpmn-js 渲染器（1000）大，才能在形状画出来之前改 attrs。
 * 数字越大越先执行。
 */
const RENDER_PRIORITY = 1500;

/** 节点状态（按 BPMN element id 索引） */
type NodeState = {
  /** 当前所在节点 */
  active: Set<string>;
  /** 已经走过的节点 */
  completed: Set<string>;
  /** 被自动跳过的节点 */
  skipped: Set<string>;
  /** 被拒绝的节点（整单结束处） */
  rejected: Set<string>;
  /** 跳过节点两端的连线 */
  skippedFlows: Set<string>;
};

type BpmnViewerProps = {
  /** BPMN XML；内容变化时重新导入画布 */
  xml?: string;
  /** 导入失败回调（错误信息由调用方展示） */
  onError?: (error: Error) => void;
  /** 当前所在节点 id（BPMN element id，如 userTask 的 id） */
  activeNodeIds?: string[];
  /** 已完成节点 id（BPMN element id） */
  completedNodeIds?: string[];
  /** 被自动跳过的节点 id（虚线框） */
  skippedNodeIds?: string[];
  /** 跳过节点两端的连线 id（虚线） */
  skippedFlowIds?: string[];
  /** 被拒绝的节点 id（红底红边） */
  rejectedNodeIds?: string[];
};

/**
 * 连线是否已经走过。
 *
 * 判定看**两端**：源节点和目标节点都到达过（当前 / 已完成 / 跳过 / 拒绝）才算走过。
 * 只看源节点会把网关出去的所有分支一起点亮 —— 网关本身走过了，但条件不成立的
 * 那条分支并没有执行，仍然应该置灰。
 */
const isConnectionVisited = (element: unknown, state: NodeState): boolean => {
  const { source, target } = element as {
    source?: { id: string };
    target?: { id: string };
  };
  const reached = (id?: string) =>
    id !== undefined &&
    (state.active.has(id) ||
      state.completed.has(id) ||
      state.skipped.has(id) ||
      state.rejected.has(id));
  return reached(source?.id) && reached(target?.id);
};

/**
 * 元素是形状还是连线。
 *
 * bpmn-js 里 `element.type` 是业务类型（`bpmn:UserTask` / `bpmn:SequenceFlow`），
 * 不是 diagram-js 的 `shape` / `connection`，所以只能靠有没有 `waypoints` 判断；
 * label（type='label'）与根元素（type='root'）都不参与打点 / 重画。
 */
const elementKind = (
  element: ElementLike,
): 'shape' | 'connection' | 'other' => {
  const type = element.type as string | undefined;
  if (type === 'label' || type === 'root') return 'other';
  return element.waypoints ? 'connection' : 'shape';
};

/**
 * 按状态打 / 清 marker：
 * - 当前所在节点：`node-active`（CSS 负责橙色虚线边框）
 * - 自动跳过的节点：`node-skipped`（CSS 负责灰色虚线边框）
 * - 被拒绝的节点：`node-rejected`（CSS 负责红色加粗边框）
 * - 还没走到的连线：`flow-pending`（CSS 负责虚线）
 * - 跳过节点两端的连线：`flow-skipped`（CSS 负责虚线）
 */
const applyMarkers = (viewer: NavigatedViewer, state: NodeState) => {
  const canvas = viewer.get<Canvas>('canvas');
  const registry = viewer.get<ElementRegistry>('elementRegistry');

  registry.getAll().forEach((element) => {
    // 连线上的文字是独立元素（type='label'），单独打 marker 让它跟着变灰；
    // 节点名 / 注释不动，只处理 labelTarget 是连线的那种
    if (element.type === 'label') {
      const target = (
        element as unknown as {
          labelTarget?: { type?: string; waypoints?: unknown };
        }
      ).labelTarget;
      // 连线上的文字：labelTarget 是连线（有 waypoints），节点名的 labelTarget 是形状
      const pending =
        target?.waypoints !== undefined && !isConnectionVisited(target, state);
      if (pending) {
        canvas.addMarker(element.id, 'label-pending');
      } else {
        canvas.removeMarker(element.id, 'label-pending');
      }
      return;
    }
    const kind = elementKind(element);
    if (kind === 'other') return;
    if (kind === 'connection') {
      const skipped = state.skippedFlows.has(element.id);
      const visited = isConnectionVisited(element, state);
      if (skipped) {
        canvas.addMarker(element.id, 'flow-skipped');
        canvas.removeMarker(element.id, 'flow-pending');
      } else {
        canvas.removeMarker(element.id, 'flow-skipped');
        if (visited) {
          canvas.removeMarker(element.id, 'flow-pending');
        } else {
          canvas.addMarker(element.id, 'flow-pending');
        }
      }
      return;
    }
    if (state.active.has(element.id)) {
      canvas.addMarker(element.id, 'node-active');
    } else {
      canvas.removeMarker(element.id, 'node-active');
    }
    if (state.skipped.has(element.id)) {
      canvas.addMarker(element.id, 'node-skipped');
    } else {
      canvas.removeMarker(element.id, 'node-skipped');
    }
    if (state.rejected.has(element.id)) {
      canvas.addMarker(element.id, 'node-rejected');
    } else {
      canvas.removeMarker(element.id, 'node-rejected');
    }
  });
};

/**
 * 重画所有元素 —— 状态变了之后调用，让新的颜色生效。
 *
 * 走 `graphicsFactory.update()` 而不是 `canvas.update()`：后者在 diagram-js 15 里不存在。
 * 第一个参数要的是 `shape` / `connection`（不是 `element.type` 的业务类型），
 * label 元素不能单独重画（重画流程只处理 shape / connection），它的文字由所属元素一起渲染。
 */
const redraw = (viewer: NavigatedViewer) => {
  const registry = viewer.get<ElementRegistry>('elementRegistry');
  const graphicsFactory = viewer.get<GraphicsFactory>('graphicsFactory');

  registry.getAll().forEach((element) => {
    const kind = elementKind(element);
    if (kind === 'other') return;
    if (!element.parent) return;
    const gfx = registry.getGraphics(element);
    if (!gfx) return;
    graphicsFactory.update(kind, element, gfx);
  });
};

/**
 * BPMN 只读查看器（bpmn-js NavigatedViewer）。
 *
 * 与设计器（BpmnModeler）共用同一份 flowable moddle 扩展，
 * 保证 flowable:xxx 扩展属性 / 扩展元素能正常解析并渲染。
 *
 * NavigatedViewer 只带渲染 + 鼠标导航（平移、缩放），不带任何建模能力，
 * 画布上的节点与连线不可编辑、不可删除。
 *
 * 节点 / 连线的运行状态（当前节点黄底橙边、已完成节点绿色、被拒绝节点红色、
 * 自动跳过的节点与两端连线灰色虚线、未走到的连线灰色虚线）
 * 通过 `render.shape` / `render.connection` 事件写进 bpmn-js 的 attrs 实现。
 */
const BpmnViewer: React.FC<BpmnViewerProps> = ({
  xml,
  onError,
  activeNodeIds,
  completedNodeIds,
  skippedNodeIds,
  skippedFlowIds,
  rejectedNodeIds,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<NavigatedViewer | null>(null);
  // onError 每次渲染都是新函数，用 ref 兜住，避免因回调变化重复导入
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  /** 节点状态放进 ref：渲染时读它，导入 XML 的 effect 只依赖 xml */
  const stateRef = useRef<NodeState>({
    active: new Set<string>(),
    completed: new Set<string>(),
    skipped: new Set<string>(),
    rejected: new Set<string>(),
    skippedFlows: new Set<string>(),
  });
  stateRef.current = {
    active: new Set(activeNodeIds ?? []),
    completed: new Set(completedNodeIds ?? []),
    skipped: new Set(skippedNodeIds ?? []),
    rejected: new Set(rejectedNodeIds ?? []),
    skippedFlows: new Set(skippedFlowIds ?? []),
  };
  const stateKey = [
    (activeNodeIds ?? []).join(','),
    (completedNodeIds ?? []).join(','),
    (skippedNodeIds ?? []).join(','),
    (skippedFlowIds ?? []).join(','),
    (rejectedNodeIds ?? []).join(','),
  ].join('|');

  // 1. mount 时创建 viewer 并挂上状态渲染的监听，unmount 时销毁
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const viewer = new NavigatedViewer({
      container,
      moddleExtensions: { flowable: flowableModdle },
    });
    viewerRef.current = viewer;

    const eventBus = viewer.get<EventBus>('eventBus');

    // 当前所在节点：黄底橙边；已完成节点：绿底绿边；跳过的节点：灰底灰边；
    // 被拒绝的节点：红底红边（优先级高于「已完成」—— 拒绝也能算离开过节点）
    eventBus.on('render.shape', RENDER_PRIORITY, (_event, context) => {
      const { element, attrs } = context;
      const { active, completed, skipped, rejected } = stateRef.current;
      if (skipped.has(element.id)) {
        attrs.fill = SKIPPED_COLOR.fill;
        attrs.stroke = SKIPPED_COLOR.stroke;
      } else if (rejected.has(element.id)) {
        attrs.fill = REJECTED_COLOR.fill;
        attrs.stroke = REJECTED_COLOR.stroke;
      } else if (active.has(element.id)) {
        attrs.fill = ACTIVE_COLOR.fill;
        attrs.stroke = ACTIVE_COLOR.stroke;
      } else if (completed.has(element.id)) {
        attrs.fill = COMPLETED_COLOR.fill;
        attrs.stroke = COMPLETED_COLOR.stroke;
      }
    });

    // 连线：两端都走过了保持默认色，没走过的分支置灰，跳过节点两端的连线单独一档灰
    eventBus.on('render.connection', RENDER_PRIORITY, (_event, context) => {
      const { element, attrs } = context;
      if (stateRef.current.skippedFlows.has(element.id)) {
        attrs.stroke = SKIPPED_STROKE;
      } else if (!isConnectionVisited(element, stateRef.current)) {
        attrs.stroke = PENDING_STROKE;
      }
    });

    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, []);

  // 2. XML 变化时重新导入并自适应画布
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !xml) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const { warnings } = await viewer.importXML(xml);
        if (cancelled) return;
        if (warnings?.length) {
          console.warn('[BpmnViewer] import warnings:', warnings);
        }
        const canvas = viewer.get<Canvas>('canvas');
        // 容器尺寸可能还没稳定（Drawer 动画），fitViewport 内部会先 resized 一次；
        // 它和设计器的「适应画布」同一套逻辑，小图也会放大，不会只是原地不动
        fitViewport(canvas);
        // 导入时已经按当前状态上过色，这里只补 marker（虚线边框 / 虚线连线）
        applyMarkers(viewer, stateRef.current);
      } catch (e) {
        if (cancelled) return;
        console.error('[BpmnViewer] import failed:', e);
        onErrorRef.current?.(e instanceof Error ? e : new Error(String(e)));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [xml]);

  // 3. 节点状态变化时重新上色
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    applyMarkers(viewer, stateRef.current);
    redraw(viewer);
  }, [stateKey]);

  return <div ref={containerRef} className="h-full w-full overflow-hidden" />;
};

export default BpmnViewer;
