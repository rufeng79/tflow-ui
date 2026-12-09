import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import './global.css';

/**
 * 移动端的缓存取值：
 *   - 待办列表切回前台要能看到新任务，staleTime 给 30s，不必每次打接口
 *   - 审批写操作统一在 mutation 里 invalidateQueries
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: true,
    },
  },
});

export function rootContainer(container: ReactNode) {
  return (
    <QueryClientProvider client={queryClient}>{container}</QueryClientProvider>
  );
}

/**
 * 注册 Service Worker
 *
 * 只在生产构建下注册 —— 开发期开 SW 会让热更新拿不到新文件，
 * 而且缓存了旧壳之后很难排查「为什么改了没生效」。
 */
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // 注册失败不影响使用，浏览器直接走网络
    });
  });
}
