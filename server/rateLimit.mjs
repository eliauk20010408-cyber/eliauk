/**
 * 轻量滑动窗口 API 防刷限流中间件（按客户端 IP + 可选用户 ID 独立计数）
 * 保护大模型生成、官网抓取、登录注册接口不被恶意脚本刷爆账单
 */
export function createRateLimiter({ windowMs = 60_000, maxRequests = 15, name = 'api' } = {}) {
  const buckets = new Map();

  // 每 5 分钟自动清理过期桶，防止长期运行内存泄漏
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) buckets.delete(key);
      else buckets.set(key, fresh);
    }
  }, 5 * 60_000);
  if (typeof cleanup.unref === 'function') cleanup.unref();

  return (req, res, next) => {
    const now = Date.now();
    const ip =
      String(req.headers['x-forwarded-for'] || '')
        .split(',')[0]
        .trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    const userKey = req.authUser?.id ? `u:${req.authUser.id}` : `ip:${ip}`;
    const bucketKey = `${name}:${userKey}`;

    const history = (buckets.get(bucketKey) || []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - history[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `请求过于频繁（触发安全限流），请等待 ${retryAfterSec} 秒后重试。`,
        retryAfterSec,
      });
    }

    history.push(now);
    buckets.set(bucketKey, history);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - history.length)));
    next();
  };
}
