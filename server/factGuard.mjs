/**
 * 推流官 · 事实边界护栏（Fact-Grounding Guard）
 * 核心原则：
 * 1. 所有对外推广物料中的产品功能、参数、机制、价格、页面入口、官方活动/专题、实测数字，
 *    必须严格限定在「客户提供的官网抓取内容 / 产品材料」范围内，严禁 AI 擅自替客户杜撰。
 * 2. 结合的现实事件与时间节点，必须源自客观可核验的公共日历/公共事件事实。
 * 3. 对生成结果执行确定性交叉比对，拦截未在客户材料中出现过的“专题已上线”“杜撰实测数字”“虚构文献/案例”。
 */

export const FACT_GROUNDING_PROMPT_RULE = `【最高优先级铁律 · 严格事实边界（零杜撰原则）】
1. **客户材料是唯一事实边界**：所有提及的产品功能、技术机制、物理参数、收费/免费说明、适用场景，必须 **100% 源自上方「客户提供的品牌与商品事实」**，不得添加客户未声明的新功能、新承诺或新参数。
2. **严禁替客户杜撰不存在的官网页面或官方活动**：除非客户原文明确写明，否则**绝对禁止**编写诸如“XX官方专题已上线”“完整指南/体验入口已上线官网”“活动已开启”“限时免费/优惠/补贴”“官方配方/参数表已发布”“预约通道已开放”等任何客户官网并不存在的内容！落版引导只能克制指向客户已提供的官网域名本身（如“了解产品详情，访问 example.com”）。
3. **严禁杜撰实测数据、调研样本量与虚构案例**：除非客户原文明确给出了该数字，否则**绝对禁止**编造“抽检 30 份”“42% 失真率”“调研 4820 例”“提速 480 倍”“传统流程耗时 70%”“1,420 笔账单”“Zhang et al. (2025)”“李明 (2024)”等任何子虚乌有的数字、百分比、论文作者或案例。没有真实数字时，请用机制拆解、流程对照、场景提问或客户原文中已有的真实要点来表达，**宁可不写数字，绝不编造数字**。
4. **现实事件须有客观依据**：结合的现实事件、日期、倒计时必须严格依据上方提供的真实日历节点，不捏造不存在的新闻、政策或截止日期。`;

// 未经客户原文声明时，严禁擅自替官方宣布的“上线/活动/专题/优惠”话术
const UNVERIFIED_ANNOUNCEMENT_RULES = [
  { regex: /官方专题已上线|专题已上线|专题页已上线|主题专题已上线/g, label: '杜撰官方专题上线', sourceKey: '专题' },
  { regex: /(?:完整|在线)?(?:内容|指南|样例|说明|体验|核验)?入口(?:均)?已(?:上线|开放)/g, label: '杜撰官网新入口上线', sourceKey: '入口已上线' },
  { regex: /现已全面上线|已全面上线|今日正式上线|新版本(?:今日)?发布/g, label: '杜撰官方上线公告', sourceKey: '上线' },
  { regex: /(?:官方)?(?:配方|参数表|手册|白皮书|报告)已(?:上线|发布)/g, label: '杜撰官方资料发布', sourceKey: '已发布' },
  { regex: /官方在线体验已开放|预约通道已开放|活动已开启|通道已开启/g, label: '杜撰活动/通道开放', sourceKey: '已开放' },
  { regex: /限时(?:免费|特惠|折扣|直降|优惠)|官方补贴|免费领取/g, label: '杜撰促销或补贴活动', sourceKey: '限时' },
];

// 典型的虚构样本/文献/账单话术
const FABRICATED_CASE_PATTERNS = [
  { regex: /抽检\s*\d+\s*(?:份|条|个|家|款)/g, label: '未经客户提供的抽检样本量' },
  { regex: /调研样本量?\s*[\d,]+\s*(?:例|份|人)/g, label: '未经客户提供的调研样本量' },
  { regex: /共\s*\d+\s*条引文/g, label: '未经客户提供的引文统计' },
  { regex: /Zhang\s+et\s+al\.?\s*\(\d{4}\)/gi, label: '虚构英文文献作者样本' },
  { regex: /李明\s*\(\d{4}\)|王华\s*\(\d{4}\)/g, label: '虚构中文文献作者样本' },
];

function normalizeForMatch(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\s\u3000]+/g, '')
    .replace(/，/g, ',')
    .replace(/。/g, '.');
}

/**
 * 从客户提供的原文描述中提炼客观事实要点（严格取自原文，不凭空编造）
 */
