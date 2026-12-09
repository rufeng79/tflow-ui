import React, { useEffect } from "react";
import { Space, Button, Radio } from "antd";
import { GithubOutlined } from "@ant-design/icons";
import { useDesigner, TextWidget } from "@designable/react";
import { GlobalRegistry } from "@designable/core";
import { observer } from "@formily/react";
import { loadInitialSchema, saveSchema } from "../service";
import {
  transformToSchema,
  transformToTreeNode,
} from "@designable/formily-transformer";
import { useModel } from "umi";

export const ActionsWidget = observer(() => {
  const designer = useDesigner();
  const masterProps = useModel("@@qiankunStateFromMaster");
  console.log("masterProps", masterProps);

  useEffect(() => {
    if (masterProps.schemaJson) {
      designer.setCurrentTree(
        transformToTreeNode(JSON.parse(masterProps.schemaJson)),
      );
    }
  }, []);
  const supportLocales = ["zh-cn", "en-us", "ko-kr"];
  useEffect(() => {
    if (!supportLocales.includes(GlobalRegistry.getDesignerLanguage())) {
      GlobalRegistry.setDesignerLanguage("zh-cn");
    }
  }, []);

  return (
    <Space style={{ marginRight: 10 }}>
      <Button
        onClick={() => {
          const data = JSON.stringify(
            transformToSchema(designer.getCurrentTree()),
          );
          masterProps.onSave(data);
        }}
      >
        <TextWidget>Save</TextWidget>
      </Button>
    </Space>
  );
});
