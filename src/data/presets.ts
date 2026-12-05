import {
  AppleVideoBlueprint,
  GeneratedAssets,
  PlatformKey,
  ProductInput,
  ProductInsight,
  RealWorldEvent,
  SellingAngle,
} from '../types';

export interface SampleProduct {
  id: string;
  label: string;
  tag: string;
  input: Omit<ProductInput, 'images' | 'realWorldEvent'>;
}

export const FALLBACK_EVENTS: RealWorldEvent[] = [
  {
    id: 'kaoyan-exam',
    title: '全国硕士研究生招生考试（考研初试）',
    shortLabel: '12.19 考研初试',
    dateText: '2026年12月19日',
    daysUntil: 14,
    timingBadge: '倒计时 14 天',
    category: '教育 / 学术',
    audienceHint: '考研冲刺学生、高校师生、学术与效率工具用户',
    angleHint: '结合考前两周冲刺与考后论文/开题衔接，输出克制实用的官方指南',
    matched: true,
  },
  {
    id: 'thesis-winter',
    title: '高校期末周与毕业论文开题截止季',
    shortLabel: '12 月末 期末 / 开题季',
    dateText: '2026年12月25日',
    daysUntil: 20,
    timingBadge: '倒计时 20 天',
    category: '教育 / 学术',
    audienceHint: '本科与硕博在校生、科研人员',
    angleHint: '切入文献逐条溯源、杜绝虚假引用与统计失误',
  },
  {
    id: 'year-end-review',
    title: '职场年终总结与述职答辩季',
    shortLabel: '12 月底 年终述职季',
    dateText: '2026年12月28日',
    daysUntil: 23,
    timingBadge: '倒计时 23 天',
    category: '职场 / 效率',
    audienceHint: '政企文稿撰写者、企业员工、管理者',
    angleHint: '围绕年度数据复盘、述职报告与讲话稿规范交付发声',
  },
];

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: 'igaoda',
    label: '稿达 · 可溯源 AI 文稿平台',
    tag: '学术 / 政企 SaaS',
    input: {
      websiteUrl: 'https://igaoda.cn',
      productName: '稿达',
      productDescription:
        '可溯源的 AI 文稿写作平台：引用逐条对应文献原文，统计结果来自真实计算，未通过核验不予交付。覆盖讲话稿、公文、开题报告、文献综述与学术研究材料，面向对事实准确性与引用规范有严苛要求的高校师生及政企团队。',
      targetAudience: '高校研究生与毕业生、科研人员、政企单位公文与汇报材料撰写团队',
      goal: 'authority',
      budgetMode: 'ultra_low',
    },
  },
  {
    id: 'qingji',
    label: '轻记 · 极简智能财务工作台',
    tag: '效率软件',
    input: {
      websiteUrl: 'https://qingji.app',
      productName: '轻记',
      productDescription:
        '面向个人与自由职业者的自动记账与年度财务复盘工具。支持微信/支付宝账单结构化导入与语音速记，3 秒完成消费分类；自动生成月度与年度现金流报表，提供预算预警与多人账本协作，基础功能永久免费。',
      targetAudience: '关注财务清晰度的一二线城市职场人、自由职业者与小微创业者',
      goal: 'traffic',
      budgetMode: 'ultra_low',
    },
  },
  {
    id: 'icebrew',
    label: '冰萃 Go · 微压冷萃咖啡器',
    tag: '消费硬件',
    input: {
      websiteUrl: 'https://icebrew.example.com',
      productName: '冰萃 Go',
      productDescription:
        '内置微压真空萃取舱的便携冷萃咖啡器，将传统 12 小时冷萃时间缩短至 90 秒。整机 360g，Type-C 满电续航 15 杯，双层保冰杯体，适用于办公桌面、差旅与户外场景，单杯自制成本约 3 元。',
      targetAudience: '注重效率与品质的职场办公人群、高频差旅与户外露营爱好者',
      goal: 'conversion',
      budgetMode: 'ultra_low',
    },
  },
];

