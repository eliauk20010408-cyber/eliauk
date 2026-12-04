import { AppleVideoBlueprint, GeneratedAssets, ProductInput, ProductInsight, SellingAngle } from '../types';

export interface SampleProduct {
  id: string;
  label: string;
  tag: string;
  input: Omit<ProductInput, 'images'>;
}

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: 'ai-bookkeeping',
    label: '轻记 AI 记账助手（软件/App）',
    tag: '效率软件',
    input: {
      productName: '轻记 AI',
      productDescription:
        '一款专为懒人和年轻上班族设计的微信/手机极速记账工具。不用手动分类，只要随手说一句语音或把微信/支付宝账单截图丢进去，3秒自动识别金额、商户和消费类目；每月自动生成“钱到底去哪了”可视化账单，并在你快超预算前温柔提醒。支持情侣/室友 AA 记账，基础版永久免费。',
      targetAudience: '22-35岁一二线城市上班族、月光族、想存钱但坚持不了手工记账的人',
      goal: 'traffic',
      budgetMode: 'ultra_low',
    },
  },
  {
    id: 'portable-coffee',
    label: '随行 30 秒便携冷萃咖啡杯（消费品）',
    tag: '实体好物',
    input: {
      productName: '冰萃 Go 便携冷萃杯',
      productDescription:
        '传统冷萃咖啡需要放冰箱泡 8-12 小时，这款便携冷萃杯内置微压真空萃取舱，加入普通冰水和咖啡粉，按一下开关 90 秒即可萃出丝滑不苦涩的冷萃咖啡。整机仅重 360g，Type-C 充一次电可做 15 杯，自带双层保冰杯身，出差、露营、办公室工位都能直接喝，单杯成本不到 3 块钱。',
      targetAudience: '每天喝咖啡的打工人、注重生活品质的露营/出差人群',
      goal: 'conversion',
      budgetMode: 'ultra_low',
    },
  },
  {
    id: 'b2b-resume',
    label: '面霸 Pro · AI 简历与模拟面试官（知识/SaaS）',
    tag: '求职工具',
    input: {
      productName: '面霸 Pro',
      productDescription:
        '针对转行和应届求职者的 AI 求职辅助网站。上传个人旧简历和心仪岗位的 JD，AI 自动按招聘官筛选视角逐句重写项目经历，补齐量化成果，剔除空话；还能根据该岗位真实高频考题进行 1v1 语音模拟面试，并逐题给出回答漏洞和满分参考话术。',
      targetAudience: '春招/秋招大学生、3-5年想跳槽涨薪的互联网及白领从业者',
      goal: 'leads',
      budgetMode: 'ultra_low',
    },
  },
];

