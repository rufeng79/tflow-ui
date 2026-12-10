import { useIntl, useRequest } from '@umijs/max';
import { Avatar, Empty, Input, List, Modal, Spin } from 'antd';
import { createStyles } from 'antd-style';
import { useMemo, useState } from 'react';
import { listAllUsers } from '@/services/system/users';

const useStyles = createStyles(({ token }) => ({
  search: { marginBottom: 8 },
  list: { maxHeight: 360, overflowY: 'auto' },
  item: {
    cursor: 'pointer',
    padding: '8px 10px !important',
    borderRadius: token.borderRadiusSM,
  },
  itemActive: { background: token.colorPrimaryBg },
  name: { fontSize: 13, color: token.colorText, lineHeight: 1.4 },
  uname: { fontSize: 11, color: token.colorTextTertiary },
}));

type Props = {
  open: boolean;
  /** 弹窗标题：转办 / 代办 */
  title: string;
  /** 当前处理人，列表里置灰不可选 */
  excludeUsername?: string;
  confirmLoading?: boolean;
  onCancel: () => void;
  onOk: (user: Sys.User) => void;
};

/**
 * 选择人员弹窗（转办 / 代办）。
 *
 * 用 `GET /api/sys-server/users/all` 一次拉全量再在前端过滤 —— 人员选择不需要分页，
 * 搜索按登录名 / 姓名做包含匹配。确定后把整条用户记录回给调用方，
 * 提交审批时只用 `username`（后端 assignee 就是登录名）。
 */
const UserSelectModal: React.FC<Props> = ({
  open,
  title,
  excludeUsername,
  confirmLoading,
  onCancel,
  onOk,
}) => {
  const { styles } = useStyles();
  const intl = useIntl();
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<Sys.User | null>(null);

  // umi 的 useRequest 内置 formatResult: res => res.data，拿到的就是用户数组
  const { data, loading } = useRequest(() => listAllUsers(), { ready: open });
  const users = useMemo(() => data ?? [], [data]);

  const filtered = useMemo(() => {
    // 停用账号不能接手任务
    const enabled = users.filter((user) => user.status !== 0);
    const kw = keyword.trim().toLowerCase();
    if (!kw) return enabled;
    return enabled.filter(
      (user) =>
        user.username?.toLowerCase().includes(kw) ||
        user.displayName?.toLowerCase().includes(kw),
    );
  }, [users, keyword]);

  const close = () => {
    setKeyword('');
    setSelected(null);
    onCancel();
  };

  return (
    <Modal
      title={title}
      open={open}
      onCancel={close}
      onOk={() => selected && onOk(selected)}
      okText={intl.formatMessage({
        id: 'common.confirm',
        defaultMessage: '确定',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
      okButtonProps={{ disabled: !selected }}
      confirmLoading={confirmLoading}
      destroyOnHidden
      width={460}
    >
      <Input.Search
        allowClear
        placeholder={intl.formatMessage({
          id: 'pages.admin.process.userSearch.placeholder',
          defaultMessage: '搜索登录名 / 姓名',
        })}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        className={styles.search}
      />
      <Spin spinning={loading}>
        <List
          className={styles.list}
          dataSource={filtered}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={intl.formatMessage({
                  id: 'pages.admin.process.userSearch.empty',
                  defaultMessage: '没有匹配的人员',
                })}
              />
            ),
          }}
          renderItem={(user) => {
            const disabled = user.username === excludeUsername;
            return (
              <List.Item
                className={`${styles.item} ${
                  selected?.username === user.username ? styles.itemActive : ''
                }`}
                style={
                  disabled
                    ? { opacity: 0.45, cursor: 'not-allowed' }
                    : undefined
                }
                onClick={() => !disabled && setSelected(user)}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar size={28}>{user.displayName?.slice(0, 1)}</Avatar>
                  }
                  title={
                    <span className={styles.name}>{user.displayName}</span>
                  }
                  description={
                    <span className={styles.uname}>
                      {user.username}
                      {user.deptName ? ` · ${user.deptName}` : ''}
                    </span>
                  }
                />
              </List.Item>
            );
          }}
        />
      </Spin>
    </Modal>
  );
};

export default UserSelectModal;
