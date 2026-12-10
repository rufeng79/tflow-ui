import type {
  PopupMenuEntries,
  PopupMenuTarget,
} from 'bpmn-js/lib/features/popup-menu/ReplaceMenuProvider';
import ReplaceMenuProvider from 'bpmn-js/lib/features/popup-menu/ReplaceMenuProvider';
import { pick } from 'min-dash';

export const ALLOW_REPLACE_ITEMS = [
  'replace-with-none-end',
  'replace-with-none-start',
  'replace-with-service-task',
  'replace-with-user-task',
  // 网关互转：并行 ↔ 排他（bpmn-js 自带 differentType 过滤，当前类型不会出现）
  'replace-with-exclusive-gateway',
  'replace-with-parallel-gateway',
];

export default class CustomReplaceMenuProvider extends (ReplaceMenuProvider as any) {
  getPopupMenuEntries(target: PopupMenuTarget): PopupMenuEntries {
    const entries = super.getPopupMenuEntries(target);

    return pick(entries, ALLOW_REPLACE_ITEMS);
  }
}

CustomReplaceMenuProvider.$inject = [
  'bpmnFactory',
  'popupMenu',
  'modeling',
  'moddle',
  'bpmnReplace',
  'rules',
  'translate',
  'moddleCopy',
];
