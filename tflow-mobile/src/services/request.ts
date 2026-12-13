import { devMockResponse, isDevPreview } from '@/utils/devPreview';
import type { ApiResult } from './types';

/** 刷新会话：refresh_token 由浏览器 Cookie 自动带上 */
const REFRESH_URL = '/api/sys-server/refreshToken';

/** 业务错误：携带 errorCode / data 供调用方按业务码分支处理 */
export interface BizErrorInfo {
  errorCode?: string;
  errorMessage?: string;
  data?: unknown;
}

export class BizError extends Error {
  info: BizErrorInfo;

  constructor(message: string, info: BizErrorInfo) {
    super(message);
    this.name = 'BizError';
    this.info = info;
  }
}

/** 内部标记：HTTP 401，交给 request() 统一做续签 */
class UnauthorizedError extends Error {
  constructor() {
    super('UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export interface RequestConfig {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: unknown;
  /** multipart 上传：传了就不自己设 Content-Type，交给浏览器补 boundary */
  formData?: FormData;
  params?: Record<string, unknown>;
  /** 只探测登录态：续签失败后不自动跳登录页 */
  silent?: boolean;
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

/**
 * 单次请求：发 fetch + 解包后端 Result<T>，不处理 401。
 * 401 以内部错误上抛，由 request() 决定是否续签重试。
 */
async function requestOnce<T>(config: RequestConfig): Promise<T> {
  const { url, method = 'GET', data, formData, params } = config;

  const mocked = devMockResponse(url, params);
  if (mocked !== undefined) {
    return mocked as T;
  }

  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (formData) {
    // 有 FormData 时不能手写 Content-Type，否则缺 boundary 后端解析会失败
    body = formData;
  } else {
    headers['Content-Type'] = 'application/json';
    if (data !== undefined) body = JSON.stringify(data);
  }

  let response: Response;
  try {
    response = await fetch(`${url}${buildQuery(params)}`, {
      method,
      headers,
      body,
      // 登录态、access_token、refresh_token 全部走 Cookie
      credentials: 'include',
    });
  } catch {
    throw new Error('网络异常，请检查网络后重试');
  }

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  let payload: ApiResult<T>;
  try {
    payload = (await response.json()) as ApiResult<T>;
  } catch {
    const message = `服务返回异常（HTTP ${response.status}）`;
    throw new BizError(message, { errorMessage: message });
  }

  if (!payload?.success) {
    const message =
      payload?.errorMessage || `请求失败（HTTP ${response.status}）`;
    throw new BizError(message, {
      errorCode: payload?.errorCode,
      errorMessage: payload?.errorMessage,
      data: payload?.data,
    });
  }

  return payload.data as T;
}

/**
 * 会话续签：单飞（同一时刻只发一次 refresh）+ 等待队列。
 * 并发请求拿到 401 后共用同一次续签结果，避免重复刷新把 refresh_token 冲掉。
 */
let isRefreshing = false;
let waiters: Array<(success: boolean) => void> = [];

async function refreshSession(): Promise<boolean> {
  if (isRefreshing) {
    return new Promise<boolean>((resolve) => {
      waiters.push(resolve);
    });
  }

  isRefreshing = true;
  let success = false;
  try {
    await requestOnce({ url: REFRESH_URL, method: 'PUT' });
    success = true;
    return true;
  } catch {
    return false;
  } finally {
    isRefreshing = false;
    const pending = waiters;
    waiters = [];
    pending.forEach((notify) => {
      notify(success);
    });
  }
}

/**
 * 取附件的二进制内容。
 *
 * 不直接给 `<a href>` 用，是因为移动端和微信 WebView 对「链接打开附件」
 * 的处理很不可靠：响应带 `Content-Disposition: attachment` 时新标签页只会闪一下，
 * `<a download>` 也常被忽略。这里统一取回 Blob，交给页面自己决定预览还是保存。
 */
async function requestBlobOnce(url: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: 'include' });
  } catch {
    throw new Error('网络异常，请检查网络后重试');
  }

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    const message = `附件获取失败（HTTP ${response.status}）`;
    throw new BizError(message, { errorMessage: message });
  }

  const contentType = (
    response.headers.get('content-type') ?? ''
  ).toLowerCase();

  // 附件不存在 / 无权限时后端仍回 200 + Result JSON，这里要识别出来，
  // 否则会把一段错误 JSON 当成文件内容存下来
  if (contentType.includes('application/json')) {
    const text = await response.text();
    let code: string | undefined;
    let message = '附件不存在或已被删除';
    try {
      const payload = JSON.parse(text) as {
        errorCode?: string;
        errorMessage?: string;
      };
      code = payload?.errorCode;
      message = payload?.errorMessage || message;
    } catch {
      // 不是合法 JSON，按原文兜底
      message = text.slice(0, 120) || message;
    }
    throw new BizError(message, { errorCode: code, errorMessage: message });
  }

  return await response.blob();
}

/** 取二进制内容，401 时续签一次再重放 */
export async function requestBlob(url: string): Promise<Blob> {
  try {
    return await requestBlobOnce(url);
  } catch (error) {
    if (!(error instanceof UnauthorizedError)) throw error;

    const refreshed = await refreshSession();
    if (!refreshed) {
      redirectToLogin();
      throw sessionExpiredError();
    }
    return await requestBlobOnce(url);
  }
}

/**
 * 跳 OAuth2 登录入口。
 * 后端按 client type 把移动端导向 web-auth 的 /auth-server/h5/user/login，
 * 登录完成后再由 web-auth 带回 redirect_uri。
 */
export function redirectToLogin(): void {
  if (isDevPreview() || typeof window === 'undefined') return;
  const path = window.location.pathname;
  if (path === '/api/sys-server/login' || path.startsWith('/auth-server/')) {
    return;
  }
  const from = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  window.location.href = `/api/sys-server/login?redirect_uri=${encodeURIComponent(from)}`;
}

function sessionExpiredError(): BizError {
  return new BizError('登录已过期，请重新登录', { errorCode: 'UNAUTHORIZED' });
}

/**
 * 统一请求入口。
 *
 * 401 时按 web-sys 的 requestErrorConfig 模式处理：
 * 续签会话 → 重放原请求；续签失败（refresh_token 也过期）→ 跳 OAuth2 登录入口。
 */
export async function request<T>(config: RequestConfig): Promise<T> {
  try {
    return await requestOnce<T>(config);
  } catch (error) {
    if (!(error instanceof UnauthorizedError)) {
      throw error;
    }

    const refreshed = await refreshSession();
    if (!refreshed) {
      if (!config.silent) redirectToLogin();
      throw sessionExpiredError();
    }

    // 续签成功，重放原请求；只重放一次，避免 refresh 无效时死循环
    try {
      return await requestOnce<T>(config);
    } catch (retryError) {
      if (retryError instanceof UnauthorizedError) {
        if (!config.silent) redirectToLogin();
        throw sessionExpiredError();
      }
      throw retryError;
    }
  }
}
