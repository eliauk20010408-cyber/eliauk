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
  BookmarkPlus,
} from 'lucide-react';
import {
  FetchedWebsiteSnapshot,
  ProductInput,
  PromoGoal,
  RealWorldEvent,
  UploadedImage,
} from '../types';
import { SAMPLE_PRODUCTS } from '../data/presets';
import { apiFetch } from '../utils/api';

interface StepIntakeProps {
  value: ProductInput;
  events: RealWorldEvent[];
  todayText: string;
  onChange: (next: ProductInput) => void;
  onRefreshEvents: (queryText: string) => void;
  onSaveAsBrand: () => Promise<void>;
  savingBrand: boolean;
  brandSavedFeedback: boolean;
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
  onSaveAsBrand,
  savingBrand,
  brandSavedFeedback,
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
      const resp = await apiFetch('/api/fetch-url', {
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
      {/* 极简标题区（借鉴 igaoda.cn：衬线大标题 + 零蓝字 + 克制留白） */}
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#e4e6ec] bg-white px-3 py-1 text-[12px] text-[#5e6473]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#111318]" />
          <span>品牌官方节点宣发</span>
          <span className="text-[#d5d8e0]">|</span>
          <span className="text-[#111318] tabular-nums">{todayText}</span>
        </div>
        <h1 className="font-display text-[32px] font-medium leading-[1.28] text-[#111318] sm:text-[36px]">
          踩准现实节点，以官方身份发声
        </h1>
      </div>

      {/* 唯一视觉中心：Command Box 聚焦工作盒 */}
      <div className="command-box rounded-2xl">
        {/* 顶部官网快捷同步条 */}
        <div className="flex items-center gap-2.5 border-b border-[#e4e6ec] px-4 py-3">
          <Globe className="h-4 w-4 shrink-0 text-[#7d8394]" />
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
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#111318] placeholder:text-[#7d8394] focus:outline-none"
          />
          {fetchedHash && (
            <span className="hidden text-[12px] text-[#0d7654] tabular-nums sm:inline">已同步 #{fetchedHash.slice(0, 6)}</span>
          )}
          <button
            type="button"
            disabled={fetchingUrl || !(value.websiteUrl || '').trim()}
            onClick={handleFetchWebsite}
            className="shrink-0 rounded-lg border border-[#e4e6ec] bg-[#f4f5f7] px-3 py-1.5 text-[12.5px] font-medium text-[#111318] transition hover:bg-[#eaecef] disabled:opacity-40"
          >
            {fetchingUrl ? '同步中…' : '抓取官网'}
          </button>
        </div>

        {fetchError && (
          <div className="flex items-center gap-2 border-b border-red-100 bg-red-50/70 px-4 py-2 text-xs text-[#c92a3e]">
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
            className="w-full resize-none bg-transparent text-[14px] leading-[1.7] text-[#111318] placeholder:text-[#7d8394] focus:outline-none"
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

        {/* 极简一行现实事件胶囊（统一 UI 字体，全部冷灰墨黑，彻底去除蓝色跳字） */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#e4e6ec] px-4 py-2.5">
          <span className="mr-1 text-[12px] text-[#7d8394]">节点</span>

          {value.realWorldEvent?.isCustom && (
            <button
              type="button"
              onClick={() => onChange({ ...value, realWorldEvent: null })}
              className="inline-flex items-center gap-1 rounded-full bg-[#111318] px-2.5 py-1 text-[12px] font-medium text-white"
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] transition ${
                  active
                    ? 'bg-[#111318] font-medium text-white'
                    : 'border border-[#e4e6ec] bg-[#f3f5f8] text-[#414654] hover:border-[#bfc5d2] hover:text-[#111318]'
                }`}
              >
                <span>{ev.shortLabel}</span>
                {typeof ev.daysUntil === 'number' && ev.daysUntil >= 0 && ev.daysUntil <= 45 && (
                  <span
                    className={`text-[11px] tabular-nums ${active ? 'text-white/75' : 'text-[#7d8394]'}`}
                  >
                    剩{ev.daysUntil}天
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAddingEvent((v) => !v)}
            className="inline-flex items-center gap-0.5 rounded-full border border-dashed border-[#bfc5d2] px-2.5 py-1 text-[12px] text-[#5e6473] transition hover:border-[#111318] hover:text-[#111318]"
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

        {/* 底部操作栏（统一 igaoda.cn 托盘质感 #f4f5f7 + 墨黑主按钮） */}
        <div className="flex items-center justify-between rounded-b-2xl border-t border-[#e4e6ec] bg-[#f8f9fb] px-3.5 py-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[#5e6473] transition hover:bg-[#eaecef] hover:text-[#111318]"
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] transition ${
                showAdvanced
                  ? 'bg-[#eaecef] font-medium text-[#111318]'
                  : 'text-[#5e6473] hover:bg-[#eaecef] hover:text-[#111318]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>选项</span>
            </button>
            <button
              type="button"
              disabled={savingBrand || !value.productDescription.trim()}
              onClick={onSaveAsBrand}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[#5e6473] transition hover:bg-[#eaecef] hover:text-[#111318] disabled:opacity-40"
              title="将当前产品保存到品牌托管库"
            >
              {brandSavedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0d7654]" />
                  <span className="text-[#0d7654]">已托管</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>{savingBrand ? '保存中…' : '保存托管'}</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={onAnalyze}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111318] px-4 py-2 text-[13.5px] font-medium text-white transition hover:bg-[#2a2e38] disabled:cursor-not-allowed disabled:opacity-35"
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

      {/* 下方一行极轻示例切换 */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[13px] text-[#5e6473]">
        <span>示例</span>
        {SAMPLE_PRODUCTS.map((s, idx) => {
          const isCurrent = value.productName === s.input.productName;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => applySample(idx)}
              className={`rounded-full px-3 py-1 text-[13px] transition ${
                isCurrent
                  ? 'border border-[#e4e6ec] bg-white font-medium text-[#111318]'
                  : 'hover:bg-white hover:text-[#111318]'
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
