import { SearchOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Input, Modal, Tree } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { listAllPositions } from '@/services/system/positions';
import {
  allIds,
  collectMatchedIds,
  filterItems,
  type TreeItem,
  toTreeData,
} from './treeUtils';

type PositionSelectModalProps = {
  open: boolean;
  /** 打开时默认选中的职务 id */
  selectedIds?: string[];
  /** 确认：回传选中的职务 id */
  onOk: (ids: string[]) => void;
  onCancel: () => void;
};

/**
 * 职务选择弹窗：职务列表（扁平字典），可多选。
 *
 * 职务没有上下级，所以这里只有一层节点；
 * 勾选结果按职务 id 回传，
 * 与流程里 flowable:candidateGroups 的取值保持一致。
 *
 * 存 id 不存编码：posCode 是业务可改的字段，改了名字历史任务的候选池就对不上。
 */
const PositionSelectModal: React.FC<PositionSelectModalProps> = ({
  open,
  selectedIds,
  onOk,
  onCancel,
}) => {
  const intl = useIntl();
  /** 树的搜索关键字 */
  const [keyword, setKeyword] = useState('');
  const [positions, setPositions] = useState<Sys.Position[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  /** 勾选的节点 id */
  const [checkedKeys, setCheckedKeys] = useState<number[]>([]);

  // 打开时拉取职务列表，并按已选 id 回显勾选
  useEffect(() => {
    if (!open) return;
    setKeyword('');
    listAllPositions().then((res) => {
      const rows = res?.data ?? [];
      setPositions(rows);
      // 新节点存的是 id，老节点存的是 posCode：数字直接用，
      // 不是数字的按 posCode 翻成 id，否则打开弹窗是一片空白
      const idByCode = new Map(rows.map((p) => [p.posCode, p.id]));
      setCheckedKeys(
        (selectedIds ?? [])
          .map((value) => {
            const id = Number(value);
            return Number.isFinite(id) ? id : idByCode.get(value);
          })
          .filter((id): id is number => id !== undefined),
      );
    });
  }, [open, selectedIds]);

  const items = useMemo<TreeItem[]>(
    () =>
      positions.map((p) => ({
        id: p.id,
        name: p.posName,
        code: p.posCode,
        children: [],
      })),
    [positions],
  );

  const filteredTree = useMemo(
    () => toTreeData(filterItems(items, keyword)),
    [items, keyword],
  );

  // 切换关键字 → 重置展开的节点
  useEffect(() => {
    if (!items.length) return;
    setExpandedKeys(
      keyword.trim() ? collectMatchedIds(items, keyword) : allIds(items),
    );
  }, [items, keyword]);

  const handleOk = () => {
    // 存到 candidateGroups 里的是职务 id
    onOk(checkedKeys.map(String));
  };

  return (
    <Modal
      title={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.selectModal.positionTitle',
        defaultMessage: '选择职务',
      })}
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
    >
      <Input
        allowClear
        prefix={<SearchOutlined />}
        value={keyword}
        placeholder={intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.selectModal.positionSearch',
          defaultMessage: '职务名称',
        })}
        onChange={(e) => setKeyword(e.target.value)}
      />
      <Tree
        className="mt-3"
        checkable
        // 不级联：勾哪个就是哪个，父子互不影响
        checkStrictly
        blockNode
        treeData={filteredTree}
        checkedKeys={checkedKeys}
        expandedKeys={expandedKeys}
        onExpand={(keys) => setExpandedKeys(keys as number[])}
        onCheck={(keys) => {
          // checkStrictly 关闭时是扁平数组，打开时是 { checked, halfChecked }
          const list = Array.isArray(keys) ? keys : keys.checked;
          setCheckedKeys(list as number[]);
        }}
      />
    </Modal>
  );
};

export default PositionSelectModal;
