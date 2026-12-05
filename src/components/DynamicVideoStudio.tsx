import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Film, Download, Mic, Clapperboard, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  AppleVoiceStyle,
  DynamicSceneType,
  DynamicVideoPlan,
  DynamicVisualTheme,
  RealWorldEvent,
  RenderedAppleVideo,
  SellingAngle,
} from '../types';

interface DynamicVideoStudioProps {
  productName: string;
  websiteUrl?: string;
  productDescription: string;
  realWorldEvent: RealWorldEvent | null;
  selectedAngles: SellingAngle[];
  availableImages: string[];
  apiKey?: string;
  textModel?: string;
}

interface FactCheckResult {
  passed: boolean;
  summary: string;
  violations: Array<{ type: string; phrase: string; reason: string }>;
}

const SCENE_TYPE_LABEL: Record<DynamicSceneType, string> = {
  kinetic_flash: '快剪字效撞击',
  red_pen_proof: '红笔打假印章',
  split_versus: '双屏硬核对照',
  metric_boom: '巨型指标翻转',
  clock_scene: '胶片时间切片',
  bar_chart_autopsy: '动态柱状图解剖',
  checklist_cards: '逐条核验卡',
  spotlight_hero: '产品聚光特写',
  minimal_outro: '品牌克制落版',
};

const THEME_PREVIEW_STYLE: Record<
  DynamicVisualTheme,
  { name: string; bg: string; fg: string; accent: string }
> = {
  swiss_editorial: { name: '深炭墨编辑部', bg: '#15171C', fg: '#F3F4F6', accent: '#E0644B' },
  kinetic_bw: { name: '极夜黑灰杂志快切', bg: '#0E0F12', fg: '#FAFAFA', accent: '#E5E7EB' },
  warm_documentary: { name: '深胡桃胶片微纪录', bg: '#1B1612', fg: '#F5EFE6', accent: '#D4A373' },
  data_terminal: { name: '极夜冷灰数据室', bg: '#10141B', fg: '#F0F4F8', accent: '#7DD3A8' },
  obsidian_keynote: { name: '静谧曜石发布厅', bg: '#101116', fg: '#F5F6F8', accent: '#D4B47C' },
};

