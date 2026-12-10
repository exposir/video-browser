module: src/injected/
level: L2
parent: ../AGENTS.md
members:
  fmp4-muxer.js: ISO BMFF 流式盒体解析、单轨 mfhd 重编号与双轨 fMP4 混流引擎，挂载 window.__VB_FMP4__
  webm-parser.js: WebM/EBML 流式 Cluster 重组、Segment 未知长度补丁与时间码去重引擎，挂载 window.__VB_WEBM__
  track-buffer.js: 统一轨道缓冲与表示层隔离引擎，适配 fMP4/WebM 流式解析器，挂载 window.__VB_TRACK__
  range-downloader.js: 字节区间去重缓存 RangeBuffer 与缺失区间并发拉取器，挂载 window.__VB_RANGE__
  range-interceptor.js: fetch/XHR 被动区间监听、0ms 内存回灌与流匹配器，挂载 window.__VB_RANGE_HOOK__
  session-exporter.js: 单/双轨 Blob 导出、Range 加速保存与离线下载编排器，挂载 window.__VB_EXPORTER__
  mse-hook.js: MAIN 世界薄入口，挂钩 MediaSource/SourceBuffer/URL/EME 并驱动会话生命周期与桥接通信
protocol: "[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md"
