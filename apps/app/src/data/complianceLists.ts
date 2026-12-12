import type { LegalDoc } from './legal';

// 来源：用户提供的第三方SDK列表.xlsx、Cookies列表.docx；仅用于清单披露。
export const SDK_LIST_DOC: LegalDoc = {
  "title": "SDK列表",
  "sections": [
    [
      "FaceBook",
      "公司名称：Meta\n接入目的：创建账户\n收集个人信息字段：设备信息（设备型号、操作系统版本、屏幕分辨率）、设备标识符（广告ID/IDFA、Android ID、IMEI等）、网络信息（IP地址、运营商）、位置信息（粗略位置）、应用使用信息（应用内事件、行为数据）、账户信息（用户注册/登录时提交的姓名、邮箱等）\n隐私政策链接：https://www.facebook.com/privacy/policy/"
    ],
    [
      "微信",
      "公司名称：腾讯\n接入目的：创建账户\n收集个人信息字段：设备信息（设备型号、操作系统版本）、设备标识符（Android ID、OAID/IDFA）、网络信息（IP地址）、微信开放数据（用户授权后的OpenID/UnionID、昵称、头像、性别、地区）\n隐私政策链接：https://www.wechat.com/en/privacy_policy.html"
    ],
    [
      "Google",
      "公司名称：Google\n接入目的：创建账户\n收集个人信息字段：账户信息（Google账号ID、姓名、邮箱、头像）、设备信息（设备型号、系统版本）、设备标识符（Android ID、广告ID）、网络信息（IP地址）\n隐私政策链接：https://policies.google.com/privacy"
    ],
    [
      "Apple",
      "公司名称：Apple\n接入目的：创建账户\n收集个人信息字段：账户信息（Apple ID标识符、姓名、邮箱，取决于用户是否隐藏邮箱）、设备信息（系统版本）、设备标识符（设备标识）\n隐私政策链接：https://www.apple.com/legal/privacy/"
    ],
    [
      "高德",
      "公司名称：高德\n接入目的：获取用户定位、设备定位及设备轨迹\n收集个人信息字段：位置信息（经纬度、精确位置、轨迹）、设备信息（设备型号、系统版本、屏幕分辨率）、设备标识信息（IMEI、Android ID、OAID/IDFA）、网络信息（IP地址、运营商、Wi-Fi信息（SSID/BSSID）、蓝牙信息）、传感器信息（加速度、陀螺仪，用于定位）\n隐私政策链接：https://lbs.amap.com/pages/privacy/"
    ],
    [
      "Google Map",
      "公司名称：Google\n接入目的：获取用户定位、设备定位及设备轨迹\n收集个人信息字段：位置信息（经纬度、精确位置）、设备信息（设备型号、系统版本）、网络信息（IP地址）、应用使用信息（地图API调用记录）\n隐私政策链接：https://policies.google.com/privacy"
    ],
    [
      "统计分析(fireBase)",
      "公司名称：Google\n接入目的：分析用户在应用的的旅程\n收集个人信息字段：设备信息（设备型号、系统版本、语言、屏幕分辨率）、设备标识符（Android ID、广告ID、应用实例ID/APPInstanceId）、网络信息（IP地址）、应用使用数据（页面浏览、事件、会话时长、崩溃日志、性能数据）、粗略位置（国家/城市，由IP推导）\n隐私政策链接：https://policies.google.com/privacy"
    ],
    [
      "mPaas",
      "公司名称：蚂蚁集团\n接入目的：未提供\n收集个人信息字段：设备信息（设备型号、系统版本）、设备标识信息（IMEI、Android ID、OAID/IDFA）、网络信息（IP地址、网络类型、运营商）、应用信息（应用包名、版本号、应用运行状态）、日志信息（崩溃日志、性能数据）、位置信息（仅开启定位相关组件时收集）\n隐私政策链接：https://render.alipay.com/p/c/180021120000000340/index.html?agreementId=AG01000579"
    ],
    [
      "腾讯云短信和验证码服务",
      "公司名称：腾讯云\n接入目的：登录、修改登录手机时收取验证码\n收集个人信息字段：未提供\n隐私政策链接：https://cloud.tencent.com/document/product/301/11470"
    ],
    [
      "邮箱",
      "公司名称：腾讯云\n接入目的：修改登录邮箱时收取验证码，收取设备运行报表。\n收集个人信息字段：未提供\n隐私政策链接：https://cloud.tencent.com/document/product/301/11470"
    ]
  ]
};

