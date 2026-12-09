import { Link } from 'umi';
import styles from './index.module.less';

/** 核心能力：每条都对应一处真实实现，不写还没做的 */
const CAPABILITIES = [
  {
    tag: '设计',
    title: 'BPMN 流程设计器',
    desc: '基于 bpmn-js 的可视化建模。条件表达式、候选人多级解析、节点级安全校验都在画布上配完，部署前拦住不合法结构。',
  },
  {
    tag: '表单',
    title: 'Formily 表单引擎',
    desc: '表单设计器以 qiankun 微前端独立运行、独立发版，产出 schema 后由主应用同构渲染。设计与渲染共用一套组件映射，改一处两边都生效。',
  },
  {
    tag: '运行时',
    title: '五类内置审批动作',
    desc: '底层 Flowable 8。通过、拒绝、驳回、转办、代办都由服务端按任务状态下发，前端不枚举动作，流程改版不用跟着改页面。',
  },
  {
    tag: '组织',
    title: '岗位承载权限',
    desc: 'RBAC 打底，权限挂在岗位上，人通过岗位获得权限。叠加数据权限后，切换当前岗位就是切换可见范围。',
  },
  {
    tag: '数据',
    title: '按季度分表的归档',
    desc: '热表按租户取模分片，历史表按完成时间每季度一张。归档带流水和进度、支持重跑，建表动作幂等。',
  },
  {
    tag: '查询',
    title: '热表与历史表自动分流',
    desc: '按流程状态自动选择查询目标，结束时间区间直接下推到分片键上。查三年前的单据不用扫全表。',
  },
];

const STACK = [
  'Umi 4',
  'React 19',
  'antd 6',
  'Formily',
  'Flowable 8',
  'ShardingSphere 5.5',
  'Spring Boot',
  'MySQL',
];

export default function Home() {
  return (
    <div className={styles.page}>
      {/* ---------- Hero ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.badge}>
            <span className={styles.badgeDot} />
            Flowable 8 · ShardingSphere 5.5
          </span>

          <h1 className={styles.title}>
            把复杂审批
            <br />
            <span className={styles.titleAccent}>变成几条清晰的线</span>
          </h1>

          <p className={styles.lead}>
            TFlow 是一套流程与表单一体化平台。流程画得出、表单配得快、
            引擎跑得稳，数据长了还能按季度自己归档。
          </p>

          <div className={styles.actions}>
            <Link to="/features" className={styles.primaryBtn}>
              查看产品能力
            </Link>
            <Link to="/about" className={styles.ghostBtn}>
              了解技术选型
            </Link>
          </div>

          <ul className={styles.heroMeta}>
            <li>
              <strong>3</strong>
              <span>独立应用</span>
            </li>
            <li>
              <strong>5</strong>
              <span>内置审批动作</span>
            </li>
            <li>
              <strong>10</strong>
              <span>张逻辑表</span>
            </li>
          </ul>
        </div>

        {/* 模拟一张审批详情卡，代替抽象插画 */}
        <div className={styles.heroPreview} aria-hidden="true">
          <div className={styles.previewCard}>
            <div className={styles.previewHead}>
              <div>
                <div className={styles.previewTitle}>请假申请</div>
                <div className={styles.previewNo}>PROC-2026-0417</div>
              </div>
              <span className={styles.previewStatus}>进行中</span>
            </div>

            <ol className={styles.timeline}>
              <li className={styles.stepDone}>
                <span className={styles.dot} />
                <div>
                  <div className={styles.stepName}>提交申请</div>
                  <div className={styles.stepMeta}>张启明 · 04-17 09:12</div>
                </div>
              </li>
              <li className={styles.stepCurrent}>
                <span className={styles.dot} />
                <div>
                  <div className={styles.stepName}>部门审批</div>
                  <div className={styles.stepMeta}>待 李红 处理</div>
                </div>
              </li>
              <li>
                <span className={styles.dot} />
                <div>
                  <div className={styles.stepName}>财务审批</div>
                  <div className={styles.stepMeta}>未开始</div>
                </div>
              </li>
            </ol>

            <div className={styles.previewActions}>
              <span className={styles.btnPrimary}>通过</span>
              <span className={styles.btnPlain}>驳回</span>
              <span className={styles.btnPlain}>转办</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 能力 ---------- */}
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>一条流程从画到跑，中间不换工具</h2>
          <p>
            设计、表单、运行时、组织权限、数据归档是同一套模型的不同切面，
            不需要在几个系统之间来回搬数据。
          </p>
        </div>

        <div className={styles.grid}>
          {CAPABILITIES.map((item) => (
            <article key={item.title} className={styles.card}>
              <span className={styles.cardTag}>{item.tag}</span>
              <h3 className={styles.cardTitle}>{item.title}</h3>
              <p className={styles.cardDesc}>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- 技术栈 ---------- */}
      <section className={styles.stackSection}>
        <div className={styles.stackInner}>
          <h2 className={styles.stackTitle}>站在成熟的地基上</h2>
          <ul className={styles.stackList}>
            {STACK.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 收尾 ---------- */}
      <section className={styles.cta}>
        <h2>想看看它是怎么实现的？</h2>
        <p>源码、建表脚本、分片规则都在仓库里，没有藏起来的部分。</p>
        <Link to="/changelog" className={styles.primaryBtn}>
          看看最近做了什么
        </Link>
      </section>
    </div>
  );
}
