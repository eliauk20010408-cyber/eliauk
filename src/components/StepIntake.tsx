import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Upload,
  Trash2,
  Target,
  Wallet,
  ArrowRight,
  Layers,
  CheckCircle2,
  Lightbulb,
  Globe,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { BudgetMode, FetchedWebsiteSnapshot, ProductInput, PromoGoal, UploadedImage } from '../types';
import { SAMPLE_PRODUCTS } from '../data/presets';

interface StepIntakeProps {
  value: ProductInput;
  onChange: (next: ProductInput) => void;
  onAnalyze: () => void;
  loading: boolean;
}

const GOALS: { id: PromoGoal; title: string; desc: string }[] = [
  { id: 'traffic', title: '吸引访问与试用', desc: '最大化点击率、好奇心与产品尝试意愿' },
  { id: 'leads', title: '私信留资 / 评论求链', desc: '强化信任与钩子，促使用户主动联系' },
  { id: 'conversion', title: '直接种草转化', desc: '放大痛点与性价比，推动立刻下单' },
];

const BUDGETS: { id: BudgetMode; title: string; cost: string; desc: string }[] = [
  {
    id: 'ultra_low',
    title: '极致省钱模式',
    cost: '约 ¥0.01 / 套',
    desc: 'Gemini 洞察文案 + 程序自动排版小红书高清卡片 + 抖音分镜脚本',
  },
  {
    id: 'balanced',
    title: '视觉增强模式',
    cost: '约 ¥0.25 / 套',
    desc: '在省钱模式基础上，支持一键调用 Gemini 图像模型生成场景配图',
  },
];

