import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { renderApplePromoVideo, GENERATED_VIDEOS_DIR } from './appleVideoRenderer.mjs';
import { fetchWebsiteSnapshot, assertSafePublicUrl } from './urlFetcher.mjs';
import { getUpcomingRealWorldEvents } from './eventCalendar.mjs';
import {
  callGeminiJson,
  validateAndNormalizeInsight,
  validateAndNormalizeAssets,
  auditOfficialContent,
  SchemaValidationError,
} from './aiClient.mjs';
import {
  DEFAULT_USER_ID,
  getStorageMode,
  listBrands,
  getBrandById,
  createBrand,
  updateBrand,
  deleteBrand,
  getRecentAvoidAngles,
  listPushes,
  createPushRecord,
  deletePushRecord,
  recordUsageLog,
} from './store.mjs';
import { createRateLimiter } from './rateLimit.mjs';
import { runBrandDailyDispatch, startDailyPushScheduler, cleanupOldVideos } from './scheduler.mjs';
import { enforceDailyBudget, getBudgetSnapshot, recordBudgetSpend } from './budgetGuard.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3001);
app.disable('x-powered-by');

// Day 9 生产安全响应头中间件（防 MIME 嗅探、点击劫持与来源泄漏）
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Day 2 商用观测中间件：记录每一笔 /api 请求的方法、路径、状态码与耗时，排错时 1 秒定位
app.use('/api', (req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    const costMs = Date.now() - startedAt;
    const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    const icon = res.statusCode >= 500 ? '🔴' : res.statusCode >= 400 ? '🟡' : '🟢';
    console.log(`${icon} [${time}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${costMs}ms)`);
  });
  next();
});

app.use('/generated_videos', express.static(GENERATED_VIDEOS_DIR));

// 轻量防刷限流（保护自托管实例不被意外脚本刷爆 Gemini 配额）
const aiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, name: 'ai' });
const fetchLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30, name: 'fetch' });

// 开源自托管默认单工作区模式：零登录门槛、无限品牌托管
app.use('/api', (req, res, next) => {
  req.workspaceUserId = DEFAULT_USER_ID;
  next();
});

// 根据不同模型估算单次调用人民币成本（以 1 USD ≈ 7.25 RMB 粗略估算，给用户可控费用参考）
const MODEL_PRICING_USD_PER_M = {
  'gemini-4-hydrogen': { input: 0.3, output: 1.2 },
  'gemini-4-argon': { input: 0.5, output: 2.0 },
  'gemini-4-neon': { input: 1.25, output: 5.0 },
  'gemini-4-carbon': { input: 2.0, output: 8.0 },
  'gemini-3.8-flash': { input: 0.15, output: 0.6 },
  'gemini-2.5-flash': { input: 0.15, output: 0.6 },
  'gemini-2.5-pro': { input: 1.25, output: 10.0 },
};

function estimateCostRmb(model, inputTokens = 0, outputTokens = 0) {
  const pricing = MODEL_PRICING_USD_PER_M[model] || { input: 0.3, output: 1.2 };
  const usd = (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output;
  return Number((usd * 7.25).toFixed(4));
}

function getApiKey(req) {
  const headerKey = req.headers['x-gemini-api-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) {
    return headerKey.trim();
  }
  return (process.env.GEMINI_API_KEY || '').trim();
}

function formatFriendlyError(err) {
  if (err instanceof SchemaValidationError) {
    return `AI 输出结构校验未通过（已自动重试）：${err.message}，请再点一次重试。`;
  }
  const msg = err?.message || String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid')) {
    return 'Gemini API Key 无效，请检查右上角「API 与模型设置」中填写的 Key 是否正确。';
  }
  if (msg.includes('404') || msg.includes('not found') || msg.includes('NOT_FOUND')) {
    return `当前选择的模型不可用（${msg}），请在右上角设置中切换其他 Gemini 模型（如 gemini-2.5-flash 或 gemini-4-hydrogen）。`;
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    return 'API 请求触发频率或额度限制（429），请稍等片刻再试，或在设置中切换更轻量的模型。';
  }
  if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED') || msg.includes('ETIMEDOUT')) {
    return '连接 Google Gemini API 超时或网络受阻，请检查本机网络/代理设置后重试。';
  }
  return `调用 Gemini 失败：${msg}`;
}

