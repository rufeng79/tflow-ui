import type { Request, Response } from 'express';
import {
  currentUserIdFromAccess,
  enroll as enrollFactor,
  store as mfaStore,
} from './mfa';
import { getAccess, setAccess, waitTime } from './utils';

/**
 * 扫码登录 mock 状态（API.md §1.5）
 * ticket → { status, userId?, authCode?, expiresAt }
 * ticket TTL = 5 min（演示用，生产由服务端把控）
 */
type QrSession = {
  status: User.QrStatus;
  userId?: number;
  authCode?: string;
  expiresAt: number;
};
const qrSessions = new Map<string, QrSession>();

/** mock SavedRequest：login 时从 ?redirect_uri=... 写入，§15.1 verify 时返回给前端跳转。
 *  真实环境由 auth-server 在 session 里持有 SavedRequest，mock 用全局变量简化。 */
let pendingRedirectUri = '';

/**
 * 当前登录用户的资料（API.md §1.1 / §1.12）
 *
 * mock 把登录态简化成「role 字符串」（见 mock/utils.ts 的 setAccess/getAccess），
 * 这里按 role 存一份可被 PUT /api/sys-server/currentUser 修改的资料。
 * 字段与系统用户（mock/system-data.ts 的 SysUser）保持一致。
 */
type CurrentUserProfile = {
  id: number;
  username: string;
  /** 姓名 */
  displayName: string;
  email: string;
  /** 手机号 */
  phone?: string | null;
  /** 所属租户 id：1 = 平台，其他 = 租户（接口返回字符串） */
  tenantId?: string;
};

/** role → 当前用户资料 */
const currentUserProfiles: Record<string, CurrentUserProfile> = {
  admin: {
    id: 1,
    username: 'admin',
    displayName: '系统管理员',
    email: 'admin@tjava.local',
    phone: '13800000001',
    // 平台用户：能改「平台专属」权限
    tenantId: '1',
  },
  user: {
    id: 2,
    username: 'user',
    displayName: '普通用户',
    email: 'user@tjava.local',
    phone: '13800000002',
    // 租户用户：只能看，「平台专属」不可改
    tenantId: '2',
  },
};

/** role → 登录口令（PUT /api/sys-server/currentUser/password 修改后立即生效） */
const currentUserPasswords: Record<string, string> = {
  admin: '111',
  user: '111',
};

/** 业务错误响应（showType=2 → 前端全局 errorHandler 弹 message.error） */
const bizError = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

/** 邮箱格式 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 手机号：11 位、以 1 开头 */
const PHONE_RE = /^1\d{10}$/;

/** 密码强度：按口令长度粗算（真实后端按自己的密码策略评估） */
const passwordStrength = (pwd: string): '弱' | '中' | '强' =>
  pwd.length >= 12 ? '强' : pwd.length >= 8 ? '中' : '弱';

