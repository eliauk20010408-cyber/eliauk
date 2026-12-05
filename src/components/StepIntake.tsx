import React, { useRef, useState } from 'react';
import {
  Upload,
  Trash2,
  ArrowRight,
  Globe,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  Plus,
  Check,
  X,
} from 'lucide-react';
import {
  BudgetMode,
  FetchedWebsiteSnapshot,
  ProductInput,
  PromoGoal,
  RealWorldEvent,
  UploadedImage,
} from '../types';
import { SAMPLE_PRODUCTS } from '../data/presets';

interface StepIntakeProps {
  value: ProductInput;
  events: RealWorldEvent[];
  todayText: string;
  onChange: (next: ProductInput) => void;
  onRefreshEvents: (queryText: string) => void;
  onAnalyze: () => void;
  loading: boolean;
}

const GOALS: { id: PromoGoal; title: string; desc: string }[] = [
  { id: 'authority', title: '建立品牌专业信任', desc: '以官方立场输出事实、标准与观点，提升品牌信誉' },
  { id: 'traffic', title: '官网专题引流', desc: '结合节点实用指南，自然引导潜在用户访问官网' },
  { id: 'conversion', title: '促成理性试用 / 订阅', desc: '清晰交代能力边界与服务方案，降低决策阻力' },
  { id: 'leads', title: '政企 / 团队合作留资', desc: '面向组织与高意向客户展示案例与官方联系入口' },
];

const BUDGETS: { id: BudgetMode; title: string; cost: string; desc: string }[] = [
  {
    id: 'ultra_low',
    title: '标准高性价比模式',
    cost: '约 ¥0.01 / 套',
    desc: '官方长文 + 本地极简画报 PNG 引擎 + 官方短视频脚本',
  },
  {
    id: 'balanced',
    title: '含 AI 商业配图模式',
    cost: '约 ¥0.25 / 套',
    desc: '在标准模式基础上，支持一键生成极简商业编辑风封面图',
  },
];

