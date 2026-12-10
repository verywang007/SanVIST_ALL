# SanVIST 统一工作台开发规范
先读 apps/pc/docs/sanvist-product-memory.md。按任务只读取和修改相关端，禁止无关重构。
- APP: apps/app，遵循其 AGENTS.md、CLAUDE.md 和设计规格。
- PC: apps/pc，遵循其 AGENTS.md 和页面规格。
- 后管: apps/admin，遵循其 AGENTS.md、CLAUDE.md 和 docs/CONVENTIONS.md。
- 控制台: apps/portal，不改动三端内部设计。
- 跨端: packages、services 及明确受影响端。三端不共享状态；各端业务变化由各自 mock 服务校验并记录日志。
三端 UI、依赖、CSS 和路由保持隔离，不强制共用组件。默认只连接本地模拟环境。
只改一个端时只运行该端检查。跨端修改运行 npm test 及受影响端构建。
原项目只作迁移基线，后续唯一维护入口是本目录。不得建立指向旧源码或依赖的软链接。

三端独立：apps/app、apps/pc、apps/admin 均可 npm run dev 单独启动，各自 mock/ 内维护服务与数据。公共台仅导航与同屏展示；禁止重新建立跨端数据或事件联动。根 packages/services 仅保留历史基线，单端任务不读取。
