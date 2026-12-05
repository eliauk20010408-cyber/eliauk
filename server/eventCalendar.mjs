/**
 * 现实事件日历引擎（Real-World Event Radar）
 * 根据当前真实日期，自动推算近期即将发生、与大众生活/学习/职场/消费强相关的真实节点，
 * 帮助品牌官方账号结合真实世界发生的事，写出有依据、有时效、体面可信的官方宣传物料。
 */

const ANNUAL_EVENTS = [
  {
    id: 'kaoyan-exam',
    month: 12,
    day: 19,
    title: '全国硕士研究生招生考试（考研初试）',
    shortLabel: '12.19 考研初试',
    category: '教育 / 学术',
    audienceHint: '考研冲刺学生、高校师生、教培与学习工具用户',
    angleHint: '聚焦考前冲刺期的效率整理、资料核验、心态稳定与考后复试/论文衔接',
    keywords: ['考研', '论文', '写作', '文献', '学习', '教育', '笔记', '学术', '工具', '高校', '学生', '稿达'],
  },
  {
    id: 'double-12',
    month: 12,
    day: 12,
    title: '双十二年终消费节点',
    shortLabel: '12.12 年终消费季',
    category: '消费 / 电商',
    audienceHint: '年终采购、会员续费与实体消费人群',
    angleHint: '避免低价叫卖，以“年度产品盘点 / 诚意年终回馈方案”的官方体面姿态发声',
    keywords: ['咖啡', '消费', '好物', '会员', '电商', '订阅', '礼盒', '饮品', '硬件'],
  },
  {
    id: 'thesis-winter',
    month: 12,
    day: 25,
    title: '高校期末周与毕业论文开题截止季',
    shortLabel: '12 月末 期末 / 开题季',
    category: '教育 / 学术',
    audienceHint: '本科与硕博在校生、科研人员',
    angleHint: '结合开题报告、文献综述查证与期末课程论文提交高峰，展示真实省时价值',
    keywords: ['论文', '开题', '报告', '文献', '学术', '公文', '写作', '大学', '稿达', '工具'],
  },
  {
    id: 'year-end-review',
    month: 12,
    day: 28,
    title: '职场年终总结与述职答辩季',
    shortLabel: '12 月底 年终述职季',
    category: '职场 / 效率',
    audienceHint: '企业员工、管理者、政企文稿撰写者、SaaS 用户',
    angleHint: '切入年度数据复盘、述职材料撰写、年度开支/效率整理等真实年末刚需',
    keywords: ['总结', '公文', '报告', '效率', '记账', '简历', 'SaaS', '职场', '办公', '上班族', '稿达'],
  },
  {
    id: 'new-year-plan',
    month: 1,
    day: 1,
    title: '2027 元旦与新年工作生活规划',
    shortLabel: '1.1 新年规划节点',
    category: '大众 / 通用',
    audienceHint: '所有计划在新年建立更好习惯与工作流的用户',
    angleHint: '以品牌年度寄语 + 新年新方式切入，传递长期陪伴与稳定可靠的品牌形象',
    keywords: ['记账', '规划', '咖啡', '效率', '工具', '习惯', '品牌', '年度'],
  },
  {
    id: 'winter-travel',
    month: 1,
    day: 20,
    title: '寒假与春节返乡出行高峰',
    shortLabel: '1 月下旬 返乡出行季',
    category: '出行 / 消费',
    audienceHint: '返乡白领、大学生、便携消费品与差旅用户',
    angleHint: '结合高铁/自驾/居家办公等移动场景，展示产品轻便可靠的使用体验',
    keywords: ['便携', '出行', '咖啡', '露营', '出差', '礼盒', '记账'],
  },
  {
    id: 'spring-recruit',
    month: 3,
    day: 1,
    title: '金三银四春季招聘与求职高峰',
    shortLabel: '3 月 春招求职季',
    category: '职场 / 求职',
    audienceHint: '应届毕业生、春季跳槽白领',
    angleHint: '围绕简历优化、面试准备与职业跃迁，输出官方求职方法论与产品实测',
    keywords: ['简历', '面试', '求职', '招聘', '职场', '大学', '应届'],
  },
  {
    id: 'thesis-defense',
    month: 5,
    day: 15,
    title: '毕业论文查重与答辩冲刺季',
    shortLabel: '5 月 毕业答辩季',
    category: '教育 / 学术',
    audienceHint: '应届本科及硕博毕业生',
    angleHint: '强调文献溯源、格式规范与数据核验，帮毕业生安心通过学术审核',
    keywords: ['论文', '答辩', '文献', '学术', '写作', '稿达'],
  },
  {
    id: 'midyear-618',
    month: 6,
    day: 18,
    title: '年中盘点与 618 消费节点',
    shortLabel: '6.18 年中节点',
    category: '消费 / 商业',
    audienceHint: '年中换新与理性消费人群',
    angleHint: '以产品半年迭代复盘 + 透明价值对比，建立品牌长期口碑',
    keywords: ['消费', '好物', '咖啡', '硬件', '软件', '会员'],
  },
  {
    id: 'back-to-school',
    month: 9,
    day: 1,
    title: '秋季开学与秋招提前批启动',
    shortLabel: '9.1 开学 / 秋招季',
    category: '教育 / 职场',
    audienceHint: '高校新生、研究生、秋招求职者',
    angleHint: '从新学期效率装备与秋招材料准备切入，给出清晰的官方入门指引',
    keywords: ['开学', '秋招', '简历', '论文', '学习', '工具', '记账'],
  },
  {
    id: 'double-11',
    month: 11,
    day: 11,
    title: '双十一年度大促与 Q4 业务冲刺',
    shortLabel: '11.11 年度节点',
    category: '消费 / 商业',
    audienceHint: '全年消费高峰与企业 Q4 冲刺团队',
    angleHint: '用产品实测数据与清晰版本对比代替噱头降价，强化官方信任感',
    keywords: ['消费', '好物', '咖啡', 'SaaS', '工具', '电商'],
  },
];