export function buildDemoInsight(input: ProductInput): ProductInsight {
  const name = input.productName.trim() || '这款产品';
  const isCoffee = name.includes('咖啡') || input.productDescription.includes('冷萃');
  const isResume = name.includes('面试') || name.includes('简历') || input.productDescription.includes('求职');

  if (isCoffee) {
    return {
      productSummary: '把 12 小时的冷萃等待压缩到 90 秒，让打工人随时随地花 3 块钱喝上咖啡馆级冰美式。',
      inferredAudience: '每天靠咖啡续命、嫌外卖贵又觉得速溶难喝的一二线城市上班族，以及周末爱露营/高频出差的咖啡控。',
      coreStrengths: [
        '90 秒极速真空冷萃，告别提前一晚放冰箱的漫长等待',
        '单杯成本不到 3 元，一个月直接省下四五百外卖咖啡钱',
        '360g 轻量便携 + Type-C 续航 15 杯，工位/高铁/露营都能用',
      ],
      hiddenOpportunity: '打工人买它不只是为了喝咖啡，而是“在工位花 90 秒拥有一点体面的仪式感”，且算清“1个月回本”的账最容易触发下单。',
      angles: [
        {
          id: 'angle-1',
          category: '效率/省钱对比',
          badge: '强转化',
          customerVoice: '每天一杯瑞幸/星巴克，一个月光咖啡就花掉 500 多，可自己泡冷萃要等 12 小时，根本想不起来提前泡！',
          hookTitle: '把 12 小时冷萃缩到 90 秒，工位 3 块钱实现冰美式自由',
          productSupport: '微压真空萃取 90 秒出液 + 普通咖啡粉单杯成本不到 3 元',
          whyItWorks: '直接给出“时间对比（12h→90s）”和“金钱账（30元→3元）”，用户一眼算得清回本周期。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-2',
          category: '痛点直击',
          badge: '高点击潜力',
          customerVoice: '夏天外卖冰美式送到冰都化光了，喝起来像刷锅水，速溶又太酸太涩咽不下……',
          hookTitle: '别再喝化掉冰的外卖美式了，90秒现萃的冷萃有多丝滑？',
          productSupport: '低温微压萃取不焦苦、自带双层保冰杯身锁住冰爽口感',
          whyItWorks: '精准戳中夏天点咖啡外卖“融冰变淡”的高频槽点，画面感和代入感极强。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-3',
          category: '真实场景代入',
          badge: '易传播',
          customerVoice: '一到下午两点开会眼皮打架，又不想下楼排队买咖啡，只想在工位安静续个命。',
          hookTitle: '打工人下午两点的工位续命神器：加水按一下，90秒救活灵魂',
          productSupport: '一键操作免看管、低噪萃取、整机仅360g放桌面不占地',
          whyItWorks: '绑定“下午两点犯困”的强痛点时刻，用户刷到瞬间联想到自己的办公桌。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: false,
        },
        {
          id: 'angle-4',
          category: '反常识/惊喜卖点',
          badge: '高点击潜力',
          customerVoice: '便携榨汁杯我都踩过雷，这种杯子真能做出咖啡馆那种冷萃吗？会不会很难洗？',
          hookTitle: '我以为便携冷萃是智商税，实测 90 秒出液直接打脸了',
          productSupport: '真空微压技术肉眼可见油脂与萃取翻滚过程，实拍极具视觉冲击',
          whyItWorks: '先替用户说出“智商税”质疑，用反差实测吸引好奇心，抖音完播率极高。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'angle-5',
          category: '情绪/体验共鸣',
          badge: '高收藏',
          customerVoice: '周末好不容易逃离城市去露营，结果只能喝温吞吞的瓶装饮料，总觉得差了点氛围。',
          hookTitle: '露营/出差行李箱里最值的 360g：把精品冷萃咖啡馆背出门',
          productSupport: '360g 轻量机身 + 满电连做 15 杯，户外无电源也能现萃',
          whyItWorks: '切中精致露营与差旅人群的情绪价值，非常适合小红书高颜值图文种草。',
          bestPlatforms: ['xiaohongshu'],
          selected: false,
        },
      ],
    };
  }

  if (isResume) {
    return {
      productSummary: '用招聘官视角重写简历 + 1v1 模拟押题面试，帮求职者把已读不回变成面试邀约。',
      inferredAudience: '投了上百份简历石沉大海的应届生，以及想跳槽涨薪但不会包装项目亮点的 3-5 年白领。',
      coreStrengths: [
        '对照目标岗位 JD 逐句改写，把“流水账”变成带数据的硬核成果',
        '针对具体岗位做 1v1 语音模拟面试，提前暴露回答短板',
        '直接给出高分参考话术，省下几千块一对一求职辅导费',
      ],
      hiddenOpportunity: '求职者最怕的不是“没实力”，而是“干了很多活却写得像打杂、面试一紧张大脑空白”。',
      angles: [
        {
          id: 'angle-1',
          category: '痛点直击',
          badge: '高点击潜力',
          customerVoice: 'BOSS直聘投了 80 家，全是已读不回，我明明能力不差，到底哪里出了问题？',
          hookTitle: '简历投 80 份已读不回？不是你不行，是你把成果写成了流水账',
          productSupport: '上传旧简历 + 目标 JD，AI 按招聘官筛选标准逐句重构量化亮点',
          whyItWorks: '直击求职最大焦虑“已读不回”，且把责任从“个人能力差”转移到“写法问题”，让人立刻想试试。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-2',
          category: '对比反差',
          badge: '强转化',
          customerVoice: '找外面的求职机构改一次简历动辄 800-2000 块，还不一定懂我这个细分岗位。',
          hookTitle: '把同一份简历丢进去改完前后对比，HR 眼里的差距太真实了',
          productSupport: '逐句标注修改前/修改后对比，精准对齐 JD 关键词',
          whyItWorks: '改简历的“Before / After 对比图”是小红书天然爆款模板，收藏转化双高。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: true,
        },
        {
          id: 'angle-3',
          category: '真实场景代入',
          badge: '易传播',
          customerVoice: '每次好不容易拿到面试，面试官一深挖项目细节我就卡壳，面完才想起怎么答更好！',
          hookTitle: '明早面试心里发慌？今晚先拿这个 AI 面试官把高频坑踩一遍',
          productSupport: '基于真实 JD 的 1v1 语音模拟面试 + 逐题漏洞诊断与满分话术',
          whyItWorks: '卡在“面试前一晚”的强焦虑场景，用户付费和立刻体验意愿最高。',
          bestPlatforms: ['douyin', 'xiaohongshu'],
          selected: false,
        },
        {
          id: 'angle-4',
          category: '反常识/惊喜卖点',
          badge: '高点击潜力',
          customerVoice: '我都已经把做过的事写得很全了，为什么 HR 还是只看 6 秒就划走？',
          hookTitle: 'HR 筛一份简历只花 6 秒：删掉这 3 句废话，约面率直接翻倍',
          productSupport: '自动剔除空话套话，提炼招聘方一眼想看的业务指标与结果',
          whyItWorks: '以干货避坑切入，天然吸引求职人群点赞收藏，再丝滑引出工具。',
          bestPlatforms: ['xiaohongshu', 'douyin'],
          selected: false,
        },
        {
          id: 'angle-5',
          category: '情绪/体验共鸣',
          badge: '高收藏',
          customerVoice: '裸辞在家投简历焦虑到睡不着，又不好意思天天找朋友帮我练面试。',
          hookTitle: '社恐求职自救指南：不用求任何人，在家把面试练到脱口而出',
          productSupport: '随时随地 24 小时无压力语音对练，社恐也能反复打磨自信表达',
          whyItWorks: '照顾了求职者的自尊心与社恐心理，情绪共鸣强，评论区互动率高。',
          bestPlatforms: ['xiaohongshu'],
          selected: false,
        },
      ],
    };
  }

  // 通用/轻记AI 演示数据（适配任意自定义产品文本）
  const snippet = input.productDescription.replace(/\s+/g, ' ').slice(0, 68);
  return {
    productSummary: `${name}：帮目标用户用极低门槛解决核心麻烦，把复杂过程变成几秒钟的轻松体验。`,
    inferredAudience:
      input.targetAudience.trim() || '注重效率、讨厌繁琐操作、希望花更少时间/金钱拿到更好结果的年轻消费与职场人群。',
    coreStrengths: [
      `直击高频刚需：围绕「${snippet}...」大幅降低用户上手门槛`,
      '省时省心：把原本需要反复手动折腾的步骤自动化、极简化',
      '结果直观可感知：用户第一次使用就能看到明显对比和价值',
    ],
    hiddenOpportunity: `用户其实并不关心「${name}」有多复杂的底层技术，他们真正买单的是“终于不用自己硬扛/操心了”的轻松感。`,
    angles: [
      {
        id: 'angle-1',
        category: '痛点直击',
        badge: '高点击潜力',
        customerVoice: '每次想好好做这件事，步骤都麻烦到让人想放弃，坚持不过三天就彻底摆烂了……',
        hookTitle: `终于不用硬扛了！用「${name}」3秒搞定以前最头疼的麻烦事`,
        productSupport: `直接对应产品核心能力：${snippet.slice(0, 38)}`,
        whyItWorks: '先替用户把“麻烦、坚持不下去”的委屈说出来，再给一个零阻力方案，点击率极高。',
        bestPlatforms: ['xiaohongshu', 'douyin'],
        selected: true,
      },
      {
        id: 'angle-2',
        category: '效率/省钱对比',
        badge: '强转化',
        customerVoice: '明明花了不少时间和钱，月底/事后复盘却完全不知道钱和时间到底去哪儿了！',
        hookTitle: `早点用上「${name}」就好了，一周下来省出的时间/钱直接看呆`,
        productSupport: '用清晰的自动整理与可视化结果，让隐形损耗一眼看得见',
        whyItWorks: '把抽象功能翻译成具体的“省时间/省钱账”，最能推动理性用户马上去试用。',
        bestPlatforms: ['xiaohongshu', 'douyin'],
        selected: true,
      },
      {
        id: 'angle-3',
        category: '真实场景代入',
        badge: '易传播',
        customerVoice: '下班本来就累得不想动脑子，根本没精力再去研究复杂的教程和手动录入。',
        hookTitle: `专为懒人设计的救星：下班瘫在沙发上，顺手丢给「${name}」就行`,
        productSupport: '极简交互入口，几乎零学习成本，碎片时间随手完成',
        whyItWorks: '精准贴合真实疲劳场景，“懒人救星”在小红书和抖音天然具备高传播基因。',
        bestPlatforms: ['xiaohongshu', 'douyin'],
        selected: false,
      },
      {
        id: 'angle-4',
        category: '反常识/惊喜卖点',
        badge: '高点击潜力',
        customerVoice: '以前用过好几个同类产品，不是广告满天飞就是要充高价会员，用两天就卸载了。',
        hookTitle: `实测完「${name}」我直接卸载了另外 3 个工具，差距真的不是一点点`,
        productSupport: '突出轻量化体验与高性价比/基础免费门槛，打消试用顾虑',
        whyItWorks: '“卸载其他工具”制造强烈好奇心与权威感，能迅速拉高抖音前 3 秒停留率。',
        bestPlatforms: ['douyin', 'xiaohongshu'],
        selected: false,
      },
      {
        id: 'angle-5',
        category: '情绪/体验共鸣',
        badge: '高收藏',
        customerVoice: '其实我不是不自律，只是之前的工具太反人性，总让我觉得自己做不好。',
        hookTitle: `不是你不自律，是之前的工具太反人性！换了「${name}」居然坚持下来了`,
        productSupport: '顺应人性的轻量化流程 + 及时正向反馈，让用户产生掌控感',
        whyItWorks: '给用户松绑、提供情绪安抚，极易引发评论区共鸣和收藏转发。',
        bestPlatforms: ['xiaohongshu'],
        selected: false,
      },
    ],
  };
}

