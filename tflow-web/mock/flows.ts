import type { Request, Response } from 'express';
import { listFormsByVersion } from './forms';
import { waitTime } from './utils';

// 主记录类型（与 src/services/flow/typings.d.ts 的 FlowDefinition 保持一致）
type FlowDefinitionRow = {
  id: number;
  flowKey: string;
  name: string;
  category: string;
  description?: string;
  latestVersion?: number | null;
  lastDeployedAt?: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

// 版本记录类型（与 FlowVersion 保持一致）
type FlowVersionRow = {
  id: number;
  definitionId: number;
  version: number;
  /** 版本描述（默认取主记录 description） */
  description?: string;
  /** 初始表单（发起该版本流程时用的表单） */
  initialFormId?: number | null;
  status: 0 | 1 | 2;
  bpmnXml: string;
  deployedAt?: string;
  suspendedAt?: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

/** 内置空模板：bpmn-js 加载时用作"新流程"占位图 */
const EMPTY_DIAGRAM = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="Definitions_1">
  <bpmn:process id="Process_1" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="_BPMNShape_StartEvent_1" bpmnElement="StartEvent_1">
        <dc:Bounds x="180" y="160" width="36" height="36" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

/** 请假审批流程图：开始 → 提交申请 → 直接主管 → 子公司行政 → 总公司行政 → 结束
 *
 *  节点 id 与 mock/runtime.ts 的演示任务 taskKey 保持对应（Task_apply / Task_approve），
 *  否则审批页流程图无法高亮当前节点。
 *
 *  每个 sequenceFlow 携带 `flowable:customPortGroup` 扩展（包含 sourcePortGroup / targetPortGroup），
 *  这是 x6-bpmn-export-plugin 在 convertBpmnToEdge / applyGraphData 里读出来的字段
 *  （参见 node_modules/x6-bpmn-export-plugin/es/converter.js & index.js），
 *  缺这些扩展时插件会抛 `Cannot read properties of undefined (reading 'values')`。
 *  port group 取值来自插件内置 BPMN shape 的注册端口组（top/right/bottom/left）。 */
const LEAVE_APPROVAL_XML = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:flowable="http://flowable.org/bpmn" id="Definitions_leave">
  <bpmn:process id="leave-approval" isExecutable="true" name="请假审批">
    <bpmn:startEvent id="StartEvent_1" name="开始" />
    <bpmn:userTask id="Task_apply" name="提交申请" flowable:formKey="leave_request" />
    <bpmn:userTask id="Task_approve" name="直接主管" flowable:formKey="leave_approval_opinion" />
    <bpmn:userTask id="Task_subsidiary" name="子公司行政" />
    <bpmn:userTask id="Task_hq" name="总公司行政" />
    <bpmn:endEvent id="EndEvent_1" name="结束" />
    <bpmn:sequenceFlow id="Flow_1" sourceRef="StartEvent_1" targetRef="Task_apply">
      <bpmn:extensionElements>
        <flowable:customPortGroup sourcePortGroup="right" targetPortGroup="left" />
      </bpmn:extensionElements>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_2" sourceRef="Task_apply" targetRef="Task_approve">
      <bpmn:extensionElements>
        <flowable:customPortGroup sourcePortGroup="right" targetPortGroup="left" />
      </bpmn:extensionElements>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_3" sourceRef="Task_approve" targetRef="Task_subsidiary">
      <bpmn:extensionElements>
        <flowable:customPortGroup sourcePortGroup="right" targetPortGroup="left" />
      </bpmn:extensionElements>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_4" sourceRef="Task_subsidiary" targetRef="Task_hq">
      <bpmn:extensionElements>
        <flowable:customPortGroup sourcePortGroup="right" targetPortGroup="left" />
      </bpmn:extensionElements>
    </bpmn:sequenceFlow>
    <bpmn:sequenceFlow id="Flow_5" sourceRef="Task_hq" targetRef="EndEvent_1">
      <bpmn:extensionElements>
        <flowable:customPortGroup sourcePortGroup="right" targetPortGroup="left" />
      </bpmn:extensionElements>
    </bpmn:sequenceFlow>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="leave-approval">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="150" y="162" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_apply_di" bpmnElement="Task_apply">
        <dc:Bounds x="240" y="140" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_approve_di" bpmnElement="Task_approve">
        <dc:Bounds x="400" y="140" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_subsidiary_di" bpmnElement="Task_subsidiary">
        <dc:Bounds x="560" y="140" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_hq_di" bpmnElement="Task_hq">
        <dc:Bounds x="720" y="140" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_1_di" bpmnElement="EndEvent_1">
        <dc:Bounds x="880" y="162" width="36" height="36" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

// 种子主记录
const seedDefs: FlowDefinitionRow[] = [
  {
    id: 1,
    flowKey: 'leave-approval',
    name: '请假审批',
    category: '人事',
    description: '员工请假流程：提交申请 → 主管审批 → 结束',
    latestVersion: 1,
    lastDeployedAt: '2026-07-10T09:00:00+08:00',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-07-01T09:00:00+08:00',
    updateTime: '2026-07-10T09:00:00+08:00',
  },
  {
    id: 2,
    flowKey: 'expense-approval',
    name: '费用报销',
    category: '财务',
    description: '员工报销流程（v1 已部署、v2 草稿）',
    latestVersion: 2,
    lastDeployedAt: '2026-07-20T10:00:00+08:00',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-07-05T10:00:00+08:00',
    updateTime: '2026-08-02T11:00:00+08:00',
  },
];

// 种子版本记录（def-1: v1 deployed；def-2: v1 deployed + v2 draft）
const seedVers: FlowVersionRow[] = [
  {
    id: 10,
    definitionId: 1,
    version: 1,
    description: '员工请假流程：提交申请 → 主管审批 → 结束',
    initialFormId: 1,
    status: 1,
    bpmnXml: LEAVE_APPROVAL_XML,
    deployedAt: '2026-07-10T09:00:00+08:00',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-07-01T09:00:00+08:00',
    updateTime: '2026-07-10T09:00:00+08:00',
  },
  {
    id: 20,
    definitionId: 2,
    version: 1,
    description: '员工报销流程（v1 已部署、v2 草稿）',
    status: 1,
    bpmnXml: LEAVE_APPROVAL_XML,
    deployedAt: '2026-07-20T10:00:00+08:00',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-07-05T10:00:00+08:00',
    updateTime: '2026-07-20T10:00:00+08:00',
  },
  {
    id: 21,
    definitionId: 2,
    version: 2,
    description: '员工报销流程（v1 已部署、v2 草稿）',
    initialFormId: 3,
    status: 0,
    bpmnXml: LEAVE_APPROVAL_XML,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-08-02T11:00:00+08:00',
    updateTime: '2026-08-02T11:00:00+08:00',
  },
];

const defs: FlowDefinitionRow[] = [...seedDefs];
const vers: FlowVersionRow[] = [...seedVers];
let nextId =
  Math.max(
    defs.reduce((m, d) => Math.max(m, d.id), 0),
    vers.reduce((m, v) => Math.max(m, v.id), 0),
  ) + 1;
const newId = () => nextId++;

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

/** 重新计算主记录的 latestVersion 与 lastDeployedAt（基于版本数组） */
const syncMaster = (definitionId: number) => {
  const idx = defs.findIndex((d) => d.id === definitionId);
  if (idx < 0) return;
  const own = vers
    .filter((v) => v.definitionId === definitionId)
    .sort((a, b) => b.version - a.version);
  // latestVersion = 当前生效（已部署）版本中 version 最大的一条；一个都没有时为 null
  const latestVersion = own.find((v) => v.status === 1)?.version ?? null;
  // 最近一次部署时间：取已部署版本中 updateTime/deployedAt 的最大值
  const deployed = own.filter((v) => v.status === 1 && v.deployedAt);
  const lastDeployedAt = deployed
    .map((v) => v.deployedAt as string)
    .sort()
    .pop();
  const now = new Date().toISOString();
  defs[idx] = {
    ...defs[idx],
    latestVersion,
    lastDeployedAt,
    updateBy: 1,
    updateByName: 'admin',
    updateTime: now,
  };
};

/** 找到指定 definition 下的最新版本（按 version desc） */
const latestVersionOf = (definitionId: number): FlowVersionRow | undefined =>
  vers
    .filter((v) => v.definitionId === definitionId)
    .sort((a, b) => b.version - a.version)[0];

/** 版本记录 → 响应体：补上初始表单名称（按 initialFormId 关联表单表实时取） */
const versionView = (row: FlowVersionRow) => {
  if (!row.initialFormId) return { ...row, initialFormName: null };
  const form = listFormsByVersion(row.definitionId, row.id).find(
    (f) => f.id === row.initialFormId,
  );
  return { ...row, initialFormName: form?.name ?? null };
};

/** 找到指定 definition 下 status===1 的最新版本 */
const latestDeployedVersionOf = (
  definitionId: number,
): FlowVersionRow | undefined =>
  vers
    .filter((v) => v.definitionId === definitionId && v.status === 1)
    .sort((a, b) => b.version - a.version)[0];

/** 找到指定 definition 下 status===2 的最新版本 */
const latestSuspendedVersionOf = (
  definitionId: number,
): FlowVersionRow | undefined =>
  vers
    .filter((v) => v.definitionId === definitionId && v.status === 2)
    .sort((a, b) => b.version - a.version)[0];

/** 按版本 id 取流程 XML（runtime mock 用它解析节点上配置的可执行操作） */
export const getVersionXml = (versionId: number): string | undefined =>
  vers.find((v) => v.id === versionId)?.bpmnXml;

export default {
  /** GET /api/bpm-server/flow/definitions — 主记录列表（分页 + 过滤） */
  'GET /api/bpm-server/flow/definitions': async (req: Request, res: Response) => {
    await waitTime(220);
    const {
      page = '1',
      size = '10',
      name,
      flowKey,
      category,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);
    let rows = defs;
    if (name) rows = rows.filter((d) => d.name.includes(name));
    if (flowKey) rows = rows.filter((d) => d.flowKey.includes(flowKey));
    if (category) rows = rows.filter((d) => d.category === category);
    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);
    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/bpm-server/flow/definition/:id — 主记录详情 */
  'GET /api/bpm-server/flow/definition/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = defs.find((d) => d.id === id);
    if (!row) return error(res, 'FLOW-404', '流程不存在');
    res.send({ success: true, data: row });
  },

  /** POST /api/bpm-server/flow/definition — 新建主记录（自动创建 v1 草稿） */
  'POST /api/bpm-server/flow/definition': async (req: Request, res: Response) => {
    await waitTime(220);
    const body = req.body as Partial<FlowDefinitionRow>;
    if (!body.flowKey || !body.name || !body.category) {
      return error(res, 'FLOW-400', '流程编码、名称、分类不能为空');
    }
    if (defs.some((d) => d.flowKey === body.flowKey)) {
      return error(res, 'FLOW-409', '流程编码已存在');
    }
    const now = new Date().toISOString();
    const def: FlowDefinitionRow = {
      id: newId(),
      flowKey: body.flowKey,
      name: body.name,
      category: body.category,
      description: body.description,
      // 刚创建时只有 v1 草稿，没有任何生效版本，latestVersion 为 null
      latestVersion: null,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    defs.unshift(def);
    const ver: FlowVersionRow = {
      id: newId(),
      definitionId: def.id,
      version: 1,
      description: def.description,
      status: 0,
      bpmnXml: EMPTY_DIAGRAM,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    vers.unshift(ver);
    res.send({ success: true, data: def });
  },

  /** PUT /api/bpm-server/flow/definition/:id — 更新主记录元数据 */
  'PUT /api/bpm-server/flow/definition/:id': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = defs.findIndex((d) => d.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '流程不存在');
    const body = req.body as Partial<FlowDefinitionRow>;
    defs[idx] = {
      ...defs[idx],
      ...body,
      id: defs[idx].id,
      flowKey: defs[idx].flowKey,
      latestVersion: defs[idx].latestVersion,
      lastDeployedAt: defs[idx].lastDeployedAt,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: new Date().toISOString(),
    };
    res.send({ success: true, data: defs[idx] });
  },

  /** DELETE /api/bpm-server/flow/definition/:id — 级联删除主记录和所有版本 */
  'DELETE /api/bpm-server/flow/definition/:id': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = defs.findIndex((d) => d.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '流程不存在');
    // 仅当没有任何版本时允许删除（避免误删历史）
    if (vers.some((v) => v.definitionId === id)) {
      return error(
        res,
        'FLOW-400',
        '该流程存在版本记录, 请先删除所有版本后再删除流程',
      );
    }
    const [removed] = defs.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /** GET /api/bpm-server/flow/definition/:id/versions — 列出主记录下的所有版本（version desc） */
  'GET /api/bpm-server/flow/definition/:id/versions': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!defs.some((d) => d.id === id)) {
      return error(res, 'FLOW-404', '流程不存在');
    }
    const list = vers
      .filter((v) => v.definitionId === id)
      .sort((a, b) => b.version - a.version);
    res.send({ success: true, data: list.map(versionView) });
  },

  /** POST /api/bpm-server/flow/definition/:id/version — 基于最新版本创建新草稿 */
  'POST /api/bpm-server/flow/definition/:id/version': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const def = defs.find((d) => d.id === id);
    if (!def) return error(res, 'FLOW-404', '流程不存在');
    const latest = latestVersionOf(id);
    if (latest && latest.status === 0) {
      return error(
        res,
        'FLOW-400',
        '存在未发布的草稿版本, 请先发布或删除该草稿后再创建新版本',
      );
    }
    const now = new Date().toISOString();
    const nextVersionNum = (latest?.version ?? 0) + 1;
    const ver: FlowVersionRow = {
      id: newId(),
      definitionId: id,
      version: nextVersionNum,
      description: def.description,
      status: 0,
      bpmnXml: latest?.bpmnXml ?? EMPTY_DIAGRAM,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    vers.unshift(ver);
    syncMaster(id);
    res.send({ success: true, data: versionView(ver) });
  },

  /** POST /api/bpm-server/flow/version/:id/copy — 基于指定版本创建新草稿 */
  'POST /api/bpm-server/flow/version/:id/copy': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const src = vers.find((v) => v.id === id);
    if (!src) return error(res, 'FLOW-404', '版本不存在');
    const latest = latestVersionOf(src.definitionId);
    if (latest && latest.status === 0) {
      return error(
        res,
        'FLOW-400',
        '存在未发布的草稿版本, 请先发布或删除该草稿后再创建新版本',
      );
    }
    const now = new Date().toISOString();
    const ver: FlowVersionRow = {
      id: newId(),
      definitionId: src.definitionId,
      version: (latest?.version ?? 0) + 1,
      description: src.description,
      status: 0,
      bpmnXml: src.bpmnXml,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    vers.unshift(ver);
    syncMaster(src.definitionId);
    res.send({ success: true, data: versionView(ver) });
  },

  /** GET /api/bpm-server/flow/version/:id — 版本详情 */
  'GET /api/bpm-server/flow/version/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = vers.find((v) => v.id === id);
    if (!row) return error(res, 'FLOW-404', '版本不存在');
    res.send({ success: true, data: versionView(row) });
  },

  /** PUT /api/bpm-server/flow/version/:id — 更新版本信息（描述 + 初始表单，任意状态可改） */
  'PUT /api/bpm-server/flow/version/:id': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    const body = req.body as {
      description?: string;
      initialFormId?: number | null;
    };
    // 初始表单必须是当前版本下的表单
    const initialFormId =
      body?.initialFormId === undefined || body.initialFormId === null
        ? null
        : Number(body.initialFormId);
    if (initialFormId !== null) {
      const owned = listFormsByVersion(
        vers[idx].definitionId,
        vers[idx].id,
      ).some((f) => f.id === initialFormId);
      if (!owned) {
        return error(res, 'FLOW-400', '初始表单不属于当前版本');
      }
    }
    const now = new Date().toISOString();
    vers[idx] = {
      ...vers[idx],
      description: body?.description,
      initialFormId,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    res.send({ success: true, data: versionView(vers[idx]) });
  },

  /** GET /api/bpm-server/flow/version/:id/xml — 获取版本 XML */
  'GET /api/bpm-server/flow/version/:id/xml': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = vers.find((v) => v.id === id);
    if (!row) return error(res, 'FLOW-404', '版本不存在');
    res.send({
      success: true,
      data: { bpmnXml: row.bpmnXml, version: row.version },
    });
  },

  /** PUT /api/bpm-server/flow/version/:id/xml — 保存草稿版本的 BPMN XML */
  'PUT /api/bpm-server/flow/version/:id/xml': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    if (vers[idx].status !== 0) {
      return error(res, 'FLOW-400', '该版本已部署或挂起, 不可编辑');
    }
    const body = req.body as { bpmnXml?: string };
    if (!body?.bpmnXml || !body.bpmnXml.includes('<?xml')) {
      return error(res, 'FLOW-400', 'BPMN XML 不合法');
    }
    const now = new Date().toISOString();
    vers[idx] = {
      ...vers[idx],
      bpmnXml: body.bpmnXml,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    syncMaster(vers[idx].definitionId);
    res.send({ success: true, data: versionView(vers[idx]) });
  },

  /** DELETE /api/bpm-server/flow/version/:id — 仅草稿版本可删除 */
  'DELETE /api/bpm-server/flow/version/:id': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    if (vers[idx].status !== 0) {
      return error(res, 'FLOW-400', '仅草稿版本可删除');
    }
    const [removed] = vers.splice(idx, 1);
    syncMaster(removed.definitionId);
    res.send({ success: true, data: removed });
  },

  /** POST /api/bpm-server/flow/version/:id/deploy — 草稿 → 已部署 (0→1) */
  'POST /api/bpm-server/flow/version/:id/deploy': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    if (vers[idx].status !== 0) {
      return error(res, 'FLOW-400', '仅草稿版本可部署');
    }
    const now = new Date().toISOString();
    vers[idx] = {
      ...vers[idx],
      status: 1,
      deployedAt: now,
      suspendedAt: undefined,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    syncMaster(vers[idx].definitionId);
    res.send({ success: true, data: versionView(vers[idx]) });
  },

  /** POST /api/bpm-server/flow/version/:id/suspend — 已部署 → 挂起 (1→2) 仅最新已部署可挂起 */
  'POST /api/bpm-server/flow/version/:id/suspend': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    if (vers[idx].status !== 1) {
      return error(res, 'FLOW-400', '仅已部署版本可挂起');
    }
    const latestDeployed = latestDeployedVersionOf(vers[idx].definitionId);
    if (!latestDeployed || latestDeployed.id !== id) {
      return error(res, 'FLOW-400', '仅最新已部署版本可挂起');
    }
    const now = new Date().toISOString();
    vers[idx] = {
      ...vers[idx],
      status: 2,
      suspendedAt: now,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    syncMaster(vers[idx].definitionId);
    res.send({ success: true, data: versionView(vers[idx]) });
  },

  /** POST /api/bpm-server/flow/version/:id/activate — 挂起 → 已部署 (2→1) */
  'POST /api/bpm-server/flow/version/:id/activate': async (req: Request, res: Response) => {
    await waitTime(220);
    const id = Number(req.params.id);
    const idx = vers.findIndex((v) => v.id === id);
    if (idx < 0) return error(res, 'FLOW-404', '版本不存在');
    if (vers[idx].status !== 2) {
      return error(res, 'FLOW-400', '仅挂起版本可激活');
    }
    // 激活后必须仍是最新挂起版本（避免历史挂起版本被任意激活）
    const latestSuspended = latestSuspendedVersionOf(vers[idx].definitionId);
    if (!latestSuspended || latestSuspended.id !== id) {
      return error(res, 'FLOW-400', '仅最新挂起版本可激活');
    }
    const now = new Date().toISOString();
    vers[idx] = {
      ...vers[idx],
      status: 1,
      suspendedAt: undefined,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    syncMaster(vers[idx].definitionId);
    res.send({ success: true, data: versionView(vers[idx]) });
  },
};