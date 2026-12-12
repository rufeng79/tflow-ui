#!/usr/bin/env bash
# 通用单服务部署：从远端拉取一份 K8s 清单 -> 替换 __TAG__ -> apply。
# 一次执行只部署一个服务（由参数指定清单文件，不部署全部）。
#
# 用法：
#   ./k8s/deploy.sh <分支名> <清单文件名> <镜像tag>
#
# 示例：
#   ./k8s/deploy.sh master tflow-web-sys.yaml 21
#
# 可选环境变量：
#   DEPLOY_BASE_URL   raw 根地址，默认 Gitee raw：
#                     https://raw.giteeusercontent.com/rufeng79/tflow-ui/raw
set -euo pipefail

# ---- 参数校验 ----
if [ "$#" -ne 3 ]; then
  echo "错误：需要 3 个参数" >&2
  echo "用法: $0 <分支名> <清单文件名> <镜像tag>" >&2
  echo "示例: $0 master tflow-web-sys.yaml 21" >&2
  exit 1
fi

BRANCH="$1"
DEPLOY_FILE="$2"
TAG="$3"

if [ -z "$BRANCH" ] || [ -z "$DEPLOY_FILE" ] || [ -z "$TAG" ]; then
  echo "错误：分支名、清单文件名、镜像 tag 都不能为空" >&2
  exit 1
fi

BASE_URL="${DEPLOY_BASE_URL:-https://raw.giteeusercontent.com/rufeng79/tflow-ui/raw}"
URL="${BASE_URL}/${BRANCH}/k8s/${DEPLOY_FILE}"

echo "分支: ${BRANCH}"
echo "清单: ${DEPLOY_FILE}"
echo "tag : ${TAG}"
echo "URL : ${URL}"

# ---- 临时目录 ----
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
RAW="${TMP_DIR}/raw.yaml"
OUT="${TMP_DIR}/deploy.yaml"

# ---- 下载远端清单 ----
echo "拉取远端清单..."
if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$URL" -o "$RAW"
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$RAW" "$URL"
else
  echo "错误：找不到 curl 或 wget，无法拉取远端清单" >&2
  exit 1
fi

if [ ! -s "$RAW" ]; then
  echo "错误：拉取到的清单为空，请检查分支名和文件名" >&2
  exit 1
fi
if ! grep -q '^kind:' "$RAW"; then
  echo "错误：拉取到的内容不像 K8s YAML（未找到 kind: 字段）" >&2
  echo "----- 内容前 20 行 -----" >&2
  head -n 20 "$RAW" >&2
  exit 1
fi

# ---- 替换占位符（只改本地临时副本，不动远端源文件）----
# 用 | 作 sed 分隔符，兼容 tag 里出现 /
sed "s|__TAG__|${TAG}|g" "$RAW" > "$OUT"

if grep -q '__TAG__' "$OUT"; then
  echo "错误：替换后仍残留 __TAG__，请检查清单内容" >&2
  exit 1
fi

echo "镜像: $(grep -m1 'image:' "$OUT" | sed 's/^[[:space:]]*//')"

# ---- kubectl：PATH 优先，其次 minikube ----
kubectl_cmd() {
  if command -v kubectl >/dev/null 2>&1; then
    kubectl "$@"
  elif command -v minikube >/dev/null 2>&1; then
    minikube kubectl -- "$@"
  else
    echo "错误：找不到 kubectl 或 minikube" >&2
    return 1
  fi
}

echo "部署中..."
kubectl_cmd apply -f "$OUT"
echo "完成：${DEPLOY_FILE} (tag ${TAG})"
