// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** 登录接口 POST /api/auth-server/login */
export async function login(
  body: User.LoginParams,
  options?: { [key: string]: any },
) {
  const formData = new URLSearchParams();
  Object.entries(body).forEach(([key, val]) => {
    formData.append(key, String(val));
  });

  return request('/api/auth-server/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    data: formData,
    ...(options || {}),
  });
}
