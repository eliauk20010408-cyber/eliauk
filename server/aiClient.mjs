import { GoogleGenAI } from '@google/genai';
import { auditFactGrounding } from './factGuard.mjs';

const DEFAULT_TIMEOUT_MS = 45_000;
const DEFAULT_MAX_RETRIES = 2;

export class SchemaValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SchemaValidationError';
  }
}

export function parseJsonSafe(rawText) {
  if (!rawText) throw new SchemaValidationError('模型未返回有效文本');
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (match && match[1]) {
      try {
        return JSON.parse(match[1].trim());
      } catch {
        // 继续尝试截取最外层大括号
      }
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch {
        // fallthrough
      }
    }
    throw new SchemaValidationError('模型返回的 JSON 格式解析失败');
  }
}

function isNonRetryableError(err) {
  const msg = String(err?.message || err || '');
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('API key not valid') ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('404') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('not found')
  );
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`ETIMEDOUT: 模型响应超时（超过 ${Math.round(timeoutMs / 1000)} 秒）`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * 校验并规范化「第一步：卖点洞察」JSON 结构，防止缺字段导致前端渲染报错
 */
export function validateAndNormalizeInsight(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new SchemaValidationError('洞察结果不是合法对象');
  }

  const productSummary = String(raw.productSummary || '').trim();
  const inferredAudience = String(raw.inferredAudience || '').trim();
  const hiddenOpportunity = String(raw.hiddenOpportunity || '').trim();
  const coreStrengths = Array.isArray(raw.coreStrengths)
    ? raw.coreStrengths.map((s) => String(s || '').trim()).filter(Boolean)
    : [];

  if (!productSummary) {
    throw new SchemaValidationError('缺少核心字段 productSummary');
  }
  if (!Array.isArray(raw.angles) || raw.angles.length < 3) {
    throw new SchemaValidationError('angles 宣传点数组数量不足（至少需要 3 个）');
  }

  const angles = raw.angles.slice(0, 6).map((item, idx) => {
    const hookTitle = String(item?.hookTitle || '').trim();
    const customerVoice = String(item?.customerVoice || '').trim();
    const productSupport = String(item?.productSupport || '').trim();
    if (!hookTitle) {
      throw new SchemaValidationError(`第 ${idx + 1} 个卖点缺少 hookTitle`);
    }
    const rawPlatforms = Array.isArray(item?.bestPlatforms) ? item.bestPlatforms : [];
    const bestPlatforms = rawPlatforms.filter((p) => p === 'xiaohongshu' || p === 'douyin');
    return {
      id: String(item?.id || `angle-${idx + 1}`),
      category: String(item?.category || `原创视角 ${idx + 1}`),
      creativeFormat: String(item?.creativeFormat || '').trim() || undefined,
      badge: String(item?.badge || '原创推荐'),
      customerVoice: customerVoice || '结合当下现实节点切入真实具体场景。',
      hookTitle,
      productSupport: productSupport || productSummary,
      whyItWorks: String(item?.whyItWorks || '热点细节与商品核心属性自然咬合，具备真实信息价值。'),
      bestPlatforms: bestPlatforms.length > 0 ? bestPlatforms : ['website', 'xiaohongshu', 'douyin'],
    };
  });

  return {
    productSummary,
    inferredAudience: inferredAudience || '对该产品解决的痛点有强需求的精准用户',
    coreStrengths: coreStrengths.length > 0 ? coreStrengths : [productSummary],
    hiddenOpportunity: hiddenOpportunity || '通过真实场景对比放大情绪价值，更易在信息流中被收藏转发。',
    angles,
  };
}

/**
 * 校验「第二步：多平台官方宣传物料」JSON 结构
 */
export function validateAndNormalizeAssets(raw, { needWebsite = true, needXhs, needDouyin }) {
  if (!raw || typeof raw !== 'object') {
    throw new SchemaValidationError('物料结果不是合法对象');
  }

  if (needWebsite && raw.websiteArticle) {
    const art = raw.websiteArticle;
    if (!String(art.title || '').trim() || !Array.isArray(art.sections) || art.sections.length === 0) {
      throw new SchemaValidationError('官网/公众号官方稿件缺少必填字段（title 或 sections）');
    }
  }

  if (needXhs) {
    const xhs = raw.xiaohongshu;
    if (!xhs || !Array.isArray(xhs.titles) || xhs.titles.length === 0 || !String(xhs.body || '').trim()) {
      throw new SchemaValidationError('官方图文物料缺少必填字段（titles 或 body）');
    }
    if (!Array.isArray(xhs.slides) || xhs.slides.length === 0) {
      throw new SchemaValidationError('官方图文画报缺少 slides 页面');
    }
  }

  if (needDouyin) {
    const dy = raw.douyin;
    if (!dy || !Array.isArray(dy.hooks) || dy.hooks.length === 0 || !String(dy.fullVoiceover || '').trim()) {
      throw new SchemaValidationError('官方短视频物料缺少必填字段（hooks 或 fullVoiceover）');
    }
    if (!Array.isArray(dy.scenes) || dy.scenes.length === 0) {
      throw new SchemaValidationError('官方短视频缺少分镜脚本 scenes');
    }
  }

  return {
    ...raw,
    strategyNote: String(raw.strategyNote || '已结合现实时间节点，生成可直接发布于品牌官网与官方账号的宣传物料。'),
  };
}

