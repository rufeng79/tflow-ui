import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockListMyPosts = vi.fn();
const mockQueryCurrentUser = vi.fn();
const mockRefreshToken = vi.fn();

vi.mock('@/services/system/relations', () => ({
  listMyPosts: mockListMyPosts,
}));

vi.mock('@/services/user/api', () => ({
  currentUser: mockQueryCurrentUser,
  refreshToken: mockRefreshToken,
}));

/** token 里记的是岗位 11 */
const profile = {
  id: 1,
  username: 'zhangsan',
  displayName: '张三',
  email: '',
  currentPostId: '11',
} as User.CurrentUser;

/** autoRefreshed 是模块级状态，每个用例重新加载模块 */
const loadEnsure = async () => {
  vi.resetModules();
  const mod = await import('./currentPost');
  return mod.ensureTokenCurrentPost;
};

describe('ensureTokenCurrentPost', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('token 里的岗位和库里一致时不续签', async () => {
    mockListMyPosts.mockResolvedValue({
      data: [{ postId: '11', isCurrent: 1 }],
    });
    const ensure = await loadEnsure();

    const result = await ensure(profile);

    expect(result).toBe(profile);
    expect(mockRefreshToken).not.toHaveBeenCalled();
  });

  it('不一致时续签并重新拉取用户信息', async () => {
    mockListMyPosts.mockResolvedValue({
      data: [
        { postId: '11', isCurrent: 0 },
        { postId: '12', isCurrent: 1 },
      ],
    });
    mockRefreshToken.mockResolvedValue({ success: true });
    mockQueryCurrentUser.mockResolvedValue({
      data: { ...profile, currentPostId: '12' },
    });
    const ensure = await loadEnsure();

    const result = await ensure(profile);

    expect(mockRefreshToken).toHaveBeenCalledTimes(1);
    expect(result?.currentPostId).toBe('12');
  });

  it('库里没有当前岗位时不续签', async () => {
    mockListMyPosts.mockResolvedValue({ data: [] });
    const ensure = await loadEnsure();

    await ensure(profile);

    expect(mockRefreshToken).not.toHaveBeenCalled();
  });

  it('岗位接口失败时保持原样，不影响登录态', async () => {
    mockListMyPosts.mockRejectedValue(new Error('network'));
    const ensure = await loadEnsure();

    const result = await ensure(profile);

    expect(result).toBe(profile);
    expect(mockRefreshToken).not.toHaveBeenCalled();
  });

  it('同一页面生命周期内最多自动续签一次', async () => {
    mockListMyPosts.mockResolvedValue({
      data: [{ postId: '12', isCurrent: 1 }],
    });
    mockRefreshToken.mockResolvedValue({ success: true });
    mockQueryCurrentUser.mockResolvedValue({ data: profile });
    const ensure = await loadEnsure();

    await ensure(profile);
    mockRefreshToken.mockClear();
    await ensure(profile);

    expect(mockRefreshToken).not.toHaveBeenCalled();
  });

  it('没有用户信息时直接返回 undefined', async () => {
    const ensure = await loadEnsure();

    expect(await ensure(undefined)).toBeUndefined();
    expect(mockListMyPosts).not.toHaveBeenCalled();
  });
});
