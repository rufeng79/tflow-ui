import dayjs from 'dayjs';

/** 按本地时区格式化时间 */
export const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm:ss');
};

/**
 * 收集某个部门及其所有下级部门的 id。
 * 编辑部门时用来把「自己 + 下级」从上级部门下拉里剔除，避免形成环。
 */
export const collectDeptIds = (
  nodes: Sys.DeptNode[],
  targetId: number,
): Set<number> => {
  const ids = new Set<number>();
  const walk = (list: Sys.DeptNode[]) => {
    for (const n of list) {
      if (n.id === targetId) {
        ids.add(n.id);
        walk(n.children ?? []);
        return true;
      }
      if (walk(n.children ?? [])) return true;
    }
    return false;
  };
  walk(nodes);
  return ids;
};

/** 从部门树中剔除指定 id 及其子树 */
export const excludeDeptSubtree = (
  nodes: Sys.DeptNode[],
  excludeIds: Set<number>,
): Sys.DeptNode[] =>
  nodes
    .filter((n) => !excludeIds.has(n.id))
    .map((n) => ({
      ...n,
      children: excludeDeptSubtree(n.children ?? [], excludeIds),
    }));

/** 部门树 → ProFormTreeSelect 需要的扁平/树形选项（label 带完整路径） */
export const toDeptTreeOptions = (
  nodes: Sys.DeptNode[],
  parentPath = '',
): { value: number; label: string; children?: any[] }[] =>
  nodes.map((n) => {
    const label = parentPath ? `${parentPath} / ${n.deptName}` : n.deptName;
    const children = toDeptTreeOptions(n.children ?? [], label);
    return children.length > 0
      ? { value: n.id, label, children }
      : { value: n.id, label };
  });

/**
 * 权限列表 → 权限树（按 parentId 挂载，sort 越小越靠前）。
 * 叶子节点不保留 children 字段：antd 表格遇到空数组会把它渲染成可展开节点。
 */
export const buildPermissionTree = (
  rows: Sys.Permission[],
): Sys.PermissionNode[] => {
  const byId = new Map<number, Sys.PermissionNode>();
  rows.forEach((r) => {
    byId.set(r.id, { ...r });
  });
  const childrenOf = new Map<number, Sys.PermissionNode[]>();
  const roots: Sys.PermissionNode[] = [];
  byId.forEach((node) => {
    const parentId = node.parentId;
    if (!parentId || !byId.has(parentId)) {
      roots.push(node);
    } else {
      const list = childrenOf.get(parentId) ?? [];
      list.push(node);
      childrenOf.set(parentId, list);
    }
  });
  const sortRec = (list: Sys.PermissionNode[]) => {
    list.sort((a, b) => a.sort - b.sort || a.id - b.id);
  };
  const attach = (node: Sys.PermissionNode): Sys.PermissionNode => {
    const children = childrenOf.get(node.id);
    if (!children?.length) return node;
    sortRec(children);
    return { ...node, children: children.map(attach) };
  };
  sortRec(roots);
  return roots.map(attach);
};

/** 权限树 → ProFormTreeSelect 的树形选项（label 带权限标识） */
export const toPermissionTreeOptions = (
  nodes: Sys.PermissionNode[],
): { value: number; label: string; children?: any[] }[] =>
  nodes.map((n) => {
    const children = toPermissionTreeOptions(n.children ?? []);
    const label = `${n.permName}（${n.permCode}）`;
    return children.length > 0
      ? { value: n.id, label, children }
      : { value: n.id, label };
  });

/**
 * 收集某个权限及其所有下级权限的 id。
 * 编辑权限时用来把「自己 + 下级」从上级权限下拉里剔除，避免形成环。
 */
export const collectPermissionIds = (
  nodes: Sys.PermissionNode[],
  targetId: number,
): Set<number> => {
  const ids = new Set<number>();
  const collect = (node: Sys.PermissionNode) => {
    ids.add(node.id);
    (node.children ?? []).forEach(collect);
  };
  const find = (list: Sys.PermissionNode[]): boolean => {
    for (const n of list) {
      if (n.id === targetId) {
        collect(n);
        return true;
      }
      if (find(n.children ?? [])) return true;
    }
    return false;
  };
  find(nodes);
  return ids;
};

/** 从权限树中剔除指定 id 及其子树 */
export const excludePermissionSubtree = (
  nodes: Sys.PermissionNode[],
  excludeIds: Set<number>,
): Sys.PermissionNode[] =>
  nodes
    .filter((n) => !excludeIds.has(n.id))
    .map((n) => {
      const children = excludePermissionSubtree(n.children ?? [], excludeIds);
      const next = { ...n };
      delete next.children;
      if (children.length > 0) next.children = children;
      return next;
    });

/** 权限树的搜索条件：菜单名称 / 权限标识，两个条件之间是「与」关系 */
export type PermissionSearch = {
  permName?: string;
  permCode?: string;
};

/** 搜索条件转小写关键字，空串表示该条件不参与过滤 */
const toKeyword = (value?: string): string => value?.trim().toLowerCase() ?? '';

/**
 * 节点是否命中搜索条件。
 * 菜单名称只匹配名称，权限标识只匹配标识；两个条件都填时要求同时满足。
 */
const matchPermission = (
  node: Sys.PermissionNode,
  name: string,
  code: string,
): boolean => {
  if (name && !node.permName.toLowerCase().includes(name)) return false;
  if (code && !node.permCode.toLowerCase().includes(code)) return false;
  return true;
};

/**
 * 在权限树里按条件过滤：命中节点及其祖先保留。
 * 用于「菜单名称」「权限标识」搜索框。
 */
export const filterPermissionTree = (
  nodes: Sys.PermissionNode[],
  search: PermissionSearch,
): Sys.PermissionNode[] => {
  const name = toKeyword(search.permName);
  const code = toKeyword(search.permCode);
  if (!name && !code) return nodes;
  const walk = (list: Sys.PermissionNode[]): Sys.PermissionNode[] =>
    list
      .map((n) => {
        const children = walk(n.children ?? []);
        const hit = matchPermission(n, name, code);
        if (!hit && children.length === 0) return null;
        const next = { ...n };
        delete next.children;
        if (children.length > 0) next.children = children;
        return next;
      })
      .filter(Boolean) as Sys.PermissionNode[];
  return walk(nodes);
};

/**
 * 找出过滤后需要展开的节点 id（命中节点的祖先）。
 * 树默认折叠，搜索命中的是子菜单/接口时，不展开父节点就看不到结果。
 */
export const collectMatchedAncestorIds = (
  nodes: Sys.PermissionNode[],
  search: PermissionSearch,
): number[] => {
  const name = toKeyword(search.permName);
  const code = toKeyword(search.permCode);
  const ids: number[] = [];
  const walk = (list: Sys.PermissionNode[]): boolean => {
    let matched = false;
    for (const n of list) {
      const childMatched = walk(n.children ?? []);
      const selfMatched = matchPermission(n, name, code);
      if (childMatched) ids.push(n.id);
      if (selfMatched || childMatched) matched = true;
    }
    return matched;
  };
  walk(nodes);
  return ids;
};
