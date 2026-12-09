declare global {
  interface Window {
    __POWERED_BY_QIANKUN__?: boolean;
  }
}

export const isQiankunEnv = () => !!window.__POWERED_BY_QIANKUN__;