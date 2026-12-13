import { useLocation } from '@@/exports';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  DotLoading,
  Empty,
  InfiniteScroll,
  Popup,
  PullToRefresh,
} from 'antd-mobile';
import { useMemo, useRef, useState } from 'react';
import { FilterIcon, SearchIcon } from '@/components/icons';
import { TabBar } from '@/components/TabBar';
import { TaskCard } from '@/components/TaskCard';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { FLOW_CATEGORY_DICT, listDictOptions } from '@/services/dict';
import { listMyTasks } from '@/services/runtime';
import type { TaskListType } from '@/services/types';
import { groupByDay } from '@/utils/task';
import styles from './todo.module.css';

const PAGE_SIZE = 20;
/** 输入停顿 300ms 再发请求 */
const SEARCH_DEBOUNCE = 300;

const SEGMENTS: { key: TaskListType; label: string }[] = [
  { key: 'todo', label: '待我处理' },
  { key: 'started', label: '我发起的' },
  { key: 'unassigned', label: '待认领' },
];

/** 分类筛选项：value 为 null 代表「全部」 */
interface CategoryOption {
  label: string;
  value: string | null;
}

/** 支持 /todo?type=started 这类深链（工作台快捷入口、待我处理卡片） */
function initialType(search: string): TaskListType {
  const type = new URLSearchParams(search).get('type');
  return type === 'started' || type === 'unassigned' ? type : 'todo';
}

