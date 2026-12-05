/**
 * Day 9 生产运维防线：每日 AI 预算硬顶熔断器
 * 按自然日累计实际估算的人民币成本，一旦触及 DAILY_BUDGET_LIMIT_RMB（默认 ¥20/天）即熔断保护，
 * 防止异常循环调用或被刷接口导致云端账单失控。
 */
const DEFAULT_DAILY_LIMIT_RMB = 20;

let state = {
  dateKey: getTodayKey(),
  spentRmb: 0,
  callsToday: 0,
};

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function ensureToday() {
  const today = getTodayKey();
  if (state.dateKey !== today) {
    state = { dateKey: today, spentRmb: 0, callsToday: 0 };
  }
}

export function getDailyBudgetLimitRmb() {
  const raw = Number(process.env.DAILY_BUDGET_LIMIT_RMB);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_DAILY_LIMIT_RMB;
}

export function getBudgetSnapshot() {
  ensureToday();
  const limitRmb = getDailyBudgetLimitRmb();
  return {
    date: state.dateKey,
    limitRmb,
    spentRmb: Number(state.spentRmb.toFixed(4)),
    remainingRmb: Number(Math.max(0, limitRmb - state.spentRmb).toFixed(4)),
    callsToday: state.callsToday,
    exceeded: state.spentRmb >= limitRmb,
  };
}

export function recordBudgetSpend(costRmb) {
  ensureToday();
  const val = Number(costRmb || 0);
  if (val > 0) {
    state.spentRmb = Number((state.spentRmb + val).toFixed(4));
  }
  state.callsToday += 1;
}

/**
 * Express 中间件：在调用高成本大模型前检查当日预算是否已触顶
 */
export function enforceDailyBudget(req, res, next) {
  const snap = getBudgetSnapshot();
  if (snap.exceeded) {
    return res.status(429).json({
      error: `今日 AI 预算已触及安全硬顶（¥${snap.spentRmb.toFixed(2)} / ¥${snap.limitRmb}），已自动熔断保护。可调整 .env 中的 DAILY_BUDGET_LIMIT_RMB 或明日自动恢复。`,
      code: 'DAILY_BUDGET_EXCEEDED',
      budget: snap,
    });
  }
  next();
}
