import { listMyPosts } from '@/services/system/relations';
import {
  currentUser as queryCurrentUser,
  refreshToken,
} from '@/services/user/api';

/**
 * 校验 token 里的「当前登录岗位」是否还是库里的当前岗位。
 *
 * `GET /currentUser` 返回的 `currentPostId` 来自 JWT（旧值），
 * `GET /currentUser/posts` 里 `isCurrent = 1` 的那条是库里的真值。
 * 两者不一致说明用户切了岗但 token 还没换过来 —— 比如切岗后 refreshToken 失败、
 * 管理员在后台改了他的在岗岗位、或者换岗发生在别的标签页。
 *
 * 这时补一次续签，否则后端会一直按旧岗位的部门 / 公司 / 角色算数据。
 *
 * 同一页面生命周期内最多自动续签一次：token 里始终没有岗位时不能无限刷新，
 * 宁可让用户带着旧 token 用到下次手动登录。
 */

/** 是否已经自动续签过（页面刷新后重置） */
let autoRefreshed = false;

const sameId = (a?: number | string | null, b?: number | string | null) =>
  a != null && b != null && String(a) === String(b);

export const ensureTokenCurrentPost = async (
  profile?: User.CurrentUser,
): Promise<User.CurrentUser | undefined> => {
  if (!profile || autoRefreshed) {
    return profile;
  }

  let currentPostId: number | string | undefined;
  try {
    const res = await listMyPosts();
    currentPostId = res?.data?.find((post) => post.isCurrent === 1)?.postId;
  } catch {
    // 岗位接口挂了不影响登录态，保持原样
    return profile;
  }

  // 库里没有当前岗位（没分配岗位的人）就没什么可对齐的
  if (currentPostId == null || sameId(currentPostId, profile.currentPostId)) {
    return profile;
  }

  autoRefreshed = true;
  try {
    await refreshToken();
    return (await queryCurrentUser())?.data ?? profile;
  } catch {
    return profile;
  }
};
