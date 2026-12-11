# 把 ali-dev 的 nginx 配置搬进 K8s

本目录把 ali-dev 服务器（`/etc/nginx/sites-available/myservice.xin`）上的 nginx 配置原样搬到 K8s，让配置还是那份配置，只是 nginx 从服务器换成了集群里的 Pod。

## 文件

| 文件 | 来源 / 作用 |
| --- | --- |
| `myservice.xin.conf` | 从 ali-dev 原样拉取的配置（MD5 校验一致，85 行），**溯源用，不直接使用** |
| `myservice.xin.k8s.conf` | 适配版：仅把 3 处 `proxy_pass` 的 `127.0.0.1:10000` 改为集群 Service DNS，其余逐字不变 |
| `Dockerfile` | 聚合镜像：把 admin / auth / form-designer 三份 dist 打进同一个 nginx，保持 `/var/www/html/{admin,auth,form-designer}` 目录结构 |
| `deployment.yaml` | K8s 清单（**nginx Pod 方案**）：Namespace + ConfigMap（内嵌适配配置）+ Deployment + Service |
| `ingress.yaml` | K8s 清单（**Ingress 方案**）：把同样的路由规则翻译成标准 Ingress，由集群 ingress-nginx controller 执行 |
| `README.md` | 本说明 |

## 两种落地方式，二选一

- **Ingress 方案（`ingress.yaml`）**：不跑自己的 nginx Pod，由集群的 ingress-nginx controller 按 host + path 分发。更符合 K8s 习惯，但 `alias`/`try_files` 这类指令要转成路径匹配，行为不完全等价。
- **nginx Pod 方案（`deployment.yaml`）**：把整份配置原样挂进一个 nginx 容器，`alias`/`rewrite`/`try_files` 全部保留，1:1 还原 ali-dev。需自己维护 Pod、证书、健康检查。

下文「部署步骤」默认讲 nginx Pod 方案；Ingress 方案的规则对照见文末。

## 原配置做了什么

配置含 3 个 server 块：

1. **80 端口**：`*.dev.myservice.xin` 全量 301 跳 HTTPS
2. **443 主站** `*.dev.myservice.xin`：
   - `/` → 301 到 `/sys-server`
   - `/sys-server` 及 `/sys-server/` → `alias /var/www/html/admin/`（管理后台，history 路由 fallback 到 index.html）
   - `/form-designer` 及 `/form-designer/` → `alias /var/www/html/form-designer/`（qiankun 子应用）
   - `/scripts/loading.js` 等根路径静态资源 → `root /var/www/html/admin`
   - `/api`、`/external` → 反代到后端网关
3. **443 认证** `auth.dev.myservice.xin` → `root /var/www/html/auth/`，`/api` 同样反代

## 唯一的改动

只改了反代目标，因为 `127.0.0.1:10000` 在容器里指向容器自身，必须换成集群内网关 Service：

```
- proxy_pass http://127.0.0.1:10000/api;
+ proxy_pass http://gateway-server.frontend.svc.cluster.local:10000/api;
```

（`/external` 同理，共 3 处；`diff myservice.xin.conf myservice.xin.k8s.conf` 可核对）

证书路径 `/etc/nginx/ssl/fullchain/fullchain.cer` / `private.key` 保持不变，由 Secret 挂载到同一路径。

## 部署步骤

### 1. 构建聚合镜像

在**仓库根目录**执行（Dockerfile 引用 `ingress/`，build context 必须是根目录）：

```bash
docker build -f ingress/Dockerfile -t tflow-frontend-aggregated:latest .
# 推送到你的镜像仓库后，替换 deployment.yaml 里的 REPLACE_ME
```

### 2. 准备 TLS Secret

用 ali-dev 上的现有证书创建 Secret（在能访问 ali-dev 的机器上）：

```bash
ssh ali-dev 'cat /etc/nginx/ssl/fullchain/fullchain.cer' > fullchain.cer
ssh ali-dev 'cat /etc/nginx/ssl/fullchain/private.key'   > private.key
kubectl -n tflow create secret tls tflow-nginx-tls \
  --from-file=fullchain.cer=fullchain.cer \
  --from-file=private.key=private.key
rm -f fullchain.cer private.key
```

> 若证书含中间链，`fullchain.cer` 直接用原文件即可；私钥不要提交到 Git。

### 3. 确认后端网关 Service

配置反代到 `gateway-server.frontend.svc.cluster.local:10000`，请确保 `frontend` 命名空间下存在名为 `gateway-server`、端口 10000 的 Service（若网关在别的命名空间，改 `myservice.xin.k8s.conf` 里的 FQDN 并重新生成 ConfigMap）。

### 4. 应用

```bash
kubectl apply -f ingress/deployment.yaml
kubectl -n frontend get pods,svc
kubectl -n frontend logs -l app=tflow-nginx-gateway
```

