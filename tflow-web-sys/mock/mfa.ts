import type { Request, Response } from 'express';
import { getAccess, waitTime } from './utils';

/**
 * MFA 因子 mock（API.md §14 草案 — 当前未落地，先在前端 mock 跑通）
 *
 * 内存数据结构：`Map<userId, Factor[]>`，userId 1 = admin, 2 = user。
 * 同一类型同一用户最多一条「已绑定」记录；新建 enroll 会清掉该类型的待激活孤儿。
 *
 * API 设计：
 *  GET    /api/mfa-server/factors           列出当前用户已绑定的因子（仅返回 status=1）
 *  POST   /api/mfa-server/enroll            发起绑定（TOTP/EMAIL/PHONE），返回 challenge 信息
 *  POST   /api/mfa-server/enroll/verify     校验用户输入的 6 位码，激活因子
 *  POST   /api/mfa-server/unbind/send-code  解绑前发送验证码（EMAIL/PHONE）或提示用户查看 Authenticator（TOTP）
 *  POST   /api/mfa-server/unbind            校验验证码，删除该类型已绑定的因子
 *  GET    /api/mfa-server/admin/users/:userId/factors  管理员查询该用户已绑定的因子
 *  DELETE /api/mfa-server/admin/users/:userId/factors  管理员解绑该用户因子（带 factorId 时只解绑一个）
 */

type FactorType = 'TOTP' | 'EMAIL' | 'PHONE';
type FactorStatus = 0 | 1 | 2;

type FactorRow = {
  id: number;
  factorType: FactorType;
  factorName: string;
  target?: string;
  status: FactorStatus;
  enrolledAt?: string;
  lastUsedAt?: string;
  createTime: string;
  updateTime: string;
};

/** MFA 因子内存存储。`mock/user.ts` 需要按 userId 查询 TOTP 绑定状态，故 named export。 */
export const store: Record<number, FactorRow[]> = {
  // admin 预置三种类型，便于演示不同解绑流程
  1: [
    {
      id: 1,
      factorType: 'TOTP',
      factorName: 'iPhone 15',
      target: 'iPhone 15',
      status: 1,
      enrolledAt: '2026-08-01T09:00:00+08:00',
      createTime: '2026-08-01T09:00:00+08:00',
      updateTime: '2026-08-01T09:00:00+08:00',
    },
    {
      id: 2,
      factorType: 'EMAIL',
      factorName: '邮箱验证码',
      target: 'admin@tjava.local',
      status: 1,
      enrolledAt: '2026-08-15T10:00:00+08:00',
      createTime: '2026-08-15T10:00:00+08:00',
      updateTime: '2026-08-15T10:00:00+08:00',
    },
    {
      id: 3,
      factorType: 'PHONE',
      factorName: '短信验证码',
      target: '13800000001',
      status: 1,
      enrolledAt: '2026-08-20T11:00:00+08:00',
      createTime: '2026-08-20T11:00:00+08:00',
      updateTime: '2026-08-20T11:00:00+08:00',
    },
  ],
  // user 没有绑定任何因子
  2: [],
};

let nextFactorId = 100;

/** 随机 6 位数字验证码 */
const genCode = (): string =>
  String(Math.floor(100000 + Math.random() * 900000));

/** 随机 16 位 Base32 字符（仅 A-Z 和 2-7） */
const genBase32Secret = (): string => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let s = '';
  for (let i = 0; i < 16; i++) {
    s += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return s;
};

const userIdFromAccess = (): number => (getAccess() === 'admin' ? 1 : 2);
/** mock helper：从当前 access role 推出 userId，供其他 mock 模块复用。 */
export const currentUserIdFromAccess = userIdFromAccess;

/** 校验并返回用户配置中的默认 target：EMAIL 用邮箱、PHONE 用手机号 */
const defaultTarget = (type: FactorType, userId: number): string => {
  if (type === 'EMAIL') return userId === 1 ? 'admin@tjava.local' : 'user@tjava.local';
  if (type === 'PHONE') return userId === 1 ? '13800000001' : '13800000002';
  return '';
};

