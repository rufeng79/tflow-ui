import { history, useParams } from '@@/exports';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Dialog,
  DotLoading,
  NavBar,
  Popup,
  TextArea,
} from 'antd-mobile';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { approveTask, getTaskDetail } from '@/services/runtime';
import type { Operation } from '@/services/types';
import { flowNameOf, starterOf } from '@/utils/task';
import styles from './detail.module.css';

/** 流程变量的值是任意结构，渲染前统一成一行文本 */
function renderValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value))
    return value.length ? value.map(String).join('、') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? '是' : '否';
  return String(value);
}

/** 后端下发的 buttonType 只有 PC 端的四种样式，这里映射到 antd-mobile 的 color */
function toColor(buttonType?: Operation['buttonType']) {
  if (buttonType === 'primary') return 'primary' as const;
  if (buttonType === 'danger') return 'danger' as const;
  return 'default' as const;
}

export default function TaskDetailPage() {
  const ready = useAuthGuard();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [pendingOp, setPendingOp] = useState<Operation | null>(null);
  const [comment, setComment] = useState('');
  /** 失败提示走受控 Dialog —— React 19 下 Toast/Dialog 的命令式调用会挂载失败 */
  const [errorMessage, setErrorMessage] = useState('');

  const {
    data: task,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['task', id],
    queryFn: () => getTaskDetail(id as string),
    enabled: ready && Boolean(id),
  });

  const mutation = useMutation({
    mutationFn: (variables: { action: string; comment?: string }) =>
      approveTask(id as string, variables),
    onSuccess: () => {
      // 待办列表可能少了一条，回去要看到最新结果
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      history.back();
    },
    onError: (mutationError: Error) => {
      setErrorMessage(mutationError.message || '操作失败，请重试');
    },
  });

  if (!ready) return null;

  const handleSubmit = () => {
    if (!pendingOp) return;
    mutation.mutate({ action: pendingOp.code, comment: comment || undefined });
  };

  const closePopup = () => {
    if (mutation.isPending) return;
    setPendingOp(null);
    setComment('');
  };

  const variables = Object.entries(task?.variables ?? {}).filter(
    ([key]) => !key.startsWith('_'),
  );
  const histories = task?.nodeHistories ?? [];
  const operations = task?.operations ?? [];

  return (
    <div className="page">
      <NavBar className={styles.navbar} onBack={() => history.back()}>
        任务详情
      </NavBar>

      <div className={styles.body}>
        {isLoading && (
          <div className={styles.empty}>
            <DotLoading color="primary" /> 加载中
          </div>
        )}

        {isError && (
          <div className={styles.empty}>{(error as Error)?.message}</div>
        )}

        {task && (
          <>
            <div className="card">
              <div className={styles.head}>
                <div className={styles.headTitle}>{flowNameOf(task)}</div>
                <span className="tag tag--neutral">{task.taskName}</span>
              </div>
              <div className={styles.rows}>
                <div className={styles.row}>
                  <span className={styles.label}>发起人</span>
                  <span className={styles.value}>{starterOf(task)}</span>
                </div>
                <div className={styles.row}>
                  <span className={styles.label}>到达时间</span>
                  <span className={styles.value}>
                    {dayjs(task.createTime).format('YYYY-MM-DD HH:mm')}
                  </span>
                </div>
                {task.sameAsStarter === 1 && (
                  <div className={styles.row}>
                    <span className={styles.label}>提示</span>
                    <span className={styles.value}>
                      本节点处理人与发起人为同一人
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.sectionTitle}>申请内容</div>
            <div className="card">
              {variables.length === 0 ? (
                <div className={styles.empty}>没有表单内容</div>
              ) : (
                <div className={styles.rows} style={{ marginTop: 0 }}>
                  {variables.map(([key, value]) => (
                    <div className={styles.row} key={key}>
                      <span className={styles.label}>{key}</span>
                      <span className={styles.value}>{renderValue(value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.sectionTitle}>审批记录</div>
            <div className="card">
              {histories.length === 0 ? (
                <div className={styles.empty}>暂无审批记录</div>
              ) : (
                histories.map((item) => (
                  <div
                    className={`${styles.historyItem} ${item.completedAt ? styles.historyDone : ''}`}
                    key={`${item.taskKey}-${item.completedAt ?? 'pending'}`}
                  >
                    <i className={styles.historyDot} />
                    <div className={styles.historyMain}>
                      <div className={styles.historyTitle}>{item.taskName}</div>
                      <div className={styles.historyMeta}>
                        {item.completedBy || '—'}
                        {item.completedAt
                          ? ` · ${dayjs(item.completedAt).format('MM-DD HH:mm')}`
                          : ' · 处理中'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {task && operations.length > 0 && (
        <div className={styles.bottomBar}>
          {operations.map((op) => (
            <Button
              key={op.code}
              block
              color={toColor(op.buttonType)}
              size="large"
              fill={op.buttonType === 'primary' ? 'solid' : 'outline'}
              loading={
                mutation.isPending && mutation.variables?.action === op.code
              }
              disabled={
                mutation.isPending && mutation.variables?.action !== op.code
              }
              onClick={() => setPendingOp(op)}
            >
              {op.name}
            </Button>
          ))}
        </div>
      )}

      <Popup
        visible={Boolean(pendingOp)}
        onMaskClick={closePopup}
        bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      >
        <div className={styles.popupTitle}>{pendingOp?.name}</div>
        <div className={styles.commentBox}>
          <TextArea
            placeholder="填写审批意见（选填）"
            value={comment}
            onChange={setComment}
            rows={3}
            maxLength={200}
            showCount
          />
          <Button
            block
            color={pendingOp?.buttonType === 'danger' ? 'danger' : 'primary'}
            size="large"
            loading={mutation.isPending}
            onClick={handleSubmit}
            style={{ marginTop: 16 }}
          >
            确认{pendingOp?.name}
          </Button>
        </div>
      </Popup>

      <Dialog
        visible={Boolean(errorMessage)}
        content={errorMessage}
        closeOnAction
        onClose={() => setErrorMessage('')}
        actions={[{ key: 'ok', text: '知道了', bold: true }]}
      />
    </div>
  );
}
