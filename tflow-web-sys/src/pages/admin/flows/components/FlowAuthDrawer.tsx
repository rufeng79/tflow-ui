import { useIntl } from '@umijs/max';
import {
  Alert,
  App,
  Button,
  Drawer,
  Empty,
  Select,
  Space,
  Spin,
  Tabs,
} from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import {
  getFlowAuths,
  listAuthPostCandidates,
  saveFlowAuths,
  searchAuthUserCandidates,
} from '@/services/flow/auths';

/** 把候选和「已选中但搜索结果里没有」的项合并成下拉选项 */
function mergeOptions(
  candidates: Flow.FlowAuthSubject[],
  selected: Flow.FlowAuthSubject[],
): { label: string; value: number }[] {
  const seen = new Set<number>();
  const result: { label: string; value: number }[] = [];
  for (const item of [...candidates, ...selected]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const suffix = item.deptName ? `（${item.deptName}）` : '';
    const code = item.code ? ` · ${item.code}` : '';
    result.push({ label: `${item.name}${suffix}${code}`, value: item.id });
  }
  return result;
}

/**
 * 流程授权抽屉 —— 决定「谁能发起这个流程」
 *
 * 两个页签分别维护岗位名单和用户名单，保存时整份替换。
 * 两个名单都为空表示不限制（任何有发起权限的人都能发起），
 * 所以页面上要明确提示这一点，避免「配了一半忘了配」被理解成禁止所有人。
 */
const FlowAuthDrawer: React.FC<{
  definition?: Flow.FlowDefinition;
  onClose: () => void;
  onSaved: () => void;
}> = ({ definition, onClose, onSaved }) => {
  const intl = useIntl();
  const { message } = App.useApp();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [postIds, setPostIds] = useState<number[]>([]);
  const [userIds, setUserIds] = useState<number[]>([]);
  const [postCandidates, setPostCandidates] = useState<Flow.FlowAuthSubject[]>(
    [],
  );
  const [userCandidates, setUserCandidates] = useState<Flow.FlowAuthSubject[]>(
    [],
  );
  const [selectedPosts, setSelectedPosts] = useState<Flow.FlowAuthSubject[]>(
    [],
  );
  const [selectedUsers, setSelectedUsers] = useState<Flow.FlowAuthSubject[]>(
    [],
  );
  const [userSearching, setUserSearching] = useState(false);

  // 打开时拉授权名单 + 岗位候选 + 默认的用户候选
  useEffect(() => {
    if (!definition) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getFlowAuths(definition.id),
      listAuthPostCandidates(),
      searchAuthUserCandidates(''),
    ])
      .then(([authRes, postRes, userRes]) => {
        if (cancelled) return;
        const auth = authRes?.data;
        const posts = auth?.posts ?? [];
        const users = auth?.users ?? [];
        setSelectedPosts(posts);
        setSelectedUsers(users);
        setPostIds(posts.map((item) => item.id));
        setUserIds(users.map((item) => item.id));
        setPostCandidates(postRes?.data ?? []);
        setUserCandidates(userRes?.data ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [definition]);

  const postOptions = useMemo(
    () => mergeOptions(postCandidates, selectedPosts),
    [postCandidates, selectedPosts],
  );
  const userOptions = useMemo(
    () => mergeOptions(userCandidates, selectedUsers),
    [userCandidates, selectedUsers],
  );

  /** 搜索用户：关键字变化时问后端，避免一次把整个租户的人拉下来 */
  const handleUserSearch = async (keyword: string) => {
    setUserSearching(true);
    try {
      const res = await searchAuthUserCandidates(keyword);
      setUserCandidates(res?.data ?? []);
    } finally {
      setUserSearching(false);
    }
  };

  const handleSave = async () => {
    if (!definition) return;
    setSaving(true);
    try {
      const res = await saveFlowAuths(definition.id, { postIds, userIds });
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.admin.flows.authSaveSuccess',
            defaultMessage: '授权已保存',
          }),
        );
        onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={
        definition
          ? intl.formatMessage(
              {
                id: 'pages.admin.flows.authDrawerTitle',
                defaultMessage: '流程授权：{name}',
              },
              { name: definition.name },
            )
          : ''
      }
      open={!!definition}
      onClose={onClose}
      size={720}
      destroyOnHidden
      extra={
        <Space>
          <Button onClick={onClose}>
            {intl.formatMessage({
              id: 'pages.system.common.cancel',
              defaultMessage: '取消',
            })}
          </Button>
          <Button type="primary" loading={saving} onClick={handleSave}>
            {intl.formatMessage({
              id: 'pages.system.common.save',
              defaultMessage: '保存',
            })}
          </Button>
        </Space>
      }
    >
      <Spin spinning={loading}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={intl.formatMessage({
            id: 'pages.admin.flows.authHint',
            defaultMessage:
              '岗位和用户都不选 = 不限制，任何有发起权限的人都能发起这个流程。',
          })}
        />
        <Tabs
          items={[
            {
              key: 'post',
              label: intl.formatMessage(
                {
                  id: 'pages.admin.flows.authPostTab',
                  defaultMessage: '岗位授权（{count}）',
                },
                { count: postIds.length },
              ),
              children: (
                <>
                  <Select
                    mode="multiple"
                    allowClear
                    showSearch
                    style={{ width: '100%' }}
                    placeholder={intl.formatMessage({
                      id: 'pages.admin.flows.authPostPlaceholder',
                      defaultMessage: '选择允许发起的岗位',
                    })}
                    optionFilterProp="label"
                    value={postIds}
                    onChange={(values: number[]) => setPostIds(values)}
                    options={postOptions}
                    notFoundContent={
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={intl.formatMessage({
                          id: 'pages.admin.flows.authNoPost',
                          defaultMessage: '没有可选岗位',
                        })}
                      />
                    }
                  />
                  <div style={{ marginTop: 12, color: '#8c8c8c' }}>
                    {intl.formatMessage({
                      id: 'pages.admin.flows.authPostTip',
                      defaultMessage:
                        '按「当前岗位」判断：用户切换到被授权的岗位后才能看到并发起这个流程。',
                    })}
                  </div>
                </>
              ),
            },
            {
              key: 'user',
              label: intl.formatMessage(
                {
                  id: 'pages.admin.flows.authUserTab',
                  defaultMessage: '用户授权（{count}）',
                },
                { count: userIds.length },
              ),
              children: (
                <>
                  <Select
                    mode="multiple"
                    allowClear
                    showSearch
                    style={{ width: '100%' }}
                    placeholder={intl.formatMessage({
                      id: 'pages.admin.flows.authUserPlaceholder',
                      defaultMessage: '按姓名或登录名搜索用户',
                    })}
                    filterOption={false}
                    onSearch={handleUserSearch}
                    loading={userSearching}
                    value={userIds}
                    onChange={(values: number[]) => setUserIds(values)}
                    options={userOptions}
                    notFoundContent={
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={intl.formatMessage({
                          id: 'pages.admin.flows.authNoUser',
                          defaultMessage: '没有匹配的用户',
                        })}
                      />
                    }
                  />
                  <div style={{ marginTop: 12, color: '#8c8c8c' }}>
                    {intl.formatMessage({
                      id: 'pages.admin.flows.authUserTip',
                      defaultMessage:
                        '按「登录账号」判断，与当前岗位无关 —— 换岗位也能发起。',
                    })}
                  </div>
                </>
              ),
            },
          ]}
        />
      </Spin>
    </Drawer>
  );
};

export default FlowAuthDrawer;
