import camundaModdle from 'flowable-bpmn-moddle/resources/camunda.json';

/** moddle 类型定义（只声明用到的字段） */
type ModdleType = {
  name: string;
  superClass?: string[];
  extends?: string[];
  isAbstract?: boolean;
  properties?: Record<string, unknown>[];
  meta?: Record<string, unknown>;
};

/** moddle 扩展包 */
type ModdlePackage = {
  name: string;
  uri: string;
  prefix: string;
  xml?: Record<string, unknown>;
  associations?: unknown[];
  types: ModdleType[];
};

const base = camundaModdle as unknown as ModdlePackage;

/**
 * flowable 扩展属性定义。
 *
 * 在 flowable-bpmn-moddle 自带定义的基础上：
 *   1. Assignable 补两个属性：
 *      flowable:operations    —— 当前节点允许办理人执行的操作，逗号分隔的 code 集合
 *      flowable:resultVariable —— 历史属性（审核结果变量），设计器已不写不读；
 *      保留声明只是为了老流程里已存在的值在解析 / 重新保存时不被丢掉
 *   2. 补三个扩展元素：
 *      flowable:operation          —— 自定义审核按钮的定义
 *      flowable:candidateGroupOrgType —— 候选处理人的「发起人所在」
 *      flowable:candidateGroupType     —— 候选处理人的来源类型（position 职务 / role 角色）
 *      flowable:conditionConfig        —— 连线流转条件的可视化配置 JSON
 *      flowable:formKey                —— 老流程里以扩展元素形式保存的关联表单 Key
 *   3. 会签用标准标签 bpmn:multiInstanceLoopCharacteristics，
 *      flowable 自带的 Collectable 扩展已经支持 flowable:collection / flowable:elementVariable，
 *      这里不用再登记类型。
 *
 * 扩展元素只以 <extensionElements> 子元素的形式存在（不是节点属性），
 * 所以必须在 moddle 里登记类型，否则解析时会被当成未知类型丢弃、序列化时也写不出来。
 */
export const flowableModdle: ModdlePackage = {
  ...base,
  types: [
    ...base.types.map((type) =>
      type.name === 'Assignable'
        ? {
            ...type,
            properties: [
              ...(type.properties ?? []),
              { name: 'operations', isAttr: true, type: 'String' },
              { name: 'resultVariable', isAttr: true, type: 'String' },
            ],
          }
        : type,
    ),
    {
      // 自定义审核按钮定义：<flowable:operation code="cc" name="抄送" buttonType="default" />
      name: 'Operation',
      superClass: ['Element'],
      properties: [
        { name: 'name', isAttr: true, type: 'String' },
        { name: 'code', isAttr: true, type: 'String' },
        { name: 'buttonType', isAttr: true, type: 'String' },
        { name: 'icon', isAttr: true, type: 'String' },
      ],
    },
    {
      name: 'CandidateGroupOrgType',
      superClass: ['Element'],
      properties: [{ name: 'value', isBody: true, type: 'String' }],
    },
    {
      name: 'CandidateGroupType',
      superClass: ['Element'],
      properties: [{ name: 'value', isBody: true, type: 'String' }],
    },
    {
      // 流转条件配置：<flowable:conditionConfig json="[...]" />
      name: 'ConditionConfig',
      superClass: ['Element'],
      properties: [{ name: 'json', isAttr: true, type: 'String' }],
    },
    {
      // 老流程里 formKey 也存在扩展元素里：<flowable:formKey>zhuguan</flowable:formKey>
      // 不登记这个类型，bpmn-js 导入时会把整段当成未知元素丢掉，条件配置就找不到表单字段
      name: 'FormKey',
      superClass: ['Element'],
      properties: [{ name: 'value', isBody: true, type: 'String' }],
    },
  ],
};
