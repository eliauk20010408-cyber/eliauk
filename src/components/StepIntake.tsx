import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Globe,
  ImagePlus,
  Plus,
  SlidersHorizontal,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';
import {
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

const GOAL_CHIPS: { id: PromoGoal; label: string }[] = [
  { id: 'authority', label: '品牌信任' },
  { id: 'traffic', label: '官网引流' },
  { id: 'conversion', label: '理性转化' },
  { id: 'leads', label: '团队留资' },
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
  const [fetchedHash, setFetchedHash] = useState<string | null>(null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [customEvTitle, setCustomEvTitle] = useState('');
  const [customEvDate, setCustomEvDate] = useState('');

  const handleFetchWebsite = async () => {
    const rawUrl = (value.websiteUrl || '').trim();
    if (!rawUrl || fetchingUrl) return;
    setFetchingUrl(true);
    setFetchError(null);
    setFetchedHash(null);

    try {
      const resp = await fetch('/api/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || `抓取失败（${resp.status}）`);

      const snap: FetchedWebsiteSnapshot = data.snapshot;
      setFetchedHash(snap.contentHash);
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
      setFetchError(err instanceof Error ? err.message : '抓取失败');
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = 3 - value.images.length;
    Array.from(files)
      .slice(0, Math.max(0, remaining))
      .forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const newImg: UploadedImage = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: file.type,
            dataUrl,
            base64: dataUrl.split(',')[1] || '',
          };
          onChange({ ...value, images: [...value.images, newImg].slice(0, 3) });
        };
        reader.readAsDataURL(file);
      });
  };

  const applySample = (idx: number) => {
    const s = SAMPLE_PRODUCTS[idx];
    setFetchError(null);
    setFetchedHash(null);
    onChange({ ...value, ...s.input });
    onRefreshEvents(`${s.input.productName} ${s.input.productDescription}`);
  };

  const confirmCustomEvent = () => {
    if (!customEvTitle.trim()) return;
    const custom: RealWorldEvent = {
      id: `custom-${Date.now()}`,
      title: customEvTitle.trim(),
      shortLabel: customEvTitle.trim().slice(0, 14),
      dateText: customEvDate.trim() || todayText,
      timingBadge: customEvDate.trim() || '自定义节点',
      category: '自定义',
      angleHint: '结合该现实事件，以品牌官方口吻输出克制专业的宣传内容',
      isCustom: true,
    };
    onChange({ ...value, realWorldEvent: custom });
    setCustomEvTitle('');
    setCustomEvDate('');
    setAddingEvent(false);
  };

  const canSubmit = value.productDescription.trim().length >= 8 && !loading;

  return (
    <div className="mx-auto flex w-full max-w-[740px] flex-1 flex-col justify-center py-8 sm:py-14">
      {/* 极简标题区（大呼吸感，只有 1 句核心标语） */}
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#475569] shadow-2xs ring-1 ring-black/[0.06]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
          <span>品牌官方节点宣发</span>
          <span className="text-[#CBD5E1]">|</span>
          <span className="font-mono text-[#0A0A0C]">{todayText}</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[#0A0A0C] sm:text-[36px]">
          踩准现实节点，以官方身份发声
        </h1>
      </div>

      {/* 唯一视觉中心：Command Box 聚焦工作盒 */}
      <div className="command-box rounded-2xl transition-shadow duration-200">
        {/* 顶部官网快捷同步条 */}
        <div className="flex items-center gap-2 border-b border-black/[0.06] px-4 py-3">
          <Globe className="h-4 w-4 shrink-0 text-[#94A3B8]" />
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
            placeholder="输入产品官网（如 igaoda.cn）"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#0A0A0C] placeholder:text-[#94A3B8] focus:outline-none"
          />
          {fetchedHash && (
            <span className="hidden font-mono text-[11px] text-emerald-600 sm:inline">已同步 #{fetchedHash.slice(0, 6)}</span>
          )}
          <button
            type="button"
            disabled={fetchingUrl || !(value.websiteUrl || '').trim()}
            onClick={handleFetchWebsite}
            className="shrink-0 rounded-lg bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#E2E8F0] disabled:opacity-40"
          >
            {fetchingUrl ? '同步中…' : '抓取官网'}
          </button>
        </div>

        {fetchError && (
          <div className="flex items-center gap-2 border-b border-red-100 bg-red-50/70 px-4 py-2 text-xs text-red-600">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{fetchError}</span>
          </div>
        )}

        {/* 主文本区（干净无干扰） */}
        <div className="px-4 pt-3.5 pb-2">
          <textarea
            rows={4}
            value={value.productDescription}
            onChange={(e) => onChange({ ...value, productDescription: e.target.value })}
            placeholder="输入产品核心事实，或点击上方「抓取官网」自动填充…"
            className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />

          {/* 已上传素材极简缩略图 */}
          {value.images.length > 0 && (
            <div className="mt-2 flex items-center gap-2 pb-1">
              {value.images.map((img) => (
                <div
                  key={img.id}
                  className="group relative h-11 w-11 overflow-hidden rounded-lg ring-1 ring-black/[0.08]"
                >
                  <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...value, images: value.images.filter((i) => i.id !== img.id) })
                    }
                    className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 极简一行现实事件胶囊 */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-black/[0.05] px-4 py-2.5">
          <span className="mr-1 text-[11px] font-medium text-[#94A3B8]">节点</span>

          {value.realWorldEvent?.isCustom && (
            <button
              type="button"
              onClick={() => onChange({ ...value, realWorldEvent: null })}
              className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0C] px-2.5 py-1 text-[11px] font-medium text-white"
            >
              <span>{value.realWorldEvent.shortLabel}</span>
              <X className="h-3 w-3 opacity-70" />
            </button>
          )}

          {events.slice(0, 4).map((ev) => {
            const active = value.realWorldEvent?.id === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onChange({ ...value, realWorldEvent: active ? null : ev })}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#0A0A0C] text-white'
                    : 'bg-[#F1F5F9]/80 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
                }`}
              >
                <span>{ev.shortLabel}</span>
                {typeof ev.daysUntil === 'number' && ev.daysUntil >= 0 && ev.daysUntil <= 45 && (
                  <span
                    className={`font-mono text-[10px] ${active ? 'text-[#93C5FD]' : 'text-[#2563EB]'}`}
                  >
                    T-{ev.daysUntil}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAddingEvent((v) => !v)}
            className="inline-flex items-center gap-0.5 rounded-full border border-dashed border-[#CBD5E1] px-2.5 py-1 text-[11px] font-medium text-[#64748B] transition hover:border-[#0A0A0C] hover:text-[#0A0A0C]"
          >
            <Plus className="h-3 w-3" />
            <span>自定义</span>
          </button>
        </div>

        {/* 自定义节点轻量输入行 */}
        {addingEvent && (
          <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.05] bg-[#F8FAFC] px-4 py-2.5">
            <input
              type="text"
              value={customEvTitle}
              onChange={(e) => setCustomEvTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmCustomEvent()}
              placeholder="输入现实事件，如：12.19 考研初试 / 新品发布会"
              className="min-w-[200px] flex-1 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-xs focus:border-[#0A0A0C] focus:outline-none"
              autoFocus
            />
            <input
              type="text"
              value={customEvDate}
              onChange={(e) => setCustomEvDate(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmCustomEvent()}
              placeholder="日期（选填）"
              className="w-28 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-xs focus:border-[#0A0A0C] focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmCustomEvent}
              className="rounded-lg bg-[#0A0A0C] px-3 py-1.5 text-xs font-semibold text-white"
            >
              确定
            </button>
          </div>
        )}

        {/* 可折叠高级选项（默认隐藏，保持界面呼吸感） */}
        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 border-t border-black/[0.05] bg-[#F8FAFC] px-4 py-3 sm:grid-cols-2">
            <input
              type="text"
              value={value.productName}
              onChange={(e) => onChange({ ...value, productName: e.target.value })}
              placeholder="品牌名称"
              className="rounded-lg border border-black/[0.08] bg-white px-3 py-1.5 text-xs focus:border-[#0A0A0C] focus:outline-none"
            />
            <input
              type="text"
              value={value.targetAudience}
              onChange={(e) => onChange({ ...value, targetAudience: e.target.value })}
              placeholder="目标受众（选填）"
              className="rounded-lg border border-black/[0.08] bg-white px-3 py-1.5 text-xs focus:border-[#0A0A0C] focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
              <span className="mr-1 text-[11px] text-[#64748B]">目标</span>
              {GOAL_CHIPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChange({ ...value, goal: g.id })}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    value.goal === g.id
                      ? 'bg-[#0A0A0C] text-white'
                      : 'bg-white text-[#475569] ring-1 ring-black/[0.08] hover:text-[#0A0A0C]'
                  }`}
                >
                  {value.goal === g.id && <Check className="h-3 w-3" />}
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 底部操作栏（图标按钮 + 唯一墨黑行动按钮） */}
        <div className="flex items-center justify-between border-t border-black/[0.05] px-3.5 py-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[#64748B] transition hover:bg-black/[0.04] hover:text-[#0A0A0C]"
              title="上传产品实拍或界面截图"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>配图{value.images.length > 0 ? ` (${value.images.length})` : ''}</span>
            </button>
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
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition ${
                showAdvanced
                  ? 'bg-black/[0.06] font-medium text-[#0A0A0C]'
                  : 'text-[#64748B] hover:bg-black/[0.04] hover:text-[#0A0A0C]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>选项</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={onAnalyze}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A0A0C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {loading ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>策划中…</span>
              </>
            ) : (
              <>
                <span>策划官方选题</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* 下方一行极轻示例切换（彻底替代右侧卡片墙） */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#64748B]">
        <span>示例</span>
        {SAMPLE_PRODUCTS.map((s, idx) => {
          const isCurrent = value.productName === s.input.productName;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => applySample(idx)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                isCurrent
                  ? 'bg-white font-semibold text-[#0A0A0C] shadow-2xs ring-1 ring-black/[0.09]'
                  : 'hover:bg-white/70 hover:text-[#0A0A0C]'
              }`}
            >
              {s.input.productName}
            </button>
          );
        })}
      </div>
    </div>
  );
};
