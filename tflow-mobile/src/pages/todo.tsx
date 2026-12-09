import { history } from '@@/exports';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  DotLoading,
  Empty,
  InfiniteScroll,
  NavBar,
  PullToRefresh,
  Tabs,
} from 'antd-mobile';
import { useState } from 'react';
import { TaskCard } from '@/components/TaskCard';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { listMyTasks } from '@/services/runtime';
import type { TaskListType } from '@/services/types';
import styles from './todo.module.css';

const PAGE_SIZE = 20;

export default function TodoPage() {
  const ready = useAuthGuard();
  const [type, setType] = useState<TaskListType>('todo');

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['tasks', type],
    queryFn: ({ pageParam }) =>
      listMyTasks({ type, page: pageParam, size: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0);
      return loaded < lastPage.total ? allPages.length + 1 : undefined;
    },
    enabled: ready,
  });

  if (!ready) return null;

  const tasks = data?.pages.flatMap((page) => page.list) ?? [];
  const isEmpty = !isLoading && !isError && tasks.length === 0;

  return (
    <div className="page">
      <NavBar
        className={styles.navbar}
        back={null}
        right={
          <span className={styles.mine} onClick={() => history.push('/mine')}>
            我的
          </span>
        }
      >
        待办
      </NavBar>

      <Tabs
        className={styles.tabs}
        activeKey={type}
        onChange={(key) => setType(key as TaskListType)}
      >
        <Tabs.Tab title="待办" key="todo" />
        <Tabs.Tab title="我发起" key="started" />
        <Tabs.Tab title="待认领" key="unassigned" />
      </Tabs>

      <PullToRefresh
        onRefresh={async () => {
          await refetch();
        }}
      >
        <div className={styles.list}>
          {isLoading && (
            <div className={styles.center}>
              <DotLoading color="primary" /> 加载中
            </div>
          )}

          {isError && (
            <div className={styles.center}>
              {(error as Error)?.message || '加载失败'}
            </div>
          )}

          {isEmpty && <Empty description="暂无任务" />}

          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}

          {tasks.length > 0 && (
            <InfiniteScroll
              loadMore={async () => {
                await fetchNextPage();
              }}
              hasMore={Boolean(hasNextPage)}
              threshold={120}
            >
              {isFetchingNextPage ? (
                <span>
                  <DotLoading /> 加载中
                </span>
              ) : hasNextPage ? (
                '上拉加载更多'
              ) : (
                '没有更多了'
              )}
            </InfiniteScroll>
          )}
        </div>
      </PullToRefresh>
    </div>
  );
}