// 健康检查与轻量运维指标
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    storageMode: getStorageMode(),
    hasServerApiKey: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    defaultTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    defaultImageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
    uptimeSec: Math.floor(process.uptime()),
    memoryRssMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
    budget: getBudgetSnapshot(),
  });
});

// Day 9 运维自检接口（含磁盘视频清理巡检）
app.get('/api/ops/status', (req, res) => {
  res.json({
    ok: true,
    nodeVersion: process.version,
    env: process.env.NODE_ENV || 'development',
    uptimeSec: Math.floor(process.uptime()),
    memoryRssMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
    storageMode: getStorageMode(),
    budget: getBudgetSnapshot(),
  });
});

// ================= 品牌托管档案库 & 每日官方推送历史库（开源自托管版 · 无品牌数限制） =================
app.get('/api/brands', async (req, res) => {
  try {
    const brands = await listBrands(req.workspaceUserId);
    res.json({ brands, storageMode: getStorageMode() });
  } catch (err) {
    res.status(500).json({ error: `读取品牌托管库失败：${err?.message || String(err)}` });
  }
});

app.post('/api/brands', async (req, res) => {
  try {
    const body = req.body || {};
    if (!String(body.brand_name || '').trim() || !String(body.product_description || '').trim()) {
      return res.status(400).json({ error: '请填写品牌名称与产品核心事实后再保存托管' });
    }
    if (String(body.webhook_url || '').trim()) {
      await assertSafePublicUrl(body.webhook_url);
    }
    const brand = await createBrand(body, req.workspaceUserId);
    res.status(201).json({ brand });
  } catch (err) {
    const msg = err?.message || String(err);
    res.status(msg.includes('安全拦截') || msg.includes('网址格式') ? 400 : 500).json({ error: msg });
  }
});

app.patch('/api/brands/:id', async (req, res) => {
  try {
    const body = req.body || {};
    if (String(body.webhook_url || '').trim()) {
      await assertSafePublicUrl(body.webhook_url);
    }
    const brand = await updateBrand(req.params.id, body, req.workspaceUserId);
    if (!brand) return res.status(404).json({ error: '未找到该托管品牌' });
    res.json({ brand });
  } catch (err) {
    const msg = err?.message || String(err);
    res.status(msg.includes('安全拦截') || msg.includes('网址格式') ? 400 : 500).json({ error: msg });
  }
});

app.delete('/api/brands/:id', async (req, res) => {
  try {
    const ok = await deleteBrand(req.params.id, req.workspaceUserId);
    if (!ok) return res.status(404).json({ error: '未找到该托管品牌' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: `移除品牌失败：${err?.message || String(err)}` });
  }
});

// 获取某品牌近 14 天已发布过的官方选题（用于自动去重）
app.get('/api/brands/:id/avoid-angles', async (req, res) => {
  try {
    const angles = await getRecentAvoidAngles(req.params.id, 14, req.workspaceUserId);
    res.json({ angles });
  } catch (err) {
    res.status(500).json({ error: `读取去重记忆失败：${err?.message || String(err)}` });
  }
});

// 单品牌「立即执行一次自动抓官网 + 节点去重 + 质检 + 入库 + 双通道推送」
app.post('/api/brands/:id/dispatch-now', aiLimiter, enforceDailyBudget, async (req, res) => {
  try {
    const brand = await getBrandById(req.params.id, req.workspaceUserId);
    if (!brand) return res.status(404).json({ error: '未找到该托管品牌' });
    const result = await runBrandDailyDispatch(brand, {
      apiKeyOverride: getApiKey(req),
      model: String(req.body?.model || ''),
    });
    recordBudgetSpend(result?.usage?.estimatedCostRmb || 0);
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: `立即推送失败：${err?.message || String(err)}` });
  }
});

// 每日官方推送历史库
app.get('/api/pushes', async (req, res) => {
  try {
    const brandId = String(req.query?.brandId || '').trim();
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit || 30)));
    const pushes = await listPushes({ brandId, limit, userId: req.workspaceUserId });
    res.json({ pushes, storageMode: getStorageMode() });
  } catch (err) {
    res.status(500).json({ error: `读取官方推送库失败：${err?.message || String(err)}` });
  }
});

