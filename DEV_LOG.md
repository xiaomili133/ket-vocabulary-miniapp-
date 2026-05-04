## 2026-05-04

### 已完成

- 统一搜索 + 添加流程（本地词库优先，词典 API 兜底）
- 自动释义功能（bindinput + debounce 800ms）
- 最少3字符限制，减少无效请求
- 添加单词流程（加入词库 → 可选加入今日必背）
- 词典 API 缓存层（dictionary.js）
- 修复 data 文件未打包问题（移除 packOptions.ignore 中的 data）

### 当前状态

- 主流程已打通（working version）
- 可正常添加单词并加入今日必背
- 自动释义稳定工作

### 已知问题

- 查询不存在单词时产生大量 404（console 噪音）
- 404 被当作 error 处理（需要区分业务失败 vs 系统错误）
- 部分错误词被缓存（需优化缓存策略）

### 下一步优化

- 将 404 视为正常业务结果（not_found 状态）
- 仅缓存成功的查询结果
- 优化 UI 状态（loading / success / not_found / error）
- 优化“搜索即添加”的整体交互体验