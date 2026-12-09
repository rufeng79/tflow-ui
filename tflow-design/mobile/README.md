# TFlow Mobile · 移动端 UI 规范与原型

面向「发起」和「审批」两条主线的移动端设计。不是把 PC 端等比缩小，而是按手机上真实的使用场景重新组织信息层级。

## 怎么看

**直接双击 `index.html`** 即可（纯静态，无构建、无外网依赖）。

- 上半部分是设计规范：原则、色彩、字阶、间距圆角、组件
- 下半部分是 9 个页面的画框，**点任意画框可放大，并在其中真实跳转**

如果要用本地服务打开（避免某些浏览器对 `file://` 的 iframe 限制）：

```bash
cd design/mobile
python3 -m http.server 8010
# 打开 http://localhost:8010
```

单独看某一页：`http://localhost:8010/pages/detail.html`

### 两个走查用的参数

| 参数 | 作用 | 例子 |
|---|---|---|
| `?scroll=N` | 打开时把内容区滚到第 N 像素，方便截图长页面的中下部 | `pages/detail.html?scroll=620` |
| `#sheet-pass` | 直接展开某个底部弹层（`sheet-pass` / `sheet-reject` / `sheet-more`） | `pages/detail.html#sheet-pass` |
| `index.html?zoom=home.html` | 总览页直接打开某页的放大视图 | 分享单个页面时用 |

## 页面

| # | 文件 | 页面 | 关键设计 |
|---|---|---|---|
| 01 | `pages/login.html` | 登录 | 白底 + 浅灰输入框；企业微信 / 钉钉 / 扫码 |
| 02 | `pages/home.html` | 工作台 | 待办大数字 + 三格统计、四宫格快捷入口、最近待办 |
| 03 | `pages/todo.html` | 我的任务 | 待我处理 / 我发起的 / 待认领 三段；待认领行内直接签收 |
| 04 | `pages/detail.html` | 审批详情 | 只读表单 + 明细表 + 附件 + 时间线 + 意见 + 底部操作栏 |
| 05 | `pages/start.html` | 发起流程 | 最近使用横滑 + 按分类分组的流程列表 |
| 06 | `pages/start-form.html` | 填写表单 | 顶部审批路径预览、两行式明细卡、上传区 |
| 07 | `pages/query.html` | 流程查询 | 状态必填；非「进行中」时结束时间才出现且必填 |
| 08 | `pages/message.html` | 消息中心 | 待办 / 抄送 / 系统四段；未读红点 |
| 09 | `pages/mine.html` | 我的 | 统计、菜单分组、开关、退出 |

### 主流程（可以一路点下去）

```
登录 → 工作台 → 我的任务 → 审批详情 → 通过（弹层）→ 回到我的任务
                → 发起 → 选流程 → 填表单 → 提交 → 我的任务
```

## 目录

```
design/mobile/
├─ index.html            规范文档 + 页面总览（入口）
├─ pages/*.html          9 个页面，每个都是独立的 390×844 手机屏
├─ assets/
│  ├─ tokens.css         设计 token：颜色 / 字阶 / 圆角 / 阴影 / 间距
│  ├─ app.css            通用组件：导航、Tab、卡片、列表、标签、按钮、表单、时间线、弹层
│  ├─ ui.js              图标库（内联 SVG）、状态栏、Tab、Toast、弹层交互
│  └─ logo*.svg          品牌资源
└─ README.md
```

每个页面固定 `390 × 844`（iPhone 15 逻辑分辨率），内部 `.screen-body` 独立滚动 —— 在 iframe 里像真机，单独打开时自动铺满屏幕。

## 改设计 token

所有颜色、字号、圆角、阴影都集中在 `assets/tokens.css`，改一处全站生效：

```css
:root {
  --brand-500: #1677ff;  /* 与 PC 端一致 */
  --text-1: #0f172a;
  --bg-page: #f4f6f9;
  --r-md: 12px;
  --fs-base: 14px;
}
```

页面特有的少量样式写在各页 `<style>` 里，不往 `app.css` 里堆。

## PC 端功能在移动端的取舍

| PC 端 | 移动端 | 理由 |
|---|---|---|
| 待办 / 审批 | 做 | 最高频，卡一个节点整条流程就停 |
| 发起流程 / 填表单 | 做 | 请假、报销、用章常在移动场景发起 |
| 流程查询 | 做 | 「我上周那个单子到哪了」必须能自查 |
| 消息 / 抄送 | 做 | 推送落地页，驱动回访 |
| 系统管理（用户/角色/权限/字典） | 只读 | 配置类操作低频且危险 |
| 商户管理 | 只读 | 平台运维场景，接触者少 |
| BPMN 设计器 | 不做 | 画布 + 属性面板，最小可用宽度约 1100px |
| 表单设计器 | 不做 | 拖拽 + 双栏配置，无法在手机上成立 |
| 数据归档 | 不做 | 批量运维，需要看日志和进度 |

## 如果要落成真实工程

这套原型用的是纯 CSS，没有绑定任何组件库。要真做，建议：

1. 新建 `mobile/` 独立 umi 应用（参考 `website/` 的做法，独立装依赖）
2. 组件用 **antd-mobile**，主题 token 按 `tokens.css` 覆盖：
   ```ts
   const theme = {
     '--adm-color-primary': '#1677ff',
     '--adm-font-size-main': '14px',
     '--adm-radius-s': '8px',
     '--adm-radius-m': '12px',
   };
   ```
3. 接口层直接复用主工程的 `src/services/runtime/runtime.ts`：
   - `listMyTasks({ type })` → 我的任务三个 Tab
   - `getTaskDetail(id)` → 审批详情
   - `approveTask(id, { action, comment })` → 底部操作栏（`action` 就是后端下发的 `Operation.code`）
   - `listFlows()` / `startProcess()` → 发起流程
   - `queryInstances({ status, endTimeStart, endTimeEnd })` → 流程查询
4. 鉴权沿用现有的 token 方案，`/api/{appName}/menus` 已由资源服务器统一应答，移动端可复用同一套菜单接口

**注意**：`detail.html` 里的操作按钮目前是写死的「拒绝 / 通过 / 更多」。真实实现要按后端返回的 `operations` 动态渲染：前两个直接展示，其余收进「更多」—— 因为不同流程节点的可执行操作不同（`pass` / `reject` / `return` / `transfer` / `delegate`）。