export function buildFallbackAppleVideo(
  input: ProductInput,
  selectedAngles: SellingAngle[]
): AppleVideoBlueprint {
  const name = input.productName.trim() || '旗舰新品';
  const main = selectedAngles[0];
  const second = selectedAngles[1] || selectedAngles[0];
  const isCoffee = name.includes('咖啡') || input.productDescription.includes('冷萃');
  const isResume = name.includes('面试') || name.includes('简历') || input.productDescription.includes('求职');

  if (isCoffee) {
    return {
      openingLine1: '别再等十二小时',
      openingLine2: '好咖啡，九十秒就行。',
      heroTagline: '把精品冷萃，装进随行杯。',
      heroSubtitle: '90 秒微压冷萃  ×  单杯不到 ¥3  ×  360g 轻量随行',
      feature1Label: '01 / 极速真空萃取',
      feature1Title1: '告别整晚冰泡，',
      feature1Title2: '按下开关即享丝滑。',
      calloutTitle: '微压真空萃取舱',
      calloutSub: '低温锁香 · 不焦苦不酸涩',
      feature2Label: '02 / 算清咖啡账',
      feature2Title1: '每天工位现萃，',
      feature2Title2: '一个月省回一台杯。',
      hudBadge: '冷萃完成',
      hudMetric: '90s',
      hudCaption: 'Type-C 满电连做 15 杯 · 单杯成本不到 ¥3',
      bentoTitle: '每一处设计，都为随时开喝而生',
      specs: [
        { big: '90 秒', unit: '极速出液', title: '12 小时冷萃缩成一分半', sub: '加冰水与咖啡粉一键启动，随时喝上现萃冰美式' },
        { big: '¥3/杯', unit: '省钱自由', title: '告别三十块外卖溢价', sub: '工位、露营、差旅随时现萃，一个月轻松回本' },
        { big: '360g', unit: '双层保冰', title: '满电续航 15 杯轻量随行', sub: '塞进通勤包无负担，户外无电源也能现磨现萃' },
      ],
      closingSlogan: '让好咖啡，随时随地。',
      ctaPill: '收藏备用 · 评论区看同款',
      voiceCues: [
        '别再等十二小时，好咖啡九十秒就行。',
        `${name}，把精品冷萃装进随行杯。`,
        '微压真空萃取，九十秒出液丝滑不苦涩。',
        '单杯成本不到三块钱，满电连做十五杯。',
        '三百六十克轻量随行，工位露营都能随时开喝。',
        `${name}，让冰美式自由触手可及。`,
      ],
    };
  }

  if (isResume) {
    return {
      openingLine1: '投了八十份简历',
      openingLine2: '不是你不行，是没写对。',
      heroTagline: '用招聘官视角，重写你的竞争力。',
      heroSubtitle: 'JD 逐句精改  ×  1v1 模拟押题  ×  满分话术诊断',
      feature1Label: '01 / 精准对齐 JD',
      feature1Title1: '删掉打杂流水账，',
      feature1Title2: '补齐量化硬核成果。',
      calloutTitle: '招聘官筛选视角',
      calloutSub: '6 秒抓住 HR 眼球 · 约面率翻倍',
      feature2Label: '02 / 沉浸模拟面试',
      feature2Title1: '明早面试不发慌，',
      feature2Title2: '高频考题今晚先练透。',
      hudBadge: '面试押题',
      hudMetric: '1v1',
      hudCaption: '语音沉浸对练 · 逐题暴露漏洞并给满分参考',
      bentoTitle: '每一轮打磨，都离 Offer 更近一步',
      specs: [
        { big: '6 秒', unit: '抓眼结构', title: '按岗位 JD 逐句重构项目', sub: '自动剔除空话套话，突出招聘方最看重的数据成果' },
        { big: '1v1', unit: '语音演练', title: '24 小时无压力模拟面试', sub: '社恐也能在家反复练习，把高频追问练到脱口而出' },
        { big: '高性价比', unit: '告别高价辅导', title: '省下数千元求职机构费用', sub: '针对不同岗位随时切换版本，投递更精准高效' },
      ],
      closingSlogan: '让每一次投递，都有回音。',
      ctaPill: '收藏备用 · 评论区获取入口',
      voiceCues: [
        '投了八十份简历已读不回，不是你不行，是没写对。',
        `${name}，用招聘官视角重写你的竞争力。`,
        '上传旧简历和岗位要求，自动把流水账变成硬核成果。',
        '一对一语音模拟面试，提前踩遍高频追问的坑。',
        '省下数千元辅导费，在家随时练到脱口而出。',
        `${name}，让每一次投递都有回音。`,
      ],
    };
  }

  const cleanHook1 = (main?.hookTitle || '告别繁琐低效').replace(/[？?！!。，,]+$/g, '');
  const cleanHook2 = (second?.hookTitle || '轻松拿到更好结果').replace(/[？?！!。，,]+$/g, '');

  return {
    openingLine1: '别再靠硬扛',
    openingLine2: '换一种更聪明的方式。',
    heroTagline: `${name}，把复杂缩成一步。`,
    heroSubtitle: `${main?.category || '痛点直击'}  ×  零门槛上手  ×  结果一眼可见`,
    feature1Label: `01 / ${main?.category || '核心卖点'}`,
    feature1Title1: '直击真实痛点，',
    feature1Title2: '省下大量无效折腾。',
    calloutTitle: main?.category || '核心功能亮点',
    calloutSub: (main?.productSupport || '极简交互 · 立刻见效').slice(0, 18),
    feature2Label: `02 / ${second?.category || '体验升级'}`,
    feature2Title1: '打开即可上手，',
    feature2Title2: '好体验一眼看得见。',
    hudBadge: '效率加速',
    hudMetric: '3.0s',
    hudCaption: (second?.productSupport || '零学习成本 · 第一次用即见差距').slice(0, 22),
    bentoTitle: '每一处细节，都为更好结果而生',
    specs: [
      {
        big: '极简',
        unit: '零门槛',
        title: cleanHook1.slice(0, 16),
        sub: (main?.productSupport || '告别繁琐流程，随手即可完成').slice(0, 26),
      },
      {
        big: '高效',
        unit: '看得见',
        title: cleanHook2.slice(0, 16),
        sub: (second?.productSupport || '用清晰结果说话，大幅省时省心').slice(0, 26),
      },
      {
        big: '低门槛',
        unit: '放心试',
        title: '花更少时间与成本，拿更高回报',
        sub: '不用复杂教程，今天就先亲自体验一轮看效果',
      },
    ],
    closingSlogan: '让好体验，触手可及。',
    ctaPill: '收藏备用 · 评论区获取入口',
    voiceCues: [
      '别再靠自己硬扛，其实可以换一种更聪明的方式。',
      `${name}，把繁琐步骤直接缩成顺手一步。`,
      `${cleanHook1.slice(0, 22)}。`,
      `${cleanHook2.slice(0, 22)}。`,
      '零门槛上手，省下大量时间与精力。',
      `${name}，让好体验触手可及。`,
    ],
  };
}