app.post('/api/pushes', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.assets) {
      return res.status(400).json({ error: '缺少待归档的官方发布物料数据' });
    }
    const audit = auditOfficialContent(body.assets, {
      expectedEventKeyword: String(body.event_title || '').slice(0, 4),
    });
    const push = await createPushRecord(
      {
        ...body,
        audit_score: audit.score,
      },
      req.workspaceUserId
    );
    await recordUsageLog(
      {
        brand_id: push.brand_id,
        action: 'archive_push',
        model: String(body.model || ''),
        input_tokens: Number(body.input_tokens || 0),
        output_tokens: Number(body.output_tokens || 0),
        estimated_cost_rmb: Number(body.estimated_cost_rmb || 0),
      },
      req.workspaceUserId
    );
    res.status(201).json({ push, audit });
  } catch (err) {
    res.status(500).json({ error: `归档官方物料失败：${err?.message || String(err)}` });
  }
});

app.delete('/api/pushes/:id', async (req, res) => {
  try {
    const ok = await deletePushRecord(req.params.id, req.workspaceUserId);
    if (!ok) return res.status(404).json({ error: '未找到该条推送记录' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: `删除推送记录失败：${err?.message || String(err)}` });
  }
});

// Day 3 新增：现实事件日历雷达（根据当前真实日期 + 产品关键词，返回近期倒计时现实节点）
app.get('/api/events', (req, res) => {
  const q = String(req.query?.q || '');
  const limit = Math.min(12, Math.max(1, Number(req.query?.limit || 6)));
  const result = getUpcomingRealWorldEvents({ productText: q, limit });
  res.json(result);
});

// Day 3 新增：安全抓取客户官网卖点（内置 SSRF 防护 + 大小/超时熔断 + 限流防刷）
app.post('/api/fetch-url', fetchLimiter, async (req, res) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ error: '请输入要抓取的产品官网链接（例如 igaoda.cn）' });
    }
    const snapshot = await fetchWebsiteSnapshot(rawUrl);
    res.json({ snapshot });
  } catch (err) {
    const msg = err?.message || String(err);
    const isClientBlocked =
      msg.includes('安全拦截') ||
      msg.includes('网址格式不正确') ||
      msg.includes('请输入') ||
      msg.includes('非网页内容');
    res.status(isClientBlocked ? 400 : 502).json({ error: msg });
  }
});

