export default [
  {
    path: '/',
    layout: false,
    component: './user/login',
  },
  {
    path: '/user/login',
    layout: false,
    component: './user/login',
  },
  // 移动端：后端 OAuth2 按 X-Client-Type: mobile 重定向到这里
  {
    path: '/h5/user/login',
    layout: false,
    component: './user/login/h5',
  },
];
