#!/bin/bash
set -euo pipefail

SERVER="ali-dev"
APP_NAME=admin
REMOTE_DIR="/var/www/html"
ZIP_NAME="${APP_NAME}_$(date +%Y%m%d_%H%M%S).zip"

echo "=== 构建 ==="
npm run build

echo "=== 打包 ==="
zip -r "$ZIP_NAME" dist

echo "=== 上传 ==="
scp "$ZIP_NAME" "$SERVER:$REMOTE_DIR/"
rm -f "$ZIP_NAME"

echo "=== 远程解压 ==="
ssh "$SERVER" <<EOF
cd $REMOTE_DIR
rm -rf "${APP_NAME}"
unzip -o $ZIP_NAME
mv dist "${APP_NAME}"
EOF

echo "✅ 部署完成：$ZIP_NAME"
