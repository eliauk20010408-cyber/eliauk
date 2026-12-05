import { assertSafePublicUrl } from './urlFetcher.mjs';

const NOTIFY_TIMEOUT_MS = 8_000;

function buildNotificationDigest({ brandName, websiteUrl, eventTitle, eventBadge, assets, auditScore }) {
  const articleTitle =
    assets?.websiteArticle?.title ||
    assets?.xiaohongshu?.titles?.[0]?.title ||
    `${brandName} 今日官方节点发布包`;
  const summary =
    assets?.websiteArticle?.subtitle ||
    assets?.strategyNote ||
    '今日官方专栏稿、极简画报与短视频脚本已就绪。';
  const site = (websiteUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, '');

  const lines = [
    `【推流官 · 今日官方发布包已就绪】`,
    `品牌：${brandName}${site ? ` (${site})` : ''}`,
    eventTitle ? `结合节点：${eventTitle}${eventBadge ? ` · ${eventBadge}` : ''}` : null,
    `主标题：${articleTitle}`,
    `摘要：${summary}`,
    `商用质检：${auditScore} / 100 分（零营销号词）`,
    `包含物料：官网专栏稿 / 官方 3:4 画报 / 官方短视频分镜`,
  ].filter(Boolean);

  return {
    articleTitle,
    summary,
    plainText: lines.join('\n'),
    markdown: [
      `### ${brandName} · 今日官方发布包`,
      eventTitle ? `> 现实节点：**${eventTitle}** ${eventBadge || ''}` : '',
      `**主标题**：${articleTitle}`,
      `**导语**：${summary}`,
      `**商用质检**：${auditScore} / 100 分`,
      `已自动归档至推流官「官方推送库」，登录工作台即可一键复制与导出 PNG 画报。`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}

/**
 * 群机器人 Webhook 推送（自动兼容企业微信 / 飞书 / 钉钉 / 通用 JSON，内置 SSRF 校验）
 */
export async function sendWebhookNotification(webhookUrl, payload) {
  const safeUrl = await assertSafePublicUrl(webhookUrl);
  const digest = buildNotificationDigest(payload);
  const host = new URL(safeUrl).hostname.toLowerCase();

  let bodyObj;
  if (host.includes('qyapi.weixin.qq.com')) {
    // 企业微信群机器人 Markdown 格式
    bodyObj = { msgtype: 'markdown', markdown: { content: digest.markdown } };
  } else if (host.includes('open.feishu.cn') || host.includes('open.larksuite.com')) {
    // 飞书自定义机器人文本格式
    bodyObj = { msg_type: 'text', content: { text: digest.plainText } };
  } else if (host.includes('oapi.dingtalk.com')) {
    // 钉钉机器人 Markdown 格式
    bodyObj = {
      msgtype: 'markdown',
      markdown: { title: `${payload.brandName} · 今日官方发布包`, text: digest.markdown },
    };
  } else {
    // 通用 Webhook JSON
    bodyObj = {
      source: 'flowpilot',
      brandName: payload.brandName,
      eventTitle: payload.eventTitle,
      title: digest.articleTitle,
      summary: digest.summary,
      auditScore: payload.auditScore,
      text: digest.plainText,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NOTIFY_TIMEOUT_MS);
  try {
    const resp = await fetch(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyObj),
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Webhook 返回 HTTP ${resp.status}`);
    }
    return { channel: 'webhook', status: 'sent', target: host };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 邮件推送（支持 Resend HTTP API；若未配置 RESEND_API_KEY 则返回安全模拟回执，便于本地联调）
 */
export async function sendEmailNotification(toEmail, payload) {
  const email = String(toEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('收件邮箱格式不正确');
  }

  const digest = buildNotificationDigest(payload);
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const mailFrom = (process.env.MAIL_FROM || 'FlowPilot <onboarding@resend.dev>').trim();

  if (!resendKey) {
    return {
      channel: 'email',
      status: 'simulated',
      target: email,
      note: '未配置 RESEND_API_KEY，已模拟发送回执（在 .env 填入 RESEND_API_KEY 即可真实发信）',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NOTIFY_TIMEOUT_MS);
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [email],
        subject: `【推流官】${payload.brandName} · ${digest.articleTitle}`,
        text: digest.plainText,
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Resend 邮件发送失败 (${resp.status}): ${errText.slice(0, 120)}`);
    }
    return { channel: 'email', status: 'sent', target: email };
  } finally {
    clearTimeout(timer);
  }
}
