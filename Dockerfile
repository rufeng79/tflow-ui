#
# 纯静态前端镜像：把提前打包好的 dist 拷进 nginx 的 /var/www/html/app，
# 用一个固定的 nginx 配置（只有一个 location /）托管静态资源。
# 后端接口由 Ingress 转发到网关，容器不感知后端地址。
#
# 用法（在仓库根目录执行，build context 需包含对应子应用目录）：
#   cd tflow-web-sys && npm ci && npm run build && cd ..
#   docker build -f Dockerfile \
#     --build-arg APP_DIR=tflow-web-sys \
#     -t tflow-web-sys:latest .

FROM crpi-jwy7r47wybrkrmhx.cn-hongkong.personal.cr.aliyuncs.com/tflow/nginx:stable-alpine3.24

ARG APP_DIR

# 拷贝预先打包好的 dist 到固定目录
COPY ${APP_DIR}/dist/ /var/www/html/app/

# 固定配置：只有一个 location /，监听 80，根路径指向 /var/www/html/app
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

# 显式把 nginx 的 user 指令设为 root（不要注释掉它！）：
# - 注释掉会回退到编译期默认值 nginx(uid 101)，master 仍会尝试把缓存目录
#   chown 给 101；K8s 里 drop 了 CHOWN 能力，chown 直接 EPERM -> CrashLoopBackOff。
# - 设为 root 后 master/worker 都是 uid 0，chown 目标就是自己，
#   属于无需 CAP_CHOWN 的合法操作，emptyDir 挂载的缓存目录本来就归 root。
#
# 同时把 pid 文件改到 /tmp：K8s 里 readOnlyRootFilesystem: true，官方默认
# /run/nginx.pid 不可写会导致启动失败（open() failed Read-only file system），
# 而 /tmp 已挂载 emptyDir 可写。日志走软链到 stdout/stderr，不受只读影响。
RUN sed -i \
      -e 's/^#*[[:space:]]*user[[:space:]].*/user root;/' \
      -e 's|^pid[[:space:]].*;|pid /tmp/nginx.pid;|' \
      /etc/nginx/nginx.conf

EXPOSE 80
