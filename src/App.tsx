import React, { useCallback, useEffect, useState } from 'react';
import {
  Settings,
  AlertCircle,
  Calendar,
  FileText,
  Layers,
  BookOpen,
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
    new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
  );

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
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
    const params = new URLSearchParams({ limit: '5' });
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
        // ignore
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

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setAnalyzing(true);
    setAiGeneratedImage(null);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 480));
        const demo = buildDemoInsight(input);
        setInsight(demo);
        setLastUsage({ inputTokens: 0, outputTokens: 0, estimatedCostRmb: 0, model: '演示模式', isDemo: true });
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
      if (!resp.ok) throw new Error(data?.error || '分析失败，请稍后重试');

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
      setErrorMsg(err instanceof Error ? err.message : '策划选题发生错误');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateAssets = async () => {
    if (!insight) return;
    const selectedAngles = insight.angles.filter((a) => a.selected);
    if (selectedAngles.length === 0) return;

    setErrorMsg(null);
    setGenerating(true);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 560));
        const demoAssets = buildDemoAssets(input, selectedAngles, platforms);
        setAssets(demoAssets);
        setLastUsage({ inputTokens: 0, outputTokens: 0, estimatedCostRmb: 0, model: '演示模式', isDemo: true });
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
      if (!resp.ok) throw new Error(data?.error || '生成官方物料失败');

      setAssets(data.assets);
      if (data.usage) {
        setLastUsage(data.usage);
        setSessionCostRmb((c) => Number((c + (data.usage.estimatedCostRmb || 0)).toFixed(4)));
      }
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '物料生成失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateAiImage = async (prompt: string) => {
    if (!usingRealApi) {
      setErrorMsg('演示模式下暂不调用生图模型，请在右上角「设置」中配置 Gemini API Key。');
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
      if (!resp.ok) throw new Error(data?.error || 'AI 配图生成失败');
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

  const displayHost = (input.websiteUrl || '未绑定官网').replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div className="studio-canvas min-h-screen text-[#111318] lg:flex">
      {/* 极简安静侧边栏（对标 igaoda.cn 浅冷灰 #f4f5f7 + 1px #e4e6ec） */}
      <aside className="hidden w-[212px] shrink-0 flex-col justify-between border-r border-[#e4e6ec] bg-[#f4f5f7] px-3 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          <div className="flex items-center gap-2.5 px-2 pb-5">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111318] text-xs font-semibold text-white">
              推
            </div>
            <span className="text-[14px] font-medium tracking-tight text-[#111318]">推流官</span>
            <span className="ml-auto text-[11px] text-[#7d8394] tabular-nums">v1.0</span>
          </div>

          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                step === 1
                  ? 'bg-[#eaecef] font-medium text-[#111318]'
                  : 'text-[#414654] hover:bg-[#eaecef]/60 hover:text-[#111318]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5 text-[#5e6473]" />
              <span>节点工作台</span>
            </button>

            <button
              type="button"
              disabled={!insight}
              onClick={() => insight && setStep(2)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                step === 2
                  ? 'bg-[#eaecef] font-medium text-[#111318]'
                  : insight
                    ? 'text-[#414654] hover:bg-[#eaecef]/60 hover:text-[#111318]'
                    : 'cursor-not-allowed text-[#aeb4c2]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Layers className="h-3.5 w-3.5 text-[#5e6473]" />
                <span>官方选题</span>
              </span>
              {insight && <span className="text-xs text-[#7d8394] tabular-nums">{insight.angles.length}</span>}
            </button>

            <button
              type="button"
              disabled={!assets}
              onClick={() => assets && setStep(3)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                step === 3
                  ? 'bg-[#eaecef] font-medium text-[#111318]'
                  : assets
                    ? 'text-[#414654] hover:bg-[#eaecef]/60 hover:text-[#111318]'
                    : 'cursor-not-allowed text-[#aeb4c2]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileText className="h-3.5 w-3.5 text-[#5e6473]" />
                <span>发布预览</span>
              </span>
              {assets && <span className="h-1.5 w-1.5 rounded-full bg-[#111318]" />}
            </button>
          </nav>

          {/* 当前品牌卡片 */}
          <div className="mt-7 px-1">
            <div className="mb-2 px-1.5 text-[11px] tracking-wider text-[#7d8394]">当前品牌</div>
            <div className="rounded-lg border border-[#e4e6ec] bg-white px-3 py-2.5">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#111318]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0d7654]" />
                <span className="truncate">{input.productName || '未命名品牌'}</span>
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[#5e6473]">{displayHost}</div>
            </div>
          </div>
        </div>

        <div className="space-y-0.5 border-t border-[#e4e6ec] pt-3">
          <a
            href="/course.html"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[#5e6473] transition hover:bg-[#eaecef]/60 hover:text-[#111318]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>实战课程</span>
          </a>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] text-[#5e6473] transition hover:bg-[#eaecef]/60 hover:text-[#111318]"
          >
            <span className="flex items-center gap-2">
              <Settings className="h-3.5 w-3.5" />
              <span>{usingRealApi ? 'Gemini API' : '演示模式'}</span>
            </span>
            <span className="text-[11px] text-[#7d8394] tabular-nums">¥{sessionCostRmb.toFixed(2)}</span>
          </button>
        </div>
      </aside>

      {/* 右侧极简画布主区 */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 隐形级极轻顶部条（全部统一冷灰墨黑，零蓝字） */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111318] text-xs font-semibold text-white lg:hidden">
              推
            </div>
            <span className="text-[12.5px] text-[#5e6473] tabular-nums">{todayText}</span>
            {input.realWorldEvent && (
              <span className="rounded-full border border-[#e4e6ec] bg-white px-2.5 py-0.5 text-[12px] text-[#414654] tabular-nums">
                {input.realWorldEvent.shortLabel} · {input.realWorldEvent.timingBadge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* 极简圆点步骤指示器 */}
            <div className="hidden items-center gap-1.5 rounded-full border border-[#e4e6ec] bg-white px-3 py-1.5 sm:flex">
              {[1, 2, 3].map((n) => {
                const enabled = n === 1 || (n === 2 && Boolean(insight)) || (n === 3 && Boolean(assets));
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={!enabled}
                    onClick={() => enabled && setStep(n as 1 | 2 | 3)}
                    className={`h-1.5 rounded-full transition-all ${
                      step === n
                        ? 'w-5 bg-[#111318]'
                        : enabled
                          ? 'w-1.5 bg-[#9ca3b5] hover:bg-[#111318]'
                          : 'w-1.5 bg-[#e4e6ec]'
                    }`}
                    title={`第 ${n} 步`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bfc5d2] bg-white px-3 py-1 text-[12.5px] font-medium text-[#111318] transition hover:bg-[#f4f5f7]"
            >
              <Settings className="h-3.5 w-3.5 text-[#5e6473]" />
              <span className="hidden sm:inline">{usingRealApi ? 'API 已连接' : '演示模式'}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col px-5 pb-12 sm:px-8">
          {errorMsg && (
            <div className="mx-auto mb-5 flex w-full max-w-2xl items-center gap-2.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs text-red-700 shadow-xs">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span className="flex-1">{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="font-semibold hover:underline">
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
