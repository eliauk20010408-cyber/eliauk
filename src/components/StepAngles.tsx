import React, { useState } from 'react';
import {
  Check,
  Sparkles,
  Users,
  Award,
  Flame,
  Edit3,
  Plus,
  ArrowLeft,
  ArrowRight,
  MessageSquareQuote,
} from 'lucide-react';
import { ContentTone, PlatformKey, ProductInsight, SellingAngle } from '../types';

interface StepAnglesProps {
  insight: ProductInsight;
  onChangeInsight: (next: ProductInsight) => void;
  platforms: PlatformKey[];
  onChangePlatforms: (next: PlatformKey[]) => void;
  tone: ContentTone;
  onChangeTone: (next: ContentTone) => void;
  onBack: () => void;
  onGenerate: () => void;
  loading: boolean;
}

const TONES: { id: ContentTone; label: string; hint: string }[] = [
  { id: 'authentic', label: '真实种草感', hint: '像朋友真诚分享，降低广告防备' },
  { id: 'educational', label: '干货避坑感', hint: '先讲方法再引出产品，高收藏率' },
  { id: 'sharp', label: '痛点反转感', hint: '开头扎心直给反差，拉高完播' },
];

export const StepAngles: React.FC<StepAnglesProps> = ({
  insight,
  onChangeInsight,
  platforms,
  onChangePlatforms,
  tone,
  onChangeTone,
  onBack,
  onGenerate,
  loading,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customHook, setCustomHook] = useState('');
  const [customVoice, setCustomVoice] = useState('');

  const selectedAngles = insight.angles.filter((a) => a.selected);

  const toggleSelect = (id: string) => {
    const next = insight.angles.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a));
    onChangeInsight({ ...insight, angles: next });
  };

  const updateHookTitle = (id: string, hookTitle: string) => {
    const next = insight.angles.map((a) => (a.id === id ? { ...a, hookTitle } : a));
    onChangeInsight({ ...insight, angles: next });
  };

  const addCustomAngle = () => {
    if (!customHook.trim()) return;
    const newAngle: SellingAngle = {
      id: `custom-${Date.now()}`,
      category: '自定义宣传点',
      badge: '用户指定',
      customerVoice: customVoice.trim() || '围绕我最想突出的核心客户痛点切入',
      hookTitle: customHook.trim(),
      productSupport: insight.coreStrengths[0] || '结合产品核心功能进行呈现',
      whyItWorks: '由商家结合一线实战经验亲自指定的重点宣传切入点。',
      bestPlatforms: ['xiaohongshu', 'douyin'],
      selected: true,
    };
    onChangeInsight({ ...insight, angles: [...insight.angles, newAngle] });
    setCustomHook('');
    setCustomVoice('');
    setAddingCustom(false);
  };

  const togglePlatform = (key: PlatformKey) => {
    if (platforms.includes(key)) {
      if (platforms.length === 1) return; // 至少保留一个平台
      onChangePlatforms(platforms.filter((p) => p !== key));
    } else {
      onChangePlatforms([...platforms, key]);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      {/* 顶部洞察总览卡片 */}
      <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              STEP 2 · 产品体检与用户视角洞察完成
            </span>
            <h2 className="mt-2.5 text-xl font-extrabold text-stone-900">{insight.productSummary}</h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回修改产品信息
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
              <Users className="h-4 w-4 text-sky-600" />
              最容易买单的目标人群
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">{insight.inferredAudience}</p>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
              <Award className="h-4 w-4 text-emerald-600" />
              翻译成“人话”的产品硬实力
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-stone-600">
              {insight.coreStrengths.map((s, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="font-bold text-emerald-600">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Flame className="h-4 w-4 text-amber-600" />
              最易出圈的隐藏卖点
            </div>
            <p className="mt-2 text-xs leading-relaxed text-amber-950/80">{insight.hiddenOpportunity}</p>
          </div>
        </div>
      </div>

      {/* 卖点选择区标题 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-stone-900">
            站在客户立场挖掘的 {insight.angles.length} 个宣传切入点
          </h3>
          <p className="mt-0.5 text-sm text-stone-500">
            请勾选你最认可的 <strong>1～3 个宣传点</strong>（点击卖点标题可直接微调文字），下一步将严格围绕所选要点生成爆款物料。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddingCustom((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-rose-300 hover:text-rose-600"
        >
          <Plus className="h-3.5 w-3.5" />
          补充我自己的宣传点
        </button>
      </div>

      {/* 自定义补充宣传点表单 */}
      {addingCustom && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={customHook}
              onChange={(e) => setCustomHook(e.target.value)}
              placeholder="输入你想主打的一句话核心宣传钩子（必填）"
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
            <input
              type="text"
              value={customVoice}
              onChange={(e) => setCustomVoice(e.target.value)}
              placeholder="对应的目标用户痛点或吐槽（选填）"
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingCustom(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-100"
            >
              取消
            </button>
            <button
              type="button"
              onClick={addCustomAngle}
              className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              添加并选中
            </button>
          </div>
        </div>
      )}

      {/* 宣传点卡片网格 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {insight.angles.map((angle) => {
          const checked = Boolean(angle.selected);
          const isEditing = editingId === angle.id;
          return (
            <div
              key={angle.id}
              onClick={() => {
                if (!isEditing) toggleSelect(angle.id);
              }}
              className={`group relative cursor-pointer rounded-2xl border p-5 transition ${
                checked
                  ? 'border-rose-500 bg-white shadow-md ring-2 ring-rose-100'
                  : 'border-stone-200 bg-white/80 hover:border-stone-300 hover:bg-white'
              }`}
            >
              {/* 顶部标签与复选框 */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-white">
                    {angle.category}
                  </span>
                  <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600">
                    {angle.badge}
                  </span>
                </div>

                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                    checked
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-stone-300 bg-white text-transparent group-hover:border-rose-400'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
              </div>

              {/* 客户视角原话 */}
              <div className="mt-3.5 flex gap-2 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
                <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                <span>
                  <strong className="text-stone-700">用户内心吐槽：</strong>「{angle.customerVoice}」
                </span>
              </div>

              {/* 核心宣传钩子（可点击编辑） */}
              <div className="mt-3.5" onClick={(e) => e.stopPropagation()}>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                    核心宣传钩子
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingId(isEditing ? null : angle.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 hover:text-rose-600"
                  >
                    <Edit3 className="h-3 w-3" />
                    {isEditing ? '完成编辑' : '微调文案'}
                  </button>
                </div>

                {isEditing ? (
                  <textarea
                    rows={2}
                    autoFocus
                    value={angle.hookTitle}
                    onChange={(e) => updateHookTitle(angle.id, e.target.value)}
                    onBlur={() => setEditingId(null)}
                    className="w-full rounded-xl border border-rose-400 bg-rose-50/30 p-2.5 text-sm font-bold text-stone-900 focus:outline-none"
                  />
                ) : (
                  <p
                    onClick={() => toggleSelect(angle.id)}
                    className="text-base font-extrabold leading-snug text-stone-900"
                  >
                    {angle.hookTitle}
                  </p>
                )}
              </div>

              {/* 产品支撑 & 转化逻辑 */}
              <div className="mt-4 space-y-2 border-t border-stone-100 pt-3.5 text-xs">
                <div className="flex gap-2">
                  <span className="shrink-0 font-semibold text-stone-500">产品支撑：</span>
                  <span className="text-stone-700">{angle.productSupport}</span>
                </div>
                <div className="flex gap-2">
                  <span className="shrink-0 font-semibold text-emerald-700">吸客逻辑：</span>
                  <span className="text-stone-600">{angle.whyItWorks}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部悬浮操作栏：选平台 + 风格 + 生成 */}
      <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-200 bg-white/95 px-4 py-3.5 shadow-lg backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
          <div className="flex flex-wrap items-center gap-3">
            {/* 平台选择 */}
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap text-xs font-semibold text-stone-500">发布平台：</span>
              <button
                type="button"
                onClick={() => togglePlatform('xiaohongshu')}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  platforms.includes('xiaohongshu')
                    ? 'border-rose-500 bg-rose-50 text-rose-700'
                    : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                }`}
              >
                📕 小红书图文
              </button>
              <button
                type="button"
                onClick={() => togglePlatform('douyin')}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  platforms.includes('douyin')
                    ? 'border-sky-600 bg-sky-50 text-sky-800'
                    : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                }`}
              >
                🎵 抖音短视频
              </button>
            </div>

            {/* 风格选择 */}
            <div className="hidden items-center gap-1 md:flex">
              <span className="whitespace-nowrap text-xs font-semibold text-stone-500">风格：</span>
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.hint}
                  onClick={() => onChangeTone(t.id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    tone === t.id
                      ? 'bg-stone-200/90 text-stone-900'
                      : 'text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedAngles.length === 0 || loading}
            onClick={onGenerate}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                正在按平台算法习惯生成物料...
              </>
            ) : (
              <>
                围绕已选 {selectedAngles.length} 个卖点生成物料
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