// 第一步：产品事实分析 + 结合现实事件挖掘品牌官方传播选题
app.post('/api/analyze', aiLimiter, enforceDailyBudget, async (req, res) => {
  try {
    const {
      productName = '',
      productDescription = '',
      targetAudience = '',
      goal = 'authority',
      realWorldEvent = null,
      images = [],
      avoidAngles = [],
      model = process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    } = req.body || {};

    if (!productDescription.trim()) {
      return res.status(400).json({ error: '请先输入或抓取产品官网介绍' });
    }

    const apiKey = getApiKey(req);
    if (!apiKey) {
      return res.status(401).json({
        error: '尚未配置 Gemini API Key。请在右上角「API 设置」中填入 Key，或开启「演示模式」体验完整流程。',
      });
    }

    const todayStr = new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const goalMap = {
      authority: '建立品牌专业信任度与行业话语权，让目标用户在官网或官方账号看到后产生深度认可',
      traffic: '结合当下现实节点提供有价值的官方指南或专题，自然吸引潜在用户访问官网体验产品',
      conversion: '清晰展示产品在当前时间节点的实际价值与服务方案，促成理性试用、预约或付费',
      leads: '面向企业或高意向用户输出权威案例与方案说明，引导通过官网或官方渠道咨询对接',
    };

    const eventSection = realWorldEvent?.title
      ? `【本次重点结合的现实事件 / 真实时间节点（必须作为核心上下文自然融入）】
- 当前日期：${todayStr}
- 现实事件：${realWorldEvent.title}（${realWorldEvent.dateText || ''} ${realWorldEvent.timingBadge || ''}）
- 事件关联提示：${realWorldEvent.angleHint || '请把正在发生的现实时间节点与产品解决的实际问题自然衔接，不生硬蹭热点'}`
      : `【当前日期】${todayStr}（未指定单一事件，请结合当下季节与目标用户近期最真实的日常处境切入）`;

    const promptText = `你是一位拿过国际创意大奖的品牌策略总监与总导演，极度痛恨千篇一律的“先讲时间节点 → 再吹产品功能 → 最后叫人去官网”的三段式 AI 八股文！

你的核心任务是：**找出「正在发生的现实热点/事件」与「商品独有物理或功能属性」之间意想不到的真实化学反应（Creative Bridge）**，并针对每一个切入点**动态发明最契合的原创内容形态**，让目标用户看完觉得“哇，这个品牌真懂此刻正在发生的事，而且这个产品属性刚好切中要害”，绝不能像套模板填空！

【绝对红线】
1. 严禁写成“距离XX还有X天，我们产品有ABC功能，欢迎体验”的生硬拼盘八股文！
2. 严禁营销号水军小号口吻（禁止“家人们”“智商税”“绝绝子”“评论区扣666”）。
3. 必须以**品牌官方账号**身份堂堂正正发声，但每一条选题的**叙事结构、切入角度、表现手法必须截然不同**！

${eventSection}

【待分析品牌与商品属性】
- 品牌/产品名称：${productName || '（请从介绍中识别）'}
- 商品真实属性与细节：
${productDescription}
- 目标受众：${targetAudience || '（请结合商品属性与现实事件精准判断）'}
- 传播目标：${goalMap[goal] || goalMap.traffic}
${images.length > 0 ? `- 同时提供了 ${images.length} 张商品实拍/界面截图，请挖掘图中具象视觉特征。` : ''}
${
  Array.isArray(avoidAngles) && avoidAngles.length > 0
    ? `- 【14 天去重约束 · 以下选题近期已发布，严禁雷同】：\n  ${avoidAngles
        .slice(0, 14)
        .map((a, i) => `${i + 1}. ${String(a)}`)
        .join('\n  ')}`
    : ''
}

请严格返回以下 JSON（只输出合法 JSON，自然有创意的简体中文）：
{
  "productSummary": "一句话抓出该商品最锋利、不可替代的核心属性（不超过36字）",
  "inferredAudience": "在当前现实事件下，最容易与该商品属性产生共鸣的真实具体人群与瞬间",
  "coreStrengths": ["具象可验证的商品硬属性1", "硬属性2", "硬属性3"],
  "hiddenOpportunity": "热点事件与商品属性之间最巧妙的化学反应交叉点（不要泛泛而谈）",
  "angles": [
    {
      "id": "angle-1",
      "category": "创意方向短标签（如：样本实测 / 场景切片 / 反常识实验 / 数据解剖 / 声音纪实）",
      "creativeFormat": "为本选题量身定制的专属内容形态（如：15秒真假对比实验 / 凌晨6点微纪录片 / 年度账单解剖报告）",
      "badge": "推荐理由短标",
      "customerVoice": "结合当下现实事件的一个极具体、有画面感的真实切面（拒绝空话）",
      "hookTitle": "极具原创性与信息密度的官方主标题（16~30字，自然融合事件与商品属性，绝不写‘写在XX前’这种套话）",
      "productSupport": "精准用到商品的哪一个具体属性/参数/机制，与事件形成天然契合",
      "whyItWorks": "为什么这个原创形态能让人眼前一亮并记住商品优点",
      "bestPlatforms": ["website", "xiaohongshu", "douyin"]
    }
  ]
}

强制要求：
- 必须输出 **5 个叙事形态完全不同**的创意方案（例如：样本实测打假、极端时间/环境切片、数据可视化解剖、真假/前后对比实验、幕后工艺/原理透明公开），绝不允许 5 个选题只是换了 5 句同义词！`;

    const parts = [{ text: promptText }];

    for (const img of images.slice(0, 3)) {
      if (img?.base64 && img?.mimeType) {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64,
          },
        });
      }
    }

    const { data: insight, inputTokens, outputTokens, attempts } = await callGeminiJson({
      apiKey,
      model,
      parts,
      temperature: 0.75,
      validator: validateAndNormalizeInsight,
    });

    const estimatedCostRmb = estimateCostRmb(model, inputTokens, outputTokens);
    recordBudgetSpend(estimatedCostRmb);

    res.json({
      insight,
      usage: {
        inputTokens,
        outputTokens,
        estimatedCostRmb,
        model,
        attempts,
      },
    });
  } catch (err) {
    console.error('[analyze error]', err);
    res.status(500).json({ error: formatFriendlyError(err) });
  }
});