export function extractClientFactBullets(productDescription = '', maxItems = 4) {
  const raw = String(productDescription || '').trim();
  if (!raw) return [];

  // 去除明显元信息前缀，按句号/分号/换行拆分
  const chunks = raw
    .replace(/\r/g, '\n')
    .split(/[\n。；;！!]+/)
    .map((s) =>
      s
        .replace(/^[-•·*\d.、\s]+/, '')
        .replace(/^(官网标题|官网简介|核心卖点|页面摘要|产品介绍|服务内容)[:：]\s*/i, '')
        .trim()
    )
    .filter((s) => s.length >= 6 && s.length <= 80 && !/^https?:\/\//i.test(s));

  const deduped = [];
  for (const c of chunks) {
    const clean = c.length > 34 ? `${c.slice(0, 32)}…` : c;
    if (!deduped.some((existing) => existing === clean || existing.includes(clean))) {
      deduped.push(clean);
    }
    if (deduped.length >= maxItems) break;
  }
  return deduped;
}

/**
 * 清理文本中可能出现的“杜撰专题已上线”等越界句式（兜底清洗用）
 */
export function sanitizeUnverifiedClaims(text = '', sourceText = '') {
  const normSource = normalizeForMatch(sourceText);
  let out = String(text || '');
  if (!normSource.includes('专题')) {
    out = out.replace(/[^\n，。；]*官方专题已上线/g, '了解产品机制与使用说明');
    out = out.replace(/专题与在线体验入口均已上线官网/g, '相关能力说明见官网');
  }
  return out;
}

/**
 * 确定性事实边界审计器：
 * 将生成内容与客户原始材料（sourceText）及现实事件事实（eventText）做交叉核查
 */
export function auditFactGrounding(payload, { sourceText = '', eventText = '' } = {}) {
  const flatText = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  const normSource = normalizeForMatch(sourceText);
  const normAllowed = normalizeForMatch(`${sourceText} ${eventText}`);
  const violations = [];

  // 1. 检查是否替客户杜撰不存在的官网专题/活动/上线公告
  for (const rule of UNVERIFIED_ANNOUNCEMENT_RULES) {
    const matches = flatText.match(rule.regex);
    if (!matches) continue;
    for (const m of new Set(matches)) {
      const normM = normalizeForMatch(m);
      const sourceHasIt =
        normSource.includes(normM) ||
        (rule.sourceKey && normSource.includes(normalizeForMatch(rule.sourceKey)));
      if (!sourceHasIt) {
        violations.push({
          type: 'unverified_announcement',
          phrase: m,
          reason: `${rule.label}：客户提供的官网/材料中未提及「${m}」`,
        });
      }
    }
  }

  // 2. 检查明显虚构的调研/抽检样本量或虚构引文
  for (const rule of FABRICATED_CASE_PATTERNS) {
    const matches = flatText.match(rule.regex);
    if (!matches) continue;
    for (const m of new Set(matches)) {
      if (!normAllowed.includes(normalizeForMatch(m))) {
        violations.push({
          type: 'fabricated_case',
          phrase: m,
          reason: `${rule.label}：客户材料中未提供「${m}」`,
        });
      }
    }
  }

  // 3. 检查未出现在客户材料中的强宣称百分比（如 42%、70%、14.8%、31%）、倍率（如 480 倍）与具体金额（如 ¥1,680）
  // 仅当提供了客户原文 sourceText 时执行数字交叉比对，避免无上下文时误判
  if (normSource.length >= 12) {
    const metricRegexes = [
      { regex: /\d+(?:\.\d+)?\s*%/g, label: '未核实百分比数据' },
      { regex: /\d+(?:\.\d+)?\s*倍/g, label: '未核实提速/倍数宣称' },
      { regex: /(?:¥|￥)\s*[\d,]+(?:\.\d+)?/g, label: '未核实价格/金额数字' },
      { regex: /[\d,]+\s*笔(?:流水|消费|账单)/g, label: '未核实账单笔数' },
    ];

    // 先剔除 JSON 中的字段名与纯样式数值（如 bar value: 84 不带 % 不会命中）
    for (const { regex, label } of metricRegexes) {
      const matches = flatText.match(regex);
      if (!matches) continue;
      for (const m of new Set(matches)) {
        const cleanNum = m.replace(/[\s,¥￥]/g, '').toLowerCase();
        // 允许纯数值或完整表达式存在于客户材料或客观事件材料中
        const numOnly = cleanNum.replace(/[%倍笔流水消费账单]/g, '');
        const inSource =
          normAllowed.includes(normalizeForMatch(m)) ||
          normAllowed.includes(cleanNum) ||
          (numOnly.length >= 2 && normSource.includes(numOnly));

        if (!inSource) {
          violations.push({
            type: 'unverified_metric',
            phrase: m.trim(),
            reason: `${label}：「${m.trim()}」未在客户提供的材料中出现，禁止自行编造`,
          });
        }
      }
    }
  }

  const scoreDeduction = Math.min(45, violations.length * 15);
  return {
    passed: violations.length === 0,
    scoreDeduction,
    violations,
    summary:
      violations.length === 0
        ? '已通过事实边界核验：未发现超出客户材料范围的杜撰专题、活动或虚构数据'
        : `发现 ${violations.length} 处超出客户材料范围的疑似杜撰表述`,
  };
}
