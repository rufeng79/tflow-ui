/**
 * 流程查询
 *
 * 结构照设计稿 query.html，条件与字段对齐 Web 端 `admin/process/instance`：
 *   - 状态：进行中 / 已结束 / 已驳回 / 全部（running 与其它状态互斥，不能混传）
 *   - 结束时间：状态不是「进行中」时必填，后端按 endTimeStart / endTimeEnd 过滤
 *   - 更多条件：发起人、单号（单号就是 processInstanceId）
 *
 * 后端口径（RuntimeController#listInstances）：
 *   - 时间参数是 ISO-8601 日期时间，不是 `YYYY-MM-DD`
 *   - 结束时间只能查最近两个月（历史表是全量数据，不限时间等于全表扫）
 *   - 不支持按「流程分类」过滤，所以这里不给分类筛选项，免得筛了没效果
 *
 * 结果按发起时间倒序，滚动到底自动加载下一页。
 */

import { history } from '@@/exports';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Dialog, DotLoading, Empty, InfiniteScroll, Popup } from 'antd-mobile';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import {
  BackIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  FilterIcon,
  SearchIcon,
} from '@/components/icons';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getProcessNodes, listProcessInstances } from '@/services/runtime';
import type { ProcessInstanceItem, ProcessStatus } from '@/services/types';
import styles from './query.module.css';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE = 300;

/** 状态筛选项 → 后端 status 参数（undefined 表示不传，即全部） */
type StatusKey = 'running' | 'finished' | 'rejected' | 'all';

const STATUS_TABS: { key: StatusKey; label: string }[] = [
  { key: 'running', label: '进行中' },
  { key: 'finished', label: '已结束' },
  { key: 'rejected', label: '已驳回' },
  { key: 'all', label: '全部' },
];

function statusParam(key: StatusKey): string | undefined {
  if (key === 'running') return 'running';
  if (key === 'finished') return 'completed';
  if (key === 'rejected') return 'rejected';
  return undefined;
}

/** 列表状态标签：进行中 / 已通过 / 已驳回 / 已撤销 */
const STATUS_META: Record<ProcessStatus, { label: string; className: string }> =
  {
    running: { label: '进行中', className: 'tagInfo' },
    completed: { label: '已通过', className: 'tagSuccess' },
    rejected: { label: '已驳回', className: 'tagDanger' },
    cancelled: { label: '已撤销', className: 'tagMuted' },
  };

/** 快捷时间区间 */
type RangeKey = '7d' | '30d' | 'month';

const RANGE_TABS: { key: RangeKey; label: string }[] = [
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
  { key: 'month', label: '本月' },
];

function rangeOf(key: RangeKey): { start: string; end: string } {
  const today = dayjs();
  if (key === '7d') {
    return {
      start: today.subtract(6, 'day').format('YYYY-MM-DD'),
      end: today.format('YYYY-MM-DD'),
    };
  }
  if (key === '30d') {
    return {
      start: today.subtract(29, 'day').format('YYYY-MM-DD'),
      end: today.format('YYYY-MM-DD'),
    };
  }
  return {
    start: today.startOf('month').format('YYYY-MM-DD'),
    end: today.format('YYYY-MM-DD'),
  };
}

/** 后端要 ISO 日期时间；按「当天开始 / 当天结束」补齐时分秒 */
function toIsoDate(date: string, edge: 'start' | 'end'): string | undefined {
  const value = dayjs(date);
  if (!value.isValid()) return undefined;
  return (
    edge === 'start' ? value.startOf('day') : value.endOf('day')
  ).toISOString();
}

/** 结束时间最多只能查两个月（后端限制），给日期输入框一个下限 */
function twoMonthAgo(): string {
  return dayjs().subtract(2, 'month').format('YYYY-MM-DD');
}