// 第二步：围绕选中的官方选题与现实节点，生成品牌官方可发布物料
app.post('/api/generate', aiLimiter, enforceDailyBudget, async (req, res) => {
  try {
    const {
      productName = '',
      websiteUrl = '',
      productDescription = '',
      goal = 'traffic',
      realWorldEvent = null,
      insightSummary = '',
      selectedAngles = [],
      platforms = ['website', 'xiaohongshu', 'douyin'],
      tone = 'editorial',
      model = process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    } = req.body || {};

    if (!selectedAngles.length) {
      return res.status(400).json({ error: '请至少勾选 1 个官方传播选题再生成物料' });
    }

    const apiKey = getApiKey(req);
    if (!apiKey) {
      return res.status(401).json({
        error: '尚未配置 Gemini API Key。请在右上角「API 设置」中填入 Key，或开启「演示模式」。',
      });
    }

    const toneMap = {
      editorial: '品牌官方克制专业口吻（参考 Apple Newsroom / Notion / Linear 官方文章：客观、克制、注重事实与细节，零夸张感）',
      insight: '节点深度观察与实用指南口吻（结合当前现实时间节点，先提供真正帮得上忙的方法论或清单一览，再自然呈现官方产品方案）',
      founder: '产品团队 / 创始人真诚自述口吻（以品牌官方团队第一人称讲述为什么在这个节点推出这项能力或专题，有温度、无油腻套话）',
      authentic: '品牌官方克制专业口吻（客观、真诚、重事实）',
      educational: '节点深度观察与实用指南口吻',
      sharp: '产品团队直言核心问题口吻',
    };

    const goalMap = {
      authority: '塑造品牌专业口碑与权威可信度',
      traffic: '通过有价值的节点内容自然引导访问官网体验',
      conversion: '清晰交代产品能力与服务说明，促成理性试用或订阅',
      leads: '展示方案价值并引导高意向客户通过官方通道联系',
    };

    const needWebsite = platforms.includes('website') || !platforms.length;
    const needXhs = platforms.includes('xiaohongshu');
    const needDouyin = platforms.includes('douyin');

    const anglesText = selectedAngles
      .map(
        (a, idx) =>
          `${idx + 1}. 【${a.category}${a.creativeFormat ? ` · 专属形态：${a.creativeFormat}` : ''}】主题：${a.hookTitle}\n   - 热点切面：${a.customerVoice}\n   - 商品对应优点：${a.productSupport}`
      )
      .join('\n');

    const eventDesc = realWorldEvent?.title
      ? `${realWorldEvent.title}（${realWorldEvent.dateText || ''} ${realWorldEvent.timingBadge || ''}）`
      : '当下近期真实热点与日常场景';

    const promptText = `你是一位顶级创意总监兼品牌官方主编，正在为「${productName || '目标品牌'}」执行一次**拒绝模板化、高度原创的节点内容创作**。

【反模板铁律 —— 极其重要！】
1. **严禁八股文三段式！** 绝对禁止写“一、在XX节点大家很焦虑；二、我们产品有XX功能；三、欢迎去官网体验”这种生搬硬套的模板！
2. **必须自创与本次主题强绑定的内容结构**：
   - 如果是“实测打假”主题，官网稿就写成《实测样本 → 暴露问题 → 逐条溯源验证 → 结论》，短视频就拍成《双屏15秒真假对比实验》；
   - 如果是“场景切片”主题，官网稿就写成《凌晨/现场时间轴实录 → 关键痛点瞬间 → 商品物理属性如何化解》，短视频就拍成《无说教 ASMR/第一视角沉浸纪实》；
   - 如果是“数据解剖”主题，官网稿就写成《核心反常识数据 → 账单/流程拆解 → 量化收益》，短视频就拍成《快节奏大字数据解剖片》！
3. **让商品优点从具体事件细节里自然“长出来”**，而不是硬插一段说明书。
4. 始终保持**品牌官方账号**的克制、真实与专业度，严禁营销号小号口吻与极限词。

【品牌与现实节点】
- 品牌/商品名称：${productName || '目标品牌'}
- 品牌官网：${websiteUrl || '品牌官网'}
- 商品核心属性：${insightSummary}
- 完整商品事实：${productDescription}
- 结合的现实热点/事件：${eventDesc}
- 传播目标：${goalMap[goal] || goalMap.traffic}
- 官方调性：${toneMap[tone] || toneMap.editorial}

【已选定的原创主题与形态（必须严格按该形态展开创作！）】
${anglesText}

请严格返回以下 JSON（只输出合法 JSON，简体中文）：
{
  "strategyNote": "一句话说明本次如何把现实热点细节与商品核心优点有机融合成一个全新创意，而非套模板",
  ${
    needWebsite
      ? `"websiteArticle": {
    "formatName": "本次动态采用的原创文章体裁（如：样本实测报告 / 现场时间切片纪实 / 数据解剖专题 / 公开技术拆解）",
    "kicker": "简洁刊头（如：实测专题 · 12.19 节点观察）",
    "title": "极具原创感的主标题（18~32字，严禁使用‘写在XX前’这种套话）",
    "subtitle": "导语（50~85字，直接切入具体事件现象或实验结论，制造阅读引力）",
    "eventTieIn": "一句话说明热点与商品属性的真实结合点",
    "highlightBox": {
      "label": "最抓眼球的一个核心事实/对比/实测指标标签（如：实测误差率 / 萃取耗时对比 / 隐形消耗识别）",
      "value": "一个具象有力的核心短指标（如：12小时 → 90秒 / 100% 原文可溯 / 3秒完成分类）",
      "detail": "一句大白话解释这个指标在当前现实事件中意味着什么"
    },
    "sections": [
      { "heading": "自创小节1标题（紧扣体裁，如：实测样本与现场记录 / 凌晨6点的真实困境）", "content": "130~200字有具体细节、有画面感的原创正文" },
      { "heading": "自创小节2标题（展现商品优点如何自然解决该细节问题）", "content": "130~200字硬核具体的细节展开" },
      { "heading": "自创小节3标题（实测结果、前后对比或可带走的实用结论）", "content": "110~180字收束与自然过渡" }
    ],
    "closingCta": "自然克制的官方落版指引",
    "seoKeywords": ["关键词1", "关键词2", "关键词3", "关键词4"]
  },`
      : ''
  }
  ${
    needXhs
      ? `"xiaohongshu": {
    "titles": [
      { "title": "原创官方画报主标1（20字内，有具体画面或反常识数据）", "reason": "创意逻辑" },
      { "title": "原创官方画报主标2（20字内）", "reason": "创意逻辑" },
      { "title": "原创官方画报主标3（20字内）", "reason": "创意逻辑" }
    ],
    "body": "与上述原创体裁一致的品牌官方长文（300~450字，有具体细节与真实案例，不套公式、不装路人）",
    "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"],
    "slides": [
      {
        "pageType": "cover",
        "kicker": "原创专题标（如：现场实测 / 90秒实验 / 数据解剖）",
        "headline": "封面主标题（10~18字，强信息密度）",
        "subline": "一句点透核心反差或结论",
        "bullets": ["核心事实1", "核心事实2"],
        "footerNote": "品牌官方原创专题"
      },
      {
        "pageType": "pain",
        "kicker": "自拟第2页栏目名（不要写死‘当下处境’，按创意起名如：实测发现 / 现场还原 / 数据对照）",
        "headline": "第2页核心发现标题（10~16字）",
        "subline": "具体事实或现象描述",
        "bullets": ["具体细节1", "具体细节2", "具体细节3"],
        "footerNote": "官方实测/观察记录"
      },
      {
        "pageType": "value",
        "kicker": "自拟第3页栏目名（如：机制拆解 / 关键转折 / 物理原理）",
        "headline": "商品属性如何破局（10~16字）",
        "subline": "具象展示商品的核心优点",
        "bullets": ["核心优点兑现1", "核心优点兑现2", "核心优点兑现3"],
        "footerNote": "基于真实产品能力"
      },
      {
        "pageType": "cta",
        "kicker": "自拟第4页栏目名（如：带走结论 / 立即体验 / 完整报告）",
        "headline": "收尾行动页标题（10~16字）",
        "subline": "清晰交代官网体验方式",
        "bullets": ["要点1", "要点2", "官网路径"],
        "footerNote": "品牌官方出品"
      }
    ],
    "imagePrompt": "与本次具体场景高度匹配的商业编辑摄影提示词（描述真实光线、环境与商品细节，无文字）",
    "complianceTips": ["针对本次实测/数据表述的事实核查建议1", "建议2"]
  },`
      : ''
  }
  ${
    needDouyin
      ? `"douyin": {
    "shootingStyle": "为本条原创内容量身定制的导演拍法（如：双屏真假打假对比 / 凌晨图书馆 ASMR 静音实拍 / 第一视角账单极速解剖）",
    "hooks": [
      { "hook": "开场第一句（直接抛出实验/悬念/具体场景细节，严禁‘距离XX还有几天’的念稿感！）", "visualTip": "强视觉冲击的第一镜头动作", "reason": "为什么前3秒能抓住人" },
      { "hook": "备选开场2", "visualTip": "镜头动作", "reason": "抓人逻辑" },
      { "hook": "备选开场3", "visualTip": "镜头动作", "reason": "抓人逻辑" }
    ],
    "estimatedSeconds": 38,
    "fullVoiceover": "完全按上述 shootingStyle 撰写的 35~45 秒原创口播/旁白，有节奏、有具体细节画面，绝不念说明书",
    "jianyingText": "分段字幕纯文本（每句一行）",
    "scenes": [
      {
        "sceneNo": 1,
        "timeRange": "00:00-00:05",
        "visual": "极具体的定制镜头画面（严禁泛泛写‘桌面日历特写’！）",
        "voiceover": "该镜头台词或旁白",
        "onScreenText": "简短有力屏幕字（8字内）",
        "audioTip": "贴合该拍法的具体音效/声音设计"
      }
    ],
    "videoTitle": "原创视频标题（30字内，拒绝‘写在XX前’八股）",
    "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"],
    "pinnedComment": "官方置顶说明（自然补充测试细节或官网入口）",
    "replyScripts": ["官方公开答疑 Q1", "官方公开答疑 Q2"]
  },`
      : ''
  }
  "appleVideo": {
    "openingLine1": "紧扣本次原创主题的开场第一句（6~10字）",
    "openingLine2": "反转/核心洞察第二句（6~10字）",
    "heroTagline": "品牌登场核心主张（8~12字）",
    "heroSubtitle": "三大具象商品属性（用 × 分隔）",
    "feature1Label": "01 / 亮点一",
    "feature1Title1": "大标题第一行（6~8字）",
    "feature1Title2": "大标题第二行（6~8字）",
    "calloutTitle": "细节主标（6~8字）",
    "calloutSub": "细节说明（10~14字）",
    "feature2Label": "02 / 亮点二",
    "feature2Title1": "大标题第一行（6~8字）",
    "feature2Title2": "大标题第二行（6~8字）",
    "hudBadge": "4字指标标签",
    "hudMetric": "核心量化数字",
    "hudCaption": "指标说明（12~18字）",
    "bentoTitle": "核心优势墙标题（8~12字）",
    "specs": [
      { "big": "指标1", "unit": "定位1", "title": "标题1", "sub": "场景收益1" },
      { "big": "指标2", "unit": "定位2", "title": "标题2", "sub": "场景收益2" },
      { "big": "指标3", "unit": "定位3", "title": "标题3", "sub": "场景收益3" }
    ],
    "closingSlogan": "收尾金句（7~11字）",
    "ctaPill": "官方落版入口",
    "voiceCues": ["镜头1旁白", "镜头2旁白", "镜头3旁白", "镜头4旁白", "镜头5旁白", "镜头6旁白"]
  }
}

要求：短视频 scenes 必须输出 5 个**强动作、强视觉细节、完全契合本次 shootingStyle** 的原创分镜，严禁千篇一律的“日历→痛点→录屏→落版”固定套路！`;

    const { data: assets, inputTokens, outputTokens, attempts } = await callGeminiJson({
      apiKey,
      model,
      parts: [{ text: promptText }],
      temperature: 0.7,
      validator: (raw) => validateAndNormalizeAssets(raw, { needWebsite, needXhs, needDouyin }),
    });

    const estimatedCostRmb = estimateCostRmb(model, inputTokens, outputTokens);
    recordBudgetSpend(estimatedCostRmb);

    res.json({
      assets,
      usage: {
        inputTokens,
        outputTokens,
        estimatedCostRmb,
        model,
        attempts,
      },
    });
  } catch (err) {
    console.error('[generate error]', err);
    res.status(500).json({ error: formatFriendlyError(err) });
  }
});

