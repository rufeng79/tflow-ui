/**
 * 人员选择（转办 / 代办）
 *
 * 和 Web 端审批页用同一套接口：`GET /api/sys-server/users`（姓名 like 匹配 + 部门过滤）
 * 与 `GET /api/sys-server/depts`（部门树，这里拍平成一排 chip）。
 *
 * 移动端不做「部门树 + 岗位树 + 分页」那套完整交互：一个搜索框 + 部门 chip +
 * 一屏列表就够选到人；列表按 50 条拉取，超出再滚动加载。
 */

import { DotLoading, Popup } from 'antd-mobile';
import { useEffect, useMemo, useState } from 'react';
import { CloseIcon, SearchIcon } from '@/components/icons';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { SysDeptNode, SysUser } from '@/services/types';
import { listDeptTree, listUsers } from '@/services/user';
import styles from './UserPicker.module.css';

const PAGE_SIZE = 50;

interface Props {
  visible: boolean;
  title: string;
  /** 当前处理人：列表里禁用，避免转办给自己 */
  excludeUsername?: string;
  confirmLoading?: boolean;
  onClose: () => void;
  onConfirm: (username: string) => void;
}

/** 部门树拍平成一排 chip：只取两级，再深的分组在手机上没法点 */
function flattenDepts(nodes: SysDeptNode[], depth = 0): SysDeptNode[] {
  if (depth > 1) return [];
  return nodes.flatMap((node) => [
    node,
    ...flattenDepts(node.children ?? [], depth + 1),
  ]);
}

export default function UserPicker({
  visible,
  title,
  excludeUsername,
  confirmLoading = false,
  onClose,
  onConfirm,
}: Props) {
  const [keyword, setKeyword] = useState('');
  const [deptId, setDeptId] = useState<number | null>(null);
  const [users, setUsers] = useState<SysUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SysUser | null>(null);
  const [depts, setDepts] = useState<SysDeptNode[]>([]);

  const debounced = useDebouncedValue(keyword.trim());

  // 每次打开都重置，避免上一次的搜索条件 / 选中人还留着
  useEffect(() => {
    if (!visible) return;
    setKeyword('');
    setDeptId(null);
    setSelected(null);
    setError('');
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    listDeptTree()
      .then((nodes) => {
        if (alive) setDepts(flattenDepts(nodes ?? []));
      })
      .catch(() => {
        // 部门拉不到就只按姓名搜，不影响选人
        if (alive) setDepts([]);
      });
    return () => {
      alive = false;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    setLoading(true);
    setError('');

    listUsers({
      page: 1,
      size: PAGE_SIZE,
      displayName: debounced || undefined,
      deptId: deptId ?? undefined,
    })
      .then((data) => {
        if (!alive) return;
        setUsers(data?.list ?? []);
      })
      .catch((loadError: Error) => {
        if (!alive) return;
        setUsers([]);
        setError(loadError.message || '人员加载失败');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [visible, debounced, deptId]);

  const options = useMemo(
    () => users.filter((user) => user.username !== excludeUsername),
    [users, excludeUsername],
  );

  return (
    <Popup
      visible={visible}
      onMaskClick={onClose}
      destroyOnClose
      bodyStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
    >
      <div className={styles.sheet}>
        <div className={styles.grabber} />
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          <button
            type="button"
            className={styles.close}
            aria-label="关闭"
            onClick={onClose}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className={styles.searchWrap}>
          <SearchIcon size={15} />
          <input
            className={styles.search}
            value={keyword}
            placeholder="搜索姓名"
            onChange={(event) => setKeyword(event.target.value)}
          />
          {keyword && (
            <button
              type="button"
              className={styles.clear}
              aria-label="清空"
              onClick={() => setKeyword('')}
            >
              <CloseIcon size={13} />
            </button>
          )}
        </div>

        {depts.length > 0 && (
          <div className={styles.deptRow}>
            <button
              type="button"
              className={`${styles.deptChip} ${
                deptId === null ? styles.deptChipActive : ''
              }`}
              onClick={() => setDeptId(null)}
            >
              全部
            </button>
            {depts.map((dept) => (
              <button
                key={dept.id}
                type="button"
                className={`${styles.deptChip} ${
                  deptId === dept.id ? styles.deptChipActive : ''
                }`}
                onClick={() => setDeptId(dept.id)}
              >
                {dept.deptName}
              </button>
            ))}
          </div>
        )}

        <div className={styles.list}>
          {loading && (
            <div className={styles.center}>
              <DotLoading color="primary" />
            </div>
          )}

          {!loading && error && <div className={styles.center}>{error}</div>}

          {!loading && !error && options.length === 0 && (
            <div className={styles.center}>没有匹配的人员</div>
          )}

          {!loading &&
            options.map((user) => {
              const active = selected?.username === user.username;
              return (
                <button
                  key={user.username}
                  type="button"
                  className={`${styles.userRow} ${active ? styles.userActive : ''}`}
                  onClick={() => setSelected(user)}
                >
                  <span className={styles.avatar}>
                    {(user.displayName || user.username).slice(0, 1)}
                  </span>
                  <span className={styles.userMain}>
                    <span className={styles.userName}>
                      {user.displayName || user.username}
                    </span>
                    <span className={styles.userMeta}>
                      {[user.deptName, user.username]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span
                    className={`${styles.check} ${active ? styles.checkOn : ''}`}
                  >
                    {active && '✓'}
                  </span>
                </button>
              );
            })}
        </div>

        <div className={styles.foot}>
          <button type="button" className={styles.btnGhost} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={!selected || confirmLoading}
            onClick={() => {
              if (selected) onConfirm(selected.username);
            }}
          >
            {confirmLoading ? '提交中…' : '确认'}
          </button>
        </div>
      </div>
    </Popup>
  );
}
