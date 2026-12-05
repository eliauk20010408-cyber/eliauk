import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_DB_PATH = path.join(__dirname, 'data', 'flowpilot-db.json');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const SUPABASE_SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);

// 本地开发默认工作空间用户（未登录本地体验时使用；登录注册后严格按真实账号 ID 多租户隔离）
export const DEFAULT_USER_ID = '00000000-0000-4000-8000-000000000001';

export function getStorageMode() {
  return USE_SUPABASE ? 'supabase' : 'local_json';
}

export function sanitizeProfile(profile) {
  if (!profile) return null;
  const { password_hash, ...safe } = profile;
  return safe;
}

function createInitialLocalDb() {
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 86_400_000).toISOString();
  const seedBrandId = '11111111-1111-4111-8111-111111111101';
  const nowIso = now.toISOString();
  return {
    profiles: [
      {
        id: DEFAULT_USER_ID,
        email: 'founder@flowpilot.local',
        display_name: '默认主理人（本地工作区）',
        plan_tier: 'personal',
        max_brands: 10,
        plan_expires_at: expires,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ],
    brand_monitors: [
      {
        id: seedBrandId,
        user_id: DEFAULT_USER_ID,
        brand_name: '稿达',
        website_url: 'https://igaoda.cn',
        product_description:
          '可溯源的 AI 文稿写作平台：引用逐条对应文献原文，统计结果来自真实计算，未通过核验不予交付。覆盖讲话稿、公文、开题报告、文献综述与学术研究材料。',
        target_audience: '高校研究生与毕业生、科研人员、政企文稿撰写团队',
        goal: 'authority',
        tone: 'editorial',
        last_content_hash: '767ed5ca6c1d23a7',
        push_enabled: true,
        push_hour: 9,
        webhook_url: '',
        notify_email: '',
        last_pushed_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ],
    daily_pushes: [],
    usage_logs: [],
    redeem_codes: [],
  };
}

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
    const init = createInitialLocalDb();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
  try {
    return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8'));
  } catch {
    const init = createInitialLocalDb();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
}

function writeLocalDb(db) {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

async function sbFetch(restPath, { method = 'GET', body, prefer } = {}) {
  const headers = {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
  if (prefer) headers.Prefer = prefer;
  const resp = await fetch(`${SUPABASE_URL}/rest/v1/${restPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`Supabase ${method} ${restPath} 失败 (${resp.status}): ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

export async function findProfileByEmail(email) {
  const norm = String(email || '').trim().toLowerCase();
  if (!norm) return null;
  if (USE_SUPABASE) {
    const rows = await sbFetch(`profiles?email=eq.${encodeURIComponent(norm)}&limit=1`);
    return Array.isArray(rows) ? rows[0] || null : null;
  }
  const db = readLocalDb();
  return db.profiles.find((p) => String(p.email || '').toLowerCase() === norm) || null;
}

export async function findProfileById(id) {
  if (!id) return null;
  if (USE_SUPABASE) {
    const rows = await sbFetch(`profiles?id=eq.${encodeURIComponent(id)}&limit=1`);
    return Array.isArray(rows) ? rows[0] || null : null;
  }
  const db = readLocalDb();
  return db.profiles.find((p) => p.id === id) || null;
}

export async function createProfileAccount({ email, passwordHash, displayName }) {
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + 3 * 86_400_000).toISOString(); // 新注册送 3 天体验期
  const normEmail = String(email).trim().toLowerCase();
  const row = {
    id: crypto.randomUUID(),
    email: normEmail,
    password_hash: passwordHash,
    display_name: String(displayName || normEmail.split('@')[0] || '品牌主理人').slice(0, 32),
    plan_tier: 'free_trial',
    max_brands: 1,
    plan_expires_at: expiresIso,
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (USE_SUPABASE) {
    const res = await sbFetch('profiles', {
      method: 'POST',
      body: row,
      prefer: 'return=representation',
    });
    return Array.isArray(res) ? res[0] : row;
  }

  const db = readLocalDb();
  db.profiles.push(row);
  writeLocalDb(db);
  return row;
}

export async function updateProfilePlan(userId, { plan_tier, max_brands, plan_expires_at }) {
  const patch = {
    plan_tier,
    max_brands,
    plan_expires_at,
    updated_at: new Date().toISOString(),
  };
  if (USE_SUPABASE) {
    const res = await sbFetch(`profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=representation',
    });
    return Array.isArray(res) ? res[0] || null : null;
  }
  const db = readLocalDb();
  const idx = db.profiles.findIndex((p) => p.id === userId);
  if (idx === -1) return null;
  db.profiles[idx] = { ...db.profiles[idx], ...patch };
  writeLocalDb(db);
  return db.profiles[idx];
}

/**
 * 列出品牌托管库（附带近 14 天已发条数统计）
 */
export async function listBrands(userId = DEFAULT_USER_ID) {
  const sinceIso = new Date(Date.now() - 14 * 86_400_000).toISOString();

  if (USE_SUPABASE) {
    const [brands, recentPushes] = await Promise.all([
      sbFetch(`brand_monitors?user_id=eq.${userId}&order=updated_at.desc`),
      sbFetch(`daily_pushes?user_id=eq.${userId}&created_at=gte.${encodeURIComponent(sinceIso)}&select=id,brand_id,angle_titles,created_at`),
    ]);
    return (brands || []).map((b) => {
      const matched = (recentPushes || []).filter((p) => p.brand_id === b.id);
      const recentAngleCount = matched.reduce(
        (acc, p) => acc + (Array.isArray(p.angle_titles) ? p.angle_titles.length : 0),
        0
      );
      return { ...b, recent_push_count_14d: matched.length, recent_angle_count_14d: recentAngleCount };
    });
  }

  const db = readLocalDb();
  const sinceMs = Date.parse(sinceIso);
  return db.brand_monitors
    .filter((b) => b.user_id === userId)
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    .map((b) => {
      const matched = db.daily_pushes.filter(
        (p) => p.brand_id === b.id && Date.parse(p.created_at) >= sinceMs
      );
      const recentAngleCount = matched.reduce(
        (acc, p) => acc + (Array.isArray(p.angle_titles) ? p.angle_titles.length : 0),
        0
      );
      return { ...b, recent_push_count_14d: matched.length, recent_angle_count_14d: recentAngleCount };
    });
}

export async function createBrand(payload, userId = DEFAULT_USER_ID) {
  const nowIso = new Date().toISOString();
  const row = {
    id: crypto.randomUUID(),
    user_id: userId,
    brand_name: String(payload.brand_name || '').trim(),
    website_url: String(payload.website_url || '').trim(),
    product_description: String(payload.product_description || '').trim(),
    target_audience: String(payload.target_audience || '').trim(),
    goal: payload.goal || 'authority',
    tone: payload.tone || 'editorial',
    last_content_hash: String(payload.last_content_hash || ''),
    push_enabled: payload.push_enabled !== false,
    push_hour: Number.isFinite(Number(payload.push_hour)) ? Math.min(23, Math.max(0, Number(payload.push_hour))) : 9,
    webhook_url: String(payload.webhook_url || '').trim(),
    notify_email: String(payload.notify_email || '').trim(),
    last_pushed_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (USE_SUPABASE) {
    const res = await sbFetch('brand_monitors', {
      method: 'POST',
      body: row,
      prefer: 'return=representation',
    });
    return Array.isArray(res) ? res[0] : row;
  }

  const db = readLocalDb();
  db.brand_monitors.unshift(row);
  writeLocalDb(db);
  return { ...row, recent_push_count_14d: 0, recent_angle_count_14d: 0 };
}

export async function updateBrand(id, patch, userId = DEFAULT_USER_ID) {
  const allowed = [
    'brand_name',
    'website_url',
    'product_description',
    'target_audience',
    'goal',
    'tone',
    'last_content_hash',
    'push_enabled',
    'push_hour',
    'webhook_url',
    'notify_email',
    'last_pushed_at',
  ];
  const clean = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (patch[key] !== undefined) clean[key] = patch[key];
  }

  if (USE_SUPABASE) {
    const res = await sbFetch(`brand_monitors?id=eq.${id}&user_id=eq.${userId}`, {
      method: 'PATCH',
      body: clean,
      prefer: 'return=representation',
    });
    return Array.isArray(res) ? res[0] || null : null;
  }

  const db = readLocalDb();
  const idx = db.brand_monitors.findIndex((b) => b.id === id && b.user_id === userId);
  if (idx === -1) return null;
  db.brand_monitors[idx] = { ...db.brand_monitors[idx], ...clean };
  writeLocalDb(db);
  return db.brand_monitors[idx];
}

export async function deleteBrand(id, userId = DEFAULT_USER_ID) {
  if (USE_SUPABASE) {
    await sbFetch(`brand_monitors?id=eq.${id}&user_id=eq.${userId}`, { method: 'DELETE' });
    return true;
  }
  const db = readLocalDb();
  const before = db.brand_monitors.length;
  db.brand_monitors = db.brand_monitors.filter((b) => !(b.id === id && b.user_id === userId));
  writeLocalDb(db);
  return db.brand_monitors.length < before;
}

/**
 * 获取某品牌过去 14 天内已用过的官方选题标题列表（核心防重复机制）
 */
export async function getRecentAvoidAngles(brandId, days = 14, userId = DEFAULT_USER_ID) {
  if (!brandId) return [];
  const sinceIso = new Date(Date.now() - days * 86_400_000).toISOString();

  let rows = [];
  if (USE_SUPABASE) {
    rows =
      (await sbFetch(
        `daily_pushes?user_id=eq.${userId}&brand_id=eq.${brandId}&created_at=gte.${encodeURIComponent(sinceIso)}&select=angle_titles&order=created_at.desc&limit=20`
      )) || [];
  } else {
    const db = readLocalDb();
    const sinceMs = Date.parse(sinceIso);
    rows = db.daily_pushes
      .filter((p) => p.user_id === userId && p.brand_id === brandId && Date.parse(p.created_at) >= sinceMs)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 20);
  }

  const unique = [];
  const seen = new Set();
  for (const r of rows) {
    for (const title of r.angle_titles || []) {
      const t = String(title || '').trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        unique.push(t);
      }
    }
  }
  return unique.slice(0, 14);
}

export async function listPushes({ brandId = '', limit = 30, userId = DEFAULT_USER_ID } = {}) {
  if (USE_SUPABASE) {
    const filter = brandId ? `&brand_id=eq.${brandId}` : '';
    return (
      (await sbFetch(`daily_pushes?user_id=eq.${userId}${filter}&order=created_at.desc&limit=${limit}`)) || []
    );
  }

  const db = readLocalDb();
  return db.daily_pushes
    .filter((p) => p.user_id === userId && (!brandId || p.brand_id === brandId))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, limit);
}

export async function createPushRecord(payload, userId = DEFAULT_USER_ID) {
  const nowIso = new Date().toISOString();
  const row = {
    id: crypto.randomUUID(),
    user_id: userId,
    brand_id: payload.brand_id || null,
    brand_name: String(payload.brand_name || '未命名品牌').trim(),
    website_url: String(payload.website_url || '').trim(),
    event_title: String(payload.event_title || '').trim(),
    event_badge: String(payload.event_badge || '').trim(),
    angle_titles: Array.isArray(payload.angle_titles) ? payload.angle_titles.map(String) : [],
    assets: payload.assets,
    audit_score: Number(payload.audit_score ?? 100),
    push_status: payload.push_status || 'saved',
    push_channels: Array.isArray(payload.push_channels) ? payload.push_channels : ['library'],
    created_at: nowIso,
  };

  if (USE_SUPABASE) {
    const res = await sbFetch('daily_pushes', {
      method: 'POST',
      body: row,
      prefer: 'return=representation',
    });
    if (row.brand_id) {
      await updateBrand(row.brand_id, { last_pushed_at: nowIso }, userId).catch(() => {});
    }
    return Array.isArray(res) ? res[0] : row;
  }

  const db = readLocalDb();
  db.daily_pushes.unshift(row);
  if (row.brand_id) {
    const b = db.brand_monitors.find((item) => item.id === row.brand_id && item.user_id === userId);
    if (b) {
      b.last_pushed_at = nowIso;
      b.updated_at = nowIso;
    }
  }
  writeLocalDb(db);
  return row;
}

export async function deletePushRecord(id, userId = DEFAULT_USER_ID) {
  if (USE_SUPABASE) {
    await sbFetch(`daily_pushes?id=eq.${id}&user_id=eq.${userId}`, { method: 'DELETE' });
    return true;
  }
  const db = readLocalDb();
  const before = db.daily_pushes.length;
  db.daily_pushes = db.daily_pushes.filter((p) => !(p.id === id && p.user_id === userId));
  writeLocalDb(db);
  return db.daily_pushes.length < before;
}

export async function recordUsageLog(entry, userId = DEFAULT_USER_ID) {
  const row = {
    id: crypto.randomUUID(),
    user_id: userId,
    brand_id: entry.brand_id || null,
    action: String(entry.action || 'generate'),
    model: String(entry.model || ''),
    input_tokens: Number(entry.input_tokens || 0),
    output_tokens: Number(entry.output_tokens || 0),
    estimated_cost_rmb: Number(entry.estimated_cost_rmb || 0),
    created_at: new Date().toISOString(),
  };

  if (USE_SUPABASE) {
    await sbFetch('usage_logs', { method: 'POST', body: row }).catch(() => {});
    return;
  }
  const db = readLocalDb();
  db.usage_logs.unshift(row);
  if (db.usage_logs.length > 500) db.usage_logs.length = 500;
  writeLocalDb(db);
}

/**
 * Day 7：供 node-cron 每小时整点巡检调用，查询匹配当前小时且开启自动推送的品牌
 */
export async function listAllActiveBrandsForScheduler(hour) {
  if (USE_SUPABASE) {
    return (
      (await sbFetch(`brand_monitors?push_enabled=eq.true&push_hour=eq.${Number(hour)}`)) || []
    );
  }
  const db = readLocalDb();
  return db.brand_monitors.filter((b) => b.push_enabled && Number(b.push_hour) === Number(hour));
}

export async function getBrandById(id, userId = DEFAULT_USER_ID) {
  if (USE_SUPABASE) {
    const rows = await sbFetch(`brand_monitors?id=eq.${id}&user_id=eq.${userId}&limit=1`);
    return Array.isArray(rows) ? rows[0] || null : null;
  }
  const db = readLocalDb();
  return db.brand_monitors.find((b) => b.id === id && b.user_id === userId) || null;
}

/**
 * Day 7：批量生成高辨识度订阅兑换码（微信/小红书收款后发码，零支付牌照门槛）
 */
function makeReadableCode(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    part += chars[bytes[i] % chars.length];
  }
  return `${prefix}-${part}`;
}

export async function createRedeemCodesBatch({ planTier = 'personal', durationDays = 30, count = 5, note = '' }) {
  const tier = planTier === 'agency' ? 'agency' : 'personal';
  const maxBrands = tier === 'agency' ? 10 : 1;
  const days = Math.min(365, Math.max(1, Number(durationDays || 30)));
  const total = Math.min(50, Math.max(1, Number(count || 1)));
  const prefix = tier === 'agency' ? `FP-A${days}` : `FP-P${days}`;
  const nowIso = new Date().toISOString();

  const rows = [];
  for (let i = 0; i < total; i++) {
    rows.push({
      code: makeReadableCode(prefix),
      plan_tier: tier,
      duration_days: days,
      max_brands: maxBrands,
      redeemed_by: null,
      redeemed_at: null,
      note: String(note || '').slice(0, 60),
      created_at: nowIso,
    });
  }

  if (USE_SUPABASE) {
    const res = await sbFetch('redeem_codes', {
      method: 'POST',
      body: rows,
      prefer: 'return=representation',
    });
    return Array.isArray(res) ? res : rows;
  }

  const db = readLocalDb();
  db.redeem_codes = [...rows, ...(db.redeem_codes || [])];
  writeLocalDb(db);
  return rows;
}

export async function listRedeemCodes(limit = 50) {
  if (USE_SUPABASE) {
    return (await sbFetch(`redeem_codes?order=created_at.desc&limit=${limit}`)) || [];
  }
  const db = readLocalDb();
  return (db.redeem_codes || []).slice(0, limit);
}

/**
 * Day 7：核销兑换码，自动叠加有效期并升级品牌配额
 */
export async function redeemCodeForUser(rawCode, userId) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) throw new Error('请输入订阅兑换码');

  let record;
  if (USE_SUPABASE) {
    const rows = await sbFetch(`redeem_codes?code=eq.${encodeURIComponent(code)}&limit=1`);
    record = Array.isArray(rows) ? rows[0] || null : null;
  } else {
    const db = readLocalDb();
    record = (db.redeem_codes || []).find((c) => c.code === code) || null;
  }

  if (!record) {
    throw new Error('兑换码不存在，请核对是否输入有误');
  }
  if (record.redeemed_by) {
    throw new Error('该兑换码已被使用，请勿重复核销');
  }

  const profile = await findProfileById(userId);
  if (!profile) {
    throw new Error('账号信息不存在，请重新登录后重试');
  }

  const nowMs = Date.now();
  const currentExpMs = Date.parse(profile.plan_expires_at || '');
  const baseMs = !Number.isNaN(currentExpMs) && currentExpMs > nowMs ? currentExpMs : nowMs;
  const nextExpiresIso = new Date(baseMs + Number(record.duration_days || 30) * 86_400_000).toISOString();

  // 若用户原本已是更高档位（如机构版），续期时保留更高品牌上限
  const nextTier =
    profile.plan_tier === 'agency' || record.plan_tier === 'agency' ? 'agency' : record.plan_tier;
  const nextMaxBrands = Math.max(Number(profile.max_brands || 1), Number(record.max_brands || 1));
  const nowIso = new Date().toISOString();

  const updatedProfile = await updateProfilePlan(userId, {
    plan_tier: nextTier,
    max_brands: nextMaxBrands,
    plan_expires_at: nextExpiresIso,
  });

  if (USE_SUPABASE) {
    await sbFetch(`redeem_codes?code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: { redeemed_by: userId, redeemed_at: nowIso },
    });
  } else {
    const db = readLocalDb();
    const idx = (db.redeem_codes || []).findIndex((c) => c.code === code);
    if (idx !== -1) {
      db.redeem_codes[idx].redeemed_by = userId;
      db.redeem_codes[idx].redeemed_at = nowIso;
      writeLocalDb(db);
    }
  }

  return { profile: updatedProfile, codeRecord: record };
}

/**
 * Day 7：管理员运营总览数据
 */
export async function getAdminOverviewStats() {
  if (USE_SUPABASE) {
    const [profiles, brands, pushes, logs, codes] = await Promise.all([
      sbFetch('profiles?select=id,plan_tier,plan_expires_at'),
      sbFetch('brand_monitors?select=id,push_enabled'),
      sbFetch('daily_pushes?select=id,audit_score'),
      sbFetch('usage_logs?select=estimated_cost_rmb'),
      listRedeemCodes(50),
    ]);
    const nowMs = Date.now();
    const activeSubs = (profiles || []).filter((p) => Date.parse(p.plan_expires_at || '') > nowMs).length;
    const totalCostRmb = Number(
      (logs || []).reduce((acc, l) => acc + Number(l.estimated_cost_rmb || 0), 0).toFixed(4)
    );
    return {
      storageMode: getStorageMode(),
      totalUsers: (profiles || []).length,
      activeSubscriptions: activeSubs,
      totalBrands: (brands || []).length,
      activeAutoBrands: (brands || []).filter((b) => b.push_enabled).length,
      totalPushes: (pushes || []).length,
      totalAiCostRmb: totalCostRmb,
      redeemedCodeCount: codes.filter((c) => Boolean(c.redeemed_by)).length,
      codes,
    };
  }

  const db = readLocalDb();
  const nowMs = Date.now();
  const codes = (db.redeem_codes || []).slice(0, 50);
  const totalCostRmb = Number(
    (db.usage_logs || []).reduce((acc, l) => acc + Number(l.estimated_cost_rmb || 0), 0).toFixed(4)
  );
  return {
    storageMode: getStorageMode(),
    totalUsers: (db.profiles || []).length,
    activeSubscriptions: (db.profiles || []).filter((p) => Date.parse(p.plan_expires_at || '') > nowMs).length,
    totalBrands: (db.brand_monitors || []).length,
    activeAutoBrands: (db.brand_monitors || []).filter((b) => b.push_enabled).length,
    totalPushes: (db.daily_pushes || []).length,
    totalAiCostRmb: totalCostRmb,
    redeemedCodeCount: codes.filter((c) => Boolean(c.redeemed_by)).length,
    codes,
  };
}
