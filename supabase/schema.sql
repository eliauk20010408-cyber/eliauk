-- ============================================================================
-- 推流官 · FlowPilot — Supabase (PostgreSQL) 商用 5 表生产级建表脚本
-- 使用方式：登录 Supabase -> SQL Editor -> 粘贴本脚本 -> Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. 用户资料与订阅套餐表（关联 Supabase Auth）
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text not null default '',
  display_name text not null default '品牌主理人',
  plan_tier text not null default 'free_trial' check (plan_tier in ('free_trial', 'personal', 'agency')),
  max_brands integer not null default 1,
  plan_expires_at timestamptz not null default (now() + interval '3 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 长期托管的品牌监控表（核心业务资产：每个客户可托管 1~10 个品牌）
create table if not exists public.brand_monitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  brand_name text not null,
  website_url text not null default '',
  product_description text not null,
  target_audience text not null default '',
  goal text not null default 'authority',
  tone text not null default 'editorial',
  last_content_hash text not null default '',
  push_enabled boolean not null default true,
  push_hour integer not null default 9 check (push_hour >= 0 and push_hour <= 23),
  webhook_url text not null default '',
  notify_email text not null default '',
  last_pushed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brand_monitors_user on public.brand_monitors(user_id);
create index if not exists idx_brand_monitors_enabled on public.brand_monitors(push_enabled, push_hour);

-- 3. 每日官方推送与成稿历史库（同时承担「14 天卖点去重记忆」核心职责）
create table if not exists public.daily_pushes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  brand_id uuid references public.brand_monitors(id) on delete set null,
  brand_name text not null,
  website_url text not null default '',
  event_title text not null default '',
  event_badge text not null default '',
  angle_titles jsonb not null default '[]'::jsonb,
  assets jsonb not null,
  audit_score integer not null default 100,
  push_status text not null default 'saved' check (push_status in ('saved', 'pushed', 'failed')),
  push_channels jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_daily_pushes_brand_date on public.daily_pushes(brand_id, created_at desc);
create index if not exists idx_daily_pushes_user_date on public.daily_pushes(user_id, created_at desc);

-- 4. AI 算力用量与成本审计日志表（用于毛利核算与防刷限流）
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  brand_id uuid references public.brand_monitors(id) on delete set null,
  action text not null,
  model text not null default '',
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_rmb numeric(10, 4) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_logs_user_date on public.usage_logs(user_id, created_at desc);

-- 5. 订阅兑换码表（v1.0 快速收款核销：微信/闲鱼/小红书收款发码，零支付牌照门槛）
create table if not exists public.redeem_codes (
  code text primary key,
  plan_tier text not null check (plan_tier in ('personal', 'agency')),
  duration_days integer not null default 30,
  max_brands integer not null default 1,
  redeemed_by uuid references public.profiles(id) on delete set null,
  redeemed_at timestamptz,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 默认开启 Row Level Security（后续接入前端 Auth 时按用户隔离；后端使用 Service Role Key 操作）
alter table public.profiles enable row level security;
alter table public.brand_monitors enable row level security;
alter table public.daily_pushes enable row level security;
alter table public.usage_logs enable row level security;
alter table public.redeem_codes enable row level security;
