import React, { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Sparkles,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  Image as ImageIcon,
  FileText,
  Film,
  MessageCircle,
  Clock,
  Wand2,
} from 'lucide-react';
import {
  AppleVideoBlueprint,
  AssetTabKey,
  CardTheme,
  GeneratedAssets,
  UsageMetrics,
} from '../types';
import { CARD_THEMES, exportXhsCardPng } from '../utils/cardCanvas';
import { AppleVideoStudio } from './AppleVideoStudio';

interface StepAssetsProps {
  productName: string;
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
  const initialTab: AssetTabKey = assets.xiaohongshu ? 'xiaohongshu' : 'douyin';
  const [activeTab, setActiveTab] = useState<AssetTabKey>(initialTab);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const uploadedHeroImage = uploadedImages[0] || null;
  const availableVideoImages = [
    ...(aiGeneratedImage ? [aiGeneratedImage] : []),
    ...uploadedImages,
  ];

  // 小红书交互状态
  const [selectedTitleIdx, setSelectedTitleIdx] = useState(0);
  const [xhsBody, setXhsBody] = useState(assets.xiaohongshu?.body || '');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [cardTheme, setCardTheme] = useState<CardTheme>('editorial');
  const [useHeroImg, setUseHeroImg] = useState(true);

  // 抖音交互状态
  const [selectedHookIdx, setSelectedHookIdx] = useState(0);

