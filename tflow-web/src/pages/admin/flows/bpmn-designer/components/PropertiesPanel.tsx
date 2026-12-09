import {
  BranchesOutlined,
  DeleteOutlined,
  FormOutlined,
  PlusOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  Button,
  Checkbox,
  Collapse,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  Space,
  theme,
} from 'antd';
import type BpmnFactory from 'bpmn-js/lib/features/modeling/BpmnFactory';
import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import React, { useEffect, useMemo, useState } from 'react';
import { getFlowVersion } from '@/services/flow/flows';
import { listAllForms } from '@/services/form/forms';
import type { BpmnServiceMap } from '../types';
import type { PickerSource } from './AssigneePicker';
import AssigneePicker from './AssigneePicker';
import ConditionConfigModal from './ConditionConfigModal';
import {
  buildConditionConfigExtension,
  readConditionConfigJson,
} from './conditionConfig';
import { buildConditionFields, readTaskFormKey } from './conditionFields';
import {
  applyDefaultFlow,
  canBeDefaultFlow,
  isDefaultFlow,
} from './defaultFlow';
import {
  buildCollectionExpression,
  buildCompletionCondition,
  buildDirectorExpression,
  buildVariableExpression,
  EXPRESSION_TYPE_COLLECTION,
  EXPRESSION_TYPE_COMPLETION,
  EXPRESSION_TYPE_DIRECTOR,
  EXPRESSION_TYPE_VARIABLE,
  parseExpressionEnvelope,
} from './expressions';
import { canHaveFlowCondition } from './flowConditions';
import {
  definitionsOfCodes,
  OPERATION_TYPE,
  OPERATIONS_PROP,
  type OperationDef,
  readOperationCodes,
  readOperationDefinitions,
} from './operations';
import { PALETTE_MESSAGE_ID_PREFIX } from './palette';
import {
  buildServiceTaskExpression,
  findServiceTaskType,
  LEGACY_SERVICE_PROPS,
  parseServiceTaskExpression,
  SERVICE_TASK_DELEGATE_PROP,
  SERVICE_TASK_TYPES,
} from './serviceTasks';

type PropertiesPanelProps = {
  modeler: Modeler<BpmnServiceMap> | null;
  /** 当前流程定义 ID（URL `?flowId=`），用于查当前版本的表单列表 */
  flowId?: number;
  /** 当前流程版本 ID（URL `?versionId=`），用于查当前版本的表单列表 */
  versionId?: number;
};

/** 表单字段 → businessObject 上的属性名（flowable 扩展属性带命名空间前缀） */
type Field = {
  /** antd Form 的字段名 */
  name: string;
  /** businessObject 属性名 */
  prop: string;
  /** i18n id */
  labelId: string;
  /** 缺省文案 */
  defaultLabel: string;
  placeholder?: string;
};

/**
 * 分配方式（用户类型）→ 写回的 flowable 扩展属性。
 *
 * 分配方式本身不落库（Flowable 运行时只认下面这些扩展属性），
 * 面板重新打开时按「哪个扩展属性有值」反推当前分配方式。
 */
type AssigneeType =
  | 'assignee'
  | 'candidateUsers'
  | 'candidatePositions'
  | 'candidateLevels'
  /** 历史：候选角色（已下线，只用于兼容老流程上残留的配置） */
  | 'candidateGroups'
  | 'director';

/** 处理人（指定人 / 直接主管） */
const ASSIGNEE_PROP = 'flowable:assignee';
/** 候选人 */
const CANDIDATE_USERS_PROP = 'flowable:candidateUsers';
/**
 * 候选职务 / 候选职级：都写在这一个属性上（id 用逗号分隔），
 * 到底是哪一种由扩展元素 flowable:candidateGroupType 区分。
 * 历史遗留的「候选角色」也写在这里（已下线，只为兼容老流程）。
 */
const CANDIDATE_GROUPS_PROP = 'flowable:candidateGroups';
/**
 * 关联表单：节点要渲染的业务表单 Key。
 *
 * 值取自「当前流程版本下的表单列表」（GET /flow/:flowId/version/:versionId/forms/all），
 * 存的是 Form.formKey。Flowable 的 FormSupported 扩展已定义该属性，
 * 解析 / 序列化都由 flowable-bpmn-moddle 直接支持，无需改 moddle。
 */
const FORM_KEY_PROP = 'flowable:formKey';
/** 按钮样式（对应 Runtime.Operation.buttonType） */
const BUTTON_TYPES: NonNullable<Runtime.Operation['buttonType']>[] = [
  'primary',
  'default',
  'danger',
  'dashed',
  'link',
];
/** 按钮样式的缺省文案 */
const BUTTON_TYPE_LABELS: Record<string, string> = {
  primary: '主要',
  default: '默认',
  danger: '危险',
  dashed: '虚线',
  link: '链接',
};

/** 扩展元素：候选来源类型（position 候选职务 / role 候选角色） */
const CANDIDATE_GROUP_TYPE = 'flowable:CandidateGroupType';
/**
 * 扩展元素：候选处理人的「发起人所在」
 *
 * company 公司 / subsidiary 子公司 / topDept 顶级部门 / dept 当前部门
 */
const CANDIDATE_GROUP_ORG_TYPE = 'flowable:CandidateGroupOrgType';
/**
 * 会签：标准的多实例标签（直接挂在 userTask 下）
 * <bpmn:multiInstanceLoopCharacteristics isSequential="false"
 *     flowable:collection="${'<JSON 信封>'}"
 *     flowable:elementVariable="approver">
 *   <bpmn:completionCondition>${'<JSON 信封>'}</bpmn:completionCondition>
 * </bpmn:multiInstanceLoopCharacteristics>
 */
const MULTI_INSTANCE_TYPE = 'bpmn:MultiInstanceLoopCharacteristics';
/** 多实例标签在节点上的属性名 */
const MULTI_INSTANCE_PROP = 'loopCharacteristics';
/** 会签时每个实例的处理人取这个多实例变量 */
const MULTI_INSTANCE_ELEMENT_VARIABLE = 'approver';
/**
 * 会签时每个实例的处理人取多实例变量 approver。
 * 存 JSON 信封 `variable`，不直接写 `${approver}`。
 */
const MULTI_INSTANCE_ASSIGNEE = buildVariableExpression(
  MULTI_INSTANCE_ELEMENT_VARIABLE,
);
/** 老 XML 里的多实例变量 / 直接主管表达式：读到后按新信封重写 */
// biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
const LEGACY_MULTI_INSTANCE_ASSIGNEE = '${approver}';
// biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
const LEGACY_DIRECTOR_ASSIGNEE = '${flowUtils.director(applyUserId)}';
/** 审批方式：常规审批 / 会签 */
type ApprovalMode = 'normal' | 'countersign';
/** 会签类型：并行 / 串行 */
type CountersignType = 'parallel' | 'sequential';
/** 会签的缺省通过比例：所有审批人通过 */
const DEFAULT_COMPLETION_PERCENTAGE = 100;

/** 由本面板维护、重写时需要替换掉的扩展元素 */
const MANAGED_EXTENSION_TYPES = [
  CANDIDATE_GROUP_TYPE,
  CANDIDATE_GROUP_ORG_TYPE,
];

