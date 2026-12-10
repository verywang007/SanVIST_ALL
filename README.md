# SanVIST 原型工作台

三端为独立项目，保留在本仓库维护。Node.js 24、npm。

| 目录 | 页面地址 | 独立数据服务 |
| --- | --- | --- |
| `apps/app` | http://127.0.0.1:5181 | 5191 |
| `apps/pc` | http://127.0.0.1:5182 | 5192 |
| `apps/admin` | http://127.0.0.1:5183 | 5193 |
| `apps/portal` | http://127.0.0.1:5180 | 无业务数据 |

## 启动

根目录 `npm run dev` 同时启动三端和统一工作台，打开 http://127.0.0.1:5180 ，默认三端同屏，可切换单端、场景目录或独立窗口。Ctrl+C 停止全部服务。

单端：进入 `apps/app`、`apps/pc` 或 `apps/admin` 执行 `npm run dev`。也可在根目录执行 `npm run dev:app` / `dev:pc` / `dev:admin`。单端启动不需要工作台或其他端。

各端 `src/`、依赖、构建、`mock/` 服务与种子数据独立。数据库保存在各端 `mock/data/runtime/prototype.sqlite`，场景快照保存在各端 `mock/data/snapshots/`，均不提交 Git。初次启动使用内置种子；旧共享数据库 `data/runtime/prototype.sqlite` 保留，不自动迁入，避免将历史联动状态带入独立原型。

账号、租户、审批、消息、模拟时间和修改操作仅作用于当前端。工作台只展示 iframe 与导航，不提供全局共享业务、统一数据重置或事件广播。原共享业务演示页复制到各端本地服务，保留原功能入口。

根目录 `packages/`、`services/` 与公共回归保留作历史基线，三端运行不依赖它们。后续按端修改与检查；跨端修改运行 `npm test` 及受影响端构建。首次安装进入目标端运行 `npm ci`，或根目录 `npm run setup` 安装全部三端依赖。
