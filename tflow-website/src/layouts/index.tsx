import { Link, Outlet, useLocation } from 'umi';
import styles from './index.module.less';

/** 主导航：顺序即信息架构，落地页 → 能力 → 更新日志 → 关于 */
const NAV = [
  { path: '/', label: '首页' },
  { path: '/features', label: '产品能力' },
  { path: '/changelog', label: '更新日志' },
  { path: '/about', label: '关于' },
];

const REPO_URL = 'https://gitee.com/gulou123/tjava-admin-template';

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <img src="/logo.svg" alt="" width={30} height={30} />
            <span className={styles.brandName}>TFlow</span>
          </Link>

          <nav className={styles.nav}>
            {NAV.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={
                  pathname === item.path
                    ? `${styles.navLink} ${styles.navLinkActive}`
                    : styles.navLink
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <a
            className={styles.repo}
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            源码
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <path
                d="M6 3h7v7M13 3 3 13"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <div className={styles.footerLogo}>
              {/* 浅色主题用品牌蓝，深色主题换白色版，否则白 logo 压在浅灰底上看不见 */}
              <picture>
                <source
                  srcSet="/logo-dark.svg"
                  media="(prefers-color-scheme: dark)"
                />
                <img src="/logo.svg" alt="" width={26} height={26} />
              </picture>
              <span>TFlow</span>
            </div>
            <p className={styles.footerSlogan}>
              把复杂审批，变成几条清晰的线。
            </p>
          </div>

          <div className={styles.footerCols}>
            <div>
              <div className={styles.footerColTitle}>产品</div>
              <ul className={styles.footerList}>
                <li>
                  <Link to="/features">产品能力</Link>
                </li>
                <li>
                  <Link to="/changelog">更新日志</Link>
                </li>
                <li>
                  <Link to="/about">关于</Link>
                </li>
              </ul>
            </div>
            <div>
              <div className={styles.footerColTitle}>技术栈</div>
              <ul className={styles.footerList}>
                <li>
                  <a href="https://umijs.org/" target="_blank" rel="noreferrer">
                    Umi 4
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.flowable.org/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Flowable
                  </a>
                </li>
                <li>
                  <a
                    href="https://shardingsphere.apache.org/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    ShardingSphere
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <div className={styles.footerColTitle}>资源</div>
              <ul className={styles.footerList}>
                <li>
                  <a href={REPO_URL} target="_blank" rel="noreferrer">
                    源码仓库
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className={styles.footerBottom}>
          TFlow © {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
