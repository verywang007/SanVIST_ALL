# PC 客户门户独立原型

React 18、TypeScript、Ant Design 5、Vite、Hash 路由。页面与数据独立维护，不与其他端同步。

## 运行与检查

需要 Node.js 24，在本目录执行：

```sh
npm ci             # 首次安装
npm run dev        # 页面 5182，本端数据服务 5192
npm run build      # 构建
npm run typecheck  # 类型检查
npm run lint       # 静态检查
```

访问 http://127.0.0.1:5182 。根目录执行 `npm run dev` 可通过统一工作台同时展示三端。

## 数据与文件定位

页面在 `src/pages/`，页面通过 `src/services/` 访问数据；`src/mock/` 是前端样本，`mock/` 是本端服务、业务校验与种子数据。

业务数据持久化在 `mock/data/runtime/prototype.sqlite`，快照在 `mock/data/snapshots/`；外观偏好等仍使用浏览器 localStorage。清空 localStorage 不会清除数据库。运行数据、`node_modules/`、`dist/` 不作为日常源码搜索范围。

按需求只读取相关页面和规格。通用约定见 [docs/CONVENTIONS.md](docs/CONVENTIONS.md)。

## 构建预览

`dist/index.html` 支持单文件静态展示；需要登录、保存和数据导出等交互时，应通过 `npm run dev` 启动本端服务。

## 页面清单

| 模块 | 页面 | 路由 | 页面规格 / 文档 |
|---|---|---|---|
| — | 登录-注销中（登录后提示注销冷静期） | `#/login-cancelling` | [登录](docs/page-specs/登录.md) |
| — | 登录 | `#/login` | [登录](docs/page-specs/登录.md) |
| — | Cookies 同意（首次进入由路由守卫触发） | `#/cookies-consent` | [Cookies 同意页](docs/page-specs/公共-Cookies同意页.md) |
| 工作台 | 工作台 | `#/workbench` | [工作台](docs/page-specs/工作台.md) |
| 工作台 | 协议变更（演示：进入即弹出更新提示） | `#/policy-update` | [协议变更](docs/page-specs/协议变更.md) |
| 工作台 | 吊装规划（入口：工作台快速链接） | `#/lift-planning` | [吊装规划](docs/page-specs/吊装规划.md)、[PRD](docs/requirements/吊装规划-PRD.md) |
| 企业服务 | 租户管理 | `#/enterprise/tenant` | [租户管理](docs/page-specs/企业服务-租户管理.md) |
| 企业服务 | 个人中心 | `#/enterprise/profile` | [个人中心](docs/page-specs/企业服务-个人中心.md) |
| 企业服务 | 组织管理 | `#/enterprise/organization` | [组织管理](docs/page-specs/企业服务-组织管理.md)、[设备分配 PRD](docs/requirements/设备分配与导入-PRD.md) |
| 企业服务 | 用户管理 | `#/enterprise/user` | [用户管理](docs/page-specs/企业服务-用户管理.md)、[设备分配 PRD](docs/requirements/设备分配与导入-PRD.md) |
| 企业服务 | 角色管理 | `#/enterprise/role` | [角色管理](docs/page-specs/企业服务-角色管理.md) |
| 企业服务 | 自助服务 | `#/enterprise/self-service` | |

公共部分：顶栏（场景目录 / 消息 / 语言 / 租户 / 用户下拉）、侧栏（折叠态浮层子菜单）、设置弹窗、Cookies 同意页、Cookies 偏好中心，见 [外壳与菜单](docs/page-specs/公共-外壳与菜单.md)、[设置弹窗](docs/page-specs/公共-设置弹窗.md)、[Cookies 偏好中心](docs/page-specs/公共-Cookies偏好中心.md)。

**Cookies 同意**（`#/cookies-consent`）：未做出过 Cookie 选择时，访问 `/login` 或任意业务页面都会被路由守卫重定向到这里（`?redirect=` 记录原路径），选择完成后自动返回。页面完整显示登录窗口（与登录页一致），底部叠加同款同意横幅；**完成选择前登录窗口不可操作**。选择结果记在 `ms_cookie_consent`，偏好写在 `ms_settings`；登录后如需修改，走「设置」弹窗 → Cookies 设置。

**场景目录**（`#/scenes`）：顶栏 logo 右侧的九宫格按钮进入，把菜单树里全部页面（含未实现的「建设中」占位）与独立入口（登录 / Cookies 同意 / 协议更新提示 / 吊装激活）平铺成卡片，点击直达，方便评审时逐个查看。

其余菜单保留在侧栏中，点击后显示占位页。

## 目录与规范

目录结构、新增页面的步骤、通用组件和编码约定见 [docs/CONVENTIONS.md](docs/CONVENTIONS.md)。

页面规格（[docs/page-specs/](docs/page-specs/)）是从旧版 HTML 原型逐页提取的，记录了字段、文案、交互规则和原型缺陷，是迁移的验收依据。


## 对接真实接口

页面只调用 `src/services/**` 导出的函数，函数签名就是接口契约。对接时把函数体里的 mock 逻辑换成真实请求即可，页面代码无需改动。
