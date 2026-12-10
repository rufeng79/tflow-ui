import {
  CloudDownloadOutlined,
  CloudUploadOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  LeftOutlined,
  RedoOutlined,
  SaveOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useIntl, useLocation } from '@umijs/max';
import { App, Button, Spin, Tabs, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import type Modeler from 'bpmn-js/lib/Modeler';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  getFlowDefinition,
  getFlowVersionXml,
  saveFlowVersionXml,
} from '@/services/flow/flows';
import BpmnModeler from './components/BpmnModeler';
import FlowXmlViewer from './components/FlowXmlViewer';
import { fitViewport } from './components/fitViewport';
import { stripInvalidFlowConditions } from './components/flowConditions';
import { migrateLegacyPositionCandidatesFromServer } from './components/legacyCandidates';
import { migrateLegacyExpressions } from './components/legacyExpressions';
import PropertiesPanel from './components/PropertiesPanel';
import { PALETTE_MESSAGE_ID_PREFIX, PALETTE_NODES } from './components/palette';
import type { BpmnServiceMap } from './types';
import { applyProcessIdentity, toBpmnId } from './utils';

const useStyles = createStyles(({ css, token }) => ({
  /**
   * 全屏时只把「设计器」这一块铺满视口。
   *
   * 全屏 API 作用在 `document.documentElement` 上——antd 的 message / Tooltip /
   * 下拉都挂在 body 下的弹层里，只有整个文档全屏它们才看得见。所以这里不再
   * 移动全屏元素，而是用固定定位把设计器本体盖到应用外层：左侧菜单、顶部
   * 导航被完全不透明的背景挡住，视野里只剩流程设计器。
   */
  fullscreen: css`
    position: fixed;
    inset: 0;
    z-index: 900;
    overflow: auto;
    /* 滚到底后别把滚动链带给后面的页面 */
    overscroll-behavior: contain;
    background: ${token.colorBgLayout};
  `,
}));

/**
 * BPMN 流程设计器（基于 bpmn-js）。
 *
 * 入口：流程定义列表 → 版本操作
 * - 「设计流程」：带 flowId / versionId，可保存到草稿版本
 * - 「查看流程」：同样进本页面，追加 `&mode=view`；布局与设计器完全一致，
 *   只是撤销 / 重做 / 导入 / 导出 XML / 保存这些写操作不可用
 * - 加载：GET /api/bpm-server/flow/version/:id/xml
 * - 保存：PUT /api/bpm-server/flow/version/:id/xml（仅草稿版本可保存）
 */
