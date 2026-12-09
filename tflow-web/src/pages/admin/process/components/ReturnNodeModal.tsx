import { useIntl } from '@umijs/max';
import { Modal, Select, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';

type Props = {
  open: boolean;
  targets?: Runtime.ReturnTarget[];
  loading?: boolean;
  confirmLoading?: boolean;
  onCancel: () => void;
  onOk: (targetKey: string) => void;
};

/**
 * 驳回目标节点选择弹窗。
 *
 * 选项来自 `GET /process/:instanceId/return-targets`（已经走过的 userTask，
 * 按最近完成时间倒序），默认选中第一项 —— 也就是「上一个节点」。
 */
const ReturnNodeModal: React.FC<Props> = ({
  open,
  targets,
  loading,
  confirmLoading,
  onCancel,
  onOk,
}) => {
  const intl = useIntl();
  const [targetKey, setTargetKey] = useState<string | undefined>();

  // 每次打开重置为默认值（上一节点）；数据晚到时再补一次
  useEffect(() => {
    if (open) {
      setTargetKey(targets?.[0]?.taskKey);
    }
  }, [open, targets]);

  const options = useMemo(
    () =>
      (targets ?? []).map((target) => ({
        value: target.taskKey,
        label: target.taskName,
      })),
    [targets],
  );

  return (
    <Modal
      title={intl.formatMessage({
        id: 'pages.admin.process.return.title',
        defaultMessage: '驳回到',
      })}
      open={open}
      onCancel={onCancel}
      onOk={() => targetKey && onOk(targetKey)}
      okText={intl.formatMessage({
        id: 'pages.admin.process.return.confirm',
        defaultMessage: '确定驳回',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
      okButtonProps={{ danger: true, disabled: !targetKey }}
      confirmLoading={confirmLoading}
      destroyOnHidden
      width={420}
    >
      <Select
        style={{ width: '100%' }}
        placeholder={
          loading
            ? intl.formatMessage({
                id: 'pages.admin.process.return.loading',
                defaultMessage: '加载中…',
              })
            : intl.formatMessage({
                id: 'pages.admin.process.return.placeholder',
                defaultMessage: '选择要退回的节点',
              })
        }
        loading={loading}
        value={targetKey}
        onChange={setTargetKey}
        options={options}
        notFoundContent={intl.formatMessage({
          id: 'pages.admin.process.return.notFound',
          defaultMessage: '没有可驳回的历史节点',
        })}
      />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {intl.formatMessage({
          id: 'pages.admin.process.return.hint',
          defaultMessage:
            '退回到该节点后，会重新生成该节点的待办；当前节点的处理人可在「审批记录」里看到。',
        })}
      </Typography.Text>
    </Modal>
  );
};

export default ReturnNodeModal;
