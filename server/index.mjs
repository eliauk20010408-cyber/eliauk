import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { renderApplePromoVideo, GENERATED_VIDEOS_DIR } from './appleVideoRenderer.mjs';
import { fetchWebsiteSnapshot } from './urlFetcher.mjs';
import {
  callGeminiJson,
  validateAndNormalizeInsight,
  validateAndNormalizeAssets,
  SchemaValidationError,
} from './aiClient.mjs';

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
    hasServerApiKey: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    defaultTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    defaultImageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
  });
});

// Day 3 新增：安全抓取客户官网卖点（内置 SSRF 防护 + 大小/超时熔断 + 内容指纹）
app.post('/api/fetch-url', async (req, res) => {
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

// 第一步：产品优点分析 + 站在用户立场挖掘宣传点
app.post('/api/analyze', async (req, res) => {
  try {
    const {
      productName = '',
      productDescription = '',
      targetAudience = '',
      goal = 'traffic',
      images = [],
      avoidAngles = [],
      model = process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    } = req.body || {};

    if (!productDescription.trim()) {
      return res.status(400).json({ error: '请先输入产品介绍或功能说明' });
    }

    const apiKey = getApiKey(req);
    if (!apiKey) {
      return res.status(401).json({
        error: '尚未配置 Gemini API Key。请在右上角「API 与模型设置」中填入 Key，或开启「演示模式」先体验完整流程。',
      });
    }

    const goalMap = {
      traffic: '吸引更多潜在用户点击、访问、下载或试用（最大化点击率与好奇心）',
      leads: '让高意向客户产生信任并主动私信、评论求链接或留下联系方式',
      conversion: '直接种草并促成下单/付费体验（强化痛点紧迫感与性价比）',
    };

    const promptText = `你是一位深耕抖音和小红书的顶级增长营销专家 + 消费者心理洞察师。
你的任务不是写自嗨的官方广告，而是帮商家彻底看懂自己的产品，然后**完全站在“客户的客户（终端消费者）”的立场上**，找出最能让普通用户在刷手机的 2 秒内停下来、产生共鸣并愿意去访问/使用的宣传卖点。

【待分析产品信息】
- 产品名称：${productName || '（未填写，请从介绍中识别）'}
- 产品介绍与功能：
${productDescription}
- 商家预估的目标客群：${targetAudience || '（未指定，请你根据产品精准推断最容易买单的人群）'}
- 核心推广目标：${goalMap[goal] || goalMap.traffic}
${images.length > 0 ? `- 商家同时上传了 ${images.length} 张产品实拍/截图，请结合图片里的视觉卖点一起分析。` : ''}
${
  Array.isArray(avoidAngles) && avoidAngles.length > 0
    ? `- 【去重约束 · 过去 14 天已推送过以下角度，本次严禁重复，必须挖掘全新切入点】：\n  ${avoidAngles
        .slice(0, 14)
        .map((a, i) => `${i + 1}. ${String(a)}`)
        .join('\n  ')}`
    : ''
}

请严格按照以下 JSON 格式返回结果（不要输出任何 Markdown 解释文字，只输出合法 JSON，全部使用自然、接地气的简体中文）：
{
  "productSummary": "用一句大白话说清楚这个产品到底帮用户解决了什么问题（不超过35字）",
  "inferredAudience": "精准描述最容易买单的 1~2 类具体人群及他们的典型生活/工作场景",
  "coreStrengths": ["硬核优势1（翻译成用户能感知的好处）", "硬核优势2", "硬核优势3"],
  "hiddenOpportunity": "商家自己可能没意识到、但在抖音/小红书上特别容易出圈的隐藏卖点或情绪价值",
  "angles": [
    {
      "id": "angle-1",
      "category": "痛点直击",
      "badge": "高点击潜力",
      "customerVoice": "用第一人称写出目标用户平时的真实吐槽或焦虑（例如：'每次……都快崩溃了'）",
      "hookTitle": "一句极具吸引力的核心宣传卖点/钩子（15~28字，说人话、有画面感）",
      "productSupport": "产品具体靠什么功能/特性来兑现这个卖点",
      "whyItWorks": "从用户心理说明为什么这个点能吸引他点击访问和使用",
      "bestPlatforms": ["xiaohongshu", "douyin"]
    }
  ]
}

要求：
1. angles 数组必须恰好包含 **5 个**角度截然不同的宣传点，分别覆盖：
   - 痛点直击（解决最烦人的麻烦）
   - 效率/省钱对比（用前后对比或算账打动人）
   - 真实场景代入（某个高频具体时刻）
   - 反常识/惊喜卖点（打破认知、引发好奇点击）
   - 情绪/体验共鸣（让人觉得懂自己、想收藏转发）
2. 严禁使用“行业领先”“全方位赋能”“革命性体验”等空洞 AI 广告词，必须像真实用户聊天一样具体、锋利、有场景感。`;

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

// 第二步：围绕选中的宣传点，生成小红书/抖音推广物料
app.post('/api/generate', async (req, res) => {
  try {
    const {
      productName = '',
      productDescription = '',
      goal = 'traffic',
      insightSummary = '',
      selectedAngles = [],
      platforms = ['xiaohongshu', 'douyin'],
      tone = 'authentic',
      model = process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    } = req.body || {};

    if (!selectedAngles.length) {
      return res.status(400).json({ error: '请至少勾选 1 个宣传点再生成物料' });
    }

    const apiKey = getApiKey(req);
    if (!apiKey) {
      return res.status(401).json({
        error: '尚未配置 Gemini API Key。请在右上角「API 与模型设置」中填入 Key，或开启「演示模式」。',
      });
    }

    const toneMap = {
      authentic: '真实用户种草/自来水测评感（像朋友真心安利，有细节、不硬广、降低防备心）',
      educational: '高价值干货/效率科普感（先给方法论或避坑知识，再自然引出产品，高收藏率）',
      sharp: '犀利痛点吐槽/强反转风格（开头扎心直戳痛点，节奏快、强对比、高完播高评论）',
    };

    const goalMap = {
      traffic: '引导用户去搜索/点击/试用产品',
      leads: '引导用户在评论区扣关键词或私信咨询获取',
      conversion: '打消顾虑并促成立即体验或下单',
    };

    const needXhs = platforms.includes('xiaohongshu');
    const needDouyin = platforms.includes('douyin');

    const anglesText = selectedAngles
      .map(
        (a, idx) =>
          `${idx + 1}. 【${a.category}】宣传钩子：${a.hookTitle}\n   - 用户痛点原话：${a.customerVoice}\n   - 产品支撑功能：${a.productSupport}`
      )
      .join('\n');

    const promptText = `你是一位操盘过上百篇小红书万赞笔记和抖音百万播放短视频的爆款内容总监。
现在请严格围绕客户**已经选定的核心宣传点**，生成可以直接发布、高吸引力的推广物料。

【产品信息】
- 产品名称：${productName || '目标产品'}
- 产品核心价值：${insightSummary}
- 产品详情参考：${productDescription}
- 推广目标：${goalMap[goal] || goalMap.traffic}
- 内容风格：${toneMap[tone] || toneMap.authentic}

【用户钦点的核心宣传点（必须作为整篇内容的重中之重）】
${anglesText}

请严格返回以下 JSON 结构（不要包含多余说明文字，全部使用自然流畅的简体中文，避免触发小红书/抖音极限词如“第一、绝对、最好、100%有效”）：
{
  "strategyNote": "一句话说明这套物料是如何把所选宣传点转化为高点击、高访问动作的",
  ${
    needXhs
      ? `"xiaohongshu": {
    "titles": [
      { "title": "备选标题1（20字以内，带吸睛数字/痛点/反差，符合小红书调性）", "reason": "为什么点击率高" },
      { "title": "备选标题2", "reason": "点击逻辑" },
      { "title": "备选标题3", "reason": "点击逻辑" }
    ],
    "body": "完整的小红书种草正文（350~550字，短段落，合理穿插 emoji 提升可读性，真实自然，结尾带不生硬的互动/引导访问话术）",
    "hashtags": ["#标签1", "#标签2", "#标签3", "#标签4", "#标签5", "#标签6"],
    "slides": [
      {
        "pageType": "cover",
        "kicker": "顶部小标（4~8字，如：实测避坑 / 打工人必备）",
        "headline": "封面超大主标题（10~18字，极强视觉冲击）",
        "subline": "封面副标题（15~24字，补充利益点）",
        "bullets": ["核心关键词1", "核心关键词2"],
        "footerNote": "底部引导（如：左滑看实测对比 →）"
      },
      {
        "pageType": "pain",
        "kicker": "01 / 你是不是也这样？",
        "headline": "痛点共鸣页标题（10~16字）",
        "subline": "一句话点出痛点场景",
        "bullets": ["具体痛点1（简短有力）", "具体痛点2", "具体痛点3"],
        "footerNote": "继续左滑看解法 →"
      },
      {
        "pageType": "value",
        "kicker": "02 / 核心亮点拆解",
        "headline": "产品爽点页标题（10~16字）",
        "subline": "用结果说话，而非枯燥参数",
        "bullets": ["亮点体验1", "亮点体验2", "亮点体验3"],
        "footerNote": "真实使用体验整理"
      },
      {
        "pageType": "cta",
        "kicker": "03 / 适合谁 & 怎么用",
        "headline": "行动召唤页标题（10~16字）",
        "subline": "降低决策门槛，鼓励立刻体验",
        "bullets": ["推荐人群1", "推荐人群2", "如何开始体验/获取"],
        "footerNote": "收藏备用 · 评论区可交流"
      }
    ],
    "imagePrompt": "一段可直接发给 AI 生图模型的高质感配图提示词（描述干净、真实生活场景化的产品视觉氛围，画面中不要出现乱码文字）",
    "complianceTips": ["防限流提醒1（针对当前产品的具体注意事项）", "防限流提醒2"]
  },`
      : ''
  }
  ${
    needDouyin
      ? `"douyin": {
    "hooks": [
      { "hook": "黄金前3秒口播钩子1（直接抓住注意力）", "visualTip": "前3秒配合的画面动作", "reason": "为什么能拉高3秒留存" },
      { "hook": "黄金前3秒口播钩子2", "visualTip": "画面动作", "reason": "留存逻辑" },
      { "hook": "黄金前3秒口播钩子3", "visualTip": "画面动作", "reason": "留存逻辑" }
    ],
    "estimatedSeconds": 42,
    "fullVoiceover": "完整的35~55秒短视频口播逐字稿，口语化短句、节奏紧凑、好读不拗口",
    "jianyingText": "专门整理好、可直接复制到剪映【图文成片】功能的分段纯文案（不含镜头提示词，每句一行）",
    "scenes": [
      {
        "sceneNo": 1,
        "timeRange": "00:00-00:03",
        "visual": "具体拍摄/录屏/素材画面描述",
        "voiceover": "该镜头的口播台词",
        "onScreenText": "屏幕大字花字（8字以内）",
        "audioTip": "音效或BGM节奏建议"
      }
    ],
    "videoTitle": "抖音发布标题（带吸睛点，30字内）",
    "hashtags": ["#抖音话题1", "#抖音话题2", "#抖音话题3", "#抖音话题4"],
    "pinnedComment": "发布后立刻置顶的第一条评论（自然引导用户点击/搜索/私信，提高访问率）",
    "replyScripts": ["面对‘怎么用/在哪看’的回复话术", "面对‘贵不贵/靠谱吗’的回复话术"]
  },`
      : ''
  }
  "appleVideo": {
    "openingLine1": "苹果发布会纯黑开场第一句（6~10字，直戳痛点）",
    "openingLine2": "开场卡点反转第二句（6~10字，有锋芒）",
    "heroTagline": "产品登场极简核心主张（8~12字）",
    "heroSubtitle": "一句话三大核心亮点（用 × 分隔）",
    "feature1Label": "01 / 核心卖点一标签（6字内）",
    "feature1Title1": "卖点一大标题第一行（6~8字）",
    "feature1Title2": "卖点一大标题第二行（6~8字）",
    "calloutTitle": "产品局部拆解指引主标（6~8字）",
    "calloutSub": "局部指引副说明（10~14字）",
    "feature2Label": "02 / 核心卖点二标签（6字内）",
    "feature2Title1": "卖点二大标题第一行（6~8字）",
    "feature2Title2": "卖点二大标题第二行（6~8字）",
    "hudBadge": "仪表盘圆环内4字标签（如：极速运行）",
    "hudMetric": "大号视觉冲击指标（如：3.0s 或 90秒 或 25:00 或 ¥3/杯）",
    "hudCaption": "指标下方简短说明（12~18字）",
    "bentoTitle": "Bento参数墙顶部标题（8~12字）",
    "specs": [
      { "big": "硬核数字/关键词1（4~6字）", "unit": "简短定位（4~6字）", "title": "优势标题（10~14字）", "sub": "用户场景收益（16~22字）" },
      { "big": "硬核数字/关键词2", "unit": "简短定位", "title": "优势标题", "sub": "用户场景收益" },
      { "big": "硬核数字/关键词3", "unit": "简短定位", "title": "优势标题", "sub": "用户场景收益" }
    ],
    "closingSlogan": "收尾极简金句（7~11字）",
    "ctaPill": "行动引导胶囊文案（10~14字）",
    "voiceCues": [
      "镜头1简短有力旁白（12~18字）",
      "镜头2产品登场旁白（12~18字）",
      "镜头3卖点一旁白（12~18字）",
      "镜头4卖点二旁白（12~18字）",
      "镜头5硬核参数墙旁白（12~18字）",
      "镜头6品牌收尾金句旁白（10~14字）"
    ]
  }
}

注意：抖音 scenes 数组请输出 5~6 个连贯分镜，完整覆盖开头钩子 → 痛点放大 → 产品演示/核心卖点 → 对比证言 → 行动引导（CTA）。`;

    const { data: assets, inputTokens, outputTokens, attempts } = await callGeminiJson({
      apiKey,
      model,
      parts: [{ text: promptText }],
      temperature: 0.8,
      validator: (raw) => validateAndNormalizeAssets(raw, { needXhs, needDouyin }),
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

// 可选增强：调用 Gemini 图像模型生成配图（适合预算均衡模式）
app.post('/api/generate-image', async (req, res) => {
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
});
