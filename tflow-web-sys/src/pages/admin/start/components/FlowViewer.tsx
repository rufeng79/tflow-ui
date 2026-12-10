import { Alert, Spin } from 'antd';
import { useIntl } from '@umijs/max';
import React, { useEffect, useState } from 'react';
import BpmnViewer from '@/pages/admin/flows/bpmn-designer/components/BpmnViewer';
import { getFlowVersionXml } from '@/services/flow/flows';

type FlowViewerProps = {
  /** 流程版本 id */
  versionId?: number;
  /** 当前所在节点 id（BPMN element id，如 userTask 的 id） */
  activeNodeIds?: string[];
  /** 已完成节点 id（BPMN element id） */
  completedNodeIds?: string[];
};

/**
 * 只读 BPMN 流程查看器。
 *
 * 渲染用 bpmn-js 的只读模式（NavigatedViewer）：只画图，不带建模能力，
 * 支持滚轮缩放与拖拽平移，节点 / 连线不可选中、拖动、编辑。
 *
 * 本组件只负责取 XML 与加载 / 错误状态，具体的画布渲染交给 BpmnViewer。
 */
const FlowViewer: React.FC<FlowViewerProps> = ({
  versionId,
  activeNodeIds,
  completedNodeIds,
}) => {
  const intl = useIntl();
  const [xml, setXml] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // versionId 变化：拉取 XML
  useEffect(() => {
    setXml(undefined);
    setError(null);
    if (!versionId) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await getFlowVersionXml(versionId);
        if (cancelled) return;
        const success = res?.success !== false;
        const content = res?.data?.bpmnXml;
        if (!success) {
          const msg = (res as unknown as { errorMessage?: string })
            ?.errorMessage;
          setError(msg ?? intl.formatMessage(
            { id: 'pages.flowViewer.loadFailedNoXml', defaultMessage: '加载失败：版本 {id} 不存在或无 BPMN 数据' },
            { id: versionId },
          ));
          return;
        }
        if (!content) {
          setError(intl.formatMessage(
            { id: 'pages.flowViewer.noXml', defaultMessage: '版本 {id} 暂无 BPMN XML' },
            { id: versionId },
          ));
          return;
        }
        setXml(content);
      } catch (err) {
        if (cancelled) return;
        console.error('[FlowViewer] fetch failed:', err);
        setError(
          intl.formatMessage(
            { id: 'pages.flowViewer.loadFailed', defaultMessage: '加载失败：{msg}' },
            { msg: err instanceof Error ? err.message : String(err) },
          ),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [versionId]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 480,
        background: '#fff',
        borderRadius: 6,
        position: 'relative',
        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
      }}
    >
      {xml && (
        <BpmnViewer
          xml={xml}
          activeNodeIds={activeNodeIds}
          completedNodeIds={completedNodeIds}
          onError={(err) => setError(intl.formatMessage(
            { id: 'pages.flowViewer.parseFailed', defaultMessage: 'BPMN XML 解析失败：{msg}' },
            { msg: err.message },
          ))}
        />
      )}
      {loading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.6)',
            zIndex: 1,
          }}
        >
          <Spin description={intl.formatMessage({ id: 'common.loading', defaultMessage: '加载中...' })} />
        </div>
      )}
      {!versionId && !loading && !error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#8c8c8c',
          }}
        >
          请选择一个流程版本
        </div>
      )}
      {error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Alert
            type="error"
            showIcon
            title="流程加载失败"
            description={error}
            style={{ maxWidth: 520 }}
          />
        </div>
      )}
    </div>
  );
};

export default FlowViewer;
