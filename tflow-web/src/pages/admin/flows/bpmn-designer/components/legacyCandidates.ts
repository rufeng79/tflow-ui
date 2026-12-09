import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import { listAllPositions } from '@/services/system/positions';
import type { BpmnServiceMap } from '../types';

/** 与 PropertiesPanel 保持一致：候选职务 / 候选职级都写在 candidateGroups 上 */
const CANDIDATE_GROUPS_PROP = 'flowable:candidateGroups';
/** 扩展元素：候选来源类型（position = 候选职务） */
const CANDIDATE_GROUP_TYPE = 'flowable:CandidateGroupType';
/** 候选职务的来源标记 */
const POSITION_TYPE = 'position';

/** 纯数字才当职务 id，老流程存的是 posCode（如 hr_supervisor） */
const isPositionId = (value: string): boolean => /^\d+$/.test(value);

/** 读节点上的候选来源类型（扩展元素） */
const readGroupType = (businessObject: any): string | undefined => {
  const values: any[] = businessObject?.extensionElements?.values ?? [];
  return values.find((item: any) => item.$type === CANDIDATE_GROUP_TYPE)?.value;
};

/**
 * 把画布上残留的「职务编码」候选换成「职务 ID」。
 *
 * 候选职务以前往 `flowable:candidateGroups` 里写 posCode，后来改成写 position.id：
 * 后端解析候选、拼 `biz_task_candidate.candidate_code`（{@code 组织id:标识}）都用 id，
 * 老 XML 里的编码在新逻辑下解析不出人（任务会被当成「找不到处理人」跳过）。
 *
 * 所以打开草稿 / 导入 XML 时统一洗一遍，保存和发布出去的就都是 id。
 * 编码在职务字典里查不到（职务已被删）时原样保留，属性面板会提示重新选择。
 *
 * @returns 改写过的节点数
 */
export const migrateLegacyPositionCandidates = (
  modeler: Modeler<BpmnServiceMap>,
  idByCode: Map<string, string>,
): number => {
  if (idByCode.size === 0) {
    return 0;
  }
  const modeling = modeler.get('modeling');

  return modeler
    .get('elementRegistry')
    .filter((element) => element.type === 'bpmn:UserTask')
    .reduce((count, element) => {
      const businessObject: any = element.businessObject;
      // 只处理「候选职务」：候选用户 / 职级 / 历史角色不动
      if (readGroupType(businessObject) !== POSITION_TYPE) {
        return count;
      }
      const raw = businessObject.get(CANDIDATE_GROUPS_PROP) as
        | string
        | undefined;
      if (!raw) {
        return count;
      }

      let migrated = false;
      const next = raw.split(',').map((item) => {
        const value = item.trim();
        if (!value || isPositionId(value)) {
          return value;
        }
        const id = idByCode.get(value);
        if (!id) {
          return value;
        }
        migrated = true;
        return id;
      });
      if (!migrated) {
        return count;
      }

      // registry 里是 ElementLike，updateProperties 要 bpmn-js 的 Element
      modeling.updateProperties(element as unknown as Element, {
        [CANDIDATE_GROUPS_PROP]: next.filter(Boolean).join(','),
      });
      return count + 1;
    }, 0);
};

/**
 * 拉职务字典后洗一遍画布（设计器打开草稿 / 导入 XML 时调用）。
 *
 * 拿不到字典（接口失败）就跳过，不阻塞打开流程。
 */
export const migrateLegacyPositionCandidatesFromServer = async (
  modeler: Modeler<BpmnServiceMap>,
): Promise<number> => {
  try {
    const res = await listAllPositions();
    const idByCode = new Map(
      (res?.data ?? []).map((p) => [p.posCode, String(p.id)]),
    );
    const count = migrateLegacyPositionCandidates(modeler, idByCode);
    if (count > 0) {
      console.info(`[bpmn] 已把 ${count} 个节点的候选职务编码换成职务 id`);
    }
    return count;
  } catch (e) {
    console.log(e);
    return 0;
  }
};
