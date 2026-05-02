#!/bin/bash
# 循环下载图片，每小时运行一次，直到全部完成

LOG_FILE="loop-download.log"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "$(date '+%Y-%m-%d %H:%M:%S'): 启动循环下载脚本" >> "$LOG_FILE"

while true; do
  cd "$PROJECT_DIR"

  # 检查是否已完成
  TOTAL=$(node -e "console.log(require('./data/words.js').length)")
  COMPLETED=$(find images/words -name "*.jpg" 2>/dev/null | wc -l)
  REMAINING=$((TOTAL - COMPLETED))

  echo "$(date '+%Y-%m-%d %H:%M:%S'): 状态检查 - 总计: $TOTAL, 已完成: $COMPLETED, 剩余: $REMAINING" >> "$LOG_FILE"

  if [ "$REMAINING" -le 0 ]; then
    echo "$(date '+%Y-%m-%d %H:%M:%S'): ✅ 所有图片下载完成！" >> "$LOG_FILE"
    break
  fi

  # 运行下载（后台运行，1小时后停止）
  echo "$(date '+%Y-%m-%d %H:%M:%S'): 开始下载批次..." >> "$LOG_FILE"
  node scripts/generate-images.js >> "$LOG_FILE" 2>&1 &
  PID=$!
  sleep 3600
  kill $PID 2>/dev/null || true
  wait $PID 2>/dev/null || true

  # 等待1小时
  echo "$(date '+%Y-%m-%d %H:%M:%S'): 批次完成，等待1小时后继续..." >> "$LOG_FILE"
  sleep 3600
done

echo "$(date '+%Y-%m-%d %H:%M:%S'): 脚本结束" >> "$LOG_FILE"
