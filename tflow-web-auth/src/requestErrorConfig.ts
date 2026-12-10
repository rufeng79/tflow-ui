import type { RequestConfig } from '@umijs/max';

interface ResponseStructure {
  success?: boolean;
  data?: unknown;
  errorCode?: string | number;
  errorMessage?: string;
}

/**
 * 登录页用 skipErrorHandler 自己处理业务错误码（MFA-TOTP-REQUIRED 等），
 * 这里只负责把 success:false 包装成带 error.info 的错误，不做重定向。
 */
export const errorConfig: RequestConfig = {
  errorConfig: {
    errorThrower: (res) => {
      const { success, data, errorCode, errorMessage } =
        res as unknown as ResponseStructure;
      if (success === false) {
        const error: any = new Error(errorMessage || '请求失败');
        error.name = 'BizError';
        error.info = { errorCode, errorMessage, data };
        throw error;
      }
    },
  },
};
