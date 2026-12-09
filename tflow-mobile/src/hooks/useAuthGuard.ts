import { history } from '@@/exports';
import { useEffect, useState } from 'react';
import { isLoggedIn } from '@/services/auth';
import { ensurePreviewToken, isDevPreview } from '@/utils/devPreview';

/**
 * 页面级登录守卫
 *
 * 返回 false 时页面先渲染空内容，effect 里跳登录页 —— 避免未登录状态
 * 闪一下页面骨架再跳走。
 *
 * 开发期带 `?preview` 访问时不校验登录，用于只调 UI 的场景。
 */
export function useAuthGuard(): boolean {
  const [ready] = useState(() => isDevPreview() || isLoggedIn());

  useEffect(() => {
    ensurePreviewToken();
    if (!isDevPreview() && !isLoggedIn()) {
      history.replace('/login');
    }
  }, []);

  return ready;
}
