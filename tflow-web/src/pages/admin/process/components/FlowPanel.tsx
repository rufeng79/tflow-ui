import { useIntl } from '@umijs/max';
import { Alert, Empty, Spin } from 'antd';
import { useMemo, useState } from 'react';
import BpmnViewer from '@/pages/admin/flows/bpmn-designer/components/BpmnViewer';
import { resolveActivityHighlight } from './bpmnActivity';

type Props = {
  /** diagram 接口下发的 BPMN XML（该实例发起时那个版本） */
  xml?: string | null;
  /** diagram 接口下发的 activity 轨迹，用于高亮当前 / 已走过节点 */
  activities?: Runtime.ProcessActivity[];
  loading?: boolean;
};

/**
 * 「流程」标签页：bpmn-js 只读渲染 + 运行态高亮。
 *
 * 与「查看流程」抽屉用的是同一个 BpmnViewer（NavigatedViewer），
 * 区别是 XML 直接来自 diagram 接口，不再按 versionId 二次请求。
 */
const FlowPanel: React.FC<Props> = ({ xml, activities, loading }) => {
  const intl = useIntl();
  const [error, setError] = useState<string>();

  const {
    activeNodeIds,
    completedNodeIds,
    skippedNodeIds,
    skippedFlowIds,
    rejectedNodeIds,
  } = useMemo(
    () => resolveActivityHighlight(xml ?? undefined, activities),
    [xml, activities],
  );

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 420,
        background: '#fff',
        borderRadius: 6,
      }}
    >
      {xml && (
        <BpmnViewer
          xml={xml}
          activeNodeIds={activeNodeIds}
          completedNodeIds={completedNodeIds}
          skippedNodeIds={skippedNodeIds}
          skippedFlowIds={skippedFlowIds}
          rejectedNodeIds={rejectedNodeIds}
          onError={(err) =>
            setError(
              intl.formatMessage(
                {
                  id: 'pages.admin.process.flow.parseFailed',
                  defaultMessage: 'BPMN XML 解析失败：{message}',
                },
                { message: err.message },
              ),
            )
          }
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
            background: 'rgba(255,255,255,0.65)',
          }}
        >
          <Spin
            description={intl.formatMessage({
              id: 'pages.admin.process.flow.loading',
              defaultMessage: '加载中...',
            })}
          />
        </div>
      )}

      {!loading && !xml && !error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={intl.formatMessage({
              id: 'pages.admin.process.flow.empty',
              defaultMessage: '该流程版本暂无流程图',
            })}
          />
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
            title={intl.formatMessage({
              id: 'pages.admin.process.flow.renderFailed',
              defaultMessage: '流程图渲染失败',
            })}
            description={error}
            style={{ maxWidth: 520 }}
          />
        </div>
      )}
    </div>
  );
};

export default FlowPanel;
