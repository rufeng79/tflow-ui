import { PlusOutlined } from '@ant-design/icons';
import { ModalForm } from '@ant-design/pro-components';
import { App, Button, Drawer, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useState } from 'react';

export type BindDrawerProps<T extends Record<string, any>> = {
  open: boolean;
  onClose: () => void;
  /** 抽屉标题 */
  title: React.ReactNode;
  /** 已绑定的条目 */
  items: T[];
  loading?: boolean;
  rowKey: string;
  /** 表格列 */
  columns: ColumnsType<T>;
  /** 「添加」按钮文案 */
  addText: string;
  /** 「添加」弹窗里的表单字段 */
  addForm: React.ReactNode;
  /** 提交添加：返回 true 表示成功（成功后由调用方刷新列表） */
  onAdd: (values: any) => Promise<boolean>;
  /** 添加成功后的提示文案 */
  addSuccessText?: string;
  /** 表格下方附加内容（例如额外的编辑弹窗） */
  extraContent?: React.ReactNode;
};

/**
 * 关系绑定抽屉的通用外壳：一张已绑定列表 + 一个「添加」弹窗。
 *
 * 具体的列定义、添加表单和提交逻辑由调用方通过 props 传入。
 */
const BindDrawer = <T extends Record<string, any>>({
  open,
  onClose,
  title,
  items,
  loading,
  rowKey,
  columns,
  addText,
  addForm,
  onAdd,
  addSuccessText,
  extraContent,
}: BindDrawerProps<T>) => {
  const { message } = App.useApp();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <>
      <Drawer
        title={title}
        open={open}
        onClose={onClose}
        size={760}
        destroyOnHidden
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAddOpen(true)}
          >
            {addText}
          </Button>
        }
      >
        <Table<T>
          rowKey={rowKey}
          size="small"
          loading={loading}
          columns={columns}
          dataSource={items}
          pagination={false}
          locale={{ emptyText: '-' }}
        />
        {extraContent}
      </Drawer>

      <ModalForm
        title={addText}
        open={addOpen}
        onOpenChange={setAddOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const ok = await onAdd(values);
          if (ok) {
            message.success(addSuccessText ?? addText);
            return true;
          }
          return false;
        }}
      >
        {addForm}
      </ModalForm>
    </>
  );
};

export default BindDrawer;
