/** 场景目录的功能分组（顺序即目录中的默认顺序）。单独成文件，避免 routes ↔ 目录页循环引用 */
export const ROUTE_GROUPS = ['登录与首页', '我的与设置', '隐私与协议', '授权弹窗', '账号注销', '设备与审核'] as const;
export type RouteGroup = (typeof ROUTE_GROUPS)[number];
