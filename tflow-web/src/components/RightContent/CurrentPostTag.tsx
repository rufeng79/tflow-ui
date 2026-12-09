import { IdcardOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Tag, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { listMyPosts } from '@/services/system/relations';

/**
 * 头部「当前登录岗位」标识。
 *
 * <p>取的是 {@code user_post.is_current} —— 用户「切换岗位」只改这个标记。
 * 这里展示的部门是<b>当前岗位所在的部门</b>，与 token、候选人圈选、数据权限同口径。
 * 例外：用户管理列表的「所属部门」列取默认岗位（{@code is_default}）的部门，两者不要混用。
 *
 * <p>拿不到岗位时按「未分配」展示：这种人没有部门归属，候选人圈选与数据权限都会失效，
 * 与其让头部空着，不如明确提示他去找管理员。
 */
const CurrentPostTag: React.FC = () => {
  const intl = useIntl();
  /** null = 还在加载 / 请求失败；空数组 = 确实没有岗位 */
  const [posts, setPosts] = useState<Sys.UserPost[] | null>(null);

  useEffect(() => {
    let alive = true;
    listMyPosts()
      .then((res) => {
        if (alive) {
          setPosts(res?.data ?? []);
        }
      })
      .catch(() => {
        // 失败就不占位，避免把「接口挂了」显示成「你没有岗位」
      });
    return () => {
      alive = false;
    };
  }, []);

  if (posts === null) {
    return null;
  }

  const current = posts.find((item) => item.isCurrent === 1);
  if (!current) {
    return (
      <Tooltip
        title={intl.formatMessage({
          id: 'pages.header.currentPostPlaceholderHint',
          defaultMessage: '当前账号没有在岗岗位，请联系管理员分配',
        })}
      >
        <Tag
          color="default"
          style={{
            marginInlineEnd: 0,
            display: 'inline-flex',
            alignItems: 'center',
            height: 24,
          }}
        >
          {intl.formatMessage({
            id: 'pages.header.currentPostPlaceholder',
            defaultMessage: '未分配岗位',
          })}
        </Tag>
      </Tooltip>
    );
  }

  const place = [current.deptName, current.postName]
    .filter((text) => text && text !== '-')
    .join(' / ');
  const hint = intl.formatMessage({
    id: 'pages.header.currentPostHint',
    defaultMessage: '当前登录岗位',
  });

  return (
    <Tooltip title={current.posName ? `${hint}：${current.posName}` : hint}>
      <Tag
        color="blue"
        icon={<IdcardOutlined />}
        style={{
          marginInlineEnd: 0,
          display: 'inline-flex',
          alignItems: 'center',
          height: 24,
        }}
      >
        {place || '-'}
      </Tag>
    </Tooltip>
  );
};

export default CurrentPostTag;