const BpmnDesignerPage: React.FC = () => {
  const intl = useIntl();
  const location = useLocation();
  const { message } = App.useApp();
  const { styles } = useStyles();

  const searchParams = new URLSearchParams(location.search);
  const flowId = Number(searchParams.get('flowId')) || undefined;
  const versionId = Number(searchParams.get('versionId')) || undefined;
  /** 只读查看：入口是流程列表的「查看流程」 */
  const isViewMode = searchParams.get('mode') === 'view';

  const [modeler, setModeler] = useState<Modeler<BpmnServiceMap> | null>(null);
  const [initialXml, setInitialXml] = useState<string | undefined>(undefined);
  const [xmlLoaded, setXmlLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'designer' | 'xml'>('designer');
  const [currentXml, setCurrentXml] = useState('');
  const [xmlLoading, setXmlLoading] = useState(false);
  /** 流程名称 / 编码，展示在标题后面 */
  const [flowName, setFlowName] = useState('');
  const [flowKey, setFlowKey] = useState('');
  /** 当前版本号 */
  const [version, setVersion] = useState<number | undefined>(undefined);
  /** 画布是否已导入完成 */
  const [diagramReady, setDiagramReady] = useState(false);
  /** 是否处在浏览器全屏（整个设计器页面占满屏幕） */
  const [fullscreen, setFullscreen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const translatePalette = useCallback(
    (key: string) => {
      const node = PALETTE_NODES.find((item) => item.key === key);
      return intl.formatMessage({
        id: `${PALETTE_MESSAGE_ID_PREFIX}${key}`,
        defaultMessage: node?.defaultTitle ?? key,
      });
    },
    [intl],
  );

  // 拉取流程主记录，展示流程名称与编码
  useEffect(() => {
    if (!flowId) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const res = await getFlowDefinition(flowId);
        if (cancelled) return;
        setFlowName(res?.data?.name ?? '');
        setFlowKey(res?.data?.flowKey ?? '');
      } catch (e) {
        console.log(e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [flowId]);

  // 拉取草稿版本的 BPMN XML
  useEffect(() => {
    if (!versionId) {
      setXmlLoaded(true);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await getFlowVersionXml(versionId);
        if (cancelled) return;
        const xml = res?.data?.bpmnXml;
        setVersion(res?.data?.version);
        setInitialXml(xml?.includes('<?xml') ? xml : undefined);
      } catch (e) {
        console.log(e);

        if (!cancelled) {
          message.error(
            intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.loadFailed',
              defaultMessage: '流程图加载失败',
            }),
          );
        }
      } finally {
        if (!cancelled) setXmlLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [versionId]);

  // modeler 就绪 + XML 就绪 → 导入画布
  useEffect(() => {
    if (!modeler || !xmlLoaded) return;

    (async () => {
      try {
        if (initialXml) {
          await modeler.importXML(initialXml);
        } else {
          // 草稿还没有流程图，给一个空白画布（bpmn-js 自带开始事件）
          await modeler.createDiagram();
        }
        // 查看模式只读，不改动流程内容
        if (!isViewMode) {
          // 并行网关等发出的连线不允许有条件，先洗掉老 XML 里的残留
          stripInvalidFlowConditions(modeler);
          // 老草稿里手写的 UEL 换成 JSON 信封，保存时后端只接受信封
          migrateLegacyExpressions(modeler);
          // 老草稿里的职务候选存的是编码，先换成职务 id，保存 / 发布出去才是 id。
          await migrateLegacyPositionCandidatesFromServer(modeler);
        }
        setDiagramReady(true);
        // 不能用 canvas.zoom('fit-viewport')：它只缩小不放大，小图点了没反应
        fitViewport(modeler.get('canvas'));
      } catch (e) {
        console.log(e);
        message.error(
          intl.formatMessage({
            id: 'pages.admin.flows.bpmnDesigner.importFailed',
            defaultMessage: '导入失败：XML 格式不正确',
          }),
        );
      }
    })();
  }, [modeler, xmlLoaded, initialXml]);

  // 画布就绪 → 把流程的 id / name 对齐成流程编码 / 流程名称
  useEffect(() => {
    if (!modeler || !diagramReady) return;

    applyProcessIdentity(modeler, {
      id: toBpmnId(flowKey),
      name: flowName,
    });
  }, [modeler, diagramReady, flowKey, flowName]);

  // 全屏状态跟随浏览器（用户按 Esc 退出时也能同步按钮图标）
  useEffect(() => {
    let timer: number | undefined;

    const handleFullscreenChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (!modeler) return;

      // 进出全屏后容器尺寸会变，等布局稳定一帧再让 bpmn-js 重测一次；
      // 只重测不重新缩放，保留用户当前的缩放 / 拖动位置
      const canvas = modeler.get('canvas');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => canvas.resized(), 150);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.clearTimeout(timer);
    };
  }, [modeler]);

  // 保存到草稿版本
  const handleSave = async () => {
    if (!modeler || !versionId) return;

    setSaving(true);
    try {
      // 兜底：改网关类型 / 重连线后可能留下非法条件，保存前统一清掉
      stripInvalidFlowConditions(modeler);
      const { xml } = await modeler.saveXML({ format: true });
      await saveFlowVersionXml(versionId, { bpmnXml: xml ?? '' });
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.saveSuccess',
          defaultMessage: '保存成功',
        }),
      );
    } catch {
      message.error(
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.saveFailed',
          defaultMessage: '保存失败',
        }),
      );
    } finally {
      setSaving(false);
    }
  };

  // 导入本地 BPMN 文件
  const handleImportFile = async (file: File) => {
    if (!modeler) return;
    try {
      const text = await file.text();
      await modeler.importXML(text);
      // 导入的文件可能带非法流转条件：并行网关等发出的连线不允许有条件
      stripInvalidFlowConditions(modeler);
      // 手写的 UEL 统一换成 JSON 信封
      migrateLegacyExpressions(modeler);
      // 导入的文件可能是老版本：职务候选还存着编码，先换成职务 id
      await migrateLegacyPositionCandidatesFromServer(modeler);
      // 导入的流程同样对齐成流程编码 / 流程名称
      applyProcessIdentity(modeler, {
        id: toBpmnId(flowKey),
        name: flowName,
      });
      // 导入的图同样自适应到可视区域
      fitViewport(modeler.get('canvas'));
      message.success(
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.importSuccess',
          defaultMessage: '导入成功',
        }),
      );
    } catch {
      message.error(
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.importFailed',
          defaultMessage: '导入失败：XML 格式不正确',
        }),
      );
    }
  };

  // 导出 BPMN 文件
  const handleExport = async () => {
    if (!modeler) return;
    const { xml } = await modeler.saveXML({ format: true });
    const blob = new Blob([xml ?? ''], { type: 'text/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flow-${flowId ?? 'design'}-v${versionId ?? 'new'}.bpmn`;
    link.click();
    URL.revokeObjectURL(url);
  };

  /**
   * 全屏：只让设计器这一块（页头 + 工具条 + tab + 画布）占满屏幕，再点一次退出。
   * 画布尺寸变化由 fullscreenchange 监听负责重测并重新铺满。
   */
  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      message.warning(
        intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.fullscreenFailed',
          defaultMessage: '当前浏览器不允许全屏，可试试 F11',
        }),
      );
    }
  }, [intl, message]);

  // 导出当前画布的 XML（流程 XML 标签页展示）
  const refreshXml = useCallback(async () => {
    if (!modeler) return;

    setXmlLoading(true);
    try {
      const { xml } = await modeler.saveXML({ format: true });
      setCurrentXml(xml ?? '');
    } catch (e) {
      console.log(e);
    } finally {
      setXmlLoading(false);
    }
  }, [modeler]);

  const handleTabChange = (key: string) => {
    setActiveTab(key as 'designer' | 'xml');

    if (key === 'xml') {
      void refreshXml();
    } else {
      // 画布从隐藏状态恢复后，bpmn-js 不会自动重算尺寸，需要手动刷新一次
      modeler?.get('canvas').resized();
    }
  };

  return (
    // 全屏时这一层铺满视口，页面其余部分（菜单 / 导航）被盖住
    <div className={fullscreen ? styles.fullscreen : undefined}>
      <PageContainer
        header={{
          title: (
            <span className="flex flex-wrap items-center gap-x-2">
              {intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.title',
                defaultMessage: 'BPMN 流程设计器',
              })}
              {flowName && (
                <span className="font-normal text-gray-500">
                  {flowName}
                  {flowKey ? ` (${flowKey})` : ''}
                </span>
              )}
              {version !== undefined && (
                <span className="font-normal text-gray-500">v{version}</span>
              )}
            </span>
          ),
          breadcrumb: {},
        }}
        extra={[
          <Button
            key="back"
            icon={<LeftOutlined />}
            onClick={() => history.push('/process/flows')}
          >
            {intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.back',
              defaultMessage: '返回列表',
            })}
          </Button>,
          // 查看模式：撤销 / 重做不可用（按钮与 Ctrl+Z 一起禁用，见 BpmnModeler）
          ...(isViewMode
            ? []
            : [
                <Tooltip
                  key="undo"
                  title={intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.undo',
                    defaultMessage: '撤销',
                  })}
                >
                  <Button
                    icon={<UndoOutlined />}
                    onClick={() => modeler?.get('commandStack').undo()}
                  />
                </Tooltip>,
                <Tooltip
                  key="redo"
                  title={intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.redo',
                    defaultMessage: '重做',
                  })}
                >
                  <Button
                    icon={<RedoOutlined />}
                    onClick={() => modeler?.get('commandStack').redo()}
                  />
                </Tooltip>,
              ]),
          <Tooltip
            key="fullscreen"
            title={
              fullscreen
                ? intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.exitFullscreen',
                    defaultMessage: '退出全屏',
                  })
                : intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.fullscreen',
                    defaultMessage: '全屏',
                  })
            }
          >
            <Button
              icon={
                fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />
              }
              onClick={() => void toggleFullscreen()}
            />
          </Tooltip>,
          // 查看模式：导入 / 导出 XML / 保存不可用
          ...(isViewMode
            ? []
            : [
                <Button
                  key="import"
                  icon={<CloudUploadOutlined />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.import',
                    defaultMessage: '导入',
                  })}
                </Button>,
                <Button
                  key="export"
                  icon={<CloudDownloadOutlined />}
                  onClick={handleExport}
                >
                  {intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.export',
                    defaultMessage: '导出 XML',
                  })}
                </Button>,
                <Button
                  key="save"
                  type="primary"
                  icon={<SaveOutlined />}
                  loading={saving}
                  disabled={!versionId}
                  onClick={handleSave}
                >
                  {intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.save',
                    defaultMessage: '保存',
                  })}
                </Button>,
              ]),
        ]}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".bpmn,.xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportFile(file);
            e.target.value = '';
          }}
        />

        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={[
            {
              key: 'designer',
              label: intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.tab.designer',
                defaultMessage: '流程设计器',
              }),
              children: (
                <Spin spinning={!xmlLoaded}>
                  {/* 全屏时应用顶栏被盖住，少留 40px，画布能一直铺到屏幕底部 */}
                  <div
                    className={`flex min-h-[560px] gap-3 ${
                      fullscreen
                        ? 'h-[calc(100vh-220px)]'
                        : 'h-[calc(100vh-260px)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <BpmnModeler
                        translate={translatePalette}
                        onReady={setModeler}
                        readonly={isViewMode}
                      />
                    </div>
                    <PropertiesPanel
                      modeler={modeler}
                      flowId={flowId}
                      versionId={versionId}
                    />
                  </div>
                </Spin>
              ),
            },
            {
              key: 'xml',
              label: intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.tab.xml',
                defaultMessage: '流程XML',
              }),
              children: (
                <Spin spinning={xmlLoading}>
                  <div
                    className={`min-h-[560px] ${
                      fullscreen
                        ? 'h-[calc(100vh-220px)]'
                        : 'h-[calc(100vh-260px)]'
                    }`}
                  >
                    <FlowXmlViewer xml={currentXml} />
                  </div>
                </Spin>
              ),
            },
          ]}
        />

        {!versionId && (
          <div className="mt-2 text-gray-500">
            {intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.noVersion',
              defaultMessage: '未指定流程版本，仅可导出',
            })}
          </div>
        )}
      </PageContainer>
    </div>
  );
};

export default BpmnDesignerPage;
