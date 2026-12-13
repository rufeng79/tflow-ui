/**
 * 发起流程（底部导航「发起」）
 *
 * 结构照设计稿 start.html：
 *   吸顶搜索框 → 最近使用（本机记录）→ 按流程分类分组的可发起流程列表
 *
 * 点击进入填单页 `/start-form/:flowKey`，那里按启动表单 schema 渲染表单。
 */

import { history } from '@@/exports';
import { useInfiniteQuery } from '@tanstack/react-query';
import { DotLoading, Empty, InfiniteScroll } from 'antd-mobile';
import { useMemo, useState } from 'react';
import { ChevronRightIcon, FlowIcon, SearchIcon } from '@/components/icons';
import { TabBar } from '@/components/TabBar';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { listStartableProcesses } from '@/services/runtime';
import type { StartableProcess } from '@/services/types';
import {
  pushRecentFlow,
  type RecentFlow,
  readRecentFlows,
} from '@/utils/recentFlows';
import styles from './start.module.css';

const PAGE_SIZE = 20;
/** 输入停顿 300ms 再发请求 */
const SEARCH_DEBOUNCE = 300;

/** 图标底色：按分类名稳定取一个色，同一个分类每次进页面颜色一致 */
const TONES = ['blue', 'teal', 'amber', 'violet', 'rose', 'gray'] as const;

function toneOf(category: string): string {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash * 31 + category.charCodeAt(i)) % 997;
  }
  return TONES[hash % TONES.length];
}

/** 分类名：后端没填分类的归到「其他」 */
function categoryOf(flow: { category?: string }): string {
  return flow.category?.trim() || '其他';
}

interface FlowGroup {
  category: string;
  flows: StartableProcess[];
}

export default function StartPage() {
  const ready = useAuthGuard();
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebouncedValue(keyword, SEARCH_DEBOUNCE);
  const [recent, setRecent] = useState<RecentFlow[]>(() => readRecentFlows());

  const search = debouncedKeyword.trim();

  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['startable', search],
      initialPageParam: 1,
      queryFn: ({ pageParam }) =>
        listStartableProcesses({
          page: pageParam,
          size: PAGE_SIZE,
          name: search || undefined,
        }),
      getNextPageParam: (lastPage, allPages) => {
        const loaded = allPages.reduce(
          (sum, page) => sum + page.list.length,
          0,
        );
        return loaded < lastPage.total ? allPages.length + 1 : undefined;
      },
      enabled: ready,
      staleTime: 60_000,
    });

  const flows = useMemo(
    () => data?.pages.flatMap((page) => page.list) ?? [],
    [data],
  );

  /** 按分类分组，保持后端返回的顺序 */
  const groups = useMemo<FlowGroup[]>(() => {
    const index = new Map<string, StartableProcess[]>();
    flows.forEach((flow) => {
      const category = categoryOf(flow);
      const list = index.get(category) ?? [];
      list.push(flow);
      index.set(category, list);
    });
    return [...index.entries()].map(([category, list]) => ({
      category,
      flows: list,
    }));
  }, [flows]);

  const open = (flow: { flowKey: string; name: string; category?: string }) => {
    pushRecentFlow({
      flowKey: flow.flowKey,
      name: flow.name,
      category: flow.category,
    });
    setRecent(readRecentFlows());
    history.push(`/start-form/${encodeURIComponent(flow.flowKey)}`);
  };

  if (!ready) return null;

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.navbar}>
          <span className={styles.navTitle}>发起流程</span>
        </div>
        <div className={styles.searchRow}>
          <span className={styles.searchIcon}>
            <SearchIcon size={17} />
          </span>
          <input
            className={styles.searchInput}
            type="search"
            value={keyword}
            placeholder="搜索流程名称"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
      </header>

      <div className={styles.body}>
        {/* 搜索时不给「最近使用」添乱，直接看结果 */}
        {!search && recent.length > 0 && (
          <>
            <div className={styles.sectionLabel}>最近使用</div>
            <div className={styles.recent}>
              {recent.map((flow) => (
                <button
                  key={flow.flowKey}
                  type="button"
                  className={styles.recentItem}
                  onClick={() => open(flow)}
                >
                  <span
                    className={`${styles.recentIcon} ${
                      styles[`tone_${toneOf(categoryOf(flow))}`]
                    }`}
                  >
                    <FlowIcon size={18} />
                  </span>
                  <span className={styles.recentName}>{flow.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {isLoading ? (
          <div className={styles.loading}>
            <DotLoading color="primary" />
          </div>
        ) : groups.length === 0 ? (
          <Empty
            className={styles.empty}
            description={search ? '没有匹配的流程' : '暂无可发起的流程'}
          />
        ) : (
          groups.map((group) => (
            <section key={group.category}>
              <div className={styles.catTitle}>{group.category}</div>
              <div className={styles.flowList}>
                {group.flows.map((flow) => (
                  <button
                    key={flow.flowKey}
                    type="button"
                    className={styles.flowCell}
                    onClick={() => open(flow)}
                  >
                    <span
                      className={`${styles.flowIcon} ${
                        styles[`tone_${toneOf(group.category)}`]
                      }`}
                    >
                      <FlowIcon size={19} />
                    </span>
                    <span className={styles.flowMain}>
                      <span className={styles.flowName}>{flow.name}</span>
                      <span className={styles.flowDesc}>
                        {flow.description?.trim() ||
                          flow.deployedVersionName ||
                          '点击发起'}
                      </span>
                    </span>
                    <span className={styles.flowArrow}>
                      <ChevronRightIcon size={15} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))
        )}

        <InfiniteScroll
          loadMore={async () => {
            if (!hasNextPage || isFetchingNextPage) return;
            await fetchNextPage();
          }}
          hasMore={Boolean(hasNextPage)}
        />
      </div>

      <TabBar active="start" />
    </div>
  );
}
