module: src/popup/
level: L2
parent: ../AGENTS.md
members:
  popup.html: 扩展工具栏弹窗宿主文档，挂载 #app 容器并加载 popup.css 与 popup.js
  popup.css: 构建阶段由 src/ui/styles/popup.css 同步生成的弹窗样式产物
  popup.js: esbuild 由 src/ui/popup-entry.jsx 编译生成的 IIFE 弹窗运行产物
protocol: "[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md"