// 可选增强：调用 Gemini 图像模型生成配图
app.post('/api/generate-image', aiLimiter, enforceDailyBudget, async (req, res) => {
  try {
    const {
      prompt = '',
      imageModel = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
      referenceImage = null,
    } = req.body || {};

    if (!prompt.trim()) {
      return res.status(400).json({ error: '缺少配图描述提示词' });
    }

    const apiKey = getApiKey(req);
    if (!apiKey) {
      return res.status(401).json({ error: '请先在右上角填入 Gemini API Key 后再使用 AI 生成配图功能。' });
    }

    const ai = new GoogleGenAI({ apiKey });
    const parts = [
      {
        text: `Generate a clean, aesthetic, commercial-grade social media product lifestyle photo (3:4 vertical framing, soft natural lighting, no garbled text or watermarks): ${prompt}`,
      },
    ];

    if (referenceImage?.base64 && referenceImage?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: referenceImage.mimeType,
          data: referenceImage.base64,
        },
      });
    }

    const response = await ai.models.generateContent({
      model: imageModel,
      contents: [{ role: 'user', parts }],
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    });

    const candidates = response.candidates || [];
    let imageDataUrl = null;
    for (const cand of candidates) {
      for (const p of cand?.content?.parts || []) {
        if (p.inlineData?.data) {
          const mime = p.inlineData.mimeType || 'image/png';
          imageDataUrl = `data:${mime};base64,${p.inlineData.data}`;
          break;
        }
      }
      if (imageDataUrl) break;
    }

    if (!imageDataUrl) {
      return res.status(500).json({
        error: '当前模型未返回图片数据，请检查设置的图像模型 ID（如 gemini-3.1-flash-image 或 gemini-nano-banana-2.1）。',
      });
    }

    recordBudgetSpend(0.22);
    res.json({
      imageDataUrl,
      usage: {
        inputTokens: response.usageMetadata?.promptTokenCount || 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount || 0,
        estimatedCostRmb: 0.22, // 粗略单张生图参考价
        model: imageModel,
      },
    });
  } catch (err) {
    console.error('[generate-image error]', err);
    res.status(500).json({ error: formatFriendlyError(err) });
  }
});

