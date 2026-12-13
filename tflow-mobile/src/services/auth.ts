import { isDevPreview } from '@/utils/devPreview';
import { request } from './request';
import type { CurrentUser } from './types';

/**
 * 最近一次拿到的登录用户
 *
 * 守卫、工作台、我的页都会请求 currentUser，这里存一份进程内快照：
 * 详情页首屏判断「任务是不是我的」时可以先用已知的值，
 * 不用等第二次请求回来，审批按钮不会先消失再冒出来。
 */
let cachedUser: CurrentUser | undefined;

export function getCachedCurrentUser(): CurrentUser | undefined {
  return cachedUser;
}

export async function getCurrentUser(options?: {
  silent?: boolean;
}): Promise<CurrentUser> {
  const user = await request<CurrentUser>({
    url: '/api/sys-server/currentUser',
    silent: options?.silent,
  });
  if (user) cachedUser = user;
  return user;
}

/**
 * 登录态以 Cookie 为准，只能问后端确认。
 * silent 探测：401 时仍会尝试续签，但续签失败不跳登录页，由调用方决定去向。
 */
export async function isLoggedIn(): Promise<boolean> {
  if (isDevPreview()) return true;
  try {
    await getCurrentUser({ silent: true });
    return true;
  } catch {
    return false;
  }
}

/** 退出登录：通知后端清会话 Cookie */
export async function logout(): Promise<void> {
  try {
    await request({
      url: '/api/sys-server/logout',
      method: 'POST',
      silent: true,
    });
  } catch {
    // 退出接口失败不阻塞本地跳转
  }
}
