import { useEffect, useState } from 'react';
import { isLoggedIn } from '@/services/auth';
import { redirectToLogin } from '@/services/request';
import { isDevPreview } from '@/utils/devPreview';

/**
 * 页面级登录守卫
 *
 * 登录态以 Cookie 为准，需要问后端确认。
 * 检查期间返回 false，页面先渲染空内容；确认未登录时跳 OAuth2 入口，
 * 由后端导向 web-auth 的 H5 登录页。
 *
 * 开发期带 `?preview` 访问时不校验登录，用于只调 UI 的场景。
 */
export function useAuthGuard(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (isDevPreview()) {
        if (active) setReady(true);
        return;
      }
      const loggedIn = await isLoggedIn();
      if (!active) return;
      if (!loggedIn) {
        redirectToLogin();
        return;
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  return ready;
}
