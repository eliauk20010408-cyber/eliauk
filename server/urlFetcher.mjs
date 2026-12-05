import dns from 'dns/promises';
import net from 'net';
import crypto from 'crypto';

const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 1_500_000; // 1.5MB 上限，防大文件打爆内存
const MAX_TEXT_CHARS = 3200;

/**
 * 判断 IPv4 地址是否属于内网 / 保留 / 云厂商元数据网段（防 SSRF）
 */
function isPrivateIPv4(ip, { allowLocalFakeIp = false } = {}) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  // 198.18.0.0/15 常用于本地开发机代理软件的 Fake-IP；生产环境依然拦截
  if (a === 198 && (b === 18 || b === 19)) return !allowLocalFakeIp;
  if (a >= 224) return true; // multicast & reserved
  return false;
}

/**
 * 判断 IPv6 地址是否属于内网 / 回环 / 映射 IPv4 内网
 */
function isPrivateIPv6(ip) {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7 唯一本地地址
  if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
    return true; // fe80::/10 链路本地
  }
  if (lower.startsWith('ff')) return true; // 组播
  // 处理 IPv4-mapped IPv6 如 ::ffff:127.0.0.1
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  return false;
}

function isBlockedIp(ip, options = {}) {
  const kind = net.isIP(ip);
  if (kind === 4) return isPrivateIPv4(ip, options);
  if (kind === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * 规范化用户输入的网址，并执行严格 SSRF 安全校验（包含 DNS 真实解析检查）
 */
export async function assertSafePublicUrl(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    throw new Error('请输入产品官网地址');
  }

  // 仅当未显式写协议时补全 https://；若写了 file://、ftp:// 等非法协议，直接留给下方拦截
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const normalized = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('网址格式不正确，请输入合法的官网地址（例如 https://igaoda.cn）');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('安全拦截：仅支持 http 或 https 公网网址');
  }

  if (parsed.username || parsed.password) {
    throw new Error('安全拦截：网址不允许包含账号密码凭证');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    throw new Error('安全拦截：禁止抓取本地或内网地址');
  }

  // 若主机名本身是 IP，直接校验
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new Error('安全拦截：禁止访问内网或保留 IP 地址');
    }
    return parsed.href;
  }

  // 解析域名对应的所有 IP，防止域名指向内网（防 DNS Rebinding / 内网探测）
  let records;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`无法解析域名「${hostname}」，请确认网址拼写正确且可公网访问`);
  }

  if (!records || records.length === 0) {
    throw new Error(`域名「${hostname}」未返回有效公网 IP`);
  }

  const allowLocalFakeIp = process.env.NODE_ENV !== 'production';
  for (const rec of records) {
    if (isBlockedIp(rec.address, { allowLocalFakeIp })) {
      throw new Error('安全拦截：该域名指向内网或受限 IP，已拒绝访问');
    }
  }

  return parsed.href;
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripTags(html) {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html, attrName, attrValue) {
  const regex = new RegExp(
    `<meta[^>]*${attrName}\\s*=\\s*["']${attrValue}["'][^>]*content\\s*=\\s*["']([^"']*)["'][^>]*>|<meta[^>]*content\\s*=\\s*["']([^"']*)["'][^>]*${attrName}\\s*=\\s*["']${attrValue}["'][^>]*>`,
    'i'
  );
  const m = html.match(regex);
  return m ? decodeHtmlEntities((m[1] || m[2] || '').trim()) : '';
}

