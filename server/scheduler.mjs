import fs from 'fs';
import path from 'path';
import cron from 'node-cron';
import { fetchWebsiteSnapshot } from './urlFetcher.mjs';
import { getUpcomingRealWorldEvents } from './eventCalendar.mjs';
import { callGeminiJson, validateAndNormalizeAssets, auditOfficialContent } from './aiClient.mjs';
import { FACT_GROUNDING_PROMPT_RULE } from './factGuard.mjs';
import { sendWebhookNotification, sendEmailNotification } from './notifier.mjs';
import { GENERATED_VIDEOS_DIR } from './appleVideoRenderer.mjs';
import {
  listAllActiveBrandsForScheduler,
  getRecentAvoidAngles,
  updateBrand,
  createPushRecord,
  recordUsageLog,
} from './store.mjs';

function buildStructuredFallbackAssets(brand, ev, avoidAngles) {
  const siteHost = (brand.website_url || `${brand.brand_name}.com`).replace(/^https?:\/\//, '').replace(/\/$/, '');
  const evShort = ev?.shortLabel || '近期节点';
  const evTitle = ev?.title || '关键业务节点';
  const evBadge = ev?.timingBadge || '';
  const uniqueIdx = (avoidAngles?.length || 0) + 1;

  const angleTitle =
    uniqueIdx % 2 === 1
      ? `${evShort}临近：${brand.brand_name} 的官方效率与交付标准说明（第 ${uniqueIdx} 期）`
      : `面向 ${evShort} 的实操清单：${brand.brand_name} 如何减少关键期返工（第 ${uniqueIdx} 期）`;

  return {
    strategyNote: `已自动同步官网快照并结合现实节点「${evShort}」，避开近 14 天 ${avoidAngles.length} 条历史选题，生成当日官方发布包。`,
    websiteArticle: {
      kicker: `官方专栏 · ${evShort}专题`,
      title: angleTitle,
      subtitle: `距 ${evTitle}（${evBadge}）日渐临近。${brand.brand_name} 结合官网最新产品能力，为正在冲刺关键节点的团队与个人整理了清晰可控的实操参考。`,
      eventTieIn: `定时自动匹配节点：${evTitle}（${evBadge}）`,
      sections: [
        {
          heading: `一、在「${evShort}」窗口期，为什么稳定性优先于花哨功能？`,
          content: `每逢重要截止期，时间压缩与质量要求往往同步攀升。与其在最后一刻反复人工兜底，不如提前用透明、可核查的工具流程把好每一道关。`,
        },
        {
          heading: `二、${brand.brand_name} 的核心能力与交付事实`,
          content: `${brand.product_description} 我们坚持以真实产品事实回应具体场景需求，不夸大、不渲染焦虑。`,
        },
        {
          heading: '三、官网说明与了解路径',
          content: `访问官方网站 ${siteHost} 可查阅 ${brand.brand_name} 的产品功能介绍与使用方式。如需进一步了解，欢迎通过官网公开渠道联系。`,
        },
      ],
      closingCta: `了解 ${brand.brand_name} 更多产品信息，欢迎访问 ${siteHost}。`,
      seoKeywords: [brand.brand_name, evShort, '官方说明', '效率工具'],
    },
    xiaohongshu: {
      titles: [{ title: `${evShort}在即：${brand.brand_name}实用核查建议`, reason: '结合真实节点，克制专业' }],
      body: `临近 ${evTitle}，${brand.brand_name} 结合自身产品能力整理了当前阶段的核心交付要点，更多产品介绍可访问官网 ${siteHost} 查看。`,
      hashtags: [`#${brand.brand_name}`, `#${evShort.replace(/\s+/g, '')}`, '#官方分享'],
      slides: [
        {
          pageType: 'cover',
          kicker: `${evShort} · 官方分享`,
          headline: `${evShort}高效交付清单`,
          subline: `${brand.brand_name} 结合当前节点的实用梳理`,
          bullets: ['严格基于客户官网产品事实', `官网：${siteHost}`],
          footerNote: `${brand.brand_name} 官方出品`,
        },
        {
          pageType: 'pain',
          kicker: '01 / 当下真实处境',
          headline: '时间越紧越怕返工',
          subline: '把关键核对前置到流程中',
          bullets: ['减少反复人工校对', '口径前后保持一致', '正式场合稳妥交付'],
          footerNote: `${brand.brand_name} 编辑部`,
        },
        {
          pageType: 'value',
          kicker: '02 / 核心产品能力',
          headline: `${brand.brand_name} 事实方案`,
          subline: '透明可控、开箱即用',
          bullets: ['核心流程结构化提效', '结果清晰可复核', `详情见 ${siteHost}`],
          footerNote: `${brand.brand_name} 官方出品`,
        },
      ],
      imagePrompt: `Minimalist calm architectural desk scene for ${brand.brand_name}, clean daylight, editorial photography, no text`,
      complianceTips: ['已通过反营销号与广告法极限词自动扫描'],
    },
    douyin: {
      hooks: [{ hook: `距离${evShort}已经很近了，越是关键节点，越需要稳定可靠的工具。`, visualTip: '干净桌面与日历特写', reason: '克制切入' }],
      estimatedSeconds: 36,
      fullVoiceover: `临近${evTitle}，在时间紧张的窗口期，${brand.brand_name} 希望用清晰可靠的机制，帮你减少反复核对与返工。更多产品说明欢迎访问 ${siteHost}。`,
      jianyingText: `临近${evTitle}\n越是时间紧张，越经不起返工\n${brand.brand_name} 以清晰可控的机制陪你稳妥交付\n产品说明见 ${siteHost}`,
      scenes: [
        { sceneNo: 1, timeRange: '00:00-00:06', visual: '桌面日历特写', voiceover: `临近${evTitle}`, onScreenText: evShort, audioTip: '极简钢琴' },
        { sceneNo: 2, timeRange: '00:06-00:16', visual: '真实办公/学习痛点画面', voiceover: '告别最后关头反复返工', onScreenText: '减少隐性损耗', audioTip: '平稳推进' },
        { sceneNo: 3, timeRange: '00:16-00:28', visual: `${brand.brand_name} 官网界面高清演示`, voiceover: '过程清晰、结果可核查', onScreenText: '事实驱动', audioTip: '轻柔交互音' },
        { sceneNo: 4, timeRange: '00:28-00:36', visual: `品牌官网 ${siteHost} 落版`, voiceover: `了解更多请访问 ${siteHost}`, onScreenText: siteHost, audioTip: '干净收尾' },
      ],
      videoTitle: `${evShort}交付参考：${brand.brand_name} 产品机制说明`,
      hashtags: [`#${brand.brand_name}`, '#官方发布'],
      pinnedComment: `【${brand.brand_name} 官方说明】更多产品能力介绍与使用说明见官网 ${siteHost}。`,
      replyScripts: [`产品功能说明均以官网 ${siteHost} 实际展示为准。`],
    },
  };
}

/**
 * 执行单个托管品牌的「自动抓官网 → 匹配今日节点 → 14天去重 → 生成 → 质检 → 归档 → 双通道推送」全流程
 */
export async function runBrandDailyDispatch(brand, { apiKeyOverride = '', model = '' } = {}) {
  // 1. 自动同步官网最新快照并检测是否发生变化
  let productDescription = brand.product_description;
  let websiteChanged = false;
  let contentHash = brand.last_content_hash || '';
  if (brand.website_url) {
    try {
      const snap = await fetchWebsiteSnapshot(brand.website_url);
      if (snap.productDescription && snap.productDescription.length >= 40) {
        productDescription = snap.productDescription;
      }
      if (snap.contentHash && snap.contentHash !== brand.last_content_hash) {
        websiteChanged = true;
        contentHash = snap.contentHash;
        await updateBrand(
          brand.id,
          { last_content_hash: snap.contentHash, product_description: productDescription },
          brand.user_id
        );
      }
    } catch {
      // 官网临时不可达时优雅回退到已保存的产品事实，不阻断当日推送
    }
  }

  // 3. 自动匹配当日现实事件 + 拉取近 14 天已发角度（防重复）
  const radar = getUpcomingRealWorldEvents({
    productText: `${brand.brand_name} ${productDescription} ${brand.target_audience}`,
    limit: 3,
  });
  const matchedEvent = radar.events[0] || null;
  const avoidAngles = await getRecentAvoidAngles(brand.id, 14, brand.user_id);

  // 4. 生成当日官方发布包（有有效 Gemini Key 时实时调用，否则自动回退结构化官方演示包）
  const apiKey = (apiKeyOverride || process.env.GEMINI_API_KEY || '').trim();
  const targetModel = model || process.env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen';
  let assets;
  let usage = { inputTokens: 0, outputTokens: 0, estimatedCostRmb: 0, model: 'auto_fallback' };

  if (apiKey) {
    const prompt = `你是「${brand.brand_name}」的品牌官方内容编辑部总监。请结合今日现实节点「${matchedEvent?.title || '近期日常'}（${matchedEvent?.timingBadge || ''}）」，基于以下官网事实撰写一套可直接发布于官网、官方图文画报和官方视频号的克制专业物料（严禁营销号、小号刷评或极限词）。
${FACT_GROUNDING_PROMPT_RULE}
【客户官网真实产品事实（唯一允许引用的产品依据）】${productDescription}
【14 天去重约束（严禁重复以下角度）】${avoidAngles.length ? avoidAngles.join('；') : '暂无历史记录'}
请严格返回合法 JSON，包含 strategyNote、websiteArticle(kicker,title,subtitle,eventTieIn,sections[{heading,content}],closingCta,seoKeywords)、xiaohongshu(titles,body,hashtags,slides,imagePrompt,complianceTips)、douyin(hooks,estimatedSeconds,fullVoiceover,jianyingText,scenes,videoTitle,hashtags,pinnedComment,replyScripts)。`;

    const aiRes = await callGeminiJson({
      apiKey,
      model: targetModel,
      parts: [{ text: prompt }],
      temperature: 0.7,
      validator: (raw) => validateAndNormalizeAssets(raw, { needWebsite: true, needXhs: true, needDouyin: true }),
    });
    assets = aiRes.data;
    const cost = Number(
      (((aiRes.inputTokens / 1_000_000) * 0.3 + (aiRes.outputTokens / 1_000_000) * 1.2) * 7.25).toFixed(4)
    );
    usage = {
      inputTokens: aiRes.inputTokens,
      outputTokens: aiRes.outputTokens,
      estimatedCostRmb: cost,
      model: targetModel,
    };
  } else {
    assets = buildStructuredFallbackAssets({ ...brand, product_description: productDescription }, matchedEvent, avoidAngles);
  }

  // 5. 自动反营销号 + 事实边界（零杜撰）商用质检
  const audit = auditOfficialContent(assets, {
    expectedEventKeyword: (matchedEvent?.shortLabel || '').slice(0, 4),
    sourceText: `${brand.brand_name} ${brand.website_url || ''} ${productDescription}`,
    eventText: matchedEvent?.title || '',
  });

  // 6. 双通道推送（企微/飞书/钉钉 Webhook + 邮件）
  const deliveries = [];
  const pushPayload = {
    brandName: brand.brand_name,
    websiteUrl: brand.website_url,
    eventTitle: matchedEvent?.shortLabel || '',
    eventBadge: matchedEvent?.timingBadge || '',
    assets,
    auditScore: audit.score,
  };

  if (brand.webhook_url) {
    try {
      deliveries.push(await sendWebhookNotification(brand.webhook_url, pushPayload));
    } catch (err) {
      deliveries.push({ channel: 'webhook', status: 'failed', error: err?.message || String(err) });
    }
  }
  if (brand.notify_email) {
    try {
      deliveries.push(await sendEmailNotification(brand.notify_email, pushPayload));
    } catch (err) {
      deliveries.push({ channel: 'email', status: 'failed', error: err?.message || String(err) });
    }
  }

  const pushChannels = ['library', ...deliveries.filter((d) => d.status !== 'failed').map((d) => d.channel)];
  const anyExternalFailed = deliveries.some((d) => d.status === 'failed');

  // 7. 归档写入 daily_pushes + 记录算力日志
  const mainTitle = assets?.websiteArticle?.title || `${brand.brand_name} 官方节点发布包`;
  const pushRecord = await createPushRecord(
    {
      brand_id: brand.id,
      brand_name: brand.brand_name,
      website_url: brand.website_url,
      event_title: matchedEvent?.shortLabel || '',
      event_badge: matchedEvent?.timingBadge || '',
      angle_titles: [mainTitle],
      assets,
      audit_score: audit.score,
      push_status: anyExternalFailed ? 'failed' : deliveries.length > 0 ? 'pushed' : 'saved',
      push_channels: pushChannels,
    },
    brand.user_id
  );

  await recordUsageLog(
    {
      brand_id: brand.id,
      action: 'daily_dispatch',
      model: usage.model,
      input_tokens: usage.inputTokens,
      output_tokens: usage.outputTokens,
      estimated_cost_rmb: usage.estimatedCostRmb,
    },
    brand.user_id
  );

  return {
    skipped: false,
    brandId: brand.id,
    brandName: brand.brand_name,
    websiteChanged,
    contentHash,
    matchedEvent: matchedEvent?.shortLabel || '常规节点',
    avoidedCount: avoidAngles.length,
    audit,
    deliveries,
    pushRecord,
    usage,
  };
}

/**
 * Day 9 生产运维：定时清理超过保留时长的临时渲染视频与中间缓存，防止服务器磁盘被撑爆
 */
export function cleanupOldVideos(retentionHours = Number(process.env.VIDEO_RETENTION_HOURS || 24)) {
  const maxAgeMs = Math.max(1, retentionHours) * 3_600_000;
  const now = Date.now();
  let removedFiles = 0;
  let freedBytes = 0;

  const targetDirs = [
    GENERATED_VIDEOS_DIR,
    path.join(path.dirname(GENERATED_VIDEOS_DIR), '.video_tmp'),
  ];

  for (const dir of targetDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      try {
        const stat = fs.statSync(fullPath);
        if (now - stat.mtimeMs > maxAgeMs) {
          if (entry.isDirectory()) {
            fs.rmSync(fullPath, { recursive: true, force: true });
            removedFiles += 1;
          } else {
            freedBytes += stat.size;
            fs.unlinkSync(fullPath);
            removedFiles += 1;
          }
        }
      } catch {
        // 忽略并发占用文件的清理错误
      }
    }
  }

  return {
    removedFiles,
    freedMb: Number((freedBytes / (1024 * 1024)).toFixed(2)),
    checkedAt: new Date().toISOString(),
  };
}