export function buildDemoInsight(input: ProductInput): ProductInsight {
  const name = input.productName.trim() || '本品牌';
  const ev = input.realWorldEvent;
  const eventLabel = ev ? `${ev.shortLabel || ev.title}（${ev.timingBadge}）` : '12 月关键收官节点';
  const isIgaoda =
    name.includes('稿达') ||
    input.productDescription.includes('溯源') ||
    input.productDescription.includes('文献') ||
    input.productDescription.includes('公文');
  const isCoffee = name.includes('咖啡') || name.includes('冰萃') || input.productDescription.includes('冷萃');

  if (isIgaoda) {
    return {
      productSummary: '坚持引用逐条对应原文、统计基于真实计算、未通过核验不予交付的严谨文稿平台。',
      inferredAudience: `当前处于「${eventLabel}」窗口期的高校毕业生、考研与科研人员，以及年末集中撰写述职/讲话稿的政企团队。`,
      coreStrengths: [
        '逐条文献对应原文出处，从根源消除大模型虚构引文的风险',
        '所有统计分析结果均来自真实计算引擎，而非文本概率猜测',
        '内置交付前自动核验门禁，未通过准确性校验的内容不予交付',
      ],
      hiddenOpportunity: `在「${eventLabel}」这一高容错压力的时间节点，用户对“速度快但胡编”的工具高度警惕；品牌官方主动公开“核验标准”与实用自查清单，最容易赢得专业信任并促成官网访问。`,
      angles: [
        {
          id: 'angle-1',
          category: '现实节点专题',
          badge: '官网首推',
          customerVoice: `临近「${eventLabel}」，大量学生与职场人同时面对备考冲刺与开题/总结截止线，时间极度紧张，却最怕返工。`,
          hookTitle: `${ev ? ev.shortLabel : '12.19 节点'}临近：时间越紧，为什么越要守住“可溯源、真计算”底线？`,
          productSupport: '引用逐条绑定原始文献 + 真实统计计算引擎 + 交付前核验门禁',
          whyItWorks: '精准贴合当下真实日历节点，以品牌官方的专业克制口吻输出判断，自然将用户引流至官网体验。',
          bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-2',
          category: '实用方法论指南',
          badge: '高收藏价值',
          customerVoice: '开题报告与文献综述最常因为引用年份错位、二手转引失真或数据口径前后矛盾被退回修改。',
          hookTitle: '官方整理：开题报告与年度文稿提交前必查的 4 项事实核验清单',
          productSupport: '内置文献溯源校验与统计一致性检查流程，一键定位存疑表述',
          whyItWorks: '先提供真正用得上的官方核验方法，再顺理成章交代产品机制，极大提升品牌专业信任度。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: true,
        },
        {
          id: 'angle-3',
          category: '产品标准拆解',
          badge: '建立信任',
          customerVoice: '很多团队不敢在正式公文、学术综述中使用 AI，核心顾虑在于无法确认生成数据与出处的真实性。',
          hookTitle: '为什么稿达坚持“未通过核验不予交付”？公开我们的三道校验机制',
          productSupport: '原文检索对齐、真实统计运算执行、交付前合规与事实复核',
          whyItWorks: '用工程标准和透明机制说话，直接区隔于市面上的泛娱乐对话工具。',
          bestPlatforms: ['website', 'douyin'],
          selected: false,
        },
        {
          id: 'angle-4',
          category: '典型场景实录',
          badge: '转化精准',
          customerVoice: '12 月下旬既是高校开题高峰，也是各单位起草年度工作总结与讲话稿的密集期，反复核对耗费大量精力。',
          hookTitle: '从散乱资料到规范成稿：一份严谨年度报告在稿达的完整生成过程',
          productSupport: '覆盖讲话稿、公文、开题报告、文献综述多类严谨文体模板',
          whyItWorks: '通过真实工作流演示让客户直观看到交付成色，缩短官网试用决策路径。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'angle-5',
          category: '品牌立场发声',
          badge: '长期口碑',
          customerVoice: '当所有人都在比拼“3 秒写完一万字”时，认真做研究和写正式材料的人反而更焦虑内容可信度。',
          hookTitle: '好工具不该替用户冒险：稿达致年末冲刺者的官方产品说明',
          productSupport: '以准确率与可溯源性为最高优先级，服务真正需要严谨交付的人群',
          whyItWorks: '克制真诚的品牌价值观表达，极适合作为官网专栏或官方视频号置顶内容。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: false,
        },
      ],
    };
  }

  if (isCoffee) {
    return {
      productSummary: '将 12 小时传统冷萃压缩至 90 秒的微压便携咖啡器，随时保持稳定的出品风味。',
      inferredAudience: `在「${eventLabel}」高频冲刺加班与差旅途中的职场办公人群，追求稳定风味与合理长期成本。`,
      coreStrengths: [
        '微压真空萃取技术，90 秒获得接近 12 小时低温慢萃的顺滑口感',
        '360g 轻量机身与 Type-C 15 杯续航，覆盖工位、高铁与户外多场景',
        '自选咖啡粉单杯成本约 3 元，兼具品质稳定性与长期经济性',
      ],
      hiddenOpportunity: `结合「${eventLabel}」年末高强度工作/备考节律，以品牌官方视角分享“90 秒高效专注补给方案”，远比叫卖式种草更有说服力。`,
      angles: [
        {
          id: 'angle-1',
          category: '现实节点专题',
          badge: '官网首推',
          customerVoice: `临近「${eventLabel}」，加班与冲刺日程密集，等待外卖或提前 12 小时泡冷萃都很难匹配当下节奏。`,
          hookTitle: `${ev ? ev.shortLabel : '年末冲刺期'}效率补给：为什么我们把冷萃时间从 12 小时做到了 90 秒`,
          productSupport: '微压真空萃取舱 + 低温不焦苦工艺，桌面随时 90 秒出品',
          whyItWorks: '把真实时间节点与核心技术参数自然绑定，体现硬件品牌的工程实力。',
          bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-2',
          category: '产品标准拆解',
          badge: '建立信任',
          customerVoice: '消费者关心便携设备是否只是噱头，萃取均匀度、清洗便利性与续航能否经受日常高频使用。',
          hookTitle: '一图看懂微压冷萃原理：360g 机身里的风味、续航与清洁设计',
          productSupport: '满电续航 15 杯、双层保冰杯体与易拆洗食品级结构',
          whyItWorks: '用清晰的工业设计与实测参数建立信任，适合官方官网详情页与画报。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: true,
        },
        {
          id: 'angle-3',
          category: '实用方法论指南',
          badge: '高收藏价值',
          customerVoice: '自己做冰咖啡常遇到粉水比不准、风味偏酸或过苦的问题。',
          hookTitle: '冰萃 Go 官方冲煮手册：3 组适合不同烘焙度豆子的 90 秒配方',
          productSupport: '稳定压差输出配合标准化粉水刻度，新手也能复现稳定风味',
          whyItWorks: '高质量官方冲煮指南兼具实用性与收藏价值，自然带动潜在客户关注官网。',
          bestPlatforms: ['xiaohongshu', 'website'],
          selected: false,
        },
        {
          id: 'angle-4',
          category: '典型场景实录',
          badge: '转化精准',
          customerVoice: '差旅与冬季户外环境下，找到一杯干净顺口的冰美式并不容易。',
          hookTitle: '从会议室到高铁小桌板：360g 便携冷萃器的一天实拍记录',
          productSupport: '无线续航与防漏双层杯身设计，脱离电源亦可稳定出品',
          whyItWorks: '真实使用场景演示取代夸张口播，更有说服力。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'angle-5',
          category: '品牌立场发声',
          badge: '长期口碑',
          customerVoice: '高频咖啡饮用者希望长期拥有稳定体验，而非为包装与配送费持续溢价买单。',
          hookTitle: '算一笔理性的年度咖啡账：品质体验与日常成本可以兼得',
          productSupport: '单杯自制成本约 3 元，透明耐用、无耗材绑定',
          whyItWorks: '克制客观的价值测算，符合理性消费者对官方品牌的期待。',
          bestPlatforms: ['website', 'douyin'],
          selected: false,
        },
      ],
    };
  }

  return {
    productSummary: `${name}：以结构化工作流与透明交付标准，帮助用户在关键时间节点稳步提效。`,
    inferredAudience: `正处于「${eventLabel}」阶段、希望用更可靠的工具梳理信息与提升效率的个人及专业团队。`,
    coreStrengths: [
      '聚焦真实高频刚需，把繁琐手工环节压缩为清晰可控的步骤',
      '上手路径清晰、无冗余操作，在高压时间节点依然稳定好用',
      '规则透明、结果可核查，适合作为长期日常主力工具',
    ],
    hiddenOpportunity: `借助「${eventLabel}」的真实时间压力，以品牌官方名义输出一套可立即落地的实用清单一览，自然呈现 ${name} 的实际价值。`,
    angles: [
      {
        id: 'angle-1',
        category: '现实节点专题',
        badge: '官网首推',
        customerVoice: `进入「${eventLabel}」，事务密集、截止线临近，用户迫切需要清晰、低出错率的解决方案。`,
        hookTitle: `写在 ${ev ? ev.shortLabel : '12 月节点'}前：如何用更少精力完成这一阶段的关键交付？`,
        productSupport: `${name} 核心自动化与结构化流程，大幅减少重复手工耗时`,
        whyItWorks: '顺应真实世界的时间节拍，以品牌官方的克制关怀赢得好感与官网点击。',
        bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
        selected: true,
      },
      {
        id: 'angle-2',
        category: '实用方法论指南',
        badge: '高收藏价值',
        customerVoice: '很多用户不是不努力，而是缺少一套可复用、可复盘的标准方法。',
        hookTitle: `${name} 官方整理：应对「${ev ? ev.shortLabel : '年末节点'}」的 3 步高效工作清单`,
        productSupport: '将方法论直接沉淀在产品模板与自动汇总能力中',
        whyItWorks: '先交付信息价值，再呈现官方工具支持，转化质量高且不招反感。',
        bestPlatforms: ['website', 'xiaohongshu'],
        selected: true,
      },
      {
        id: 'angle-3',
        category: '产品标准拆解',
        badge: '建立信任',
        customerVoice: '在正式场景中选择新工具时，用户最看重稳定性、准确率与数据可控性。',
        hookTitle: `关于 ${name} 的三项设计原则：为什么我们把“准确与清晰”放在第一位`,
        productSupport: '清晰可查的处理过程与稳定一致的结果输出',
        whyItWorks: '展示产品团队的专业度，建立长期订阅或复购信任基础。',
        bestPlatforms: ['website', 'douyin'],
        selected: false,
      },
      {
        id: 'angle-4',
        category: '典型场景实录',
        badge: '转化精准',
        customerVoice: '只看功能列表很难直观判断产品在真实日常中究竟能省多少时间。',
        hookTitle: `3 分钟真实流程演示：看看 ${name} 在当下高频场景中的实际表现`,
        productSupport: '端到端流程简化，减少切换与校对成本',
        whyItWorks: '真实演示比任何夸张形容词都更具说服力。',
        bestPlatforms: ['douyin', 'xiaohongshu'],
        selected: false,
      },
      {
        id: 'angle-5',
        category: '品牌立场发声',
        badge: '长期口碑',
        customerVoice: '面对层出不穷的概念包装，用户更偏爱克制、诚实、长期迭代的品牌。',
        hookTitle: `${name} 阶段更新说明：我们在近期为您打磨了哪些细节体验`,
        productSupport: '持续响应真实用户反馈，稳步优化核心流程',
        whyItWorks: '官方透明沟通能沉淀高粘性用户，适合官网动态与官方公众号发布。',
        bestPlatforms: ['website', 'xiaohongshu'],
        selected: false,
      },
    ],
  };
}