// 苹果风发布会动效宣传片一键渲染接口（1080×1920 竖屏 MP4，零外部视频 API 成本）
app.post('/api/render-apple-video', async (req, res) => {
  try {
    const {
      productName = '旗舰新品',
      blueprint,
      images = [],
      voiceStyle = 'male',
      accentTheme = 'amber',
    } = req.body || {};

    if (!blueprint) {
      return res.status(400).json({ error: '缺少苹果风视频分镜配置' });
    }

    const result = await renderApplePromoVideo({
      productName,
      blueprint,
      images,
      voiceStyle,
      accentTheme,
    });

    res.json(result);
  } catch (err) {
    console.error('[render-apple-video error]', err);
    res.status(500).json({ error: `渲染苹果风宣传片失败：${err?.message || String(err)}` });
  }
});

// 生产环境托管静态前端 dist/
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const server = app.listen(PORT, () => {
  console.log(`✅ 推流官 FlowPilot 后端服务已启动: http://localhost:${PORT}`);
  const cleaned = cleanupOldVideos();
  if (cleaned.removedFiles > 0) {
    console.log(`🧹 启动前清理 ${cleaned.removedFiles} 个过期临时视频（释放 ${cleaned.freedMb} MB）`);
  }
});

const schedulers = startDailyPushScheduler();
console.log(`⏰ 定时调度已就绪（整点自动推流 + 每日 03:30 磁盘清理）`);

// Day 9 优雅停机（容器/进程收到退出信号时安全释放定时器与连接）
function gracefulShutdown(signal) {
  console.log(`\n🛑 收到 ${signal} 信号，正在优雅关闭推流官服务...`);
  schedulers.stop();
  server.close(() => {
    console.log('✅ 服务已安全退出');
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
