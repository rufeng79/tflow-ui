import React from 'react';

/** 树节点（部门 / 职务统一成这个结构，方便复用过滤逻辑） */
export type TreeItem = {
  id: number;
  name: string;
  /** 编码，展示在名称后面，便于区分同名节点 */
  code?: string;
  /** 只作层级容器、不能勾选（如公司 / 子公司） */
  disabled?: boolean;
  children: TreeItem[];
};

/** antd Tree 需要的树结构 */
export type TreeNodeData = {
  key: number;
  title: React.ReactNode;
  disabled?: boolean;
  children?: TreeNodeData[];
};

/** 树结构 → antd Tree 的 treeData */
export const toTreeData = (items: TreeItem[]): TreeNodeData[] =>
  items.map((item) => ({
    key: item.id,
    title: item.code ? (
      <span>
        {item.name}
        <span className="ml-1 text-xs text-gray-400">{item.code}</span>
      </span>
    ) : (
      item.name
    ),
    disabled: item.disabled,
    children: item.children.length ? toTreeData(item.children) : undefined,
  }));

/** 收集树中所有节点 id */
export const allIds = (items: TreeItem[]): number[] =>
  items.flatMap((item) => [item.id, ...allIds(item.children)]);

/** 按关键字过滤树：命中节点及其祖先保留（名称、编码都参与匹配） */
export const filterItems = (items: TreeItem[], keyword: string): TreeItem[] => {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return items;
  return items
    .map((item) => {
      const children = filterItems(item.children, kw);
      const hit =
        item.name.toLowerCase().includes(kw) ||
        (item.code ?? '').toLowerCase().includes(kw);
      if (!hit && children.length === 0) return null;
      return { ...item, children };
    })
    .filter(Boolean) as TreeItem[];
};

/** 找出过滤后需要展开的节点 id（命中节点的祖先） */
export const collectMatchedIds = (
  items: TreeItem[],
  keyword: string,
): number[] => {
  const kw = keyword.trim().toLowerCase();
  const ids: number[] = [];
  const walk = (list: TreeItem[]): boolean => {
    let matched = false;
    for (const item of list) {
      const childMatched = walk(item.children);
      const selfMatched =
        item.name.toLowerCase().includes(kw) ||
        (item.code ?? '').toLowerCase().includes(kw);
      if (childMatched) ids.push(item.id);
      if (selfMatched || childMatched) matched = true;
    }
    return matched;
  };
  walk(items);
  return ids;
};
