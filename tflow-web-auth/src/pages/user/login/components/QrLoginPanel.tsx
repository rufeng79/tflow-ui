import { ReloadOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { App, Button, Skeleton, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import {
  exchangeAuthCode,
  generateQrTicket,
  pollQrStatus,
} from '@/services/user/qrLogin';

const useStyles = createStyles(({ token }) => ({
  wrapper: {
    textAlign: 'center',
    maxWidth: 360,
    margin: '0 auto',
    padding: '24px 0 8px',
  },
  qrBox: {
    position: 'relative',
    display: 'inline-block',
    padding: 16,
    background: '#fff',
    borderRadius: token.borderRadiusLG,
    border: `1px solid ${token.colorBorderSecondary}`,
  },
  expiredMask: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(255,255,255,0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: token.borderRadiusLG,
  },
  hint: {
    marginTop: 16,
    display: 'block',
    minHeight: 22,
  },
}));

const POLL_INTERVAL = 2000;
const MAX_CONSECUTIVE_ERRORS = 3;

type Props = {
  onSwitchToAccount: () => void;
};

/**
 * 扫码登录面板（PC 端）
 *
 * 状态机：WAITING → SCANNED → CONFIRMED → (调 1.10 跳转)
 *                  ↘ EXPIRED (用户可点刷新)
 *
 * 设计要点：
 *  - 生成 + 轮询都各起一个 effect，cleanup 用 cancelled flag + clearTimeout，
 *    卸载 / 状态变更不会泄漏 timer。
 *  - 连续 MAX_CONSECUTIVE_ERRORS 次网络错误才停轮询，避免抖动。
 *  - 跳页前用 message.success 提示一下；redirect 走 URL `?redirect=` 参数。
 */
const QrLoginPanel: React.FC<Props> = ({ onSwitchToAccount }) => {
  const { styles } = useStyles();
  const { message } = App.useApp();
  const intl = useIntl();

  const [qr, setQr] = useState<User.QrTicketPayload | null>(null);
  const [status, setStatus] = useState<User.QrStatus>('WAITING');
  const [errorCount, setErrorCount] = useState(0);
  /** 切换即重新生成 ticket */
  const [refreshKey, setRefreshKey] = useState(0);

  // ① mount 或 refreshKey 变 → 调 1.6 拿 ticket
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await generateQrTicket();
        if (cancelled) return;
        setQr(data);
        setStatus('WAITING');
        setErrorCount(0);
      } catch {
        if (!cancelled) {
          message.error(
            intl.formatMessage({
              id: 'pages.login.qrCode.generateFailed',
              defaultMessage: '生成二维码失败',
            }),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ② ticket 拿到后开始轮询
  useEffect(() => {
    if (!qr) return undefined;
    if (status === 'CONFIRMED' || status === 'EXPIRED') return undefined;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      try {
        const res = await pollQrStatus(qr.ticket);
        if (cancelled) return;
        setErrorCount(0);
        setStatus(res.status);
        if (res.status === 'CONFIRMED' && res.authCode) {
          // 调 1.10 兑换登录态 → 跳转
          try {
            await exchangeAuthCode(res.authCode);
            message.success(
              intl.formatMessage({
                id: 'pages.login.success',
                defaultMessage: '登录成功！',
              }),
            );
          } catch {
            message.error(
              intl.formatMessage({
                id: 'pages.login.failure',
                defaultMessage: '登录失败，请重试！',
              }),
            );
            return;
          }
          const params = new URLSearchParams(window.location.search);
          window.location.href = params.get('redirect') || '/welcome';
          return;
        }
      } catch {
        if (cancelled) return;
        const next = errorCount + 1;
        setErrorCount(next);
        if (next >= MAX_CONSECUTIVE_ERRORS) {
          message.error(
            intl.formatMessage({
              id: 'pages.login.qrCode.networkError',
              defaultMessage: '网络异常，请稍后重试',
            }),
          );
          return;
        }
      }
      if (!cancelled) timer = setTimeout(tick, POLL_INTERVAL);
    };

    timer = setTimeout(tick, POLL_INTERVAL);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [qr, status, errorCount]);

  const statusText = intl.formatMessage({
    id: `pages.login.qrCode.${status.toLowerCase()}`,
    defaultMessage: status,
  });

  return (
    <div className={styles.wrapper}>
      <div className={styles.qrBox}>
        {qr ? (
          <>
            <QRCodeSVG
              value={`tjava://scancode?ticket=${qr.ticket}`}
              size={232}
              level="M"
              bgColor="#ffffff"
              fgColor="#000000"
            />
            {status === 'EXPIRED' && (
              <div className={styles.expiredMask}>
                <Button
                  type="primary"
                  icon={<ReloadOutlined />}
                  onClick={() => setRefreshKey((k) => k + 1)}
                >
                  {intl.formatMessage({
                    id: 'pages.login.qrCode.refresh',
                    defaultMessage: '刷新二维码',
                  })}
                </Button>
              </div>
            )}
          </>
        ) : (
          <Skeleton.Image active style={{ width: 232, height: 232 }} />
        )}
      </div>
      <Typography.Text
        className={styles.hint}
        type={status === 'EXPIRED' ? 'danger' : 'secondary'}
      >
        {statusText}
      </Typography.Text>
      <div>
        <Button type="link" onClick={onSwitchToAccount}>
          {intl.formatMessage({
            id: 'pages.login.qrCode.switchToAccount',
            defaultMessage: '使用账号密码登录',
          })}
        </Button>
      </div>
    </div>
  );
};

export default QrLoginPanel;
