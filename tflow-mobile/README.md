# TFlow 移动端（H5 / PWA）

umi 4 + antd-mobile 5 + React 19 的独立移动端应用。产物是纯静态 H5：手机浏览器直接可用，也可以「添加到桌面」当作本地应用（PWA）。

- `design/mobile/` 是设计原型（纯静态 HTML，双击就能看），本项目是它的真实实现
- 主工程（根目录，PC 管理端）和 `website/`（官网）各自独立安装依赖，互不影响

## 跑起来

```bash
cd mobile
npm install
npm run dev        # http://localhost:8002
```

开发期 `/api` 由 dev server 代理到 `http://127.0.0.1:8000`（见 `.umirc.ts` 的 `proxy`）。

### 只调 UI（后端没起来时）

访问 `/?preview#/todo`：预置占位 token、跳过登录守卫、接口返回固定假数据。

```bash
open "http://localhost:8002/?preview#/todo"
open "http://localhost:8002/?preview#/detail/TASK-1001"
```

假数据在 `src/utils/devPreview.ts`，生产构建会整段 tree-shake 掉。

构建与预览：

```bash
npm run build      # 产物在 dist/
npm run preview    # 本地起静态服务预览构建产物
```

## 在手机上看

电脑和手机连同一个 Wi-Fi，然后：

```bash
# 查本机局域网 IP
ipconfig getifaddr en0        # macOS
```

手机浏览器打开 `http://<IP>:8002`。

`/api` 请求由**电脑上的 node 进程**代理到 `127.0.0.1:8000`，所以手机不需要能访问后端，后端继续只听 localhost 也没问题。

手机连不上时按这个顺序排查：

1. **不同网段** —— 手机 Wi-Fi 详情里的 IP 不是同一前缀（如 `192.168.0.x` vs `192.168.1.x`）
2. **AP 隔离** —— 公司 / 酒店 Wi-Fi 常开「客户端隔离」，手机能上网但访问不了电脑。用手机开热点让电脑连，绕开这个限制
3. **macOS 防火墙** —— 系统设置 → 网络 → 防火墙，临时关掉试一下

## PWA（添加到桌面）

Service Worker 只在**生产构建**下注册（`src/app.tsx` 里判断了 `NODE_ENV`），开发期开着会干扰热更新。

测试步骤：

```bash
npm run build && npm run preview
```

然后手机上打开预览地址 → 浏览器菜单 → 「添加到主屏幕」。

注意 **Service Worker 需要 secure context**，局域网 `http://192.168.x.x` 下不会注册。想在这个环境下测，要么配 HTTPS，要么用 Android Chrome 的 `chrome://flags` 把该地址加进 `unsafely-treat-insecure-origin-as-secure` 白名单。iOS 用 HTTPS 域名是唯一方式。

缓存策略（见 `public/sw.js`）刻意保守：

- `/api/**` 完全不拦，审批数据一律走网络
- 页面导航 NetworkFirst，发版后刷新一次就是新版本
- 静态资源 CacheFirst，产物带 hash 不会串版本

## 后端待补：移动端登录接口

**这是当前唯一的阻塞项。**

现有 `POST /api/auth-server/login` 是 Spring Security `formLogin`，登录成功后只把 `Authentication` 写进 `HttpSession`、返回 MFA 状态码，token 要再走一次 `/oauth2/authorize` 授权码链、通过 `Set-Cookie` 下发。H5 跨域部署时这条路走不通。

需要一个「从响应体直接返回 token」的端点：

```
POST /api/auth-server/mobile/login
Content-Type: application/json

{ "username": "...", "password": "...", "tenantCode": "...", "totpCode": "123456" }

200 → { "access_token": "...", "refresh_token": "...", "expires_in": 7200, "token_type": "Bearer" }
200 → { "success": false, "errorCode": "MFA-TOTP-REQUIRED" }   // 前端再弹验证码输入
```

刷新 token 复用现有 `PUT /api/sys-server/refreshToken`（已支持 `X-RefreshToken` 头）。

另外建议给移动端做「信任设备 30 天」，否则每次打开都要输 6 位动态码。

## 目录

```
mobile/
  .umirc.ts               umi 配置（代理、PWA meta、hash 路由）
  public/
    manifest.json         PWA 清单
    sw.js                 Service Worker
    icons/                192 / 512 / apple-touch-icon
    logo.svg favicon.svg  品牌资源
  src/
    app.tsx               react-query Provider + SW 注册
    global.css            设计 token + antd-mobile 主题变量
    hooks/useAuthGuard.ts 页面级登录守卫
    services/             请求封装、登录、任务接口
    components/TaskCard   待办列表卡片
    pages/
      index.tsx           按登录态重定向
      login.tsx
      todo.tsx            待办 / 我发起 / 待认领
      detail/$id.tsx      任务详情 + 审批操作
      mine.tsx
```

## 已知限制

- **表单字段用原始 key 展示**。`variables` 里只有值没有标签，正式渲染应该解析 `formSchema`（Formily schema JSON）拿到 `title`，并复用主工程的字段组件映射 —— 这是下一步要做的
- 审批操作只支持 `action + comment`，还没做转办 / 代办的目标用户选择、驳回的目标节点选择
- 没有「发起流程」页，`pages/start` 待补
- 没有消息中心
- TOTP 首次绑定（`otpauth://` 二维码）还没做