export function buildDemoAssets(
  input: ProductInput,
  selectedAngles: SellingAngle[],
  platforms: ('xiaohongshu' | 'douyin')[]
): GeneratedAssets {
  const name = input.productName.trim() || '这款宝藏产品';
  const mainAngle = selectedAngles[0];
  const secondAngle = selectedAngles[1] || selectedAngles[0];
  const cleanSecondHook = secondAngle.hookTitle.replace(/[？?！!。，,]+$/g, '');

  const needXhs = platforms.includes('xiaohongshu');
  const needDouyin = platforms.includes('douyin');

  return {
    strategyNote: `本套物料以您选定的「${mainAngle.category}」为核心钩子，先用用户原话引发共鸣，再用低门槛体验推动点击访问与试用。`,
    appleVideo: buildFallbackAppleVideo(input, selectedAngles),
    ...(needXhs
      ? {
          xiaohongshu: {
            titles: [
              {
                title: mainAngle.hookTitle,
                reason: '直接采用你选定的核心钩子，痛点明确、利益直给，首图点击率高',
              },
              {
                title: `劝退了3个同类，最后只留下「${name}」真香实测`,
                reason: '利用“筛选淘汰”心理降低广告感，像真实避坑分享',
              },
              {
                title: `后悔没早发现！解决「${mainAngle.category}」我只用了这一招`,
                reason: '情绪带入 + 悬念感，能吸引同类痛点人群点开正文',
              },
            ],
            body: `姐妹们/家人们，真的要跟你们说一句大实话 😭\n\n之前我也是这样：${mainAngle.customerVoice}\n试过一堆办法，不是步骤太繁琐，就是坚持不到三天就放弃了。\n\n直到最近挖到【${name}】，用了整整一周，才发现原来根本不用那么费劲 👇\n\n✅ 真正打动我的 3 个点：\n1️⃣ ${mainAngle.productSupport}\n2️⃣ ${secondAngle.hookTitle}\n3️⃣ 上手几乎零门槛，不用看长篇教程，打开就能直接用出效果。\n\n说白了，好工具不是逼着你更辛苦，而是把原本反人性的步骤直接替你干掉 ✨\n\n💡 特别适合：\n• 一直被同样问题困扰、想省心省时间的人\n• 之前试过同类方法但坚持不下来的“三分钟热度”选手\n\n我已经把最顺手的使用流程整理在后面的图文卡片里了，建议先🌟收藏起来慢慢看！\n你们平时遇到这个问题都是怎么解决的？想了解具体怎么上手的也可以在评论区扣【想试】，我把整理好的体验入口发你～`,
            hashtags: [
              `#${name.replace(/\s+/g, '')}`,
              '#效率神器',
              '#打工人自救指南',
              '#好物分享',
              '#真实测评不踩雷',
              '#实用工具推荐',
            ],
            slides: [
              {
                pageType: 'cover',
                kicker: `${mainAngle.category} · 实测整理`,
                headline: mainAngle.hookTitle,
                subline: `不用硬扛繁琐步骤，实测「${name}」真实体验分享`,
                bullets: ['零门槛上手', '直击核心痛点', '亲测省时省心'],
                footerNote: '左滑看真实痛点与实测拆解 →',
              },
              {
                pageType: 'pain',
                kicker: '01 / 你是不是也这样？',
                headline: '不是你不行，是传统方法太耗人',
                subline: mainAngle.customerVoice,
                bullets: [
                  '流程复杂，还没开始就被劝退',
                  '花了不少时间和预算，结果依然不理想',
                  '同类方案门槛太高，根本坚持不下来',
                ],
                footerNote: '继续左滑看轻松解法 →',
              },
              {
                pageType: 'value',
                kicker: `02 / 「${name}」核心亮点`,
                headline: '把复杂操作缩成顺手一步',
                subline: '只保留你真正用得上的硬核价值',
                bullets: [
                  mainAngle.productSupport,
                  secondAngle.productSupport,
                  '可视化清晰结果，第一次用就能看出差距',
                ],
                footerNote: '真实体验要点拆解',
              },
              {
                pageType: 'cta',
                kicker: '03 / 适合谁 & 怎么开始',
                headline: '先别盲目花冤枉钱，先体验再决定',
                subline: '如果你正被同样的问题卡住，今天就能试一次',
                bullets: [
                  '适合想省时间、追求高效结果的上班族与创作者',
                  '适合讨厌折腾、想要拿来即用的新手小白',
                  '点赞收藏防走丢，评论区留言即可获取上手建议',
                ],
                footerNote: '记得收藏备用 · 欢迎评论区交流',
              },
            ],
            imagePrompt: `Minimalist sunlit desk lifestyle photography showcasing ${name}, clean warm ivory background, soft natural window shadows, editorial Xiaohongshu aesthetic, crisp focus, high-end commercial look, no text`,
            complianceTips: [
              '小红书正文已避开“第一、绝对、最好、100%”等极限违禁词，发布时也请勿在标题中手动添加。',
              '引导站外访问时，不要在正文直接放微信号或外部网址链接，建议用评论区互动或个人主页简介承接，避免限流。',
            ],
          },
        }
      : {}),
    ...(needDouyin
      ? {
          douyin: {
            hooks: [
              {
                hook: `先别划走！如果你也经常觉得“${mainAngle.customerVoice.slice(0, 24)}”，这 40 秒真能帮你省大事！`,
                visualTip: '近景直视镜头手势喊停 + 屏幕大字弹出痛点红字',
                reason: '精准筛选目标人群，用共鸣问题把前 3 秒留存率拉高',
              },
              {
                hook: `${mainAngle.hookTitle}——说实话，我一开始也觉得是噱头，直到自己试完彻底服了。`,
                visualTip: '展示使用前混乱画面 → 咔嚓一声切到清爽结果页',
                reason: '反差怀疑语气降低广告感，激发观众看完求证的心理',
              },
              {
                hook: `为什么别人轻松搞定的事，你每次都要折腾半小时？核心就差这一个动作！`,
                visualTip: '左右分屏对比：左边焦头烂额，右边几秒钟完成',
                reason: '制造信息差悬念，非常适合信息流和自然推荐流量',
              },
            ],
            estimatedSeconds: 42,
            fullVoiceover: `先别划走！你平时是不是也这样：${mainAngle.customerVoice} 说实话，以前我也被这事折腾得够呛。直到最近换了【${name}】，我才发现根本不用这么累。你看，只要按步骤直接上手，${mainAngle.productSupport}，很快就让你感受到明显差距。而且最绝的是，${cleanSecondHook}，连我这种怕麻烦的人都能轻松坚持。重点是不用花大价钱，也不用学一堆复杂教程。如果你最近正好也被这个问题卡住，真的建议先点个收藏去试试看，用完回来告诉我香不香！`,
            jianyingText: `先别划走！\n你平时是不是也这样：${mainAngle.customerVoice}\n说实话，以前我也被这事折腾得够呛。\n直到最近换了${name}，才发现根本不用这么累。\n不用复杂折腾，${mainAngle.productSupport}。\n第一次用就能感受到明显差距。\n而且${cleanSecondHook}，怕麻烦的人也能立刻上手。\n不用花大价钱，也不用看复杂教程。\n如果你也被这个问题卡住，建议先收藏去试一次！`,
            scenes: [
              {
                sceneNo: 1,
                timeRange: '00:00 - 00:04',
                visual: '真人出镜近景（或手部操作特写），做出喊停手势，背景略显杂乱制造痛点感',
                voiceover: `先别划走！你平时是不是也经常为这件事头疼？`,
                onScreenText: '别再白白折腾了！',
                audioTip: '清脆“叮”提示音 + 轻快紧凑鼓点进场',
              },
              {
                sceneNo: 2,
                timeRange: '00:04 - 00:11',
                visual: '快切 2 个传统麻烦流程的录屏或实拍痛点画面，配合轻微叹气氛围',
                voiceover: mainAngle.customerVoice,
                onScreenText: '步骤多 · 难坚持 · 费钱费时',
                audioTip: '短促翻页音效，语速稍快',
              },
              {
                sceneNo: 3,
                timeRange: '00:11 - 00:22',
                visual: `核心演示镜头：清晰展示「${name}」实际操作界面/产品特写，一气呵成跑出结果`,
                voiceover: `直到换了${name}，不用复杂设置，${mainAngle.productSupport}，轻松直接搞定！`,
                onScreenText: `${name} · 轻松出结果`,
                audioTip: '画面转场“咻”音效，BGM 变得轻快明亮',
              },
              {
                sceneNo: 4,
                timeRange: '00:22 - 00:34',
                visual: '左右分屏展示前后对比，重点放大你选定的第二个核心优势细节',
                voiceover: `更爽的是，${cleanSecondHook}，门槛低到新手拿到手就会用。`,
                onScreenText: '前后差距一眼看懂',
                audioTip: '重点词加重音标红',
              },
              {
                sceneNo: 5,
                timeRange: '00:34 - 00:42',
                visual: '回到产品主界面或结果图，右下角箭头指向评论区/收藏图标',
                voiceover: `如果你正好也被这个问题卡住，先点个收藏去亲自试一次，用完回来评论区告诉我感受！`,
                onScreenText: '先收藏防走丢 · 评论区看入口',
                audioTip: '欢快收尾音，留出 1 秒引导互动停顿',
              },
            ],
            videoTitle: `${mainAngle.hookTitle} #${name.replace(/\s+/g, '')}`,
            hashtags: [`#${name.replace(/\s+/g, '')}`, '#实用好物', '#效率提升', '#宝藏推荐'],
            pinnedComment: `刚才视频里演示的就是「${name}」，整理了一份新手 1 分钟上手清单，想自己试试的朋友评论区扣个【1】或看我主页介绍～`,
            replyScripts: [
              `【回复“在哪用/求链接”】：哈喽！平台不让直接发链接容易被吞，你直接搜「${name}」或者看我主页置顶笔记/简介就能找到入口啦～`,
              '【回复“收费吗/靠谱吗”】：基础体验门槛很低，完全可以先免费/低成本试跑一轮看效果，觉得真能帮自己省事再深入用，完全不踩坑！',
            ],
          },
        }
      : {}),
  };
}
