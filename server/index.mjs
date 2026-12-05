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
  sanitizeProfile,
  findProfileByEmail,
  findProfileById,
  createProfileAccount,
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
  createRedeemCodesBatch,
  redeemCodeForUser,
  getAdminOverviewStats,
} from './store.mjs';
import {
  hashPassword,
  verifyPassword,
  signAuthToken,
  verifyAuthToken,
  extractBearerToken,
  getSubscriptionStatus,
} from './auth.mjs';
import { createRateLimiter } from './rateLimit.mjs';
import { runBrandDailyDispatch, startDailyPushScheduler } from './scheduler.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3001);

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

// Day 6 商业防线：滑动窗口限流器 + JWT 身份解析中间件
const authLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 25, name: 'auth' });
const aiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 12, name: 'ai' });
const fetchLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, name: 'fetch' });

app.use('/api', async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.authUser = null;
      req.workspaceUserId = DEFAULT_USER_ID;
      return next();
    }
    const decoded = verifyAuthToken(token);
    if (!decoded?.sub) {
      return res.status(401).json({ error: '登录凭证已失效，请重新登录。' });
    }
    const profile = await findProfileById(decoded.sub);
    if (!profile) {
      return res.status(401).json({ error: '账号不存在或已被移除，请重新登录。' });
    }
    req.authUser = sanitizeProfile(profile);
    req.subscription = getSubscriptionStatus(profile);
    req.workspaceUserId = profile.id;
    next();
  } catch (err) {
    next(err);
  }
});

function requireActiveSubscriptionIfLoggedIn(req, res, next) {
  if (req.authUser && req.subscription && !req.subscription.active) {
    return res.status(402).json({
      error: '您的订阅已到期，请续费或使用兑换码激活套餐后再继续生成。',
      code: 'SUBSCRIPTION_EXPIRED',
    });
  }
  next();
}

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

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    storageMode: getStorageMode(),
    hasServerApiKey: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    defaultTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    defaultImageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
  });
});

// ================= Day 6 新增：账号注册 / 登录 / 当前会话与套餐状态 =================
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: '请输入有效的邮箱地址' });
    }
    if (password.length < 6 || password.length > 72) {
      return res.status(400).json({ error: '密码长度需在 6～72 位之间' });
    }

    const exists = await findProfileByEmail(email);
    if (exists) {
      return res.status(409).json({ error: '该邮箱已注册，请直接登录' });
    }

    const profile = await createProfileAccount({
      email,
      passwordHash: hashPassword(password),
      displayName,
    });
    const token = signAuthToken({ sub: profile.id, email: profile.email });
    res.status(201).json({
      token,
      user: sanitizeProfile(profile),
      subscription: getSubscriptionStatus(profile),
    });
  } catch (err) {
    res.status(500).json({ error: `注册失败：${err?.message || String(err)}` });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: '请输入邮箱与密码' });
    }

    const profile = await findProfileByEmail(email);
    if (!profile || !verifyPassword(password, profile.password_hash)) {
      return res.status(401).json({ error: '邮箱或密码不正确' });
    }

    const token = signAuthToken({ sub: profile.id, email: profile.email });
    res.json({
      token,
      user: sanitizeProfile(profile),
      subscription: getSubscriptionStatus(profile),
    });
  } catch (err) {
    res.status(500).json({ error: `登录失败：${err?.message || String(err)}` });
  }
});

app.get('/api/auth/me', (req, res) => {
  if (!req.authUser) {
    return res.json({ authenticated: false, user: null, subscription: null });
  }
  res.json({
    authenticated: true,
    user: req.authUser,
    subscription: req.subscription,
  });
});

// ================= Day 5 新增：品牌托管档案库 & 每日官方推送历史库（Day 6 已接入多租户隔离与配额限制） =================
app.get('/api/brands', async (req, res) => {
  try {
    const brands = await listBrands(req.workspaceUserId);
    res.json({ brands, storageMode: getStorageMode() });
  } catch (err) {
    res.status(500).json({ error: `读取品牌托管库失败：${err?.message || String(err)}` });
  }
});

