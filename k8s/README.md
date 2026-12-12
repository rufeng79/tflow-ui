# 前端容器化部署

一个固定 nginx 配置 + 一个 Dockerfile + K8s 清单，覆盖 tflow-ui 下 5 个前端应用。

核心思路：**镜像只托管静态文件**。dist 提前打包好，Dockerfile 拷进 `/var/www/html/app`；
nginx 配置只有一个 `location /`；后端接口由 Ingress 转发到网关，容器不感知后端。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `../Dockerfile` | 单阶段 nginx 镜像：把 `${APP_DIR}/dist` 拷到 `/var/www/html/app`，固定配置 |
| `../.dockerignore` | 排除 node_modules、.git 等；**故意保留 dist** |
| `nginx.conf` | 固定配置：`listen 80` + 一个 `location /` + `try_files` 兜底 |
| `k8s.yaml` | web-sys 的 Deployment + Service（已调试通过的模板） |
| `sys.yaml` | Sys（tflow-web-sys），与模板一致 |
| `auth.yaml` | Auth（tflow-web-auth） |
| `form-designer.yaml` | FormDesigner（tflow-form-designer） |

三份应用清单由 `k8s.yaml` 模板生成，只替换服务名/label 与镜像名，其余（探针、安全上下文、`/tmp` 与 nginx-cache 卷、imagePullSecrets）完全一致。镜像仓库前缀沿用模板 `.../tflow/`，各应用镜像名分别为 `tflow:20`、`tflow-auth:20`、`tflow-form-designer:20`，按实际推送结果调整。

nginx.conf 全文（就这么简单）：

```nginx
server {
    listen 80;
    server_name _;

    root /var/www/html/app;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 构建流程

分两步：**先打包，再制作镜像**。

```bash
# 1. 本地打包（在对应应用目录）
cd tflow-web-sys && npm ci && npm run build && cd ..   # form-designer 用 pnpm

# 2. 在仓库根目录构建镜像（只需 APP_DIR 一个参数）
docker build -f Dockerfile \
  --build-arg APP_DIR=tflow-web-sys \
  -t REPLACE_ME/tflow-web-sys:latest .
```

5 个应用的 `APP_DIR`：`tflow-web-sys`、`tflow-web-auth`、`tflow-qiankun-form-designer`、`tflow-website`、`tflow-mobile`。

> 镜像里没有 `/api` 反代。本地试跑时 `/api` 不会工作，接口请连已部署环境验证。

## K8s 部署

1. 推送镜像，替换 `k8s.yaml` 里所有 `REPLACE_ME`（镜像地址、域名）
2. 确认后端 `gateway-server` Service 在 `frontend` 命名空间、端口 10000
3. 应用：

```bash
kubectl apply -f deploy/k8s.yaml
kubectl -n frontend get pods,svc,ing
```

探针统一为 `GET /`（静态站点根路径）。Ingress 按路径前缀分发：`/sys-server`、`/auth-server`、
`/form-designer` 到各自 Service，`/api`、`/external` 到 `gateway-server:10000`。
Ingress 不加 `rewrite-target`（后端网关路由自带 `/api` 前缀）。

### website 与 mobile 都挂根路径

两者 `base` 都是 `/`。默认 `k8s.yaml` 里 `/` 指向官网 `tflow-website`；`tflow-mobile` 的
Deployment/Service 保留但未接入 Ingress，如需启用，单独加一条 host 规则指向 `tflow-mobile:80`。

## 验证

已用本机 nginx 对 `nginx.conf` 做 `nginx -t`，结果 `syntax is ok / test is successful`；
K8s 清单经 YAML 解析与结构自检（12 个文档、探针路径、无环境变量残留）。未在实际集群 apply。
