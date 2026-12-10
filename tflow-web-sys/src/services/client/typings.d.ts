// @ts-ignore
/* eslint-disable */

declare namespace Client {
  type ClientStatus = 0 | 1;

  type Client = {
    id: number;
    /** 所属商户（租户）id —— 下拉 / 菜单只配当前商户名下的 client */
    tenantId: number;
    /** 所属商户名称 —— 列表直接显示，接口返回时带出 */
    tenantName?: string;
    clientId: string;
    /**
     * 客户端密钥：只用于「新建 / 重置」提交，接口不会返回（只写不读）。
     * 列表与详情里读到的永远是 undefined。
     */
    clientSecret?: string;
    /** 授权范围，空格分隔的 scope 列表（OAuth2 规范） */
    scope?: string;
    authorizedGrantTypes: string;
    redirectUri: string;
    accessTokenValidity: number;
    refreshTokenValidity: number;
    status: ClientStatus;
    createBy: number;
    createByName: string;
    updateBy: number;
    updateByName: string;
    createTime: string;
    updateTime: string;
  };
}