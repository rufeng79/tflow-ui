// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/**
 * 归档流水（`bpm_archive_job`）。
 *
 * 一次调用做两件事，所以状态是「最后走到了哪一步」：
 * - 备份：1 备份成功 / 2 备份未完成 / 3 备份失败
 * - 清理：4 清理成功 / 5 清理未完成 / 6 清理失败
 * 0 是刚开始跑（进行中）。
 */
export type ArchiveJobStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ArchiveJob = {
  jobId: number;
  /** 备份窗口（复制到 *_his 的范围） */
  windowStart: string;
  windowEnd: string;
  /** 清理窗口（从热表删除的范围），比备份窗口早「保留天数」 */
  deleteStart: string;
  deleteEnd: string;
  /** 需要备份 / 已备份 / 未备份 */
  archiveTotal: number;
  instanceCount: number;
  archivePending: number;
  /** 需要删除 / 已删除 / 未删除 */
  purgeTotal: number;
  deletedCount: number;
  purgePending: number;
  status: ArchiveJobStatus;
  statusText: string;
  /** 不是「清理成功」就允许重跑 */
  rerunnable: boolean;
  errorMsg?: string | null;
  startAt: string;
  finishAt?: string | null;
};

export type ArchiveJobQuery = {
  page?: number;
  size?: number;
  status?: number;
  /** 备份窗口起点不早于（ISO-8601） */
  windowStartFrom?: string;
  /** 备份窗口终点不晚于（ISO-8601） */
  windowEndTo?: string;
};

type PageResult<T> = {
  success: boolean;
  data: {
    list: T[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/bpm-server/archive/jobs — 归档流水分页，最近的在前 */
export async function listArchiveJobs(
  params: ArchiveJobQuery,
  options?: { [key: string]: any },
) {
  return request<PageResult<ArchiveJob>>('/api/bpm-server/archive/jobs', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/bpm-server/archive/status — 两个位点 + 下一次的两个窗口 + 最近一次任务 */
export type ArchiveStatus = {
  /** 备份位点：已经备份到哪儿 */
  archiveWatermark?: string | null;
  /** 查询切换位点：这个时间之前的数据只在 *_his 里，查历史表 */
  queryBefore?: string | null;
  /** 下一次不带参数调用会备份的窗口 */
  nextWindowStart?: string | null;
  nextWindowEnd?: string | null;
  /** 下一次不带参数调用会清理的窗口 */
  nextDeleteStart?: string | null;
  nextDeleteEnd?: string | null;
  lastJob?: ArchiveJob | null;
};

/** 触发一次归档的窗口：两个都可以不传，接口按位点 / 保留天数补默认值 */
export type ArchiveRunBody = {
  /** 备份窗口（复制进 *_his）；不传 = 接着上次位点往后一天 */
  windowStart?: string;
  windowEnd?: string;
  /** 清理窗口（从热表删除）；不传 = 备份窗口往前推 retentionDays 天 */
  deleteStart?: string;
  deleteEnd?: string;
  retentionDays?: number;
  batchSize?: number;
  maxBatches?: number;
};

/** POST /api/bpm-server/archive/run — 立即备份 + 清理一个窗口（不传窗口走默认） */
export async function runArchive(
  body?: ArchiveRunBody,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: ArchiveJob }>(
    '/api/bpm-server/archive/run',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/**
 * POST /api/bpm-server/archive/jobs/:id/rerun — 重跑一个没成功的任务。
 *
 * 后端沿用原任务的两个窗口，不会因为隔了几天就跑到别的数据上；
 * 复制幂等、删除按历史表 id 也幂等，所以重跑只补没做完的部分。
 */
export async function rerunArchiveJob(
  jobId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: ArchiveJob }>(
    `/api/bpm-server/archive/jobs/${jobId}/rerun`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/archive/status — 两个位点 + 下一次的两个窗口 + 最近一次任务 */
export async function getArchiveStatus(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: ArchiveStatus }>(
    '/api/bpm-server/archive/status',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** 「创建历史表」的结果：本次建出来的 / 本来就有的 */
export type HisTableCreateResult = {
  /** 本次真正建出来的表 */
  created: string[];
  /** 已经存在、跳过的表 */
  existing: string[];
};

/**
 * POST /api/bpm-server/archive/his-tables — 创建历史分表。
 *
 * 历史表按完成时间每三个月一张（`bpm_his_xxx_2026q4`），表不会自己长出来。
 * 从**当前季度**开始往后建 `quarters` 个季度（含当前，默认 4 个 = 一年），
 * 每个季度 5 张：实例 / 任务 / 候选池 / 轨迹 / 日志。已存在的直接跳过，可以重复点。
 */
export async function createHisTables(
  quarters?: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: HisTableCreateResult }>(
    '/api/bpm-server/archive/his-tables',
    {
      method: 'POST',
      data: { quarters },
      ...(options || {}),
    },
  );
}