export const StepIntake: React.FC<StepIntakeProps> = ({
  value,
  events,
  todayText,
  onChange,
  onRefreshEvents,
  onAnalyze,
  loading,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchedInfo, setFetchedInfo] = useState<FetchedWebsiteSnapshot | null>(null);

  const [addingEvent, setAddingEvent] = useState(false);
  const [customEvTitle, setCustomEvTitle] = useState('');
  const [customEvDate, setCustomEvDate] = useState('');
  const [customEvHint, setCustomEvHint] = useState('');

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
      const nextName = snap.productName || value.productName;
      const nextDesc = snap.productDescription || value.productDescription;
      onChange({
        ...value,
        websiteUrl: snap.url,
        productName: nextName,
        productDescription: nextDesc,
      });
      onRefreshEvents(`${nextName} ${nextDesc}`);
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
    setFetchError(null);
    setFetchedInfo(null);
    onChange({
      ...value,
      ...s.input,
    });
    onRefreshEvents(`${s.input.productName} ${s.input.productDescription}`);
  };

  const confirmCustomEvent = () => {
    if (!customEvTitle.trim()) return;
    const custom: RealWorldEvent = {
      id: `custom-${Date.now()}`,
      title: customEvTitle.trim(),
      shortLabel: customEvTitle.trim().slice(0, 14),
      dateText: customEvDate.trim() || todayText,
      timingBadge: customEvDate.trim() ? `节点 · ${customEvDate.trim()}` : '自定义现实节点',
      category: '自定义事件',
      angleHint: customEvHint.trim() || '结合这一现实事件与产品核心能力，以官方口吻输出克制专业的宣传内容',
      isCustom: true,
    };
    onChange({ ...value, realWorldEvent: custom });
    setCustomEvTitle('');
    setCustomEvDate('');
    setCustomEvHint('');
    setAddingEvent(false);
  };

  const canSubmit = value.productDescription.trim().length >= 8 && !loading;

  return (
    <div className="space-y-5">
      {/* 顶部通栏：现实事件日历雷达（Linear Studio 核心区） */}
      <section className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#09090B]">
              <Calendar className="h-4 w-4 text-[#1D4ED8]" />
              现实事件日历雷达
            </span>
            <span className="rounded-md bg-[#F1F3F7] px-2 py-0.5 font-mono text-[11px] font-medium text-[#52525B]">
              {todayText}
            </span>
            <span className="text-xs text-[#71717A]">
              选择即将发生的真实社会 / 行业节点，以品牌官方身份踩准节奏发声
            </span>
          </div>

          <div className="flex items-center gap-2">
            {value.realWorldEvent && (
              <button
                type="button"
                onClick={() => onChange({ ...value, realWorldEvent: null })}
                className="rounded-md border border-[#E4E4E7] px-2.5 py-1 text-xs text-[#71717A] transition hover:bg-[#F4F5F7] hover:text-[#09090B]"
              >
                暂不绑定节点
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddingEvent((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#09090B] transition hover:bg-[#F4F5F7]"
            >
              <Plus className="h-3.5 w-3.5" />
              自定义现实事件
            </button>
          </div>
        </div>

        {/* 自定义现实事件内联展开栏 */}
        {addingEvent && (
          <div className="mb-3.5 rounded-lg border border-[#D4D4D8] bg-[#FAFAFB] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#09090B]">添加自定义现实事件 / 品牌关键日程</span>
              <button
                type="button"
                onClick={() => setAddingEvent(false)}
                className="text-[#71717A] hover:text-[#09090B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={customEvTitle}
                onChange={(e) => setCustomEvTitle(e.target.value)}
                placeholder="事件名称，如：12月19日考研初试 / 品牌 2.0 发布"
                className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none sm:col-span-2"
              />
              <input
                type="text"
                value={customEvDate}
                onChange={(e) => setCustomEvDate(e.target.value)}
                placeholder="时间点，如：12月19日（选填）"
                className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
              />
            </div>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={customEvHint}
                onChange={(e) => setCustomEvHint(e.target.value)}
                placeholder="结合方向（选填）：例如聚焦考前 14 天冲刺期资料整理与开题衔接"
                className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
              />
              <button
                type="button"
                onClick={confirmCustomEvent}
                className="rounded-lg bg-[#09090B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
              >
                应用该节点
              </button>
            </div>
          </div>
        )}

        {/* 若当前选中了自定义事件，单独展示已选状态条 */}
        {value.realWorldEvent?.isCustom && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-[#09090B] bg-[#FAFAFB] px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                已选自定义节点
              </span>
              <span className="font-bold text-[#09090B]">{value.realWorldEvent.title}</span>
              <span className="font-mono text-[#1D4ED8]">{value.realWorldEvent.timingBadge}</span>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...value, realWorldEvent: null })}
              className="text-[#71717A] hover:text-[#09090B]"
            >
              移除
            </button>
          </div>
        )}

        {/* 系统推算的真实倒计时事件卡片（3列紧凑网格） */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {events.slice(0, 6).map((ev) => {
            const active = value.realWorldEvent?.id === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onChange({ ...value, realWorldEvent: active ? null : ev })}
                className={`group rounded-lg border p-3 text-left transition ${
                  active
                    ? 'border-[#09090B] bg-white ring-1 ring-[#09090B]'
                    : 'border-[#E6E8EC] bg-[#FAFAFB] hover:border-[#A1A1AA] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-[#1D4ED8]">{ev.timingBadge}</span>
                  <div className="flex items-center gap-1.5">
                    {ev.matched && (
                      <span className="rounded bg-[#E8EFFD] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                        行业匹配
                      </span>
                    )}
                    <span className="text-[#71717A]">{ev.category}</span>
                  </div>
                </div>
                <div className="mt-1.5 flex items-start justify-between gap-2">
                  <span className="text-[13px] font-bold leading-snug text-[#09090B]">{ev.title}</span>
                  {active && (
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#09090B] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                {ev.angleHint && (
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#71717A]">{ev.angleHint}</p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 下方主工作区：左 8 栏品牌官网与事实输入 + 右 4 栏示例与目标设置 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFF0F3] px-5 py-3.5">
              <div>
                <h1 className="text-sm font-bold text-[#09090B]">品牌官网来源与产品事实</h1>
                <p className="text-xs text-[#71717A]">输入官网一键同步最新功能与定位，或直接粘贴官方产品文档</p>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#52525B]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                SSRF 防护已启用
              </span>
            </div>

            <div className="space-y-4 p-5">
              {/* 官网抓取输入行 */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#27272A]">品牌官网地址</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]" />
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
                      placeholder="输入官网域名，如 igaoda.cn 或 https://yourbrand.com"
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white py-2 pr-3 pl-8 text-xs text-[#09090B] placeholder:text-[#A1A1AA] transition focus:border-[#09090B] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={fetchingUrl || !(value.websiteUrl || '').trim()}
                    onClick={handleFetchWebsite}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-[#FAFAFB] px-3.5 py-2 text-xs font-semibold text-[#09090B] transition hover:border-[#09090B] hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {fetchingUrl ? (
                      <>
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#A1A1AA] border-t-[#09090B]" />
                        同步中...
                      </>
                    ) : (
                      '同步官网内容'
                    )}
                  </button>
                </div>

                {fetchError && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{fetchError}</span>
                  </div>
                )}

                {fetchedInfo && !fetchError && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] px-3 py-2 text-xs text-[#3F3F46]">
                    <span>
                      {fetchedInfo.isSpaHint
                        ? `已提取基础信息（${fetchedInfo.charCount} 字），目标站为前端动态渲染页，建议在下方补充 2 句核心事实`
                        : `同步完成：已提取 ${fetchedInfo.headings.length} 条标题，共 ${fetchedInfo.charCount} 字`}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A]">#{fetchedInfo.contentHash}</span>
                  </div>
                )}
              </div>

              {/* 品牌名 & 受众 */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#27272A]">品牌 / 产品名称</label>
                  <input
                    type="text"
                    value={value.productName}
                    onChange={(e) => onChange({ ...value, productName: e.target.value })}
                    placeholder="例如：稿达、轻记..."
                    className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#09090B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#27272A]">
                    目标受众 <span className="font-normal text-[#A1A1AA]">（选填）</span>
                  </label>
                  <input
                    type="text"
                    value={value.targetAudience}
                    onChange={(e) => onChange({ ...value, targetAudience: e.target.value })}
                    placeholder="例如：高校研究生、政企文稿团队..."
                    className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#09090B] focus:outline-none"
                  />
                </div>
              </div>

              {/* 产品事实正文 */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#27272A]">
                    产品核心事实 / 官网介绍 <span className="text-[#1D4ED8]">*</span>
                  </label>
                  <span className="font-mono text-[11px] text-[#A1A1AA]">{value.productDescription.length} 字</span>
                </div>
                <textarea
                  rows={6}
                  value={value.productDescription}
                  onChange={(e) => onChange({ ...value, productDescription: e.target.value })}
                  placeholder="粘贴产品真实功能、交付标准、适用场景或更新日志。AI 将严格基于这些事实，结合上方现实时间节点撰写品牌官方宣发内容..."
                  className="w-full resize-y rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#09090B] focus:outline-none"
                />
              </div>

              {/* 产品实拍 / 界面截图 */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#27272A]">
                    产品界面截图 / 实拍素材 <span className="font-normal text-[#A1A1AA]">（选填，最多 3 张）</span>
                  </label>
                  <span className="text-[11px] text-[#71717A]">将同步用于官方画报封面与发布短片</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {value.images.map((img) => (
                    <div
                      key={img.id}
                      className="group relative h-20 w-20 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F5F7]"
                    >
                      <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(img.id)}
                        className="absolute top-1 right-1 rounded bg-black/75 p-1 text-white opacity-0 transition group-hover:opacity-100"
                        title="移除图片"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {value.images.length < 3 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-20 w-32 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#D4D4D8] bg-[#FAFAFB] text-[#71717A] transition hover:border-[#09090B] hover:text-[#09090B]"
                    >
                      <Upload className="h-4 w-4" />
                      <span className="text-[11px] font-medium">上传产品素材</span>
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

              {/* 底部主行动栏 */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFF0F3] pt-4">
                <div className="text-xs text-[#71717A]">
                  {value.realWorldEvent ? (
                    <span>
                      当前绑定节点：<strong className="text-[#09090B]">{value.realWorldEvent.shortLabel}</strong>（
                      <span className="font-mono text-[#1D4ED8]">{value.realWorldEvent.timingBadge}</span>）
                    </span>
                  ) : (
                    <span>未绑定特定节点（将按常规官方专栏视角生成）</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={onAnalyze}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#09090B] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-[#D4D4D8]"
                >
                  {loading ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      正在策划品牌官方节点选题...
                    </>
                  ) : (
                    <>
                      第一步：策划 5 个官方节点选题
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧栏：示例品牌 + 传播目标 + 成本策略 */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#09090B]">快速载入示例品牌</h2>
              <span className="font-mono text-[10px] text-[#A1A1AA]">PRESETS</span>
            </div>
            <div className="space-y-2">
              {SAMPLE_PRODUCTS.map((sample, idx) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => applySample(idx)}
                  className="w-full rounded-lg border border-[#E6E8EC] bg-[#FAFAFB] p-3 text-left transition hover:border-[#09090B] hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#09090B]">{sample.label}</span>
                    <span className="shrink-0 rounded border border-[#E4E4E7] bg-white px-1.5 py-0.5 text-[10px] text-[#71717A]">
                      {sample.tag}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#71717A]">
                    {sample.input.productDescription}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
            <h2 className="mb-2.5 text-xs font-bold text-[#09090B]">本次官方传播目标</h2>
            <div className="space-y-1.5">
              {GOALS.map((g) => {
                const active = value.goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChange({ ...value, goal: g.id })}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                      active
                        ? 'border-[#09090B] bg-[#FAFAFB]'
                        : 'border-[#EFF0F3] bg-white hover:border-[#D4D4D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#09090B]">{g.title}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[#09090B]" />}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717A]">{g.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
            <h2 className="mb-2.5 text-xs font-bold text-[#09090B]">算力与配图策略</h2>
            <div className="space-y-1.5">
              {BUDGETS.map((b) => {
                const active = value.budgetMode === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChange({ ...value, budgetMode: b.id })}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                      active
                        ? 'border-[#09090B] bg-[#FAFAFB]'
                        : 'border-[#EFF0F3] bg-white hover:border-[#D4D4D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#09090B]">{b.title}</span>
                      <span className="font-mono text-[11px] text-[#52525B]">{b.cost}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717A]">{b.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