/** 旧的分配方式标记属性：不再写入，节点上已有则清掉 */
const LEGACY_ASSIGNEE_TYPE_PROP = 'flowable:assigneeType';
/** 旧的候选职务属性：现在统一写 candidateGroups，节点上已有则清掉 */
const LEGACY_CANDIDATE_POSITIONS_PROP = 'flowable:candidatePositions';
/** 旧的「发起人所在」属性：现在改成扩展元素，节点上已有则清掉 */
const LEGACY_ORG_TYPE_PROP = 'flowable:initiatorOrgType';

/** 「发起人所在」的默认值：公司 */
const DEFAULT_ORG_TYPE = 'company';

/** 需要额外指定「发起人所在」的分配方式 */
const ORG_TYPE_REQUIRED: AssigneeType[] = [
  'candidatePositions',
  'candidateLevels',
  'candidateGroups',
];

/** 读取节点上某个扩展元素的值 */
const readExtensionValue = (
  businessObject: any,
  type: string,
): string | undefined => {
  const values: any[] = businessObject.extensionElements?.values ?? [];
  return values.find((item) => item.$type === type)?.value;
};

/** 读取节点上的会签（标准多实例标签）配置 */
const readMultiInstance = (businessObject: any) => {
  const multiInstance = businessObject.get(MULTI_INSTANCE_PROP);
  if (!multiInstance || multiInstance.$type !== MULTI_INSTANCE_TYPE) {
    return undefined;
  }
  return {
    isSequential: multiInstance.get('isSequential') === true,
    collection: multiInstance.get('flowable:collection') as string | undefined,
    completionPercentage: parseCompletionPercentage(
      multiInstance.get('completionCondition')?.body,
    ),
  };
};

/** 集合信封 → 参与人编码（兼容老的直接表达式） */
const parseCollectionExpression = (collection?: string): string => {
  const envelope = parseExpressionEnvelope(collection);
  if (envelope?.expressionType === EXPRESSION_TYPE_COLLECTION) {
    return typeof envelope.params.value === 'string'
      ? envelope.params.value
      : '';
  }
  const matched = /^\$\{flowUtils\.strToList\('(.*)'\)\}$/.exec(
    collection ?? '',
  );
  return matched ? matched[1].replace(/\\(.)/g, '$1') : '';
};

/** 完成条件信封 → 通过比例（兼容老的直接表达式） */
const parseCompletionPercentage = (condition?: string): number => {
  const envelope = parseExpressionEnvelope(condition);
  if (envelope?.expressionType === EXPRESSION_TYPE_COMPLETION) {
    const percentage = Number(envelope.params.percentage);
    if (Number.isFinite(percentage) && percentage >= 1 && percentage <= 100) {
      return Math.round(percentage);
    }
  }
  const text = condition ?? '';
  // 兼容历史写法：所有实例都完成才算通过
  if (/nrOfCompletedInstances\s*==\s*nrOfInstances/.test(text)) {
    return 100;
  }
  const matched =
    /nrOfCompletedInstances\s*\/\s*nrOfInstances\s*>=\s*([\d.]+)/.exec(text);
  if (matched) {
    return Math.round(Number(matched[1]) * 100);
  }
  return DEFAULT_COMPLETION_PERCENTAGE;
};

/** 生成会签用的标准多实例标签 */
const buildMultiInstance = (
  bpmnFactory: BpmnFactory,
  options: {
    isSequential: boolean;
    collection?: string;
    completionPercentage: number;
  },
) => {
  const completionCondition = bpmnFactory.create('bpmn:Expression', {
    body: buildCompletionCondition(options.completionPercentage),
  });
  return bpmnFactory.create(MULTI_INSTANCE_TYPE, {
    isSequential: options.isSequential,
    'flowable:collection': options.collection,
    'flowable:elementVariable': MULTI_INSTANCE_ELEMENT_VARIABLE,
    completionCondition,
  });
};

/**
 * 重新组装 <extensionElements>：只替换 flowable 的这两个自定义扩展元素，
 * 其余扩展内容原样保留；一个都不剩时返回 undefined（表示删掉 extensionElements）。
 *
 * operations 不传 = 保留节点上已有的按钮定义；传数组 = 按数组重建（空数组 = 清空）。
 */
const buildExtensionElements = (
  bpmnFactory: BpmnFactory,
  businessObject: any,
  values: {
    candidateGroupType?: string;
    candidateGroupOrgType?: string;
    operations?: OperationDef[];
  },
) => {
  const kept: any[] = (businessObject.extensionElements?.values ?? []).filter(
    (item: any) =>
      !MANAGED_EXTENSION_TYPES.includes(item.$type) &&
      // 传了 operations 就按新定义重建，否则保留节点上已有的
      (values.operations ? item.$type !== OPERATION_TYPE : true),
  );
  const next = [...kept];
  if (values.candidateGroupOrgType) {
    next.push(
      bpmnFactory.create(CANDIDATE_GROUP_ORG_TYPE, {
        value: values.candidateGroupOrgType,
      }),
    );
  }
  if (values.candidateGroupType) {
    next.push(
      bpmnFactory.create(CANDIDATE_GROUP_TYPE, {
        value: values.candidateGroupType,
      }),
    );
  }
  if (values.operations) {
    values.operations.forEach((op) => {
      next.push(
        bpmnFactory.create(OPERATION_TYPE, {
          code: op.code,
          name: op.name,
          buttonType: op.buttonType,
          icon: op.icon,
        }),
      );
    });
  }
  return next.length
    ? bpmnFactory.create('bpmn:ExtensionElements', { values: next })
    : undefined;
};

/**
 * 反推节点上的分配方式与处理人。
 *
 * 分配方式本身不落库（Flowable 运行时只认上面这些扩展属性），
 * 面板重新打开时按「哪个扩展属性有值」反推：
 * 候选职务 / 候选角色都写在 candidateGroups 上，靠扩展元素 candidateGroupType 区分来源。
 */
const readAssigneeState = (businessObject: any) => {
  const assignee = businessObject.get(ASSIGNEE_PROP) as string | undefined;
  const assigneeEnvelope = parseExpressionEnvelope(assignee);
  // 直接主管：处理人由后端按 director 类型生成 flowUtils 调用
  if (
    assigneeEnvelope?.expressionType === EXPRESSION_TYPE_DIRECTOR ||
    assignee === LEGACY_DIRECTOR_ASSIGNEE
  ) {
    return { type: 'director' as AssigneeType, value: assignee ?? '' };
  }
  // 会签实例变量：老 XML 里可能是裸的 ${approver}
  if (
    assigneeEnvelope?.expressionType === EXPRESSION_TYPE_VARIABLE ||
    assignee === LEGACY_MULTI_INSTANCE_ASSIGNEE
  ) {
    return { type: 'assignee' as AssigneeType, value: assignee ?? '' };
  }
  if (businessObject.get(CANDIDATE_USERS_PROP)) {
    return {
      type: 'candidateUsers' as AssigneeType,
      value: businessObject.get(CANDIDATE_USERS_PROP),
    };
  }
  if (businessObject.get(CANDIDATE_GROUPS_PROP)) {
    return {
      type:
        readExtensionValue(businessObject, CANDIDATE_GROUP_TYPE) === 'position'
          ? ('candidatePositions' as AssigneeType)
          : readExtensionValue(businessObject, CANDIDATE_GROUP_TYPE) === 'level'
            ? ('candidateLevels' as AssigneeType)
            : ('candidateGroups' as AssigneeType),
      value: businessObject.get(CANDIDATE_GROUPS_PROP),
    };
  }
  // 兼容历史数据：候选职务曾写在 flowable:candidatePositions 上
  if (businessObject.get(LEGACY_CANDIDATE_POSITIONS_PROP)) {
    return {
      type: 'candidatePositions' as AssigneeType,
      value: businessObject.get(LEGACY_CANDIDATE_POSITIONS_PROP),
    };
  }
  return {
    type: 'assignee' as AssigneeType,
    value: businessObject.get(ASSIGNEE_PROP) ?? '',
  };
};

