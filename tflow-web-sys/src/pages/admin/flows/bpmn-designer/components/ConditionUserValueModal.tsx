import { SearchOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Input, Modal, Tree } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { listDeptTree } from '@/services/system/depts';
import {
  listAllPositions,
  listPositionLevels,
} from '@/services/system/positions';
import { listAllPosts } from '@/services/system/posts';
import type { UserDimension } from './conditionModel';
import {
  allIds,
  collectMatchedIds,
  filterItems,
  type TreeItem,
  toTreeData,
} from './treeUtils';

type Props = {
  open: boolean;
  dimension: UserDimension;
  /** 已选 id，逗号分隔 */
  value: string;
  onOk: (payload: { value: string; valueLabel: string }) => void;
  onCancel: () => void;
};

const TITLES: Record<UserDimension, { id: string; text: string }> = {
  dept: { id: 'dept', text: '选择部门' },
  position: { id: 'position', text: '选择职务' },
  level: { id: 'level', text: '选择职级' },
  post: { id: 'post', text: '选择岗位' },
};

const SEARCH_HINTS: Record<UserDimension, { id: string; text: string }> = {
  dept: { id: 'dept', text: '部门名称 / 编码' },
  position: { id: 'position', text: '职务名称 / 编码' },
  level: { id: 'level', text: '职级名称' },
  post: { id: 'post', text: '岗位名称 / 编码' },
};

/**
 * 机构类节点只作层级容器：条件里的部门只匹配「用户所属的那个部门」，
 * 勾公司 / 子公司永远不会命中，所以这类节点在选择框里置灰。
 */
const ORG_NODE_TYPES = new Set(['company', 'subsidiary']);

const toItems = (dimension: UserDimension, rows: any[]): TreeItem[] => {
  // 后端把 Long 统一序列化成字符串，这里统一转成数字，避免和配置里的 id 比对不上
  const idOf = (value: unknown): number => Number(value);
  if (dimension === 'dept') {
    const walk = (nodes: any[]): TreeItem[] =>
      nodes.map((node) => ({
        id: idOf(node.id),
        name: node.deptName,
        code: node.deptCode,
        disabled: ORG_NODE_TYPES.has(node.deptType),
        children: walk(node.children ?? []),
      }));
    return walk(rows);
  }
  if (dimension === 'position') {
    return rows.map((item) => ({
      id: idOf(item.id),
      name: item.posName,
      code: item.posCode,
      children: [],
    }));
  }
  if (dimension === 'level') {
    return rows.map((item) => ({
      id: idOf(item.posLevel),
      // 职级名称后面用括号带上等级数字，选中回填时也能看到具体级别
      name: item.posLevelName
        ? `${item.posLevelName} (${item.posLevel})`
        : `(${item.posLevel})`,
      children: [],
    }));
  }
  return rows.map((item) => ({
    id: idOf(item.id),
    name: item.postName,
    code: item.postCode,
    children: [],
  }));
};

const loadItems = async (dimension: UserDimension): Promise<TreeItem[]> => {
  if (dimension === 'dept') {
    const res = await listDeptTree();
    return toItems(dimension, res?.data ?? []);
  }
  if (dimension === 'position') {
    const res = await listAllPositions();
    return toItems(dimension, res?.data ?? []);
  }
  if (dimension === 'level') {
    const res = await listPositionLevels();
    return toItems(dimension, res?.data ?? []);
  }
  const res = await listAllPosts();
  return toItems(dimension, res?.data ?? []);
};

/** 配置里存的是逗号分隔的 id；去重，避免重复勾选后 value 越选越长 */
const splitIds = (value: string): number[] => [
  ...new Set(
    String(value ?? '')
      .split(/[,，]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map(Number)
      .filter((id) => Number.isFinite(id)),
  ),
];

/** 可勾选的节点 id：置灰的机构节点不参与回显，否则勾上就再也取消不掉 */
const selectableIds = (items: TreeItem[]): number[] =>
  items.flatMap((item) => [
    ...(item.disabled ? [] : [item.id]),
    ...selectableIds(item.children),
  ]);

/**
 * user 字段的数据选择弹窗：部门 / 职务 / 职级 / 岗位。
 * 多选，回传 id（逗号分隔）与展示名（逗号分隔），
 * 与项目其他候选选择保持一致：存 id 不存编码。
 */
const ConditionUserValueModal: React.FC<Props> = ({
  open,
  dimension,
  value,
  onOk,
  onCancel,
}) => {
  const intl = useIntl();
  const t = (key: string, { id, text }: { id: string; text: string }) =>
    intl.formatMessage({
      id: `pages.admin.flows.bpmnDesigner.conditionModal.picker.${key}.${id}`,
      defaultMessage: text,
    });

  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<TreeItem[]>([]);
  const [checkedKeys, setCheckedKeys] = useState<number[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let canceled = false;
    setKeyword('');
    setLoading(true);
    loadItems(dimension)
      .then((rows) => {
        if (!canceled) {
          setItems(rows);
          // 数据到位后再回显；只认当前维度里可勾选的 id，
          // 避免上一次选的其它维度 id（或老的机构节点 id）混进来
          const validIds = new Set(selectableIds(rows));
          setCheckedKeys(splitIds(value).filter((id) => validIds.has(id)));
        }
      })
      .catch(() => {
        if (!canceled) setItems([]);
      })
      .finally(() => {
        if (!canceled) setLoading(false);
      });
    return () => {
      canceled = true;
    };
  }, [open, dimension, value]);

  const nameById = useMemo(() => {
    const map = new Map<number, string>();
    const walk = (list: TreeItem[]) =>
      list.forEach((item) => {
        map.set(item.id, item.name);
        walk(item.children);
      });
    walk(items);
    return map;
  }, [items]);

  const filteredTree = useMemo(
    () => toTreeData(filterItems(items, keyword)),
    [items, keyword],
  );

  useEffect(() => {
    if (!items.length) return;
    setExpandedKeys(
      keyword.trim() ? collectMatchedIds(items, keyword) : allIds(items),
    );
  }, [items, keyword]);

  const handleOk = () => {
    // 用当前勾选覆盖原值（不是追加）；id 与展示名一一对应
    const ids = [...new Set(checkedKeys)];
    const pairs = ids.map((id) => ({ id, label: nameById.get(id) }));
    onOk({
      value: pairs.map((item) => item.id).join(','),
      valueLabel: pairs.map((item) => item.label ?? String(item.id)).join(','),
    });
  };

  return (
    <Modal
      title={t('title', TITLES[dimension])}
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.confirm',
        defaultMessage: '确认',
      })}
      cancelText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.cancel',
        defaultMessage: '取消',
      })}
      width={640}
      destroyOnHidden
      confirmLoading={loading}
    >
      <Input
        allowClear
        prefix={<SearchOutlined />}
        value={keyword}
        placeholder={t('search', SEARCH_HINTS[dimension])}
        onChange={(event) => setKeyword(event.target.value)}
      />
      <Tree
        className="mt-3"
        checkable
        // 勾哪个就是哪个，父子互不影响；部门也按精确 id 比较
        checkStrictly
        blockNode
        treeData={filteredTree}
        checkedKeys={checkedKeys}
        expandedKeys={expandedKeys}
        onExpand={(keys) => setExpandedKeys(keys as number[])}
        onCheck={(keys) => {
          const list = Array.isArray(keys) ? keys : keys.checked;
          setCheckedKeys(list as number[]);
        }}
      />
    </Modal>
  );
};

export default ConditionUserValueModal;