const requireAuth = (res: Response): boolean => {
  if (!getAccess()) {
    res.status(401).send({
      success: false,
      errorCode: '401',
      errorMessage: '请先登录',
    });
    return false;
  }
  return true;
};

/** 共享 enroll 实现：§14.2 (/api/mfa-server/enroll) 与 §15.2 (/api/auth-server/oauth2/mfa/factors/enroll) 都走它。
 *
 *  行为：清掉同类型历史 PENDING 孤儿，分配新 factorId(status=2)，按类型生成 challenge。 */
export const enroll = (
  userId: number,
  type: FactorType,
  target?: string,
): {
  factorId: number;
  factorType: FactorType;
  target?: string;
  secret?: string;
  otpauthUri?: string;
  devCode?: string;
} => {
  store[userId] = (store[userId] ?? []).filter(
    (f) => !(f.factorType === type && f.status === 2),
  );
  const factorId = nextFactorId++;
  const now = new Date().toISOString();
  const finalTarget =
    type === 'TOTP'
      ? 'Authenticator'
      : (target ?? defaultTarget(type, userId));
  const factor: FactorRow = {
    id: factorId,
    factorType: type,
    factorName:
      type === 'TOTP'
        ? 'Authenticator'
        : type === 'EMAIL'
          ? '邮箱验证码'
          : '短信验证码',
    target: finalTarget,
    status: 2,
    createTime: now,
    updateTime: now,
  };
  store[userId] = [...store[userId], factor];

  const data: {
    factorId: number;
    factorType: FactorType;
    target?: string;
    secret?: string;
    otpauthUri?: string;
    devCode?: string;
  } = { factorId, factorType: type, target: finalTarget };
  if (type === 'TOTP') {
    const secret = genBase32Secret();
    const issuer = encodeURIComponent('tjava');
    const label = encodeURIComponent(`user-${userId}`);
    data.secret = secret;
    data.otpauthUri = `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}`;
  } else {
    const devCode = genCode();
    data.devCode = devCode;
    // eslint-disable-next-line no-console
    console.log(
      `[mfa.mock] enroll code for user=${userId} type=${type} -> ${devCode}`,
    );
  }
  return data;
};

const SUPPORTED_TYPES: FactorType[] = ['TOTP', 'EMAIL', 'PHONE'];

