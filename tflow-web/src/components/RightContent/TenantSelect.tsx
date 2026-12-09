import { ShopOutlined } from '@ant-design/icons';
import { useIntl, history, useModel } from '@umijs/max';
import { Select } from 'antd';
import React, { useEffect, useState } from 'react';
import { listAllTenants } from '@/services/system/tenants';
import { isPlatformOnlyMenuPath } from '@/utils/menu';
import {
  getCurrentTenantId,
  PLATFORM_TENANT_ID,
  setCurrentTenantId,
} from '@/utils/tenantContext';

/**
 * 顶栏「当前商户」切换下拉。
 *
 * 只有平台用户（tenantId = 1）能看见 —— 其他用户的商户由登录态决定，
 * 没有切换的余地。选中后 id 存进 tenantContext，请求拦截器会带上
 * `X-Tenant-ID` 请求头，后端按这个商户返回数据。
 *
 * 下拉必选：默认选中当前用户自己的租户（平台管理），不能清空。
 */
export const TenantSelect: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const tenantId = initialState?.currentUser?.tenantId;
  const userId = initialState?.currentUser?.id;

  // 非平台用户不显示这个下拉
  if (Number(tenantId) !== PLATFORM_TENANT_ID) {
    return null;
  }

  return <TenantSelectInner userId={userId} ownTenantId={tenantId} />;
};

/** 平台用户看到的下拉本体。拆成独立组件，保证 Hook 顺序稳定 */
const TenantSelectInner: React.FC<{
  userId?: number | string;
  /** 当前用户自己的租户 id，作为默认值 */
  ownTenantId?: string | number;
}> = ({ userId, ownTenantId }) => {
  const [tenants, setTenants] = useState<Sys.Tenant[]>([]);
  // 没存过就默认当前用户自己的租户
  const intl = useIntl();
  const [value, setValue] = useState<string>(
    () => getCurrentTenantId() ?? String(ownTenantId ?? PLATFORM_TENANT_ID),
  );

  useEffect(() => {
    listAllTenants().then((res) => {
      setTenants(res?.data ?? []);
    });
  }, []);

  const handleChange = (next: string) => {
    setCurrentTenantId(next, userId);
    setValue(next);
    // 切到非平台商户后，平台专属页面（如商户管理）不再对当前视角开放，
    // 先回到工作台，避免刷新后落在 403
    if (
      next !== String(PLATFORM_TENANT_ID) &&
      isPlatformOnlyMenuPath(history.location.pathname)
    ) {
      history.replace('/welcome');
    }
    // 切换商户后当前页的数据都来自旧商户，刷新整页重新拉
    window.location.reload();
  };

  return (
    <Select
      value={value}
      onChange={handleChange}
      style={{ minWidth: 160 }}
      placeholder={intl.formatMessage({
        id: 'pages.tenantSelect.placeholder',
        defaultMessage: '选择商户',
      })}
      suffixIcon={<ShopOutlined />}
      options={tenants.map((t) => ({
        value: String(t.id),
        label: t.tenantName,
      }))}
    />
  );
};