  const heroImageUrl = useHeroImg ? aiGeneratedImage || uploadedHeroImage || null : null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // 忽略剪贴板权限异常
    }
  };

  const xhs = assets.xiaohongshu;
  const dy = assets.douyin;

  const currentSlide = xhs?.slides?.[activeSlideIdx];
  const activePalette = CARD_THEMES[cardTheme].palette;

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
        pageIndex: i,
        totalPages: xhs.slides.length,
        heroImageUrl: i === 0 ? heroImageUrl : null,
      });
      await new Promise((r) => setTimeout(r, 250));
    }
  };

  const handleExportDouyinCsv = () => {
    if (!dy) return;
    const headers = ['镜头号', '时间段', '画面/拍摄建议', '口播台词', '屏幕花字', '音效/BGM提示'];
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
    a.download = `${(productName || 'douyin').replace(/[\\/:*?"<>|]/g, '')}-抖音分镜脚本.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDouyinMd = () => {
    if (!dy) return;
    const md = `# ${productName || '产品'} · 抖音短视频推广脚本\n\n## 发布标题\n${dy.videoTitle}\n${dy.hashtags.join(' ')}\n\n## 黄金前 3 秒钩子备选\n${dy.hooks
      .map((h, i) => `${i + 1}. **${h.hook}**\n   - 画面：${h.visualTip}\n   - 逻辑：${h.reason}`)
      .join('\n')}\n\n## 完整口播稿（约 ${dy.estimatedSeconds} 秒）\n${dy.fullVoiceover}\n\n## 分镜脚本表\n| 镜头 | 时间 | 画面建议 | 口播台词 | 屏幕花字 | 音效/BGM |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n${dy.scenes
      .map(
        (s) =>
          `| 镜${s.sceneNo} | ${s.timeRange} | ${s.visual} | ${s.voiceover} | ${s.onScreenText} | ${s.audioTip} |`
      )
      .join('\n')}\n\n## 置顶评论引流话术\n${dy.pinnedComment}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(productName || 'douyin').replace(/[\\/:*?"<>|]/g, '')}-抖音脚本.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 顶部策略总结 & 成本透明度条 */}
      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600">
                <Sparkles className="h-3.5 w-3.5" />
                STEP 3 · 推广物料已就绪
              </span>
              {lastUsage && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {lastUsage.isDemo
                    ? '演示模式 · 0 成本预览'
                    : `本次消耗 ${lastUsage.inputTokens + lastUsage.outputTokens} tokens · 约 ¥${lastUsage.estimatedCostRmb.toFixed(4)}`}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm font-medium text-stone-700">{assets.strategyNote}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToAngles}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              重选宣传点
            </button>
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:bg-stone-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              换一版文案
            </button>
          </div>
        </div>
      </div>

      {/* 平台切换标签 */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
        {xhs && (
          <button
            type="button"
            onClick={() => setActiveTab('xiaohongshu')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'xiaohongshu'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100'
            }`}
          >
            📕 小红书爆款图文包
          </button>
        )}
        {dy && (
          <button
            type="button"
            onClick={() => setActiveTab('douyin')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'douyin'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100'
            }`}
          >
            🎵 抖音短视频 & 剪映脚本包
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('apple_video')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeTab === 'apple_video'
              ? 'bg-stone-950 text-amber-300 shadow-xs ring-2 ring-amber-400/50'
              : 'bg-white text-stone-700 hover:bg-stone-100'
          }`}
        >
          🎬 苹果风发布会视频
          <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-stone-950">
            MP4
          </span>
        </button>
      </div>

      {/* ================= 小红书工作台 ================= */}
      {activeTab === 'xiaohongshu' && xhs && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 左侧：标题 + 正文 + 标签 + 合规提示 */}
          <div className="space-y-5 lg:col-span-7">
            {/* 备选爆款标题 */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-stone-900">高点击标题备选（点选切换）</h3>
                <button
                  type="button"
                  onClick={() => copyText('xhs-title', xhs.titles[selectedTitleIdx]?.title || '')}
                  className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200"
                >
                  {copiedKey === 'xhs-title' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  复制标题
                </button>
              </div>
              <div className="space-y-2.5">
                {xhs.titles.map((t, idx) => {
                  const active = idx === selectedTitleIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedTitleIdx(idx)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-rose-500 bg-rose-50/50 ring-2 ring-rose-100'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="text-sm font-bold text-stone-900">{t.title}</div>
                      <div className="mt-1 text-xs text-stone-500">💡 {t.reason}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 正文编辑器 */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-stone-900">种草正文（支持直接编辑）</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'xhs-full',
                        `${xhs.titles[selectedTitleIdx]?.title || ''}\n\n${xhsBody}\n\n${xhs.hashtags.join(' ')}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    {copiedKey === 'xhs-full' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'xhs-full' ? '已复制完整笔记' : '一键复制标题+正文+标签'}
                  </button>
                </div>
              </div>

              <textarea
                rows={12}
                value={xhsBody}
                onChange={(e) => setXhsBody(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/40 p-4 text-sm leading-7 text-stone-800 focus:border-rose-500 focus:bg-white focus:outline-none"
              />

              {/* 话题标签 */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-500">推荐流量标签</span>
                  <button
                    type="button"
                    onClick={() => copyText('xhs-tags', xhs.hashtags.join(' '))}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    {copiedKey === 'xhs-tags' ? '已复制标签' : '复制全部标签'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {xhs.hashtags.map((tag, i) => (
                    <span
                      key={i}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 防限流合规自检 */}
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                小红书防限流 & 转化自检提示
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-emerald-950/80">
                {xhs.complianceTips.map((tip, i) => (
                  <li key={i}>• {tip}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 右侧：小红书 3:4 卡片实时预览与导出（零成本高清出图） */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">小红书 3:4 高清图文卡片</h3>
                  <p className="text-xs text-stone-500">本地排版渲染 · 0 额外费用 · 直接发图</p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadAllSlides}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-stone-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  打包下载全套 {xhs.slides.length} 张
                </button>
              </div>

              {/* 风格切换 */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCardTheme(t)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      cardTheme === t
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {CARD_THEMES[t].name}
                  </button>
                ))}
              </div>

              {/* 卡片分页按钮 */}
              <div className="mt-3 flex gap-1.5">
                {xhs.slides.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                      activeSlideIdx === idx
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    P{idx + 1} {s.pageType === 'cover' ? '封面' : s.pageType === 'pain' ? '痛点' : s.pageType === 'value' ? '亮点' : '引导'}
                  </button>
                ))}
              </div>

              {/* 实时 3:4 视觉预览框 */}
              {currentSlide && (
                <div
                  className="mx-auto mt-4 flex aspect-[3/4] w-full max-w-[380px] flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-inner transition-all"
                  style={{
                    background: `linear-gradient(160deg, ${activePalette.bgTop}, ${activePalette.bgBottom})`,
                    borderColor: activePalette.border,
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span style={{ color: cardTheme === 'bold_red' ? '#FFFFFF' : activePalette.textSecondary }}>
                      {productName || '爆点工坊推荐'}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor:
                          cardTheme === 'bold_red' ? 'rgba(255,255,255,0.22)' : activePalette.accentSoft,
                        color: cardTheme === 'bold_red' ? '#FFFFFF' : activePalette.badgeText,
                      }}
                    >
                      {activeSlideIdx + 1} / {xhs.slides.length}
                    </span>
                  </div>

                  {/* 内层卡片 */}
                  <div
                    className="my-3 flex flex-1 flex-col justify-between rounded-2xl border p-5 shadow-md"
                    style={{
                      backgroundColor: activePalette.cardBg,
                      borderColor: activePalette.border,
                    }}
                  >
                    <div>
                      <span
                        className="inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold"
                        style={{
                          backgroundColor: activePalette.accentSoft,
                          color: cardTheme === 'dark_contrast' ? '#FDE68A' : activePalette.accent,
                        }}
                      >
                        {currentSlide.kicker}
                      </span>

                      <h4
                        className="mt-3 text-xl font-black leading-snug tracking-tight"
                        style={{ color: activePalette.textPrimary }}
                      >
                        {currentSlide.headline}
                      </h4>

                      <p
                        className="mt-2 text-xs leading-relaxed"
                        style={{ color: activePalette.textSecondary }}
                      >
                        {currentSlide.subline}
                      </p>

                      {currentSlide.pageType === 'cover' && heroImageUrl && (
                        <div className="mt-3.5 h-36 w-full overflow-hidden rounded-xl border border-stone-200/70">
                          <img src={heroImageUrl} alt="产品封面图" className="h-full w-full object-cover" />
                        </div>
                      )}

                      <div className="mt-3.5 space-y-2">
                        {currentSlide.pageType === 'cover' && heroImageUrl ? (
                          <div className="flex flex-wrap gap-1.5">
                            {currentSlide.bullets.slice(0, 3).map((b, i) => (
                              <span
                                key={i}
                                className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                                style={{
                                  backgroundColor: activePalette.accentSoft,
                                  color: cardTheme === 'dark_contrast' ? '#FDE68A' : activePalette.accent,
                                }}
                              >
                                ✦ {b}
                              </span>
                            ))}
                          </div>
                        ) : (
                          currentSlide.bullets.map((b, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 rounded-xl p-2.5 text-xs font-semibold leading-snug"
                              style={{
                                backgroundColor: cardTheme === 'dark_contrast' ? '#18181B' : '#F8FAFC',
                                color: activePalette.textPrimary,
                              }}
                            >
                              <span
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                                style={{ backgroundColor: activePalette.accent }}
                              >
                                {i + 1}
                              </span>
                              <span>{b}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div
                      className="mt-4 border-t pt-2.5 text-[11px] font-bold"
                      style={{ borderColor: activePalette.border, color: activePalette.accent }}
                    >
                      {currentSlide.footerNote}
                    </div>
                  </div>

                  <div
                    className="text-[10px]"
                    style={{
                      color: cardTheme === 'bold_red' ? 'rgba(255,255,255,0.85)' : activePalette.textSecondary,
                    }}
                  >
                    1080×1440 小红书高清规格 · 可直接下载发布
                  </div>
                </div>
              )}

              {/* 单张下载 & AI 生图增强区 */}
              <div className="mt-4 space-y-3">
                <button
                  type="button"
                  onClick={handleDownloadCurrentSlide}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 py-2.5 text-xs font-bold text-stone-800 transition hover:bg-stone-100"
                >
                  <Download className="h-4 w-4" />
                  下载当前 P{activeSlideIdx + 1} 高清图 (PNG)
                </button>

                {/* 可选 AI 配图调用 */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                      <ImageIcon className="h-4 w-4 text-rose-500" />
                      封面视觉图（可选 AI 增强）
                    </div>
                    {(uploadedHeroImage || aiGeneratedImage) && (
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-stone-600">
                        <input
                          type="checkbox"
                          checked={useHeroImg}
                          onChange={(e) => setUseHeroImg(e.target.checked)}
                          className="accent-rose-600"
                        />
                        嵌入封面
                      </label>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-stone-500">
                    配图提示词：{xhs.imagePrompt}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={generatingImage}
                      onClick={() => onGenerateAiImage(xhs.imagePrompt)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:bg-stone-300"
                    >
                      <Wand2 className={`h-3.5 w-3.5 ${generatingImage ? 'animate-spin' : ''}`} />
                      {generatingImage ? '正在调用 Gemini 生成配图...' : '用 Gemini 生图（约 ¥0.22/张）'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText('img-prompt', xhs.imagePrompt)}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                      title="复制提示词去其他工具生成"
                    >
                      {copiedKey === 'img-prompt' ? '已复制' : '复制词'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 抖音工作台 ================= */}
      {activeTab === 'douyin' && dy && (
        <div className="space-y-6">
          {/* 第一行：黄金前3秒钩子 + 剪映一键图文成片 */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 黄金前 3 秒钩子 */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Film className="h-4 w-4 text-rose-500" />
                  黄金前 3 秒开头钩子（决定完播率）
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                  <Clock className="h-3 w-3" />
                  全片约 {dy.estimatedSeconds} 秒
                </span>
              </div>

              <div className="space-y-3">
                {dy.hooks.map((h, idx) => {
                  const active = idx === selectedHookIdx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedHookIdx(idx)}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        active
                          ? 'border-stone-900 bg-stone-50 ring-2 ring-stone-200'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold text-stone-900">「{h.hook}」</p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyText(`hook-${idx}`, h.hook);
                          }}
                          className="shrink-0 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-stone-600 shadow-2xs hover:bg-stone-100"
                        >
                          {copiedKey === `hook-${idx}` ? '已复制' : '复制'}
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-stone-600">
                        <strong className="text-stone-700">配画面：</strong>
                        {h.visualTip}
                      </p>
                      <p className="mt-1 text-xs text-emerald-700">
                        <strong>留人逻辑：</strong>
                        {h.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 剪映一键成片 + 完整口播稿 */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-2xl border border-stone-900 bg-stone-900 p-5 text-white shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-bold">零成本快出片</span>
                    <h3 className="mt-1.5 text-sm font-bold">剪映「图文成片」一键粘贴稿</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('jianying', dy.jianyingText)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-stone-900 hover:bg-stone-100"
                  >
                    {copiedKey === 'jianying' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'jianying' ? '已复制' : '一键复制'}
                  </button>
                </div>
                <p className="mt-2 text-xs text-stone-400">
                  打开剪映 → 选择「图文成片」→ 直接粘贴下面纯文本，1 分钟即可自动配音、配字幕生成可发布视频。
                </p>
                <pre className="mt-3 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white/10 p-3.5 font-sans text-xs leading-relaxed text-stone-100">
                  {dy.jianyingText}
                </pre>
              </div>

              {/* 发布标题与置顶引流 */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <MessageCircle className="h-4 w-4 text-rose-500" />
                    发布标题 & 评论区引流话术
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      copyText('dy-meta', `${dy.videoTitle}\n${dy.hashtags.join(' ')}\n\n置顶评论：\n${dy.pinnedComment}`)
                    }
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    {copiedKey === 'dy-meta' ? '已复制' : '复制标题与置顶'}
                  </button>
                </div>

                <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs">
                  <div className="font-bold text-stone-900">{dy.videoTitle}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {dy.hashtags.map((h, i) => (
                      <span key={i} className="font-semibold text-rose-600">
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 text-xs leading-relaxed text-amber-950">
                  <span className="font-bold">📌 置顶评论引流：</span>
                  {dy.pinnedComment}
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-stone-600">
                  {dy.replyScripts.map((r, i) => (
                    <div key={i} className="rounded-lg bg-stone-50 px-3 py-2">
                      {r}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 第二行：专业分镜脚本表 */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <FileText className="h-4 w-4 text-stone-700" />
                  拍摄 / 剪辑分镜脚本表
                </h3>
                <p className="mt-0.5 text-xs text-stone-500">直接发给剪辑师或照着逐镜拍，不卡壳</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyText('dy-vo', dy.fullVoiceover)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  {copiedKey === 'dy-vo' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  复制完整口播稿
                </button>
                <button
                  type="button"
                  onClick={handleExportDouyinCsv}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  导出表格 (CSV)
                </button>
                <button
                  type="button"
                  onClick={handleExportDouyinMd}
                  className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  导出脚本 (MD)
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-stone-600">
                    <th className="w-16 rounded-tl-xl px-3 py-3 font-bold">镜头</th>
                    <th className="w-28 px-3 py-3 font-bold">时间</th>
                    <th className="w-56 px-3 py-3 font-bold">画面 / 拍摄建议</th>
                    <th className="min-w-[220px] px-3 py-3 font-bold">口播台词</th>
                    <th className="w-40 px-3 py-3 font-bold">屏幕大字花字</th>
                    <th className="w-44 rounded-tr-xl px-3 py-3 font-bold">音效 / 节奏</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dy.scenes.map((scene) => (
                    <tr key={scene.sceneNo} className="align-top transition hover:bg-stone-50/70">
                      <td className="px-3 py-3.5 font-extrabold text-stone-900">镜 {scene.sceneNo}</td>
                      <td className="px-3 py-3.5 font-mono text-[11px] text-stone-500">{scene.timeRange}</td>
                      <td className="px-3 py-3.5 leading-relaxed text-stone-700">{scene.visual}</td>
                      <td className="px-3 py-3.5 font-medium leading-relaxed text-stone-900">{scene.voiceover}</td>
                      <td className="px-3 py-3.5">
                        <span className="inline-block rounded-md bg-rose-50 px-2 py-1 font-bold text-rose-700">
                          {scene.onScreenText}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 leading-relaxed text-stone-500">{scene.audioTip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= 苹果风发布会视频工作台 ================= */}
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
