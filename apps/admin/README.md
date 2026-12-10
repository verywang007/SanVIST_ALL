# ADMIN 后管独立原型

React 18、TypeScript、Ant Design 5、Vite、Hash 路由。页面与数据独立维护，不与其他端同步。

## 运行与检查

需要 Node.js 24，在本目录执行：

```sh
npm ci             # 首次安装
npm run dev        # 页面 5183，本端数据服务 5193
npm run build      # 构建
npm run typecheck  # 类型检查
npm run lint       # 静态检查
```

访问 http://127.0.0.1:5183 。根目录执行 `npm run dev` 可通过统一工作台同时展示三端。

## 数据与文件定位

页面在 `src/pages/`，页面通过 `src/services/` 访问数据；`src/mock/` 是前端样本，`mock/` 是本端服务、业务校验与种子数据。

业务数据持久化在 `mock/data/runtime/prototype.sqlite`，快照在 `mock/data/snapshots/`；外观偏好等仍使用浏览器 localStorage。清空 localStorage 不会清除数据库。运行数据、`node_modules/`、`dist/` 不作为日常源码搜索范围。

按需求只读取相关页面和规格。通用约定见 [docs/CONVENTIONS.md](docs/CONVENTIONS.md)。


## 页面清单

| 模块 | 页面 | 路由 | 相关文档 |
|---|---|---|---|
| 客户分析 | 月活跃用户 | `#/customer-analysis/mau` | |
| 客户分析 | 用户留存率 | `#/customer-analysis/retention` | |
| 客户管理 | 账户管理 | `#/customer/account` | |
| 客户管理 | 注销申请管理 | `#/customer/cancel-apply` | [账户注销方案](docs/客户管理-账户注销-方案.md) |
| 客户管理 | 隐私授权记录 | `#/customer/privacy-auth` | |
| 客户管理 | 客户分析 | `#/customer/analysis` | |
| 客户管理 | 异常申诉 | `#/customer/appeal` | |
| 客户管理 | 租户审核 | `#/customer/tenant-audit` | |
| 客户管理 | 设备管理员配置 | `#/customer/device-admin` | |
| 客户管理 | 组织管理 | `#/customer/organization` | |
| 客户管理 | 直接创建租户 | `#/customer/tenant-create` | |
| 客户管理 | 客户认证使用 | `#/customer/certification` | |
| 通用配置 | 隐私/服务协议管理 | `#/general-config/agreement` | [协议管理方案](docs/通用配置-隐私服务协议管理-方案.md) |
| 通用配置 | 公告 | `#/general-config/announcement` | [公告 PRD](docs/通用配置-公告-PRD.md) |

其余菜单保留在侧栏中，点击后显示「建设中」。

**场景目录**：打开 `http://127.0.0.1:5183/#/directory`（工作台右上角也有入口），可以按「功能」或「角色」分组查看全部页面，点击卡片直达。分类在 `src/config/directory.ts` 中维护。

## 目录与规范

想改某个菜单页面时，先看 [CLAUDE.md](CLAUDE.md)：里面有菜单到目录的对照表，以及查询条件、表格列、按钮、弹窗等常见修改的做法。新增复杂页面时，按 [docs/templates/NEW-PAGE-TEMPLATE.md](docs/templates/NEW-PAGE-TEMPLATE.md) 填写需求。

目录结构、新增页面的步骤、通用组件和编码约定见 [docs/CONVENTIONS.md](docs/CONVENTIONS.md)。

各页面的原型规格（字段、交互规则、已修正的原型缺陷）见 [docs/page-specs/](docs/page-specs/)。

## 对接真实接口

页面只调用 `src/services/**` 导出的函数，函数签名就是接口契约（入参为查询条件 + 分页，出参为 `{ list, total }`）。对接时把函数体里的 mock 逻辑换成真实请求即可，页面代码无需改动。
