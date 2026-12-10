import { ProFormTreeSelect } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Tag, TreeSelect } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { listDeptTree } from '@/services/system/depts';
import { toDeptTreeOptions } from './utils';

/**
 * 数据权限范围 —— 与后端 `DataScopeType` 一一对应，从上到下逐级收窄。
 *
 * 这里只负责「取值 / 文案 / 展示」，范围怎么落到查询条件由业务侧自己实现。
 */
export const DATA_SCOPE_VALUES = [
  'COMPANY',
  'SUBSIDIARY',
  'TOP_DEPT',
  'DEPT',
  'SELF',
] as const;

export type DataScopeValue = (typeof DATA_SCOPE_VALUES)[number];

/** 默认范围 —— 与后端列默认值一致（仅本人） */
export const DATA_SCOPE_DEFAULT: DataScopeValue = 'SELF';

const LABELS: Record<DataScopeValue, [string, string]> = {
  COMPANY: ['pages.system.dataScope.company', '本公司'],
  SUBSIDIARY: ['pages.system.dataScope.subsidiary', '本子公司'],
  TOP_DEPT: ['pages.system.dataScope.topDept', '顶级部门'],
  DEPT: ['pages.system.dataScope.dept', '本部门'],
  SELF: ['pages.system.dataScope.self', '仅本人'],
};

/** 范围下拉选项 */
export function useDataScopeOptions() {
  const intl = useIntl();
  return useMemo(
    () =>
      DATA_SCOPE_VALUES.map((value) => ({
        value,
        label: intl.formatMessage({
          id: LABELS[value][0],
          defaultMessage: LABELS[value][1],
        }),
      })),
    [intl],
  );
}

/** 部门树：下拉选项 + id → 名称（给范围标签做悬浮提示） */
export function useDeptTree(enabled = true) {
  const [nodes, setNodes] = useState<Sys.DeptNode[]>([]);

  useEffect(() => {
    if (!enabled) return;
    listDeptTree().then((res) => setNodes(res?.data ?? []));
  }, [enabled]);

  const options = useMemo(() => toDeptTreeOptions(nodes), [nodes]);

  const nameById = useMemo(() => {
    const map = new Map<number, string>();
    const walk = (list: Sys.DeptNode[]) => {
      for (const node of list) {
        map.set(node.id, node.deptName);
        if (node.children?.length) walk(node.children);
      }
    };
    walk(nodes);
    return map;
  }, [nodes]);

  return { options, nameById };
}

type TagProps = {
  /** 历史数据 / 不覆盖时可能为空 */
  scope?: string | null;
  deptIds?: number[];
  nameById?: Map<number, string>;
};

/** 范围标签：额外限定了部门时，后面带数量并悬停看具体部门 */
export const DataScopeTag = ({ scope, deptIds, nameById }: TagProps) => {
  const intl = useIntl();

  if (!scope) {
    return <Tag>-</Tag>;
  }

  const key = (DATA_SCOPE_VALUES as readonly string[]).includes(scope)
    ? (scope as DataScopeValue)
    : null;

  if (!key) {
    return <Tag color="red">{scope}</Tag>;
  }

  const label = intl.formatMessage({
    id: LABELS[key][0],
    defaultMessage: LABELS[key][1],
  });

  const ids = deptIds ?? [];
  if (ids.length === 0) {
    return <Tag color="blue">{label}</Tag>;
  }

  const names = ids.map((id) => nameById?.get(id) ?? String(id));
  return (
    <Tag color="blue" title={names.join('、')}>
      {`${label}（${ids.length}）`}
    </Tag>
  );
};

/**
 * 部门选择项 —— 选填。填了就在所选范围上再限定到这些部门。
 */
export const ScopeDeptField = ({ deptOptions }: { deptOptions: any[] }) => {
  const intl = useIntl();
  return (
    <ProFormTreeSelect
      name="dataScopeDeptIds"
      label={intl.formatMessage({
        id: 'pages.system.dataScope.depts',
        defaultMessage: '部门（选填）',
      })}
      fieldProps={{
        treeData: deptOptions,
        multiple: true,
        treeCheckable: true,
        showCheckedStrategy: TreeSelect.SHOW_ALL,
        treeDefaultExpandAll: true,
      }}
      extra={intl.formatMessage({
        id: 'pages.system.dataScope.deptsHint',
        defaultMessage: '不填表示不限部门',
      })}
    />
  );
};
