import styles from './about.module.less';

const APPS = [
  {
    name: '管理端',
    path: '根目录',
    desc: '流程定义、流程查询、待办、组织与权限、数据归档。基于 Umi 4 + antd 6，qiankun 主应用。',
  },
  {
    name: '表单设计器',
    path: 'qiankun-form-designer/',
    desc: '独立的微应用，自己安装依赖、自己发版。主应用通过 qiankun 按需加载，产出 schema 交给渲染器。',
  },
  {
    name: '官网',
    path: 'website/',
    desc: '就是你正在看的这个站点。同样是一个独立的 Umi 应用，不引组件库，只做内容与排版。',
  },
];

const STACK = [
  {
    name: 'Umi 4',
    usage: '三个应用的构建与路由',
    why: '约定式路由省掉路由表维护，qiankun 插件开箱可用，微前端的接入成本最低。',
  },
  {
    name: 'React 19',
    usage: '全部前端',
    why: '生态与团队熟悉度的平衡点，配合 Umi 的 fastRefresh 开发体验稳定。',
  },
  {
    name: 'antd 6',
    usage: '管理端',
    why: '中后台组件密度高，ProLayout + ProTable 把列表页的样板代码压到最少。',
  },
  {
    name: 'Formily',
    usage: '表单设计器与渲染器',
    why: 'schema 驱动，设计态和运行态共用同一套组件映射，不需要维护两份渲染逻辑。',
  },
  {
    name: 'Flowable 8',
    usage: '流程引擎',
    why: 'BPMN 2.0 的完整实现，会签、并行网关、历史数据都是现成的，不必自己造状态机。',
  },
  {
    name: 'ShardingSphere 5.5',
    usage: '数据分表',
    why: '逻辑表加自定义分片算法，业务 SQL 几乎不用改，比在应用层手写路由可控。',
  },
  {
    name: 'Spring Boot',
    usage: '后端服务',
    why: '按领域拆成多个服务，流程、系统、认证各自独立部署。',
  },
  {
    name: 'MySQL',
    usage: '存储',
    why: '事务与索引够用，分表之后单表规模可控，没有引入额外存储组件的必要。',
  },
];

const LAYERS = [
  {
    name: '接入',
    desc: '统一鉴权、租户解析、请求级上下文。所有服务共享同一套过滤器链。',
  },
  {
    name: '应用',
    desc: '流程运行时、表单、组织权限、归档调度。业务规则只写在这一层。',
  },
  {
    name: '引擎',
    desc: 'Flowable 负责流程状态机，ShardingSphere 负责 SQL 路由，两者共用同一个数据源与事务。',
  },
  {
    name: '存储',
    desc: '热表按租户分片承载进行中的单据；历史表按季度分表承载已结束的流程。',
  },
];

export default function About() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>关于 TFlow</h1>
        <p>
          一个从真实审批场景长出来的流程平台。没有为了演示而存在的模块，
          每个功能背后都有具体的业务要求在推着走。
        </p>
      </header>

      <section className={styles.section}>
        <h2>三个应用</h2>
        <div className={styles.apps}>
          {APPS.map((app) => (
            <div key={app.name} className={styles.appCard}>
              <div className={styles.appName}>{app.name}</div>
              <code className={styles.appPath}>{app.path}</code>
              <p>{app.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>技术选型</h2>
        <p className={styles.sectionLead}>
          每一项都写清楚用在哪、为什么选它，方便后来的人判断该不该替换。
        </p>

        <div className={styles.table}>
          <div className={styles.tableHead}>
            <span>选型</span>
            <span>用在哪</span>
            <span>为什么</span>
          </div>
          {STACK.map((item) => (
            <div key={item.name} className={styles.tableRow}>
              <span className={styles.stackName}>{item.name}</span>
              <span className={styles.usage}>{item.usage}</span>
              <span className={styles.why}>{item.why}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>分层</h2>
        <div className={styles.layers}>
          {LAYERS.map((layer, index) => (
            <div key={layer.name} className={styles.layer}>
              <div className={styles.layerNo}>
                L{LAYERS.length - index}
              </div>
              <div>
                <div className={styles.layerName}>{layer.name}层</div>
                <p>{layer.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.contact}>
        <h2>找到我们</h2>
        <p>代码、建表脚本、分片规则都在仓库里，欢迎提 issue。</p>
        <a
          className={styles.repoBtn}
          href="https://gitee.com/gulou123/tjava-admin-template"
          target="_blank"
          rel="noopener noreferrer"
        >
          打开仓库
        </a>
      </section>
    </div>
  );
}
