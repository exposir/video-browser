module: scripts/
level: L2
parent: ../AGENTS.md
members:
  build-ui.mjs: esbuild 前端打包脚本，构建悬浮面板与弹窗运行产物
  build-zip.mjs: 商店发布压缩包构建脚本，打包 manifest.json、icons 与 src
  check-gates.mjs: 自动化架构与 GEB 门禁校验脚本，检查 800 行红线、L3 契约头、L2 成员同构与 Manifest 清单
protocol: "[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md"
