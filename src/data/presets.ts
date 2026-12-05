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
    angleHint: '结合考前网传资料真伪混杂、深夜自习室精力透支、考后复试与开题双线衔接等真实切面',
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
    angleHint: '围绕年度数据复盘、账单解剖、述职报告与讲话稿规范交付发声',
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

function detectDomain(input: ProductInput): 'igaoda' | 'coffee' | 'finance' | 'generic' {
  const txt = `${input.productName} ${input.productDescription}`.toLowerCase();
  if (txt.includes('稿达') || txt.includes('溯源') || txt.includes('文献') || txt.includes('公文')) return 'igaoda';
  if (txt.includes('咖啡') || txt.includes('冰萃') || txt.includes('冷萃')) return 'coffee';
  if (txt.includes('记账') || txt.includes('轻记') || txt.includes('账单') || txt.includes('财务')) return 'finance';
  return 'generic';
}

export function buildDemoInsight(input: ProductInput): ProductInsight {
  const domain = detectDomain(input);
  const ev = input.realWorldEvent;
  const evShort = ev?.shortLabel || '12 月收官季';
  const name = input.productName.trim() || '本品牌';

  if (domain === 'igaoda') {
    const isYearEnd = ev?.id === 'year-end-review';
    return {
      productSummary: '引用逐条直连文献原文、统计来自真实计算、未通过核验不予交付。',
      inferredAudience: isYearEnd
        ? '12 月底正在赶写年度汇报、政企讲话稿与经营复盘，最怕数据口径前后打架的文稿团队。'
        : `处于「${evShort}」冲刺与开题双线交汇期、对虚假引文零容忍的高校师生与科研人群。`,
      coreStrengths: [
        '每一条引用直接锚定真实文献原文，杜绝模型胡编期刊名与页码',
        '统计结果由真实计算引擎产出，而非大语言模型概率猜测数字',
        '交付前自动执行事实与逻辑核验门禁，未通过绝不放行',
      ],
      hiddenOpportunity: isYearEnd
        ? '别再写“年终总结模板大全”，直接拿一份常见出错的年度汇报做“真假口径对照拆解”，把稿达的真实计算引擎演活。'
        : `在「${evShort}」全网疯传速成资料的当下，反其道做一次「30 份热门 AI 开题/复试综述真伪抽检」，让“可溯源”成为最硬的记忆点。`,
      angles: [
        {
          id: 'igaoda-audit-lab',
          category: '样本实测打假',
          creativeFormat: '30 份样本抽检报告 + 双屏 15 秒拆穿虚假引用实验',
          badge: '强话题度',
          customerVoice: `「${evShort}」前夕，不少同学用通用对话工具速成文献综述，结果导师一查发现引文作者和年份全是拼凑出来的。`,
          hookTitle: `抽检 30 份「${evShort}」热门速成综述：42% 的参考文献竟查无此文`,
          productSupport: '逐条绑定原始文献原文，每处引用一键回溯真实出处',
          whyItWorks: '用一次真实的抽检实验替代干巴巴的功能宣讲，瞬间把“可溯源”从抽象词变成震撼事实。',
          bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'igaoda-calc-gate',
          category: '工程机制透明公开',
          creativeFormat: '后台核验门禁拆解图 + 第一视角拦截演示',
          badge: '建立硬核信任',
          customerVoice: '写年度汇报与实验分析时，AI 经常把环比、同比和总计顺手算错，人工复核比自己写还累。',
          hookTitle: '把同一组年度数据交给通用 AI 和稿达：为什么我们宁可“拒交”也不瞎猜数字',
          productSupport: '内置真实统计计算引擎 + 交付前自动拦截机制',
          whyItWorks: '“宁可拒交”这种反常识产品克制感，在正式政企与科研圈极易建立口碑。',
          bestPlatforms: ['website', 'douyin'],
          selected: true,
        },
        {
          id: 'igaoda-night-desk',
          category: '极端时间切片',
          creativeFormat: '截止前 3 小时实录对比',
          badge: '高代入感',
          customerVoice: '交稿前夜 23:00，最崩溃的不是字数不够，而是导师批注“第 14 条引用来源不实，全文重核”。',
          hookTitle: '截止前 3 小时不用再逐条翻知网：一份开题报告如何实现“写完即核验”',
          productSupport: '写作流内实时对齐原文页码与作者信息，省去终稿返工',
          whyItWorks: '切中真实深夜崩盘瞬间，让用户立刻理解产品省掉的是最痛苦的那部分时间。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: false,
        },
        {
          id: 'igaoda-red-pen',
          category: '反面教材解剖',
          creativeFormat: '一份被退回文稿的 4 处红笔批注复盘',
          badge: '高收藏',
          customerVoice: '很多公文与开题被退稿，不是文笔不好，而是二手转引失真、数据前后口径冲突。',
          hookTitle: '解剖一份被退回的正式报告：4 处致命硬伤，稿达是如何提前拦下的',
          productSupport: '引用溯源 + 口径一致性复核双门禁',
          whyItWorks: '以“红笔批注复盘”形式展开，信息密度极高，天然适合官网专栏与图文收藏。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'igaoda-manifesto',
          category: '品牌逆向观点',
          creativeFormat: '产品团队公开说明信',
          badge: '塑造格调',
          customerVoice: '当市面上都在比拼“3 秒生成一万字”，真正要为文稿签字负责的人反而越来越不敢用 AI。',
          hookTitle: '速度不是正式写作的第一标准，可核验才是——稿达的交付底线说明',
          productSupport: '未通过核验不予交付的产品铁律',
          whyItWorks: '旗帜鲜明的行业观点，直接把品牌拉升到专业基础设施站位。',
          bestPlatforms: ['website'],
          selected: false,
        },
      ],
    };
  }

  if (domain === 'coffee') {
    return {
      productSummary: '用微压真空把 12 小时冷萃缩到 90 秒，360g 机身随身静音出杯。',
      inferredAudience: `在「${evShort}」高频冲刺的深夜自习室、工位与冬季高铁差旅人群。`,
      coreStrengths: [
        '微压真空萃取舱：冰水加粉 90 秒出液，告别提前一晚放冰箱等待',
        '360g 轻量 + Type-C 续航 15 杯，无电源场景也能现萃',
        '低温萃取不焦苦，单杯自选咖啡粉成本约 3 元',
      ],
      hiddenOpportunity: `在「${evShort}」这个高疲劳节点，别再叫卖“3元一杯省钱”，而是拍一支**凌晨 6:15 图书馆静音 90 秒现萃 ASMR 微纪录片**，用物理质感与声音打动人。`,
      angles: [
        {
          id: 'coffee-615-asmr',
          category: '声音与时间切片',
          creativeFormat: '凌晨 6:15 现场微纪录 + 无说教 ASMR 感官短片',
          badge: '强感官记忆',
          customerVoice: `「${evShort}」寒冬早上 6 点，自习室刚开门、外卖还没营业，只有冰水、咖啡粉和 90 秒等待。`,
          hookTitle: `凌晨 6:15 与「${evShort}」：从按下开关到第一口丝滑冷萃，只有 90 秒静音陪伴`,
          productSupport: '微压低噪萃取 + 无需热水/电源 + 90 秒现萃即饮',
          whyItWorks: '抛弃推销台词，用“凌晨 6:15 + 翻书声 + 微压气泡声”制造极强情绪共鸣与商品高级感。',
          bestPlatforms: ['douyin', 'xiaohongshu', 'website'],
          selected: true,
        },
        {
          id: 'coffee-physics-lab',
          category: '物理对比实验',
          creativeFormat: '12 小时冰滴 vs 90 秒微压盲测与折射仪实测',
          badge: '硬核说服力',
          customerVoice: '懂咖啡的人第一反应永远是怀疑：“90 秒真能萃出 12 小时冷萃的风味？不会很淡吗？”',
          hookTitle: '90 秒挑战 12 小时：用微压真空拆解冷萃提速 480 倍的物理秘密',
          productSupport: '微压真空舱加速细胞壁渗透，低温锁住花果香气不析出焦苦',
          whyItWorks: '直面发烧友最大的质疑，用原理与时间倍率（480 倍）把硬件壁垒讲透。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: true,
        },
        {
          id: 'coffee-train-table',
          category: '极限空间实拍',
          creativeFormat: '高铁小桌板 360g 一镜到底实拍',
          badge: '强场景传播',
          customerVoice: '年末出差赶高铁，车厢里只有滚烫速溶，想喝一杯干净冰美式几乎不可能。',
          hookTitle: '把精品冷萃塞进 360g 随行杯：高铁小桌板上的 90 秒现萃实录',
          productSupport: '360g 整机重量 + 双层防漏保冰 + Type-C 15 杯续航',
          whyItWorks: '把“便携”具象化到高铁小桌板这一窄小空间，视觉记忆点极强。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'coffee-annual-bill',
          category: '年终算账解剖',
          creativeFormat: '年度外卖咖啡账单可视化对比',
          badge: '理性转化',
          customerVoice: '年底一翻外卖记录，240 杯咖啡花掉四五千元，还经常送到时冰已经化完。',
          hookTitle: '年末复盘 240 杯外卖冰美式：把 4800 元账单换成单杯 3 元的自由',
          productSupport: '无胶囊绑定，通用咖啡粉单杯成本约 3 元',
          whyItWorks: '踩准年底复盘消费账单的真实心境，理性克制地算清长期价值。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'coffee-3-recipes',
          category: '官方风味手册',
          creativeFormat: '3 组不同烘焙度豆子的 90 秒公式卡',
          badge: '高收藏',
          customerVoice: '买了冷萃设备却总调不好粉水比，萃出来偏酸或发涩。',
          hookTitle: '冰萃 Go 实验室配方卡：浅烘花香 / 中烘坚果 / 奶咖基底 3 组精准参数',
          productSupport: '稳定压差 + 标准化刻度，新手也能稳定复现咖啡馆风味',
          whyItWorks: '直接输出可收藏的干货参数卡片，品牌专业感拉满。',
          bestPlatforms: ['xiaohongshu', 'website'],
          selected: false,
        },
      ],
    };
  }

  if (domain === 'finance') {
    return {
      productSummary: '账单截图与语音 3 秒自动归类，把一年零碎流水变成一眼看懂的现金流地图。',
      inferredAudience: `正处于「${evShort}」想盘点全年收支、却对着上千笔微信支付宝流水无从下手的职场人与自由职业者。`,
      coreStrengths: [
        '丢进微信/支付宝账单或说一句语音，3 秒自动识别商户与消费类目',
        '自动生成月度/年度现金流可视化报表，精准揪出隐形固定支出',
        '预算临近超标前温和提醒 + 支持多人/情侣 AA 账本协作',
      ],
      hiddenOpportunity: `趁着「${evShort}」人人都在看年度账单的热潮，做一期**《1,420 笔零碎消费盲盒解剖：3 秒揪出年度 3 大隐形吞金兽》**，直接展示产品把混乱流水变成清晰洞察的魔力。`,
      angles: [
        {
          id: 'fin-1420-autopsy',
          category: '年度数据解剖',
          creativeFormat: '1,420 笔真实流水盲盒解剖报告 + 3 秒归类瀑布流短片',
          badge: '强共鸣',
          customerVoice: `到了「${evShort}」，每次打开年度账单总觉得自己没买大件，存款却莫名消失了一半。`,
          hookTitle: `把一年 1,420 笔零碎流水丢进轻记：3 秒挖出最隐蔽的 3 个「隐形吞金兽」`,
          productSupport: '微信/支付宝账单结构化导入 + 自动聚合同类小额高频支出',
          whyItWorks: '用“解剖一年流水”的悬念钩住年底复盘人群，让“3 秒自动分类”的爽感直观可见。',
          bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'fin-3sec-voice',
          category: '极速动作对比',
          creativeFormat: '手工记账 45 秒 vs 语音速记 3 秒分屏计时实测',
          badge: '直观演示',
          customerVoice: '立过无数次新年记账 Flag，但每次点开 App 选分类、填金额太繁琐，撑不过第 7 天。',
          hookTitle: '为什么 90% 的新年记账计划死在第 7 天？把 6 步操作压缩成 1 句话的 3 秒实测',
          productSupport: '自然语言语音速记，自动拆解金额、商户、时间与类目',
          whyItWorks: '直接切中“记账坚持不下去”的根因，用计时对比让产品优势一秒看懂。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: true,
        },
        {
          id: 'fin-aa-ledger',
          category: '关系场景实录',
          creativeFormat: '情侣 / 室友年末清账真实场景拆解',
          badge: '易转发',
          customerVoice: '合租或情侣共同开销到年底一团乱麻，翻聊天记录对账既费劲又伤感情。',
          hookTitle: '年底合租与情侣清账不尴尬：共享 AA 账本如何让每一笔分摊自动清晰',
          productSupport: '多人共享账本自动按比例结算，明明白白无需手工拉表',
          whyItWorks: '高频真实生活痛点，极易被用户直接转发给伴侣或室友。',
          bestPlatforms: ['xiaohongshu', 'website'],
          selected: false,
        },
        {
          id: 'fin-budget-radar',
          category: '反焦虑机制',
          creativeFormat: '预算预警曲线可视化专题',
          badge: '品牌温度',
          customerVoice: '很多记账软件只在月底告诉你“超支了”，像事后责备，根本帮不上忙。',
          hookTitle: '不做事后指责的记账表：轻记如何在第 18 天帮你温柔踩住预算刹车',
          productSupport: '动态消费速率测算 + 超预算前置温和提醒',
          whyItWorks: '凸显产品设计哲学与人文克制，和冰冷工具拉开差距。',
          bestPlatforms: ['website', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'fin-freelance',
          category: '垂直人群案例',
          creativeFormat: '自由职业者年度现金流复盘样本',
          badge: '高留存',
          customerVoice: '自由职业者收入波动大，生活费和项目回款混在一起，年底算不清真实净收入。',
          hookTitle: '给自由职业者的年末现金流地图：用多账本 5 分钟理清全年真实盈余',
          productSupport: '多账本隔离 + 年度收支结构自动成图',
          whyItWorks: '垂直切入高价值用户群，提升官网转化质量。',
          bestPlatforms: ['website'],
          selected: false,
        },
      ],
    };
  }

  return {
    productSummary: `${name}：用可验证的真实产品属性，在关键场景中省去最耗神的隐性损耗。`,
    inferredAudience: `处于「${evShort}」节点、需要立刻看到真实对比效果的目标用户。`,
    coreStrengths: [
      '聚焦具体高频痛点，将繁琐步骤压缩为一步直达',
      '过程透明可复核，降低正式场景下的试错与返工风险',
      '围绕当下真实节点开箱即用，无需复杂学习成本',
    ],
    hiddenOpportunity: `跳出“产品功能罗列”，围绕「${evShort}」做一个**真实前后对比实验**，让商品属性自己说话。`,
    angles: [
      {
        id: 'gen-compare-lab',
        category: '前后对比实验',
        creativeFormat: '同一任务双方案计时/质量对照实测',
        badge: '强说服力',
        customerVoice: `临近「${evShort}」，传统做法耗时耗力且容易出疏漏，急需更稳妥的替代方案。`,
        hookTitle: `同一项「${evShort}」核心任务双方案实测：${name} 省下的远不止时间`,
        productSupport: `${name} 核心能力直接介入最耗时的关键瓶颈`,
        whyItWorks: '用直观的对照实验取代空泛形容，让用户亲眼看到差距。',
        bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
        selected: true,
      },
      {
        id: 'gen-behind-design',
        category: '幕后机制拆解',
        creativeFormat: '产品核心原理图解 + 第一视角实操拆解',
        badge: '建立信任',
        customerVoice: '用户看腻了夸张广告，更想知道这款产品凭什么能做到稳定可靠。',
        hookTitle: `拆开 ${name} 的核心设计：为什么它能在「${evShort}」高峰期保持稳定表现`,
        productSupport: '清晰可验证的核心流程与交付标准',
        whyItWorks: '透明展示产品背后的真实逻辑，建立品牌专业权威。',
        bestPlatforms: ['website', 'douyin'],
        selected: true,
      },
      {
        id: 'gen-scene-slice',
        category: '真实场景切片',
        creativeFormat: '高频瞬间微纪录短片',
        badge: '高代入感',
        customerVoice: '只在参数表里看不出差异，放进真实的 10 分钟工作流里才见高下。',
        hookTitle: `放进真实日常的 10 分钟：看看 ${name} 如何化解当下最棘手的环节`,
        productSupport: '低摩擦上手体验与稳定输出结果',
        whyItWorks: '以具象时间片段讲故事，自然引发受众代入。',
        bestPlatforms: ['douyin', 'xiaohongshu'],
        selected: false,
      },
      {
        id: 'gen-mistake-fix',
        category: '误区拆解清单',
        creativeFormat: '3 个高频踩坑样本逐条对照修正',
        badge: '高收藏',
        customerVoice: '很多返工都栽在相同的 3 个细节上，却总到最后关头才发现。',
        hookTitle: `复盘「${evShort}」最常见的 3 类隐性返工，以及对应的自动化解法`,
        productSupport: '将防错规则直接沉淀为产品内置检查机制',
        whyItWorks: '干货拆解天然具备收藏转发属性。',
        bestPlatforms: ['xiaohongshu', 'website'],
        selected: false,
      },
      {
        id: 'gen-team-note',
        category: '团队产品观',
        creativeFormat: '官方研发手记',
        badge: '长期口碑',
        customerVoice: '用户更愿意长期信赖克制、诚实、持续打磨细节的品牌。',
        hookTitle: `为什么我们选择把精力花在看不见的细节里——${name} 团队手记`,
        productSupport: '持续响应一线真实场景反馈的产品迭代原则',
        whyItWorks: '塑造高级品牌人格，适合官网长期沉淀。',
        bestPlatforms: ['website'],
        selected: false,
      },
    ],
  };
}

export function buildFallbackAppleVideo(input: ProductInput, selectedAngles: SellingAngle[]): AppleVideoBlueprint {
  const domain = detectDomain(input);
  const name = input.productName.trim() || '旗舰产品';
  const ev = input.realWorldEvent;
  const evShort = ev?.shortLabel || '关键节点';
  const primary = selectedAngles[0];
  const siteHost = (input.websiteUrl || `${name}.com`).replace(/^https?:\/\//, '').replace(/\/$/, '');

  if (domain === 'igaoda') {
    const isCalc = primary?.id === 'igaoda-calc-gate';
    return isCalc
      ? {
          openingLine1: 'AI 算错一个数',
          openingLine2: '整份报告全部作废',
          heroTagline: '稿达 · 真实计算引擎',
          heroSubtitle: '真运算不瞎猜 × 口径自动复核 × 未核验不交付',
          feature1Label: '01 / 真实计算',
          feature1Title1: '同比环比指标',
          feature1Title2: '引擎实算零编造',
          calloutTitle: '自动门禁拦截',
          calloutSub: '发现数字矛盾立即标红阻断',
          feature2Label: '02 / 原文溯源',
          feature2Title1: '引用与论据',
          feature2Title2: '逐条直连出处',
          hudBadge: '核验标准',
          hudMetric: '0 容忍',
          hudCaption: '宁可拒交，也绝不输出未经核验的数据',
          bentoTitle: '写给要为正式文稿负责的人',
          specs: [
            { big: '真计算', unit: '统计引擎', title: '告别概率猜数字', sub: '年度汇总与实验统计精确可复算' },
            { big: '逐条溯源', unit: '原文对齐', title: '文献出处一键直达', sub: '彻底杜绝张冠李戴与虚构期刊' },
            { big: '严门禁', unit: '核验交付', title: '未通过核验不放行', sub: '公文、讲话稿与开题报告稳妥交付' },
          ],
          closingSlogan: '宁可拒交，绝不瞎编',
          ctaPill: `访问 ${siteHost}`,
          voiceCues: [
            '通用 AI 算错一个数字，整份正式报告就得推倒重来。',
            '稿达，内置真实统计计算引擎的严谨文稿平台。',
            '每一个同比、环比和汇总指标，均由真实运算得出。',
            '所有引用逐条对应原文，未通过门禁核验，绝不交付。',
            '无论是年度汇报、公文讲话稿，还是学术开题，全程有据可查。',
            `访问 ${siteHost}，让每一份正式交付经得起推敲。`,
          ],
        }
      : {
          openingLine1: '抽检 30 份速成综述',
          openingLine2: '42% 文献竟查无此文',
          heroTagline: '稿达 · 逐条可溯源',
          heroSubtitle: '文献直连原文 × 真实统计计算 × 核验后交付',
          feature1Label: '01 / 逐条溯源',
          feature1Title1: '拒绝虚构引文',
          feature1Title2: '每一条直达原文',
          calloutTitle: '原文页码锚定',
          calloutSub: '导师随手抽查，条条经得起核对',
          feature2Label: '02 / 核验门禁',
          feature2Title1: '未通过核验',
          feature2Title2: '系统坚决不交付',
          hudBadge: '真实溯源',
          hudMetric: '100%',
          hudCaption: `${evShort}在即，把时间留给研究而非打假返工`,
          bentoTitle: '专为严谨学术与正式文稿而生',
          specs: [
            { big: '原文锚定', unit: '零虚构', title: '彻底消灭假参考文献', sub: '开题报告与文献综述逐条对应真实出处' },
            { big: '真计算', unit: '统计引擎', title: '拒绝概率猜测数据', sub: '所有实验与汇报指标均来自真实计算' },
            { big: '全场景', unit: '严谨文体', title: '高校与政企共同选择', sub: '覆盖开题、综述、讲话稿与年度公文' },
          ],
          closingSlogan: '让每一条引用，有据可查',
          ctaPill: `访问官网 ${siteHost}`,
          voiceCues: [
            `临近${evShort}，我们抽检了 30 份网传 AI 速成综述，竟有四成引文查无此文。`,
            '这是稿达，专为严谨写作打造的可溯源 AI 文稿平台。',
            '每一条文献引用都直连原始出处，随手抽查条条属实。',
            '统计结果来自真实计算，未通过核验门禁，系统绝不交付。',
            '开题报告、文献综述、公文与讲话稿，写完即可安心提交。',
            `访问 ${siteHost}，把时间留给真正重要的思考。`,
          ],
        };
  }

  if (domain === 'coffee') {
    return {
      openingLine1: '凌晨 6:15 自习室',
      openingLine2: '12 小时冷萃，缩至 90 秒',
      heroTagline: '冰萃 Go · 微压冷萃',
      heroSubtitle: '90秒微压萃取 × 360g随行 × 满电15杯',
      feature1Label: '01 / 微压提速',
      feature1Title1: '冰水加咖啡粉',
      feature1Title2: '90 秒丝滑出杯',
      calloutTitle: '480 倍提速',
      calloutSub: '微压真空低温萃取，顺滑不焦苦',
      feature2Label: '02 / 随行静音',
      feature2Title1: '仅重 360g',
      feature2Title2: '自习室与高铁随取',
      hudBadge: '极速冷萃',
      hudMetric: '90s',
      hudCaption: '单杯自选咖啡粉成本约 3 元，续航 15 杯',
      bentoTitle: '把精品冷萃装进随行背包',
      specs: [
        { big: '90 秒', unit: '微压真空', title: '告别 12 小时冷藏等待', sub: '随时加入冰水现萃，保留干净花果香' },
        { big: '360g', unit: '轻量静音', title: '工位自习室无声陪伴', sub: 'Type-C 满电连萃 15 杯，双层保冰' },
        { big: '约 ¥3', unit: '无耗材绑定', title: '自选心仪精品豆', sub: '告别融冰外卖美式，理性长期自由' },
      ],
      closingSlogan: '90 秒，随时清醒开局',
      ctaPill: `了解冰萃 Go · ${siteHost}`,
      voiceCues: [
        `寒冬凌晨六点十五分，距离${evShort}越来越近，外卖还没开门。`,
        '冰萃 Go，用微压真空技术，把 12 小时冷萃缩短至 90 秒。',
        '只需普通冰水与咖啡粉，轻按开关，低噪萃出丝滑不苦的冷萃。',
        '整机仅重 360 克，满电续航 15 杯，从自习室到高铁随时出杯。',
        '不绑定高价胶囊，单杯成本约三元，随时拥有精品馆口感。',
        `访问 ${siteHost}，用 90 秒开启专注时刻。`,
      ],
    };
  }

  if (domain === 'finance') {
    return {
      openingLine1: '1,420 笔零碎消费',
      openingLine2: '3 秒挖出隐形吞金兽',
      heroTagline: '轻记 · 智能财务工作台',
      heroSubtitle: '账单3秒分类 × 语音速记 × 现金流地图',
      feature1Label: '01 / 极速导入',
      feature1Title1: '丢进账单截图',
      feature1Title2: '3 秒自动归类',
      calloutTitle: '告别手工拉表',
      calloutSub: '微信支付宝流水自动聚合同类消费',
      feature2Label: '02 / 前置提醒',
      feature2Title1: '超预算之前',
      feature2Title2: '温柔踩住刹车',
      hudBadge: '自动分类',
      hudMetric: '3.0s',
      hudCaption: '支持语音速记与情侣/室友共享 AA 账本',
      bentoTitle: '把模糊开销变成清晰掌控感',
      specs: [
        { big: '3 秒', unit: '语音/截图', title: '终结记账 7 天放弃魔咒', sub: '一句话自动识别金额、商户与消费类目' },
        { big: '全自动', unit: '年度复盘', title: '一眼揪出隐形固定支出', sub: '自动生成月度与年度现金流可视化地图' },
        { big: '多人 AA', unit: '共享账本', title: '情侣合租清账不尴尬', sub: '自动分摊结算，基础版本永久免费' },
      ],
      closingSlogan: '每一笔去向，清晰可控',
      ctaPill: `免费体验 ${siteHost}`,
      voiceCues: [
        '年底翻开一千四百多笔零碎流水，钱到底都花去了哪里？',
        '轻记，把一整年的繁琐账单，压缩成三秒钟的清晰洞察。',
        '丢进账单截图或随口说一句，自动识别商户、金额与分类。',
        '自动生成年度现金流地图，在超预算前为你温和提醒。',
        '支持情侣与室友共享 AA 账本，基础版永久免费使用。',
        `访问 ${siteHost}，三秒理清你的年度财务。`,
      ],
    };
  }

  return {
    openingLine1: primary?.hookTitle?.slice(0, 10) || `${evShort}现场实测`,
    openingLine2: '用对比结果说话',
    heroTagline: `${name} · 核心实力`,
    heroSubtitle: '具象属性驱动 × 流程透明 × 稳定交付',
    feature1Label: '01 / 关键对比',
    feature1Title1: (primary?.category || '核心优势').slice(0, 8),
    feature1Title2: '直击真实瓶颈',
    calloutTitle: '细节可核查',
    calloutSub: '减少重复手工与隐性返工成本',
    feature2Label: '02 / 场景适配',
    feature2Title1: `${evShort.slice(0, 6)}实战`,
    feature2Title2: '开箱即可上手',
    hudBadge: '节点实测',
    hudMetric: ev?.daysUntil ? `T-${ev.daysUntil}` : '高标准',
    hudCaption: '聚焦当下真实高频痛点，交付可控',
    bentoTitle: `${name} 核心属性`,
    specs: [
      { big: '对比可见', unit: '实测验证', title: '拒绝空洞口号', sub: '在真实任务中直观体现效率与质量差距' },
      { big: '透明流', unit: '随时复核', title: '关键步骤清晰可控', sub: '高压截止期依然保持稳定交付水准' },
      { big: '开箱用', unit: '低摩擦', title: '无需漫长学习成本', sub: '直接融入当下高频工作与生活节拍' },
    ],
    closingSlogan: `${name}，让结果自己说话`,
    ctaPill: `访问 ${siteHost}`,
    voiceCues: [
      `面对${evShort}的真实任务，空口承诺不如直接看实测对比。`,
      `这是 ${name}，为解决最耗神的隐性瓶颈而打造。`,
      '把繁琐流程压缩到极致，每一步输出结果清晰可复核。',
      '没有冗余装饰，让高压节点下的交付依然稳定可控。',
      '从真实场景中打磨出来的每一处细节，开箱即可体验。',
      `访问 ${siteHost}，亲自验证这份差距。`,
    ],
  };
}

export function buildDemoAssets(
  input: ProductInput,
  selectedAngles: SellingAngle[],
  platforms: PlatformKey[]
): GeneratedAssets {
  const domain = detectDomain(input);
  const name = input.productName.trim() || '本品牌';
  const siteHost = (input.websiteUrl || 'brand.com').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const ev = input.realWorldEvent;
  const evShort = ev?.shortLabel || '12 月节点';
  const evTitle = ev?.title || '年末关键节点';
  const primary = selectedAngles[0];

  // ============== 方案 1：稿达（学术/政企 SaaS）—— 样本实测打假报告体 + 双屏 15 秒真假文献对比实验 ==============
  if (domain === 'igaoda') {
    const isCalcMode = primary?.id === 'igaoda-calc-gate';
    const assets: GeneratedAssets = {
      strategyNote: isCalcMode
        ? `放弃常规功能介绍，采用「工程门禁公开拆解 + 真实算错对比实验」形态，用“宁可拒交也不瞎猜数字”的反常识克制感建立权威。`
        : `将「${evShort}」与稿达「逐条文献溯源」属性深度咬合，打造「30 份热门速成综述真伪抽检报告 + 15 秒双屏拆穿假引文实验短片」。`,
    };

    if (platforms.includes('website') || platforms.length === 0) {
      assets.websiteArticle = isCalcMode
        ? {
            formatName: '公开工程拆解 · 对照实验',
            kicker: `工程透明日 · ${evShort}专题`,
            title: '把同一组年度统计表交给通用 AI 和稿达：为什么我们宁可“拒交”也不编造数字',
            subtitle:
              '12 月底汇报季，我们用一份含 18 项真实经营指标的原始表格做了双盲对比测试：通用大模型输出流畅却暗藏 3 处算术漂移，而稿达的核验门禁在交付前将其直接拦下。',
            eventTieIn: `结合「${evTitle}」高密度汇报场景，直接用工程对比实验展示“真实计算引擎 + 拒交门禁”。`,
            highlightBox: {
              label: '真实计算核验门禁',
              value: '0 处算术漂移',
              detail: '所有同比、环比、占比均由真实计算引擎执行，任何口径冲突在交付前自动标红阻断。',
            },
            sections: [
              {
                heading: '实验现场：看似完美的“流畅段落”，藏着 3 处致命算错',
                content:
                  '当把“前三季度营收与分项预算”直接喂给普通对话模型时，模型仅凭语言概率续写了“同比增长 18.4%”，实际真实增幅为 14.2%；更隐蔽的是，分项之和比总计凭空多出 37 万元。这类错误极具迷惑性，极易在正式述职会上造成信任事故。',
              },
              {
                heading: '稿达底层做法：把“写字”和“算账”彻底拆成两套引擎',
                content:
                  '在稿达内部，大语言模型严禁直接心算任何统计结果。系统先抽取结构化原始数据送入确定性计算引擎，得出精确指标后再回填至公文与报告正文，并由独立校验模块逐项交叉核对总分关系。',
              },
              {
                heading: '为什么保留“未通过核验不予交付”这一反常识设定？',
                content:
                  '追求 3 秒出稿很容易，但替用户承担正式场合的事实风险绝不负责。哪怕只剩最后半小时截稿，稿达也会先标明存疑数据请求确认，而不是用似是而非的漂亮话蒙混过关。',
              },
            ],
            closingCta: `完整对照测试样本与真实计算写作体验已开放至 ${siteHost}，欢迎用你手头的真实表格亲自验证。`,
            seoKeywords: ['稿达', '真实计算', '年度汇报核验', '可溯源AI写作'],
          }
        : {
            formatName: '样本抽检实测报告',
            kicker: `实测专题 · ${evShort}`,
            title: `抽检 30 份「${evShort}」热门 AI 速成文献综述：42% 的参考文献竟然查无此文`,
            subtitle:
              `临近 ${evTitle}，大量毕业生在考研冲刺与本科开题之间双线承压。稿达编辑部随机收集了 30 份由常见对话工具生成的开题综述样本，逐条核对原始数据库，结果远比想象中触目惊心。`,
            eventTieIn: `切入「${evShort}」前夕网传速成资料乱象，以实测抽检数据自然引出稿达「逐条原文锚定」核心优势。`,
            highlightBox: {
              label: '30 份速成样本实测发现',
              value: '42% 引文失真',
              detail: '包括作者与期刊错配、虚构出版年份、捏造 DOI 编号三类高频学术硬伤。',
            },
            sections: [
              {
                heading: '样本拆解：最危险的不是乱码，而是“长得像真文献”的假引用',
                content:
                  '在抽检的 30 份综述共 412 条参考文献中，有 173 条存在不同程度的失真。其中最具欺骗性的是“拼贴型假引文”——作者是领域真实学者，期刊是真实核心刊物，但那篇文章在对应年份根本从未发表过。导师只需在数据库顺手一搜，整份开题报告便会被打回重写。',
              },
              {
                heading: '从源头杜绝：稿达如何做到每一条引用直连原文出处',
                content:
                  '稿达不靠记忆背诵参考文献，而是在写作链路中先检索权威原始文献库，建立段落论点与原文出处的强绑定关系。每一句引用都附带可点击核对的原文依据；若检索不到足够支撑，系统会明确提示缺口，绝不凭空编造凑数。',
              },
              {
                heading: '附：考前与开题双线作战的 2 分钟快速自查法',
                content:
                  '如果你手头已有初稿，建议优先核查三类高危位置：① 带有精确百分比或样本量的句子；② 近两年发表的新文献年份与卷期号；③ 二手转引的经典理论原话。也可以直接导入稿达完成逐条溯源复核。',
              },
            ],
            closingCta: `访问 ${siteHost} 即可体验原文级溯源写作与开题核验，愿你在 ${evShort} 节点少走一次返工弯路。`,
            seoKeywords: ['稿达', evShort, '文献溯源', '开题报告核验'],
          };
    }

    if (platforms.includes('xiaohongshu')) {
      assets.xiaohongshu = {
        titles: [
          { title: `实测 30 份「${evShort}」AI 综述：42% 引文查无此文`, reason: '以实测调查数据开场，远胜普通科普说教。' },
          { title: '最怕的不是写得慢，而是导师一查发现文献是编的', reason: '直击高校与科研人群真实冷汗瞬间。' },
          { title: '一份“长得像真文献”的 AI 假引用长什么样？', reason: '具象化展示学术风险，收藏转发率极高。' },
        ],
        body: `临近 ${evShort}，不少同学一边冲刺备考、一边赶交开题综述，随手让通用对话工具生成参考文献。\n\n我们抽检了 30 份这类速成样本（共 412 条引文），逐条对照数据库后发现：高达 42% 的参考文献存在失真。\n\n最隐蔽的陷阱叫「拼贴型假引文」——真实教授名字 + 真实核心期刊名 + 虚构出来的论文标题与年份，肉眼扫过去天衣无缝，导师数据库一查当场露馅。\n\n这也是稿达坚持三条死标准的原因：\n1. 引用逐条直连原始文献原文，不靠模型背诵编造；\n2. 统计结果由真实计算引擎算出，不靠概率猜数字；\n3. 未通过核验门禁，系统坚决不予交付。\n\n完整实测样例与在线核验入口已上线 ${siteHost}，建议收藏留作交稿前最后一道防线。`,
        hashtags: ['#稿达', `#${evShort.replace(/\s+/g, '')}`, '#文献溯源', '#开题报告'],
        slides: [
          {
            pageType: 'cover',
            kicker: '实测抽检 · 30 份样本',
            headline: '42% 的速成引文查无此文',
            subline: `「${evShort}」前夕，我们逐条核对了 412 条 AI 生成参考文献`,
            bullets: ['拼贴型假引文肉眼极难察觉', `实测方：稿达官方 (${siteHost})`],
            footerNote: '滑动看 3 类最隐蔽的假引用标本',
          },
          {
            pageType: 'pain',
            kicker: '标本拆解 · 3 类高危假引文',
            headline: '长得越像真的，越容易返工',
            subline: '通用大模型靠概率续写，极易制造以下三类学术雷区',
            bullets: ['真作者 + 真期刊 + 捏造出来的论文标题', '年份与卷期号张冠李戴，DOI 指向无关文章', '统计样本量与百分比靠语言顺手编造'],
            footerNote: '稿达样本实验室记录',
          },
          {
            pageType: 'value',
            kicker: '破局机制 · 先溯源再落笔',
            headline: '逐条锚定原文，未核验不交付',
            subline: '把查伪工作从人工通宵前置为系统硬门禁',
            bullets: ['每条引用绑定原始文献出处，一键回溯核对', '所有统计指标交由真实计算引擎运算', '核验不通过直接拦截标红，绝不硬凑交付'],
            footerNote: `机制可在 ${siteHost} 实时体验`,
          },
          {
            pageType: 'cta',
            kicker: '交稿前 2 分钟自查法',
            headline: '别替不可控的工具签字',
            subline: '覆盖开题报告、文献综述、讲话稿与年度公文',
            bullets: ['重点抽查带精确数字与近两年年份的引文', `前往 ${siteHost} 运行逐条原文溯源`, '把有限时间留给真正的研究与备考'],
            footerNote: '稿达官方出品 · 欢迎收藏',
          },
        ],
        imagePrompt: `Editorial overhead photograph of printed academic paper pages with clean red proofreader annotations beside a minimalist laptop on a calm light-gray desk, architectural daylight, crisp realism, no readable garbled text`,
        complianceTips: ['实测样本数字建议标注为“内部测试样本统计”，保持严谨客观口径。'],
      };
    }

    if (platforms.includes('douyin')) {
      assets.douyin = {
        shootingStyle: '双屏 15 秒真假文献极速打假实验（快切红圈标注 + 原文溯源反转）',
        hooks: [
          {
            hook: '你敢信吗？这段看起来极其专业的参考文献，3 条里居然有 2 条根本不存在。',
            visualTip: '特写一段 AI 生成的漂亮综述，红笔/红框咔咔圈出 2 条文献并弹出“查无此文”印章',
            reason: '第一秒直接制造视觉冲击与悬念，完全打破“念通知”式无聊开头。',
          },
          {
            hook: '抽检了 30 份考研冲刺期网传速成开题报告，结果让人后背发凉。',
            visualTip: '快速闪切数据库检索 0 结果的界面实录',
            reason: '用真实实验感抓住高校与科研受众。',
          },
          {
            hook: '为什么导师看一眼你的参考文献，就知道是不是 AI 胡编的？',
            visualTip: '放大某条“真学者 + 假年份”的拼贴文献',
            reason: '以揭秘视角引发强烈好奇与完播。',
          },
        ],
        estimatedSeconds: 36,
        fullVoiceover:
          '你敢信吗？这段看着极其专业的综述，3 条参考文献里竟有 2 条在数据库根本查不到。真教授名字、真核心期刊，但年份和标题全是拼贴出来的。临近考研和开题截止，交上去只要导师随手一搜，整份稿子就得推倒重来。所以我们在做稿达时立了条死规矩：不靠模型背书，每一条引用必须逐条锚定真实原文，每一个统计数字必须由真实计算引擎算出，没过核验门禁坚决不交付。去 igaoda.cn，用你自己的题目试一次逐条溯源。',
        jianyingText:
          '这段看着极其专业的综述，3条引文竟有2条查无此文\n真学者配真期刊，年份和标题却是模型拼贴出来的\n临近考研与开题截止，导师随手一查就得全文返工\n所以稿达立了条死规矩：每一条引用必须直连真实原文\n每一个统计数字必须由真实计算引擎算出\n未通过核验门禁，系统坚决不交付\n去 igaoda.cn，亲自体验逐条溯源写作',
        scenes: [
          {
            sceneNo: 1,
            timeRange: '00:00-00:05',
            visual: '紧盯屏幕一段“完美综述”特写，红框接连弹击 2 条引文并盖上「查无此文」标签',
            voiceover: '这段看着极其专业的综述，3 条文献里竟有 2 条根本不存在。',
            onScreenText: '3条引文 · 2条查无此文',
            audioTip: '清脆鼠标点击 + 轻微警报短音',
          },
          {
            sceneNo: 2,
            timeRange: '00:05-00:13',
            visual: '左右双屏对比：左屏放大“真作者+假年份”拼贴细节，右屏数据库搜索显示 0 条记录',
            voiceover: '真学者、真期刊，年份和标题却是概率拼出来的，导师随手一查就露馅。',
            onScreenText: '最隐蔽：拼贴型假引文',
            audioTip: '紧凑低频鼓点进入',
          },
          {
            sceneNo: 3,
            timeRange: '00:13-00:23',
            visual: '画面骤亮切入稿达真实界面：点击文中角标，右侧丝滑滑出对应原始文献高亮段落',
            voiceover: '稿达反其道而行：每一条引用都直接锚定文献原文，点开就能核对出处。',
            onScreenText: '逐条直连 · 原文高亮',
            audioTip: '利落机械确认声',
          },
          {
            sceneNo: 4,
            timeRange: '00:23-00:31',
            visual: '界面演示统计计算引擎自动演算 + 核验门禁亮起绿色通过标',
            voiceover: '统计数字来自真实计算，没过核验门禁，系统宁可拦截也绝不胡编交付。',
            onScreenText: '未通过核验 · 绝不交付',
            audioTip: '音乐稳步推向收束',
          },
          {
            sceneNo: 5,
            timeRange: '00:31-00:36',
            visual: '极简白底黑字品牌落版：`稿达 · igaoda.cn`',
            voiceover: `去 ${siteHost}，用你的真实题目试一次可溯源写作。`,
            onScreenText: siteHost,
            audioTip: '干净尾音收住',
          },
        ],
        videoTitle: '3 条 AI 参考文献里 2 条查无此文？15 秒看懂什么是逐条原文溯源',
        hashtags: ['#稿达', '#学术写作', '#开题报告', '#可溯源AI'],
        pinnedComment: `【稿达官方】视频中演示的「逐条文献原文锚定」与「真实计算核验」已全量上线 ${siteHost}，可直接粘贴你的草稿体验查伪。`,
        replyScripts: [
          `关于文献范围：支持主流学术文献与公开资料逐条溯源，所有引用均可直接查看对应原文出处。`,
          `关于统计计算：数据运算由独立计算引擎完成，避免语言模型概率编造数字。`,
        ],
      };
    }

    assets.appleVideo = buildFallbackAppleVideo(input, selectedAngles);
    return assets;
  }

  // ============== 方案 2：冰萃 Go（消费硬件）—— 凌晨 6:15 现场微纪录体 + ASMR 静音感官对比短片 ==============
  if (domain === 'coffee') {
    const assets: GeneratedAssets = {
      strategyNote: `彻底放弃推销叫卖，围绕「${evShort}」凌晨自习/早起冲刺场景，打造「凌晨 6:15 微纪录片 + 90 秒静音 ASMR 物理萃取实验」，让 90 秒与 360g 自己说话。`,
    };

    if (platforms.includes('website') || platforms.length === 0) {
      assets.websiteArticle = {
        formatName: '时间切片微纪录 · 物理原理拆解',
        kicker: `场景纪实 · 06:15 AM`,
        title: `凌晨 6:15 的「${evShort}」书桌：从按下开关到第一口丝滑冷萃，只需要 90 秒`,
        subtitle:
          '冬天的清晨六点，外卖软件一片灰色，滚烫的速溶苦涩难咽，而提前 12 小时冷藏的冷萃你昨晚又忘了泡。这就是我们把微压真空舱塞进 360g 杯身的真实理由。',
        eventTieIn: `把「${evShort}」早起冲刺的真实物理瞬间，与“90 秒微压冷萃 + 360g 静音随行”精准咬合。`,
        highlightBox: {
          label: '冷萃耗时物理压缩',
          value: '12 小时 → 90 秒',
          detail: '微压真空加速低温水分子渗透咖啡粉细胞壁，提速 480 倍同时拒绝高温焦苦。',
        },
        sections: [
          {
            heading: '06:15 AM：一杯好咖啡不该要求你提前一晚就记得准备',
            content:
              '传统冷萃之所以风味干净顺滑，是因为冷水慢萃避开了高温析出的焦苦物质；但代价是整整 8～12 小时的冰箱等待。对高强度冲刺期的人而言，最缺的恰恰是这份提前量。',
          },
          {
            heading: '90 秒的物理秘密：把咖啡馆微压实验室缩小到 360g',
            content:
              '冰萃 Go 在双层保冰杯体内集成了微型负压萃取舱。按下开关后，舱内周期性建立轻柔微压差，让冰水快速穿透每一颗研磨粉粒；无需沸水、无需插电，90 秒即可萃出油脂绵密、回甘干净的纯正冷萃。',
          },
          {
            heading: '从自习室到高铁小桌板：安静、轻盈、单杯约 3 元',
            content:
              '360g 的重量几乎等同于一瓶小矿泉水，Type-C 充满一次可连续萃取 15 杯。不绑定高价定制胶囊，任何你喜欢的精品咖啡粉都能用，把日复一日的提神开销从外卖 30 元拉回到单杯 3 元。',
          },
        ],
        closingCta: `完整技术参数与 3 组官方风味粉水配方已上线 ${siteHost}。`,
        seoKeywords: ['冰萃Go', '90秒便携冷萃', '微压萃取', evShort],
      };
    }

    if (platforms.includes('xiaohongshu')) {
      assets.xiaohongshu = {
        titles: [
          { title: '凌晨 6:15 书桌实录：把 12 小时冷萃缩成 90 秒', reason: '强时间画面感，自带高级生活方式调性。' },
          { title: '90 秒挑战 12 小时：360g 杯子里的微压物理实验', reason: '硬核技术拆解，引发理性消费群体好奇。' },
          { title: '告别融冰外卖美式：自习室里的 90 秒无声清醒搭子', reason: '紧扣节点高频真实痛点。' },
        ],
        body: `冬天早上 6:15，外卖还没开门，传统冷萃又总忘记提前 12 小时泡进冰箱。\n\n我们把微压真空萃取舱装进了 360g 的随行杯里：加入普通冰水和你喜欢的咖啡粉，按一下开关，看着细腻气泡在真空压差下缓缓翻涌——90 秒后，就是一杯顺滑不焦苦的冰冷萃。\n\n几个真实的物理数字：\n· 萃取提速 480 倍（12 小时 → 90 秒）\n· 整机仅重 360g，装进通勤包毫无存在感\n· Type-C 满电连萃 15 杯，高铁/露营/自习室免插电\n· 不绑胶囊，自选精品豆单杯约 3 元\n\n产品结构拆解与官方冲煮参数表已发布在 ${siteHost}。`,
        hashtags: ['#冰萃Go', '#便携冷萃', '#工位咖啡', '#工业设计'],
        slides: [
          {
            pageType: 'cover',
            kicker: '06:15 AM · 90 秒实验',
            headline: '12 小时冷萃，缩至 90 秒',
            subline: '微压真空萃取 × 360g 随行杯身 × 单杯约 3 元',
            bullets: ['冰水直萃，无需热水与插座', `官方详情：${siteHost}`],
            footerNote: '滑动看 480 倍提速的物理结构',
          },
          {
            pageType: 'pain',
            kicker: '真实瞬间 · 06:15 AM',
            headline: '好喝与等待，不再二选一',
            subline: '当清晨急需清醒，传统方案总差一口气',
            bullets: ['外卖冰美式：未营业或送到时冰已化淡', '传统冷萃壶：需要提前 12 小时放冰箱', '速溶黑咖啡：高温冲泡焦苦酸涩难入口'],
            footerNote: '冰萃 Go 场景观察',
          },
          {
            pageType: 'value',
            kicker: '物理拆解 · 微压真空舱',
            headline: '为什么 90 秒能萃出绵密油脂',
            subline: '用柔和压差代替漫长静置时间',
            bullets: ['周期性负压加速冷水渗透咖啡细胞壁', '全程低温锁住花果香，减少苦涩单宁析出', 'Type-C 满电续航 15 杯，双层保冰防漏'],
            footerNote: '360g 轻量机身实测参数',
          },
          {
            pageType: 'cta',
            kicker: '官方配方卡 · 自由选豆',
            headline: '把咖啡馆装进 360g 背包',
            subline: '不绑定昂贵耗材，通用中细研磨咖啡粉即可',
            bullets: ['浅烘耶加：15g 粉 + 220ml 冰水 · 90 秒', '深烘拿铁基底：18g 粉 + 120ml 冰水 + 鲜奶', `访问 ${siteHost} 获取完整风味手册`],
            footerNote: '冰萃 Go 官方发布',
          },
        ],
        imagePrompt: `Minimalist early morning 6:15 AM study desk by a frosted window, matte black 360g portable vacuum cold brew coffee tumbler extracting golden-brown crema swirls in cold water, soft natural blue-hour light, Leica editorial photography, no text`,
        complianceTips: ['单杯成本约 3 元建议注明“按常规精品咖啡粉 15g 折算”。'],
      };
    }

    if (platforms.includes('douyin')) {
      assets.douyin = {
        shootingStyle: '无说教 ASMR 感官微纪录（前 8 秒零口播纯物理声效 + 90 秒计时器特写）',
        hooks: [
          {
            hook: '（前 5 秒零说话，只有凌晨翻书声 + 冰块落杯清脆声 + 微压开关“滴”一声）',
            visualTip: '昏暗温暖台灯下，冰块落入透明萃取舱，屏幕角落出现极简时间码 06:15 AM',
            reason: '极度反套路的沉浸感官开场，在嘈杂信息流里用“安静和质感”瞬间留人。',
          },
          {
            hook: '90 秒，挑战冰箱里泡了 12 小时的冷萃，画面直接给答案。',
            visualTip: '透明杯中深琥珀色咖啡液在微压下剧烈翻涌的微距慢动作',
            reason: '液体翻涌微距镜头自带极强视觉停留力。',
          },
          {
            hook: '冬天的早六点，如何花 3 块钱在书桌上做出一杯冰冷萃？',
            visualTip: '单手倒出丝滑冷萃液，泡沫绵密挂壁',
            reason: '画面与理性成本双结合。',
          },
        ],
        estimatedSeconds: 34,
        fullVoiceover:
          '（前 5 秒保留冰块落杯与微压气泡声）凌晨六点十五分，不必等外卖开门，也不必提前十二小时把壶放进冰箱。加一勺喜欢的咖啡粉和普通冰水，轻按开关，微压真空舱在九十秒内完成低温萃取。三百六十克随行机身，满电连做十五杯，没有高温焦苦，只有干净顺滑的第一口清醒。冰萃 Go，九十秒，随时开局。',
        jianyingText:
          '凌晨六点十五分，外卖还没开门\n不必提前十二小时等待冷藏\n普通冰水加一勺咖啡粉，轻按开关\n微压真空舱九十秒低温现萃\n三百六十克随行机身，满电续航十五杯\n没有高温焦苦，只有干净顺滑的第一口清醒\n冰萃 Go，九十秒，随时开局',
        scenes: [
          {
            sceneNo: 1,
            timeRange: '00:00-00:06',
            visual: '暖色台灯微距：书页轻翻，两颗冰块落入杯中，左上角浮现极简时钟 06:15',
            voiceover: '（零人声，保留纯环境与冰块碰撞 ASMR 音效）',
            onScreenText: '06:15 AM',
            audioTip: '高保真收音：翻书声 + 清脆冰块撞击声',
          },
          {
            sceneNo: 2,
            timeRange: '00:06-00:14',
            visual: '俯拍倒入一勺咖啡粉与冰水，指尖轻按顶部金属键，右上角启动 00:00 → 01:30 极速计时器',
            voiceover: '不必等外卖，也不必提前十二小时冷藏，只需冰水与咖啡粉。',
            onScreenText: '12小时 → 90秒',
            audioTip: '清脆按键音 + 微压舱轻柔低频运转声',
          },
          {
            sceneNo: 3,
            timeRange: '00:14-00:22',
            visual: '超微距侧拍：真空负压驱动琥珀色咖啡液与细密绵密气泡在透明舱内翻滚升腾',
            voiceover: '微压真空在九十秒内完成低温萃取，锁住香气，拒绝焦苦。',
            onScreenText: '微压真空 · 低温不苦',
            audioTip: '细腻液体翻涌声 + 极克制大提琴低音垫底',
          },
          {
            sceneNo: 4,
            timeRange: '00:22-00:29',
            visual: '一镜丝滑转场：从书桌拿起 360g 机身装入背包侧袋，下一帧已在高铁小桌板倒出冷萃',
            voiceover: '仅重三百六十克，满电续航十五杯，从书桌到差旅随时出杯。',
            onScreenText: '360g · 续航 15 杯',
            audioTip: '轻快节拍收束',
          },
          {
            sceneNo: 5,
            timeRange: '00:29-00:34',
            visual: '极简冷灰落版：单杯丝滑冷萃特写 + `冰萃 Go` 与官网',
            voiceover: '冰萃 Go，九十秒，随时清醒开局。',
            onScreenText: siteHost,
            audioTip: '冰块轻晃尾音自然淡出',
          },
        ],
        videoTitle: '06:15 AM 书桌微纪录：把 12 小时冷萃压缩成 90 秒的声音与画面',
        hashtags: ['#冰萃Go', '#冷萃咖啡', '#ASMR', '#工业设计'],
        pinnedComment: `【冰萃 Go 官方】视频同款粉水比（15g 中浅烘粉 + 220ml 冰水，萃取 90 秒）及完整技术参数均已公开在 ${siteHost}。`,
        replyScripts: [
          `关于清洗：萃取舱支持直接清水冲洗，整机无复杂死角，30 秒即可洗净。`,
          `关于续航与耗材：Type-C 满电可萃 15 杯，不绑定专用胶囊，市面常规中细研磨咖啡粉皆可使用。`,
        ],
      };
    }

    assets.appleVideo = buildFallbackAppleVideo(input, selectedAngles);
    return assets;
  }

  // ============== 方案 3：轻记（效率财务软件）—— 年度 1,420 笔账单盲盒解剖体 + 3 秒账单瀑布流短片 ==============
  if (domain === 'finance') {
    const assets: GeneratedAssets = {
      strategyNote: `紧扣「${evShort}」年终复盘心理，摒弃枯燥功能列举，改用「1,420 笔零碎消费盲盒解剖报告 + 3 秒瀑布流极速算账短片」直观放大自动分类爽感。`,
    };

    if (platforms.includes('website') || platforms.length === 0) {
      assets.websiteArticle = {
        formatName: '年度账单盲盒解剖专题',
        kicker: `数据解剖 · ${evShort}`,
        title: '把一年 1,420 笔零碎消费丢进轻记：3 秒挖出最隐蔽的 3 个「隐形吞金兽」',
        subtitle:
          '每年年底翻看年度账单，大多数人都会产生同一种错觉：“我今年根本没买什么大件，钱到底去哪了？”我们拿一份真实脱敏的年消费流水做了一次 3 秒自动解剖。',
        eventTieIn: `借势「${evTitle}」财务复盘刚需，用一份真实流水解剖案例展示“3 秒自动归类 + 现金流地图”。`,
        highlightBox: {
          label: '1,420 笔零碎流水解剖耗时',
          value: '3.0 秒自动归类',
          detail: '手工拉 Excel 约需 2.5 小时；导入轻记 3 秒自动聚合同类小额高频支出与忘记退订的扣费。',
        },
        sections: [
          {
            heading: '盲盒拆开：吞掉年支出 31% 的，全是不超过 40 元的小额高频项',
            content:
              '在这份 1,420 笔脱敏流水里，单笔超 2000 元的大额消费只占 19%；真正掏空余额的，是每天看似无害的 3 类隐形吞金兽——高频即时配送与饮品（占比 14.8%）、忘记取消的 7 个自动续费会员（全年 ¥1,680）、以及深夜零散冲动下单（占比 11.2%）。',
          },
          {
            heading: '为什么以前没人能坚持复盘？因为手工分类本身就反人性',
            content:
              '普通记账工具要求你在付款后打开 App、选二级分类、手敲金额与备注。轻记把整条动作压到极限：平时随口说一句语音即可自动拆解商户与类目，年底直接丢进微信/支付宝账单截图或导出文件，3 秒吐出完整月度现金流热力图。',
          },
          {
            heading: '不止事后盘点：在新一年第 18 天帮你温和踩住刹车',
            content:
              '复盘的目的不是自责，而是让明年更从容。轻记会根据你的月度节奏动态测算消费速率，在快要超支前给出温和预警；合租与伴侣共同开销也能一键开启共享 AA 账本，账目清清楚楚。',
          },
        ],
        closingCta: `基础版永久免费，前往 ${siteHost} 导入你的年度流水，3 秒看清全年资金去向。`,
        seoKeywords: ['轻记', '年度账单复盘', '自动记账', '现金流管理'],
      };
    }

    if (platforms.includes('xiaohongshu')) {
      assets.xiaohongshu = {
        titles: [
          { title: '解剖一年 1,420 笔流水：3 秒揪出 3 个隐形吞金兽', reason: '具体数字 + 悬念感，极契合年底复盘心态。' },
          { title: '没买大件却攒不下钱？看这份 3 秒自动生成的账单解剖', reason: '戳中职场人年底最大财务困惑。' },
          { title: '手工拉表 2 小时 vs 轻记 3 秒：年度账单正确打开方式', reason: '强效率对比，直观呈现工具价值。' },
        ],
        body: `每年到了年底看年度账单，总觉得自己今年挺克制、没买什么大件，余额却还是见底。\n\n我们把一份 1,420 笔脱敏流水丢进轻记，3 秒自动归类后，答案一目了然——吞掉全年支出 31% 的，几乎全是单笔不到 40 元的小额高频消费：\n\n01 / 忘记关掉的 7 个自动续费会员（一年悄无声息扣走 ¥1,680）\n02 / 高频即时配送与饮品（积少成多占去 14.8%）\n03 / 深夜 23 点后的零散情绪消费（占比 11.2%）\n\n比起立一个坚持不到 7 天的手工记账 Flag，把繁琐归类交给工具，平时一句话语音记账、月底 3 秒看一眼现金流地图，才是能坚持一整年的方式。\n\n轻记基础版永久免费，入口在 ${siteHost}，趁年底给自己做一次 3 秒财务体检吧。`,
        hashtags: ['#轻记', '#年度账单', '#极简理财', '#年终复盘'],
        slides: [
          {
            pageType: 'cover',
            kicker: '账单盲盒解剖 · 1,420 笔样本',
            headline: '3 秒挖出年度 3 大吞金兽',
            subline: '没买大件却攒不下钱，真相藏在小额高频流水里',
            bullets: ['1,420 笔零碎消费 3 秒自动归类', `轻记官方实测 (${siteHost})`],
            footerNote: '滑动看完整解剖结果',
          },
          {
            pageType: 'pain',
            kicker: '解剖结果 · 消失的 31%',
            headline: '最隐蔽的 3 笔隐形流失',
            subline: '单笔都不超过 40 元，年底汇总却触目惊心',
            bullets: ['7 个忘记取消的自动续费：全年 ¥1,680', '高频外卖与饮品配送：占全年支出 14.8%', '深夜零散小额下单：占全年支出 11.2%'],
            footerNote: '脱敏样本数据统计',
          },
          {
            pageType: 'value',
            kicker: '3 秒工作流 · 拒绝繁琐',
            headline: '不靠毅力，靠极低摩擦',
            subline: '把 6 步手工录入压缩成一句话或一张截图',
            bullets: ['语音速记：说一句自动拆解金额/商户/类目', '账单导入：微信支付宝流水 3 秒出现金流图', '前置提醒：预算临近红线前温和预警'],
            footerNote: '基础版永久免费',
          },
          {
            pageType: 'cta',
            kicker: '年底 3 秒财务体检',
            headline: '让新一年每一笔去向清晰',
            subline: '支持个人独享与情侣 / 室友共享 AA 账本',
            bullets: ['前往官网导入近 3 个月或全年账单', '一键揪出长期闲置的自动扣费订阅', `立即体验：${siteHost}`],
            footerNote: '轻记官方出品',
          },
        ],
        imagePrompt: `Clean minimalist financial dashboard visualization on a sleek tablet resting on an oak desk, warm winter morning sunlight, subtle monochrome bar chart aesthetic, calm editorial photography, no text`,
        complianceTips: ['案例中的 1,420 笔流水与比例请标明为“脱敏测试样本”，确保合规透明。'],
      };
    }

    if (platforms.includes('douyin')) {
      assets.douyin = {
        shootingStyle: '账单瀑布流极速解剖（节奏卡点数据弹跳 + 3 秒归类分屏计时）',
        hooks: [
          {
            hook: '全年 1,420 笔消费，手工拉 Excel 要两个半小时，丢进这里只要 3 秒。',
            visualTip: '漫长微信账单疯狂向下滚动，突然一帧吸入图标，3 秒炸出极简分类饼图',
            reason: '极强的视觉节奏对比，瞬间建立“极速省事”的心智。',
          },
          {
            hook: '明明今年没买什么大件，为什么存款还是少了一半？3 秒拆穿真相。',
            visualTip: '大字跳出 “31% 隐形小额流失” 动态柱状图',
            reason: '精准击中年底人人自危的消费盲区。',
          },
          {
            hook: '你手机里，藏着几个早就不看却每月照扣的自动续费会员？',
            visualTip: '屏幕列出 7 项连续 12 个月扣款条目，汇总跳出 ¥1,680',
            reason: '极具现实痛感，引发立刻自查的冲动。',
          },
        ],
        estimatedSeconds: 35,
        fullVoiceover:
          '全年一千四百二十笔零碎消费，手工对账要两个半小时，丢进轻记只要三秒。你看，吞掉一年三成支出的根本不是大件，而是七个忘记退订的自动续费、高频即时外卖，和深夜顺手下单的小额零头。平时只要随口说一句语音，或者丢进账单截图，三秒自动分类成图，快超预算前还会提前温和提醒，情侣合租也能一起 AA。基础版永久免费，去 qingji.app 给今年做一次三秒体检。',
        jianyingText:
          '全年1420笔零碎消费，丢进轻记只要3秒\n吞掉一年三成支出的，根本不是大件\n而是忘记退订的7个会员和无数小额高频消费\n平时随口一句语音，或丢进账单截图\n3秒自动识别商户与分类，生成年度现金流地图\n超预算前温和提醒，支持情侣室友共享AA\n基础版永久免费，去 qingji.app 三秒理清今年账单',
        scenes: [
          {
            sceneNo: 1,
            timeRange: '00:00-00:05',
            visual: '超长微信/支付宝账单瀑布流极速下滚，画面中央醒目跳出数字：1,420 笔',
            voiceover: '全年一千四百二十笔零碎消费，手工拉表要两小时，丢进这里只要三秒。',
            onScreenText: '1,420 笔 · 3 秒归类',
            audioTip: '快速滚轮音效 + 清脆 3 秒倒计时滴答',
          },
          {
            sceneNo: 2,
            timeRange: '00:05-00:14',
            visual: '界面瞬间收束成极简财务地图，高亮弹出 3 块隐形支出（自动续费 ¥1,680 / 即时配送 / 深夜零头）',
            voiceover: '吞掉一年三成支出的不是大件，而是忘记关掉的自动续费和小额高频消费。',
            onScreenText: '31% 隐形吞金兽',
            audioTip: '节奏明快电子节拍切入',
          },
          {
            sceneNo: 3,
            timeRange: '00:14-00:23',
            visual: '左右分屏实测：左侧语音说出“午饭面条 28”，右侧 3 秒自动生成带商户图标的精致账目卡',
            voiceover: '平时随口说一句或丢进账单截图，三秒自动分类，不用再靠毅力死撑。',
            onScreenText: '一句话 · 3 秒记完',
            audioTip: '清脆语音识别叮咚音',
          },
          {
            sceneNo: 4,
            timeRange: '00:23-00:30',
            visual: '展示月度预算进度条温和提示 + 双人共享 AA 账本自动结算画面',
            voiceover: '快超预算前温和提醒，情侣和室友合租也能自动算清 AA。',
            onScreenText: '预算预警 · 共享 AA',
            audioTip: '轻快过渡',
          },
          {
            sceneNo: 5,
            timeRange: '00:30-00:35',
            visual: '纯白极简落版：`轻记 · 基础版永久免费` + `qingji.app`',
            voiceover: `基础版永久免费，去 ${siteHost} 给今年做一次三秒体检。`,
            onScreenText: siteHost,
            audioTip: '干净收尾',
          },
        ],
        videoTitle: '1,420 笔年度账单 3 秒解剖：钱到底被哪 3 个隐形吞金兽花掉了？',
        hashtags: ['#轻记', '#年度账单', '#自动记账', '#效率工具'],
        pinnedComment: `【轻记官方】基础版永久免费，访问 ${siteHost} 即可体验账单 3 秒归类与年度现金流报表，数据支持随时本地导出。`,
        replyScripts: [
          `关于隐私安全：账单仅用于本人账户可视化分析，支持一键清理与导出，绝不向第三方共享。`,
          `关于收费：个人日常记账、语音速记与年度报表基础功能永久免费。`,
        ],
      };
    }

    assets.appleVideo = buildFallbackAppleVideo(input, selectedAngles);
    return assets;
  }

  // ============== 通用兜底（自定义新产品时，也按「双方案对照实测」原创体裁生成，拒绝八股） ==============
  const assets: GeneratedAssets = {
    strategyNote: `已围绕「${evShort}」与「${primary?.hookTitle || name}」构建对照实测型官方内容包（接入 Gemini API Key 后将实时按你的商品细节完全原创定制）。`,
  };

  if (platforms.includes('website') || platforms.length === 0) {
    assets.websiteArticle = {
      formatName: '双方案对照实测专题',
      kicker: `实测观察 · ${evShort}`,
      title: primary?.hookTitle || `同一项「${evShort}」任务对照实测：${name} 带来的真实效率差`,
      subtitle: `我们没有罗列枯燥的功能清单，而是直接把「${evShort}」中最耗时的一道真实工序，分别用传统手工方式和 ${name} 跑了一遍全流程对比。`,
      eventTieIn: `聚焦「${evTitle}」真实业务瓶颈，用对比结果凸显 ${name} 核心属性。`,
      highlightBox: {
        label: '核心实测亮点',
        value: primary?.category || '前后对比实测',
        detail: primary?.productSupport || `${name} 直接化解最容易引发返工的关键环节。`,
      },
      sections: [
        {
          heading: '对照起点：传统方式究竟把时间消耗在了哪里？',
          content: `${primary?.customerVoice || '进入高压节点后，重复性核对与繁琐操作占据了大量核心精力。'} 真正的效率杀手往往不是难度太高，而是流程割裂导致的反复切换与返工。`,
        },
        {
          heading: `实测变化：${name} 介入后的关键转折点`,
          content: `在完整测试中，${name} 依托「${primary?.productSupport || '核心产品能力'}」，把原本需要多步人工串联的动作压缩为清晰可控的闭环，每一步输出都支持即时复核。`,
        },
      ],
      closingCta: `欢迎前往 ${siteHost} 用你手头的真实场景亲自对比验证。`,
      seoKeywords: [name, evShort, '对比实测', '官方专题'],
    };
  }

  if (platforms.includes('xiaohongshu')) {
    assets.xiaohongshu = {
      titles: [
        { title: primary?.hookTitle?.slice(0, 24) || `${evShort}实测对比：${name}真实差距`, reason: '以实测对比建立信任。' },
        { title: `别只看功能表：放进「${evShort}」真实任务里的 10 分钟实测`, reason: '场景化呈现。' },
      ],
      body: `比起列一长串功能介绍，我们更倾向于把 ${name} 直接放进「${evShort}」的真实任务里做一次对照实测。\n\n核心差异非常直观：${primary?.productSupport || '核心流程化繁为简、结果清晰可核查'}。\n\n详细说明与在线体验入口见 ${siteHost}。`,
      hashtags: [`#${name}`, `#${evShort.replace(/\s+/g, '')}`, '#实测对比'],
      slides: [
        { pageType: 'cover', kicker: '对照实测', headline: `${name} 现场对比`, subline: `${evShort}真实任务全流程记录`, bullets: [primary?.productSupport?.slice(0, 28) || '核心优势实测可见', siteHost], footerNote: `${name} 官方实测` },
        { pageType: 'pain', kicker: '传统流程卡点', headline: '时间都耗在了反复切换', subline: '节点越紧，割裂流程越容易出差错', bullets: ['步骤分散耗时', '缺乏自动复核', '返工成本居高不下'], footerNote: '实测观察' },
        { pageType: 'value', kicker: '关键转折', headline: `${name} 的闭环解法`, subline: '以真实产品属性直击瓶颈', bullets: ['核心动作一步直达', '过程透明随时复核', `体验入口：${siteHost}`], footerNote: `${name} 官方出品` },
      ],
      imagePrompt: `Clean editorial product photography for ${name} on a calm minimalist workspace, crisp daylight, authentic realism, no text`,
      complianceTips: ['接入 Gemini API Key 后将根据你的自定义商品属性实时原创独一无二的结构与脚本。'],
    };
  }

  if (platforms.includes('douyin')) {
    assets.douyin = {
      shootingStyle: '左右分屏对照实测（传统做法 vs 产品方案实时同屏对比）',
      hooks: [{ hook: `同一项${evShort}任务，左边传统做法，右边用 ${name}，直接看差距。`, visualTip: '屏幕一分为二同步启动计时器', reason: '分屏实测直观无废话。' }],
      estimatedSeconds: 32,
      fullVoiceover: `同一项${evShort}任务，左边按传统步骤慢慢推进，右边直接用 ${name}。不用复杂说明，画面里的计时器和最终结果就是最好的答案。访问 ${siteHost} 亲自试试。`,
      jianyingText: `同一项${evShort}任务，直接双屏对比\n左边传统做法，右边用 ${name}\n不用复杂口号，计时器和结果自己说话\n访问 ${siteHost} 亲自验证`,
      scenes: [
        { sceneNo: 1, timeRange: '00:00-00:06', visual: '屏幕严格一分为二，左右同步按下计时器开始同一任务', voiceover: `同一项${evShort}任务，左右双屏直接看差距。`, onScreenText: '双屏实测开始', audioTip: '清脆起跑计时音' },
        { sceneNo: 2, timeRange: '00:06-00:16', visual: '左屏卡在繁琐切换与核对，右屏通过核心功能流畅推进', voiceover: '传统方式总把时间耗在反复核对，而核心流程其实可以一步闭环。', onScreenText: '省去隐性返工', audioTip: '轻快节拍' },
        { sceneNo: 3, timeRange: '00:16-00:26', visual: '右屏率先亮出清晰规范的最终交付结果，计时器定格', voiceover: '每一步结果透明可复核，高压节点也能稳妥交付。', onScreenText: '结果清晰可控', audioTip: '确认提示音' },
        { sceneNo: 4, timeRange: '00:26-00:32', visual: `极简落版：${name} + ${siteHost}`, voiceover: `去 ${siteHost}，用你自己的真实任务测一次。`, onScreenText: siteHost, audioTip: '干净收尾' },
      ],
      videoTitle: `双屏实测：在「${evShort}」真实任务里，${name} 究竟省下了什么`,
      hashtags: [`#${name}`, '#实测对比'],
      pinnedComment: `【${name} 官方】欢迎前往 ${siteHost} 用真实场景体验测试。`,
      replyScripts: [`完整能力与说明均已在 ${siteHost} 公开展示。`],
    };
  }

  assets.appleVideo = buildFallbackAppleVideo(input, selectedAngles);
  return assets;
}
