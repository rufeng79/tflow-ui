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

# 去掉官方主配置里的 `user nginx;`：容器以 root 运行（监听特权端口 80），
# 若保留该指令，nginx master 启动时会尝试把缓存目录 chown 给 uid 101，
# 而 K8s 里 drop 了 CHOWN 能力，会直接导致启动失败（CrashLoopBackOff）。
# 去掉后 worker 跟随 root，无需 chown。
RUN sed -i '/^user[[:space:]]/s/^/#/' /etc/nginx/nginx.conf

EXPOSE 80
