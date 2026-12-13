/**
 * 最近发起的流程
 *
 * 设计稿的「最近使用」没有服务端接口，按本机使用习惯记一份：
 * 只存 flowKey / name / category，发版或换设备不影响正确性（点开还是走接口）。
 */

const STORAGE_KEY = 'tflow:recent-flows';
/** 横向卡片一行放得下的数量 */
const MAX_RECENT = 6;

export interface RecentFlow {
  flowKey: string;
  name: string;
  category?: string;
}

export function readRecentFlows(): RecentFlow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentFlow =>
        Boolean(item) &&
        typeof (item as RecentFlow).flowKey === 'string' &&
        typeof (item as RecentFlow).name === 'string',
    );
  } catch {
    return [];
  }
}

/** 记一次使用：已存在就提到最前，超出上限的丢掉 */
export function pushRecentFlow(flow: RecentFlow): void {
  if (typeof window === 'undefined') return;
  const rest = readRecentFlows().filter(
    (item) => item.flowKey !== flow.flowKey,
  );
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([flow, ...rest].slice(0, MAX_RECENT)),
    );
  } catch {
    // 无痕模式 / 存储满了：记不住就算了，不影响发起
  }
}