export function buildFallbackAppleVideo(input: ProductInput, selectedAngles: SellingAngle[]): AppleVideoBlueprint {
  const name = input.productName.trim() || '旗舰产品';
  const ev = input.realWorldEvent;
  const primary = selectedAngles[0]?.hookTitle || `${name} 官方节点发布`;
  const secondary = selectedAngles[1]?.hookTitle || '每一处细节，经得起真实核验';
  const isIgaoda = name.includes('稿达') || input.productDescription.includes('溯源');

  if (isIgaoda) {
    return {
      openingLine1: ev ? `${ev.shortLabel} 在即` : '重要截止日将至',
      openingLine2: '严谨，经不起侥幸',
      heroTagline: '稿达 · 可溯源 AI 文稿平台',
      heroSubtitle: '逐条文献溯源 × 真实统计计算 × 核验后交付',
      feature1Label: '01 / 可溯源',
      feature1Title1: '每一条引用',
      feature1Title2: '直达原始文献',
      calloutTitle: '零虚构出处',
      calloutSub: '自动对齐权威原文，随时可查',
      feature2Label: '02 / 真计算',
      feature2Title1: '统计与数据',
      feature2Title2: '拒绝概率编造',
      hudBadge: '交付门禁',
      hudMetric: '100% 核验',
      hudCaption: '未通过准确性核验，不予交付成稿',
      bentoTitle: '专为严谨文稿打造的标准',
      specs: [
        { big: '逐条溯源', unit: '原文对齐', title: '消除虚假引用风险', sub: '开题报告、文献综述出处清晰可查' },
        { big: '真实计算', unit: '统计引擎', title: '数据口径前后一致', sub: '科研数据与年度指标基于真实运算' },
        { big: '全场景', unit: '规范文体', title: '覆盖高校与政企需求', sub: '支持讲话稿、公文、开题与研究报告' },
      ],
      closingSlogan: '让每一次交付，有据可查',
      ctaPill: '访问官网 igaoda.cn',
      voiceCues: [
        ev ? `${ev.shortLabel}临近，时间越紧，内容越经不起失误。` : '面对重要截止线，严谨的内容经不起一次失误。',
        '这是稿达，专为严谨写作打造的可溯源 AI 文稿平台。',
        '每一条学术与资料引用，均逐条对应原始文献出处。',
        '所有统计结果来自真实计算，未通过核验，绝不交付。',
        '无论是毕业开题、文献综述，还是年度公文与讲话稿，都能从容应对。',
        '访问 igaoda.cn，让每一次正式交付有据可查。',
      ],
    };
  }

  return {
    openingLine1: ev ? `${ev.shortLabel} 将至` : '面对关键时间节点',
    openingLine2: '把精力留给核心决策',
    heroTagline: `${name} · 官方节点方案`,
    heroSubtitle: '真实事实驱动 × 稳定高效 × 长期可靠',
    feature1Label: '01 / 核心能力',
    feature1Title1: primary.slice(0, 8),
    feature1Title2: '用事实兑现效率',
    calloutTitle: '细节经得起核查',
    calloutSub: '每一步清晰透明，降低返工成本',
    feature2Label: '02 / 节点适配',
    feature2Title1: secondary.slice(0, 8),
    feature2Title2: '从容应对高峰期',
    hudBadge: '效率提升',
    hudMetric: ev ? `T-${ev.daysUntil ?? 14} 天` : '高标准',
    hudCaption: '贴合当前真实日程，开箱即可上手',
    bentoTitle: `${name} 核心能力一览`,
    specs: [
      { big: '事实驱动', unit: '透明可控', title: '拒绝空泛包装', sub: '以真实产品能力承接当下实际需求' },
      { big: '极简流', unit: '开箱即用', title: '显著减少重复耗时', sub: '高压截止期也能稳定输出高质量结果' },
      { big: '官方支持', unit: '持续迭代', title: '覆盖核心高频场景', sub: '面向个人与团队提供长期可靠服务' },
    ],
    closingSlogan: `${name}，陪你稳步前行`,
    ctaPill: `访问 ${input.websiteUrl ? input.websiteUrl.replace(/^https?:\/\//, '') : '品牌官网'}`,
    voiceCues: [
      ev ? `${ev.shortLabel}在即，越是关键节点，越需要可靠的工具。` : '在关键的工作节点，可靠远比花哨更重要。',
      `欢迎了解 ${name}，为真实场景而生的专业方案。`,
      '围绕核心痛点化繁为简，把时间还给真正重要的思考。',
      '每一项能力透明可查，让高压交付依然保持稳定水准。',
      '从核心流程到细节体验，全部经过真实场景打磨。',
      `访问 ${name} 官网，立即开启高效体验。`,
    ],
  };
}

