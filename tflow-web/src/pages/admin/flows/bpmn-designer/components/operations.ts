/** 自定义审核按钮定义 */
export type OperationDef = {
  /** 按钮编码：提交给后端的 action */
  code: string;
  /** 按钮显示名 */
  name: string;
  /** 按钮样式 */
  buttonType: string;
  /** 图标名（可选，从系统目录带过来） */
  icon?: string;
};

/** 系统操作目录里的一项（GET /bpm/runtime/operations 返回的结构） */
export type OperationCatalogItem = {
  label: string;
  value: string;
  buttonType?: string;
  icon?: string;
};

/**
 * 审核按钮只支持自定义一种：节点上写逗号分隔的 code 集合（`flowable:operations`），
 * 并在扩展元素里给出每个按钮的定义。没有配置就不写任何属性 / 定义，节点没有操作按钮。
 */
export const OPERATIONS_PROP = 'flowable:operations';
/**
 * 扩展元素：审核按钮定义
 * <flowable:operation code="cc" name="抄送" buttonType="default" />
 */
export const OPERATION_TYPE = 'flowable:Operation';

/** 老流程只写了编码、没有按钮定义时的兜底文案 */
const OPERATION_FALLBACKS: Record<string, Omit<OperationDef, 'code'>> = {
  pass: { name: '通过', buttonType: 'primary', icon: 'CheckCircleOutlined' },
  reject: { name: '拒绝', buttonType: 'danger', icon: 'CloseCircleOutlined' },
};

/** 把只有编码没有定义的老数据补成可展示的按钮定义 */
export const definitionsOfCodes = (codes: string[]): OperationDef[] =>
  codes.map((code) => {
    const fallback = OPERATION_FALLBACKS[code];
    return {
      code,
      name: fallback?.name ?? code,
      buttonType: fallback?.buttonType ?? 'default',
      icon: fallback?.icon,
    };
  });

/** 读取节点上的审核按钮定义 */
export const readOperationDefinitions = (
  businessObject: any,
): OperationDef[] => {
  const values: any[] = businessObject?.extensionElements?.values ?? [];
  return values
    .filter((item: any) => item.$type === OPERATION_TYPE)
    .map((item: any) => ({
      code: item.get('code') ?? '',
      name: item.get('name') ?? '',
      buttonType: item.get('buttonType') ?? 'default',
      icon: item.get('icon') ?? undefined,
    }));
};

/** 读取节点上的操作编码集合（`flowable:operations`，逗号分隔） */
export const readOperationCodes = (businessObject: any): string[] =>
  String(businessObject?.get?.(OPERATIONS_PROP) ?? '')
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);
