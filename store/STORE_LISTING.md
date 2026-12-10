# Chrome Web Store 上架清单（Video Browser v1.0.0）

## 1. 基础信息
- **扩展名称**：Video Browser
- **版本号**：`1.0.0`
- **发布包**：`dist/video-browser-v1.0.0.zip`
- **类别**：效率工具（Productivity）
- **隐私政策**：`PRIVACY.md`（零数据采集、零远端遥测、全部媒体缓冲与封装在本地浏览器内存完成）

## 2. 商店简介（通用合规文案）
**一句话摘要**：
单源零重复请求捕获网页正在播放的非 DRM HTML5/MSE 视频，支持一键保存、Range 加速与后台离线保存。

**详细描述**：
Video Browser 是一款面向标准 HTML5 `<video>` 与 MediaSource (MSE) 播放器的轻量级本地视频保存扩展：
- **单源零重复流量**：直接复用浏览器播放缓冲区，避免二次全量抓取，不增加带宽负担。
- **音视频自动封装**：纯前端 ISO BMFF (fMP4) 混流与 WebM/EBML 流式重组，自动处理 Seek 去重与分片拼接，导出标准可播放媒体文件。
- **Range 加速与后台离线保存**：支持标准 HTTP Range / Query Range 流并发补全与 0ms 内存回灌，并提供后台离线保存队列。
- **严格跳过 DRM**：自动检测 EME / `mediaKeys` 加密流并立即中止捕获、清空缓冲，不触碰任何受版权保护的加密媒体。
- **隐私优先**：无账号体系、无第三方分析、无任何数据上传，一切操作仅在本地完成。

## 3. 权限用途说明（Single Purpose & Permissions Justification）
- **`downloads`**：将用户主动触发导出的本地 Blob 或媒体流保存至浏览器的下载目录。
- **`storage`**：在本地 `chrome.storage.local` 持久化用户界面偏好（悬浮面板位置、默认行为与内存上限）。
- **`tabs`**：汇总同一标签页内多 `iframe` 帧的媒体会话状态，并在用户主动点击「离线保存」时管理后台静音标签页并在保存完成后自动关闭。
- **`<all_urls>` Content Scripts**：允许用户在任意包含标准 HTML5/MSE 播放器的网页上按需启用本地捕获与悬浮交互面板。

## 4. 上架素材检查项
- [x] `icons/icon16.png`、`icons/icon48.png`、`icons/icon128.png`
- [x] `store/promo-440x280.png`（440x280 小型宣传图）
- [x] `PRIVACY.md`（隐私声明）
- [x] `dist/video-browser-v1.0.0.zip`（最新构建包，已通过 `npm run lint`、`npm test` 与 `npm run test:e2e`）
- [ ] 1280x800 产品截图（1–3 张，由哥在真机实际页面截取后上传至开发者后台）
