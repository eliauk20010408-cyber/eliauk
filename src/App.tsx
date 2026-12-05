import React, { useCallback, useEffect, useState } from 'react';
import {
  Settings,
  AlertCircle,
  ChevronRight,
  Calendar,
  FileText,
  Radio,
  Layers,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import {
  AppSettings,
  ContentTone,
  GeneratedAssets,
  PlatformKey,
  ProductInput,
  ProductInsight,
  RealWorldEvent,
  UsageMetrics,
} from './types';
import {
  FALLBACK_EVENTS,
  SAMPLE_PRODUCTS,
  buildDemoAssets,
  buildDemoInsight,
  buildFallbackAppleVideo,
} from './data/presets';
import { SettingsModal } from './components/SettingsModal';
import { StepIntake } from './components/StepIntake';
import { StepAngles } from './components/StepAngles';
import { StepAssets } from './components/StepAssets';

const SETTINGS_STORAGE_KEY = 'promo_mvp_settings_v1';

const DEFAULT_INPUT: ProductInput = {
  ...SAMPLE_PRODUCTS[0].input,
  realWorldEvent: FALLBACK_EVENTS[0],
  images: [],
};

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  textModel: 'gemini-4-hydrogen',
  imageModel: 'gemini-3.1-flash-image',
  demoMode: true,
};

