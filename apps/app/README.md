# MySANY APP 独立原型

产品经理交互原型：React 18、TypeScript、Vite、Hash 路由，桌面以 414×896 手机尺寸展示，窄屏自适应。

## 运行与检查

需要 Node.js 24。在本目录运行：

```sh
npm ci             # 首次安装
npm run dev        # 页面 5181，本端数据服务 5191
npm run build      # 类型检查和构建
npm run lint       # 静态检查
```

访问 http://127.0.0.1:5181 ，首页是场景目录。根目录执行 `npm run dev` 可通过统一工作台同时展示三端。APP 数据与 PC、后管独立。

`npm run preview` 只预览构建后的前端，业务保存仍需本端数据服务。构建产物需通过 HTTP 访问。

## 文件定位

| 内容 | 位置 |
| --- | --- |
| 页面与页面私有样式 | `src/pages/` |
| 路由、分组、演示场景 | `src/router/` |
| 设备外框、弹层、Toast 等 | `src/components/` |
| 注销和登录分支规则 | `src/flows/` |
| 前端模拟记录与静态数据 | `src/mock/`、`src/data/` |
| 存储键名与读写入口 | `src/services/storage.ts` |
| 全局样式与设计变量 | `src/styles/` |
| 本端接口服务 | `mock/services/mock-server/server.mjs` |
| 本端业务校验、导出与演示场景 | `mock/packages/` |
| 本端种子数据 | `mock/data/seeds/original.json` |
| 本端数据库与快照（不提交） | `mock/data/runtime/`、`mock/data/snapshots/` |

按页面查文件、常见修改和新增页面步骤见 [CLAUDE.md](CLAUDE.md)。具体需求按需查阅 `docs/`，不默认通读完整产品原文。

页面保持局部样式隔离；只改需求涉及的页面，不格式化整个项目。单端修改只运行 APP 检查。`node_modules/`、`dist/` 和运行数据是依赖或生成文件，不作为日常源码搜索范围。