/** 节点类型 → 额外可编辑字段（服务任务改成从服务列表里选，见 serviceTasks.ts） */
const EXTRA_FIELDS: Record<string, Field[]> = {
  'bpmn:UserTask': [],
  'bpmn:ServiceTask': [],
};

/** 扩展分类下渲染的内容 */
type SectionKind =
  | 'assignee'
  | 'operations'
  | 'form'
  | 'fields'
  | 'condition'
  | 'service';

/** 扩展分类的展示信息 */
type Section = {
  /** 折叠面板的 key */
  key: string;
  /** 该分类渲染哪一组字段 */
  kind: SectionKind;
  icon: React.ReactNode;
  labelId: string;
  defaultLabel: string;
};

/** 节点类型 → 扩展分类 */
const EXTRA_SECTIONS: Record<string, Section[]> = {
  'bpmn:UserTask': [
    {
      key: 'approver',
      kind: 'assignee',
      icon: <UserOutlined />,
      labelId: 'pages.admin.flows.bpmnDesigner.property.section.approver',
      defaultLabel: '审核者',
    },
    {
      key: 'operations',
      kind: 'operations',
      icon: <ThunderboltOutlined />,
      labelId: 'pages.admin.flows.bpmnDesigner.property.section.operations',
      defaultLabel: '审核操作',
    },
    {
      key: 'form',
      kind: 'form',
      icon: <FormOutlined />,
      labelId: 'pages.admin.flows.bpmnDesigner.property.section.form',
      defaultLabel: '关联表单',
    },
  ],
  'bpmn:ServiceTask': [
    {
      key: 'service',
      kind: 'service',
      icon: <ToolOutlined />,
      labelId: 'pages.admin.flows.bpmnDesigner.property.section.service',
      defaultLabel: '服务配置',
    },
  ],
  'bpmn:SequenceFlow': [
    {
      key: 'condition',
      kind: 'condition',
      icon: <BranchesOutlined />,
      labelId: 'pages.admin.flows.bpmnDesigner.property.section.condition',
      defaultLabel: '流转条件',
    },
  ],
};

/** 节点类型 → 调色板 i18n key 后缀（复用调色板文案，避免重复维护） */
const TYPE_LABEL_SUFFIX: Record<string, string> = {
  'bpmn:StartEvent': 'startEvent',
  'bpmn:EndEvent': 'endEvent',
  'bpmn:ExclusiveGateway': 'exclusiveGateway',
  'bpmn:UserTask': 'userTask',
  'bpmn:ServiceTask': 'serviceTask',
};

/**
 * 右侧属性面板：按分类折叠展示并编辑选中节点的属性。
 *
 * - 基本设置：节点 Key（只读）+ 节点名称，所有节点生效（bpmn:FlowElement#name）
 * - 审核者（用户任务）：用户类型 + 发起人所在 + 处理人，写回 flowable 扩展属性
 * - 审核操作（用户任务）：审核按钮只支持自定义一种，可自由增删按钮，
 *   写回 flowable:operations + 扩展元素里的按钮定义；没配就是没有按钮
 * - 关联表单（用户任务）：从当前流程版本的表单列表里选一张，写回 flowable:formKey
 * - 服务配置（Service Task）：从服务列表里选一个并填参数，写回 flowable:delegateExpression
 *   （值是 JSON 信封的字符串字面量，用户填不了任意表达式）
 */
