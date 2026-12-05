/**
 * Day 4 · 5 行业商用评测标准集（Eval Golden Dataset）
 * 覆盖：学术/政企 SaaS、个人效率软件、实体消费硬件、线下教培机构、B2B 企业服务
 */
export const EVAL_CASES = [
  {
    id: 'case-1-academic-saas',
    industry: '学术 / 政企 SaaS',
    productName: '稿达',
    websiteUrl: 'https://igaoda.cn',
    productDescription:
      '可溯源的 AI 文稿写作平台：引用逐条对应文献原文，统计结果来自真实计算，未通过核验不予交付。提供讲话稿、公文、开题报告、文献综述等严谨文稿支持。',
    targetAudience: '高校研究生与毕业生、科研人员、政企文稿撰写团队',
    goal: 'authority',
    expectedEventKeyword: '考研',
    avoidAngles: ['稿达的基础功能介绍与首页概览'],
  },
  {
    id: 'case-2-efficiency-app',
    industry: '个人效率软件',
    productName: '轻记',
    websiteUrl: 'https://qingji.app',
    productDescription:
      '面向个人与自由职业者的自动记账与年度财务复盘工具。支持微信/支付宝账单结构化导入与语音速记，3 秒完成消费分类；自动生成月度与年度现金流报表，提供预算预警与多人账本协作。',
    targetAudience: '一二线城市职场人、自由职业者与小微创业者',
    goal: 'traffic',
    expectedEventKeyword: '年终',
    avoidAngles: ['日常三秒语音记账基础演示'],
  },
  {
    id: 'case-3-consumer-hardware',
    industry: '实体消费硬件',
    productName: '冰萃 Go',
    websiteUrl: 'https://icebrew.example.com',
    productDescription:
      '内置微压真空萃取舱的便携冷萃咖啡器，将传统 12 小时冷萃时间缩短至 90 秒。整机 360g，Type-C 满电续航 15 杯，双层保冰杯体，适用于办公桌面、差旅与户外场景，单杯自制成本约 3 元。',
    targetAudience: '职场办公人群、高频差旅与户外露营爱好者',
    goal: 'conversion',
    expectedEventKeyword: '双十二',
    avoidAngles: ['露营场景便携外观开箱'],
  },
  {
    id: 'case-4-education-agency',
    industry: '教培 / 备考机构',
    productName: '研途学堂',
    websiteUrl: 'https://yantu.example.com',
    productDescription:
      '专注考研复试与专业课一对一规划的教培机构。提供历年真题命题趋势分析、目标院校导师研究方向梳理、模拟复试面试演练及调剂信息同步，所有辅导记录与进度对学员透明可查。',
    targetAudience: '2027 考研初试考生及备战复试的大四/二战学生',
    goal: 'leads',
    expectedEventKeyword: '考研',
    avoidAngles: ['暑期基础班招生简章'],
  },
  {
    id: 'case-5-b2b-enterprise',
    industry: 'B2B 企业服务',
    productName: '云签合同',
    websiteUrl: 'https://yunqian.example.com',
    productDescription:
      '面向中小企业的合规电子签章与合同生命周期管理 SaaS。支持全流程区块链存证、审批流自动归档、续约到期提前 30 天提醒及财务台账自动对账，帮助行政与法务团队降低纸质合同管理成本。',
    targetAudience: '中小企业法务、财务、行政负责人与销售团队',
    goal: 'leads',
    expectedEventKeyword: '年终',
    avoidAngles: ['电子签章法律效力科普'],
  },
];

/**
 * 商业订阅档位与成本模型配置（用于精确核算毛利与安全底线）
 */
export const PRICING_TIERS = [
  {
    id: 'free_trial',
    name: '3 天免费体验',
    priceRmbPerMonth: 0,
    brands: 1,
    dailyPushesPerBrand: 3, // 仅推 3 天即止，防白嫖
    label: '获客引流体验（3 天自动熔断）',
  },
  {
    id: 'personal',
    name: '个人商家版',
    priceRmbPerMonth: 39,
    brands: 1,
    dailyPushesPerBrand: 30, // 每天 1 套官方发布包 × 30 天
    label: '1 个品牌 · 每日自动抓官网+节点推流',
  },
  {
    id: 'agency',
    name: '机构多品牌版',
    priceRmbPerMonth: 199,
    brands: 10,
    dailyPushesPerBrand: 30, // 10 个品牌 × 30 天 = 300 套/月
    label: '最多 10 个客户品牌 · 每日双通道推送',
  },
];

/**
 * 主流模型单套官方发布包（1 次 analyze + 1 次 generate，典型 2600 输入 + 2400 输出 token）成本参考
 * 按 1 USD = 7.25 RMB 换算
 */
export const MODEL_COST_PROFILES = [
  {
    model: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash（极致低价）',
    inputUsdPerM: 0.15,
    outputUsdPerM: 0.6,
    avgInputTokens: 2600,
    avgOutputTokens: 2400,
    recommendedFor: '大批量日常推送首选',
  },
  {
    model: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen（均衡主力）',
    inputUsdPerM: 0.3,
    outputUsdPerM: 1.2,
    avgInputTokens: 2600,
    avgOutputTokens: 2400,
    recommendedFor: '默认推荐：质感与毛利最佳平衡',
  },
  {
    model: 'gemini-4-neon',
    label: 'Gemini 4 Neon（深度旗舰）',
    inputUsdPerM: 1.25,
    outputUsdPerM: 5.0,
    avgInputTokens: 2600,
    avgOutputTokens: 2400,
    recommendedFor: '重要大节点/高客单品牌专栏',
  },
];
