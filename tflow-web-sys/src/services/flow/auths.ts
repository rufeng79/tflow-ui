// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** GET /api/bpm-server/flow/definition/:id/auths — 查询授权名单（岗位 + 用户） */
export async function getFlowAuths(
  flowDefinitionId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowAuth }>(
    `/api/bpm-server/flow/definition/${flowDefinitionId}/auths`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/**
 * PUT /api/bpm-server/flow/definition/:id/auths — 保存授权名单
 *
 * 整份替换：请求里没有的岗位 / 用户会被移除；两组都传空数组表示「不限制」。
 */
export async function saveFlowAuths(
  flowDefinitionId: number,
  body: { postIds: number[]; userIds: number[] },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowAuth }>(
    `/api/bpm-server/flow/definition/${flowDefinitionId}/auths`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/flow/auth-candidates/posts — 岗位候选（当前租户全部启用岗位） */
export async function listAuthPostCandidates(
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowAuthSubject[] }>(
    '/api/bpm-server/flow/auth-candidates/posts',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/flow/auth-candidates/users — 用户候选（按用户名 / 姓名搜索） */
export async function searchAuthUserCandidates(
  keyword?: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowAuthSubject[] }>(
    '/api/bpm-server/flow/auth-candidates/users',
    {
      method: 'GET',
      params: { keyword },
      ...(options || {}),
    },
  );
}
