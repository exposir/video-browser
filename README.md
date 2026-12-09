# Video Browser

Chrome 浏览器扩展（Manifest V3）：在观看视频时直接从浏览器播放管线捕获非 DRM 视频流（**单源零重复请求**），并在缓存完成或播放结束时自动保存到本地。

## 核心原理

- **单源零额外带宽**：在页面 `MAIN` 世界于 `document_start` 阶段挂载 `MediaSource` / `SourceBuffer.appendBuffer` 钩子，直接旁路复制浏览器正在解码播放的媒体分片，不额外发起第二次拉流请求。
- **自动去重与 fMP4 单文件混流**：内置纯 JS ISO BMFF（fMP4）解析器与混流器，按 `tfdt` 解码时间自动去重（拖拽进度条不会重复拼片），并把分离的视频轨与音频轨（如 DASH 双轨流）自动合并为单个 `.mp4` 文件；对于 WebM 等非 fMP4 容器自动回退为独立轨道保存。
- **直链 `<video src>` 兜底**：对未使用 MSE 的普通 HTML5 视频，优先尝试 `cache: 'force-cache'` 复用浏览器本地缓存，跨域受限时回退至 `chrome.downloads`。
- **自动触发与手动导出**：视频缓冲覆盖完整时长或播放结束（`ended` / `endOfStream`）时自动保存，也可随时点击扩展图标中的「立即保存」导出当前已缓冲内容。
- **DRM 边界**：自动检测 EME / `mediaKeys` / `encrypted` 事件，遇到 DRM 加密受保护的视频流会立即跳过并释放缓冲，不绕过任何 DRM 保护机制。

## 安装到 Chrome

1. 打开 Chrome 地址栏输入 `chrome://extensions/`
2. 打开右上角的 **开发者模式（Developer mode）**
3. 点击 **加载已解压的扩展程序（Load unpacked）**
4. 选择本仓库目录：`/Users/expo/ai-home/repos/video-browser`
5. 刷新已打开的视频页面即可开始工作（工具栏图标角标会显示已捕获的视频数量，自动保存完成后显示绿色 `✓`）

## 目录结构

- `manifest.json` — Chrome MV3 清单（`MAIN` + `ISOLATED` 双内容脚本 + Service Worker）
- `src/injected/fmp4-muxer.js` — 纯 JS fMP4 盒模型解析、`tfdt` 去重与音视频混流器
- `src/injected/mse-hook.js` — `MediaSource` / `SourceBuffer` / `<video>` 单源捕获与 DRM 检测
- `src/content/bridge.js` — `ISOLATED` 世界设置同步与消息中继
- `src/background/service-worker.js` — 多标签页/多 iframe 状态汇总、角标更新与直链下载
- `src/popup/` — 扩展弹窗控制面板
- `tests/fmp4-muxer.test.mjs` — fMP4 混流器单元测试

## 运行测试

```bash
node --test tests/fmp4-muxer.test.mjs
```
