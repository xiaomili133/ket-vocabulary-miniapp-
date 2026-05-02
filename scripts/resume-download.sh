#!/bin/bash
cd "$(dirname "$0")/.."
echo "$(date): 恢复图片下载..." >> image-download.log
nohup node scripts/generate-images.js >> image-download.log 2>&1 &
echo "下载进程已启动，PID: $!"
