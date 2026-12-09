import styles from './features.module.less';

type Block = {
  no: string;
  title: string;
  desc: string;
  points: string[];
};

const BLOCKS: Block[] = [
  {
    no: '01',
    title: '流程设计',
    desc: '画布上直接连节点、配条件、选候选人。产物是一份 BPMN 2.0 XML，部署时原样交给引擎，中间不做二次转换。',
    points: [
      '条件表达式可视化配置：字段、运算符、值三列拼装，实时预览成可读语句',
      '候选人多级解析：指定人员、岗位、角色、部门主管，统一编码后下发',
      '部署前安全校验：限制监听器类名前缀，拦住把任意类塞进流程定义的做法',
      '节点表单与流程变量绑定，表格字段支持从其它节点带值',
    ],
  },
  {
    no: '02',
    title: '表单引擎',
    desc: '表单设计器是一个独立的 qiankun 微应用，可以单独发版；主应用拿到 schema 后同构渲染，两边组件映射一一对应。',
    points: [
      '设计器与渲染器共用组件命名，新增控件不用改两套代码',
      '同一份 schema 支持编辑态、阅读态、审批态三种呈现',
      '表单内上传的附件单独回传并绑定到实例，不会被临时文件清理任务误删',
      '字段级联动、校验规则随 schema 下发，前端不写业务判断',
    ],
  },
  {
    no: '03',
    title: '审批运行时',
    desc: '底层是 Flowable 8。前端不枚举动作，任务卡片上出现哪几个按钮，完全由服务端按任务状态和流程配置下发。',
    points: [
      '五种内置动作：通过、拒绝、驳回（选目标节点）、转办、代办',
      '设计器里配的自定义按钮同样走这套协议，不区分硬编码与配置',
      '支持会签、或签、并行网关，代办提交后自动交回原处理人',
      '审批意见、附件、节点表单值一次性提交，失败不产生半条记录',
    ],
  },
  {
    no: '04',
    title: '组织与权限',
    desc: '权限挂在岗位上，人通过岗位获得权限。一个人可以挂多个岗位，切换当前岗位就等于切换身份与可见范围。',
    points: [
      '岗位扁平化：岗位下挂角色，角色下挂权限，不再维护树形职务',
      '数据权限四档：仅本人、本部门、本部门及下级、全部',
      '部门路径物化存储，查下级部门不用递归查询',
      '多租户：请求级租户解析，业务表按租户分片',
    ],
  },
  {
    no: '05',
    title: '数据归档',
    desc: '流程结束后数据从热表搬到历史表。热表按租户取模分片，历史表按完成时间每季度一张，归档全程有流水可查。',
    points: [
      '归档流水记录起止时间、处理条数、进度与失败原因，支持重跑',
      '归档窗口与删除窗口分离：先备份、确认无遗漏再清理热表',
      '历史分表按需创建，跨季度自动补，接口幂等可以放心连点',
      '搬移按行执行并显式携带分片键，不依赖数据库的跨库能力',
    ],
  },
  {
    no: '06',
    title: '查询与一致性',
    desc: '同一个查询入口，根据状态自动决定查热表还是历史表。条件能下推到分片键的，绝不退化成全表扫。',
    points: [
      '状态多选：进行中走热表，已结束走历史表，混合查询分头取再合并',
      '结束时间区间直接命中历史表的分片键，只扫覆盖到的季度',
      '分片后主键改用雪花 ID，避免多张分表自增主键互相冲突',
      '绑定表分组，主表与子表 JOIN 只走同一个分片',
    ],
  },
];

export default function Features() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>产品能力</h1>
        <p>
          六个模块，一套模型。下面写的是已经实现并跑在线上逻辑里的部分，
          不含路线图上的规划。
        </p>
      </header>

      <div className={styles.blocks}>
        {BLOCKS.map((block) => (
          <section key={block.no} className={styles.block}>
            <div className={styles.blockHead}>
              <span className={styles.no}>{block.no}</span>
              <h2>{block.title}</h2>
            </div>

            <div className={styles.blockBody}>
              <p className={styles.desc}>{block.desc}</p>
              <ul className={styles.points}>
                {block.points.map((point) => (
                  <li key={point}>
                    <span className={styles.mark} />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