export function buildDemoAssets(
  input: ProductInput,
  selectedAngles: SellingAngle[],
  platforms: PlatformKey[]
): GeneratedAssets {
  const name = input.productName.trim() || '本品牌';
  const siteHost = (input.websiteUrl || '品牌官网').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const ev = input.realWorldEvent;
  const evTitle = ev ? ev.title : '12 月关键收官节点';
  const evShort = ev ? ev.shortLabel : '12 月节点';
  const evBadge = ev ? `${ev.dateText} · ${ev.timingBadge}` : '2026 年 12 月';
  const primary = selectedAngles[0];
  const secondary = selectedAngles[1] || selectedAngles[0];

  const cleanTitle = (raw: string, fallback: string, maxLen = 28) => {
    const t = String(raw || '').trim() || fallback;
    if (t.length <= maxLen) return t;
    const cut = t.slice(0, maxLen).replace(/[，、：:；;（(+\s]+$/, '');
    return `${cut}…`;
  };

  const articleTitle =
    primary?.hookTitle && primary.hookTitle.includes(evShort)
      ? primary.hookTitle
      : `写在 ${evShort} 前：${primary?.hookTitle || `${name} 的节点效率与交付说明`}`;

  const assets: GeneratedAssets = {
    strategyNote: `已结合现实节点「${evShort}（${ev?.timingBadge || '近期'}）」，围绕「${primary?.hookTitle || '核心官方主张'}」生成可直接发布于品牌官网与官方矩阵的专业物料（零小号水军感）。`,
  };

  if (platforms.includes('website') || platforms.length === 0) {
    assets.websiteArticle = {
      kicker: `官方专栏 · ${evShort}专题`,
      title: articleTitle,
      subtitle: `当前距 ${evTitle}（${evBadge}）已进入关键窗口期。${name} 团队结合近期一线用户的真实反馈，梳理了这一阶段最容易引发返工的核心环节，并同步公开我们的产品应对方案。`,
      eventTieIn: `发布时机：${evBadge}，面向正处于该节点高压周期的目标用户。`,
      sections: [
        {
          heading: `一、在「${evShort}」这个时间节点，用户真正面对的难题是什么？`,
          content: `${primary?.customerVoice || '每到关键截止期，时间压缩与质量要求往往同时拉高。'} 在这种容错率极低的阶段，单纯追求表面速度却忽视准确度与规范性，往往会在最后关头带来成倍的返工成本。`,
        },
        {
          heading: `二、${name} 的解决思路：把可靠标准前置到每一步`,
          content: `针对上述真实痛点，${name} 聚焦「${primary?.productSupport || '核心可验证能力'}」，同时在流程中落实「${secondary?.productSupport || '清晰透明的核查机制'}」。我们希望工具扮演的是严谨可靠的协作者，而不是需要用户反复兜底的不可控黑盒。`,
        },
        {
          heading: '三、当下如何开始使用与获取官方支持',
          content: `即日起，您可以直接访问 ${siteHost} 了解完整能力与适用场景。无论您正在处理临近截止的关键材料，还是为下一阶段提前建立更高效的工作流，${name} 官方团队都将持续提供清晰、稳定的支持。`,
        },
      ],
      closingCta: `欢迎访问官方站点 ${siteHost} 体验完整功能，或收藏本文作为当前节点的实用参考。`,
      seoKeywords: [name, evShort, '官方指南', '效率交付'],
    };
  }

  if (platforms.includes('xiaohongshu')) {
    assets.xiaohongshu = {
      titles: [
        {
          title: `${evShort}在即：${name}官方整理的一份高效核查清单`,
          reason: '以官方身份结合真实时间节点提供实用清单，克制专业且具备高收藏属性。',
        },
        {
          title: cleanTitle(primary?.hookTitle || '', `${name}：把时间留给核心思考`, 26),
          reason: '直指核心传播主张，信息密度高，适合品牌官方账号调性。',
        },
        {
          title: `致正在冲刺 ${evShort} 的你：关于严谨交付的三条建议`,
          reason: '有温度而不油腻，易引发目标受众共鸣与自然转发。',
        },
      ],
      body: `距离「${evTitle}」（${evBadge}）越来越近，最近我们收到很多用户在这一阶段关于效率与准确性的高频咨询。\n\n站在 ${name} 产品团队的视角，我们整理了 3 点当前节点最值得注意的实操建议：\n\n01 / 先守住事实与口径，再追求速度\n${primary?.customerVoice || '临近截止期最怕表面完成、复核返工。'} 提前建立可核查的流程，往往比事后补救更省时间。\n\n02 / 用明确机制替代人工肉眼兜底\n在 ${name} 中，我们围绕「${primary?.productSupport || '核心产品标准'}」构建了完整支持，让关键环节有据可查。\n\n03 / 把精力留给真正需要判断的部分\n把重复整理与基础校验交给稳定工具，您只需要专注于核心逻辑与最终决策。\n\n完整专题说明与在线体验入口已同步上线至官网（${siteHost}）。预祝每一位在这一节点全力以赴的朋友，交付顺利、从容收官。`,
      hashtags: [`#${name}`, `#${evShort.replace(/\s+/g, '')}`, '#官方指南', '#效率工作流'],
      slides: [
        {
          pageType: 'cover',
          kicker: `${evShort} · 官方专题`,
          headline: `${evShort}高效交付指南`,
          subline: `${name} 官方发布 · 结合当前真实时间节点的实用说明`,
          bullets: [
            cleanTitle(primary?.productSupport || '', '清晰可靠的核心交付标准', 30),
            `官网同步上线：${siteHost}`,
          ],
          footerNote: `${name} 官方出品 · 左滑查看完整内容`,
        },
        {
          pageType: 'pain',
          kicker: '01 / 当下真实处境',
          headline: `${evShort}窗口期的三大隐性损耗`,
          subline: '时间紧、容错低，返工往往来自容易被忽略的细节',
          bullets: [
            cleanTitle(primary?.customerVoice || '', '临近截止线，任务并发导致核对精力不足', 34),
            '依赖不可控工具导致后期二次人工查错耗时翻倍',
            '缺乏统一规范，临门一脚因格式与口径问题被退回',
          ],
          footerNote: `${name} 官方编辑部观察`,
        },
        {
          pageType: 'value',
          kicker: '02 / 官方产品方案',
          headline: `${name} 如何承接关键节点需求`,
          subline: '用透明机制与可验证标准，减少不确定性',
          bullets: [
            cleanTitle(primary?.productSupport || '', '核心环节全流程结构化与自动校验', 36),
            cleanTitle(secondary?.productSupport || '', '贴合高频正式场景，开箱即用', 36),
            '所有输出结果清晰可查，随时支持人工复核调整',
          ],
          footerNote: `能力详情均可在 ${siteHost} 核验`,
        },
        {
          pageType: 'cta',
          kicker: '03 / 节点使用指引',
          headline: '现在即可开始体验',
          subline: `适用于当前「${evShort}」冲刺期及长期日常工作流`,
          bullets: [
            `访问官方网站：${siteHost}`,
            '选择对应场景模板或导入您的现有材料',
            '关注官方账号，获取后续节点专题与版本更新',
          ],
          footerNote: `${name} 官方发布 · 欢迎收藏查阅`,
        },
      ],
      imagePrompt: `Minimalist architectural editorial photography for ${name}, calm daylight on a clean modern desk, subtle warm paper and matte charcoal tones, authentic workspace aesthetic, high-end brand campaign look, no text, no watermark`,
      complianceTips: [
        '发布前请核对文中涉及的官网域名、节点日期与功能口径与当前线上版本完全一致。',
        '保持克制客观表述，避免添加“绝对”“唯一”“100%通过”等夸大承诺词。',
      ],
    };
  }

  if (platforms.includes('douyin')) {
    assets.douyin = {
      hooks: [
        {
          hook: `距离${evShort}还有不到两周，我们想和正在冲刺的你聊一件最容易忽略的事。`,
          visualTip: '安静的桌面或日历特写镜头，字幕出现清晰日期倒计时',
          reason: '结合真实日历节点自然切入，没有营销号叫卖感，精准留住目标受众。',
        },
        {
          hook: `为什么越临近截止日，越不能把正式工作交给“无法核验”的工具？`,
          visualTip: '左右分屏对比：杂乱待核对文档 vs 清晰可溯源产品界面',
          reason: '以专业观点引发认同，符合品牌官方视频号/抖音定位。',
        },
        {
          hook: `作为 ${name} 团队，我们在这个节点上线了一份实用核查方案。`,
          visualTip: '团队成员自然出镜或官方官网专题页流畅录屏',
          reason: '坦诚亮明官方身份，专业可信度高。',
        },
      ],
      estimatedSeconds: 40,
      fullVoiceover: `距离${evTitle}已经很近了。在这个时间最紧张的窗口期，我们发现大家最耗费精力的，往往不是开始写，而是最后一遍又一遍的反复核对与返工。在设计 ${name} 时，我们始终坚持把「${primary?.productSupport || '准确与可核验'}」放在第一位。不用花哨噱头，每一步处理过程清晰可见，让你在高压截止期也能保持稳妥交付。目前相关专题指南与体验入口已经上线至官网 ${siteHost}，希望这份工具能陪你平稳度过这个关键节点。`,
      jianyingText: `距离${evTitle}已经很近了\n越是时间紧张的窗口期，反复核对和返工越消耗精力\n在设计 ${name} 时，我们把准确与可控放在第一位\n${primary?.productSupport || '核心环节透明可查，降低出错风险'}\n不用花哨噱头，只为你提供稳妥可靠的交付体验\n相关专题与入口已上线官网 ${siteHost}\n愿你在这一关键节点，从容收官`,
      scenes: [
        {
          sceneNo: 1,
          timeRange: '00:00-00:06',
          visual: '极简桌面与日历倒计时实拍特写，干净自然光',
          voiceover: `距离${evTitle}已经很近了，越是临近截止期，越经不起返工。`,
          onScreenText: `${evShort} · 官方提示`,
          audioTip: '克制的极简钢琴或环境白噪音铺底',
        },
        {
          sceneNo: 2,
          timeRange: '00:06-00:15',
          visual: '屏幕展示常见核对难题与杂乱修改记录的真实工作场景',
          voiceover: '很多人耗费大量时间，不是卡在起笔，而是卡在反复核验细节与规范。',
          onScreenText: '把时间留给核心判断',
          audioTip: '节奏平稳推进',
        },
        {
          sceneNo: 3,
          timeRange: '00:15-00:26',
          visual: `${name} 官网界面高清录屏，清晰展示核心能力执行过程`,
          voiceover: `在 ${name} 中，我们围绕「${primary?.productSupport || '核心标准'}」，让每一步输出都清晰可查。`,
          onScreenText: '过程清晰 · 有据可查',
          audioTip: '配合轻柔界面交互音效',
        },
        {
          sceneNo: 4,
          timeRange: '00:26-00:34',
          visual: '展示结构化最终交付成稿与细节核对面板',
          voiceover: '没有夸张噱头，只为你在正式场合提供经得起检验的交付水准。',
          onScreenText: '正式场景 · 稳妥交付',
          audioTip: '音乐渐稳收束',
        },
        {
          sceneNo: 5,
          timeRange: '00:34-00:40',
          visual: `极简品牌 Logo + 官网地址 ${siteHost} 落版画面`,
          voiceover: `相关节点指南与在线入口已上线 ${siteHost}，祝你这一阶段推进顺利。`,
          onScreenText: siteHost,
          audioTip: '干净收尾淡出',
        },
      ],
      videoTitle: `写在 ${evShort} 前：${name} 官方效率与交付说明`,
      hashtags: [`#${name}`, `#${evShort.replace(/\s+/g, '')}`, '#品牌官方', '#效率工具'],
      pinnedComment: `【${name} 官方说明】文中提及的节点指南与在线体验入口已同步更新在官方网站（${siteHost}），如在使用中遇到具体场景问题，欢迎直接留言或通过官网客服联系我们。`,
      replyScripts: [
        `关于适用范围：${name} 支持个人日常与团队正式场景，具体功能边界与版本说明均在官网 ${siteHost} 公开透明展示。`,
        `关于准确性与安全：所有核心结果均支持用户自行溯源与复核，不隐瞒限制，确保正式交付可控安心。`,
      ],
    };
  }

  assets.appleVideo = buildFallbackAppleVideo(input, selectedAngles);
  return assets;
}