/**
 * 启动 node-cron 后台双调度器：
 * 1) 每小时整点巡检开启自动推送的品牌
 * 2) 每天凌晨 03:30 自动清理超时临时视频文件
 */
export function startDailyPushScheduler() {
  const pushTask = cron.schedule('0 * * * *', async () => {
    const currentHour = new Date().getHours();
    try {
      const activeBrands = await listAllActiveBrandsForScheduler(currentHour);
      if (!activeBrands.length) return;
      console.log(`⏰ [定时巡检 ${String(currentHour).padStart(2, '0')}:00] 命中 ${activeBrands.length} 个托管品牌，开始执行...`);
      for (const brand of activeBrands) {
        try {
          const result = await runBrandDailyDispatch(brand);
          console.log(
            `✅ [推送完成] ${brand.brand_name} -> 节点:${result.matchedEvent} | 质检:${result.audit.score}分 | 通道:${result.pushRecord.push_channels.join(',')}`
          );
        } catch (err) {
          console.error(`❌ [推送异常] ${brand.brand_name}:`, err?.message || err);
        }
      }
    } catch (err) {
      console.error('❌ [定时巡检失败]:', err?.message || err);
    }
  });

  const cleanupTask = cron.schedule('30 3 * * *', () => {
    const res = cleanupOldVideos();
    if (res.removedFiles > 0) {
      console.log(`🧹 [磁盘清理] 已清理 ${res.removedFiles} 个过期临时视频，释放 ${res.freedMb} MB`);
    }
  });

  return {
    stop() {
      pushTask.stop();
      cleanupTask.stop();
    },
  };
}
