/**
 * client（sys_oauth_client）的种子数据与内存存储。
 *
 * 单独拆出来是因为「菜单管理」的导入导出需要按 clientId 字符串反查 client 主键，
 * 而 mock/clients.ts 是路由模块（它的具名导出会被 umi 当成路由处理）。
 */
export type ClientRow = {
  id: number;
  clientId: string;
  clientSecret: string;
  scope?: string;
  authorizedGrantTypes: string;
  redirectUri: string;
  accessTokenValidity: number;
  refreshTokenValidity: number;
  status: 0 | 1;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: ClientRow[] = [
  {
    id: 1,
    clientId: 'web-app',
    clientSecret: 'secret123',
    scope: 'user:read,user:write,order:read,order:write',
    authorizedGrantTypes: 'password,refresh_token,client_credentials',
    redirectUri: 'https://example.com/callback',
    accessTokenValidity: 7200,
    refreshTokenValidity: 86400,
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-01-15T10:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    clientId: 'mobile-app',
    clientSecret: 'mobile_secret',
    scope: 'user:read,order:read',
    authorizedGrantTypes: 'password,refresh_token',
    redirectUri: 'app://callback',
    accessTokenValidity: 3600,
    refreshTokenValidity: 43200,
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-20T10:00:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    clientId: 'admin-console',
    clientSecret: 'admin_secret',
    scope:
      'user:read,user:write,order:read,order:write,product:read,product:write',
    authorizedGrantTypes: 'authorization_code,refresh_token,client_credentials',
    redirectUri: 'https://admin.example.com/callback',
    accessTokenValidity: 7200,
    refreshTokenValidity: 604800,
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-25T10:00:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    clientId: 'batch-job',
    clientSecret: 'batch_secret',
    scope: 'product:read,order:read',
    authorizedGrantTypes: 'client_credentials',
    redirectUri: '',
    accessTokenValidity: 1800,
    refreshTokenValidity: 0,
    status: 0,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T10:00:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
];

export const clientStore: ClientRow[] = [...seed];

let nextId = clientStore.reduce((max, c) => Math.max(max, c.id), 0) + 1;
export const newClientId = () => nextId++;

/**
 * umi 会把 mock/ 目录下每个文件的具名导出都当成路由处理（GET /xxx），
 * 导出原始类型（比如 number）会直接报错。这里用 default 导出把本文件
 * 标记成纯数据模块，具名导出照常被其它 mock 文件引用。
 */
export default {};