/** mock helper：模仿后端"生成 UUID" */
const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `xxxxxxxx-xxxx-4xxx-yxxx-${Date.now().toString(16)}`.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export default {
  /** GET /api/sys-server/currentUser — 查询当前登录用户（API.md §1.1） */
  'GET /api/sys-server/currentUser': (_req: Request, res: Response) => {
    const role = getAccess();
    const profile = currentUserProfiles[role];
    if (!profile) {
      // 规范：状态 401 → 前端重定向登录
      res.status(401).send({
        success: false,
        errorCode: '401',
        errorMessage: '请先登录',
      });
      return;
    }
    res.send({
      success: true,
      data: {
        ...profile,
        passwordStrength: passwordStrength(currentUserPasswords[role]),
      },
    });
  },

  /** PUT /api/sys-server/currentUser — 更新当前登录用户的基本信息（API.md §1.12） */
  'PUT /api/sys-server/currentUser': async (req: Request, res: Response) => {
    await waitTime(200);
    const role = getAccess();
    const profile = currentUserProfiles[role];
    if (!profile) {
      res.status(401).send({
        success: false,
        errorCode: '401',
        errorMessage: '请先登录',
      });
      return;
    }
    const body = req.body as Partial<
      Pick<CurrentUserProfile, 'displayName' | 'email' | 'phone'>
    >;
    const displayName = (body.displayName ?? profile.displayName).trim();
    if (!displayName) {
      bizError(res, 'PROFILE-400', '姓名不能为空');
      return;
    }
    const email = (body.email ?? profile.email).trim();
    if (!EMAIL_RE.test(email)) {
      bizError(res, 'PROFILE-400', '邮箱格式不正确');
      return;
    }
    // phone 显式传 null 表示清空，不传表示不修改
    const phone = (
      body.phone === undefined ? (profile.phone ?? '') : (body.phone ?? '')
    ).trim();
    if (phone && !PHONE_RE.test(phone)) {
      bizError(res, 'PROFILE-400', '手机号格式不正确');
      return;
    }
    currentUserProfiles[role] = {
      ...profile,
      displayName,
      email,
      phone: phone || null,
    };
    res.send({
      success: true,
      data: {
        ...currentUserProfiles[role],
        passwordStrength: passwordStrength(currentUserPasswords[role]),
      },
    });
  },

  /** PUT /api/sys-server/currentUser/password — 修改当前登录用户的密码（API.md §1.13） */
  'PUT /api/sys-server/currentUser/password': async (req: Request, res: Response) => {
    await waitTime(200);
    const role = getAccess();
    if (!currentUserProfiles[role]) {
      res.status(401).send({
        success: false,
        errorCode: '401',
        errorMessage: '请先登录',
      });
      return;
    }
    const { oldPassword, newPassword } = req.body as {
      oldPassword?: string;
      newPassword?: string;
    };
    if (!oldPassword || oldPassword !== currentUserPasswords[role]) {
      bizError(res, 'PWD-401', '原密码不正确');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      bizError(res, 'PWD-400', '新密码至少 6 位');
      return;
    }
    if (newPassword === oldPassword) {
      bizError(res, 'PWD-400', '新密码不能与原密码相同');
      return;
    }
    currentUserPasswords[role] = newPassword;
    res.send({ success: true, data: null });
  },

  /** POST /api/sys-server/logout — 登出（仅清除登录态，前端再调 /api/sys-server/currentUser 触发 401 跳转） */
  'POST /api/sys-server/logout': (_req: Request, res: Response) => {
    res.send({
      success: true,
      data: null,
    });
  },

  /** POST /api/login (form-urlencoded) */
  'GET /api/login': async (_req: Request, res: Response) => {
    res.status(302).header("Location", "/user/login").send({
      success: true,
      data: null,
    });
  },

  /** POST /api/login (form-urlencoded)
   *
   * 用户名密码通过后改为返回 MFA 错误码，不立即 setAccess：
   *  - 用户已绑定 TOTP → MFA-TOTP-REQUIRED
   *  - 用户未绑定 TOTP → MFA-TOTP-SETUP-REQUIRED
   *  前端 catch 到这两个错误码后进入二步 UI，最终统一调 /api/mfa-server/login/verify 完成登录。
   */
  'POST /api/login': async (req: Request, res: Response) => {
    await waitTime(2000);
    const { username, password } = req.body as {
      username?: string;
      password?: string;
    };

    let pendingRole: 'admin' | 'user' | null = null;
    // 口令取自 currentUserPasswords：PUT /api/sys-server/currentUser/password 改密后新口令立即生效
    if (username === 'admin' && password === currentUserPasswords.admin) {
      pendingRole = 'admin';
    } else if (username === 'user' && password === currentUserPasswords.user) {
      pendingRole = 'user';
    }

    // 缓存 redirect_uri：§15.1 verify 成功响应要回传 SavedRequest URL 供前端跳转
    // （真实环境由 session 里的 SavedRequest 持有，mock 用全局变量简化）
    pendingRedirectUri =
      (req.query?.redirect_uri as string | undefined) ??
      (req.body?.redirect_uri as string | undefined) ??
      '';

    if (!pendingRole) {
      res.send({
        success: false,
        errorCode: 'AUTH-001',
        errorMessage: '账号或密码错误（admin/ant.design, user/ant.design）',
        showType: 2,
        data: null,
      });
      return;
    }

    // mock 简化：以 username 推断 userId，与 mfa.ts 的 store key 对齐
    const userId = pendingRole === 'admin' ? 1 : 2;
    const factors = mfaStore[userId] ?? [];
    const boundTotp = factors.find(
      (f) => f.factorType === 'TOTP' && f.status === 1,
    );
    // mock 简化：把 pending-role 暂存到 access 模拟"用户名密码通过后的会话"。
    // 真实环境后端会用单独的 pending-login 会话标记，前端无法用任何其它接口伪造已登录。
    setAccess(pendingRole);
    if (boundTotp) {
      // API.md §1.3：data 字段直接是 BOUND TOTP 因子的 factorId，前端不再调 listFactors
      res.send({
        success: false,
        errorCode: 'MFA-TOTP-REQUIRED',
        errorMessage: '需要 TOTP 二次验证',
        showType: 0,
        data: boundTotp.id,
      });
      return;
    }
    res.send({
      success: false,
      errorCode: 'MFA-TOTP-SETUP-REQUIRED',
      errorMessage: '需要先绑定 TOTP 验证器',
      showType: 0,
      data: null,
    });
  },

  /** 15.2 POST /api/auth-server/oauth2/mfa/factors/enroll — 登录流程代理因子绑定
   *
   * 在 /api/login 返回 MFA-TOTP-SETUP-REQUIRED 后被前端调用，拿到 PENDING factorId +
   * secret + otpauthUri。完成扫码后调 §15.1 (enroll=true) 把"激活 + 二次校验"合一。
   * mock 复用 mock/mfa.ts 的 enroll() 共享实现，与 §14.2 /api/mfa-server/enroll 行为一致。 */
  'POST /api/auth-server/oauth2/mfa/factors/enroll': async (req: Request, res: Response) => {
    await waitTime(120);
    if (!getAccess()) {
      res.send({
        success: false,
        errorCode: 'MFA-NO-PENDING-LOGIN',
        errorMessage: '登录会话已过期，请重新输入用户名密码',
        showType: 2,
        data: null,
      });
      return;
    }
    const { type, target } = req.body as {
      type?: 'TOTP' | 'EMAIL' | 'PHONE';
      target?: string;
    };
    if (!type || !['TOTP', 'EMAIL', 'PHONE'].includes(type)) {
      res.send({
        success: false,
        errorCode: 'MFA-TYPE-INVALID',
        errorMessage: '不支持的因子类型',
        data: null,
      });
      return;
    }
    const data = enrollFactor(currentUserIdFromAccess(), type, target);
    res.send({ success: true, data });
  },

  /** 15.1 POST /api/auth-server/oauth2/mfa/totp/verify — 登录二步校验
   *
   * 同一端点承担两种用途：
   *  - enroll=false（默认）：校验已绑定 TOTP 因子；factorId 必须是 status=1 的 BOUND 因子
   *  - enroll=true：合并"激活 + 二次校验"；factorId 必须是 status=2 的 PENDING 因子，校验通过后切到 status=1
   *
   * 前提：客户端已先调 POST /api/login 通过用户名密码，pending-role 通过 access 缓存。
   * mock 不真校验 TOTP 动态码（任意 6 位数字均通过）；跳转 URL 由前端从 location.search 读取。
   */
  'POST /api/auth-server/oauth2/mfa/totp/verify': async (req: Request, res: Response) => {
    await waitTime(150);
    const { factorId, code, enroll } = req.body as {
      factorId?: number;
      code?: string;
      enroll?: boolean;
    };

    if (!factorId || !/^\d{6}$/.test(code ?? '')) {
      res.send({
        success: false,
        errorCode: 'MFA-CODE-INVALID',
        errorMessage: '验证码格式错误（6 位数字）',
        showType: 2,
        data: null,
      });
      return;
    }
    if (!getAccess()) {
      // 与 login 一致：业务错误码走 HTTP 200 + success:false，前端按 errorCode 分支判断
      res.send({
        success: false,
        errorCode: 'MFA-NO-PENDING-LOGIN',
        errorMessage: '登录会话已过期，请重新输入用户名密码',
        showType: 2,
        data: null,
      });
      return;
    }
    const userId = currentUserIdFromAccess();
    const list = mfaStore[userId] ?? [];
    const idx = list.findIndex((f) => f.id === factorId);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'MFA-TOTP-VERIFY-FAILED',
        errorMessage: '因子不存在',
        showType: 2,
        data: null,
      });
      return;
    }
    const target = list[idx];
    if (enroll) {
      // enroll 合一：要求 PENDING 因子；通过后切到 BOUND
      if (target.status !== 2) {
        res.send({
          success: false,
          errorCode: 'MFA-TOTP-VERIFY-FAILED',
          errorMessage: '因子状态不允许 enroll',
          showType: 2,
          data: null,
        });
        return;
      }
      const now = new Date().toISOString();
      list[idx] = {
        ...target,
        status: 1,
        enrolledAt: now,
        updateTime: now,
      };
    } else {
      // 二次校验：要求 BOUND 因子
      if (!(target.factorType === 'TOTP' && target.status === 1)) {
        res.send({
          success: false,
          errorCode: 'MFA-TOTP-VERIFY-FAILED',
          errorMessage: 'TOTP 因子未处于已绑定状态',
          showType: 2,
          data: null,
        });
        return;
      }
    }
    mfaStore[userId] = list;
    // §15.1：成功响应 data 为 SavedRequest URL（无 SavedRequest 时为空串）
    res.send({ success: true, data: pendingRedirectUri });
  },

  /** GET /api/login/captcha — 手机号验证码（演示） */
  'GET /api/login/captcha': async (_req: Request, res: Response) => {
    await waitTime(2000);
    res.send({
      success: true,
      data: { code: 200, status: 'ok' },
    });
  },

  // ─── 扫码登录（API.md §1.5–1.10） ──────────────────────────────────

  /** 1.6 POST /api/qr/generate — PC 申请 ticket */
  'POST /api/qr/generate': async (_req: Request, res: Response) => {
    await waitTime(150);
    const ticket = uuid();
    qrSessions.set(ticket, {
      status: 'WAITING',
      expiresAt: Date.now() + 5 * 60_000,
    });
    res.send({
      success: true,
      data: { ticket },
    });
  },

  /** 1.7 GET /api/qr/:ticket/status — PC 轮询 */
  'GET /api/qr/:ticket/status': async (req: Request, res: Response) => {
    await waitTime(80);
    const { ticket } = req.params as { ticket: string };
    const s = qrSessions.get(ticket);
    if (!s || s.expiresAt < Date.now()) {
      qrSessions.delete(ticket);
      res.send({ success: true, data: { status: 'EXPIRED' } });
      return;
    }
    res.send({
      success: true,
      data: {
        status: s.status,
        userId: s.userId,
        // authCode 仅 CONFIRMED 时下发给 PC（API.md §1.7）
        authCode: s.status === 'CONFIRMED' ? s.authCode : undefined,
      },
    });
  },

  /**
   * 1.8 POST /api/qr/:ticket/scan — 移动端扫码（mock stub）
   *
   * 生产由移动端仓库实现。本 mock 假定 mobile 已登录，硬编码 userId=1（admin）。
   * 手动 curl 跑通：
   *   curl -X POST http://localhost:8000/api/qr/<ticket>/scan
   */
  'POST /api/qr/:ticket/scan': async (req: Request, res: Response) => {
    await waitTime(100);
    const { ticket } = req.params as { ticket: string };
    const s = qrSessions.get(ticket);
    if (!s || s.expiresAt < Date.now()) {
      qrSessions.delete(ticket);
      res.status(400).send({
        success: false,
        errorCode: 'QR-EXPIRED',
        errorMessage: 'ticket 不存在或已过期',
      });
      return;
    }
    s.status = 'SCANNED';
    s.userId = 1;
    res.send({ success: true, data: null });
  },

  /**
   * 1.9 POST /api/qr/:ticket/confirm — 移动端确认（mock stub）
   *
   * 手动 curl：
   *   curl -X POST http://localhost:8000/api/qr/<ticket>/confirm
   */
  'POST /api/qr/:ticket/confirm': async (req: Request, res: Response) => {
    await waitTime(100);
    const { ticket } = req.params as { ticket: string };
    const s = qrSessions.get(ticket);
    if (!s || s.status !== 'SCANNED') {
      res.status(400).send({
        success: false,
        errorCode: 'QR-STATE',
        errorMessage: `ticket 当前状态不允许确认: ${s?.status ?? 'NOT_FOUND'}`,
        data: null,
      });
      return;
    }
    s.authCode = uuid();
    s.status = 'CONFIRMED';
    res.send({ success: true, data: s.authCode });
  },

  /**
   * 1.10 POST /api/login/qr-code?authCode=... — PC 用 authCode 兑换登录态
   *
   * 服务端会把 AuthUser 写入 PC 的 JSESSIONID（mock 仅写 access token）。
   */
  'POST /api/login/qr-code': async (req: Request, res: Response) => {
    await waitTime(150);
    const { authCode } = req.query as { authCode?: string };
    if (!authCode) {
      res.status(400).send({
        success: false,
        errorCode: 'AUTH-MISSING',
        errorMessage: 'invalid or expired authCode',
      });
      return;
    }
    const entry = [...qrSessions.entries()].find(([, s]) => s.authCode === authCode);
    if (!entry || entry[1].status !== 'CONFIRMED') {
      res.status(400).send({
        success: false,
        errorCode: 'AUTH-EXPIRED',
        errorMessage: 'invalid or expired authCode',
      });
      return;
    }
    const session = entry[1];
    const userId = session.userId ?? 1;
    // userId=1 → admin；userId=2 → user
    setAccess(userId === 1 ? 'admin' : 'user');
    // authCode 一次性：兑换后立即销毁
    session.authCode = undefined;
    session.status = 'EXPIRED';
    res.send({ success: true, data: null });
  },

  /** 1.11 PUT /api/sys-server/refreshToken — Refresh Token 续签
   *
   * 鉴权来源：`X-RefreshToken` header 或 cookie path=/api/sys-server/refreshToken 的 refresh_token。
   * mock 这里只校验 header/cookie 存在，不做签名校验；生产由 `AuthorizationHeaderTokenToAttributeFilter` 处理。
   * 响应同步返回新 token；服务端实际还 Set-Cookie（mock 略）。
   */
  'PUT /api/sys-server/refreshToken': async (req: Request, res: Response) => {
    await waitTime(120);
    const headerToken = (req.headers['x-refreshtoken'] as string | undefined) ?? '';
    const cookieToken =
      (req.headers.cookie ?? '')
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith('refresh_token='))
        ?.slice('refresh_token='.length) ?? '';
    const token = headerToken || cookieToken;
    if (!token) {
      res.status(401).send({
        success: false,
        errorCode: 'REFRESH-MISSING',
        errorMessage: 'invalid or expired refresh token',
      });
      return;
    }
    res.send({
      success: true,
      data: {
        access_token: `mock-access-${Date.now()}`,
        token_type: 'Bearer',
        refresh_token: `mock-refresh-${Date.now()}`,
      },
    });
  },
};