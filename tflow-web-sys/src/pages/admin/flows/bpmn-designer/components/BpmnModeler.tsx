import Modeler from 'bpmn-js/lib/Modeler';
import React, { useEffect, useRef } from 'react';
import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';
import CustomContextPadProvider from '../CustomContextPadProvider';
import CustomPaletteProvider from '../CustomPaletteProvider';
import CustomReplaceMenuProvider from '../CustomReplaceMenuProvider';
import { flowableModdle } from '../moddle/flowable';
import type { BpmnServiceMap } from '../types';

type BpmnModelerProps = {
  /** 调色板节点标题的翻译函数 */
  translate: (key: string) => string;
  /** modeler 创建完成 */
  onReady: (modeler: Modeler<BpmnServiceMap>) => void;
  /** 只读查看模式：撤销 / 重做失效（按钮藏起来后，还要堵住 Ctrl+Z 快捷键） */
  readonly?: boolean;
};

/**
 * bpmn-js Modeler 的 React 封装：负责创建 / 销毁实例，画布容器由本组件渲染。
 *
 * modeler 只创建一次；导入 XML 由页面侧调用 `modeler.importXML()` 完成，
 * 避免 XML 异步到达时重建画布。
 */
const BpmnModeler: React.FC<BpmnModelerProps> = ({
  translate,
  onReady,
  readonly,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const modelerRef = useRef<Modeler<BpmnServiceMap> | null>(null);
  // translate 每次渲染都是新函数，用 ref 兜住，调色板取标题时始终是最新值
  const translateRef = useRef(translate);
  translateRef.current = translate;
  // readonly 只在建实例时读一次（URL 参数不会中途变），用 ref 避免重建画布
  const readonlyRef = useRef(readonly);
  readonlyRef.current = readonly;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const modeler = new Modeler<BpmnServiceMap>({
      container,
      // flowable 扩展：让 flowable:assignee / candidateUsers 等属性可读可写，
      // 同时登记 candidateGroupType / candidateGroupOrgType 两个扩展元素
      moddleExtensions: { flowable: flowableModdle },
      additionalModules: [
        {
          paletteProvider: ['type', CustomPaletteProvider],
        },
        {
          contextPadProvider: ['type', CustomContextPadProvider],
        },
        {
          replaceMenuProvider: ['type', CustomReplaceMenuProvider],
        },
      ],
    });

    modelerRef.current = modeler;
    onReady(modeler);

    // 查看模式：撤销 / 重做整体失效。按钮侧已经不渲染，这里把服务方法也置空，
    // 否则 Ctrl+Z / Ctrl+Shift+Z 仍能改回上一步，与「不能撤销」的预期不符。
    if (readonlyRef.current) {
      const commandStack = modeler.get('commandStack');
      commandStack.undo = () => undefined;
      commandStack.redo = () => undefined;
    }

    return () => {
      modeler.destroy();
      modelerRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-hidden rounded-md bg-white shadow-sm"
    />
  );
};

export default BpmnModeler;
