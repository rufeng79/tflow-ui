import { history } from '@@/exports';
import { devMockResponse, isDevPreview } from '@/utils/devPreview';
import type { ApiResult } from './types';

const ACCESS_TOKEN_KEY = 'tflow_access_token';
const REFRESH_TOKEN_KEY = 'tflow_refresh_token';

export function getToken(): string {
  return localStorage.getItem(ACCESS_TOKEN_KEY) || '';
}

export function getRefreshToken(): string {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || '';
}

export function setToken(accessToken: string, refreshToken?: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.append(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

interface RequestConfig {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: unknown;
  params?: Record<string, unknown>;
  /** 默认带 Authorization，登录接口传 false */
  auth?: boolean;
}

/**
 * 统一请求
 *
 * 解包后端 Result<T>：success !== true 一律抛错，调用方只处理业务数据。
 * 401 清 token 并跳登录页 —— H5 没有别的恢复手段，必须显式跳转。
 */
export async function request<T>(config: RequestConfig): Promise<T> {
  const { url, method = 'GET', data, params, auth = true } = config;

  // 开发期 UI 预览：命中 mock 就直接返回，不打网络
  const mocked = devMockResponse(url, params);
  if (mocked !== undefined) {
    return mocked as T;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${url}${buildQuery(params)}`, {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  } catch {
    throw new Error('网络异常，请检查网络后重试');
  }

  if (response.status === 401) {
    // 预览模式下 token 是占位的，不清也不跳，让页面停在原地看错误态
    if (!isDevPreview()) {
      clearToken();
      history.replace('/login');
    }
    throw new Error('登录已过期，请重新登录');
  }

  let body: ApiResult<T>;
  try {
    body = (await response.json()) as ApiResult<T>;
  } catch {
    throw new Error(`服务返回异常（HTTP ${response.status}）`);
  }

  if (!body?.success) {
    throw new Error(
      body?.errorMessage || `请求失败（HTTP ${response.status}）`,
    );
  }

  return body.data as T;
}
