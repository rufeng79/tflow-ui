import { Link } from 'umi';
import styles from './404.module.less';

export default function NotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.code}>404</div>
      <h1>这条线断了</h1>
      <p>页面不存在，或者已经被归档到历史表里了。</p>
      <Link to="/" className={styles.btn}>
        回到首页
      </Link>
    </div>
  );
}
