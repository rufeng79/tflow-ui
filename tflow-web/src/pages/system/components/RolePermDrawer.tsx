import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExpandAltOutlined,
  ShrinkOutlined,
} from '@ant-design/icons';
// 直接引子路径，避免把 pro-editor 的整个 barrel 拉进类型检查（react-markdown 的类型不过 tsc）
import ContextMenu from '@ant-design/pro-editor/es/ContextMenu';
import { useIntl } from '@umijs/max';
import { App, Button, Drawer, Select, Spin, Tag, Tree } from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { listAllClients } from '@/services/client/clients';
import { listAllPermissions } from '@/services/system/permissions';
import { listRolePerms, saveRolePerms } from '@/services/system/relations';
import { buildPermissionTree, collectPermissionIds } from '../utils';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 目标角色 */
  role: Sys.Role | undefined;
};

/** antd Tree 需要的树结构 */
type TreeNodeData = {
  key: number;
  title: React.ReactNode;
  children?: TreeNodeData[];
  /** 节点 id 落到行 DOM 上，右键时用来判断点在哪个节点上 */
  'data-perm-node': number;
};

const permTypeColor: Record<string, string> = {
  menu: 'blue',
  api: 'orange',
  button: 'green',
  data: 'gold',
};

/** 收集权限树中所有节点的 id */
const allPermissionIds = (nodes: Sys.PermissionNode[]): number[] =>
  nodes.flatMap((n) => [n.id, ...allPermissionIds(n.children ?? [])]);

/** 在权限树中按 id 找到节点 */
const findPermissionNode = (
  nodes: Sys.PermissionNode[],
  targetId: number,
): Sys.PermissionNode | undefined => {
  for (const n of nodes) {
    if (n.id == targetId) return n;
    const found = findPermissionNode(n.children ?? [], targetId);
    if (found) return found;
  }
  return undefined;
};

/**
 * 角色-权限：抽屉里直接用树勾选角色拥有的权限，保存时按差异增删绑定。
 */
