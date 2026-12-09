import { useIntl } from '@umijs/max';
import { Button, Input, Modal, Pagination, Space, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useCallback, useEffect, useState } from 'react';
import { listRoles } from '@/services/system/roles';

type RoleSelectModalProps = {
  open: boolean;
  /** 打开时默认选中的角色 id */
  selectedIds?: string[];
  /** 确认：回传选中的角色 id */
  onOk: (ids: string[]) => void;
  onCancel: () => void;
};

/**
 * 角色选择弹窗：分页的角色列表，勾选后可多选。
 *
 * 勾选结果按角色 id 回传，
 * 与流程里 flowable:candidateGroups 的取值保持一致。
 *
 * 存 id 不存编码：roleCode 是业务可改的字段，改了名字历史任务的候选池就对不上。
 */
const RoleSelectModal: React.FC<RoleSelectModalProps> = ({
  open,
  selectedIds,
  onOk,
  onCancel,
}) => {
  const intl = useIntl();
  const [rows, setRows] = useState<Sys.Role[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(false);
  /** 查询条件输入框 */
  const [roleName, setRoleName] = useState('');
  const [roleCode, setRoleCode] = useState('');
  /** 已应用的查询条件（点「查询」才生效） */
  const [applied, setApplied] = useState({ roleName: '', roleCode: '' });
  /** 选中的角色 id（跨分页保留） */
  const [selected, setSelected] = useState<string[]>([]);

  // 打开时重置状态
  useEffect(() => {
    if (!open) return;
    setRoleName('');
    setRoleCode('');
    setApplied({ roleName: '', roleCode: '' });
    setPage(1);
    setSelected(selectedIds ?? []);
  }, [open, selectedIds]);

  const loadRoles = useCallback(
    async (nextPage: number, nextSize: number) => {
      setLoading(true);
      try {
        const res = await listRoles({
          page: nextPage,
          size: nextSize,
          roleName: applied.roleName || undefined,
          roleCode: applied.roleCode || undefined,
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
    [applied],
  );

  useEffect(() => {
    if (!open) return;
    void loadRoles(page, size);
  }, [open, page, size, loadRoles]);

  const columns: ColumnsType<Sys.Role> = [
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.selectModal.roleName',
        defaultMessage: '角色名称',
      }),
      dataIndex: 'roleName',
    },
    {
      title: intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.selectModal.roleCode',
        defaultMessage: '角色编码',
      }),
      dataIndex: 'roleCode',
    },
  ];

  const handleQuery = () => {
    setApplied({ roleName, roleCode });
    setPage(1);
  };

  const handleReset = () => {
    setRoleName('');
    setRoleCode('');
    setApplied({ roleName: '', roleCode: '' });
    setPage(1);
  };

  return (
    <Modal
      title={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.selectModal.roleTitle',
        defaultMessage: '选择角色',
      })}
      open={open}
      onCancel={onCancel}
      onOk={() => onOk(selected)}
      okText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.confirm',
        defaultMessage: '确认',
      })}
      cancelText={intl.formatMessage({
        id: 'pages.admin.flows.bpmnDesigner.userModal.cancel',
        defaultMessage: '取消',
      })}
      width={800}
      destroyOnHidden
    >
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-gray-50 p-3">
        <Space>
          <span>
            {intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.selectModal.roleName',
              defaultMessage: '角色名称',
            })}
          </span>
          <Input
            allowClear
            className="w-[180px]"
            value={roleName}
            placeholder={intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.selectModal.roleName',
              defaultMessage: '角色名称',
            })}
            onChange={(e) => setRoleName(e.target.value)}
          />
        </Space>
        <Space>
          <span>
            {intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.selectModal.roleCode',
              defaultMessage: '角色编码',
            })}
          </span>
          <Input
            allowClear
            className="w-[180px]"
            value={roleCode}
            placeholder={intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.selectModal.roleCode',
              defaultMessage: '角色编码',
            })}
            onChange={(e) => setRoleCode(e.target.value)}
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

      <Table<Sys.Role>
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
        rowSelection={{
          type: 'checkbox',
          // 选中项按角色 id 记录，跨分页保留
          selectedRowKeys: selected,
          onChange: (keys) => setSelected(keys.map(String)),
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
    </Modal>
  );
};

export default RoleSelectModal;