Service 类型为 `LoadBalancer`（80/443）。若集群没有 LB，改为 `NodePort` 或套一层 Ingress。

## 域名与 HTTPS

配置里写死了 `*.dev.myservice.xin` 和 `auth.dev.myservice.xin`。上线前需把 DNS 指向该 Service 的 IP；证书若不是泛域名证书，`auth.dev.myservice.xin` 需要单独证书（当前 ali-dev 用的是同一份，说明证书已覆盖，K8s 沿用即可）。

## 验证

已用本机 `nginx -t` 对适配配置做过语法校验（临时把 upstream 域名和证书路径解析到本地依赖），结果 `syntax is ok / test is successful`。K8s 清单通过 YAML 解析与结构自检（selector、volume、probe 端口一致性）。未在实际集群 apply。

## 一个潜在注意点

`auth.dev.myservice.xin` 用的是独立域名 + 根路径 `root /var/www/html/auth`，而本地源码 `tflow-web-auth/config/config.ts` 里 `base: '/auth-server'`。ali-dev 上能跑说明服务器上的 auth 产物与当前源码配置可能不同步。若 K8s 用当前源码构建（产物带 `/auth-server/` 前缀），独立域名根路径会加载失败——届时要么把 auth 也并入主站 `/auth-server/` 路径，要么把 auth 的 base 改回 `/`。这是配置与源码的既有差异，不是本次搬运引入的。

---

## Ingress 方案（`ingress.yaml`）

不跑自己的 nginx Pod，把同样的路由规则翻译成标准 Ingress，由集群 ingress-nginx controller 执行。

### 路由对照

| host | path (pathType) | 后端 Service:port | 对应原配置 |
| --- | --- | --- | --- |
| `*.dev.myservice.xin` | `/sys-server` (Prefix) | `tflow-web-sys:80` | `alias /var/www/html/admin/` |
| `*.dev.myservice.xin` | `/form-designer` (Prefix) | `tflow-form-designer:80` | `alias .../form-designer/` |
| `*.dev.myservice.xin` | `/scripts` (Prefix) | `tflow-web-sys:80` | 根路径静态资源 |
| `*.dev.myservice.xin` | `/api` (Prefix) | `gateway-server:10000` | `proxy_pass .../api` |
| `*.dev.myservice.xin` | `/external` (Prefix) | `gateway-server:10000` | `proxy_pass .../external` |
| `auth.dev.myservice.xin` | `/` (Prefix) | `tflow-web-auth:80` | `root /var/www/html/auth` |
| `auth.dev.myservice.xin` | `/api` (Prefix) | `gateway-server:10000` | auth 的 `/api` 反代 |
| `*.dev.myservice.xin` | `/` (Exact，独立 Ingress) | 301 → `/sys-server` | `location = /` 的 return 301 |

### ⚠️ 依赖：后端 Service 必须和路径前缀匹配

Ingress **不改写路径**，原样转发 `/sys-server/...`、`/form-designer/...`。因此后端 Service 必须是 `deploy/` 那套**独立应用镜像**（其容器内 nginx 已按 `BASE_PATH=/sys-server` 等配置好），而不是 `ingress/Dockerfile` 的聚合镜像：

- Ingress 方案 → 用 `deploy/k8s.yaml` 的 `tflow-web-sys` / `tflow-web-auth` / `tflow-form-designer` Service（5 个应用各一个）
- nginx Pod 方案 → 用 `ingress/deployment.yaml` 的 `tflow-nginx-gateway` 聚合 Service

两套是二选一，别把 Ingress 的 backend 指向聚合 Service（那样 `/sys-server/` 会 404）。

### 与原配置的差异

- `alias` + `try_files` 的 history fallback：由后端应用镜像内的 nginx 负责（见 `deploy/nginx.conf.template`），Ingress 只做分发。
- 反代请求头（`X-Real-IP` / `X-Forwarded-*`）：ingress-nginx 默认注入，无需额外配置。
- 根路径 301 用独立 Ingress + `permanent-redirect` 注解实现；若集群禁用该注解，删掉 `tflow-root-redirect`，在主站 rules 补一条 `Exact / → tflow-web-sys`。

### 部署

```bash
# 1. 确认 namespace / Service / TLS Secret（同 nginx Pod 方案，见上文）
# 2. 应用 Ingress
kubectl apply -f ingress/ingress.yaml
kubectl -n frontend get ingress
kubectl -n frontend describe ingress tflow-frontend   # 看 Rules / Events / Address
```

拿到 ingress controller 的 ADDRESS 后把 DNS 指向它。`host: "*.dev.myservice.xin"` 是泛域名，需 DNS 支持通配解析。

### 验证

已用 YAML 解析校验：2 个文档、`networking.k8s.io/v1`、pathType 合法、port 字段唯一、同一 host 内无重复 path 定义。未在实际集群 apply（ingress-nginx 行为、TLS、DNS 需集群侧确认）。
