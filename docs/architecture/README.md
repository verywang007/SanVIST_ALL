# 架构

- apps/app、pc、admin：保留各自锁文件、UI、CSS 与 HashRouter；5181/5182/5183 三个 origin 隔离。
- apps/portal：5180 控制台；同屏、场景管理、版本比较；新增业务中心由独立 iframe 承载，不替换原页面。
- packages/business/core.mjs：数据库事务、业务规则、租户/设备范围、场景时钟与快照。
- packages/models：公共类型；packages/api：异步客户端；packages/store：SSE 订阅；packages/scenarios：预设场景。
- services/mock-server：HTTP、SSE、旧模型适配、CORS 与固定静态资源路由。
- 各端 src/main.tsx：先初始化业务上下文，再动态加载 src/render.tsx，保证同步旧 service 读到正确场景。
- 各端 src/unified/shared.ts：兼容原同步签名、缓存与 revision、同步本地写入、深集合代理。同步 XHR 只用于旧原型兼容，数据量大时会短暂阻塞界面；后续新模块优先使用异步 API。

控制台切换保留已创建 iframe 的路由。远端变更触发原页面刷新，用户正在输入时延后。跨端同步不是原项目目录间的文件同步。

不接生产环境。SQLite 运行库与 JSON 快照不提交 Git。旧仓库与原历史留存，单仓库采用可追溯的迁移基线和后续提交。
