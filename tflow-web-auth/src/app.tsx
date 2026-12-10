import type { RequestConfig } from '@umijs/max';
import { errorConfig } from './requestErrorConfig';

export const request: RequestConfig = {
  ...errorConfig,
};
