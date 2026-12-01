# SanVIST · MySANY Unified

唯一维护目录：`/Users/very/Documents/工作/SanVIST`。三个原项目保持不变。

## 启动

要求 Node.js 24（使用内置 SQLite），npm。

```sh
cd /Users/very/Documents/工作/SanVIST
npm run dev
```

控制台：http://127.0.0.1:5180 。APP / PC / 后管分别为 5181 / 5182 / 5183。Ctrl+C 同时停止服务。端口冲突会报错并停止，不自动切换端口。

各端保留自己的 package.json 和锁文件，依赖独立安装。首次交付已复制本机可用依赖，删除依赖后在对应 apps 子目录运行 `npm ci`。根目录不使用依赖提升，避免迁移引入版本变化。

## 当前交付范围

- 三端源码、资源、文档、原有设计规范迁移，保留独立构建。
- 控制台支持端切换、独立打开、同屏与隐藏，切换保留 iframe 状态。
- 联调沙盒通过真实本地 API、SQLite、SSE 验证绑定申请、角色权限、租户隔离、撤销与审核冲突、持久化和重置。
- **沙盒尚未接入三端原业务页面。** 租户/角色选择只影响沙盒。原有页面的 mock/localStorage 仍保留，不能将沙盒联动等同于原页面业务互通。
- 时间快进、场景快照、完整公共业务中心及原型版本对比未实现。

## 检查

`npm run build`、`npm run typecheck`、`npm run lint` 依次覆盖三端，`npm test` 检查公共规则。也可进入单端执行对应命令。
SQLite 运行数据在 data/runtime，已排除 Git。重置仅清除沙盒数据。
迁移清单见 docs/migration/baseline.json，包含源 Git 提交、未提交文件状态、文件哈希及排除项。