export function App() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasServerApiKey, setHasServerApiKey] = useState(false);

  const [events, setEvents] = useState<RealWorldEvent[]>(FALLBACK_EVENTS);
  const [todayText, setTodayText] = useState<string>(() =>
    new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
  );

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [input, setInput] = useState<ProductInput>(DEFAULT_INPUT);
  const [insight, setInsight] = useState<ProductInsight | null>(null);
  const [platforms, setPlatforms] = useState<PlatformKey[]>(['website', 'xiaohongshu', 'douyin']);
  const [tone, setTone] = useState<ContentTone>('editorial');
  const [assets, setAssets] = useState<GeneratedAssets | null>(null);
  const [aiGeneratedImage, setAiGeneratedImage] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sessionCostRmb, setSessionCostRmb] = useState(0);
  const [lastUsage, setLastUsage] = useState<UsageMetrics | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const fetchRealWorldEvents = useCallback((queryText: string) => {
    const params = new URLSearchParams({ limit: '6' });
    if (queryText.trim()) params.set('q', queryText.slice(0, 300));
    fetch(`/api/events?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.todayText) setTodayText(data.todayText);
        if (Array.isArray(data?.events) && data.events.length > 0) {
          setEvents(data.events);
          setInput((prev) => {
            if (prev.realWorldEvent?.isCustom) return prev;
            const stillExists = data.events.find((e: RealWorldEvent) => e.id === prev.realWorldEvent?.id);
            return { ...prev, realWorldEvent: stillExists || data.events[0] };
          });
        }
      })
      .catch(() => {
        // 离线时保留内置节点回退
      });
  }, []);

  useEffect(() => {
    fetchRealWorldEvents(`${DEFAULT_INPUT.productName} ${DEFAULT_INPUT.productDescription}`);
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.hasServerApiKey) {
          setHasServerApiKey(true);
          setSettings((prev) => {
            if (!localStorage.getItem(SETTINGS_STORAGE_KEY)) {
              return {
                ...prev,
                demoMode: false,
                textModel: data.defaultTextModel || prev.textModel,
                imageModel: data.defaultImageModel || prev.imageModel,
              };
            }
            return prev;
          });
        }
      })
      .catch(() => {
        // ignore
      });
  }, [fetchRealWorldEvents]);

  const usingRealApi = !settings.demoMode && (Boolean(settings.apiKey.trim()) || hasServerApiKey);

  // 第一步：策划 5 个结合现实节点的官方选题
  const handleAnalyze = async () => {
    setErrorMsg(null);
    setAnalyzing(true);
    setAiGeneratedImage(null);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 550));
        const demo = buildDemoInsight(input);
        setInsight(demo);
        setLastUsage({
          inputTokens: 0,
          outputTokens: 0,
          estimatedCostRmb: 0,
          model: '演示模式',
          isDemo: true,
        });
        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(settings.apiKey.trim() ? { 'x-gemini-api-key': settings.apiKey.trim() } : {}),
        },
        body: JSON.stringify({
          productName: input.productName,
          productDescription: input.productDescription,
          targetAudience: input.targetAudience,
          goal: input.goal,
          realWorldEvent: input.realWorldEvent,
          budgetMode: input.budgetMode,
          model: settings.textModel,
          images: input.images.map((i) => ({ mimeType: i.mimeType, base64: i.base64 })),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || '分析失败，请稍后重试');
      }

      const rawInsight: ProductInsight = data.insight;
      rawInsight.angles = (rawInsight.angles || []).map((a, idx) => ({
        ...a,
        id: a.id || `angle-${idx + 1}`,
        selected: idx < 2,
      }));

      setInsight(rawInsight);
      if (data.usage) {
        setLastUsage(data.usage);
        setSessionCostRmb((c) => Number((c + (data.usage.estimatedCostRmb || 0)).toFixed(4)));
      }
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '策划选题过程发生错误');
    } finally {
      setAnalyzing(false);
    }
  };

  // 第二步：生成官方发布物料包
  const handleGenerateAssets = async () => {
    if (!insight) return;
    const selectedAngles = insight.angles.filter((a) => a.selected);
    if (selectedAngles.length === 0) return;

    setErrorMsg(null);
    setGenerating(true);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 650));
        const demoAssets = buildDemoAssets(input, selectedAngles, platforms);
        setAssets(demoAssets);
        setLastUsage({
          inputTokens: 0,
          outputTokens: 0,
          estimatedCostRmb: 0,
          model: '演示模式',
          isDemo: true,
        });
        setStep(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(settings.apiKey.trim() ? { 'x-gemini-api-key': settings.apiKey.trim() } : {}),
        },
        body: JSON.stringify({
          productName: input.productName,
          websiteUrl: input.websiteUrl,
          productDescription: input.productDescription,
          goal: input.goal,
          realWorldEvent: input.realWorldEvent,
          insightSummary: insight.productSummary,
          selectedAngles,
          platforms,
          tone,
          budgetMode: input.budgetMode,
          model: settings.textModel,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || '生成官方物料失败，请重试');
      }

      setAssets(data.assets);
      if (data.usage) {
        setLastUsage(data.usage);
        setSessionCostRmb((c) => Number((c + (data.usage.estimatedCostRmb || 0)).toFixed(4)));
      }
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '官方物料生成失败');
    } finally {
      setGenerating(false);
    }
  };

  // 可选：AI 商业编辑风封面配图
  const handleGenerateAiImage = async (prompt: string) => {
    if (!usingRealApi) {
      setErrorMsg('当前处于「演示模式」。请点击右上角「API 设置」填入 Gemini API Key 并关闭演示模式，即可实时生成商业配图。');
      setSettingsOpen(true);
      return;
    }
    setErrorMsg(null);
    setGeneratingImage(true);
    try {
      const resp = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(settings.apiKey.trim() ? { 'x-gemini-api-key': settings.apiKey.trim() } : {}),
        },
        body: JSON.stringify({
          prompt,
          imageModel: settings.imageModel,
          referenceImage: input.images[0]
            ? { mimeType: input.images[0].mimeType, base64: input.images[0].base64 }
            : null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'AI 配图生成失败');
      }
      setAiGeneratedImage(data.imageDataUrl);
      if (data.usage?.estimatedCostRmb) {
        setSessionCostRmb((c) => Number((c + data.usage.estimatedCostRmb).toFixed(4)));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 配图生成失败');
    } finally {
      setGeneratingImage(false);
    }
  };

  const stepsMeta = [
    { num: 1 as const, label: '01 现实节点与产品', enabled: true },
    { num: 2 as const, label: '02 官方选题', enabled: Boolean(insight) },
    { num: 3 as const, label: '03 官方发布包', enabled: Boolean(assets) },
  ];

  const displayHost = (input.websiteUrl || '未绑定官网').replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#09090B] lg:flex">
      {/* ================= 方案 B 左侧极简 SaaS 导航栏 ================= */}
      <aside className="hidden w-[236px] shrink-0 flex-col justify-between border-r border-[#E6E8EC] bg-white px-3.5 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          {/* 品牌标识 */}
          <div className="flex items-center gap-2.5 border-b border-[#F0F1F4] px-2 pb-4">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#09090B] text-xs font-extrabold text-white">
              F
            </div>
            <div>
              <div className="text-[13px] font-bold tracking-tight text-[#09090B]">推流官 FlowPilot</div>
              <div className="font-mono text-[10px] text-[#71717A]">OFFICIAL STUDIO</div>
            </div>
          </div>

          {/* 工作台菜单 */}
          <div className="mt-4">
            <div className="px-2 pb-1.5 text-[11px] font-semibold text-[#8C8F96]">工作台</div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition ${
                  step === 1
                    ? 'bg-[#F1F2F5] font-semibold text-[#09090B]'
                    : 'text-[#52525B] hover:bg-[#F7F8FA] hover:text-[#09090B]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5" />
                  节点宣发编辑部
                </span>
                <span className="rounded-full bg-[#E8EFFD] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#1D4ED8]">
                  LIVE
                </span>
              </button>

              <button
                type="button"
                disabled={!insight}
                onClick={() => insight && setStep(2)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition ${
                  step === 2
                    ? 'bg-[#F1F2F5] font-semibold text-[#09090B]'
                    : insight
                      ? 'text-[#52525B] hover:bg-[#F7F8FA] hover:text-[#09090B]'
                      : 'cursor-not-allowed text-[#A1A1AA]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5" />
                  官方选题池
                </span>
                {insight && <span className="font-mono text-[10px] text-[#71717A]">{insight.angles.length}</span>}
              </button>

              <button
                type="button"
                disabled={!assets}
                onClick={() => assets && setStep(3)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition ${
                  step === 3
                    ? 'bg-[#F1F2F5] font-semibold text-[#09090B]'
                    : assets
                      ? 'text-[#52525B] hover:bg-[#F7F8FA] hover:text-[#09090B]'
                      : 'cursor-not-allowed text-[#A1A1AA]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5" />
                  官方发布成稿
                </span>
                {assets && <span className="font-mono text-[10px] text-emerald-600">就绪</span>}
              </button>
            </div>
          </div>

          {/* 托管中的品牌卡（预留 Day 5 多品牌档案库） */}
          <div className="mt-5">
            <div className="px-2 pb-1.5 text-[11px] font-semibold text-[#8C8F96]">当前托管品牌</div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAFAFB] p-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#09090B]">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                  {input.productName || '未命名品牌'}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[#71717A]">官方号</span>
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-[#71717A]">{displayHost}</div>
              {input.realWorldEvent && (
                <div className="mt-2 border-t border-[#EFF0F3] pt-1.5 text-[10px] text-[#1D4ED8]">
                  节点：{input.realWorldEvent.shortLabel}
                </div>
              )}
            </div>
          </div>

          {/* 后续自动化模块占位（Day 5~7 接入） */}
          <div className="mt-5">
            <div className="px-2 pb-1.5 text-[11px] font-semibold text-[#8C8F96]">自动化日程（开发中）</div>
            <div className="space-y-1 px-2 text-[11px] text-[#A1A1AA]">
              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-1.5">
                  <Radio className="h-3 w-3" />
                  每日官网变更监控
                </span>
                <span className="font-mono text-[9px]">Day 7</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>企微 / 邮件定时推送</span>
                <span className="font-mono text-[9px]">Day 7</span>
              </div>
            </div>
          </div>
        </div>

        {/* 左侧底部状态与课程入口 */}
        <div className="space-y-2 border-t border-[#EFF0F3] pt-3 text-[11px]">
          <a
            href="/course.html"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-md px-2 py-1.5 text-[#52525B] transition hover:bg-[#F4F5F7] hover:text-[#09090B]"
          >
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              10 天商用实战课程
            </span>
            <ExternalLink className="h-3 w-3 text-[#A1A1AA]" />
          </a>
          <div className="px-2 text-[#71717A]">
            <div>当前模式：{usingRealApi ? '真实 Gemini API' : '免费演示模式'}</div>
            <div className="mt-0.5 font-mono text-[10px] text-[#09090B]">
              本次累计消耗：¥{sessionCostRmb.toFixed(4)}
            </div>
          </div>
        </div>
      </aside>

      {/* ================= 右侧主区域 ================= */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 顶部极简面包屑栏 */}
        <header className="sticky top-0 z-40 flex h-[52px] items-center justify-between gap-3 border-b border-[#E6E8EC] bg-white px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#09090B] text-[11px] font-extrabold text-white lg:hidden">
              F
            </div>
            <span className="hidden truncate text-[#71717A] sm:inline">
              {input.productName || '品牌工作台'}
            </span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-[#D4D4D8] sm:inline" />
            <strong className="truncate font-semibold text-[#09090B]">
              {step === 1 ? '节点宣发编辑部' : step === 2 ? '官方选题策划' : '官方发布成稿'}
            </strong>
          </div>

          {/* 中间三步紧凑切换 */}
          <nav className="hidden items-center gap-1 rounded-lg bg-[#F4F5F7] p-0.5 md:flex">
            {stepsMeta.map((s) => {
              const isCurrent = step === s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!s.enabled}
                  onClick={() => s.enabled && setStep(s.num)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    isCurrent
                      ? 'bg-white text-[#09090B] shadow-2xs'
                      : s.enabled
                        ? 'text-[#52525B] hover:text-[#09090B]'
                        : 'cursor-not-allowed text-[#A1A1AA]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>

          {/* 右侧：费用与设置 */}
          <div className="flex items-center gap-2">
            <span className="hidden rounded-md border border-[#E4E4E7] bg-[#FAFAFB] px-2.5 py-1 font-mono text-[11px] text-[#3F3F46] sm:inline-block">
              {usingRealApi ? `¥${sessionCostRmb.toFixed(4)}` : 'DEMO · ¥0.00'}
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D4D8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#F4F5F7]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>API 设置</span>
            </button>
          </div>
        </header>

        {/* 主内容容器 */}
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-7">
          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div className="flex-1 leading-relaxed">{errorMsg}</div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="font-semibold text-red-700 hover:underline"
              >
                关闭
              </button>
            </div>
          )}

          {step === 1 && (
            <StepIntake
              value={input}
              events={events}
              todayText={todayText}
              onChange={setInput}
              onRefreshEvents={fetchRealWorldEvents}
              onAnalyze={handleAnalyze}
              loading={analyzing}
            />
          )}

          {step === 2 && insight && (
            <StepAngles
              insight={insight}
              realWorldEvent={input.realWorldEvent}
              onChangeInsight={setInsight}
              platforms={platforms}
              onChangePlatforms={setPlatforms}
              tone={tone}
              onChangeTone={setTone}
              onBack={() => setStep(1)}
              onGenerate={handleGenerateAssets}
              loading={generating}
            />
          )}

          {step === 3 && assets && (
            <StepAssets
              productName={input.productName}
              websiteUrl={input.websiteUrl}
              realWorldEvent={input.realWorldEvent}
              assets={assets}
              fallbackAppleVideo={buildFallbackAppleVideo(
                input,
                (insight?.angles || []).filter((a) => a.selected)
              )}
              uploadedImages={input.images.map((i) => i.dataUrl)}
              aiGeneratedImage={aiGeneratedImage}
              onGenerateAiImage={handleGenerateAiImage}
              generatingImage={generatingImage}
              lastUsage={lastUsage}
              onBackToAngles={() => setStep(2)}
              onRegenerate={handleGenerateAssets}
              regenerating={generating}
            />
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={setSettings}
        hasServerApiKey={hasServerApiKey}
      />
    </div>
  );
}
export default App;