function extractHtmlSummary(html, finalUrl) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? stripTags(titleMatch[1]) : '';
  const ogTitle = extractMeta(html, 'property', 'og:title');
  const metaDesc = extractMeta(html, 'name', 'description') || extractMeta(html, 'property', 'og:description');
  const keywords = extractMeta(html, 'name', 'keywords');

  // 提取前 12 条 H1~H3 核心标题（通常是官网的核心卖点小标题）
  const headings = [];
  const headingRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let hm;
  while ((hm = headingRegex.exec(html)) !== null && headings.length < 12) {
    const clean = stripTags(hm[1]);
    if (clean.length >= 2 && clean.length <= 80 && !headings.includes(clean)) {
      headings.push(clean);
    }
  }

  // 清除脚本、样式、导航、页脚等噪音节点，提取纯正文
  const cleanedHtml = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|template)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(footer|nav)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|section|article|h[1-6]|br|tr)>/gi, '\n');

  const bodyLines = decodeHtmlEntities(cleanedHtml.replace(/<[^>]+>/g, ' '))
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line) => line.length >= 4);

  // 去重相邻/完全重复的行（官网常有重复按钮文案）
  const uniqueLines = [];
  const seen = new Set();
  for (const line of bodyLines) {
    if (!seen.has(line)) {
      seen.add(line);
      uniqueLines.push(line);
    }
  }

  const bodyText = uniqueLines.join('\n').slice(0, MAX_TEXT_CHARS);
  const pageTitle = (ogTitle || rawTitle || '').trim();

  // 智能提炼产品名（取标题第一段，例如 "稿达 - 一站式写作平台" -> "稿达"）
  const productName = pageTitle
    ? pageTitle.split(/[-|｜_—–:：]/)[0].trim().slice(0, 32)
    : new URL(finalUrl).hostname.replace(/^www\./, '');

  // 组装成适合直接喂给 Gemini 的结构化产品描述
  const sections = [];
  if (pageTitle) sections.push(`【官网标题】${pageTitle}`);
  if (metaDesc) sections.push(`【官网简介】${metaDesc}`);
  if (keywords) sections.push(`【关键词】${keywords}`);
  if (headings.length > 0) sections.push(`【核心卖点小标题】\n- ${headings.join('\n- ')}`);
  if (bodyText) sections.push(`【页面核心正文摘录】\n${bodyText}`);

  const productDescription = sections.join('\n\n').slice(0, 3800);
  const contentHash = crypto.createHash('sha256').update(productDescription || finalUrl).digest('hex').slice(0, 16);

  // 判断是否为纯前端 SPA 空壳（抓到的正文极少）
  const isSpaHint =
    bodyText.length < 60 &&
    /(id=["'](app|root|__next|__nuxt)["']|type=["']module["'])/i.test(html);

  return {
    url: finalUrl,
    productName,
    pageTitle,
    metaDescription: metaDesc,
    headings,
    productDescription,
    contentHash,
    charCount: productDescription.length,
    isSpaHint,
  };
}

/**
 * 读取响应流并限制最大字节数，防止恶意超大响应拖垮服务器
 */
async function readTextWithLimit(response, maxBytes) {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      const keep = value.byteLength - (totalBytes - maxBytes);
      if (keep > 0) chunks.push(value.subarray(0, keep));
      try {
        await reader.cancel();
      } catch {
        // 忽略取消流时的非关键错误
      }
      break;
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(Math.min(totalBytes, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

/**
 * 安全抓取客户公网官网，返回清洗后的卖点文本与内容指纹（供前端一键抓取及后续定时监控共用）
 */
export async function fetchWebsiteSnapshot(rawUrl) {
  let currentUrl = await assertSafePublicUrl(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response;
    try {
      response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 FlowPilotBot/1.0',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error(`访问官网超时（超过 ${FETCH_TIMEOUT_MS / 1000} 秒），目标网站响应过慢或拒绝连接`);
      }
      throw new Error(`无法连接目标官网：${err?.message || String(err)}`);
    } finally {
      clearTimeout(timer);
    }

    // 处理 3xx 重定向：每一跳都必须重新做 SSRF 安全检查
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`目标官网返回重定向（${response.status}），但未提供跳转地址`);
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error('目标官网重定向次数过多，已中止抓取');
      }
      const nextUrl = new URL(location, currentUrl).href;
      currentUrl = await assertSafePublicUrl(nextUrl);
      continue;
    }

    if (!response.ok) {
      throw new Error(`目标官网返回异常状态码 HTTP ${response.status}，请确认页面可公开访问`);
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (
      contentType &&
      !contentType.includes('text/html') &&
      !contentType.includes('text/plain') &&
      !contentType.includes('application/xhtml+xml')
    ) {
      throw new Error(`该链接返回的是非网页内容（${contentType.split(';')[0]}），请填写产品官网页面链接`);
    }

    const html = await readTextWithLimit(response, MAX_BODY_BYTES);
    return extractHtmlSummary(html, currentUrl);
  }

  throw new Error('抓取官网失败，请稍后重试');
}
