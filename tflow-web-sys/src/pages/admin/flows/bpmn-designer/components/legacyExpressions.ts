import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import type { BpmnServiceMap } from '../types';
import {
  buildCollectionExpression,
  buildCompletionCondition,
  buildDirectorExpression,
  buildVariableExpression,
  EXPRESSION_TYPE_COLLECTION,
  EXPRESSION_TYPE_COMPLETION,
  parseExpressionEnvelope,
} from './expressions';

/** 与 PropertiesPanel 保持一致的属性名 */
const ASSIGNEE_PROP = 'flowable:assignee';
const CANDIDATE_USERS_PROP = 'flowable:candidateUsers';
const CANDIDATE_GROUPS_PROP = 'flowable:candidateGroups';
const MULTI_INSTANCE_TYPE = 'bpmn:MultiInstanceLoopCharacteristics';

// biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
const LEGACY_VARIABLE = '${approver}';
// biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
const LEGACY_DIRECTOR = '${flowUtils.director(applyUserId)}';
const LEGACY_COLLECTION = /^\$\{flowUtils\.strToList\('(.*)'\)\}$/;

/** 老的直接表达式 → 通过比例；不是会签完成条件返回 undefined */
const legacyCompletionPercentage = (condition?: string): number | undefined => {
  const text = condition ?? '';
  if (/nrOfCompletedInstances\s*==\s*nrOfInstances/.test(text)) {
    return 100;
  }
  const matched =
    /nrOfCompletedInstances\s*\/\s*nrOfInstances\s*>=\s*([\d.]+)/.exec(text);
  if (!matched) return undefined;
  const percentage = Math.round(Number(matched[1]) * 100);
  return percentage >= 1 && percentage <= 100 ? percentage : undefined;
};

/**
 * 把老 XML 里手写的 UEL 换成 JSON 信封。
 *
 * 设计器以前直接写 `${flowUtils.director(...)}`、`${approver}`、
 * `${flowUtils.strToList(...)}` 和会签完成条件表达式；后端现在只接受信封，
 * 打开草稿 / 导入 XML 时统一洗一遍，否则保存会被安全校验拦下。
 *
 * @returns 改写过的节点数
 */
export const migrateLegacyExpressions = (
  modeler: Modeler<BpmnServiceMap>,
): number => {
  const modeling = modeler.get('modeling');
  const bpmnFactory = modeler.get('bpmnFactory');

  return modeler
    .get('elementRegistry')
    .filter((element) => element.type === 'bpmn:UserTask')
    .reduce((count, element) => {
      const businessObject: any = element.businessObject;
      const props: Record<string, unknown> = {};

      const assignee = businessObject.get(ASSIGNEE_PROP) as string | undefined;
      if (assignee === LEGACY_DIRECTOR) {
        props[ASSIGNEE_PROP] = buildDirectorExpression();
      } else if (assignee === LEGACY_VARIABLE) {
        props[ASSIGNEE_PROP] = buildVariableExpression('approver');
      }

      for (const prop of [CANDIDATE_USERS_PROP, CANDIDATE_GROUPS_PROP]) {
        const value = businessObject.get(prop) as string | undefined;
        if (value === LEGACY_VARIABLE) {
          props[prop] = buildVariableExpression('approver');
        }
      }

      const multi = businessObject.get('loopCharacteristics');
      if (multi?.$type === MULTI_INSTANCE_TYPE) {
        const multiProps: Record<string, unknown> = {};
        const collection = multi.get('flowable:collection') as
          | string
          | undefined;
        const collectionEnvelope = parseExpressionEnvelope(collection);
        if (collectionEnvelope?.expressionType !== EXPRESSION_TYPE_COLLECTION) {
          const matched = LEGACY_COLLECTION.exec(collection ?? '');
          const codes = matched ? matched[1].replace(/\\(.)/g, '$1') : '';
          const next = buildCollectionExpression(codes);
          if (next) multiProps['flowable:collection'] = next;
        }

        const completion = multi.get('completionCondition')?.body as
          | string
          | undefined;
        const completionEnvelope = parseExpressionEnvelope(completion);
        if (completionEnvelope?.expressionType !== EXPRESSION_TYPE_COMPLETION) {
          const percentage = legacyCompletionPercentage(completion);
          if (percentage !== undefined) {
            multiProps.completionCondition = bpmnFactory.create(
              'bpmn:Expression',
              {
                body: buildCompletionCondition(percentage),
              },
            );
          }
        }

        if (Object.keys(multiProps).length) {
          modeling.updateProperties(multi as unknown as Element, multiProps);
        }
      }

      if (!Object.keys(props).length) {
        return count;
      }
      modeling.updateProperties(element as unknown as Element, props);
      return count + 1;
    }, 0);
};
