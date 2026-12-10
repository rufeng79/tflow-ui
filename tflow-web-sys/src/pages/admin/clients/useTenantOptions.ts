import { useEffect, useState } from 'react';
import { listAllTenants } from '@/services/system/tenants';
import { isPlatformTenant } from '@/utils/tenantContext';

export type TenantOption = {
  label: string;
  value: number;
};

/**
 * 「客户端管理」用的商户下拉选项。
 *
 * <p>只有**平台视角**（顶栏当前商户 = 平台）才需要它：
 * 平台运维在这里代各商户建 client、也按商户筛选；普通商户只有一个商户，
 * 下拉没有意义，所以直接返回空数组，连请求都不发。
 *
 * <p>结果做了模块级缓存 —— 新建抽屉、编辑抽屉、查询区三处都要这份数据，
 * 缓存住可以避免每次打开抽屉都打一次接口。切换商户会整页刷新，缓存自然失效。
 *
 * <p>{@code /tenants/all} 需要 {@code tenant:api:list} 权限，拿不到就留空，
 * 不影响页面其他功能（下拉空着而已，不会挡住列表和新建）。
 */
let cachedOptions: TenantOption[] | undefined;

export function useTenantOptions(): TenantOption[] {
  const enabled = isPlatformTenant();
  const [options, setOptions] = useState<TenantOption[]>(() =>
    enabled ? (cachedOptions ?? []) : [],
  );

  useEffect(() => {
    if (!enabled || cachedOptions) return;

    let alive = true;
    listAllTenants()
      .then((res) => {
        const next = (res?.data ?? []).map((tenant) => ({
          label: tenant.tenantName,
          value: tenant.id,
        }));
        cachedOptions = next;
        if (alive) setOptions(next);
      })
      .catch(() => {
        // 无权限或接口异常：下拉留空即可，页面上其他操作照常
      });

    return () => {
      alive = false;
    };
  }, [enabled]);

  return options;
}
