// @ts-ignore
/* eslint-disable */

declare namespace Flow {
  /** 0=草稿, 1=已部署, 2=挂起 */
  type FlowVersionStatus = 0 | 1 | 2;

  /** 主记录：每个 flowKey 一条 */
  type FlowDefinition = {
    id: number;
    /** 唯一编码（小写字母+数字+点+短横线+下划线） */
    flowKey: string;
    name: string;
    category: string;
    description?: string;
    /** 当前生效（已部署/已激活）的最新版本号；一个生效版本都没有时为 null */
    latestVersion?: number | null;
    /** 最近一次成功部署的时间（ISO）；从未部署时缺省 */
    lastDeployedAt?: string;
    createBy: number;
    createByName: string;
    updateBy: number;
    updateByName: string;
    createTime: string;
    updateTime: string;
  };

  /** 版本记录：同一 flowKey 下可有多条，按 version 升序 */
  type FlowVersion = {
    id: number;
    /** 关联 FlowDefinition.id */
    definitionId: number;
    /** 版本号（自增整数，同一 definitionId 内唯一） */
    version: number;
    /** 版本描述（默认取主记录 description），可缺省 */
    description?: string;
    /** 初始表单（Form.FormItem.id）：发起该版本流程时用的表单；没有则为 null */
    initialFormId?: number | null;
    /** 初始表单名称（后端按 initialFormId 关联回填）；没有则为 null */
    initialFormName?: string | null;
    status: FlowVersionStatus;
    /** 原始 BPMN 2.0 XML 字符串 */
    bpmnXml: string;
    /** 最近一次部署时间（ISO）；草稿或挂起时缺省 */
    deployedAt?: string;
    /** 最近一次挂起时间（ISO）；未挂起时缺省 */
    suspendedAt?: string;
    createBy: number;
    createByName: string;
    updateBy: number;
    updateByName: string;
    createTime: string;
    updateTime: string;
  };

  type FlowVersionXml = {
    bpmnXml: string;
    version: number;
  };

  /** 一个授权对象：岗位或用户 */
  type FlowAuthSubject = {
    /** 岗位 id / 用户 id */
    id: number;
    /** 岗位名称 / 用户姓名 */
    name: string;
    /** 岗位编码 / 登录名 */
    code?: string;
    /** 岗位所属部门；用户为空 */
    deptName?: string;
  };

  /** 某个流程定义的授权名单 —— 两组都为空表示不限制 */
  type FlowAuth = {
    flowDefinitionId: number;
    posts: FlowAuthSubject[];
    users: FlowAuthSubject[];
  };
}