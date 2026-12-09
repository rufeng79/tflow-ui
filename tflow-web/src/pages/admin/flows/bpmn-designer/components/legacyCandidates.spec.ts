import type Modeler from 'bpmn-js/lib/Modeler';
import { describe, expect, it, vi } from 'vitest';
import { migrateLegacyPositionCandidates } from './legacyCandidates';

// 这个用例只测纯函数，别真的去请求职务字典
vi.mock('@/services/system/positions', () => ({
  listAllPositions: () => Promise.resolve({ data: [] }),
}));

/** 造一个够用的 UserTask：能读扩展元素，能读 / 写 candidateGroups */
const userTask = (groups?: string, groupType?: string) => {
  const businessObject = {
    'flowable:candidateGroups': groups,
    get(key: string) {
      return (this as Record<string, unknown>)[key];
    },
    extensionElements: {
      values: groupType
        ? [{ $type: 'flowable:CandidateGroupType', value: groupType }]
        : [],
    },
  };
  return { type: 'bpmn:UserTask', businessObject };
};

const createModeler = (elements: ReturnType<typeof userTask>[]) => {
  const updateProperties = vi.fn();
  const modeler = {
    get: (name: string) =>
      name === 'modeling' ? { updateProperties } : elements,
  } as unknown as Modeler<any>;
  return { modeler, updateProperties };
};

describe('migrateLegacyPositionCandidates', () => {
  const idByCode = new Map([
    ['hr_supervisor', '7'],
    ['hr_staff', '9'],
  ]);

  it('把候选职务里的编码换成 id', () => {
    const { modeler, updateProperties } = createModeler([
      userTask('hr_supervisor,hr_staff', 'position'),
    ]);

    expect(migrateLegacyPositionCandidates(modeler, idByCode)).toBe(1);
    expect(updateProperties).toHaveBeenCalledWith(expect.anything(), {
      'flowable:candidateGroups': '7,9',
    });
  });

  it('已经是 id 的不动，也不触发写回', () => {
    const { modeler, updateProperties } = createModeler([
      userTask('7,9', 'position'),
    ]);

    expect(migrateLegacyPositionCandidates(modeler, idByCode)).toBe(0);
    expect(updateProperties).not.toHaveBeenCalled();
  });

  it('只处理候选职务：候选职级 / 历史角色的编码不动', () => {
    const { modeler, updateProperties } = createModeler([
      userTask('hr_supervisor', 'level'),
      userTask('hr_supervisor'),
    ]);

    expect(migrateLegacyPositionCandidates(modeler, idByCode)).toBe(0);
    expect(updateProperties).not.toHaveBeenCalled();
  });

  it('字典里查不到的编码原样保留，交给属性面板提示重新选择', () => {
    const { modeler, updateProperties } = createModeler([
      userTask('deleted_position', 'position'),
    ]);

    expect(migrateLegacyPositionCandidates(modeler, idByCode)).toBe(0);
    expect(updateProperties).not.toHaveBeenCalled();
  });

  it('混合值：能换的换掉，换不了的保留', () => {
    const { modeler, updateProperties } = createModeler([
      userTask('deleted_position, hr_staff ,8', 'position'),
    ]);

    expect(migrateLegacyPositionCandidates(modeler, idByCode)).toBe(1);
    expect(updateProperties).toHaveBeenCalledWith(expect.anything(), {
      'flowable:candidateGroups': 'deleted_position,9,8',
    });
  });
});
