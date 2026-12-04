import React, { useEffect, useState } from 'react';
import {
  Flame,
  Settings,
  Wallet,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  AppSettings,
  ContentTone,
  GeneratedAssets,
  PlatformKey,
  ProductInput,
  ProductInsight,
  UsageMetrics,
} from './types';
import { buildDemoAssets, buildDemoInsight, buildFallbackAppleVideo } from './data/presets';
import { SettingsModal } from './components/SettingsModal';
import { StepIntake } from './components/StepIntake';
import { StepAngles } from './components/StepAngles';
import { StepAssets } from './components/StepAssets';

const SETTINGS_STORAGE_KEY = 'promo_mvp_settings_v1';

const DEFAULT_INPUT: ProductInput = {
  productName: '',
  productDescription: '',
  targetAudience: '',
  goal: 'traffic',
  budgetMode: 'ultra_low',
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

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // 忽略本地存储读取失败
    }
    return DEFAULT_SETTINGS;
  });

  const [input, setInput] = useState<ProductInput>(DEFAULT_INPUT);
  const [insight, setInsight] = useState<ProductInsight | null>(null);
  const [platforms, setPlatforms] = useState<PlatformKey[]>(['xiaohongshu', 'douyin']);
  const [tone, setTone] = useState<ContentTone>('authentic');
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

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.hasServerApiKey) {
          setHasServerApiKey(true);
          // 如果后端配置了 .env Key 且用户没手动设过本地状态，默认切到真实模式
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
        // 后端尚未响应时保持演示模式可用
      });
  }, []);

  const usingRealApi = !settings.demoMode && (Boolean(settings.apiKey.trim()) || hasServerApiKey);

  // 第一步：产品洞察 & 挖掘用户视角宣传点
  const handleAnalyze = async () => {
    setErrorMsg(null);
    setAnalyzing(true);
    setAiGeneratedImage(null);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 650));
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
      // 默认自动勾选前 2 个最具潜力的卖点，降低操作阻力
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
      setErrorMsg(err instanceof Error ? err.message : '分析过程发生错误');
    } finally {
      setAnalyzing(false);
    }
  };

  // 第二步：围绕选定卖点生成平台物料
  const handleGenerateAssets = async () => {
    if (!insight) return;
    const selectedAngles = insight.angles.filter((a) => a.selected);
    if (selectedAngles.length === 0) return;

    setErrorMsg(null);
    setGenerating(true);

    try {
      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 750));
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
          productDescription: input.productDescription,
          goal: input.goal,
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
        throw new Error(data?.error || '生成物料失败，请重试');
      }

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

  // 可选：调用 Gemini 生图模型为小红书封面生成场景配图
  const handleGenerateAiImage = async (prompt: string) => {
    if (!usingRealApi) {
      setErrorMsg('当前处于「演示模式」。请点击右上角填入 Gemini API Key 并关闭演示模式，即可调用真实 AI 生成场景配图。');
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
    { num: 1 as const, label: '1. 甩入产品', enabled: true },
    { num: 2 as const, label: '2. 换位选卖点', enabled: Boolean(insight) },
    { num: 3 as const, label: '3. 导出推广物料', enabled: Boolean(assets) },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-stone-900">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* 品牌 Logo */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-black tracking-tight text-stone-900">爆点工坊</span>
                <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
                  MVP v0.1
                </span>
              </div>
              <p className="hidden text-[11px] text-stone-400 sm:block">
                以客户视角找卖点 · 抖音/小红书低成本爆款引擎
              </p>
            </div>
          </div>

          {/* 中间三步进度条 */}
          <nav className="hidden items-center gap-1 rounded-xl bg-stone-100/80 p-1 lg:flex">
            {stepsMeta.map((s, idx) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num && s.enabled;
              return (
                <React.Fragment key={s.num}>
                  <button
                    type="button"
                    disabled={!s.enabled}
                    onClick={() => s.enabled && setStep(s.num)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      isCurrent
                        ? 'bg-white text-stone-900 shadow-2xs'
                        : s.enabled
                          ? 'text-stone-600 hover:text-stone-900'
                          : 'cursor-not-allowed text-stone-400'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                    {s.label}
                  </button>
                  {idx < stepsMeta.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-stone-300" />}
                </React.Fragment>
              );
            })}
          </nav>

          {/* 右侧：实时费用 + API 设置 */}
          <div className="flex items-center gap-2">
            <div
              className="hidden items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:inline-flex"
              title="当前会话累计预估 API 费用"
            >
              <Wallet className="h-3.5 w-3.5 text-emerald-600" />
              <span>本次费用 ¥{sessionCostRmb.toFixed(3)}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                usingRealApi
                  ? 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {usingRealApi ? (
                <>
                  <Settings className="h-3.5 w-3.5 text-stone-500" />
                  <span>Gemini 已连接</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  <span>演示模式 · 配 Key</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 主体内容容器 */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* 演示模式提示条 */}
        {!usingRealApi && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                当前处于 <strong>免费演示模式</strong>，你可以直接体验完整的 3 步流程和图文/脚本导出；接入真实{' '}
                <strong>Gemini API Key</strong> 后即可对任意真实产品进行深度 AI 洞察与创作。
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="shrink-0 rounded-lg bg-amber-900 px-3 py-1 text-xs font-bold text-white hover:bg-amber-800"
            >
              填入 Gemini API Key
            </button>
          </div>
        )}

        {/* 错误提示条 */}
        {errorMsg && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="shrink-0 font-bold text-rose-600 hover:underline"
            >
              关闭
            </button>
          </div>
        )}

        {/* 三个步骤视图 */}
        {step === 1 && (
          <StepIntake value={input} onChange={setInput} onAnalyze={handleAnalyze} loading={analyzing} />
        )}

        {step === 2 && insight && (
          <StepAngles
            insight={insight}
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
            key={`${input.productName}-${assets.strategyNote.slice(0, 16)}`}
            productName={input.productName}
            assets={assets}
            fallbackAppleVideo={buildFallbackAppleVideo(
              input,
              insight?.angles.filter((a) => a.selected) || []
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

      {/* API 与模型设置弹窗 */}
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