app.post('/api/brands', requireActiveSubscriptionIfLoggedIn, async (req, res) => {
  try {
    const body = req.body || {};
    if (!String(body.brand_name || '').trim() || !String(body.product_description || '').trim()) {
      return res.status(400).json({ error: '请填写品牌名称与产品核心事实后再保存托管' });
    }
    if (String(body.webhook_url || '').trim()) {
      await assertSafePublicUrl(body.webhook_url);
    }
    // 校验套餐可托管品牌数量上限
    if (req.authUser && req.subscription) {
      const existing = await listBrands(req.workspaceUserId);
      if (existing.length >= req.subscription.maxBrands) {
        return res.status(403).json({
          error: `当前「${req.subscription.planLabel}」最多托管 ${req.subscription.maxBrands} 个品牌，升级至机构多品牌版（¥199/月）可托管 10 个品牌。`,
          code: 'BRAND_LIMIT_REACHED',
        });
      }
    }
    const brand = await createBrand(body, req.workspaceUserId);
    res.status(201).json({ brand });
  } catch (err) {
    const msg = err?.message || String(err);
    res.status(msg.includes('安全拦截') || msg.includes('网址格式') ? 400 : 500).json({ error: msg });
  }
});

app.patch('/api/brands/:id', requireActiveSubscriptionIfLoggedIn, async (req, res) => {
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

// Day 7 新增：单品牌「立即执行一次自动抓官网 + 节点去重 + 质检 + 入库 + 双通道推送」
app.post('/api/brands/:id/dispatch-now', aiLimiter, requireActiveSubscriptionIfLoggedIn, async (req, res) => {
  try {
    const brand = await getBrandById(req.params.id, req.workspaceUserId);
    if (!brand) return res.status(404).json({ error: '未找到该托管品牌' });
    const result = await runBrandDailyDispatch(brand, {
      apiKeyOverride: getApiKey(req),
      model: String(req.body?.model || ''),
    });
    if (result.skipped) {
      return res.status(402).json({ error: result.message, code: result.reason });
    }
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: `立即推送失败：${err?.message || String(err)}` });
  }
});

// ================= Day 7 新增：订阅兑换码核销 & 管理员运营发码台 =================
app.post('/api/billing/redeem', authLimiter, async (req, res) => {
  try {
    if (!req.authUser) {
      return res.status(401).json({ error: '请先登录账号后再核销订阅兑换码' });
    }
    const code = String(req.body?.code || '').trim();
    const { profile, codeRecord } = await redeemCodeForUser(code, req.authUser.id);
    res.json({
      ok: true,
      user: sanitizeProfile(profile),
      subscription: getSubscriptionStatus(profile),
      redeemed: {
        code: codeRecord.code,
        planTier: codeRecord.plan_tier,
        durationDays: codeRecord.duration_days,
      },
    });
  } catch (err) {
    const msg = err?.message || String(err);
    const isBadInput = msg.includes('不存在') || msg.includes('已被使用') || msg.includes('请输入');
    res.status(isBadInput ? 400 : 500).json({ error: msg });
  }
});

function requireAdminSecret(req, res, next) {
  const configured = (process.env.ADMIN_SECRET || '').trim();
  const expected = configured || (process.env.NODE_ENV === 'production' ? '' : 'flowpilot-admin');
  if (!expected) {
    return res.status(503).json({ error: '生产环境尚未配置 ADMIN_SECRET，管理接口已自动锁定。' });
  }
  const provided = String(req.headers['x-admin-secret'] || '').trim();
  if (!provided || provided !== expected) {
    return res.status(403).json({ error: '管理员口令不正确' });
  }
  next();
}

app.get('/api/admin/overview', requireAdminSecret, async (req, res) => {
  try {
    const overview = await getAdminOverviewStats();
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: `读取运营数据失败：${err?.message || String(err)}` });
  }
});

