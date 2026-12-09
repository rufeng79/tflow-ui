// @ts-ignore
/* eslint-disable */

declare namespace Form {
  /** 表单元数据：流程版本下的某个表单 */
  type FormItem = {
    id: number;
    /** 业务唯一编码（小写字母+数字+点+短横线+下划线） */
    formKey: string;
    name: string;
    description?: string;
    /** 关联 FlowDefinition.id */
    flowId: number;
    /** 关联 FlowVersion.id */
    versionId: number;
    /** 表单设计器产出的 schema JSON 字符串 */
    formSchema?: string;
    createBy: number;
    createByName: string;
    updateBy: number;
    updateByName: string;
    createTime: string;
    updateTime: string;
  };
}