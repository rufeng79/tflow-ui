import styles from './changelog.module.less';

type Release = {
  version: string;
  date: string;
  title: string;
  items: string[];
};

const RELEASES: Release[] = [
  {
    version: '0.9',
    date: '2026-11',
    title: '分表落地，归档重做',
    items: [
      '运行时表改名为 bpm_ru_*，历史表改名为 bpm_his_*，与流程引擎的表命名风格对齐',
      '接入 ShardingSphere：热表按 tenant_id 取模分三张，历史表按完成时间每季度一张',
      '归档从「INSERT … SELECT 整表搬」改为按行搬移并显式携带分片键，跨分片规则也能走通',
      '归档拆成备份与清理两个窗口，先确认历史表齐全再删热表，不一致就跳过删除',
      '数据归档页新增「创建历史表」，按季度提前铺好，接口幂等',
      '流程查询按状态自动选择热表或历史表，结束时间下推到分片键',
      '分片后主键改为雪花 ID，避免多张分表的自增主键互相冲突',
    ],
  },
  {
    version: '0.8',
    date: '2026-10',
    title: '权限落到岗位上',
    items: [
      '职务扁平化为岗位字典，权限挂在岗位角色上，人通过岗位获得权限',
      '数据权限四档：仅本人、本部门、本部门及下级、全部',
      '部门路径物化存储，查下级部门不再递归',
      '支持一人多岗，区分默认岗位与当前岗位，切岗即切数据范围',
      '用户权限快照改为两个 JSON 字段，登录时一次性下发',
    ],
  },
  {
    version: '0.7',
    date: '2026-09',
    title: '审批动作补齐',
    items: [
      '五种内置动作：通过、拒绝、驳回（选目标节点）、转办、代办',
      '新增流转日志表，记录每一步的动作、意见与处理人',
      '条件表达式改为纯 Java 求值，不再依赖脚本引擎',
      '保存与部署前做 BPMN 安全校验，限制监听器类名前缀',
      '发起人可撤销流程，未办理的待办一并作废',
    ],
  },
  {
    version: '0.6',
    date: '2026-08',
    title: '表单设计器独立',
    items: [
      '表单设计器以 qiankun 微应用独立运行、独立发版',
      '设计态产出的 schema 由主应用同构渲染，组件映射一一对应',
      '表单内上传的附件单独回传并绑定到实例，避免被临时文件清理任务删掉',
      '附件字段支持在审批节点之间带值',
    ],
  },
];

export default function Changelog() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>更新日志</h1>
        <p>按时间倒序记录每个阶段做了什么，以及为什么这么做。</p>
      </header>

      <div className={styles.list}>
        {RELEASES.map((release) => (
          <article key={release.version} className={styles.item}>
            <div className={styles.side}>
              <div className={styles.version}>v{release.version}</div>
              <div className={styles.date}>{release.date}</div>
            </div>

            <div className={styles.body}>
              <h2>{release.title}</h2>
              <ul>
                {release.items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