function computeNextOccurrence(now, month, day) {
  const year = now.getFullYear();
  const todayStart = new Date(year, now.getMonth(), now.getDate());
  let target = new Date(year, month - 1, day);
  // 允许保留刚过去 3 天以内的热点余温，否则顺延到下一年
  const diffDaysRaw = Math.round((target.getTime() - todayStart.getTime()) / 86_400_000);
  if (diffDaysRaw < -3) {
    target = new Date(year + 1, month - 1, day);
  }
  const daysUntil = Math.round((target.getTime() - todayStart.getTime()) / 86_400_000);
  return { target, daysUntil };
}

function formatTimingBadge(daysUntil) {
  if (daysUntil < 0) return `刚结束 ${Math.abs(daysUntil)} 天（热点余温期）`;
  if (daysUntil === 0) return '就在今天';
  if (daysUntil <= 3) return `倒计时 ${daysUntil} 天（临近爆发）`;
  return `倒计时 ${daysUntil} 天`;
}

/**
 * 获取基于当前真实日期的近期现实事件推荐（可选传入产品文本做相关度加权排序）
 */
export function getUpcomingRealWorldEvents({ productText = '', limit = 6, now = new Date() } = {}) {
  const lowerText = String(productText || '').toLowerCase();

  const enriched = ANNUAL_EVENTS.map((ev) => {
    const { target, daysUntil } = computeNextOccurrence(now, ev.month, ev.day);
    const matchCount = lowerText
      ? ev.keywords.reduce((acc, kw) => acc + (lowerText.includes(kw.toLowerCase()) ? 1 : 0), 0)
      : 0;

    // 45 天内的真实临近事件绝对优先，近窗口内部再按产品关键词匹配度排序
    const inNearWindow = daysUntil >= -3 && daysUntil <= 45;
    const score =
      (inNearWindow ? 300 - Math.max(0, daysUntil) : 20 - Math.min(20, daysUntil / 20)) +
      Math.min(3, matchCount) * 30;

    const dateText = `${target.getFullYear()}年${target.getMonth() + 1}月${target.getDate()}日`;

    return {
      id: ev.id,
      title: ev.title,
      shortLabel: ev.shortLabel,
      dateText,
      daysUntil,
      timingBadge: formatTimingBadge(daysUntil),
      category: ev.category,
      audienceHint: ev.audienceHint,
      angleHint: ev.angleHint,
      matched: matchCount > 0,
      score,
    };
  });

  enriched.sort((a, b) => b.score - a.score || a.daysUntil - b.daysUntil);

  return {
    todayText: `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`,
    events: enriched.slice(0, limit).map(({ score, ...rest }) => rest),
  };
}
