#!/usr/bin/env bash
# 同步上游 OpenList-Worker 到本仓库，并合并进自定义分支。
#
# 分支约定：
#   main   —— 纯上游镜像，不提交任何自定义改动（GitHub 的 Sync fork 按钮可直接用）
#   custom —— 你的自定义改动，始终包含 main 的最新内容
#
# 用法：bash scripts/sync-upstream.sh
#   以后每次想同步，任意时点运行本脚本即可；测试通过后会自动推送 main 和 custom。
set -euo pipefail

UPSTREAM_URL="${UPSTREAM_URL:-https://github.com/OpenListTeam/OpenList-Worker.git}"
CUSTOM_BRANCH="${CUSTOM_BRANCH:-custom}"
MIRROR_BRANCH="${MIRROR_BRANCH:-main}"

cd "$(dirname "$0")/.."

echo "[1/5] 获取 origin 与上游最新提交..."
git fetch origin
git fetch "$UPSTREAM_URL" +main:refs/remotes/upstream/main

echo "[2/5] 将 $MIRROR_BRANCH 快进到上游..."
git checkout "$MIRROR_BRANCH"
if ! git merge --ff-only refs/remotes/upstream/main; then
  echo "错误：$MIRROR_BRANCH 有本地提交，无法快进到上游。"
  echo "请保持 $MIRROR_BRANCH 为纯上游镜像，把自定义改动放在 $CUSTOM_BRANCH。"
  exit 1
fi

echo "[3/5] 将 $MIRROR_BRANCH 合入 $CUSTOM_BRANCH..."
git checkout "$CUSTOM_BRANCH"
if ! git merge --no-edit "$MIRROR_BRANCH"; then
  echo
  echo "出现冲突：请解决冲突后执行"
  echo "  git add <文件> && git commit"
  echo "  git push origin $MIRROR_BRANCH $CUSTOM_BRANCH"
  exit 1
fi

echo "[4/5] 类型检查与全量测试..."
npm run lint
npm run test:all

echo "[5/5] 推送 $MIRROR_BRANCH 与 $CUSTOM_BRANCH 到 origin..."
git push origin "$MIRROR_BRANCH" "$CUSTOM_BRANCH"

echo "echo "[完成] 当前分支：$(git branch --show-current)，提交：$(git rev-parse --short HEAD)"
