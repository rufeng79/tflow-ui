/**
 * Mock 工具函数和数据
 * mock/user.ts 共享的公共数据和方法
 */

/**
 * 当前用户的权限，'' 代表未登录
 */
let access = '';

export function getAccess(): string {
  return access;
}

export function setAccess(role: string): void {
  access = role;
}

/**
 * 模拟异步延迟
 */
export const waitTime = (time: number = 100): Promise<boolean> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(true), time);
  });