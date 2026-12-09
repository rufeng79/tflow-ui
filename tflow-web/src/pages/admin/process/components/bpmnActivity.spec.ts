import { describe, expect, it } from 'vitest';
import { resolveActivityHighlight } from './bpmnActivity';

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL">
  <bpmn:process id="leave" isExecutable="true">
    <bpmn:startEvent id="start" name="开始" />
    <bpmn:userTask id="t1" name="直接主管" />
    <bpmn:userTask id="t2" name="子公司 HR" />
    <bpmn:userTask id="t3" name="总公司 HR" />
    <bpmn:sequenceFlow id="f1" sourceRef="start" targetRef="t1" />
    <bpmn:sequenceFlow id="f2" sourceRef="t1" targetRef="t2" />
    <bpmn:sequenceFlow id="f3" sourceRef="t2" targetRef="t3" />
  </bpmn:process>
</bpmn:definitions>`;

const act = (
  actId: string,
  actType: string,
  status: number,
  extra: Partial<Runtime.ProcessActivity> = {},
): Runtime.ProcessActivity => ({
  actId,
  activityId: actId,
  actType,
  status,
  startTime: '2026-11-25T14:29:15+08:00',
  endTime: status === 0 ? null : '2026-11-25T14:29:15+08:00',
  ...extra,
});

const baseActivities: Runtime.ProcessActivity[] = [
  act('start', 'startEvent', 1),
  act('f1', 'sequenceFlow', 1),
  act('t1', 'userTask', 1),
  act('f2', 'sequenceFlow', 1),
  act('t2', 'userTask', 3),
  act('f3', 'sequenceFlow', 1),
  act('t3', 'userTask', 0),
];

describe('resolveActivityHighlight', () => {
  it('跳过的节点单独一组，不算已完成', () => {
    const result = resolveActivityHighlight(XML, baseActivities);

    expect(result.skippedNodeIds).toEqual(['t2']);
    expect(result.completedNodeIds).toEqual(['start', 't1']);
    expect(result.activeNodeIds).toEqual(['t3']);
  });

  it('跳过节点两端的连线归入 skippedFlowIds', () => {
    const result = resolveActivityHighlight(XML, baseActivities);

    // f2 = 进入跳过的节点，f3 = 从跳过的节点出去
    expect(result.skippedFlowIds).toEqual(['f2', 'f3']);
  });

  it('轨迹里没记连线时，仍按拓扑把跳过节点两端的连线标成跳过', () => {
    // 老实例 / 跳节点时 biz_activity 里可能只有节点行，没有 sequenceFlow 行
    const withoutFlows = baseActivities.filter(
      (item) => item.actType !== 'sequenceFlow',
    );

    const result = resolveActivityHighlight(XML, withoutFlows);

    expect(result.skippedNodeIds).toEqual(['t2']);
    expect(result.skippedFlowIds).toEqual(['f2', 'f3']);
  });

  it('老数据（status 还是 1）按 action=skip 识别成跳过', () => {
    const legacy = baseActivities.map((item) =>
      item.actId === 't2' ? { ...item, status: 1, action: 'skip' } : item,
    );

    const result = resolveActivityHighlight(XML, legacy);

    expect(result.skippedNodeIds).toEqual(['t2']);
    expect(result.completedNodeIds).not.toContain('t2');
  });

  it('没有跳过节点时 skippedFlowIds 为空', () => {
    const normal = baseActivities.map((item) =>
      item.actId === 't2' ? { ...item, status: 1 } : item,
    );

    const result = resolveActivityHighlight(XML, normal);

    expect(result.skippedNodeIds).toEqual([]);
    expect(result.skippedFlowIds).toEqual([]);
  });

  it('被拒绝的节点单独一组，不算已完成', () => {
    const rejected = baseActivities.map((item) =>
      item.actId === 't3'
        ? {
            ...item,
            status: 4,
            action: 'reject',
            endTime: '2026-11-25T15:00:00+08:00',
          }
        : item,
    );

    const result = resolveActivityHighlight(XML, rejected);

    expect(result.rejectedNodeIds).toEqual(['t3']);
    expect(result.completedNodeIds).not.toContain('t3');
    expect(result.activeNodeIds).toEqual([]);
    // 拒绝不影响其它节点的上色
    expect(result.completedNodeIds).toEqual(['start', 't1']);
  });

  it('老数据（没有 status=4）按 action=reject 识别成已拒绝', () => {
    const legacy = baseActivities.map((item) =>
      item.actId === 't3' ? { ...item, status: 1, action: 'reject' } : item,
    );

    const result = resolveActivityHighlight(XML, legacy);

    expect(result.rejectedNodeIds).toEqual(['t3']);
    expect(result.completedNodeIds).not.toContain('t3');
  });

  it('驳回（action=return）的节点仍算已完成，不上红色', () => {
    const returned = baseActivities.map((item) =>
      item.actId === 't1' ? { ...item, status: 1, action: 'return' } : item,
    );

    const result = resolveActivityHighlight(XML, returned);

    expect(result.rejectedNodeIds).toEqual([]);
    expect(result.completedNodeIds).toContain('t1');
  });
});