export default function QueryPage() {
  const ready = useAuthGuard();

  const [status, setStatus] = useState<StatusKey>('running');
  /** 时间区间：默认本月，状态切回「进行中」时清空 */
  const [range, setRange] = useState(() => rangeOf('month'));
  const [rangeKey, setRangeKey] = useState<RangeKey>('month');
  const [moreOpen, setMoreOpen] = useState(false);
  const [startByName, setStartByName] = useState('');
  const [instanceNo, setInstanceNo] = useState('');
  const [keyword, setKeyword] = useState('');
  /** 当前展开详情的实例 */
  const [active, setActive] = useState<ProcessInstanceItem | null>(null);
  const [notice, setNotice] = useState('');

  const debouncedStartBy = useDebouncedValue(startByName, SEARCH_DEBOUNCE);
  const debouncedNo = useDebouncedValue(instanceNo, SEARCH_DEBOUNCE);

  /** 结束时间只在「非进行中」时参与过滤，也才必填 */
  const timeRequired = status !== 'running';

  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: [
        'instances',
        status,
        range.start,
        range.end,
        debouncedStartBy,
        debouncedNo,
        keyword,
      ],
      initialPageParam: 1,
      queryFn: ({ pageParam }) =>
        listProcessInstances({
          page: pageParam,
          size: PAGE_SIZE,
          status: statusParam(status),
          startByName: debouncedStartBy.trim() || undefined,
          processInstanceId: debouncedNo.trim() || keyword.trim() || undefined,
          endTimeStart: timeRequired
            ? toIsoDate(range.start, 'start')
            : undefined,
          endTimeEnd: timeRequired ? toIsoDate(range.end, 'end') : undefined,
        }),
      getNextPageParam: (lastPage, allPages) => {
        const loaded = allPages.reduce(
          (sum, page) => sum + page.list.length,
          0,
        );
        return loaded < lastPage.total ? allPages.length + 1 : undefined;
      },
      enabled: ready,
      staleTime: 30_000,
    });

  const items = useMemo(
    () => data?.pages.flatMap((page) => page.list) ?? [],
    [data],
  );
  const total = data?.pages[0]?.total ?? 0;

  const reset = () => {
    setStatus('running');
    setRange(rangeOf('month'));
    setRangeKey('month');
    setStartByName('');
    setInstanceNo('');
    setKeyword('');
    setMoreOpen(false);
  };

  if (!ready) return null;

  return (
    <div className={styles.page}>
      <header className={styles.navbar}>
        <button
          type="button"
          className={styles.navButton}
          aria-label="返回"
          onClick={() => history.back()}
        >
          <BackIcon size={22} />
        </button>
        <span className={styles.navTitle}>流程查询</span>
        <button type="button" className={styles.navText} onClick={reset}>
          重置
        </button>
      </header>

      <div className={styles.filters}>
        <div className={styles.filterRow}>
          <span className={styles.filterLabel}>
            <i className={styles.req}>*</i>状态
          </span>
          <div className={styles.chips}>
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`${styles.chip} ${
                  status === tab.key ? styles.chipActive : ''
                }`}
                onClick={() => {
                  setStatus(tab.key);
                  if (tab.key === 'running') {
                    setRangeKey('month');
                    setRange(rangeOf('month'));
                  }
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {timeRequired && (
          <div className={styles.filterRow}>
            <span className={styles.filterLabel}>
              <i className={styles.req}>*</i>结束时间
            </span>
            <div className={styles.range}>
              <input
                type="date"
                className={styles.rangeInput}
                value={range.start}
                min={twoMonthAgo()}
                max={range.end}
                onChange={(event) =>
                  setRange((previous) => ({
                    ...previous,
                    start: event.target.value,
                  }))
                }
              />
              <span className={styles.rangeSep}>至</span>
              <input
                type="date"
                className={styles.rangeInput}
                value={range.end}
                min={range.start}
                max={dayjs().format('YYYY-MM-DD')}
                onChange={(event) =>
                  setRange((previous) => ({
                    ...previous,
                    end: event.target.value,
                  }))
                }
              />
            </div>
            <div className={styles.chips}>
              {RANGE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`${styles.chip} ${styles.chipSm} ${
                    rangeKey === tab.key ? styles.chipActive : ''
                  }`}
                  onClick={() => {
                    setRangeKey(tab.key);
                    setRange(rangeOf(tab.key));
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          className={styles.moreToggle}
          onClick={() => setMoreOpen((value) => !value)}
        >
          <FilterIcon size={15} />
          更多条件（发起人 / 单号）
          <span
            className={`${styles.moreArrow} ${moreOpen ? styles.moreArrowOpen : ''}`}
          >
            <ChevronRightIcon size={13} />
          </span>
        </button>

        {moreOpen && (
          <div className={styles.moreBox}>
            <label className={styles.moreField}>
              <SearchIcon size={14} />
              <input
                type="search"
                value={startByName}
                placeholder="发起人（登录名）"
                onChange={(event) => setStartByName(event.target.value)}
              />
            </label>
            <label className={styles.moreField}>
              <SearchIcon size={14} />
              <input
                type="search"
                value={instanceNo}
                placeholder="单号（PROC-…）"
                onChange={(event) => setInstanceNo(event.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      <div className={styles.body}>
        {isLoading ? (
          <div className={styles.loading}>
            <DotLoading color="primary" />
          </div>
        ) : items.length === 0 ? (
          <Empty className={styles.empty} description="没有符合条件的流程" />
        ) : (
          <>
            <div className={styles.resultBar}>
              <span>
                共 {total} 条结果
                {timeRequired && (
                  <span className={styles.resultRange}>
                    {' '}
                    · {range.start} 至 {range.end}
                  </span>
                )}
              </span>
              <span>按发起时间倒序</span>
            </div>

            <div className={styles.list}>
              {items.map((item) => (
                <QueryItem key={item.id} item={item} onOpen={setActive} />
              ))}
            </div>

            <InfiniteScroll
              loadMore={async () => {
                if (!hasNextPage || isFetchingNextPage) return;
                await fetchNextPage();
              }}
              hasMore={Boolean(hasNextPage)}
            />
          </>
        )}
      </div>

      <QueryDetail
        item={active}
        onClose={() => setActive(null)}
        onNotice={setNotice}
      />

      <Dialog
        visible={Boolean(notice)}
        content={notice}
        closeOnAction
        onClose={() => setNotice('')}
        actions={[{ key: 'ok', text: '知道了', bold: true }]}
      />
    </div>
  );
}

/** 列表行：名字 + 状态 + 单号 + 发起人 / 时间 / 当前节点 */
function QueryItem({
  item,
  onOpen,
}: {
  item: ProcessInstanceItem;
  onOpen: (item: ProcessInstanceItem) => void;
}) {
  const meta = STATUS_META[item.status] ?? STATUS_META.running;
  const running = item.status === 'running';

  return (
    <button type="button" className={styles.item} onClick={() => onOpen(item)}>
      <div className={styles.itemTop}>
        <span className={styles.itemName}>
          {item.flowDefinitionName?.trim() || item.flowKey}
        </span>
        <span className={`${styles.tag} ${styles[meta.className]}`}>
          {meta.label}
        </span>
      </div>
      <div className={styles.itemNo}>{item.id}</div>
      <div className={styles.itemFoot}>
        <b>{item.startByName || '—'}</b>
        <span>·</span>
        <span>{dayjs(item.startTime).format('MM-DD HH:mm')} 发起</span>
        {running && item.currentTaskName && (
          <>
            <span>·</span>
            <span>当前：{item.currentTaskName}</span>
          </>
        )}
        {!running && item.endTime && (
          <>
            <span>·</span>
            <span>{dayjs(item.endTime).format('MM-DD HH:mm')} 结束</span>
          </>
        )}
      </div>
    </button>
  );
}

/**
 * 实例详情抽屉
 *
 * 查询结果多半不是「我的待办」，没法按 taskId 打开审批详情页，
 * 所以这里就地展示流程轨迹：发起时间、每个节点的处理人与意见、当前停在哪。
 */
function QueryDetail({
  item,
  onClose,
  onNotice,
}: {
  item: ProcessInstanceItem | null;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const { data: trace, isLoading } = useQuery({
    queryKey: ['process-nodes', item?.id],
    queryFn: () => getProcessNodes(item?.id as string),
    enabled: Boolean(item?.id),
    retry: false,
    staleTime: 30_000,
  });

  const meta = item ? (STATUS_META[item.status] ?? STATUS_META.running) : null;
  const nodes = trace?.nodeData ?? [];

  return (
    <Popup
      visible={Boolean(item)}
      onMaskClick={onClose}
      onClose={onClose}
      bodyStyle={{
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        maxHeight: '82vh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {item && (
        <>
          <div className={styles.sheetHead}>
            <div className={styles.sheetTitleWrap}>
              <span className={styles.sheetTitle}>
                {item.flowDefinitionName?.trim() || item.flowKey}
              </span>
              {meta && (
                <span className={`${styles.tag} ${styles[meta.className]}`}>
                  {meta.label}
                </span>
              )}
            </div>
            <button
              type="button"
              className={styles.sheetClose}
              aria-label="关闭"
              onClick={onClose}
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className={styles.sheetBody}>
            {/* 单号是 36 位 UUID，横向并排一定折行，改成上下排列 */}
            <div className={`${styles.sheetRow} ${styles.sheetRowBlock}`}>
              <span>单号</span>
              <b className={styles.sheetNo}>
                {item.id}
                <button
                  type="button"
                  className={styles.copyBtn}
                  aria-label="复制单号"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(item.id)
                      .then(() => onNotice('单号已复制'))
                      .catch(() =>
                        onNotice(`复制失败，请手动复制：${item.id}`),
                      );
                  }}
                >
                  <CopyIcon size={13} />
                </button>
              </b>
            </div>
            <div className={styles.sheetRow}>
              <span>发起人</span>
              <b>{item.startByName || '—'}</b>
            </div>
            <div className={styles.sheetRow}>
              <span>发起时间</span>
              <b>{dayjs(item.startTime).format('YYYY-MM-DD HH:mm')}</b>
            </div>
            {item.status === 'running' && (
              <div className={styles.sheetRow}>
                <span>当前节点</span>
                <b>
                  {[item.currentTaskName, item.currentAssigneeName]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </b>
              </div>
            )}
            {item.endTime && (
              <div className={styles.sheetRow}>
                <span>结束时间</span>
                <b>{dayjs(item.endTime).format('YYYY-MM-DD HH:mm')}</b>
              </div>
            )}

            <div className={styles.sheetSection}>流程轨迹</div>
            {isLoading ? (
              <div className={styles.sheetLoading}>
                <DotLoading color="primary" />
              </div>
            ) : nodes.length === 0 ? (
              <div className={styles.sheetEmpty}>暂无轨迹</div>
            ) : (
              <ol className={styles.timeline}>
                {nodes.map((node, index) => (
                  <li
                    className={styles.trace}
                    // biome-ignore lint/suspicious/noArrayIndexKey: 轨迹无稳定 id，顺序即时间顺序
                    key={`${node.nodeName}-${index}`}
                  >
                    <span
                      className={`${styles.dot} ${
                        node.endTime ? styles.dotDone : styles.dotActive
                      }`}
                    />
                    <div className={styles.traceBody}>
                      <div className={styles.traceTop}>
                        <span className={styles.traceName}>
                          {node.nodeName}
                        </span>
                        <span className={styles.traceTime}>
                          {node.startTime
                            ? dayjs(node.startTime).format('MM-DD HH:mm')
                            : ''}
                        </span>
                      </div>
                      <div className={styles.traceMeta}>
                        {node.assignee || '待认领'}
                        {node.remark ? ` · ${node.remark}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </Popup>
  );
}
