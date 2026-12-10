# Video Browser (v1.0.0)

生产级 Chrome / Ego Browser 扩展（Manifest V3）：在观看视频时从浏览器播放管线单源静默捕获非 DRM 视频流（**零重复网络请求**），并通过页面右下角毛玻璃悬浮交互面板由用户按需重命名并保存到本地。

## 核心特性

- **单源零重复请求**：在 `document_start` 阶段于 `MAIN` 世界挂载 `MediaSource` / `SourceBuffer.appendBuffer` 与 `URL.createObjectURL` 钩子，直接复用浏览器播放流，不额外发起第二次拉流请求；普通直链 `<video src>` 优先 `fetch(..., { cache: 'force-cache' })` 复用缓存，跨域受限时回退至 `chrome.downloads`。
- **生产级 fMP4 混流与 ABR 码率切换隔离**：
  - 纯 JS 解析 ISO BMFF（`ftyp`/`moov`/`moof`/`mdat`），按 `tfdt` 去重（拖拽进度条不重复拼片）；
  - 当播放器中途切换清晰度（新 Init 段到来）时自动隔离不同 Representation，导出时选取最完整的清晰度轨道，避免混流损坏；
  - 合并双轨为单个 `.mp4` 时自动重写 `tkhd`/`trex`/`tfhd` 轨道 ID 并重排 `mfhd` 序号（兼容 QuickTime / Safari / VLC / Chrome）；WebM 等非 fMP4 容器自动回退为独立轨道保存。
- **优雅的悬浮交互面板（默认手动保存，不无脑下载）**：
  - **Shadow DOM** 完全隔离宿主页面样式，支持跨 `iframe` 视频统一汇总；
  - 支持**拖拽定位并记忆位置**、**全屏播放自动隐藏与退出恢复**、**内联编辑保存文件名**、实时缓冲进度与 Toast 提示、`Esc` 快捷收起；
  - 如需自动下载，可在面板底部或工具栏弹窗中手动开启「缓存完自动下载」。
- **内存上限保护**：单标签页可配置内存预算（默认 `无限制`，支持 `512 MB / 1 GB / 2 GB / 4 GB`），超限时先按 LRU 回收旧会话，必要时优雅停止继续缓冲而不拖垮标签页。
- **DRM 安全边界**：自动检测 EME / `mediaKeys` / `encrypted` 事件，遇到 DRM 加密受保护视频流立即清空缓冲并跳过，不绕过任何 DRM 保护。

## 安装到 Chrome / Ego Browser

1. 地址栏打开 `chrome://extensions/`
2. 打开右上角 **开发者模式**
3. 点击 **加载已解压的扩展程序（或加载未打包的扩展程序）**，选择本目录 `/Users/expo/ai-home/repos/video-browser`
4. 刷新视频页面即可使用；也可运行 `npm run build` 生成 `dist/video-browser-v1.0.0.zip` 发布包。

## 开发与验证命令

```bash
npm run lint      # 全量 JS 语法与 manifest.json 校验
npm test          # 单元、集成与真实 ffmpeg/ffprobe 混流测试
npm run test:e2e  # 真实 Ego Browser 端到端交互与单源计数验证
npm run build     # 打包 dist/video-browser-v1.0.0.zip
```
