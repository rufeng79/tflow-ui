import { DeleteOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl, useModel } from '@umijs/max';
import {
  Button,
  Divider,
  Modal,
  Popconfirm,
  Radio,
  Space,
  Spin,
  Tag,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { listFactors } from '@/services/mfa/mfaFactors';
import ChangePasswordModal from './ChangePasswordModal';
import EnrollModal from './TotpEnrollModal';
import UnbindModal from './UnbindModal';

/** 前端硬编码支持的 MFA 因子类型，与 mock /api/mfa-server/factors 保持一致 */
const FACTOR_OPTIONS: Mfa.FactorType[] = ['TOTP', 'EMAIL', 'PHONE'];

/**
 * 安全设置（/account/settings → 安全设置）
 *
 *  - 账户密码：展示当前密码强度，「修改」打开改密弹窗
 *  - MFA 设备：展示绑定状态，「绑定」先选因子类型再走绑定流程
 *  - 已绑定的因子列表：支持解绑
 */
const SecurityForm: React.FC = () => {
  const intl = useIntl();
  const { initialState, setInitialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;

  const [factors, setFactors] = useState<Mfa.Factor[]>([]);
  const [factorsLoading, setFactorsLoading] = useState(false);
  /** 正在绑定的因子类型 */
  const [enrollType, setEnrollType] = useState<Mfa.FactorType | null>(null);
  /** 正在解绑的因子类型 */
  const [unbindType, setUnbindType] = useState<Mfa.FactorType | null>(null);
  /** 改密弹窗 */
  const [pwdOpen, setPwdOpen] = useState(false);
  /** 选因子类型的弹窗 */
  const [typeOpen, setTypeOpen] = useState(false);
  const [pendingType, setPendingType] = useState<Mfa.FactorType>('TOTP');

  const reloadFactors = useCallback(async () => {
    setFactorsLoading(true);
    try {
      const res = await listFactors();
      setFactors(res.data ?? []);
    } catch {
      // 全局已提示
    } finally {
      setFactorsLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadFactors();
  }, [reloadFactors]);

  const boundByType = (type: Mfa.FactorType) =>
    factors.find((f) => f.factorType === type) ?? null;

  const factorTypeLabel = (t: Mfa.FactorType) =>
    intl.formatMessage({
      id: `pages.account.settings.mfa.factorType.${t}`,
      defaultMessage:
        t === 'TOTP'
          ? 'TOTP 验证器'
          : t === 'EMAIL'
            ? '邮箱验证码'
            : '短信验证码',
    });

  const targetOf = (type: Mfa.FactorType) => {
    if (type === 'EMAIL') return currentUser?.email;
    if (type === 'PHONE') return currentUser?.phone;
    return boundByType(type)?.target;
  };

  /** 还没绑定的因子类型 */
  const availableTypes = FACTOR_OPTIONS.filter((t) => !boundByType(t));

  /** 改密成功后重新拉一次当前用户，刷新密码强度 */
  const refreshCurrentUser = async () => {
    const user = await initialState?.fetchUserInfo?.();
    if (user) setInitialState((s) => ({ ...s, currentUser: user }));
  };

  const mfaDescription = factors.length
    ? intl.formatMessage({
        id: 'pages.account.settings.security.mfaBound',
        defaultMessage: '已绑定 MFA 因子，登录时可以进行二次确认',
      })
    : intl.formatMessage({
        id: 'pages.account.settings.security.mfaUnbound',
        defaultMessage: '未绑定 MFA 设备，绑定后，可以进行二次确认',
      });

  return (
    <div>
      {/* 账户密码 */}
      <div className="flex items-center justify-between gap-4 py-4">
        <div className="min-w-0">
          <div className="font-medium">
            <FormattedMessage
              id="pages.account.settings.security.passwordTitle"
              defaultMessage="账户密码"
            />
          </div>
          <div className="mt-1 text-sm text-gray-500">
            <FormattedMessage
              id="pages.account.settings.security.passwordStrength"
              defaultMessage="当前密码强度：{strength}"
              values={{ strength: currentUser?.passwordStrength ?? '-' }}
            />
          </div>
        </div>
        <Button type="link" onClick={() => setPwdOpen(true)}>
          <FormattedMessage
            id="pages.account.settings.security.edit"
            defaultMessage="修改"
          />
        </Button>
      </div>

      <Divider style={{ margin: 0 }} />

      {/* MFA 设备 */}
      <div className="flex items-start justify-between gap-4 py-4">
        <div className="min-w-0 flex-1">
          <div className="font-medium">
            <FormattedMessage
              id="pages.account.settings.security.mfaTitle"
              defaultMessage="MFA 设备"
            />
          </div>
          <div className="mt-1 text-sm text-gray-500">{mfaDescription}</div>

          {/* 已绑定的因子：作为 MFA 设置下的子项 */}
          {factorsLoading ? (
            <div className="mt-3">
              <Spin size="small" />
            </div>
          ) : (
            factors.map((f) => (
              <div
                key={f.id}
                className="mt-3 flex items-center justify-between gap-4 rounded-md bg-gray-50 px-3 py-2"
              >
                <Space wrap>
                  <span className="font-medium">
                    {f.factorName ?? factorTypeLabel(f.factorType)}
                  </span>
                  {f.target ? <Tag>{f.target}</Tag> : null}
                  <Tag color="green">
                    <FormattedMessage
                      id="pages.account.settings.mfa.status.bound"
                      defaultMessage="已绑定"
                    />
                  </Tag>
                </Space>
                <Popconfirm
                  title={
                    <FormattedMessage
                      id="pages.account.settings.mfa.unbindConfirm"
                      defaultMessage="确认解绑此 MFA 因子？"
                    />
                  }
                  onConfirm={() => setUnbindType(f.factorType)}
                  okText={
                    <FormattedMessage
                      id="pages.account.settings.mfa.unbindOk"
                      defaultMessage="解绑"
                    />
                  }
                  cancelText={
                    <FormattedMessage
                      id="common.cancel"
                      defaultMessage="取消"
                    />
                  }
                >
                  <Button danger type="link" icon={<DeleteOutlined />}>
                    <FormattedMessage
                      id="pages.account.settings.mfa.unbind"
                      defaultMessage="解绑"
                    />
                  </Button>
                </Popconfirm>
              </div>
            ))
          )}
        </div>
        <Button
          type="link"
          disabled={availableTypes.length === 0}
          onClick={() => {
            setPendingType(availableTypes[0] ?? 'TOTP');
            setTypeOpen(true);
          }}
        >
          <FormattedMessage
            id="pages.account.settings.mfa.bind"
            defaultMessage="绑定"
          />
        </Button>
      </div>

      {/* 选因子类型 */}
      <Modal
        title={intl.formatMessage({
          id: 'pages.account.settings.security.bindTitle',
          defaultMessage: '绑定 MFA 因子',
        })}
        open={typeOpen}
        onCancel={() => setTypeOpen(false)}
        destroyOnHidden
        okText={intl.formatMessage({
          id: 'pages.account.settings.mfa.bind',
          defaultMessage: '绑定',
        })}
        cancelText={intl.formatMessage({
          id: 'common.cancel',
          defaultMessage: '取消',
        })}
        onOk={() => {
          setTypeOpen(false);
          setEnrollType(pendingType);
        }}
      >
        <Radio.Group
          value={pendingType}
          onChange={(e) => setPendingType(e.target.value)}
          className="flex flex-col gap-2"
        >
          {availableTypes.map((t) => (
            <Radio key={t} value={t}>
              {factorTypeLabel(t)}
            </Radio>
          ))}
        </Radio.Group>
      </Modal>

      <ChangePasswordModal
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        onSuccess={refreshCurrentUser}
      />

      <EnrollModal
        open={enrollType !== null}
        factorType={enrollType ?? 'TOTP'}
        target={enrollType ? (targetOf(enrollType) ?? undefined) : undefined}
        onClose={() => setEnrollType(null)}
        onSuccess={reloadFactors}
      />

      <UnbindModal
        open={unbindType !== null}
        factorType={unbindType ?? 'TOTP'}
        target={unbindType ? (targetOf(unbindType) ?? undefined) : undefined}
        onClose={() => setUnbindType(null)}
        onSuccess={reloadFactors}
      />
    </div>
  );
};

export default SecurityForm;