const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  modeler,
  flowId,
  versionId,
}) => {
  const intl = useIntl();
  const { token } = theme.useToken();
  const [form] = Form.useForm();
  const [element, setElement] = useState<Element | null>(null);
  /** 关联表单下拉：当前流程版本下的全部表单（value = formKey） */
  const [formOptions, setFormOptions] = useState<
    { label: string; value: string }[]
  >([]);
  const [formOptionsLoading, setFormOptionsLoading] = useState(false);
  /** 当前版本的完整表单（配置流转条件时用来取字段） */
  const [versionForms, setVersionForms] = useState<Form.FormItem[]>([]);
  const [initialFormId, setInitialFormId] = useState<number | undefined>();
  /** 流转条件：编辑原始表达式 / 可视化配置两个弹窗 */
  const [conditionEditOpen, setConditionEditOpen] = useState(false);
  const [conditionEditValue, setConditionEditValue] = useState('');
  const [conditionConfigOpen, setConditionConfigOpen] = useState(false);

  // 分配方式决定处理人选择器的数据源与是否多选
  const assigneeType = Form.useWatch('assigneeType', form) as
    | AssigneeType
    | undefined;
  // 指定人 / 候选人从「用户选择」弹窗挑人，候选职务挑职务、候选职级挑职级
  // （role 只剩老流程的候选角色回显用）
  const assigneeSource: PickerSource =
    assigneeType === 'candidatePositions'
      ? 'position'
      : assigneeType === 'candidateLevels'
        ? 'level'
        : assigneeType === 'candidateGroups'
          ? 'role'
          : 'user';
  const assigneeMultiple =
    assigneeType !== undefined && assigneeType !== 'assignee';
  // 直接主管：处理人固定为 director，不需要人工挑选
  const isDirector = assigneeType === 'director';
  // 候选职务 / 候选职级 / 候选角色还要指定「发起人所在」
  const showInitiatorOrgType =
    assigneeType !== undefined && ORG_TYPE_REQUIRED.includes(assigneeType);
  // 审批方式：常规审批 / 会签
  const approvalMode = Form.useWatch('approvalMode', form) as
    | ApprovalMode
    | undefined;
  // 已选表单 Key：节点上存的值可能来自别的版本（切换版本 / 表单被删）
  const formKeyValue = Form.useWatch('formKey', form) as string | undefined;
  // 默认分支：勾上后这条连线不再配表达式
  const isDefaultBranch = Boolean(Form.useWatch('isDefault', form));
  // 当前表达式（只读展示，编辑 / 配置都走弹窗）
  const conditionExpression = Form.useWatch('conditionExpression', form) as
    | string
    | undefined;
  const conditionConfigJson = Form.useWatch('conditionConfig', form) as
    | string
    | undefined;
  const conditionFields = useMemo(
    () =>
      buildConditionFields({
        modeler,
        element,
        forms: versionForms,
        initialFormId,
      }),
    [modeler, element, versionForms, initialFormId],
  );
  // 服务任务：选中的服务（决定渲染哪些参数）
  const serviceType = Form.useWatch('serviceType', form) as string | undefined;
  const serviceTypeDef = findServiceTaskType(serviceType);
  // 节点上已有的实现类 / 表达式 / 手写代理表达式都不是设计器写的，需要提示重新选择
  const serviceUnsupported = useMemo(() => {
    if (element?.type !== 'bpmn:ServiceTask') return false;
    // 已经在面板里选了服务：写回时会把旧配置覆盖掉，不用再提示
    if (serviceType) return false;
    const businessObject = element.businessObject as any;
    if (LEGACY_SERVICE_PROPS.some((prop) => businessObject.get(prop))) {
      return true;
    }
    const delegate = businessObject.get(SERVICE_TASK_DELEGATE_PROP) as
      | string
      | undefined;
    return Boolean(delegate) && !parseServiceTaskExpression(delegate);
  }, [element, serviceType]);
  const formKeyMissing = useMemo(
    () =>
      Boolean(formKeyValue) &&
      formOptions.length > 0 &&
      !formOptions.some((item) => item.value === formKeyValue),
    [formKeyValue, formOptions],
  );
  // 会签：参与人只能是候选用户 / 候选职务 / 候选职级
  const isCountersign = approvalMode === 'countersign';
  // 用户类型选项：会签时排除指定人 / 直接主管
  const assigneeTypeOptions = useMemo(() => {
    const options: {
      value: AssigneeType;
      label: string;
      disabled?: boolean;
    }[] = [
      {
        value: 'assignee',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeAssignee',
          defaultMessage: '指定人',
        }),
      },
      {
        value: 'candidateUsers',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeCandidate',
          defaultMessage: '候选人',
        }),
      },
      {
        value: 'candidatePositions',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeCandidatePosition',
          defaultMessage: '候选职务',
        }),
      },
      {
        value: 'candidateLevels',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeCandidateLevel',
          defaultMessage: '候选职级',
        }),
      },
      {
        value: 'director',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeDirector',
          defaultMessage: '直接主管',
        }),
      },
    ];
    // 老流程上残留的「候选角色」（已下线）：不再作为可选项，但要让这个节点看得出原配置，
    // 免得选了别的类型后旧值被悄悄清掉却没人知道
    if (assigneeType === 'candidateGroups') {
      options.unshift({
        value: 'candidateGroups',
        label: intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.assigneeTypeCandidateGroupOffline',
          defaultMessage: '候选角色（已下线）',
        }),
        disabled: true,
      });
    }
    return isCountersign
      ? options.filter(
          (option) =>
            option.value !== 'assignee' && option.value !== 'director',
        )
      : options;
  }, [intl, isCountersign, assigneeType]);
  // 按钮样式选项
  const buttonTypeOptions = BUTTON_TYPES.map((type) => ({
    value: type,
    label: intl.formatMessage({
      id: `pages.admin.flows.bpmnDesigner.property.buttonType.${type}`,
      defaultMessage: BUTTON_TYPE_LABELS[type],
    }),
  }));

  // 拉取「当前版本」的全部表单，作为 userTask 关联表单的可选项。
  // 版本上下文缺失（URL 没带 flowId / versionId）时不请求，下拉退化为 disabled。
  useEffect(() => {
    if (!flowId || !versionId) {
      setFormOptions([]);
      setVersionForms([]);
      setInitialFormId(undefined);
      return undefined;
    }

    let canceled = false;
    setFormOptionsLoading(true);

    (async () => {
      let forms: Form.FormItem[] = [];
      try {
        const res = await listAllForms(flowId, versionId);
        forms = res?.data ?? [];
      } catch {
        forms = [];
      }
      try {
        const version = await getFlowVersion(versionId);
        if (!canceled) {
          setInitialFormId(version?.data?.initialFormId ?? undefined);
        }
      } catch {
        // 版本号接口拿不到时只影响发起表单前缀，字段仍然按节点表单处理
      }
      if (!canceled) {
        setVersionForms(forms);
        setFormOptions(
          forms.map((item) => ({
            label: `${item.name} (${item.formKey})`,
            value: item.formKey,
          })),
        );
        setFormOptionsLoading(false);
      }
    })();

    return () => {
      canceled = true;
    };
  }, [flowId, versionId]);

  // 监听选中变化
  useEffect(() => {
    if (!modeler) return undefined;

    const eventBus = modeler.get('eventBus');
    const handleSelectionChanged = (event: any) => {
      setElement((event.newSelection?.[0] ?? null) as Element | null);
    };

    eventBus.on('selection.changed', handleSelectionChanged);
    return () => {
      eventBus.off('selection.changed', handleSelectionChanged);
    };
  }, [modeler]);

  // 选中变化 → 回填表单
  useEffect(() => {
    if (!element) {
      form.resetFields();
      return;
    }

    const businessObject = element.businessObject;
    const fields = EXTRA_FIELDS[element.type] ?? [];

    const values: Record<string, unknown> = {
      id: element.id,
      name: businessObject.get('name') ?? '',
    };

    if (element.type === 'bpmn:UserTask') {
      // 审批方式：节点上有标准多实例标签就是会签，否则常规审批
      const multiInstance = readMultiInstance(businessObject);
      values.approvalMode = multiInstance ? 'countersign' : 'normal';
      values.countersignType = (
        multiInstance?.isSequential ? 'sequential' : 'parallel'
      ) as CountersignType;
      values.completionPercentage =
        multiInstance?.completionPercentage ?? DEFAULT_COMPLETION_PERCENTAGE;

      // 分配方式不落库，按已写入的扩展属性 / 扩展元素反推
      // 会签：参与人来自多实例的集合表达式，来源类型看扩展元素 candidateGroupType
      const groupType = readExtensionValue(
        businessObject,
        CANDIDATE_GROUP_TYPE,
      );
      const countersignAssigneeType: AssigneeType =
        groupType === 'position'
          ? 'candidatePositions'
          : groupType === 'level'
            ? 'candidateLevels'
            : groupType === 'role'
              ? 'candidateGroups'
              : 'candidateUsers';
      const { type, value } = multiInstance
        ? {
            type: countersignAssigneeType,
            value: parseCollectionExpression(multiInstance.collection),
          }
        : readAssigneeState(businessObject);
      values.assigneeType = type;
      values.assigneeValue = value ?? '';
      // 「发起人所在」必选，缺省给公司
      values.initiatorOrgType =
        readExtensionValue(businessObject, CANDIDATE_GROUP_ORG_TYPE) ??
        (ORG_TYPE_REQUIRED.includes(type) ? DEFAULT_ORG_TYPE : undefined);
      // 审核按钮：只有自定义一种。优先读按钮定义；老数据只有 code 集合时，
      // 用编码补出可编辑的按钮行。两者都没有时是空列表（节点没有操作按钮）。
      const definitions = readOperationDefinitions(businessObject);
      const codes = readOperationCodes(businessObject);
      values.operations =
        definitions.length > 0 ? definitions : definitionsOfCodes(codes);
      // 关联表单：存的是当前版本下某个表单的 formKey（兼容老版扩展元素写法）
      values.formKey = readTaskFormKey(element);
    }

    if (element.type === 'bpmn:SequenceFlow') {
      // 流转条件：<conditionExpression>${...}</conditionExpression>
      values.conditionExpression =
        businessObject.get('conditionExpression')?.body ?? '';
      // 可视化配置的 JSON 不渲染成表单项，只跟着 form 一起读写
      values.conditionConfig = readConditionConfigJson(element);
      // 默认分支：网关的 default 指向这条连线
      values.isDefault = isDefaultFlow(element);
    }

    if (element.type === 'bpmn:ServiceTask') {
      // 服务配置：代理表达式里的 JSON 信封 → 选中的服务 + 参数
      const service = parseServiceTaskExpression(
        businessObject.get(SERVICE_TASK_DELEGATE_PROP) ?? '',
      );
      values.serviceType = service?.code;
      values.serviceParams = service?.params ?? {};
    }

    fields.forEach((field) => {
      values[field.name] = businessObject.get(field.prop) ?? '';
    });

    form.resetFields();
    form.setFieldsValue(values);
  }, [element, form]);

  // 表单变更 → 写回 businessObject
  const handleValuesChange = (changed: Record<string, unknown>) => {
    if (!modeler || !element) return;

    const modeling = modeler.get('modeling');
    const bpmnFactory = modeler.get('bpmnFactory');
    const fields = EXTRA_FIELDS[element.type] ?? [];
    const properties: Record<string, unknown> = {};

    if ('name' in changed) {
      properties.name = changed.name;
    }

    if (element.type === 'bpmn:UserTask') {
      // 候选职务 / 候选职级 / 候选角色的来源类型与「发起人所在」，放在扩展元素里
      const readCandidateValues = () => {
        const type =
          (form.getFieldValue('assigneeType') as AssigneeType) ?? 'assignee';
        const orgType = form.getFieldValue('initiatorOrgType') as
          | string
          | undefined;
        return ORG_TYPE_REQUIRED.includes(type)
          ? {
              candidateGroupOrgType: orgType || DEFAULT_ORG_TYPE,
              candidateGroupType:
                type === 'candidatePositions'
                  ? 'position'
                  : type === 'candidateLevels'
                    ? 'level'
                    : 'role',
            }
          : {};
      };

      const assigneeChanged =
        'assigneeType' in changed ||
        'assigneeValue' in changed ||
        'initiatorOrgType' in changed;
      const operationsChanged = 'operations' in changed;
      const countersignChanged =
        'approvalMode' in changed ||
        'countersignType' in changed ||
        'completionPercentage' in changed;

      // 审批方式：常规审批 / 会签
      const isCountersign =
        (form.getFieldValue('approvalMode') as ApprovalMode) === 'countersign';

      // 切到会签时指定人 / 直接主管不适用，统一按候选人处理
      if ('approvalMode' in changed && isCountersign) {
        const type = form.getFieldValue('assigneeType') as AssigneeType;
        if (type === 'assignee' || type === 'director') {
          form.setFieldValue('assigneeType', 'candidateUsers');
          form.setFieldValue('assigneeValue', undefined);
        }
      }

      if ('assigneeType' in changed) {
        // 切换分配方式：清空处理人，避免旧分支残留
        form.setFieldValue('assigneeValue', undefined);
        // 「发起人所在」只在候选职务 / 候选职级 / 候选角色下有意义
        const nextType = form.getFieldValue('assigneeType') as AssigneeType;
        if (ORG_TYPE_REQUIRED.includes(nextType)) {
          // 必填项，缺省给公司
          form.setFieldValue(
            'initiatorOrgType',
            (form.getFieldValue('initiatorOrgType') as string) ||
              DEFAULT_ORG_TYPE,
          );
        } else {
          form.setFieldValue('initiatorOrgType', undefined);
        }
      }

      /** 按当前表单状态重写处理人相关的扩展属性 */
      const writeAssigneeProps = () => {
        const type = form.getFieldValue('assigneeType') as AssigneeType;
        const value =
          (form.getFieldValue('assigneeValue') as string) || undefined;
        const isGroupSource =
          type === 'candidatePositions' ||
          type === 'candidateLevels' ||
          type === 'candidateGroups';
        if (isCountersign) {
          // 会签：参与人写在集合表达式里，节点上的处理人指向多实例变量 approver
          if (isGroupSource) {
            // 候选职务 / 候选职级 / 候选角色：每个实例对应一个候选组
            properties[ASSIGNEE_PROP] = undefined;
            properties[CANDIDATE_GROUPS_PROP] = MULTI_INSTANCE_ASSIGNEE;
          } else {
            // 候选人：每个实例对应一个办理人
            properties[ASSIGNEE_PROP] = MULTI_INSTANCE_ASSIGNEE;
            properties[CANDIDATE_GROUPS_PROP] = undefined;
          }
          properties[CANDIDATE_USERS_PROP] = undefined;
          return;
        }
        if (type === 'director') {
          // 直接主管：只写数据信封，真正的 flowUtils 调用由后端按 type 生成
          properties[ASSIGNEE_PROP] = buildDirectorExpression();
        } else if (type === 'assignee') {
          properties[ASSIGNEE_PROP] = value;
        } else {
          properties[ASSIGNEE_PROP] = undefined;
        }
        properties[CANDIDATE_USERS_PROP] =
          type === 'candidateUsers' ? value : undefined;
        properties[CANDIDATE_GROUPS_PROP] = isGroupSource ? value : undefined;
      };

      if (assigneeChanged || countersignChanged) {
        writeAssigneeProps();
        // 会签：写标准的多实例标签；常规审批：去掉多实例标签
        properties[MULTI_INSTANCE_PROP] = isCountersign
          ? buildMultiInstance(bpmnFactory, {
              isSequential:
                form.getFieldValue('countersignType') === 'sequential',
              collection: buildCollectionExpression(
                form.getFieldValue('assigneeValue') as string | undefined,
              ),
              completionPercentage: Number(
                form.getFieldValue('completionPercentage') ??
                  DEFAULT_COMPLETION_PERCENTAGE,
              ),
            })
          : undefined;
      }

      // 审核按钮：按用户配置的按钮定义写回；没配就清空（节点没有操作按钮）
      let operations: OperationDef[] | undefined;
      if (operationsChanged) {
        const rows = (
          (form.getFieldValue('operations') as OperationDef[] | undefined) ?? []
        ).filter((row) => row?.code);
        // 节点上存逗号分隔的 code 集合
        properties[OPERATIONS_PROP] = rows.length
          ? rows.map((row) => row.code).join(',')
          : undefined;
        operations = rows;
      }

      // 关联表单：清空即移除 flowable:formKey
      if ('formKey' in changed) {
        properties[FORM_KEY_PROP] = (changed.formKey as string) || undefined;
      }

      if (assigneeChanged || operationsChanged || countersignChanged) {
        // 旧写法不再使用
        properties[LEGACY_ASSIGNEE_TYPE_PROP] = undefined;
        properties[LEGACY_CANDIDATE_POSITIONS_PROP] = undefined;
        properties[LEGACY_ORG_TYPE_PROP] = undefined;
        properties.extensionElements = buildExtensionElements(
          bpmnFactory,
          element.businessObject,
          {
            ...readCandidateValues(),
            ...(operationsChanged ? { operations } : {}),
          },
        );
      }
    }

    if (element.type === 'bpmn:SequenceFlow' && 'isDefault' in changed) {
      // 默认分支：写网关的 default，而不是连线自己的属性。
      // 一个网关只有这一个 default，勾上这条就自动顶掉同网关的其它分支。
      const checked = Boolean(changed.isDefault);
      if (applyDefaultFlow(modeling, element, checked) && checked) {
        // 默认分支不参与条件求值，表达式和可视化配置一并清掉
        form.setFieldsValue({
          conditionExpression: '',
          conditionConfig: undefined,
        });
        properties.extensionElements = buildConditionConfigExtension(
          bpmnFactory,
          element.businessObject,
        );
      }
    }

    if (
      element.type === 'bpmn:SequenceFlow' &&
      ('conditionExpression' in changed || 'conditionConfig' in changed)
    ) {
      // 流转条件：写到 <conditionExpression>${...}</conditionExpression>，清空则删掉
      if ('conditionExpression' in changed) {
        const body = ((changed.conditionExpression as string) ?? '').trim();
        properties.conditionExpression = body
          ? bpmnFactory.create('bpmn:FormalExpression', { body })
          : undefined;
      }
      if ('conditionConfig' in changed) {
        properties.extensionElements = buildConditionConfigExtension(
          bpmnFactory,
          element.businessObject,
          (changed.conditionConfig as string) || undefined,
        );
      }
    }

    fields.forEach((field) => {
      if (field.name in changed) {
        // 空串写成 undefined = 移除该扩展属性
        properties[field.prop] = changed[field.name] || undefined;
      }
    });

    if (
      element.type === 'bpmn:ServiceTask' &&
      ('serviceType' in changed || 'serviceParams' in changed)
    ) {
      if ('serviceType' in changed) {
        // 换服务：参数是另一套，先清空避免把上一个服务的参数带过去
        form.setFieldValue('serviceParams', {});
      }
      const code = (
        'serviceType' in changed
          ? changed.serviceType
          : form.getFieldValue('serviceType')
      ) as string | undefined;
      const type = findServiceTaskType(code);
      // 清空选择 = 不配服务；选了就写回 JSON 信封，用户输入的只有参数值
      properties[SERVICE_TASK_DELEGATE_PROP] = type
        ? buildServiceTaskExpression(
            type,
            (form.getFieldValue('serviceParams') ?? {}) as Record<
              string,
              unknown
            >,
          )
        : undefined;
      // 手写的实现类 / 表达式不再支持，选了服务就一并清掉
      LEGACY_SERVICE_PROPS.forEach((prop) => {
        properties[prop] = undefined;
      });
    }

    if (Object.keys(properties).length > 0) {
      modeling.updateProperties(element, properties);
    }
  };

  // 分类：基本设置 + 节点类型对应的扩展分类
  const items = useMemo(() => {
    if (!element) return [];

    const fields = EXTRA_FIELDS[element.type] ?? [];
    // 流转条件只有排他网关发出的连线才有；并行网关等不展示该分类
    const sections = (EXTRA_SECTIONS[element.type] ?? []).filter(
      (section) =>
        section.kind !== 'condition' || canHaveFlowCondition(element),
    );
    const suffix = TYPE_LABEL_SUFFIX[element.type];
    const typeLabel = suffix
      ? intl.formatMessage({
          id: `${PALETTE_MESSAGE_ID_PREFIX}${suffix}`,
          defaultMessage: element.type,
        })
      : element.type;

    const result: any[] = [
      {
        key: 'basic',
        label: (
          <span className="flex items-center gap-2">
            <SettingOutlined />
            {intl.formatMessage({
              id: 'pages.admin.flows.bpmnDesigner.property.section.basic',
              defaultMessage: '基本设置',
            })}
            <span>({typeLabel})</span>
          </span>
        ),
        children: (
          <>
            <Form.Item
              name="id"
              label={intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.property.nodeKey',
                defaultMessage: '节点 Key',
              })}
            >
              <Input readOnly />
            </Form.Item>
            <Form.Item
              name="name"
              label={intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.property.nodeName',
                defaultMessage: '节点名称',
              })}
            >
              <Input
                placeholder={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.property.nodeNamePlaceholder',
                  defaultMessage: '请输入名称',
                })}
              />
            </Form.Item>
          </>
        ),
      },
    ];

    if (sections.length > 0) {
      // 用户任务：用户类型 + 发起人所在 + 处理人（写回 flowable 扩展属性）
      const assigneeFields =
        element.type === 'bpmn:UserTask'
          ? [
              <Form.Item
                key="approvalMode"
                name="approvalMode"
                label={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.property.approvalMode',
                  defaultMessage: '审批方式',
                })}
              >
                <Radio.Group
                  optionType="button"
                  buttonStyle="solid"
                  options={[
                    {
                      value: 'normal',
                      label: intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.approvalModeNormal',
                        defaultMessage: '常规审批',
                      }),
                    },
                    {
                      value: 'countersign',
                      label: intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.approvalModeCountersign',
                        defaultMessage: '会签',
                      }),
                    },
                  ]}
                />
              </Form.Item>,
              approvalMode === 'countersign' && (
                <React.Fragment key="countersign">
                  <Form.Item
                    name="countersignType"
                    label={intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.countersignType',
                      defaultMessage: '会签类型',
                    })}
                  >
                    <Select
                      options={[
                        {
                          value: 'parallel',
                          label: intl.formatMessage({
                            id: 'pages.admin.flows.bpmnDesigner.property.countersignTypeParallel',
                            defaultMessage: '并行会签',
                          }),
                        },
                        {
                          value: 'sequential',
                          label: intl.formatMessage({
                            id: 'pages.admin.flows.bpmnDesigner.property.countersignTypeSequential',
                            defaultMessage: '串行会签',
                          }),
                        },
                      ]}
                    />
                  </Form.Item>
                  <Form.Item
                    name="completionPercentage"
                    label={intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.completionPercentage',
                      defaultMessage: '通过比例',
                    })}
                  >
                    <InputNumber
                      min={1}
                      max={100}
                      suffix="%"
                      className="w-full"
                    />
                  </Form.Item>
                  <div className="mb-2 text-xs text-[var(--ant-color-text-secondary)]">
                    {intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.countersignHint',
                      defaultMessage:
                        '会签参与人就是上面配置的审核人；通过比例达到即视为该节点审批通过',
                    })}
                  </div>
                </React.Fragment>
              ),
              <Form.Item
                key="assigneeType"
                name="assigneeType"
                label={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.property.assigneeType',
                  defaultMessage: '用户类型',
                })}
              >
                <Select options={assigneeTypeOptions} />
              </Form.Item>,
              // 候选职务 / 候选职级 / 候选角色需要额外的「发起人所在」
              showInitiatorOrgType && (
                <Form.Item
                  key="initiatorOrgType"
                  name="initiatorOrgType"
                  label={intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgType',
                    defaultMessage: '发起人所在',
                  })}
                  rules={[
                    {
                      required: true,
                      message: intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypeRequired',
                        defaultMessage: '请选择发起人所在',
                      }),
                    },
                  ]}
                >
                  <Select
                    placeholder={intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypePlaceholder',
                      defaultMessage: '请选择',
                    })}
                    options={[
                      {
                        value: 'company',
                        label: intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypeCompany',
                          defaultMessage: '公司',
                        }),
                      },
                      {
                        value: 'subsidiary',
                        label: intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypeSubsidiary',
                          defaultMessage: '子公司',
                        }),
                      },
                      {
                        // 发起人部门向上回溯到的最高一级「部门」，整棵子树都算
                        value: 'topDept',
                        label: intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypeTopDept',
                          defaultMessage: '顶级部门',
                        }),
                      },
                      {
                        // 只匹配发起人自己的部门
                        value: 'dept',
                        label: intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.initiatorOrgTypeDept',
                          defaultMessage: '当前部门',
                        }),
                      },
                    ]}
                  />
                </Form.Item>
              ),
              !isDirector && (
                <Form.Item
                  key="assigneeValue"
                  name="assigneeValue"
                  label={intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.property.handler',
                    defaultMessage: '处理人',
                  })}
                >
                  <AssigneePicker
                    source={assigneeSource}
                    multiple={assigneeMultiple}
                    placeholder={intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.handlerPlaceholder',
                      defaultMessage: '请选择处理人',
                    })}
                  />
                </Form.Item>
              ),
            ]
          : [];

      // 用户任务：配置审核时该节点可用的按钮，写回 flowable:operations
      const operationsField =
        element.type === 'bpmn:UserTask' ? (
          <>
            <div className="mb-2 text-sm">
              {intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.property.operationsMode',
                defaultMessage: '审核按钮',
              })}
            </div>

            <Form.List name="operations">
              {(fields, { add, remove }) => (
                <div className="flex flex-col gap-2">
                  {fields.map(({ key, name, ...restField }, index) => (
                    <div
                      key={key}
                      className="rounded-md border border-[var(--ant-color-border)] p-2"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs text-[var(--ant-color-text-secondary)]">
                          #{index + 1}
                        </span>
                        <Button
                          type="text"
                          size="small"
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                        />
                      </div>
                      <Form.Item
                        {...restField}
                        name={[name, 'name']}
                        layout="vertical"
                        // 外层 Form 是横向 88px labelCol；纵向布局下 flex-basis 会
                        // 变成标签高度，撑出一大片空白。传空对象盖掉上下文的列宽。
                        labelCol={{}}
                        wrapperCol={{}}
                        label={intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.operationName',
                          defaultMessage: '按钮名称',
                        })}
                        rules={[
                          {
                            required: true,
                            message: intl.formatMessage({
                              id: 'pages.admin.flows.bpmnDesigner.property.operationNameRequired',
                              defaultMessage: '请输入按钮名称',
                            }),
                          },
                        ]}
                      >
                        <Input
                          placeholder={intl.formatMessage({
                            id: 'pages.admin.flows.bpmnDesigner.property.operationNamePlaceholder',
                            defaultMessage: '如：抄送',
                          })}
                        />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'code']}
                        layout="vertical"
                        labelCol={{}}
                        wrapperCol={{}}
                        label={intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.operationCode',
                          defaultMessage: '按钮编码',
                        })}
                        rules={[
                          {
                            required: true,
                            message: intl.formatMessage({
                              id: 'pages.admin.flows.bpmnDesigner.property.operationCodeRequired',
                              defaultMessage: '请输入按钮编码',
                            }),
                          },
                        ]}
                      >
                        <Input
                          placeholder={intl.formatMessage({
                            id: 'pages.admin.flows.bpmnDesigner.property.operationCodePlaceholder',
                            defaultMessage: '如：cc',
                          })}
                        />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'buttonType']}
                        layout="vertical"
                        labelCol={{}}
                        wrapperCol={{}}
                        label={intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.operationButtonType',
                          defaultMessage: '按钮样式',
                        })}
                      >
                        <Select options={buttonTypeOptions} />
                      </Form.Item>
                    </div>
                  ))}

                  <Button
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() =>
                      add({ code: '', name: '', buttonType: 'default' })
                    }
                  >
                    {intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.operationsAddCustom',
                      defaultMessage: '新增自定义按钮',
                    })}
                  </Button>
                </div>
              )}
            </Form.List>
          </>
        ) : null;

      // 用户任务：关联的业务表单，选项来自「当前流程版本」的表单列表
      const formField =
        element.type === 'bpmn:UserTask' ? (
          <>
            <Form.Item
              name="formKey"
              label={intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.property.formKey',
                defaultMessage: '表单',
              })}
            >
              <Select
                allowClear
                showSearch={{ optionFilterProp: 'label' }}
                loading={formOptionsLoading}
                disabled={!flowId || !versionId}
                options={formOptions}
                placeholder={intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.property.formKeyPlaceholder',
                  defaultMessage: '请选择该节点要填写的表单',
                })}
                notFoundContent={
                  formOptionsLoading
                    ? null
                    : intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.formKeyEmpty',
                        defaultMessage: '当前版本还没有表单',
                      })
                }
              />
            </Form.Item>
            <div className="text-xs text-[var(--ant-color-text-secondary)]">
              {!flowId || !versionId
                ? intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.property.formKeyNoContext',
                    defaultMessage:
                      '未指定流程版本，无法读取表单列表，请从「设计流程」入口进入',
                  })
                : intl.formatMessage({
                    id: 'pages.admin.flows.bpmnDesigner.property.formKeyHint',
                    defaultMessage:
                      '选项为当前流程版本下的全部表单；运行时由该节点渲染这张表单，留空表示该节点不填表单',
                  })}
            </div>
            {formKeyMissing && (
              <div className="text-xs text-[var(--ant-color-warning-text)]">
                {intl.formatMessage({
                  id: 'pages.admin.flows.bpmnDesigner.property.formKeyMissing',
                  defaultMessage:
                    '已选的表单不在当前版本的表单列表中（可能切换过版本或表单已被删除），请重新选择',
                })}
              </div>
            )}
          </>
        ) : null;

      sections.forEach((section) => {
        result.push({
          key: section.key,
          label: (
            <span className="flex items-center gap-2">
              {section.icon}
              {intl.formatMessage({
                id: section.labelId,
                defaultMessage: section.defaultLabel,
              })}
            </span>
          ),
          children: (
            <>
              {section.kind === 'assignee' && assigneeFields}
              {section.kind === 'operations' && operationsField}
              {section.kind === 'form' && formField}
              {section.kind === 'condition' && (
                <>
                  {/* 表达式和配置不在界面里直接编辑，但必须注册到 Form，useWatch 才会跟随更新 */}
                  <Form.Item name="conditionExpression" hidden>
                    <Input />
                  </Form.Item>
                  <Form.Item name="conditionConfig" hidden>
                    <Input />
                  </Form.Item>
                  {canBeDefaultFlow(element) && (
                    <Form.Item
                      name="isDefault"
                      valuePropName="checked"
                      label={intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.isDefaultFlow',
                        defaultMessage: '默认分支',
                      })}
                    >
                      <Checkbox />
                    </Form.Item>
                  )}
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium">
                      {intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.conditionExpression',
                        defaultMessage: '表达式',
                      })}
                    </span>
                    <Space size={4}>
                      <Button
                        size="small"
                        // 默认分支不参与条件求值，不能再写表达式
                        disabled={canBeDefaultFlow(element) && isDefaultBranch}
                        onClick={() => {
                          setConditionEditValue(conditionExpression ?? '');
                          setConditionEditOpen(true);
                        }}
                      >
                        {intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.conditionEdit',
                          defaultMessage: '编辑',
                        })}
                      </Button>
                      <Button
                        size="small"
                        type="primary"
                        disabled={canBeDefaultFlow(element) && isDefaultBranch}
                        onClick={() => setConditionConfigOpen(true)}
                      >
                        {intl.formatMessage({
                          id: 'pages.admin.flows.bpmnDesigner.property.conditionConfig',
                          defaultMessage: '配置',
                        })}
                      </Button>
                    </Space>
                  </div>
                  <div
                    className="rounded-sm px-2 py-1 text-xs"
                    style={{
                      background: token.colorWarningBg,
                      color: token.colorText,
                      wordBreak: 'break-all',
                    }}
                  >
                    {conditionExpression ||
                      intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.conditionNotConfigured',
                        defaultMessage: '未配置',
                      })}
                  </div>
                </>
              )}
              {section.kind === 'fields' &&
                fields.map((field) => (
                  <Form.Item
                    key={field.name}
                    name={field.name}
                    label={intl.formatMessage({
                      id: field.labelId,
                      defaultMessage: field.defaultLabel,
                    })}
                  >
                    <Input placeholder={field.placeholder} />
                  </Form.Item>
                ))}
              {section.kind === 'service' && (
                <>
                  <Form.Item
                    name="serviceType"
                    label={intl.formatMessage({
                      id: 'pages.admin.flows.bpmnDesigner.property.serviceType',
                      defaultMessage: '服务',
                    })}
                  >
                    <Select
                      allowClear
                      placeholder={intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.serviceTypePlaceholder',
                        defaultMessage: '请选择该节点要执行的服务',
                      })}
                      options={SERVICE_TASK_TYPES.map((item) => ({
                        value: item.code,
                        label: intl.formatMessage({
                          id: item.labelId,
                          defaultMessage: item.defaultLabel,
                        }),
                      }))}
                    />
                  </Form.Item>
                  {(serviceTypeDef?.params ?? []).map((param) => (
                    <Form.Item
                      key={param.key}
                      name={['serviceParams', param.key]}
                      label={intl.formatMessage({
                        id: param.labelId,
                        defaultMessage: param.defaultLabel,
                      })}
                    >
                      {param.type === 'number' ? (
                        <InputNumber
                          className="w-full"
                          placeholder={param.placeholder}
                        />
                      ) : (
                        <Input placeholder={param.placeholder} />
                      )}
                    </Form.Item>
                  ))}
                  {serviceTypeDef && (
                    <div
                      className="rounded-sm px-2 py-1 text-xs"
                      style={{
                        background: token.colorFillTertiary,
                        color: token.colorTextSecondary,
                      }}
                    >
                      {intl.formatMessage({
                        id: serviceTypeDef.hintId,
                        defaultMessage: serviceTypeDef.hint,
                      })}
                    </div>
                  )}
                  {serviceUnsupported && (
                    <div
                      className="mt-2 rounded-sm px-2 py-1 text-xs"
                      style={{
                        background: token.colorWarningBg,
                        color: token.colorText,
                      }}
                    >
                      {intl.formatMessage({
                        id: 'pages.admin.flows.bpmnDesigner.property.serviceUnsupported',
                        defaultMessage:
                          '该节点用的是手写的实现类或表达式，设计器不支持，请重新选择服务（保存时会校验失败）',
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          ),
        });
      });
    }

    return result;
  }, [
    element,
    intl,
    assigneeSource,
    assigneeMultiple,
    assigneeTypeOptions,
    showInitiatorOrgType,
    isDirector,
    buttonTypeOptions,
    approvalMode,
    formOptions,
    formOptionsLoading,
    formKeyMissing,
    isDefaultBranch,
    serviceTypeDef,
    serviceUnsupported,
    flowId,
    versionId,
  ]);

  return (
    <aside className="h-full w-[320px] shrink-0 overflow-y-auto rounded-md bg-white shadow-sm">
      {!element && (
        <div className="py-8 text-center text-gray-500">
          {intl.formatMessage({
            id: 'pages.admin.flows.bpmnDesigner.property.selectHint',
            defaultMessage: '请在画布中选择一个节点',
          })}
        </div>
      )}

      {/* 表单常驻挂载：切回画布时 antd 不会报「form 未连接」 */}
      <Form
        form={form}
        layout="horizontal"
        labelCol={{ flex: '0 0 88px' }}
        // 控制列用 0% 基准并允许收缩，否则「处理人」的标签与输入框、按钮会被挤到两行
        wrapperCol={{ flex: '1 1 0%', style: { minWidth: 0 } }}
        labelAlign="right"
        onValuesChange={handleValuesChange}
      >
        <Collapse
          bordered
          expandIconPlacement="start"
          defaultActiveKey={['basic', 'condition']}
          items={items}
        />
      </Form>

      {/* 编辑原始 UEL 表达式：手动改过后清掉结构化配置，避免下次配置弹窗覆盖 */}
      <Modal
        open={conditionEditOpen}
        title={intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.property.conditionEditTitle',
          defaultMessage: '编辑流转条件',
        })}
        okText={intl.formatMessage({
          id: 'common.confirm',
          defaultMessage: '确定',
        })}
        cancelText={intl.formatMessage({
          id: 'common.cancel',
          defaultMessage: '取消',
        })}
        onCancel={() => setConditionEditOpen(false)}
        onOk={() => {
          // setFieldsValue 不会触发 onValuesChange，手动走一次写回逻辑
          const changed = {
            conditionExpression: conditionEditValue.trim(),
            conditionConfig: undefined,
          };
          form.setFieldsValue(changed);
          handleValuesChange(changed);
          setConditionEditOpen(false);
        }}
        destroyOnHidden
      >
        <Input.TextArea
          rows={5}
          value={conditionEditValue}
          placeholder={'$' + '{start_amount >= 20000}'}
          onChange={(event) => setConditionEditValue(event.target.value)}
        />
      </Modal>

      <ConditionConfigModal
        open={conditionConfigOpen}
        existingExpression={conditionExpression ?? ''}
        configJson={conditionConfigJson}
        fields={conditionFields}
        onCancel={() => setConditionConfigOpen(false)}
        onOk={({ expression: nextExpression, configJson: nextConfig }) => {
          // 必须显式触发写回，否则只改了 Form store，XML 里的 conditionExpression / 扩展元素不会更新
          const changed = {
            conditionExpression: nextExpression,
            conditionConfig: nextConfig,
          };
          form.setFieldsValue(changed);
          handleValuesChange(changed);
          setConditionConfigOpen(false);
        }}
      />
    </aside>
  );
};

export default PropertiesPanel;
