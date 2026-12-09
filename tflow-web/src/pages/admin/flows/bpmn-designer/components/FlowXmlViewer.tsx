import React from 'react';
import AceEditor from 'react-ace';
import './ace';

type FlowXmlViewerProps = {
  /** BPMN XML 文本 */
  xml: string;
};

const EDITOR_OPTIONS = {
  // xml 模式的校验 worker 在 webpack 下加载不稳定，关掉只保留语法高亮
  useWorker: false,
};

/** 流程 XML 查看器（ace editor，只读） */
const FlowXmlViewer: React.FC<FlowXmlViewerProps> = ({ xml }) => (
  <div className="h-full w-full overflow-hidden rounded-md bg-white shadow-sm">
    <AceEditor
      mode="xml"
      theme="github"
      value={xml}
      readOnly
      width="100%"
      height="100%"
      showPrintMargin={false}
      tabSize={2}
      setOptions={EDITOR_OPTIONS}
    />
  </div>
);

export default FlowXmlViewer;
