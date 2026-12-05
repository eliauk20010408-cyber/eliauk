import React, { useState } from 'react';
import { Check, Edit3, Plus, ArrowLeft, ArrowUpRight } from 'lucide-react';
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

const TONES: { id: ContentTone; label: string }[] = [
  { id: 'editorial', label: '克制专业' },
  { id: 'insight', label: '节点观察' },
  { id: 'founder', label: '团队自述' },
];

const PLATFORM_OPTIONS: { key: PlatformKey; label: string }[] = [
  { key: 'website', label: '官网稿' },
  { key: 'xiaohongshu', label: '官方画报' },
  { key: 'douyin', label: '短视频' },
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

  const selectedAngles = insight.angles.filter((a) => a.selected);

  const toggleSelect = (id: string) => {
    onChangeInsight({
      ...insight,
      angles: insight.angles.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a)),
    });
  };

  const updateHookTitle = (id: string, hookTitle: string) => {
    onChangeInsight({
      ...insight,
      angles: insight.angles.map((a) => (a.id === id ? { ...a, hookTitle } : a)),
    });
  };

  const addCustomAngle = () => {
    if (!customHook.trim()) return;
    const newAngle: SellingAngle = {
      id: `custom-${Date.now()}`,
      category: '自拟选题',
      badge: '自定义',
      customerVoice: '围绕品牌当下核心节点切入',
      hookTitle: customHook.trim(),
      productSupport: insight.coreStrengths[0] || '基于产品核心事实',
      whyItWorks: '品牌方指定传播主题',
      bestPlatforms: ['website', 'xiaohongshu', 'douyin'],
      selected: true,
    };
    onChangeInsight({ ...insight, angles: [...insight.angles, newAngle] });
    setCustomHook('');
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
    <div className="mx-auto w-full max-w-[920px] pt-4 pb-28">
      {/* 极简页眉：返回 + 一句话核心洞察（统一衬线大标题 + 零蓝字） */}
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[13px] text-[#5e6473]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 font-medium text-[#414654] transition hover:text-[#111318]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回
            </button>
            <span className="text-[#bfc5d2]">/</span>
            <span>选择 1～3 个官方选题</span>
            {realWorldEvent && (
              <>
                <span className="text-[#bfc5d2]">·</span>
                <span className="font-medium text-[#111318]">{realWorldEvent.shortLabel}</span>
              </>
            )}
          </div>
          <h2 className="font-display mt-2.5 text-[24px] font-medium leading-[1.35] text-[#111318]">
            {insight.productSummary}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setAddingCustom((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-[#e4e6ec] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#414654] transition hover:border-[#bfc5d2] hover:text-[#111318]"
        >
          <Plus className="h-3.5 w-3.5" />
          自拟选题
        </button>
      </div>

      {addingCustom && (
        <div className="studio-surface mb-5 flex items-center gap-2 rounded-xl p-3">
          <input
            type="text"
            value={customHook}
            onChange={(e) => setCustomHook(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCustomAngle()}
            placeholder="输入你想发的官方主题，回车添加…"
            className="flex-1 bg-transparent px-2 text-sm text-[#0A0A0C] placeholder:text-[#94A3B8] focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={addCustomAngle}
            className="rounded-lg bg-[#0A0A0C] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            添加
          </button>
        </div>
      )}

      {/* 双列呼吸感选题卡片（极少文字，3秒扫完） */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {insight.angles.map((angle, idx) => {
          const isSelected = Boolean(angle.selected);
          const isEditing = editingId === angle.id;
          return (
              <div
                key={angle.id}
                onClick={() => !isEditing && toggleSelect(angle.id)}
                className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl bg-white p-5 transition-all duration-150 ${
                  isSelected
                    ? 'border border-[#111318] shadow-sm'
                    : 'border border-[#e4e6ec] hover:border-[#bfc5d2]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#7d8394] tabular-nums">0{idx + 1}</span>
                      <span className="rounded-full bg-[#f3f5f8] px-2.5 py-0.5 text-[12px] text-[#414654]">
                        {angle.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(isEditing ? null : angle.id);
                        }}
                        className="rounded-md p-1 text-[#7d8394] opacity-0 transition group-hover:opacity-100 hover:bg-[#f4f5f7] hover:text-[#111318]"
                        title="微调标题"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-full transition ${
                          isSelected
                            ? 'bg-[#111318] text-white'
                            : 'border border-[#bfc5d2] group-hover:border-[#111318]'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                    </div>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      value={angle.hookTitle}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateHookTitle(angle.id, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && setEditingId(null)}
                      className="mt-3 w-full rounded-lg border border-[#111318] px-2.5 py-1.5 text-[15px] font-medium text-[#111318] focus:outline-none"
                      autoFocus
                    />
                  ) : (
                    <h3 className="mt-3 text-[15px] font-medium leading-[1.45] text-[#111318]">{angle.hookTitle}</h3>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#5e6473]">
                  {angle.creativeFormat ? `形态：${angle.creativeFormat}` : angle.productSupport}
                </p>
              </div>
          );
        })}
      </div>

      {/* 底部居中悬浮磨砂胶囊操作条 */}
      <div className="pointer-events-none fixed right-0 bottom-5 left-0 z-30 flex justify-center px-4 lg:left-[210px]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl bg-white/92 px-3.5 py-2.5 shadow-xl ring-1 ring-black/[0.08] backdrop-blur-md">
          <div className="flex items-center rounded-xl bg-[#F1F5F9] p-0.5">
            {TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTone(t.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  tone === t.id ? 'bg-white text-[#0A0A0C] shadow-2xs' : 'text-[#64748B] hover:text-[#0A0A0C]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-black/[0.08]" />

          <div className="flex items-center gap-1">
            {PLATFORM_OPTIONS.map((p) => {
              const active = platforms.includes(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => togglePlatform(p.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-[#0A0A0C] text-white'
                      : 'text-[#64748B] hover:bg-black/[0.04] hover:text-[#0A0A0C]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={selectedAngles.length === 0 || loading}
            onClick={onGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A0A0C] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E293B] disabled:opacity-35"
          >
            {loading ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>生成中…</span>
              </>
            ) : (
              <>
                <span>生成物料 ({selectedAngles.length})</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
