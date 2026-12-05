import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  Image as ImageIcon,
  FileText,
  Film,
  Globe,
  Clock,
  Wand2,
  Calendar,
} from 'lucide-react';
import {
  AppleVideoBlueprint,
  AssetTabKey,
  CardTheme,
  GeneratedAssets,
  RealWorldEvent,
  UsageMetrics,
} from '../types';
import { CARD_THEMES, exportXhsCardPng } from '../utils/cardCanvas';
import { AppleVideoStudio } from './AppleVideoStudio';

interface StepAssetsProps {
  productName: string;
  websiteUrl?: string;
  realWorldEvent: RealWorldEvent | null;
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
}

export const StepAssets: React.FC<StepAssetsProps> = ({
  productName,
  websiteUrl,
  realWorldEvent,
  assets,
  fallbackAppleVideo,
  uploadedImages,
  aiGeneratedImage,
  onGenerateAiImage,
  generatingImage,
  lastUsage,
  onBackToAngles,
  onRegenerate,
  regenerating,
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

  // 官方画报状态
  const [selectedTitleIdx, setSelectedTitleIdx] = useState(0);
  const [xhsBody, setXhsBody] = useState(assets.xiaohongshu?.body || '');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [cardTheme, setCardTheme] = useState<CardTheme>('swiss_light');
  const [useHeroImg, setUseHeroImg] = useState(true);

  // 官方短视频状态
  const [selectedHookIdx, setSelectedHookIdx] = useState(0);

  useEffect(() => {
    setXhsBody(assets.xiaohongshu?.body || '');
    setSelectedTitleIdx(0);
    setActiveSlideIdx(0);
    setSelectedHookIdx(0);
  }, [assets]);

  const heroImageUrl = useHeroImg ? aiGeneratedImage || uploadedHeroImage || null : null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const article = assets.websiteArticle;
  const xhs = assets.xiaohongshu;
  const dy = assets.douyin;
  const currentSlide = xhs?.slides?.[activeSlideIdx];
  const activePalette = CARD_THEMES[cardTheme].palette;
  const eventBadge = realWorldEvent ? `${realWorldEvent.shortLabel}` : undefined;

  const buildArticleMarkdown = () => {
    if (!article) return '';
    return [
      `> ${article.kicker}${realWorldEvent ? ` · ${realWorldEvent.timingBadge}` : ''}`,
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

  const handleDownloadCurrentSlide = async () => {
    if (!xhs || !currentSlide) return;
    const slideToRender =
      activeSlideIdx === 0 && xhs.titles[selectedTitleIdx]
        ? { ...currentSlide, headline: currentSlide.headline || xhs.titles[selectedTitleIdx].title }
        : currentSlide;

    await exportXhsCardPng({
      slide: slideToRender,
      theme: cardTheme,
      productName,
      eventBadge,
      pageIndex: activeSlideIdx,
      totalPages: xhs.slides.length,
      heroImageUrl,
    });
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

  const handleExportDouyinCsv = () => {
    if (!dy) return;
    const headers = ['镜头号', '时间段', '实拍/录屏画面', '官方口播词', '极简字幕', '声音建议'];
    const rows = dy.scenes.map((s) => [
      `镜${s.sceneNo}`,
      s.timeRange,
      s.visual,
      s.voiceover,
      s.onScreenText,
      s.audioTip,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(productName || 'official').replace(/[\\/:*?"<>|]/g, '')}-官方短视频分镜.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDouyinMd = () => {
    if (!dy) return;
    const md = `# ${productName || '品牌'} · 官方短视频发布脚本\n\n## 发布标题\n${dy.videoTitle}\n${dy.hashtags.join(' ')}\n\n## 开篇切入备选\n${dy.hooks
      .map((h, i) => `${i + 1}. **${h.hook}**\n   - 画面：${h.visualTip}\n   - 逻辑：${h.reason}`)
      .join('\n')}\n\n## 完整官方口播稿（约 ${dy.estimatedSeconds} 秒）\n${dy.fullVoiceover}\n\n## 分镜表\n| 镜头 | 时间 | 画面建议 | 官方口播 | 字幕 | 音效 |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n${dy.scenes
      .map(
        (s) =>
          `| 镜${s.sceneNo} | ${s.timeRange} | ${s.visual} | ${s.voiceover} | ${s.onScreenText} | ${s.audioTip} |`
      )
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
    <div className="space-y-5 pb-16">
      {/* 顶部发布摘要栏 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">
                STEP 03 · 官方发布包已就绪
              </span>
              {realWorldEvent && (
                <span className="inline-flex items-center gap-1 rounded bg-[#E8EFFD] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                  <Calendar className="h-3 w-3" />
                  {realWorldEvent.shortLabel} · {realWorldEvent.timingBadge}
                </span>
              )}
              {lastUsage && (
                <span className="rounded bg-[#F4F5F7] px-2 py-0.5 font-mono text-[11px] text-[#52525B]">
                  {lastUsage.isDemo
                    ? '演示预览 · ¥0.00'
                    : `${lastUsage.inputTokens + lastUsage.outputTokens} tokens · ¥${lastUsage.estimatedCostRmb.toFixed(4)}`}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F46]">{assets.strategyNote}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToAngles}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#52525B] transition hover:border-[#09090B] hover:text-[#09090B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              调整选题
            </button>
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#27272A] disabled:bg-[#A1A1AA]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              重新撰写一版
            </button>
          </div>
        </div>

        {/* 渠道分段切换器 */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#EFF0F3] pt-3.5">
          {article && (
            <button
              type="button"
              onClick={() => setActiveTab('website')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'website'
                  ? 'bg-[#09090B] text-white'
                  : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              官网动态 / 公众号官方稿
            </button>
          )}
          {xhs && (
            <button
              type="button"
              onClick={() => setActiveTab('xiaohongshu')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'xiaohongshu'
                  ? 'bg-[#09090B] text-white'
                  : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              官方图文画报（1080×1440 PNG）
            </button>
          )}
          {dy && (
            <button
              type="button"
              onClick={() => setActiveTab('douyin')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'douyin'
                  ? 'bg-[#09090B] text-white'
                  : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              官方视频号 / 抖音脚本
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('apple_video')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'apple_video'
                ? 'bg-[#09090B] text-white'
                : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#09090B]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Apple 风官方发布短片（MP4）
          </button>
        </div>
      </div>

      {/* ================= TAB 1：官网动态 / 公众号官方发布稿 ================= */}
      {activeTab === 'website' && article && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <article className="rounded-xl border border-[#E6E8EC] bg-white p-6 sm:p-8 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFF0F3] pb-3.5 font-mono text-[11px] text-[#71717A]">
              <span>{article.kicker}</span>
              <span>{websiteUrl ? websiteUrl.replace(/^https?:\/\//, '') : `${productName || 'BRAND'} OFFICIAL`}</span>
            </div>

            <h1 className="mt-5 text-2xl font-bold leading-snug tracking-tight text-[#09090B]">
              {article.title}
            </h1>
            <p className="mt-3 border-l-2 border-[#09090B] bg-[#FAFAFB] px-4 py-3 text-xs leading-relaxed text-[#3F3F46]">
              {article.subtitle}
            </p>

            <div className="mt-6 space-y-5">
              {article.sections.map((sec, idx) => (
                <section key={idx}>
                  <h2 className="text-sm font-bold text-[#09090B]">{sec.heading}</h2>
                  <p className="mt-2 text-[13px] leading-[1.85] text-[#3F3F46]">{sec.content}</p>
                </section>
              ))}
            </div>

            <div className="mt-7 rounded-lg border border-[#E6E8EC] bg-[#FAFAFB] p-4 text-xs leading-relaxed text-[#27272A]">
              <span className="font-semibold text-[#09090B]">官方落版引导：</span>
              {article.closingCta}
            </div>
          </article>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
              <h3 className="text-xs font-bold text-[#09090B]">一键发布与导出</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">
                可直接粘贴至客户官网新闻动态（CMS）、微信公众号后台、Notion 公开页或知乎机构号。
              </p>
              <div className="mt-3.5 space-y-2">
                <button
                  type="button"
                  onClick={() => copyText('article-md', buildArticleMarkdown())}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#09090B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
                >
                  {copiedKey === 'article-md' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'article-md' ? '已复制 Markdown 全文' : '复制 Markdown 全文'}
                </button>
                <button
                  type="button"
                  onClick={handleExportArticleMd}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#09090B] transition hover:bg-[#F4F5F7]"
                >
                  <Download className="h-3.5 w-3.5" />
                  导出 .md 稿件文件
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
              <h3 className="text-xs font-bold text-[#09090B]">节点发布信息</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#52525B]">{article.eventTieIn}</p>
              {article.seoKeywords?.length > 0 && (
                <div className="mt-3 border-t border-[#EFF0F3] pt-3">
                  <div className="mb-1.5 text-[11px] font-semibold text-[#71717A]">建议官网 SEO / 标签词</div>
                  <div className="flex flex-wrap gap-1.5">
                    {article.seoKeywords.map((kw, i) => (
                      <span
                        key={i}
                        className="rounded border border-[#E4E4E7] bg-[#FAFAFB] px-2 py-0.5 text-[11px] text-[#3F3F46]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ================= TAB 2：官方图文画报（1080×1440 PNG） ================= */}
      {activeTab === 'xiaohongshu' && xhs && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* 左侧：极简 3:4 官方画报预览与下载 */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#09090B]">官方 3:4 极简画报（1080×1440）</h3>
                <button
                  type="button"
                  onClick={handleDownloadAllSlides}
                  className="inline-flex items-center gap-1 rounded-md bg-[#09090B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
                >
                  <Download className="h-3 w-3" />
                  导出全部 {xhs.slides.length} 页 PNG
                </button>
              </div>

              {/* 4 套高级极简画报配色 */}
              <div className="mb-3 grid grid-cols-4 gap-1.5">
                {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCardTheme(t)}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                      cardTheme === t
                        ? 'border-[#09090B] bg-[#09090B] text-white'
                        : 'border-[#E4E4E7] bg-[#FAFAFB] text-[#52525B] hover:border-[#A1A1AA]'
                    }`}
                  >
                    {CARD_THEMES[t].name}
                  </button>
                ))}
              </div>

              {/* 实时 3:4 画报预览 */}
              {currentSlide && (
                <div
                  className="relative mx-auto flex aspect-[3/4] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-lg border p-5 transition"
                  style={{
                    backgroundColor: activePalette.bg,
                    borderColor: activePalette.border,
                    color: activePalette.textPrimary,
                  }}
                >
                  <div>
                    <div
                      className="flex items-center justify-between border-b pb-2.5 text-[10px]"
                      style={{ borderColor: activePalette.border }}
                    >
                      <span className="font-semibold">{productName || 'BRAND'} · 官方发布</span>
                      <span className="font-mono" style={{ color: activePalette.textMuted }}>
                        {eventBadge ? `${eventBadge} | ` : ''}0{activeSlideIdx + 1}/0{xhs.slides.length}
                      </span>
                    </div>

                    <div
                      className="mt-4 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: activePalette.accent }}
                    >
                      {currentSlide.kicker}
                    </div>
                    <h4 className="mt-1.5 text-lg font-bold leading-snug">{currentSlide.headline}</h4>
                    <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: activePalette.textSecondary }}>
                      {currentSlide.subline}
                    </p>

                    <div className="my-3 h-0.5 w-8" style={{ backgroundColor: activePalette.border }} />

                    {currentSlide.pageType === 'cover' && heroImageUrl && (
                      <div
                        className="mb-3 h-28 w-full overflow-hidden rounded-md border"
                        style={{ borderColor: activePalette.border }}
                      >
                        <img src={heroImageUrl} alt="封面实景" className="h-full w-full object-cover" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {currentSlide.bullets.slice(0, 3).map((b, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 rounded-md border px-2.5 py-2 text-[11px] leading-snug"
                          style={{
                            backgroundColor: activePalette.surface,
                            borderColor: activePalette.border,
                          }}
                        >
                          <span className="font-mono font-bold" style={{ color: activePalette.accent }}>
                            0{i + 1}
                          </span>
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between border-t pt-2.5 text-[10px]"
                    style={{ borderColor: activePalette.border, color: activePalette.textMuted }}
                  >
                    <span>{currentSlide.footerNote}</span>
                    <span className="font-semibold" style={{ color: activePalette.textPrimary }}>
                      {productName || 'FlowPilot'}
                    </span>
                  </div>
                </div>
              )}

              {/* 页码切换 + 单页导出 */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1">
                  {xhs.slides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlideIdx(idx)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                        activeSlideIdx === idx
                          ? 'border-[#09090B] bg-[#09090B] text-white'
                          : 'border-[#E4E4E7] bg-white text-[#52525B]'
                      }`}
                    >
                      P{idx + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCurrentSlide}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-[#F4F5F7]"
                >
                  <Download className="h-3 w-3" />
                  仅导出当前页
                </button>
              </div>

              {/* 封面图开关 & AI 商业摄影生图 */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFF0F3] pt-3">
                <label className="flex items-center gap-1.5 text-[11px] text-[#52525B]">
                  <input
                    type="checkbox"
                    checked={useHeroImg}
                    onChange={(e) => setUseHeroImg(e.target.checked)}
                    className="accent-[#09090B]"
                  />
                  封面嵌入实拍 / AI 商业配图
                </label>
                <button
                  type="button"
                  disabled={generatingImage}
                  onClick={() => onGenerateAiImage(xhs.imagePrompt)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] bg-[#FAFAFB] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:border-[#09090B] disabled:opacity-50"
                >
                  <Wand2 className="h-3 w-3" />
                  {generatingImage ? '生成配图中...' : 'AI 生成封面配图'}
                </button>
              </div>
            </div>
          </div>

          {/* 右侧：官方图文标题、正文与合规自查 */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#09090B]">官方图文备选标题</h3>
                <button
                  type="button"
                  onClick={() => copyText('xhs-title', xhs.titles[selectedTitleIdx]?.title || '')}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] px-2.5 py-1 text-[11px] font-medium text-[#3F3F46] hover:border-[#09090B]"
                >
                  {copiedKey === 'xhs-title' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'xhs-title' ? '已复制' : '复制所选标题'}
                </button>
              </div>
              <div className="space-y-2">
                {xhs.titles.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedTitleIdx(idx)}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      selectedTitleIdx === idx
                        ? 'border-[#09090B] bg-[#FAFAFB]'
                        : 'border-[#EFF0F3] bg-white hover:border-[#D4D4D8]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#09090B]">{t.title}</div>
                    <div className="mt-1 text-[11px] text-[#71717A]">{t.reason}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#09090B]">官方账号正文（可直接微调）</h3>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'xhs-all',
                      `${xhs.titles[selectedTitleIdx]?.title || ''}\n\n${xhsBody}\n\n${xhs.hashtags.join(' ')}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#09090B] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
                >
                  {copiedKey === 'xhs-all' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'xhs-all' ? '已复制全文' : '复制标题 + 正文 + 标签'}
                </button>
              </div>
              <textarea
                rows={11}
                value={xhsBody}
                onChange={(e) => setXhsBody(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] p-3.5 text-xs leading-[1.85] text-[#18181B] focus:border-[#09090B] focus:bg-white focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {xhs.hashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded border border-[#E4E4E7] bg-[#FAFAFB] px-2 py-0.5 text-[11px] text-[#3F3F46]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {xhs.complianceTips?.length > 0 && (
              <div className="rounded-xl border border-[#E6E8EC] bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#09090B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  发布前事实与合规自查
                </div>
                <ul className="mt-2 space-y-1 text-xs text-[#52525B]">
                  {xhs.complianceTips.map((tip, idx) => (
                    <li key={idx}>• {tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3：官方短视频脚本（视频号 / 抖音 / B站） ================= */}
      {activeTab === 'douyin' && dy && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 左 7 栏：开篇切入 + 官方口播稿 */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#09090B]">官方开篇切入备选</h3>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A]">
                    <Clock className="h-3 w-3" />约 {dy.estimatedSeconds}s
                  </span>
                </div>
                <div className="space-y-2">
                  {dy.hooks.map((h, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedHookIdx(idx)}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        selectedHookIdx === idx
                          ? 'border-[#09090B] bg-[#FAFAFB]'
                          : 'border-[#EFF0F3] bg-white hover:border-[#D4D4D8]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#09090B]">{h.hook}</div>
                      <div className="mt-1 text-[11px] text-[#71717A]">画面：{h.visualTip}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#09090B]">完整官方口播稿</h3>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText('dy-vo', dy.fullVoiceover)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-[#F4F5F7]"
                    >
                      {copiedKey === 'dy-vo' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === 'dy-vo' ? '已复制' : '复制口播稿'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText('dy-sub', dy.jianyingText)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#09090B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
                    >
                      {copiedKey === 'dy-sub' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === 'dy-sub' ? '已复制字幕' : '复制分段字幕'}
                    </button>
                  </div>
                </div>
                <p className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3.5 text-xs leading-[1.85] text-[#27272A]">
                  {dy.fullVoiceover}
                </p>
              </div>
            </div>

            {/* 右 5 栏：发布标题 + 官方置顶公告 + 官方 FAQ */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#09090B]">视频发布标题与标签</h3>
                  <button
                    type="button"
                    onClick={() => copyText('dy-title', `${dy.videoTitle}\n${dy.hashtags.join(' ')}`)}
                    className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
                  >
                    {copiedKey === 'dy-title' ? '已复制' : '复制'}
                  </button>
                </div>
                <div className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3 text-xs font-semibold text-[#09090B]">
                  {dy.videoTitle}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {dy.hashtags.map((tag, i) => (
                    <span
                      key={i}
                      className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[11px] text-[#52525B]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#09090B]">官方置顶说明（非水军话术）</h3>
                  <button
                    type="button"
                    onClick={() => copyText('dy-pin', dy.pinnedComment)}
                    className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
                  >
                    {copiedKey === 'dy-pin' ? '已复制' : '复制'}
                  </button>
                </div>
                <p className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] p-3 text-xs leading-relaxed text-[#3F3F46]">
                  {dy.pinnedComment}
                </p>

                {dy.replyScripts?.length > 0 && (
                  <div className="mt-4 border-t border-[#EFF0F3] pt-3">
                    <h4 className="mb-2 text-[11px] font-bold text-[#71717A]">官方公开 FAQ 答疑参考</h4>
                    <div className="space-y-2">
                      {dy.replyScripts.map((r, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-[#EFF0F3] bg-[#FAFAFB] px-3 py-2 text-xs leading-relaxed text-[#3F3F46]"
                        >
                          {r}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 完整分镜拍摄表 */}
          <div className="rounded-xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#09090B]">官方短视频分镜拍摄表</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportDouyinCsv}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-[#F4F5F7]"
                >
                  <Download className="h-3 w-3" />
                  导出 CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportDouyinMd}
                  className="inline-flex items-center gap-1 rounded-md bg-[#09090B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
                >
                  <Download className="h-3 w-3" />
                  导出 Markdown
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6E8EC] bg-[#FAFAFB] text-[11px] text-[#71717A]">
                    <th className="px-3 py-2.5 font-semibold">镜头</th>
                    <th className="px-3 py-2.5 font-semibold">时间</th>
                    <th className="px-3 py-2.5 font-semibold">实拍 / 官网录屏画面</th>
                    <th className="px-3 py-2.5 font-semibold">官方口播台词</th>
                    <th className="px-3 py-2.5 font-semibold">极简字幕</th>
                    <th className="px-3 py-2.5 font-semibold">声音建议</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF0F3] text-[#27272A]">
                  {dy.scenes.map((s) => (
                    <tr key={s.sceneNo} className="hover:bg-[#FAFAFB]">
                      <td className="px-3 py-3 font-mono font-semibold text-[#09090B]">0{s.sceneNo}</td>
                      <td className="px-3 py-3 font-mono text-[11px] text-[#71717A]">{s.timeRange}</td>
                      <td className="px-3 py-3 leading-relaxed">{s.visual}</td>
                      <td className="px-3 py-3 leading-relaxed font-medium">{s.voiceover}</td>
                      <td className="px-3 py-3 font-medium text-[#1D4ED8]">{s.onScreenText}</td>
                      <td className="px-3 py-3 text-[#71717A]">{s.audioTip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4：Apple 风官方发布短片 ================= */}
      {activeTab === 'apple_video' && (
        <AppleVideoStudio
          productName={productName}
          initialBlueprint={assets.appleVideo || fallbackAppleVideo}
          availableImages={availableVideoImages}
        />
      )}
    </div>
  );
};