app.post('/api/admin/codes', requireAdminSecret, async (req, res) => {
  try {
    const { planTier = 'personal', durationDays = 30, count = 5, note = '' } = req.body || {};
    const codes = await createRedeemCodesBatch({ planTier, durationDays, count, note });
    res.status(201).json({ codes });
  } catch (err) {
    res.status(500).json({ error: `生成兑换码失败：${err?.message || String(err)}` });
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

app.post('/api/pushes', requireActiveSubscriptionIfLoggedIn, async (req, res) => {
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

// 第一步：产品事实分析 + 结合现实事件挖掘品牌官方传播选题（带限流 + 订阅到期熔断）
app.post('/api/analyze', aiLimiter, requireActiveSubscriptionIfLoggedIn, async (req, res) => {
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

    const promptText = `你是一位资深品牌内容总监与企业官网编辑部负责人（参考 Apple Newsroom、Notion、Linear、飞书官方账号的发声水准）。
你的任务是帮客户以**品牌官方账号**的身份，结合**真实世界正在发生的现实时间节点**，提炼出体面、克制、有信息量、能直接发布在**品牌官网动态、官方公众号、官方小红书和官方视频号**上的核心传播选题。

【严禁事项（红线）】
- 严禁写成营销号、水军小号、假装路人安利或刷评论口吻！
- 严禁出现“家人们谁懂啊”“绝绝子”“智商税打脸”“评论区扣666”“实测避坑血泪史”“全网最牛”等浮夸低质营销词。
- 必须堂堂正正以**品牌官方 / 产品团队**的口吻，用事实、场景、具体能力和对用户当下真实处境的理解来赢得信任。

${eventSection}

【待分析品牌与产品事实】
- 品牌/产品名称：${productName || '（请从产品介绍中识别）'}
- 官网与产品事实：
${productDescription}
- 预设目标受众：${targetAudience || '（未指定，请根据产品与当前现实节点精准判断）'}
- 本次官方传播目标：${goalMap[goal] || goalMap.traffic}
${images.length > 0 ? `- 客户同时上传了 ${images.length} 张产品实拍/界面截图，请结合图片中的真实细节一起分析。` : ''}
${
  Array.isArray(avoidAngles) && avoidAngles.length > 0
    ? `- 【14 天去重约束 · 以下传播角度近期已发布过，本次严禁重复】：\n  ${avoidAngles
        .slice(0, 14)
        .map((a, i) => `${i + 1}. ${String(a)}`)
        .join('\n  ')}`
    : ''
}

请严格按照以下 JSON 格式返回结果（只输出合法 JSON，全部使用克制、专业、自然流畅的简体中文）：
{
  "productSummary": "用一句简洁克制的官方定位语说清产品核心价值（不超过36字）",
  "inferredAudience": "精准描述在当前时间节点下，最需要本产品的 1~2 类人群及他们此刻的真实处境",
  "coreStrengths": ["可验证的产品事实优势1", "可验证的产品事实优势2", "可验证的产品事实优势3"],
  "hiddenOpportunity": "结合当前现实时间节点，品牌官方最容易建立专业好感与差异化信任的切入机会",
  "angles": [
    {
      "id": "angle-1",
      "category": "现实节点专题",
      "badge": "官网首推",
      "customerVoice": "描述目标用户在当前时间节点面临的真实处境与核心难题（客观写实，非夸张吐槽）",
      "hookTitle": "适合官方专栏或画报主标题的传播切入点（16~30字，有信息密度、克制体面）",
      "productSupport": "产品具体靠哪项真实功能、标准或交付机制来承接这个现实需求",
      "whyItWorks": "从品牌信任与信息价值角度说明为什么官方发这个内容能让目标客户愿意点击访问官网",
      "bestPlatforms": ["website", "xiaohongshu", "douyin"]
    }
  ]
}

要求：
1. angles 数组必须恰好包含 **5 个**角度不同的官方传播选题，分别覆盖：
   - 现实节点专题（紧扣当前现实事件与倒计时处境）
   - 实用方法论指南（先输出高质量行业/场景干货清单，再自然给出产品支持）
   - 产品标准与事实拆解（公开产品背后的技术原理、交付标准或真实数据对比）
   - 典型使用场景实录（聚焦一个具体、真实的高频工作/学习/生活片段）
   - 品牌立场与长期价值（阐释品牌为什么做这件事，建立长期专业信赖）
2. 所有表达必须像一线科技或消费品牌官方编辑部撰写，干净、克制、有事实依据。`;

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

    res.json({
      insight,
      usage: {
        inputTokens,
        outputTokens,
        estimatedCostRmb: estimateCostRmb(model, inputTokens, outputTokens),
        model,
        attempts,
      },
    });
  } catch (err) {
    console.error('[analyze error]', err);
    res.status(500).json({ error: formatFriendlyError(err) });
  }
});

// 第二步：围绕选中的官方选题与现实节点，生成品牌官方可发布物料（带限流 + 订阅到期熔断）
app.post('/api/generate', aiLimiter, requireActiveSubscriptionIfLoggedIn, async (req, res) => {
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
          `${idx + 1}. 【${a.category}】官方选题：${a.hookTitle}\n   - 现实处境：${a.customerVoice}\n   - 产品事实支撑：${a.productSupport}`
      )
      .join('\n');

    const eventDesc = realWorldEvent?.title
      ? `${realWorldEvent.title}（${realWorldEvent.dateText || ''} ${realWorldEvent.timingBadge || ''}）`
      : '当下近期日常业务与生活节点';

    const promptText = `你是一家顶级品牌官方内容编辑部的主编。
现在请严格围绕客户选定的**官方传播选题**与**现实时间节点**，生成一套可以直接发布在**品牌自己官网动态、微信公众号、官方小红书和官方视频号/抖音**上的专业宣传物料。

【硬性品质红线】
1. 全篇必须以**品牌官方账号 / 产品团队**身份发声，严禁伪装成路人小号或营销号！
2. 严禁使用“家人们谁懂啊”“实测打脸”“评论区扣666”“绝对第一”“100%有效”等廉价营销词或堆砌 emoji。
3. 必须自然融入所选现实时间节点（${eventDesc}），做到言之有物、有事实、有克制的专业美感。

【品牌与节点信息】
- 品牌/产品名称：${productName || '目标品牌'}
- 品牌官网：${websiteUrl || '品牌官网'}
- 核心价值定位：${insightSummary}
- 产品详情事实：${productDescription}
- 结合现实事件：${eventDesc}
- 传播目标：${goalMap[goal] || goalMap.traffic}
- 官方调性：${toneMap[tone] || toneMap.editorial}

【选定的核心传播选题】
${anglesText}

请严格返回以下 JSON 结构（只输出合法 JSON，全部使用干净专业的简体中文）：
{
  "strategyNote": "一句话说明本次官方内容如何把现实时间节点与产品真实能力自然结合",
  ${
    needWebsite
      ? `"websiteArticle": {
    "kicker": "刊头短标（例如：官方专栏 · 12.19 考研节点专题）",
    "title": "官网动态 / 公众号官方主标题（18~32字，有信息密度、克制有力量）",
    "subtitle": "副标题/导语（45~80字，交代当下时间节点与文章核心价值）",
    "eventTieIn": "一句话说明本文结合的现实时间节点与发布时机",
    "sections": [
      { "heading": "一、小节标题（直指现实处境或核心问题）", "content": "120~180字严谨流畅的官方正文段落" },
      { "heading": "二、小节标题（展开产品事实能力与方法）", "content": "120~180字严谨流畅的官方正文段落" },
      { "heading": "三、小节标题（在这个时间节点如何使用与获得支持）", "content": "100~160字清晰落地的官方指引" }
    ],
    "closingCta": "克制体面的官方落版行动引导（例如引导访问官网专题页体验，不叫卖）",
    "seoKeywords": ["关键词1", "关键词2", "关键词3", "关键词4"]
  },`
      : ''
  }
  ${
    needXhs
      ? `"xiaohongshu": {
    "titles": [
      { "title": "官方图文备选标题1（20字内，克制清晰、结合节点）", "reason": "信息价值与点击逻辑" },
      { "title": "官方图文备选标题2（20字内）", "reason": "信息价值与点击逻辑" },
      { "title": "官方图文备选标题3（20字内）", "reason": "信息价值与点击逻辑" }
    ],
    "body": "品牌官方账号图文正文（300~450字，结构清爽、分点明确、克制使用极少或不使用 emoji，像优秀品牌官方号一样专业真诚，结尾自然给出官网体验指引）",
    "hashtags": ["#官方话题1", "#节点话题2", "#行业标签3", "#品牌名4"],
    "slides": [
      {
        "pageType": "cover",
        "kicker": "顶部刊头标（例如：12.19 节点观察 · 官方指南）",
        "headline": "封面主标题（10~18字，有设计感与信息感）",
        "subline": "封面副标题（15~24字，点出核心事实）",
        "bullets": ["核心要点1", "核心要点2"],
        "footerNote": "品牌官方发布 · 滑动查看完整说明"
      },
      {
        "pageType": "pain",
        "kicker": "01 / 当下真实处境",
        "headline": "节点核心挑战标题（10~16字）",
        "subline": "客观概括用户在当前节点面临的效率或质量难题",
        "bullets": ["真实问题1", "真实问题2", "真实问题3"],
        "footerNote": "官方观察整理"
      },
      {
        "pageType": "value",
        "kicker": "02 / 产品事实方案",
        "headline": "产品如何解决（10~16字）",
        "subline": "用具体标准、机制或实测结果说话",
        "bullets": ["产品能力1", "产品能力2", "产品能力3"],
        "footerNote": "所有功能均可在官网核验"
      },
      {
        "pageType": "cta",
        "kicker": "03 / 节点使用指引",
        "headline": "快速上手与官方支持（10~16字）",
        "subline": "清晰交代适用人群与官网访问方式",
        "bullets": ["适用场景1", "适用场景2", "官网体验路径"],
        "footerNote": "品牌官方出品 · 欢迎收藏查阅"
      }
    ],
    "imagePrompt": "一段可直接发给 AI 生图模型的高级商业编辑摄影提示词（极简光影、自然真实办公/学习/生活环境，无乱码文字）",
    "complianceTips": ["发布前事实与合规自查提醒1", "发布前事实与合规自查提醒2"]
  },`
      : ''
  }
  ${
    needDouyin
      ? `"douyin": {
    "hooks": [
      { "hook": "官方短视频开篇第一句1（结合现实节点，克制有张力）", "visualTip": "对应的真实场景/产品界面画面", "reason": "为什么能留住精准目标用户" },
      { "hook": "官方短视频开篇第一句2", "visualTip": "对应画面", "reason": "留存逻辑" },
      { "hook": "官方短视频开篇第一句3", "visualTip": "对应画面", "reason": "留存逻辑" }
    ],
    "estimatedSeconds": 40,
    "fullVoiceover": "完整的35~50秒品牌官方口播逐字稿，语速平稳清晰、专业真诚、像优质品牌宣传短片或产品经理讲解",
    "jianyingText": "分段整理好、可直接用于视频字幕与配音的纯口播文案（每句一行）",
    "scenes": [
      {
        "sceneNo": 1,
        "timeRange": "00:00-00:05",
        "visual": "真实场景实拍或官网产品录屏画面描述",
        "voiceover": "该镜头官方口播台词",
        "onScreenText": "极简屏幕字幕（8字以内）",
        "audioTip": "克制背景乐或环境音建议"
      }
    ],
    "videoTitle": "官方视频号 / 抖音发布标题（30字内，克制专业）",
    "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"],
    "pinnedComment": "官方账号置顶说明（提供官网链接指引、节点专题入口或使用帮助，不装路人）",
    "replyScripts": ["官方公开答疑 Q1（回应适用范围或收费透明度）", "官方公开答疑 Q2（回应数据安全或交付标准）"]
  },`
      : ''
  }
  "appleVideo": {
    "openingLine1": "纯黑开场第一句（6~10字，呼应现实节点）",
    "openingLine2": "开场转折第二句（6~10字，点出核心主张）",
    "heroTagline": "品牌登场极简核心主张（8~12字）",
    "heroSubtitle": "三大核心产品事实（用 × 分隔）",
    "feature1Label": "01 / 核心能力一（6字内）",
    "feature1Title1": "能力一大标题第一行（6~8字）",
    "feature1Title2": "能力一大标题第二行（6~8字）",
    "calloutTitle": "产品细节主标（6~8字）",
    "calloutSub": "细节事实说明（10~14字）",
    "feature2Label": "02 / 核心能力二（6字内）",
    "feature2Title1": "能力二大标题第一行（6~8字）",
    "feature2Title2": "能力二大标题第二行（6~8字）",
    "hudBadge": "圆环内4字指标标签",
    "hudMetric": "核心量化指标（如：100%溯源 或 90秒 或 T-14天）",
    "hudCaption": "指标下方简短说明（12~18字）",
    "bentoTitle": "核心规格墙标题（8~12字）",
    "specs": [
      { "big": "硬核指标1（4~6字）", "unit": "简短定位（4~6字）", "title": "优势标题（10~14字）", "sub": "具体场景收益（16~22字）" },
      { "big": "硬核指标2", "unit": "简短定位", "title": "优势标题", "sub": "具体场景收益" },
      { "big": "硬核指标3", "unit": "简短定位", "title": "优势标题", "sub": "具体场景收益" }
    ],
    "closingSlogan": "品牌收尾金句（7~11字）",
    "ctaPill": "官方行动引导胶囊（10~14字）",
    "voiceCues": [
      "镜头1克制旁白（12~18字）",
      "镜头2产品登场旁白（12~18字）",
      "镜头3能力一旁白（12~18字）",
      "镜头4能力二旁白（12~18字）",
      "镜头5核心规格旁白（12~18字）",
      "镜头6品牌收尾旁白（10~14字）"
    ]
  }
}

注意：短视频 scenes 数组输出 5 个连贯镜头（现实节点切入 → 真实问题呈现 → 产品界面/实景演示 → 核心标准对比 → 官方落版引导）。`;

    const { data: assets, inputTokens, outputTokens, attempts } = await callGeminiJson({
      apiKey,
      model,
      parts: [{ text: promptText }],
      temperature: 0.7,
      validator: (raw) => validateAndNormalizeAssets(raw, { needWebsite, needXhs, needDouyin }),
    });

    res.json({
      assets,
      usage: {
        inputTokens,
        outputTokens,
        estimatedCostRmb: estimateCostRmb(model, inputTokens, outputTokens),
        model,
        attempts,
      },
    });
  } catch (err) {
    console.error('[generate error]', err);
    res.status(500).json({ error: formatFriendlyError(err) });
  }
});

// 可选增强：调用 Gemini 图像模型生成配图（带限流 + 订阅到期熔断）
app.post('/api/generate-image', aiLimiter, requireActiveSubscriptionIfLoggedIn, async (req, res) => {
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

app.listen(PORT, () => {
  console.log(`✅ 推流官 FlowPilot 后端服务已启动: http://localhost:${PORT}`);
  startDailyPushScheduler();
  console.log(`⏰ 每日定时推流调度器已就绪（每小时整点自动巡检已启用的托管品牌）`);
});