const RolePermDrawer: React.FC<Props> = ({ open, onClose, role }) => {
  const intl = useIntl();
  const { message } = App.useApp();
  /** 该角色已授予的权限绑定 */
  const [items, setItems] = useState<Sys.RolePerm[]>([]);
  /** 当前 client 作用域下的权限 */
  const [allPerms, setAllPerms] = useState<Sys.Permission[]>([]);
  /** 勾选的权限 id */
  const [checkedKeys, setCheckedKeys] = useState<number[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  /** 权限树按 client 过滤；undefined = 全部 client */
  const [clientId, setClientId] = useState<number | undefined>(undefined);
  /** client 下拉选项：主键 → clientId 字符串 */
  const [clientOptions, setClientOptions] = useState<
    { value: number; label: string }[]
  >([]);
  /** 右键命中的节点 id，null 表示当前没有可用的右键菜单 */
  const [contextNodeId, setContextNodeId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!role) return;
    setLoading(true);
    // 先清空，避免切换角色时短暂显示上一个角色的勾选
    setCheckedKeys([]);
    const res = await listRolePerms(role.id);
    const list = res?.data ?? [];
    setItems(list);
    setCheckedKeys(list.map((i) => i.permId));
    setLoading(false);
  }, [role]);

  useEffect(() => {
    if (!open || !role) return;
    setContextNodeId(null);
    load();
  }, [open, role, load]);

  /** client 下拉选项 */
  useEffect(() => {
    listAllClients().then((res) => {
      const list = res?.data ?? [];
      const options = list.map((c) => ({ value: c.id, label: c.clientId }));
      setClientOptions(options);
      // 默认选中第一个 client
      setClientId((prev) => prev ?? options[0]?.value);
    });
  }, []);

  /** 权限树按 client 过滤：切换 client 时重新拉该 client 的权限 */
  useEffect(() => {
    if (!open) return;
    // client 列表还没加载出来时先不拉：等 clientId 确定后再按 client 取权限
    if (!clientOptions.length && clientId === undefined) return;
    listAllPermissions(clientId === undefined ? undefined : { clientId }).then(
      (res) => setAllPerms(res?.data ?? []),
    );
  }, [open, clientId, clientOptions.length]);

  const typeLabel = useCallback(
    (type: string) => {
      if (type === 'api') {
        return intl.formatMessage({
          id: 'pages.system.permission.typeApi',
          defaultMessage: '接口',
        });
      }
      if (type === 'button') {
        return intl.formatMessage({
          id: 'pages.system.permission.typeButton',
          defaultMessage: '按钮',
        });
      }
      if (type === 'data') {
        return intl.formatMessage({
          id: 'pages.system.permission.typeData',
          defaultMessage: '数据',
        });
      }
      return intl.formatMessage({
        id: 'pages.system.permission.typeMenu',
        defaultMessage: '菜单',
      });
    },
    [intl],
  );

  /** 权限树 */
  const permTree = useMemo(() => buildPermissionTree(allPerms), [allPerms]);

  /** 权限树 → antd Tree 的树数据 */
  const treeData = useMemo<TreeNodeData[]>(() => {
    const walk = (nodes: Sys.PermissionNode[]): TreeNodeData[] =>
      nodes.map((n) => ({
        key: n.id,
        'data-perm-node': n.id,
        title: (
          <span className="flex items-center gap-2">
            <span>{n.permName}</span>
            <span className="text-xs text-gray-400">{n.permCode}</span>
            <Tag color={permTypeColor[n.permType] ?? 'default'}>
              {typeLabel(n.permType)}
            </Tag>
          </span>
        ),
        children: n.children?.length ? walk(n.children) : undefined,
      }));
    return walk(permTree);
  }, [permTree, typeLabel]);

  /**
   * 右键操作的目标节点集合。
   *
   * 父节点：它的所有后代节点（自身勾选状态不变）；
   * 叶子节点：没有后代，就作用于它自己（否则点了没反应）。
   */
  const collectTargetIds = useCallback(
    (targetId: number): Set<number> => {
      const ids = collectPermissionIds(permTree, targetId);
      if (ids.size > 1) ids.delete(targetId);
      return ids;
    },
    [permTree],
  );

  /** 选中目标节点集合 */
  const selectDescendants = useCallback(
    (targetId: number) => {
      const ids = collectTargetIds(targetId);
      setCheckedKeys((prev) => Array.from(new Set([...prev, ...ids])));
    },
    [collectTargetIds],
  );

  /** 取消目标节点集合 */
  const unselectDescendants = useCallback(
    (targetId: number) => {
      const ids = collectTargetIds(targetId);
      setCheckedKeys((prev) => prev.filter((id) => !ids.has(id)));
    },
    [collectTargetIds],
  );

  /** 右键菜单的菜单项 */
  const contextMenuItems = useMemo(() => {
    if (contextNodeId === null) return [];
    return [
      {
        key: 'selectDescendants',
        label: intl.formatMessage({
          id: 'pages.system.role.selectDescendants',
          defaultMessage: '选中所有后代节点',
        }),
        icon: <CheckCircleOutlined />,
        onClick: () => selectDescendants(contextNodeId),
      },
      {
        key: 'unselectDescendants',
        label: intl.formatMessage({
          id: 'pages.system.role.unselectDescendants',
          defaultMessage: '取消所有后代节点',
        }),
        icon: <CloseCircleOutlined />,
        onClick: () => unselectDescendants(contextNodeId),
      },
    ];
  }, [contextNodeId, intl, selectDescendants, unselectDescendants]);

  /**
   * 右键菜单（pro-editor 的 ContextMenu）。
   *
   * 注意：ContextMenu 内部是在 document 上监听 contextmenu，
   * 右键任意位置它都会弹菜单。所以这里在捕获阶段自己先判断：
   * 点在权限节点上就记下这个节点并放行事件（让它弹菜单），
   * 点在别的地方就把事件拦下来，避免弹出空菜单。
   */
  useEffect(() => {
    if (!open) return;
    const onContextMenu = (e: MouseEvent) => {
      // 屏蔽浏览器自带的右键菜单
      e.preventDefault();
      const row = (e.target as HTMLElement | null)?.closest?.(
        '[data-perm-node]',
      );
      const nodeId = row ? Number(row.getAttribute('data-perm-node')) : NaN;
      const node = findPermissionNode(permTree, nodeId);
      if (!node) {
        // 不在节点上：不弹菜单
        e.stopPropagation();
        return;
      }
      setContextNodeId(node.id);
    };
    document.addEventListener('contextmenu', onContextMenu, true);
    return () =>
      document.removeEventListener('contextmenu', onContextMenu, true);
  }, [open, permTree]);

  // 权限加载完默认展开全部
  useEffect(() => {
    if (!permTree.length) return;
    setExpandedKeys(allPermissionIds(permTree));
  }, [permTree]);

  /** 已授予的权限 id */
  const boundPermIds = useMemo(
    () => new Set(items.map((i) => i.permId)),
    [items],
  );

  /** 勾选结果与已授予权限的差异 */
  const diff = useMemo(() => {
    const checked = new Set(checkedKeys);
    return {
      added: checkedKeys.filter((id) => !boundPermIds.has(id)),
      removed: items.filter((i) => !checked.has(i.permId)),
    };
  }, [checkedKeys, boundPermIds, items]);

  const handleSave = async () => {
    if (!role) return;
    setSaving(true);
    try {
      // 一次请求提交全部权限：服务端按 permIds 全量覆盖该角色的权限绑定
      const res = await saveRolePerms({
        roleId: role.id,
        permIds: checkedKeys,
      });
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.system.common.saveSuccess',
            defaultMessage: '保存成功',
          }),
        );
        await load();
      }
    } catch {
      // 全局 errorHandler 已经弹过 toast，保留勾选状态让用户可以重试
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={`${intl.formatMessage({
        id: 'pages.system.role.permTitle',
        defaultMessage: '分配权限',
      })}${role ? ` - ${role.roleName}` : ''}`}
      open={open}
      onClose={onClose}
      size={760}
      destroyOnHidden
      extra={
        <Button
          type="primary"
          loading={saving}
          disabled={diff.added.length === 0 && diff.removed.length === 0}
          onClick={handleSave}
        >
          {intl.formatMessage({
            id: 'pages.system.common.save',
            defaultMessage: '保存',
          })}
        </Button>
      }
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="shrink-0 text-gray-500">
          {intl.formatMessage({
            id: 'pages.system.role.client',
            defaultMessage: '客户端',
          })}
        </span>
        <Select
          allowClear
          style={{ minWidth: 180 }}
          placeholder={intl.formatMessage({
            id: 'pages.system.role.clientAll',
            defaultMessage: '全部客户端',
          })}
          value={clientId}
          options={clientOptions}
          onChange={(next) => setClientId(next)}
        />
        <Button
          icon={<ExpandAltOutlined />}
          onClick={() => setExpandedKeys(allPermissionIds(permTree))}
        >
          {intl.formatMessage({
            id: 'pages.system.permission.expandAll',
            defaultMessage: '展开全部',
          })}
        </Button>
        <Button icon={<ShrinkOutlined />} onClick={() => setExpandedKeys([])}>
          {intl.formatMessage({
            id: 'pages.system.permission.collapseAll',
            defaultMessage: '折叠全部',
          })}
        </Button>
      </div>
      <Spin spinning={loading}>
        <Tree
          checkable
          blockNode
          selectable={false}
          // 不做父子联动：勾选结果就是最终授权结果，保存时不会出现“顺带授权”
          checkStrictly
          treeData={treeData}
          checkedKeys={checkedKeys}
          onCheck={(keys) => {
            // checkStrictly 时 rc-tree 传的是 {checked, halfChecked}，非联动时才传数组
            // rc-tree 的 checked 已经是「上一次的 checkedKeys + 本次点击」，
            // 其它 client 的权限也在里面（原样保留），不要再拼一遍 ——
            // 拼一遍会让这些 id 每次点击都翻倍，数组指数增长把渲染拖垮。
            const list = Array.isArray(keys) ? keys : keys.checked;
            setCheckedKeys(list as number[]);
          }}
          expandedKeys={expandedKeys}
          onExpand={(keys) => setExpandedKeys(keys as number[])}
        />
      </Spin>
      <ContextMenu items={contextMenuItems} />
    </Drawer>
  );
};

export default RolePermDrawer;