export default {
  /** GET /api/mfa-server/factors — 仅返回当前用户已绑定（status=1）的因子 */
  'GET /api/mfa-server/factors': async (_req: Request, res: Response) => {
    await waitTime(80);
    if (!requireAuth(res)) return;
    const userId = userIdFromAccess();
    const bound = (store[userId] ?? []).filter((f) => f.status === 1);
    res.send({ success: true, data: bound });
  },

  /** GET /api/mfa-server/admin/users/:userId/factors — 管理员查询该用户已绑定的因子 */
  'GET /api/mfa-server/admin/users/:userId/factors': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(80);
    if (!requireAuth(res)) return;
    const userId = Number(req.params.userId);
    const bound = (store[userId] ?? []).filter((f) => f.status === 1);
    res.send({ success: true, data: bound });
  },

  /** POST /api/mfa-server/enroll — 发起绑定，按类型生成 challenge */
  'POST /api/mfa-server/enroll': async (req: Request, res: Response) => {
    await waitTime(120);
    if (!requireAuth(res)) return;
    const { type, target } = req.body as {
      type?: FactorType;
      target?: string;
    };
    if (!type || !SUPPORTED_TYPES.includes(type)) {
      res.send({
        success: false,
        errorCode: 'MFA-TYPE-INVALID',
        errorMessage: '不支持的因子类型',
        data: null,
      });
      return;
    }
    const data = enroll(userIdFromAccess(), type, target);
    res.send({ success: true, data });
  },

  /** POST /api/mfa-server/enroll/verify — 校验 6 位码并激活；mock 不真校验，任何 6 位数字都通过 */
  'POST /api/mfa-server/enroll/verify': async (req: Request, res: Response) => {
    await waitTime(150);
    if (!requireAuth(res)) return;
    const { factorId, code } = req.body as {
      factorId?: number;
      code?: string;
    };
    if (!factorId || !/^\d{6}$/.test(code ?? '')) {
      res.send({
        success: false,
        errorCode: 'MFA-CODE-INVALID',
        errorMessage: '验证码格式错误（6 位数字）',
        data: null,
      });
      return;
    }
    const userId = userIdFromAccess();
    const list = store[userId] ?? [];
    const idx = list.findIndex((f) => f.id === factorId);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'MFA-FACTOR-NOT-FOUND',
        errorMessage: '因子不存在',
        data: null,
      });
      return;
    }
    const now = new Date().toISOString();
    list[idx] = {
      ...list[idx],
      status: 1,
      enrolledAt: now,
      updateTime: now,
    };
    store[userId] = list;
    res.send({ success: true, data: list[idx] });
  },

  /** POST /api/mfa-server/unbind/send-code — 解绑前发送验证码 */
  'POST /api/mfa-server/unbind/send-code': async (req: Request, res: Response) => {
    await waitTime(100);
    if (!requireAuth(res)) return;
    const { type } = req.body as { type?: FactorType };
    if (!type || !SUPPORTED_TYPES.includes(type)) {
      res.send({
        success: false,
        errorCode: 'MFA-TYPE-INVALID',
        errorMessage: '不支持的因子类型',
        data: null,
      });
      return;
    }
    const userId = userIdFromAccess();
    const list = store[userId] ?? [];
    const exists = list.find((f) => f.factorType === type && f.status === 1);
    if (!exists) {
      res.send({
        success: false,
        errorCode: 'MFA-FACTOR-NOT-FOUND',
        errorMessage: '该类型因子尚未绑定',
        data: null,
      });
      return;
    }
    const sentTo =
      type === 'TOTP'
        ? exists.target ?? 'Authenticator'
        : exists.target ?? defaultTarget(type, userId);
    const devCode = genCode();
    // eslint-disable-next-line no-console
    console.log(`[mfa.mock] unbind code for user=${userId} type=${type} -> ${devCode}`);
    res.send({
      success: true,
      data: { factorType: type, sentTo, devCode },
    });
  },

  /** POST /api/mfa-server/unbind — 校验验证码并删除该类型已绑定因子 */
  'POST /api/mfa-server/unbind': async (req: Request, res: Response) => {
    await waitTime(120);
    if (!requireAuth(res)) return;
    const { factorType, code } = req.body as {
      factorType?: FactorType;
      code?: string;
    };
    if (!factorType || !/^\d{6}$/.test(code ?? '')) {
      res.send({
        success: false,
        errorCode: 'MFA-CODE-INVALID',
        errorMessage: '验证码格式错误（6 位数字）',
        data: null,
      });
      return;
    }
    const userId = userIdFromAccess();
    const list = store[userId] ?? [];
    const idx = list.findIndex(
      (f) => f.factorType === factorType && f.status === 1,
    );
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'MFA-FACTOR-NOT-FOUND',
        errorMessage: '该类型因子尚未绑定',
        data: null,
      });
      return;
    }
    const removed = list[idx];
    store[userId] = list.filter((_, i) => i !== idx);
    res.send({
      success: true,
      data: { factorType, removedId: removed.id },
    });
  },

  /** DELETE /api/mfa-server/admin/users/:userId/factors — 管理员解绑（带 factorId 时只解绑一个） */
  'DELETE /api/mfa-server/admin/users/:userId/factors': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(120);
    if (!requireAuth(res)) return;
    const userId = Number(req.params.userId);
    const factorId = Number(req.query.factorId);
    const list = store[userId] ?? [];
    if (Number.isFinite(factorId) && factorId > 0) {
      const removed = list.filter((f) => f.id === factorId).length;
      store[userId] = list.filter((f) => f.id !== factorId);
      res.send({ success: true, data: { userId, removedCount: removed } });
      return;
    }
    const removedCount = list.length;
    store[userId] = [];
    res.send({ success: true, data: { userId, removedCount } });
  },
};