export const COOKIES_LIST_DOC: LegalDoc = {
  "title": "cookies列表",
  "sections": [
    [
      "绝对必要的 Cookie",
      ""
    ],
    [
      "用于登录、鉴权、安全校验和维持已登录会话。认证用途可在同意横幅中按严格必要项披露。",
      ""
    ],
    [
      "access_token",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：登录访问令牌，后续接口鉴权使用"
    ],
    [
      "refresh_token_time",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：上次刷新令牌的时间戳，用于约 30 分钟节流刷新"
    ],
    [
      "su_token",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：用第三方临时 token 换取的 su token"
    ],
    [
      "jwt-token",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：子应用专用 JWT"
    ],
    [
      "rmms-auth",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：主应用认证状态，含 accessToken、refreshToken、permissionMap"
    ],
    [
      "smartunit-andon-auth",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：子应用认证状态，含 accessToken、refreshToken、permissionMap"
    ],
    [
      "pending-change-password",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：待修改密码的半登录态标记"
    ],
    [
      "parts_crm_auth",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：配件 CRM 客户认证（is365、isDit、isAuth、crmCustomerNo）"
    ],
    [
      "userInfo",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前用户信息（userId、tenantId、手机号等）"
    ],
    [
      "userName",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前用户名"
    ],
    [
      "tenantId",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前租户 ID"
    ],
    [
      "companyId",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：请求地址中的公司占位符"
    ],
    [
      "mysanyOrganizationId",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前组织 ID"
    ],
    [
      "mysany-tenant",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前租户对象"
    ],
    [
      "mysany-companyType",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：租户类型"
    ],
    [
      "menu",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：菜单缓存，用于已登录后的导航"
    ],
    [
      "equipment-permission",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：设备子应用权限表"
    ],
    [
      "rent-permission",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：租赁子应用权限表"
    ],
    [
      "andon-permission",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：安灯子应用权限表"
    ],
    [
      "smartunit-enableUnifiedRoles",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：是否启用统一角色"
    ],
    [
      "smart-unit-ssoCode",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：SSO client 标识（当前代码仅读取）"
    ],
    [
      "userCountryApi",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：用户所属国家的业务 API 域名，供路由守卫使用"
    ],
    [
      "userCountryLoginApi",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：用户所属国家的登录 API 域名，供路由守卫使用"
    ],
    [
      "parts_crm_selected",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：当前选中的配件客户号"
    ],
    [
      "logout",
      "主机：本站域名\n持续时间：持久，直至登出或用户清除\n类型：第一方 · localStorage\n说明：跨标签页登出通知"
    ],
    [
      "tenant-switching",
      "主机：本站域名\n持续时间：标签页会话，关闭后清除\n类型：第一方 · sessionStorage\n说明：正在切换租户的标记，用于短时抑制重复跳转"
    ],
    [
      "腾讯云验证码会话 Cookie（名称由 SDK 决定）",
      "主机：turing.captcha.qcloud.com、ssl.captcha.qq.com\n持续时间：会话期\n类型：第三方 · HTTP Cookie\n说明：登录滑块验证码的防刷会话标识。由腾讯云验证码 SDK 写入，业务代码未指定名称。通常可按安全目的披露"
    ],
    [
      "功能 Cookie",
      ""
    ],
    [
      "用于记住语言、主题和界面状态。不用于跨站广告。",
      ""
    ],
    [
      "smartunit-language",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：界面语言"
    ],
    [
      "smartunit-languageList",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：可选语言列表缓存"
    ],
    [
      "smartunit-nationCode",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：登录、注册时使用的国家区号"
    ],
    [
      "themeConfig",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：客户定制主题（标识、背景图）"
    ],
    [
      "rmms-site",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：主应用站点状态（语言、用户信息、主题、租户）"
    ],
    [
      "rmms-app",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：应用列表状态"
    ],
    [
      "rmms-report",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：报表参数"
    ],
    [
      "rmms-machine",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：设备模块状态"
    ],
    [
      "smartunit-andon-site",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：子应用站点配置（语言、主题、时区、筛选）"
    ],
    [
      "smartunit-andon-machine",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：设备列表的展示偏好"
    ],
    [
      "useSearchRecords@{business}",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：各业务的搜索历史。名称中的 business 随业务变化"
    ],
    [
      "tour_guide_shown_{accountId}",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：该账号是否已看过新手引导"
    ],
    [
      "report_guide_pending_{userId}",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：该用户是否仍需展示机群报表引导"
    ],
    [
      "canLinkGoogleMap",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：Google 地图是否可直连的探测结果，用于决定直连或走代理"
    ],
    [
      "canLinkGoogleMapProbeAt",
      "主机：本站域名\n持续时间：持久，直至用户清除\n类型：第一方 · localStorage\n说明：上述探测的时间戳，约 60 秒内不重复探测"
    ],
    [
      "smartunit-login-ui-lang",
      "主机：本站域名\n持续时间：标签页会话，关闭后清除\n类型：第一方 · sessionStorage\n说明：登录页临时选择的语言"
    ],
    [
      "collapsedFlag",
      "主机：本站域名\n持续时间：标签页会话，关闭后清除\n类型：第一方 · sessionStorage\n说明：侧边栏是否折叠"
    ],
    [
      "outfenceActiveKey",
      "主机：本站域名\n持续时间：标签页会话，关闭后清除\n类型：第一方 · sessionStorage\n说明：出围栏列表当前标签"
    ],
    [
      "OutOfFenceMachineList_geofenceStatus",
      "主机：本站域名\n持续时间：标签页会话，关闭后清除\n类型：第一方 · sessionStorage\n说明：出围栏列表的筛选状态"
    ],
    [
      "lang",
      "主机：本站域名\n持续时间：遗留项，当前代码不写入\n类型：第一方 · HTTP Cookie\n说明：旧版界面语言。现已改用 localStorage smartunit-language，代码仅作读取兜底"
    ],
    [
      "性能 Cookie",
      ""
    ],
    [
      "用于统计访问与使用情况。建议默认关闭，用户同意后再初始化 Firebase Analytics。",
      ""
    ],
    [
      "_ga",
      "主机：本站域名\n持续时间：2 年\n类型：第一方 · HTTP Cookie\n说明：Google Analytics 客户端标识。站内读取后作为 device_id，经 Device-Info 请求头随接口上报；数据同时发往 Google（google-analytics.com、googletagmanager.com、firebaseinstallations.googleapis.com）。Measurement ID：G-FG0JXZZZ24"
    ],
    [
      "ga*（如 _ga_FG0JXZZZ24）",
      "主机：本站域名\n持续时间：2 年\n类型：第一方 · HTTP Cookie\n说明：GA4 可能按容器额外写入的同类统计 Cookie，用途与 _ga 相同，建议在同意管理中并入「Google Analytics」一并申报"
    ],
    [
      "定向 Cookie",
      ""
    ],
    [
      "未采集定向或广告类 Cookie。",
      ""
    ]
  ]
};

