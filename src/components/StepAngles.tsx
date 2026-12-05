import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  ArrowLeft,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { ContentTone, PlatformKey, ProductInsight, RealWorldEvent, SellingAngle } from '../types';

interface StepAnglesProps {
  insight: ProductInsight;
  realWorldEvent: RealWorldEvent | null;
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
  { id: 'editorial', label: '官方克制专业', hint: '类似 Apple / Linear 官方专栏，重事实与质感' },
  { id: 'insight', label: '节点深度观察', hint: '结合现实事件先给实用清单，再引出官方方案' },
  { id: 'founder', label: '产品团队自述', hint: '以研发团队第一人称真诚沟通，有温度不油腻' },
];

const PLATFORM_OPTIONS: { key: PlatformKey; label: string }[] = [
  { key: 'website', label: '官网动态 / 公众号' },
  { key: 'xiaohongshu', label: '官方图文画报' },
  { key: 'douyin', label: '官方视频号 / 抖音' },
];

export const StepAngles: React.FC<StepAnglesProps> = ({
  insight,
  realWorldEvent,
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
      category: '品牌指定选题',
      badge: '自定义',
      customerVoice: customVoice.trim() || '结合品牌当下核心业务与用户真实关切切入',
      hookTitle: customHook.trim(),
      productSupport: insight.coreStrengths[0] || '结合产品核心事实能力呈现',
      whyItWorks: '由品牌方亲自拟定的重点官方发声角度。',
      bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
      selected: true,
    };
    onChangeInsight({ ...insight, angles: [...insight.angles, newAngle] });
    setCustomHook('');
    setCustomVoice('');
    setAddingCustom(false);
  };

  const togglePlatform = (key: PlatformKey) => {
    if (platforms.includes(key)) {
      if (platforms.length === 1) return;
      onChangePlatforms(platforms.filter((p) => p !== key));
    } else {
      onChangePlatforms([...platforms, key]);
    }
  };

  return (
    <div className="space-y-5 pb-28">
      {/* 顶部品牌洞察摘要 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">
                STEP 02 · 官方选题洞察完成
              </span>
              {realWorldEvent && (
                <span className="inline-flex items-center gap-1 rounded bg-[#E8EFFD] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                  <Calendar className="h-3 w-3" />
                  {realWorldEvent.shortLabel} · {realWorldEvent.timingBadge}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-bold tracking-tight text-[#09090B]">{insight.productSummary}</h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#52525B] transition hover:border-[#09090B] hover:text-[#09090B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回修改节点或产品
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EFF0F3] pt-4 md:grid-cols-3">
          <div className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">当前节点目标受众</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F46]">{insight.inferredAudience}</p>
          </div>
          <div className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">可验证的产品事实</div>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#3F3F46]">
              {insight.coreStrengths.map((s, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="font-mono text-[#71717A]">0{idx + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8]">节点差异化机会</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F46]">{insight.hiddenOpportunity}</p>
          </div>
        </div>
      </div>

      {/* 选题列表标题 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#09090B]">
            已规划 {insight.angles.length} 个品牌官方传播选题（勾选 1～3 个进入成稿）
          </h3>
          <p className="mt-0.5 text-xs text-[#71717A]">
            全部采用品牌官方克制口吻，点击右上角编辑图标可直接微调主标题。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddingCustom((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#F4F5F7]"
        >
          <Plus className="h-3.5 w-3.5" />
          新增自定义选题
        </button>
      </div>

      {addingCustom && (
        <div className="rounded-xl border border-[#09090B] bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={customHook}
              onChange={(e) => setCustomHook(e.target.value)}
              placeholder="官方传播主题，如：12.19 考研冲刺期官方支持计划说明"
              className="rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
            />
            <input
              type="text"
              value={customVoice}
              onChange={(e) => setCustomVoice(e.target.value)}
              placeholder="对应的现实用户处境（选填）"
              className="rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingCustom(false)}
              className="rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs text-[#52525B] hover:bg-[#F4F5F7]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={addCustomAngle}
              className="rounded-lg bg-[#09090B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#27272A]"
            >
              加入选题列表
            </button>
          </div>
        </div>
      )}

      {/* 选题卡片列表 */}
      <div className="grid grid-cols-1 gap-3">
        {insight.angles.map((angle, idx) => {
          const isSelected = Boolean(angle.selected);
          const isEditing = editingId === angle.id;
          return (
            <div
              key={angle.id}
              onClick={() => !isEditing && toggleSelect(angle.id)}
              className={`cursor-pointer rounded-xl border bg-white p-4 transition ${
                isSelected
                  ? 'border-[#09090B] ring-1 ring-[#09090B]'
                  : 'border-[#E6E8EC] hover:border-[#A1A1AA]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                    isSelected
                      ? 'border-[#09090B] bg-[#09090B] text-white'
                      : 'border-[#D4D4D8] bg-white'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#A1A1AA]">0{idx + 1}</span>
                      <span className="rounded bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-semibold text-[#27272A]">
                        {angle.category}
                      </span>
                      <span className="font-mono text-[11px] text-[#1D4ED8]">{angle.badge}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(isEditing ? null : angle.id);
                      }}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#71717A] hover:bg-[#F4F5F7] hover:text-[#09090B]"
                    >
                      <Edit3 className="h-3 w-3" />
                      {isEditing ? '完成' : '微调标题'}
                    </button>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      value={angle.hookTitle}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateHookTitle(angle.id, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && setEditingId(null)}
                      className="mt-2 w-full rounded-lg border border-[#09090B] px-3 py-1.5 text-sm font-bold text-[#09090B] focus:outline-none"
                      autoFocus
                    />
                  ) : (
                    <h4 className="mt-2 text-sm font-bold leading-snug text-[#09090B]">{angle.hookTitle}</h4>
                  )}

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 border-t border-[#F4F5F7] pt-2.5 text-xs md:grid-cols-2">
                    <div>
                      <span className="font-semibold text-[#52525B]">现实处境：</span>
                      <span className="text-[#71717A]">{angle.customerVoice}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#52525B]">事实支撑：</span>
                      <span className="text-[#71717A]">{angle.productSupport}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部悬浮操作栏：官方调性 + 发布渠道 + 生成按钮 */}
      <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E6E8EC] bg-white/95 backdrop-blur-md lg:left-[236px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div className="flex flex-wrap items-center gap-4">
            {/* 官方发声调性 */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#71717A]">调性</span>
              <div className="flex rounded-lg bg-[#F4F5F7] p-0.5">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.hint}
                    onClick={() => onChangeTone(t.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      tone === t.id ? 'bg-white text-[#09090B] shadow-2xs' : 'text-[#71717A] hover:text-[#09090B]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 产出官方渠道 */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#71717A]">渠道</span>
              {PLATFORM_OPTIONS.map((p) => {
                const active = platforms.includes(p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => togglePlatform(p.key)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#09090B] bg-[#09090B] text-white'
                        : 'border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#A1A1AA]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedAngles.length === 0 || loading}
            onClick={onGenerate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#09090B] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-[#D4D4D8]"
          >
            {loading ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                正在撰写官方成稿与画报...
              </>
            ) : (
              <>
                生成官方发布物料（已选 {selectedAngles.length} 项）
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