/**
 * Day 4 商用质量闸门：自动质检官方宣传物料是否混入营销号口吻、水军刷评词或广告法极限词
 * 供 Eval 评测脚本与 Day 7 定时推送前自动校验共用
 */
const BANNED_MARKETING_TERMS = [
  '家人们谁懂啊',
  '家人们',
  '绝绝子',
  '智商税',
  '直接打脸',
  '评论区扣',
  '扣666',
  '自来水安利',
  '全网第一',
  '绝对第一',
  '100%有效',
  '100%通过',
  '史上最强',
  '闭眼冲',
  '血泪避坑',
];

export function auditOfficialContent(
  payload,
  { expectedEventKeyword = '', sourceText = '', eventText = '' } = {}
) {
  const flatText = JSON.stringify(payload || {});
  const hits = BANNED_MARKETING_TERMS.filter((term) => flatText.includes(term));

  const hasWebsiteArticle = Boolean(
    payload?.websiteArticle?.title &&
      Array.isArray(payload?.websiteArticle?.sections) &&
      payload.websiteArticle.sections.length >= 2
  );
  const hasSlides = Array.isArray(payload?.xiaohongshu?.slides) && payload.xiaohongshu.slides.length >= 3;
  const hasDouyinScenes = Array.isArray(payload?.douyin?.scenes) && payload.douyin.scenes.length >= 4;
  const eventBound = expectedEventKeyword ? flatText.includes(expectedEventKeyword) : true;

  // 事实边界交叉核验（严禁替客户杜撰官网不存在的专题、活动、实测数字或虚构样本）
  const factCheck = auditFactGrounding(payload, {
    sourceText,
    eventText: eventText || expectedEventKeyword,
  });

  // 100 分制商用质量分：结构完整 35 分 + 无营销号/极限词 25 分 + 事实边界零杜撰 25 分 + 现实节点融入 15 分
  let score = 0;
  if (hasWebsiteArticle) score += 13;
  if (hasSlides) score += 11;
  if (hasDouyinScenes) score += 11;
  score += Math.max(0, 25 - hits.length * 15);
  score += Math.max(0, 25 - factCheck.scoreDeduction);
  if (eventBound) score += 15;

  return {
    score,
    passed: score >= 85 && hits.length === 0 && factCheck.passed,
    bannedHits: hits,
    factCheck,
    checks: {
      hasWebsiteArticle,
      hasSlides,
      hasDouyinScenes,
      eventBound,
      factGrounded: factCheck.passed,
    },
  };
}

/**
 * 商用级 Gemini JSON 调用封装：超时保护 + 自动指数退避重试 + 严格 Schema 校验
 */
export async function callGeminiJson({
  apiKey,
  model,
  parts,
  temperature = 0.75,
  validator,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
}) {
  const ai = new GoogleGenAI({ apiKey });
  let lastError;
  let attempts = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts = attempt + 1;
    try {
      const requestParts =
        attempt > 0 && lastError instanceof SchemaValidationError
          ? [
              ...parts,
              {
                text: `\n\n【重要修正】你上一次的输出未通过严格 JSON 校验（原因：${lastError.message}）。请务必只输出完整合法的 JSON 对象，并补齐所有必填字段！`,
              },
            ]
          : parts;

      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: requestParts }],
          config: {
            responseMimeType: 'application/json',
            temperature: attempt > 0 ? Math.max(0.3, temperature - 0.2) : temperature,
          },
        }),
        timeoutMs
      );

      const parsed = parseJsonSafe(response.text);
      const data = validator ? validator(parsed) : parsed;

      return {
        data,
        inputTokens: response.usageMetadata?.promptTokenCount || 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount || 0,
        attempts,
      };
    } catch (err) {
      lastError = err;
      if (isNonRetryableError(err) || attempt === maxRetries) {
        break;
      }
      const backoffMs = 800 * (attempt + 1);
      console.warn(
        `⚠️ [AI 重试 ${attempt + 1}/${maxRetries}] ${err?.message || err}，${backoffMs}ms 后重试...`
      );
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }

  throw lastError;
}