export const DynamicVideoStudio: React.FC<DynamicVideoStudioProps> = ({
  productName,
  websiteUrl,
  productDescription,
  realWorldEvent,
  selectedAngles,
  availableImages,
  apiKey,
  textModel,
}) => {
  const [plan, setPlan] = useState<DynamicVideoPlan | null>(null);
  const [factCheck, setFactCheck] = useState<FactCheckResult | null>(null);
  const [usedThemes, setUsedThemes] = useState<DynamicVisualTheme[]>([]);
  const [designing, setDesigning] = useState(false);
  const [voiceStyle, setVoiceStyle] = useState<AppleVoiceStyle>('male');
  const [rendering, setRendering] = useState(false);
  const [video, setVideo] = useState<RenderedAppleVideo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestNewDirectorPlan = useCallback(
    async (avoidList: DynamicVisualTheme[]) => {
      setDesigning(true);
      setError(null);
      setVideo(null);
      try {
        const resp = await fetch('/api/design-video-plan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(apiKey?.trim() ? { 'x-gemini-api-key': apiKey.trim() } : {}),
          },
          body: JSON.stringify({
            productName,
            websiteUrl,
            productDescription,
            realWorldEvent,
            selectedAngles,
            avoidThemes: avoidList,
            model: textModel,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || '导演分镜生成失败');
        const nextPlan: DynamicVideoPlan = data.plan;
        setPlan(nextPlan);
        setFactCheck(data.factCheck || null);
        setUsedThemes((prev) => {
          const merged = [...prev, nextPlan.visualTheme];
          return merged.length >= 5 ? [nextPlan.visualTheme] : merged;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : '导演方案编排失败');
      } finally {
        setDesigning(false);
      }
    },
    [apiKey, productDescription, productName, realWorldEvent, selectedAngles, textModel, websiteUrl]
  );

  // 根据当前商品自动挑最匹配的首发视觉世界观（稿达->深炭墨编辑部、冰萃->深胡桃胶片、轻记->冷灰数据室）
  useEffect(() => {
    const txt = `${productName} ${productDescription}`.toLowerCase();
    const initialAvoid: DynamicVisualTheme[] = [];
    if (txt.includes('咖啡') || txt.includes('冰萃') || txt.includes('冷萃')) {
      initialAvoid.push('swiss_editorial', 'kinetic_bw');
    } else if (txt.includes('轻记') || txt.includes('账单') || txt.includes('记账')) {
      initialAvoid.push('swiss_editorial', 'kinetic_bw', 'warm_documentary');
    }
    requestNewDirectorPlan(initialAvoid);
  }, [productName, productDescription, realWorldEvent?.id]);

  const updateSceneField = (idx: number, field: 'headline' | 'voiceover', val: string) => {
    if (!plan) return;
    setPlan({
      ...plan,
      scenes: plan.scenes.map((sc, i) => (i === idx ? { ...sc, [field]: val } : sc)),
    });
  };

  const handleRender = async () => {
    if (!plan || rendering) return;
    setRendering(true);
    setError(null);
    try {
      const resp = await fetch('/api/render-dynamic-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: productName || 'FlowPilot',
          plan,
          images: availableImages,
          voiceStyle,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || '视频渲染失败');
      setVideo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '视频合成失败');
    } finally {
      setRendering(false);
    }
  };

  const themeMeta = plan ? THEME_PREVIEW_STYLE[plan.visualTheme] || THEME_PREVIEW_STYLE.swiss_editorial : null;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* 左侧 7 栏：AI 视觉总导演动态剧本（每次彻底换结构、换世界观） */}
      <div className="space-y-4 lg:col-span-7">
        {/* 顶部导演控制栏 */}
        <div className="studio-surface rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[12px] text-[#5e6473]">
                <Clapperboard className="h-3.5 w-3.5 text-[#111318]" />
                <span>AI 动态视觉导演 · 每次重新编排结构与视觉世界观</span>
              </div>
              <h3 className="font-display mt-1.5 text-[20px] font-medium text-[#111318]">
                {designing ? '正在构思全新视觉拍法…' : plan?.directorConcept || '动态原创视频剧本'}
              </h3>
            </div>

            <button
              type="button"
              disabled={designing || rendering}
              onClick={() => requestNewDirectorPlan(usedThemes)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] px-3.5 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#2a2e38] disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${designing ? 'animate-spin' : ''}`} />
              换一套全新视觉拍法
            </button>
          </div>

          {plan && themeMeta && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e6ec] pt-3.5 text-[12.5px]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e6ec] px-2.5 py-0.5 text-[12px] font-medium"
                  style={{ backgroundColor: themeMeta.bg, color: themeMeta.fg }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: themeMeta.accent }} />
                  {themeMeta.name}
                </span>
                <span className="rounded-full bg-[#f3f5f8] px-2.5 py-0.5 text-[12px] text-[#414654] tabular-nums">
                  {plan.scenes.length} 个动态原子镜 · {plan.bpm || 116} BPM
                </span>
                {factCheck && (
                  <span
                    title={factCheck.summary}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] ${
                      factCheck.passed
                        ? 'border-[#e4e6ec] bg-[#f8f9fb] text-[#414654]'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {factCheck.passed ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-[#111318]" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    )}
                    {factCheck.passed ? '事实边界已核验' : `发现 ${factCheck.violations.length} 处疑似超范围表述`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-[#7d8394]" />
                <button
                  type="button"
                  onClick={() => setVoiceStyle('male')}
                  className={`rounded-md px-2.5 py-1 text-[12px] transition ${
                    voiceStyle === 'male' ? 'bg-[#111318] text-white' : 'bg-[#f3f5f8] text-[#414654]'
                  }`}
                >
                  云希男声
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceStyle('female')}
                  className={`rounded-md px-2.5 py-1 text-[12px] transition ${
                    voiceStyle === 'female' ? 'bg-[#111318] text-white' : 'bg-[#f3f5f8] text-[#414654]'
                  }`}
                >
                  晓晓女声
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-xs text-[#c92a3e]">
            {error}
          </div>
        )}

        {factCheck && !factCheck.passed && factCheck.violations.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] text-amber-900">
            <div className="font-medium">事实边界提醒：以下表述未在客户提供的材料中出现，建议修改后再渲染</div>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11.5px] text-amber-800">
              {factCheck.violations.map((v, i) => (
                <li key={i}>{v.reason}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 动态编排的原子镜头序列（可微调任意镜头文案） */}
        {plan && (
          <div className="space-y-2.5">
            {plan.scenes.map((sc, idx) => (
              <div key={idx} className="studio-surface rounded-xl p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#7d8394] tabular-nums">镜 0{idx + 1}</span>
                    <span className="rounded-full bg-[#f3f5f8] px-2.5 py-0.5 text-[11.5px] font-medium text-[#111318]">
                      {SCENE_TYPE_LABEL[sc.type] || sc.type}
                    </span>
                    {sc.stampText && (
                      <span className="rounded border border-[#e4e6ec] px-2 py-0.5 text-[11px] text-[#5e6473]">
                        印章：{sc.stampText}
                      </span>
                    )}
                    {sc.clockText && (
                      <span className="rounded border border-[#e4e6ec] px-2 py-0.5 text-[11px] text-[#5e6473] tabular-nums">
                        时间码：{sc.clockText}
                      </span>
                    )}
                    {sc.metric && (
                      <span className="rounded border border-[#e4e6ec] px-2 py-0.5 text-[11px] text-[#5e6473] tabular-nums">
                        冲击数：{sc.metric}
                      </span>
                    )}
                  </div>
                </div>

                {sc.type === 'kinetic_flash' && sc.words ? (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {sc.words.map((w, wi) => (
                      <span
                        key={wi}
                        className="rounded-md bg-[#111318] px-2.5 py-1 text-[12px] font-medium text-white"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={sc.headline || ''}
                    onChange={(e) => updateSceneField(idx, 'headline', e.target.value)}
                    placeholder="画面主标题"
                    className="mb-2 w-full rounded-lg border border-[#e4e6ec] bg-[#f8f9fb] px-3 py-1.5 text-[13.5px] font-medium text-[#111318] focus:border-[#111318] focus:bg-white focus:outline-none"
                  />
                )}

                <textarea
                  rows={2}
                  value={sc.voiceover || ''}
                  onChange={(e) => updateSceneField(idx, 'voiceover', e.target.value)}
                  placeholder="本镜头旁白口播"
                  className="w-full resize-none rounded-lg border border-[#e4e6ec] bg-white px-3 py-1.5 text-[12.5px] leading-relaxed text-[#414654] focus:border-[#111318] focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 右侧 5 栏：9:16 实机成片预览与一键渲染 */}
      <div className="lg:sticky lg:top-16 lg:col-span-5">
        <div className="studio-surface flex flex-col items-center rounded-2xl p-5">
          <div className="relative aspect-[9/16] w-full max-w-[310px] overflow-hidden rounded-2xl border border-[#e4e6ec] bg-[#111318] shadow-lg">
            {video ? (
              <video
                key={video.videoUrl}
                src={video.videoUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
            ) : plan && themeMeta ? (
              <div
                className="flex h-full w-full flex-col justify-between p-5 transition-colors duration-300"
                style={{ backgroundColor: themeMeta.bg, color: themeMeta.fg }}
              >
                <div className="flex items-center justify-between border-b pb-2.5 text-[10px] opacity-70">
                  <span>{productName || 'FlowPilot'}</span>
                  <span>1080×1920 · {themeMeta.name}</span>
                </div>

                <div>
                  <div className="text-[11px] font-medium" style={{ color: themeMeta.accent }}>
                    {SCENE_TYPE_LABEL[plan.scenes[0]?.type] || '首镜预览'}
                  </div>
                  <div className="font-display mt-2 text-xl font-medium leading-snug">
                    {plan.scenes[0]?.headline || plan.scenes[0]?.words?.join(' / ')}
                  </div>
                  <div className="mt-4 space-y-1.5">
                    {plan.scenes.map((sc, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[11px]"
                        style={{
                          backgroundColor:
                            themeMeta.bg === '#F6F4EF' ? 'rgba(17,19,24,0.05)' : 'rgba(255,255,255,0.07)',
                        }}
                      >
                        <span className="opacity-70">0{i + 1}</span>
                        <span className="font-medium">{SCENE_TYPE_LABEL[sc.type] || sc.type}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-center text-[11px] opacity-65">
                  点击下方按钮，按这套专属视觉剧本本地渲染 MP4
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#7d8394]">
                正在编排视觉方案…
              </div>
            )}
          </div>

          <div className="mt-4 flex w-full max-w-[310px] flex-col gap-2">
            <button
              type="button"
              disabled={!plan || rendering || designing}
              onClick={handleRender}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111318] py-2.5 text-[13px] font-medium text-white transition hover:bg-[#2a2e38] disabled:opacity-40"
            >
              <Film className={`h-4 w-4 ${rendering ? 'animate-pulse' : ''}`} />
              {rendering ? '正在逐帧合成 1080×1920 MP4…' : '按当前剧本渲染 MP4（0 费用）'}
            </button>

            {video && (
              <a
                href={video.videoUrl}
                download={video.fileName}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e4e6ec] bg-white py-2 text-[12.5px] font-medium text-[#111318] transition hover:border-[#111318]"
              >
                <Download className="h-3.5 w-3.5" />
                下载成片 ({video.durationSec}s · {video.fileSizeMb} MB)
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
