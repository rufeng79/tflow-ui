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
| `k8s-web-template.yaml` | web-sys 的 Deployment + Service（已调试通过的模板） |
| `tflow-web-sys.yaml` | Sys（tflow-web-sys） |
| `tflow-web-auth.yaml` | Auth（tflow-web-auth） |
| `tflow-form-designer.yaml` | FormDesigner（tflow-form-designer） |
| `deploy.sh` | 通用部署脚本：从远端拉取**单个**清单 → 环境变量替换 `__TAG__` → apply，不改源文件 |

三份应用清单由 `k8s-web-template.yaml` 模板生成，只替换服务名/label 与镜像名，其余（探针、安全上下文、`/tmp` 与 nginx-cache 卷、imagePullSecrets）完全一致。镜像仓库前缀沿用模板 `.../tflow/`，各应用镜像名分别为 `tflow`、`tflow-auth`、`tflow-form-designer`。

## 动态传入镜像 tag（远端拉取 + 占位符 + sed）

三个 YAML 的镜像 tag 都写成占位符 `__TAG__`：

```yaml
image: crpi-.../tflow/tflow:__TAG__
```

部署脚本 `deploy.sh` 的场景是 **CI 里从远端 raw 地址拉取清单**，拉下来后用环境变量替换 tag，再 apply。**一次执行只部署一个服务**（由 `DEPLOY_FILE` 指定），不会把所有服务一起部署。

用法（三个位置参数，均为必填）：

```bash
./k8s/deploy.sh <分支名> <清单文件名> <镜像tag>
```

| 参数 | 位置 | 说明 | 示例 |
| --- | --- | --- | --- |
| 分支名 | `$1` | 用于拼远端 raw URL | `master` |
| 清单文件名 | `$2` | 要部署的清单，一次一个 | `tflow-web-sys.yaml` |
| 镜像 tag | `$3` | 替换清单里的 `__TAG__` | `21` |

可选环境变量：`DEPLOY_BASE_URL`（raw 根地址，默认 `https://raw.giteeusercontent.com/rufeng79/tflow-ui/raw`）。

```bash
# 部署 sys（tag 21）
./k8s/deploy.sh master tflow-web-sys.yaml 21

# 换一个服务：只改第 2、3 个参数，各服务可各自传不同 tag
./k8s/deploy.sh master tflow-web-auth.yaml 22
```

拼出的远端地址：`${DEPLOY_BASE_URL}/${分支名}/k8s/${清单文件名}`。

脚本流程：curl/wget 拉到临时目录 → 校验确为 K8s YAML → `sed "s|__TAG__|${IMAGE_TAG}|g"` → `apply -f` 单个文件。源文件里的 `__TAG__` 始终保留、不被修改。kubectl 自动选择（PATH 优先，否则 `minikube kubectl --`，兼容 ali-dev）。

> 直接 `kubectl apply -f k8s/tflow-web-sys.yaml` 不行——`__TAG__` 不是合法 tag，会拉取失败。必须经 `deploy.sh` 或自行替换后部署。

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

1. 打包 dist、构建镜像并推送到仓库（镜像 tag 记为实际版本号，如 21）
2. 确认清单已推到 CI 对应分支，CI 中按 `./k8s/deploy.sh <分支> <清单文件> <tag>` 传参执行
3. 每个服务单独执行一次（改 `DEPLOY_FILE` / `IMAGE_TAG`）：

```bash
kubectl -n tflow get pods,svc
```

三份清单都在 `tflow` 命名空间，各含一个 Deployment + Service。探针为 `GET /`（静态站点根路径）。
清单里没有 Ingress——如需外部访问，另配 Ingress 按路径分发到 `tflow-web-sys:80`、
`tflow-web-auth:80`、`tflow-form-designer:80`。

## 验证

已用本机 nginx 对 `nginx.conf` 做 `nginx -t`，结果 `syntax is ok / test is successful`；
三份清单经 YAML 结构自检；`deploy.sh` 已用假 curl + 假 kubectl/minikube 端到端测试：
缺变量报错、远端 URL 拼接、`__TAG__` 替换正确、**每次只 apply 一个文件**、kubectl/minikube 两条路径、
源文件 `__TAG__` 不被修改。未在实际集群 apply。
