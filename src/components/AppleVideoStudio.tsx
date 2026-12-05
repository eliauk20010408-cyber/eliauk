import React, { useEffect, useState } from 'react';
import {
  Film,
  Download,
  Sparkles,
  Mic,
  Palette,
  Play,
  SlidersHorizontal,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AppleAccentTheme,
  AppleVideoBlueprint,
  AppleVoiceStyle,
  RenderedAppleVideo,
} from '../types';

interface AppleVideoStudioProps {
  productName: string;
  initialBlueprint: AppleVideoBlueprint;
  availableImages: string[];
  onRendered?: (video: RenderedAppleVideo) => void;
}

const ACCENTS: { id: AppleAccentTheme; label: string; dot: string }[] = [
  { id: 'amber', label: '琥珀金（经典科技）', dot: 'bg-amber-400' },
  { id: 'sky', label: '极光蓝（软件效率）', dot: 'bg-sky-400' },
  { id: 'rose', label: '玫瑰红（潮流消费）', dot: 'bg-rose-400' },
];

export const AppleVideoStudio: React.FC<AppleVideoStudioProps> = ({
  productName,
  initialBlueprint,
  availableImages,
  onRendered,
}) => {
  const [bp, setBp] = useState<AppleVideoBlueprint>(initialBlueprint);
  const [voiceStyle, setVoiceStyle] = useState<AppleVoiceStyle>('male');
  const [accentTheme, setAccentTheme] = useState<AppleAccentTheme>('amber');
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [video, setVideo] = useState<RenderedAppleVideo | null>(null);
  const [showSample, setShowSample] = useState(false);

  // 当用户切换了宣传主题或重新生成物料时，自动同步刷新短片分镜内容
  useEffect(() => {
    setBp(initialBlueprint);
    setVideo(null);
  }, [initialBlueprint]);

  const updateSpec = (idx: number, field: 'big' | 'unit' | 'title' | 'sub', val: string) => {
    const nextSpecs = bp.specs.map((s, i) => (i === idx ? { ...s, [field]: val } : s));
    setBp({ ...bp, specs: nextSpecs });
  };

  const handleRender = async () => {
    setError(null);
    setRendering(true);
    setShowSample(false);
    try {
      const resp = await fetch('/api/render-apple-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: productName || '旗舰新品',
          blueprint: bp,
          images: availableImages,
          voiceStyle,
          accentTheme,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || '渲染失败，请重试');
      }
      setVideo(data);
      onRendered?.(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '渲染苹果风视频失败');
    } finally {
      setRendering(false);
    }
  };

  const activePreviewUrl = video?.videoUrl || (showSample ? '/focuslamp_apple_style.mp4' : null);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 左侧：苹果发布会分镜脚本与风格配置 */}
      <div className="space-y-5 lg:col-span-7">
        {/* 顶部核心说明卡 */}
        <div className="rounded-2xl border border-stone-900 bg-stone-950 p-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-stone-950">
                APPLE KEYNOTE 质感
              </span>
              <span className="text-xs font-semibold text-emerald-400">本地动效引擎 · 0 额外视频 API 费用</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSample(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-white/20"
            >
              <Play className="h-3 w-3" />
              先看官方案例成片
            </button>
          </div>
          <h3 className="mt-2.5 text-base font-extrabold">
            一键生成 1080×1920 苹果发布会风格宣传片（MP4）
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-400">
            纯黑影棚动态字体开场 → 聚光灯产品登场 → 脉冲光环与工业拆解指引线 → 实时动态指标 HUD → Bento 苹果毛玻璃硬核参数墙 → 磁性发布会旁白 + 116 BPM 卡点微音效，直接导出发抖音/小红书！
          </p>
        </div>

        {/* 声音 & 主题色 & 素材状态 */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* 配音音色 */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-stone-700">
                <Mic className="h-3.5 w-3.5 text-rose-500" />
                发布会旁白音色
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVoiceStyle('male')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    voiceStyle === 'male'
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  磁性男声 · 云希
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceStyle('female')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    voiceStyle === 'female'
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  知性女声 · 晓晓
                </button>
              </div>
            </div>

            {/* 视觉主题色 */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-stone-700">
                <Palette className="h-3.5 w-3.5 text-amber-500" />
                高光强调色
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAccentTheme(a.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      accentTheme === a.id
                        ? 'border-stone-900 bg-stone-100 text-stone-900'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />
                    {a.label.split('（')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 画面素材来源提示 */}
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
            <ImageIcon className="h-4 w-4 shrink-0 text-stone-400" />
            {availableImages.length > 0 ? (
              <span>
                已自动接入 <strong>{availableImages.length} 张</strong>产品实景/AI 配图，渲染时将自动做聚光灯推拉与局部特写拆解。
              </span>
            ) : (
              <span>
                当前未上传产品图，将自动启用<strong>「纯黑影棚极光动态背景 + 悬浮产品展示卡」</strong>模式（你也可以在第一步上传产品图，或先在小红书页点 AI 生图后再来渲染）。
              </span>
            )}
          </div>
        </div>

        {/* 可微调的发布会文案配置 */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <SlidersHorizontal className="h-4 w-4 text-stone-600" />
              发布会镜头文案与参数墙（已按你选的卖点自动填好，可随时微调）
            </h4>
          </div>

          <div className="space-y-4 text-xs">
            {/* 镜头 1 & 2 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜1 · 纯黑开场第一句</label>
                <input
                  value={bp.openingLine1}
                  onChange={(e) => setBp({ ...bp, openingLine1: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜1 · 卡点反转第二句</label>
                <input
                  value={bp.openingLine2}
                  onChange={(e) => setBp({ ...bp, openingLine2: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 font-bold text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜2 · 产品登场核心主张</label>
                <input
                  value={bp.heroTagline}
                  onChange={(e) => setBp({ ...bp, heroTagline: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜3 · 局部指引拆解标题</label>
                <input
                  value={bp.calloutTitle}
                  onChange={(e) => setBp({ ...bp, calloutTitle: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜4 · 动态仪表盘核心指标</label>
                <input
                  value={bp.hudMetric}
                  onChange={(e) => setBp({ ...bp, hudMetric: e.target.value })}
                  placeholder="例如：3.0s / 90秒 / 25:00"
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 font-bold text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-500">镜6 · 结尾金句 Slogan</label>
                <input
                  value={bp.closingSlogan}
                  onChange={(e) => setBp({ ...bp, closingSlogan: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>
            </div>

            {/* 镜 5 Bento 3 张参数卡 */}
            <div className="border-t border-stone-100 pt-3.5">
              <div className="mb-2 font-semibold text-stone-500">镜5 · Bento 苹果硬核参数墙（3 张大卡）</div>
              <div className="space-y-2.5">
                {bp.specs.slice(0, 3).map((sp, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 rounded-xl bg-stone-50 p-2.5">
                    <input
                      value={sp.big}
                      onChange={(e) => updateSpec(idx, 'big', e.target.value)}
                      placeholder="大数字"
                      className="col-span-3 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-extrabold text-stone-900"
                    />
                    <input
                      value={sp.unit}
                      onChange={(e) => updateSpec(idx, 'unit', e.target.value)}
                      placeholder="短标"
                      className="col-span-3 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-stone-700"
                    />
                    <input
                      value={sp.title}
                      onChange={(e) => updateSpec(idx, 'title', e.target.value)}
                      placeholder="卖点标题"
                      className="col-span-6 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-semibold text-stone-900"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          {/* 主生成按钮 */}
          <div className="mt-5">
            <button
              type="button"
              disabled={rendering}
              onClick={handleRender}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {rendering ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  正在逐帧渲染 1080×1920 苹果风成片（约 15~25 秒）...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  {video ? '按当前修改重新渲染 MP4 成片' : '一键生成苹果风发布会宣传片 (MP4)'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 右侧：9:16 竖屏手机预览播放器 */}
      <div className="lg:col-span-5">
        <div className="sticky top-20 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                <Film className="h-4 w-4 text-rose-500" />
                9:16 竖屏成片预览
              </h3>
              <p className="text-xs text-stone-500">
                {video
                  ? `已生成 · ${video.durationSec} 秒 · ${video.fileSizeMb} MB`
                  : showSample
                    ? '正在播放「静界 FocusLamp」示例样片'
                    : '点击左侧按钮生成当前产品的专属视频'}
              </p>
            </div>
            {video && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                可发抖音
              </span>
            )}
          </div>

          {/* 9:16 手机边框容器 */}
          <div className="mx-auto aspect-[9/16] w-full max-w-[330px] overflow-hidden rounded-[28px] border-4 border-stone-900 bg-black shadow-xl">
            {activePreviewUrl ? (
              <video
                key={activePreviewUrl}
                src={activePreviewUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-stone-950 via-stone-900 to-black p-6 text-center text-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-amber-400">
                  <Film className="h-7 w-7" />
                </div>
                <p className="mt-4 text-sm font-extrabold">{productName || '你的产品'}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                  点击左侧「一键生成苹果风发布会宣传片」，约 20 秒即可在此直接播放并下载 1080×1920 高清 MP4。
                </p>
                <button
                  type="button"
                  onClick={() => setShowSample(true)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <Play className="h-3.5 w-3.5" />
                  预览苹果风样片效果
                </button>
              </div>
            )}
          </div>

          {/* 下载按钮 */}
          {video && (
            <div className="mt-4">
              <a
                href={video.videoUrl}
                download={`${(productName || 'promo').replace(/[\\/:*?"<>|]/g, '')}-苹果风宣传片.mp4`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                <Download className="h-4 w-4" />
                下载 1080×1920 高清 MP4（{video.fileSizeMb} MB）
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