export default function TodoPage() {
  const ready = useAuthGuard();
  const location = useLocation();
  const [type, setType] = useState<TaskListType>(() =>
    initialType(location.search),
  );
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebouncedValue(keyword, SEARCH_DEBOUNCE);
  /** 流程分类筛选，值为字典 flow_category 的 value；null = 全部 */
  const [category, setCategory] = useState<string | null>(null);
  const [filterVisible, setFilterVisible] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const search = debouncedKeyword.trim();

  /** 分类选项来自字典：展示 label，请求带 value */
  const { data: categoryDict } = useQuery({
    queryKey: ['dict', FLOW_CATEGORY_DICT],
    queryFn: () => listDictOptions(FLOW_CATEGORY_DICT),
    enabled: ready,
    staleTime: 5 * 60_000,
  });

  /** 三个 Tab 的数量：各拉 1 条只为拿 total，不受搜索/分类影响 */
  const { data: counts } = useQuery({
    queryKey: ['tasks', 'counts'],
    queryFn: async () => {
      const [todo, started, unassigned] = await Promise.all(
        SEGMENTS.map((segment) =>
          listMyTasks({ type: segment.key, page: 1, size: 1 }),
        ),
      );
      return {
        todo: todo.total,
        started: started.total,
        unassigned: unassigned.total,
      } satisfies Record<TaskListType, number>;
    },
    enabled: ready,
  });

  /** 搜索、分类都交给后端过滤，条件变了就重新从第一页拉 */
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
    queryKey: ['tasks', type, search, category],
    queryFn: ({ pageParam }) =>
      listMyTasks({
        type,
        page: pageParam,
        size: PAGE_SIZE,
        keyword: search || undefined,
        category: category ?? undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0);
      return loaded < lastPage.total ? allPages.length + 1 : undefined;
    },
    enabled: ready,
  });

  const tasks = data?.pages.flatMap((page) => page.list) ?? [];
  const groups = useMemo(() => groupByDay(tasks), [tasks]);

  const categoryOptions = useMemo<CategoryOption[]>(
    () => [{ label: '全部', value: null }, ...(categoryDict ?? [])],
    [categoryDict],
  );

  if (!ready) return null;

  const isEmpty = !isLoading && !isError && tasks.length === 0;
  const hasCondition = Boolean(search || category);
  const categoryLabel =
    categoryDict?.find((option) => option.value === category)?.label ??
    category;

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.navbar}>
          <div className={styles.navSide} />
          <h1 className={styles.navTitle}>我的任务</h1>
          <div className={styles.navActions}>
            <button
              type="button"
              className={styles.navButton}
              aria-label="搜索"
              onClick={() => searchRef.current?.focus()}
            >
              <SearchIcon size={20} />
            </button>
            <button
              type="button"
              className={`${styles.navButton} ${
                category ? styles.navButtonActive : ''
              }`}
              aria-label="筛选流程分类"
              onClick={() => setFilterVisible(true)}
            >
              <FilterIcon size={20} />
              {category && <i className={styles.filterDot} />}
            </button>
          </div>
        </div>

        <div className={styles.searchWrap}>
          <div className={styles.search}>
            <SearchIcon size={16} />
            <input
              ref={searchRef}
              className={styles.searchInput}
              value={keyword}
              placeholder="搜索流程名称、发起人"
              onChange={(event) => setKeyword(event.target.value)}
            />
            {keyword && (
              <button
                type="button"
                className={styles.searchClear}
                aria-label="清空"
                onClick={() => setKeyword('')}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className={styles.segments}>
          {SEGMENTS.map((segment) => {
            const active = segment.key === type;
            const count = counts?.[segment.key];
            return (
              <button
                key={segment.key}
                type="button"
                className={`${styles.segment} ${active ? styles.segmentActive : ''}`}
                onClick={() => {
                  if (active) return;
                  setType(segment.key);
                  // 分类跟着当前 Tab 的流程走，切 Tab 时清掉，避免筛出空列表
                  setCategory(null);
                }}
              >
                {segment.label}
                {count !== undefined && (
                  <span
                    className={`${styles.segmentCount} ${
                      active ? styles.segmentCountActive : ''
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {category && (
          <div className={styles.activeFilter}>
            <span className={styles.activeFilterText}>
              分类：{categoryLabel}
            </span>
            <button
              type="button"
              className={styles.activeFilterClear}
              onClick={() => setCategory(null)}
            >
              清除
            </button>
          </div>
        )}
      </header>

      <PullToRefresh
        onRefresh={async () => {
          await refetch();
        }}
      >
        <div className={styles.body}>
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

          {isEmpty && (
            <div className={styles.center}>
              <Empty
                description={hasCondition ? '没有匹配的任务' : '暂无任务'}
                imageStyle={{ width: 96 }}
              />
            </div>
          )}

          {groups.map((group) => (
            <section key={group.key || 'unknown'}>
              <div className={styles.groupHead}>
                <span>{group.label}</span>
                <span>{group.tasks.length} 项</span>
              </div>
              <div className={styles.groupBody}>
                {group.tasks.map((task) => (
                  <TaskCard key={task.id} task={task} type={type} />
                ))}
              </div>
            </section>
          ))}

          {tasks.length > 0 && (
            <InfiniteScroll
              loadMore={async () => {
                await fetchNextPage();
              }}
              hasMore={Boolean(hasNextPage)}
              threshold={120}
            >
              <div className={styles.more}>
                {isFetchingNextPage ? (
                  <>
                    <DotLoading /> 加载中
                  </>
                ) : hasNextPage ? (
                  '上拉加载更多'
                ) : (
                  '没有更多了'
                )}
              </div>
            </InfiniteScroll>
          )}
        </div>
      </PullToRefresh>

      <TabBar active="todo" todoBadge={counts?.todo} />

      <Popup
        visible={filterVisible}
        onMaskClick={() => setFilterVisible(false)}
        bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      >
        <div className={styles.sheet}>
          <div className={styles.sheetHead}>
            <span className={styles.sheetTitle}>流程分类</span>
            <button
              type="button"
              className={styles.sheetReset}
              onClick={() => setCategory(null)}
            >
              重置
            </button>
          </div>

          <div className={styles.categories}>
            {categoryOptions.map((option) => {
              const active = option.value === category;
              return (
                <button
                  key={option.value ?? '__all__'}
                  type="button"
                  className={`${styles.category} ${
                    active ? styles.categoryActive : ''
                  }`}
                  onClick={() => {
                    setCategory(option.value);
                    setFilterVisible(false);
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {categoryDict && categoryDict.length === 0 && (
            <div className={styles.sheetEmpty}>
              字典 flow_category 暂无分类项
            </div>
          )}
        </div>
      </Popup>
    </div>
  );
}
