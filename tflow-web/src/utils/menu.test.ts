import { describe, expect, it } from 'vitest';
import { buildMenuRoutes } from './menu';
import { initCurrentTenantId, setCurrentTenantId } from './tenantContext';

const node = (
  overrides: Partial<Sys.PermissionNode> & { id: number },
): Sys.PermissionNode => ({
  clientId: 1,
  permCode: `menu:${overrides.id}`,
  permName: `menu-${overrides.id}`,
  permType: 'menu',
  path: `/menu-${overrides.id}`,
  sort: overrides.id,
  ...overrides,
});

/** 平台用户登录后：当前商户默认是平台自己 */
const loginAsPlatformUser = () => initCurrentTenantId({ id: 100, tenantId: 1 });

describe('buildMenuRoutes', () => {
  it('平台管理视角下展示商户管理菜单', () => {
    loginAsPlatformUser();
    const routes = buildMenuRoutes([node({ id: 1, path: '/tenants' })]);
    expect(routes.map((r) => r.path)).toEqual(['/tenants']);
  });

  it('切到其他商户后隐藏商户管理菜单，其余菜单不受影响', () => {
    loginAsPlatformUser();
    setCurrentTenantId(2, 100);
    const routes = buildMenuRoutes([
      node({ id: 1, path: '/tenants' }),
      node({ id: 2, path: '/clients' }),
      node({ id: 3, path: '/supplier', isPlatformOnly: 1 }),
      node({ id: 4, path: '/process', children: [node({ id: 5 })] }),
    ]);
    expect(routes.map((r) => r.path)).toEqual(['/clients', '/process']);
    expect(routes[1].children?.map((c) => c.path)).toEqual(['/menu-5']);
  });

  it('忽略非菜单类型与没有路径的节点', () => {
    loginAsPlatformUser();
    const routes = buildMenuRoutes([
      node({ id: 1, permType: 'button' }),
      node({ id: 2, path: undefined }),
      node({ id: 3 }),
    ]);
    expect(routes.map((r) => r.path)).toEqual(['/menu-3']);
  });
});
