import { SearchOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  Button,
  Input,
  Modal,
  Pagination,
  Space,
  Table,
  Tabs,
  Tree,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { DataNode } from 'antd/es/tree';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { listDeptTree } from '@/services/system/depts';
import { listAllPosts } from '@/services/system/posts';
import { listUsers } from '@/services/system/users';
import {
  allIds,
  collectMatchedIds,
  filterItems,
  type TreeItem,
  toTreeData,
} from './treeUtils';

/** 左侧树的两个维度：按部门筛 / 按岗位筛 */
type TabKey = 'dept' | 'post';

type UserSelectModalProps = {
  open: boolean;
  /** 弹窗标题；不传用设计器的「用户选择」 */
  title?: string;
  /** 多选：候选用户可勾选多个；单选：指定人只能选一个 */
  multiple?: boolean;
  /** 打开时默认选中的用户（用户名） */
  selectedUsernames?: string[];
  /** 当前处理人 / 不可接手的人：列表里禁用，避免转办给自己 */
  excludeUsername?: string;
  /** 提交中：禁用确认按钮并转圈 */
  confirmLoading?: boolean;
  /** 审批场景必须选到人才能确认；设计器仍允许空选以清空字段 */
  requireSelection?: boolean;
  /** 确认：回传选中的用户名，未选择时为空数组 */
  onOk: (usernames: string[]) => void;
  onCancel: () => void;
};

const toDeptItems = (nodes: Sys.DeptNode[]): TreeItem[] =>
  nodes.map((n) => ({
    id: n.id,
    name: n.deptName,
    children: toDeptItems(n.children ?? []),
  }));

/**
 * 岗位是扁平列表（部门 + 职务 + 名称），名称前面带上部门，便于区分同名岗位。
 */
const toPostItems = (posts: Sys.Post[]): TreeItem[] =>
  posts.map((p) => ({
    id: p.id,
    name: p.deptName ? `${p.deptName} / ${p.postName}` : p.postName,
    children: [],
  }));

/**
 * 用户选择弹窗：左侧部门 / 岗位树，右侧用户列表。
 *
 * 左侧选中的节点会作为右侧用户列表的查询条件（部门 → deptId，岗位 → postId）。
 * 选中的用户按用户名记录，跨分页不会丢。
 */
const UserSelectModal: React.FC<UserSelectModalProps> = ({
  open,
  title,
  multiple = false,
  selectedUsernames,
  excludeUsername,
  confirmLoading = false,
  requireSelection = false,
  onOk,
  onCancel,
}) => {
  const intl = useIntl();
  const { token } = theme.useToken();
  const [tab, setTab] = useState<TabKey>('dept');
  /** 左侧树的搜索关键字 */
  const [keyword, setKeyword] = useState('');
  const [deptItems, setDeptItems] = useState<TreeItem[]>([]);
  const [postItems, setPostItems] = useState<TreeItem[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  /** 左侧树选中的节点 id，作为右侧列表的查询条件 */
  const [nodeId, setNodeId] = useState<number | undefined>();
  /** 查询条件输入框 */
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  /** 已应用的查询条件（点「查询」才生效） */
  const [applied, setApplied] = useState({ username: '', displayName: '' });
  const [rows, setRows] = useState<Sys.User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(false);
  /** 选中的用户（按用户名记录，跨分页保留） */
  const [selected, setSelected] = useState<string[]>([]);

  // 打开时重置状态并拉取部门树 / 岗位列表
  useEffect(() => {
    if (!open) return;
    setTab('dept');
    setKeyword('');
    setNodeId(undefined);
    setUsername('');
    setDisplayName('');
    setApplied({ username: '', displayName: '' });
    setPage(1);
    setSelected(selectedUsernames ?? []);

    listDeptTree().then((res) => {
      const items = toDeptItems(res?.data ?? []);
      setDeptItems(items);
      setExpandedKeys(allIds(items));
    });
    listAllPosts().then((res) => {
      setPostItems(toPostItems(res?.data ?? []));
    });
  }, [open]);

  const currentItems = tab === 'dept' ? deptItems : postItems;

  // 切换 tab 或改关键字 → 重置展开的节点
  useEffect(() => {
    if (!currentItems.length) return;
    setExpandedKeys(
      keyword.trim()
        ? collectMatchedIds(currentItems, keyword)
        : allIds(currentItems),
    );
  }, [currentItems, keyword]);

  const loadUsers = useCallback(
    async (nextPage: number, nextSize: number) => {
      setLoading(true);
      try {
        const res = await listUsers({
          page: nextPage,
          size: nextSize,
          username: applied.username || undefined,
          displayName: applied.displayName || undefined,
          deptId: tab === 'dept' ? nodeId : undefined,
          postId: tab === 'post' ? nodeId : undefined,
        });
        setRows(res.data?.list ?? []);
        setTotal(res.data?.total ?? 0);
      } catch {
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [applied, nodeId, tab],
  );

  useEffect(() => {
    if (!open) return;
    void loadUsers(page, size);
  }, [open, page, size, loadUsers]);

  const columns: ColumnsType<Sys.User> = [
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.username',
        defaultMessage: '用户账号',
      }),
      dataIndex: 'username',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.displayName',
        defaultMessage: '用户姓名',
      }),
      dataIndex: 'displayName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.post',
        defaultMessage: '岗位',
      }),
      dataIndex: 'postNames',
      render: (value?: string) => value || '-',
    },
  ];

  const filteredTree = useMemo(
    () => toTreeData(filterItems(currentItems, keyword)),
    [currentItems, keyword],
  );

  // antd 树默认的选中底色很淡，这里给选中的节点加一个明显的色块
  const renderTreeTitle = (node: DataNode) => {
    const selected = nodeId !== undefined && Number(node.key) === nodeId;
    return (
      <span
        style={
          selected
            ? {
                background: token.colorPrimaryBorder,
                color: token.colorPrimaryText,
                borderRadius: token.borderRadiusSM,
                padding: '0 4px',
              }
            : undefined
        }
      >
        {node.title as React.ReactNode}
      </span>
    );
  };

  const handleQuery = () => {
    setApplied({ username, displayName });
    setPage(1);
  };

  const handleReset = () => {
    setUsername('');
    setDisplayName('');
    setApplied({ username: '', displayName: '' });
    setPage(1);
  };

  return (
    <Modal
      title={
        title ??
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.userModal.title',
          defaultMessage: '用户选择',
        })
      }
      open={open}
      onCancel={onCancel}
      onOk={() => {
        if (requireSelection && !selected.length) return;
        onOk(selected);
      }}
      okText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.confirm',
        defaultMessage: '确认',
      })}
      cancelText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.cancel',
        defaultMessage: '取消',
      })}
      okButtonProps={{ disabled: requireSelection && !selected.length }}
      confirmLoading={confirmLoading}
      width={1200}
      destroyOnHidden
    >
      <Tabs
        activeKey={tab}
        onChange={(key) => {
          setTab(key as TabKey);
          // 切换维度后原来的选中节点不再作数
          setNodeId(undefined);
          setPage(1);
        }}
        items={[
          {
            key: 'dept',
            label: intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.userModal.tabDept',
              defaultMessage: '部门',
            }),
          },
          {
            key: 'post',
            label: intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.userModal.tabPost',
              defaultMessage: '岗位',
            }),
          },
        ]}
      />

      <div className="flex gap-4">
        {/* 左：部门 / 职务树 */}
        <div className="w-[280px] shrink-0">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            value={keyword}
            placeholder={intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.userModal.treeSearch',
              defaultMessage: '部门/岗位名称',
            })}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Tree
            className="mt-3"
            blockNode
            showIcon
            treeData={filteredTree}
            titleRender={renderTreeTitle}
            selectedKeys={nodeId === undefined ? [] : [nodeId]}
            expandedKeys={expandedKeys}
            onExpand={(keys) => setExpandedKeys(keys as number[])}
            onSelect={(keys) => {
              // 点击节点选中；再次点击同一个节点取消选中（同时清掉右侧列表的部门/职务过滤）
              const key = keys.length ? Number(keys[0]) : undefined;
              setNodeId(key !== undefined && key === nodeId ? undefined : key);
              setPage(1);
            }}
          />
        </div>

        {/* 右：用户列表 */}
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-gray-50 p-3">
            <Space>
              <span>
                {intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.userModal.username',
                  defaultMessage: '用户账号',
                })}
              </span>
              <Input
                allowClear
                className="w-[180px]"
                value={username}
                placeholder={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.userModal.usernamePlaceholder',
                  defaultMessage: '请输入用户账号',
                })}
                onChange={(e) => setUsername(e.target.value)}
              />
            </Space>
            <Space>
              <span>
                {intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.userModal.displayName',
                  defaultMessage: '用户姓名',
                })}
              </span>
              <Input
                allowClear
                className="w-[180px]"
                value={displayName}
                placeholder={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.userModal.displayNamePlaceholder',
                  defaultMessage: '请输入用户姓名',
                })}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </Space>
            <Button type="primary" onClick={handleQuery}>
              {intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.userModal.query',
                defaultMessage: '查询',
              })}
            </Button>
            <Button onClick={handleReset}>
              {intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.userModal.reset',
                defaultMessage: '重置',
              })}
            </Button>
          </div>

          <Table<Sys.User>
            rowKey="id"
            size="small"
            loading={loading}
            columns={columns}
            dataSource={rows}
            pagination={false}
            rowSelection={{
              type: multiple ? 'checkbox' : 'radio',
              // 停用账号和当前处理人不能接手；设计器未传排除项时只挡停用账号
              getCheckboxProps: (user: Sys.User) => ({
                disabled:
                  user.status === 0 || user.username === excludeUsername,
              }),
              // 选中项按用户名记录，当前页的行映射成 rowKey
              selectedRowKeys: rows
                .filter((r) => selected.includes(r.username))
                .map((r) => r.id),
              onChange: (_keys, selectedRows) => {
                if (!multiple) {
                  setSelected(
                    selectedRows[0] ? [selectedRows[0].username] : [],
                  );
                  return;
                }
                // 保留不在当前页的已选用户
                const onPage = new Set(selectedRows.map((r) => r.username));
                const offPage = selected.filter(
                  (u) => !rows.some((r) => r.username === u),
                );
                setSelected([...offPage, ...onPage]);
              },
            }}
          />

          <div className="mt-3 flex justify-end">
            <Pagination
              current={page}
              pageSize={size}
              total={total}
              showSizeChanger
              showTotal={(count) =>
                intl.formatMessage(
                  {
                    id: 'pages.admin.flows.bpmnDesigner.userModal.total',
                    defaultMessage: '共 {total} 条',
                  },
                  { total: count },
                )
              }
              onChange={(nextPage, nextSize) => {
                setPage(nextPage);
                setSize(nextSize);
              }}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default UserSelectModal;
