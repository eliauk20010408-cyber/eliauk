import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  ArrowLeft,
  Image as ImageIcon,
  FileText,
  Film,
  Globe,
  Wand2,
  BookmarkCheck,
} from 'lucide-react';
import {
  AppleVideoBlueprint,
  AssetTabKey,
  CardTheme,
  GeneratedAssets,
  RealWorldEvent,
  SellingAngle,
  UsageMetrics,
} from '../types';
import { CARD_THEMES, exportXhsCardPng } from '../utils/cardCanvas';
import { DynamicVideoStudio } from './DynamicVideoStudio';

interface StepAssetsProps {
  productName: string;
  websiteUrl?: string;
  productDescription: string;
  realWorldEvent: RealWorldEvent | null;
  selectedAngles: SellingAngle[];
  apiKey?: string;
  textModel?: string;
  assets: GeneratedAssets;
  fallbackAppleVideo: AppleVideoBlueprint;
  uploadedImages: string[];
  aiGeneratedImage?: string | null;
  onGenerateAiImage: (prompt: string) => void;
  generatingImage: boolean;
  lastUsage: UsageMetrics | null;
  onBackToAngles: () => void;
  onRegenerate: () => void;
  regenerating: boolean;
  onArchivePush: () => Promise<void>;
  archiving: boolean;
  archivedScore: number | null;
}

const THEME_SWATCH: Record<CardTheme, string> = {
  swiss_light: '#FFFFFF',
  linear_slate: '#CBD5E1',
  obsidian_dark: '#0A0A0C',
  warm_paper: '#E7DFD1',
};

