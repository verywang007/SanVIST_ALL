import { adminProfileAt } from '@/mock/system/profiles';
import { profiles, profileAt, fullPhone } from './profiles';
import { PRIVACY_WORKFLOWS } from '@/config/privacyWorkflows';
const pick = (values: string[], i: number) => values[i % values.length];
export function workflowSamples(path: string, fields: string[]) {
  const config = PRIVACY_WORKFLOWS.find((c) => c.path === path);
  return profiles.map((_, i) => {
    const p = profileAt(i);
    const status = pick(
      config?.kind === '订单'
        ? ['待发货', '已发货', '已完成']
        : config?.kind === '配置' || config?.kind === '链接'
          ? ['启用', '启用', '停用']
          : config?.kind === '消息' || path.endsWith('/40')
            ? ['发送成功', '发送成功', '发送失败']
            : config?.kind === '审核'
              ? ['待审核', '已通过', '已驳回']
              : ['待处理', '处理中', '已完成'],
      i,
    );
    const time = `2026-11-${String(24 - i).padStart(2, '0')} ${String(9 + (i % 8)).padStart(2, '0')}:${String((i * 5) % 60).padStart(2, '0')}:00`;
    const values: Record<string, string> = {
      客户名称: p.company,
      租户名称: p.company,
      姓名: p.name,
      用户姓名: p.name,
      用户名称: p.name,
      联系人姓名: p.name,
      买家用户姓名: p.name,
      留言人姓名: p.name,
      操作人: adminProfileAt(i % 3).name,
      用户名: p.login,
      登录名: p.login,
      用户账号: p.login,
      生日: p.birthday,
      员工姓名: adminProfileAt(i).name,
      员工编码: adminProfileAt(i).employeeCode,
      收件人账户: p.login,
      昵称: p.nickname,
      用户昵称: p.nickname,
      性别: p.gender,
      国家: p.country,
      邮箱: p.email,
      联系人邮箱: p.email,
      发送人邮箱: p.email,
      收件人邮箱: p.email,
      收件地址: p.email,
      手机号码: fullPhone(p),
      手机号: fullPhone(p),
      联系电话: fullPhone(p),
      电话: fullPhone(p),
      联系方式: fullPhone(p),
      联系人手机号: fullPhone(p),
      管理员手机号: fullPhone(p),
      发送人手机号: fullPhone(p),
      留言人电话: fullPhone(p),
      收货地址: p.address,
      企业地址: p.address,
      地址: p.address,
      网点地址: p.address,
      设备编码: `SY${pick(['215', '365', '550'], i)}C${String(26011001 + i)}`,
      设备型号: pick(['SY215C', 'SY365H', 'STC550T'], i),
      订单编号: `ORD202611${String(240001 + i)}`,
      工单编号: `SR202611${String(240001 + i)}`,
      服务单号: `SR202611${String(240001 + i)}`,
      询价单号: `INQ202611${240001 + i}`,
      交付单号: `DEL202611${240001 + i}`,
      批次号: `BATCH202611${240001 + i}`,
      操作类型: pick(['客户认证', '取消认证', '修改认证信息'], i),
      审核范围: pick(['挖掘机械', '起重机械', '混凝土机械'], i),
      用户类型: pick(['企业客户', '代理商', '个人客户'], i),
      角色名称: pick(['企业管理员', '设备管理员', '机手'], i),
      转化环节: pick(['注册', '认证', '绑定设备'], i),
      状态: status,
      处理状态: status,
      发送状态: status,
      失败原因: status === '发送失败' ? '收件服务器连接超时' : '—',
      反馈内容: pick(
        [
          '设备绑定后未展示最新工况，请协助查看。',
          '希望可以按项目导出设备清单。',
          '更换手机号后，如何更新账号联系方式？',
        ],
        i,
      ),
      异常描述: pick(
        ['运行工时与设备仪表显示不一致。', '最近一次定位未更新。', '燃油数据暂未同步。'],
        i,
      ),
      询价内容: pick(
        [
          '咨询SY215C机油滤芯价格及库存。',
          '需要空气滤芯两件，请提供报价及交货周期。',
          '咨询液压油滤芯适配型号和采购方式。',
        ],
        i,
      ),
      问题描述: '设备启动后出现液压报警，请安排服务工程师检查。',
      留言内容: '计划安排设备保养，请联系确认服务时间。',
      评价内容: pick(
        ['响应及时，问题已解决。', '工程师讲解清楚，服务满意。', '希望进一步缩短配件配送时间。'],
        i,
      ),
      评分: String(
        config?.name.includes('NPS') ? pick(['10', '9', '7', '6'], i) : pick(['5', '4', '3'], i),
      ),
      内容标题: pick(['项目施工日记', '设备日常保养分享', '工地上的三一伙伴'], i),
      内容: '完成设备日常检查，记录本周施工和保养情况。',
      官方账号: `sany_ops_${String(i + 1).padStart(2, '0')}`,
      消息标题: '设备保养提醒',
      消息内容: '您关注的设备即将达到保养周期，请及时安排保养。',
      活动名称: pick(['机友体验日', '设备保养课堂', '邀请好友领礼包'], i),
      渠道名称: pick(['APP首页', '微信公众号', '线下活动二维码'], i),
      问卷名称: 'MySANY使用体验调研',
      填写内容: '设备查询方便，希望增加项目维度的统计。',
      商品名称: pick(['保温杯', '工装背包', '设备模型'], i),
      配件名称: pick(['机油滤芯', '空气滤芯', '液压油滤芯'], i),
      数量: String((i % 3) + 1),
      金额: pick(['100.00', '200.00', '500.00'], i),
      代金券名称: '设备保养优惠券',
      发放数量: String(20 + i * 3),
      使用数量: String(8 + i),
      邀请人数: String(i % 6),
      活跃次数: String(3 + i * 2),
      发布数: String(2 + i),
      评论数: String(6 + i * 3),
      点赞数: String(12 + i * 7),
      网点名称: `${p.country}设备服务站（模拟）`,
      中心仓名称: `${p.country}配件中心仓（模拟）`,
      SMTP服务器: 'smtp.example.com',
      端口: '465',
      系统邮箱账户: `notifications.${i + 1}@example.com`,
      发件人名称: 'MySANY服务通知',
      配置名称: `机群通知邮件配置-${i + 1}`,
      系统编码: `CRM_${String(i + 1).padStart(3, '0')}`,
      接口地址: 'https://api.example.com/crm',
      名称: pick(['设备服务入口', '客户帮助中心', '保养指南'], i),
      链接地址: `https://www.example.com/help/${i + 1}`,
      可见范围: p.name,
      排序: String(i + 1),
    };
    return {
      id: p.id,
      values: Object.fromEntries(
        fields.map((f) => [
          f,
          values[f] ?? (/时间/.test(f) ? time : /日期/.test(f) ? time.slice(0, 10) : '—'),
        ]),
      ),
      records: [] as string[],
    };
  });
}