export const StepIntake: React.FC<StepIntakeProps> = ({ value, onChange, onAnalyze, loading }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchedInfo, setFetchedInfo] = useState<FetchedWebsiteSnapshot | null>(null);

  const handleFetchWebsite = async () => {
    const rawUrl = (value.websiteUrl || '').trim();
    if (!rawUrl || fetchingUrl) return;
    setFetchingUrl(true);
    setFetchError(null);
    setFetchedInfo(null);

    try {
      const resp = await fetch('/api/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || `抓取失败（HTTP ${resp.status}）`);
      }
      const snap: FetchedWebsiteSnapshot = data.snapshot;
      setFetchedInfo(snap);
      onChange({
        ...value,
        websiteUrl: snap.url,
        productName: snap.productName || value.productName,
        productDescription: snap.productDescription || value.productDescription,
      });
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : '抓取官网失败，请检查网址后重试');
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = 3 - value.images.length;
    const list = Array.from(files).slice(0, Math.max(0, remaining));
    list.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        const newImg: UploadedImage = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type,
          dataUrl,
          base64,
        };
        onChange({
          ...value,
          images: [...value.images, newImg].slice(0, 3),
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (id: string) => {
    onChange({
      ...value,
      images: value.images.filter((i) => i.id !== id),
    });
  };

  const applySample = (sampleIdx: number) => {
    const s = SAMPLE_PRODUCTS[sampleIdx];
    onChange({
      ...value,
      ...s.input,
    });
  };

  const canSubmit = value.productDescription.trim().length >= 8 && !loading;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 左侧主输入卡片 */}
      <div className="space-y-6 lg:col-span-8">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                <Layers className="h-3.5 w-3.5" />
                STEP 1 · 任意产品都能甩进来
              </span>
              <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
                把产品扔进来，AI 先替你站在客户立场找卖点
              </h1>
              <p className="mt-1 text-sm text-stone-500">
                不用自己想营销词，直接粘贴官网文案、功能清单、聊天介绍或产品截图即可。
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Day 3 核心亮点：输入官网一键自动抓取卖点（带 SSRF 安全拦截） */}
            <div className="rounded-xl border border-rose-200/80 bg-gradient-to-br from-rose-50/60 via-white to-amber-50/40 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                  <Globe className="h-4 w-4 text-rose-600" />
                  输入产品官网，一键自动抓取卖点
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    懒人托管入口
                  </span>
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  已开启 SSRF 内网防护
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={value.websiteUrl || ''}
                  onChange={(e) => {
                    setFetchError(null);
                    onChange({ ...value, websiteUrl: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleFetchWebsite();
                    }
                  }}
                  placeholder="粘贴客户或自己的官网，如：igaoda.cn 或 https://example.com"
                  className="flex-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={fetchingUrl || !(value.websiteUrl || '').trim()}
                  onClick={handleFetchWebsite}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-2xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  {fetchingUrl ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      抓取中...
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4" />
                      一键抓卖点
                    </>
                  )}
                </button>
              </div>

              {fetchError && (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{fetchError}</span>
                </div>
              )}

              {fetchedInfo && !fetchError && (
                <div
                  className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    fetchedInfo.isSpaHint
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    {fetchedInfo.isSpaHint
                      ? `已抓到基础信息（${fetchedInfo.charCount} 字），该站属于动态前端页面，建议在下方再补充 2 句核心卖点`
                      : `抓取成功！已自动提取 ${fetchedInfo.headings.length} 条卖点标题、共 ${fetchedInfo.charCount} 字并填入下方`}
                  </span>
                  <span className="font-mono text-[10px] opacity-75">
                    指纹 #{fetchedInfo.contentHash}
                  </span>
                </div>
              )}
            </div>

            {/* 产品名称 & 目标客群 */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  产品名称 <span className="font-normal text-stone-400">（选填）</span>
                </label>
                <input
                  type="text"
                  value={value.productName}
                  onChange={(e) => onChange({ ...value, productName: e.target.value })}
                  placeholder="例如：轻记 AI、冰萃便携咖啡杯..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  你觉得会买单的人 <span className="font-normal text-stone-400">（选填，不填由 AI 推断）</span>
                </label>
                <input
                  type="text"
                  value={value.targetAudience}
                  onChange={(e) => onChange({ ...value, targetAudience: e.target.value })}
                  placeholder="例如：上班族、独立开发者、宝妈..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 focus:outline-none"
                />
              </div>
            </div>

            {/* 产品介绍大文本框 */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-semibold text-stone-800">
                  产品介绍 / 核心功能 / 特色亮点 <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs text-stone-400">{value.productDescription.length} 字</span>
              </div>
              <textarea
                rows={6}
                value={value.productDescription}
                onChange={(e) => onChange({ ...value, productDescription: e.target.value })}
                placeholder="直接把产品介绍、核心功能、价格优势、解决的问题随便粘在这里。哪怕很零散也没关系，AI 会帮你梳理成客户能听懂的大白话卖点..."
                className="w-full resize-y rounded-xl border border-stone-200 bg-stone-50/40 px-4 py-3 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 transition focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100 focus:outline-none"
              />
            </div>

            {/* 产品图片上传（多模态输入 + 可用于小红书封面） */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-semibold text-stone-800">
                  产品实拍图 / 界面截图 <span className="font-normal text-stone-400">（可选，最多 3 张）</span>
                </label>
                <span className="text-xs text-stone-400">AI 会识图找卖点，并自动排版进小红书封面</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {value.images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative h-24 w-24 overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
                  >
                    <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="absolute top-1 right-1 rounded-lg bg-black/65 p-1 text-white opacity-0 transition group-hover:opacity-100"
                      title="移除图片"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {value.images.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-24 w-36 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-stone-200 bg-stone-50/50 text-stone-500 transition hover:border-rose-300 hover:bg-rose-50/30 hover:text-rose-600"
                  >
                    <Upload className="h-5 w-5" />
                    <span className="text-xs font-medium">上传产品图</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {/* 推广目标 */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800">
                <Target className="h-4 w-4 text-rose-500" />
                这次推广最想达成什么结果？
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {GOALS.map((g) => {
                  const active = value.goal === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onChange({ ...value, goal: g.id })}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-100'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-bold ${active ? 'text-rose-700' : 'text-stone-800'}`}>
                          {g.title}
                        </span>
                        {active && <CheckCircle2 className="h-4 w-4 text-rose-600" />}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-stone-500">{g.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 成本控制模式 */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800">
                <Wallet className="h-4 w-4 text-emerald-600" />
                成本与素材策略（花费可控）
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {BUDGETS.map((b) => {
                  const active = value.budgetMode === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onChange({ ...value, budgetMode: b.id })}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-100'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-bold ${active ? 'text-emerald-800' : 'text-stone-800'}`}>
                          {b.title}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          {b.cost}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-stone-500">{b.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 主行动按钮 */}
            <div className="pt-2">
              <button
                type="button"
                disabled={!canSubmit}
                onClick={onAnalyze}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    正在站在用户立场深度洞察产品卖点...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    第一步：挖掘产品优点与客户买单点
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 右侧：一键示例填入 + 方法论说明 */}
      <div className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-rose-500" />
            <h2 className="text-sm font-bold text-stone-900">手头还没准备文案？点一下试试</h2>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            覆盖软件、消费品、求职工具三种常见类型，点击自动填入测试。
          </p>

          <div className="mt-3.5 space-y-2.5">
            {SAMPLE_PRODUCTS.map((sample, idx) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => applySample(idx)}
                className="group w-full rounded-xl border border-stone-200 bg-stone-50/60 p-3.5 text-left transition hover:border-rose-300 hover:bg-rose-50/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-800 group-hover:text-rose-700">
                    {sample.label}
                  </span>
                  <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-stone-500 shadow-2xs">
                    {sample.tag}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-500">
                  {sample.input.productDescription}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/70 bg-amber-50/50 p-5">
          <div className="flex items-center gap-2 text-amber-900">
            <Lightbulb className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-bold">为什么不是直接一键吐文案？</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-amber-950/80">
            <li className="flex gap-2">
              <span className="font-bold text-amber-700">01.</span>
              <span>
                直接让 AI 写广告，90% 会写出自嗨的官方废话，发到小红书和抖音根本没人点。
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-amber-700">02.</span>
              <span>
                本工具先帮你做<strong>换位思考</strong>：从 5 个真实用户心理切入，让你亲自挑选最准的宣传点，再按平台算法习惯产出物料。
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-amber-700">03.</span>
              <span>
                小红书高清 3:4 卡片使用本地排版引擎零成本出图，抖音直出分镜与剪映成片文本，把单次成本锁死在几分钱内。
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
