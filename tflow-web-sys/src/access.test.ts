import { describe, expect, it } from 'vitest';
import access from './access';

describe('access', () => {
  it('should expose canUserView true when permissionMap grants it', () => {
    const initialState = {
      currentUser: {
        id: 1,
        username: 'admin',
        displayName: '系统管理员',
        email: 'admin@tjava.local',
      },
      permissionMap: { 'user:menu:view': true },
    };

    const result = access(initialState);

    expect(result.canUserView).toBe(true);
    // canAdmin 现在同步自 user:menu:view，便于向后兼容
    expect(result.canAdmin).toBe(true);
  });

  it('should default every permission to false when permissionMap is empty', () => {
    const initialState = {
      currentUser: {
        id: 2,
        username: 'user',
        displayName: '普通用户',
        email: 'user@tjava.local',
      },
      permissionMap: {},
    };

    const result = access(initialState);

    expect(result.canAdmin).toBe(false);
    expect(result.canUserView).toBe(false);
    expect(result.canPermissionCreate).toBe(false);
  });

  it('should default every permission to false when permissionMap is undefined', () => {
    const initialState = {
      currentUser: {
        id: 3,
        username: 'guest',
        displayName: '访客',
        email: 'guest@tjava.local',
      },
    };

    const result = access(initialState);

    expect(result.canAdmin).toBe(false);
    expect(result.canUserView).toBe(false);
  });

  it('should read permissions from permissionMap regardless of currentUser', () => {
    // 权限码是一个独立的 channel；currentUser 缺席不影响 bool(code)
    // （是否登录由路由 / getInitialState 另作判断，不在 access() 范围）
    const initialState = {
      currentUser: undefined,
      permissionMap: { 'user:menu:view': true },
    };

    const result = access(initialState);

    expect(result.canUserView).toBe(true);
    expect(result.canAdmin).toBe(true);
  });

  it('should default every permission to false when initialState is undefined', () => {
    const result = access(undefined);

    expect(result.canAdmin).toBeFalsy();
    expect(result.canUserView).toBeFalsy();
  });
});