export const StepAssets: React.FC<StepAssetsProps> = ({
  productName,
  websiteUrl,
  productDescription,
  realWorldEvent,
  selectedAngles,
  apiKey,
  textModel,
  assets,
  uploadedImages,
  aiGeneratedImage,
  onGenerateAiImage,
  generatingImage,
  onBackToAngles,
  onRegenerate,
  regenerating,
  onArchivePush,
  archiving,
  archivedScore,
}) => {
  const initialTab: AssetTabKey = assets.websiteArticle
    ? 'website'
    : assets.xiaohongshu
      ? 'xiaohongshu'
      : 'douyin';
  const [activeTab, setActiveTab] = useState<AssetTabKey>(initialTab);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const uploadedHeroImage = uploadedImages[0] || null;
  const availableVideoImages = [
    ...(aiGeneratedImage ? [aiGeneratedImage] : []),
    ...uploadedImages,
  ];

  const [selectedTitleIdx, setSelectedTitleIdx] = useState(0);
  const [xhsBody, setXhsBody] = useState(assets.xiaohongshu?.body || '');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [cardTheme, setCardTheme] = useState<CardTheme>('obsidian_dark');
  const [useHeroImg, setUseHeroImg] = useState(true);

  useEffect(() => {
    setXhsBody(assets.xiaohongshu?.body || '');
    setSelectedTitleIdx(0);
    setActiveSlideIdx(0);
  }, [assets]);

  const heroImageUrl = useHeroImg ? aiGeneratedImage || uploadedHeroImage || null : null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  };

  const article = assets.websiteArticle;
  const xhs = assets.xiaohongshu;
  const dy = assets.douyin;
  const currentSlide = xhs?.slides?.[activeSlideIdx];
  const activePalette = CARD_THEMES[cardTheme].palette;
  const eventBadge = realWorldEvent ? realWorldEvent.shortLabel : undefined;
  const displayHost = (websiteUrl || `${productName || 'brand'}.com`).replace(/^https?:\/\//, '').replace(/\/$/, '');

  const buildArticleMarkdown = () => {
    if (!article) return '';
    return [
      `> ${article.kicker}`,
      '',
      `# ${article.title}`,
      '',
      article.subtitle,
      '',
      ...article.sections.flatMap((s) => [`## ${s.heading}`, '', s.content, '']),
      '---',
      '',
      article.closingCta,
    ].join('\n');
  };

  const handleExportArticleMd = () => {
    if (!article) return;
    const blob = new Blob([buildArticleMarkdown()], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(productName || 'official').replace(/[\\/:*?"<>|]/g, '')}-官方发布稿.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllSlides = async () => {
    if (!xhs) return;
    for (let i = 0; i < xhs.slides.length; i++) {
      await exportXhsCardPng({
        slide: xhs.slides[i],
        theme: cardTheme,
        productName,
        eventBadge,
        pageIndex: i,
        totalPages: xhs.slides.length,
        heroImageUrl: i === 0 ? heroImageUrl : null,
      });
      await new Promise((r) => setTimeout(r, 250));
    }
  };

  const handleExportDouyinMd = () => {
    if (!dy) return;
    const md = `# ${productName || '品牌'} · 官方短视频脚本\n\n## 标题\n${dy.videoTitle}\n${dy.hashtags.join(' ')}\n\n## 官方口播（约 ${dy.estimatedSeconds}s）\n${dy.fullVoiceover}\n\n## 分镜\n${dy.scenes
      .map((s) => `- **${s.timeRange}**｜画面：${s.visual}｜口播：${s.voiceover}｜字幕：${s.onScreenText}`)
      .join('\n')}\n\n## 官方置顶说明\n${dy.pinnedComment}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(productName || 'official').replace(/[\\/:*?"<>|]/g, '')}-官方短视频脚本.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-[1000px] pt-2 pb-16">
      {/* 极简居中工具栏：返回 + 分段切换 + 刷新 */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToAngles}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#475569] shadow-2xs ring-1 ring-black/[0.07] transition hover:text-[#0A0A0C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          选题
        </button>

        <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-2xs ring-1 ring-black/[0.07]">
          {article && (
            <button
              type="button"
              onClick={() => setActiveTab('website')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeTab === 'website' ? 'bg-[#0A0A0C] text-white' : 'text-[#64748B] hover:text-[#0A0A0C]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              官网专栏
            </button>
          )}
          {xhs && (
            <button
              type="button"
              onClick={() => setActiveTab('xiaohongshu')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeTab === 'xiaohongshu' ? 'bg-[#0A0A0C] text-white' : 'text-[#64748B] hover:text-[#0A0A0C]'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              官方画报
            </button>
          )}
          {dy && (
            <button
              type="button"
              onClick={() => setActiveTab('douyin')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeTab === 'douyin' ? 'bg-[#0A0A0C] text-white' : 'text-[#64748B] hover:text-[#0A0A0C]'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              短视频
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('apple_video')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'apple_video' ? 'bg-[#0A0A0C] text-white' : 'text-[#64748B] hover:text-[#0A0A0C]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            发布短片
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={archiving || archivedScore !== null}
            onClick={onArchivePush}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              archivedScore !== null
                ? 'border border-[#c9e6d9] bg-[#eef7f3] text-[#0d7654]'
                : 'bg-[#111318] text-white hover:bg-[#2a2e38] disabled:opacity-40'
            }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            {archivedScore !== null
              ? `已入库 · ${archivedScore}分`
              : archiving
                ? '归档中…'
                : '归档入库'}
          </button>

          <button
            type="button"
            disabled={regenerating}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e6ec] bg-white px-3 py-1.5 text-xs font-medium text-[#414654] transition hover:border-[#bfc5d2] hover:text-[#111318] disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            换一版
          </button>
        </div>
      </div>

      {/* ================= TAB 1：官网模拟窗口预览（画廊级呈现，彻底告别 Word 感） ================= */}
      {activeTab === 'website' && article && (
        <div className="command-box mx-auto max-w-[820px] overflow-hidden rounded-2xl">
          {/* 模拟极简品牌官网浏览器顶栏 */}
          <div className="flex items-center justify-between border-b border-[#e4e6ec] bg-[#f4f5f7] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#d5d8e0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#d5d8e0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#d5d8e0]" />
            </div>
            <div className="rounded-md border border-[#e4e6ec] bg-white px-3 py-0.5 text-[12px] text-[#5e6473]">
              https://{displayHost}/news
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText('art-md', buildArticleMarkdown())}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-[#414654] transition hover:bg-[#eaecef] hover:text-[#111318]"
              >
                {copiedKey === 'art-md' ? <Check className="h-3 w-3 text-[#0d7654]" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'art-md' ? '已复制' : '复制'}
              </button>
              <button
                type="button"
                onClick={handleExportArticleMd}
                className="inline-flex items-center gap-1 rounded-md bg-[#111318] px-2.5 py-1 text-[12px] font-medium text-white transition hover:bg-[#2a2e38]"
              >
                <Download className="h-3 w-3" />
                导出
              </button>
            </div>
          </div>

          {/* 精装文章排版画布（支持动态体裁名 + 核心冲击数据/对比亮点卡） */}
          <article className="px-7 py-9 sm:px-14 sm:py-12">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-medium text-[#5e6473]">
              <span>{article.kicker}</span>
              {article.formatName && (
                <span className="rounded-full bg-[#f3f5f8] px-2.5 py-0.5 text-[11.5px] text-[#414654]">
                  {article.formatName}
                </span>
              )}
            </div>
            <h1 className="font-display mt-3 text-[26px] font-medium leading-[1.35] text-[#111318] sm:text-[30px]">
              {article.title}
            </h1>
            <p className="mt-4 text-[14.5px] leading-[1.7] text-[#5e6473]">{article.subtitle}</p>

            {article.highlightBox && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e4e6ec] bg-[#f8f9fb] px-5 py-4">
                <div>
                  <div className="text-[11.5px] text-[#7d8394]">{article.highlightBox.label}</div>
                  <div className="font-display mt-1 text-[22px] font-medium text-[#111318] tabular-nums">
                    {article.highlightBox.value}
                  </div>
                </div>
                <p className="max-w-md text-[13px] leading-relaxed text-[#414654]">
                  {article.highlightBox.detail}
                </p>
              </div>
            )}

            <div className="my-7 h-px bg-[#e4e6ec]" />

            <div className="space-y-6">
              {article.sections.map((sec, idx) => (
                <section key={idx}>
                  <h2 className="text-[16px] font-medium text-[#111318]">{sec.heading}</h2>
                  <p className="mt-2 text-[14.5px] leading-[1.85] text-[#414654]">{sec.content}</p>
                </section>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4e6ec] bg-[#f8f9fb] px-5 py-4">
              <span className="text-[13px] leading-relaxed text-[#414654]">{article.closingCta}</span>
              <span className="text-[12.5px] font-medium text-[#111318]">{displayHost}</span>
            </div>
          </article>
        </div>
      )}

      {/* ================= TAB 2：官方画报画廊展陈 ================= */}
      {activeTab === 'xiaohongshu' && xhs && (
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* 左侧：大画幅艺术画廊 */}
          <div className="flex flex-col items-center lg:col-span-5">
            {currentSlide && (
              <div
                className="relative flex aspect-[3/4] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-2xl p-6 shadow-xl transition-all duration-200"
                style={{
                  backgroundColor: activePalette.bg,
                  color: activePalette.textPrimary,
                  boxShadow: activePalette.isDark
                    ? '0 24px 48px -12px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.08)'
                    : '0 24px 48px -12px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.08)',
                }}
              >
                <div>
                  <div
                    className="flex items-center justify-between border-b pb-3 text-[11px]"
                    style={{ borderColor: activePalette.border }}
                  >
                    <span className="font-medium tracking-wide">{productName || 'OFFICIAL'}</span>
                    <span className="tabular-nums" style={{ color: activePalette.textMuted }}>
                      {eventBadge ? `${eventBadge} · ` : ''}0{activeSlideIdx + 1}/0{xhs.slides.length}
                    </span>
                  </div>

                  <div
                    className="mt-5 text-[11px] font-medium tracking-wide"
                    style={{ color: activePalette.accent }}
                  >
                    {currentSlide.kicker}
                  </div>
                  <h4 className="font-display mt-2 text-[22px] font-medium leading-[1.32]">{currentSlide.headline}</h4>
                  <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: activePalette.textSecondary }}>
                    {currentSlide.subline}
                  </p>

                  {currentSlide.pageType === 'cover' && heroImageUrl && (
                    <div
                      className="mt-4 h-28 w-full overflow-hidden rounded-lg border"
                      style={{ borderColor: activePalette.border }}
                    >
                      <img src={heroImageUrl} alt="配图" className="h-full w-full object-cover" />
                    </div>
                  )}

                  <div className="mt-4 space-y-2">
                    {currentSlide.bullets.slice(0, 3).map((b, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[12px] leading-relaxed"
                        style={{ backgroundColor: activePalette.surface, borderColor: activePalette.border }}
                      >
                        <span className="font-medium tabular-nums" style={{ color: activePalette.accent }}>
                          0{i + 1}
                        </span>
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="flex items-center justify-between border-t pt-3 text-[11px]"
                  style={{ borderColor: activePalette.border, color: activePalette.textMuted }}
                >
                  <span>{currentSlide.footerNote}</span>
                  <span>{displayHost}</span>
                </div>
              </div>
            )}

            {/* 画报下方极简控制条：色点 + 页码 + 导出 */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {/* 4 枚圆形色板 */}
              <div className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 shadow-2xs ring-1 ring-black/[0.07]">
                {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCardTheme(t)}
                    title={CARD_THEMES[t].name}
                    className={`h-5 w-5 rounded-full border transition ${
                      cardTheme === t ? 'scale-110 ring-2 ring-[#0A0A0C] ring-offset-1' : 'border-black/15 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: THEME_SWATCH[t] }}
                  />
                ))}
              </div>

              {/* 页码切换 */}
              <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-2xs ring-1 ring-black/[0.07]">
                {xhs.slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`h-6 w-6 rounded-full font-mono text-[10px] font-semibold transition ${
                      activeSlideIdx === idx ? 'bg-[#0A0A0C] text-white' : 'text-[#64748B] hover:text-[#0A0A0C]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleDownloadAllSlides}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E293B]"
              >
                <Download className="h-3.5 w-3.5" />
                导出 PNG
              </button>
            </div>
          </div>

          {/* 右侧：干净轻盈的配套官方正文卡 */}
          <div className="studio-surface rounded-2xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <div className="flex items-center gap-1.5">
                {xhs.titles.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedTitleIdx(idx)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      selectedTitleIdx === idx
                        ? 'bg-[#0A0A0C] text-white'
                        : 'bg-[#F1F5F9] text-[#64748B] hover:text-[#0A0A0C]'
                    }`}
                  >
                    标题 {idx + 1}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={generatingImage}
                  onClick={() => {
                    setUseHeroImg(true);
                    onGenerateAiImage(xhs.imagePrompt);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-3 py-1 text-[11px] font-medium text-[#334155] transition hover:bg-[#E2E8F0] disabled:opacity-40"
                >
                  <Wand2 className="h-3 w-3" />
                  {generatingImage ? '生图中…' : 'AI 配图'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'xhs-copy',
                      `${xhs.titles[selectedTitleIdx]?.title || ''}\n\n${xhsBody}\n\n${xhs.hashtags.join(' ')}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0C] px-3 py-1 text-[11px] font-semibold text-white"
                >
                  {copiedKey === 'xhs-copy' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'xhs-copy' ? '已复制' : '复制全文'}
                </button>
              </div>
            </div>

            <div className="border-y border-black/[0.06] py-3.5 text-base font-bold text-[#0A0A0C]">
              {xhs.titles[selectedTitleIdx]?.title}
            </div>

            <textarea
              rows={11}
              value={xhsBody}
              onChange={(e) => setXhsBody(e.target.value)}
              className="mt-4 w-full resize-none bg-transparent text-[13.5px] leading-[1.9] text-[#334155] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-black/[0.06] pt-4">
              {xhs.hashtags.map((tag, i) => (
                <span key={i} className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] text-[#475569]">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3：导演时间轴卡片（告别 Excel 大表） ================= */}
      {activeTab === 'douyin' && dy && (
        <div className="space-y-5">
          {/* 顶部口播 + 官方置顶双卡（含本次原创导演拍法标签） */}
          {dy.shootingStyle && (
            <div className="studio-surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-[12.5px]">
              <span className="text-[#5e6473]">
                本次定制拍法：<strong className="font-medium text-[#111318]">{dy.shootingStyle}</strong>
              </span>
              <span className="text-[#7d8394] tabular-nums">全片约 {dy.estimatedSeconds} 秒 · {dy.scenes.length} 镜</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-surface rounded-2xl p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#0A0A0C]">{dy.videoTitle}</span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">{dy.estimatedSeconds}s</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyText('dy-vo', dy.fullVoiceover)}
                    className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[11px] font-medium text-[#334155] hover:bg-[#E2E8F0]"
                  >
                    {copiedKey === 'dy-vo' ? '已复制' : '复制口播'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDouyinMd}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0C] px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    <Download className="h-3 w-3" />
                    导出
                  </button>
                </div>
              </div>
              <p className="mt-4 text-[13.5px] leading-[1.9] text-[#334155]">{dy.fullVoiceover}</p>
            </div>

            <div className="studio-surface rounded-2xl p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#111318]">官方置顶说明</span>
                <button
                  type="button"
                  onClick={() => copyText('dy-pin', dy.pinnedComment)}
                  className="text-[12px] font-medium text-[#414654] hover:text-[#111318] hover:underline"
                >
                  {copiedKey === 'dy-pin' ? '已复制' : '复制'}
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#475569]">{dy.pinnedComment}</p>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-black/[0.06] pt-3.5">
                {dy.hashtags.map((tag, i) => (
                  <span key={i} className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] text-[#475569]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 导演镜头卡片流 */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {dy.scenes.map((s) => (
              <div key={s.sceneNo} className="studio-surface flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-[12px] tabular-nums">
                    <span className="font-medium text-[#111318]">0{s.sceneNo}</span>
                    <span className="text-[#7d8394]">{s.timeRange}</span>
                  </div>
                  <div className="mt-3 rounded-lg bg-[#f3f5f8] px-2.5 py-1.5 text-center text-[12px] font-medium text-[#111318]">
                    {s.onScreenText}
                  </div>
                  <p className="mt-3 text-[12.5px] leading-relaxed text-[#111318]">{s.voiceover}</p>
                </div>
                <p className="mt-3 border-t border-[#e4e6ec] pt-2.5 text-[11.5px] leading-relaxed text-[#5e6473]">
                  {s.visual}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4：AI 动态视觉导演工作室（每次结构与画风都不同） ================= */}
      {activeTab === 'apple_video' && (
        <DynamicVideoStudio
          productName={productName}
          websiteUrl={websiteUrl}
          productDescription={productDescription}
          realWorldEvent={realWorldEvent}
          selectedAngles={selectedAngles}
          availableImages={availableVideoImages}
          apiKey={apiKey}
          textModel={textModel}
        />
      )}
    </div>
  );
};
