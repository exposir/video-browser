module: src/ui/
level: L2
parent: ../AGENTS.md
members:
  store.js: 基于 @preact/signals 的细粒度响应式会话与配置状态库
  floating-panel-entry.jsx: 顶层帧 Shadow DOM 悬浮面板挂载入口，暴露 window.__VB_PANEL__
  popup-entry.jsx: 工具栏弹窗挂载入口，轮询当前标签页会话与离线任务队列
  components/: 悬浮面板与弹窗复用的 Preact UI 组件目录
  utils/: 媒体体积、时长与轨道元信息格式化工具目录
  styles/: 悬浮面板与弹窗 CSS 样式源码目录
protocol: "[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md"
