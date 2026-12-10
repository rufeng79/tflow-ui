import { useIntl, useLocation, useRequest } from "@umijs/max";
import { App, Empty, Spin } from "antd";
import { useCallback, useEffect, useState } from "react";
import { MicroApp } from "umi";
import { getFlowDefinition, getFlowVersion } from "@/services/flow/flows";
import {
  type FormSchemaPayload,
  getForm,
  listAllForms,
  saveFormSchema,
} from "@/services/form/forms";
import { PageContainer } from "@ant-design/pro-components";

/**
 * 表单设计器（qiankun 微应用容器）。
 *
 * - 从 URL 读取 formId / flowId / versionId，定位要设计的表单记录
 * - 表单记录的 formSchema（schema JSON 字符串）通过 schemaJson prop 交给微应用
 * - 微应用保存时回调 onSave，把新的 schema 写回该表单记录
 */
export default () => {
  const intl = useIntl();
  const location = useLocation();
  const { message } = App.useApp();

  const params = new URLSearchParams(location.search);
  const formId = Number(params.get("formId")) || undefined;
  const flowId = Number(params.get("flowId")) || undefined;
  const versionId = Number(params.get("versionId")) || undefined;

  /** 目标表单记录（含 formSchema） */
  const [form, setForm] = useState<Form.FormItem | undefined>();
  /** 表单记录是否已加载完成 */
  const [loading, setLoading] = useState(true);

  /** 关联实体名称：微应用工具栏展示用 */
  const { data: flowRes } = useRequest(
    () => getFlowDefinition(Number(flowId)),
    { ready: !!flowId, refreshDeps: [flowId] }
  );
  const { data: versionRes } = useRequest(
    () => getFlowVersion(Number(versionId)),
    { ready: !!versionId, refreshDeps: [versionId] }
  );
  const flowName = flowRes?.name ?? "";
  const versionName = versionRes ? `v${versionRes.version}` : "";

  // 定位表单记录：有 formId 直接取；没有则取该版本下的第一个表单
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        let target: Form.FormItem | undefined;
        if (formId) {
          const res = await getForm(formId);
          target = res?.data;
        } else if (flowId && versionId) {
          const res = await listAllForms(flowId, versionId);
          target = res?.data?.[0];
        }
        if (!cancelled) setForm(target);
      } catch (e) {
        console.log(e);
        if (!cancelled) setForm(undefined);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [flowId, formId, versionId]);

  // 微应用保存：把设计好的 schema 写回表单记录
  const handleSave = useCallback(
    async (payload: string | FormSchemaPayload) => {
      if (!form?.id) return;

      // 微应用可能回传 JSON 字符串，也可能回传 schema 对象，统一转成对象
      let schema: FormSchemaPayload;
      if (typeof payload === "string") {
        try {
          schema = JSON.parse(payload);
        } catch (e) {
          console.log(e);
          message.error(
            intl.formatMessage({
              id: "pages.admin.flows.formDesigner.saveFailed",
              defaultMessage: "保存失败",
            })
          );
          return;
        }
      } else {
        schema = payload;
      }

      try {
        const res = await saveFormSchema(form.id, {
          ...schema,
          // schema.id 必须与表单 id 一致
          id: String(form.id),
        });
        if (res?.success) {
          message.success(
            intl.formatMessage({
              id: "pages.admin.flows.formDesigner.saveSuccess",
              defaultMessage: "保存成功",
            })
          );
        } else {
          message.error(
            intl.formatMessage({
              id: "pages.admin.flows.formDesigner.saveFailed",
              defaultMessage: "保存失败",
            })
          );
        }
      } catch (e) {
        console.log(e);
        message.error(
          intl.formatMessage({
            id: "pages.admin.flows.formDesigner.saveFailed",
            defaultMessage: "保存失败",
          })
        );
      }
    },
    [intl, message, form?.id]
  );

  if (loading) {
    return (
      <div className="p-4">
        <Spin />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="p-4">
        <Empty
          description={intl.formatMessage({
            id: "pages.admin.flows.formDesigner.missingForm",
            defaultMessage: "未找到要设计的表单",
          })}
        />
      </div>
    );
  }

  return (
    <PageContainer title="表单设计器">
      <MicroApp
        name="form-designer"
        base="/sys-server/app/form-designer"
        flowId={flowId}
        versionId={versionId}
        formId={form.id}
        flowName={flowName}
        versionName={versionName}
        formName={form.name}
        schemaJson={form.formSchema ?? ""}
        onSave={handleSave}
      />
    </PageContainer>
  );
};
