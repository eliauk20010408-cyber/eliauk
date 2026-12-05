import React, { useCallback, useEffect, useState } from 'react';
import {
  Settings,
  AlertCircle,
  Calendar,
  FileText,
  Layers,
  BookOpen,
  FolderKanban,
  Archive,
  User,
} from 'lucide-react';
import {
  AppSettings,
  AuthUser,
  BrandMonitor,
  ContentTone,
  DailyPushRecord,
  GeneratedAssets,
  PlatformKey,
  ProductInput,
  ProductInsight,
  RealWorldEvent,
  SubscriptionStatus,
  UsageMetrics,
} from './types';
import { apiFetch, getAuthToken, setAuthToken } from './utils/api';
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
import { BrandLibraryView } from './components/BrandLibraryView';
import { PushHistoryView } from './components/PushHistoryView';
import { AuthModal } from './components/AuthModal';

const SETTINGS_STORAGE_KEY = 'promo_mvp_settings_v1';

type MainView = 'studio' | 'brands' | 'pushes';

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
  const [view, setView] = useState<MainView>('studio');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [hasServerApiKey, setHasServerApiKey] = useState(false);
  const [storageMode, setStorageMode] = useState<string>('local_json');

  // 品牌托管库 & 官方推送历史库状态（Day 5）
  const [brands, setBrands] = useState<BrandMonitor[]>([]);
  const [activeBrandId, setActiveBrandId] = useState<string | null>(null);
  const [pushes, setPushes] = useState<DailyPushRecord[]>([]);
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandSavedFeedback, setBrandSavedFeedback] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archivedScore, setArchivedScore] = useState<number | null>(null);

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

  const loadLibraryData = useCallback(async () => {
    try {
      const [bResp, pResp] = await Promise.all([apiFetch('/api/brands'), apiFetch('/api/pushes?limit=50')]);
      if (bResp.ok) {
        const bData = await bResp.json();
        if (bData?.storageMode) setStorageMode(bData.storageMode);
        if (Array.isArray(bData?.brands)) {
          setBrands(bData.brands);
          setActiveBrandId((prev) =>
            bData.brands.some((b: BrandMonitor) => b.id === prev) ? prev : bData.brands[0]?.id || null
          );
        }
      }
      if (pResp.ok) {
        const pData = await pResp.json();
        if (Array.isArray(pData?.pushes)) setPushes(pData.pushes);
      }
    } catch {
      // ignore
    }
  }, []);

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
    // 校验已保存的 JWT 登录态
    if (getAuthToken()) {
      apiFetch('/api/auth/me')
        .then(async (r) => {
          if (r.status === 401) {
            setAuthToken('');
            return null;
          }
          return r.json();
        })
        .then((data) => {
          if (data?.authenticated && data.user) {
            setAuthUser(data.user);
            setSubscription(data.subscription || null);
          }
        })
        .catch(() => {})
        .finally(() => loadLibraryData());
    } else {
      loadLibraryData();
    }
    fetchRealWorldEvents(`${DEFAULT_INPUT.productName} ${DEFAULT_INPUT.productDescription}`);
    apiFetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.storageMode) setStorageMode(data.storageMode);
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
  }, [fetchRealWorldEvents, loadLibraryData]);

  const usingRealApi = !settings.demoMode && (Boolean(settings.apiKey.trim()) || hasServerApiKey);

  // 保存当前输入为托管品牌
  const handleSaveCurrentAsBrand = async () => {
    if (!input.productDescription.trim()) return;
    setSavingBrand(true);
    setErrorMsg(null);
    try {
      const payload = {
        brand_name: input.productName.trim() || '未命名品牌',
        website_url: input.websiteUrl || '',
        product_description: input.productDescription,
        target_audience: input.targetAudience,
        goal: input.goal,
        tone,
      };
      const existing = brands.find(
        (b) =>
          b.id === activeBrandId &&
          (b.brand_name === payload.brand_name || (payload.website_url && b.website_url === payload.website_url))
      );
      const resp = await apiFetch(existing ? `/api/brands/${existing.id}` : '/api/brands', {
        method: existing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || '保存托管品牌失败');
      if (data?.brand?.id) setActiveBrandId(data.brand.id);
      await loadLibraryData();
      setBrandSavedFeedback(true);
      setTimeout(() => setBrandSavedFeedback(false), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '保存托管品牌失败');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleCreateBrand = async (payload: Partial<BrandMonitor>) => {
    const resp = await apiFetch('/api/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || '创建品牌失败');
    if (data?.brand?.id) setActiveBrandId(data.brand.id);
    await loadLibraryData();
  };

  const handleUpdateBrand = async (id: string, patch: Partial<BrandMonitor>) => {
    const resp = await apiFetch(`/api/brands/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || '更新品牌失败');
    await loadLibraryData();
  };

  const handleDeleteBrand = async (id: string) => {
    const resp = await apiFetch(`/api/brands/${id}`, { method: 'DELETE' });
    if (resp.ok) {
      if (activeBrandId === id) setActiveBrandId(null);
      await loadLibraryData();
    }
  };

  const handleDispatchBrandNow = async (id: string) => {
    const resp = await apiFetch(`/api/brands/${id}/dispatch-now`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(usingRealApi && settings.apiKey.trim() ? { 'x-gemini-api-key': settings.apiKey.trim() } : {}),
      },
      body: JSON.stringify({ model: settings.textModel }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || '推送执行失败');
    await loadLibraryData();
    const r = data.result;
    return {
      brandName: r.brandName,
      matchedEvent: r.matchedEvent,
      avoidedCount: r.avoidedCount,
      auditScore: r.audit?.score ?? 100,
      channels: r.pushRecord?.push_channels || ['library'],
    };
  };

  const handleUseBrand = (b: BrandMonitor) => {
    setActiveBrandId(b.id);
    setInput((prev) => ({
      ...prev,
      websiteUrl: b.website_url,
      productName: b.brand_name,
      productDescription: b.product_description,
      targetAudience: b.target_audience,
      goal: b.goal || 'authority',
    }));
    setTone(b.tone || 'editorial');
    fetchRealWorldEvents(`${b.brand_name} ${b.product_description}`);
    setView('studio');
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 归档当前生成的官方发布包至历史库
  const handleArchivePush = async () => {
    if (!assets) return;
    setArchiving(true);
    setErrorMsg(null);
    try {
      const selectedTitles = (insight?.angles || []).filter((a) => a.selected).map((a) => a.hookTitle);
      const resp = await apiFetch('/api/pushes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_id: activeBrandId,
          brand_name: input.productName.trim() || '未命名品牌',
          website_url: input.websiteUrl || '',
          event_title: input.realWorldEvent?.shortLabel || '',
          event_badge: input.realWorldEvent?.timingBadge || '',
          angle_titles: selectedTitles,
          assets,
          model: lastUsage?.model || settings.textModel,
          input_tokens: lastUsage?.inputTokens || 0,
          output_tokens: lastUsage?.outputTokens || 0,
          estimated_cost_rmb: lastUsage?.estimatedCostRmb || 0,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || '归档失败');
      setArchivedScore(data?.audit?.score ?? 100);
      await loadLibraryData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '归档失败');
    } finally {
      setArchiving(false);
    }
  };

  const handleOpenPush = (record: DailyPushRecord) => {
    setInput((prev) => ({
      ...prev,
      productName: record.brand_name,
      websiteUrl: record.website_url,
      realWorldEvent: record.event_title
        ? {
            id: `archived-${record.id}`,
            title: record.event_title,
            shortLabel: record.event_title,
            dateText: '',
            timingBadge: record.event_badge || '历史节点',
            category: '历史归档',
          }
        : prev.realWorldEvent,
    }));
    setAssets(record.assets);
    setArchivedScore(record.audit_score);
    setView('studio');
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePush = async (id: string) => {
    const resp = await apiFetch(`/api/pushes/${id}`, { method: 'DELETE' });
    if (resp.ok) await loadLibraryData();
  };

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setAnalyzing(true);
    setAiGeneratedImage(null);
    setArchivedScore(null);

    try {
      // 自动拉取该品牌近 14 天已发角度，实现 14 天去重
      let avoidAngles: string[] = [];
      if (activeBrandId) {
        try {
          const avResp = await apiFetch(`/api/brands/${activeBrandId}/avoid-angles`);
          if (avResp.ok) {
            const avData = await avResp.json();
            if (Array.isArray(avData?.angles)) avoidAngles = avData.angles;
          }
        } catch {
          // ignore
        }
      }

      if (!usingRealApi) {
        await new Promise((r) => setTimeout(r, 480));
        const demo = buildDemoInsight(input);
        setInsight(demo);
        setLastUsage({ inputTokens: 0, outputTokens: 0, estimatedCostRmb: 0, model: '演示模式', isDemo: true });
        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const resp = await apiFetch('/api/analyze', {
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
          avoidAngles,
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
    setArchivedScore(null);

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

      const resp = await apiFetch('/api/generate', {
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
      const resp = await apiFetch('/api/generate-image', {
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
      {/* 极简安静侧边栏（对标 igaoda.cn #f4f5f7） */}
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
              onClick={() => {
                setView('studio');
                setStep(1);
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                view === 'studio' && step === 1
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
              onClick={() => {
                if (insight) {
                  setView('studio');
                  setStep(2);
                }
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                view === 'studio' && step === 2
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
              onClick={() => {
                if (assets) {
                  setView('studio');
                  setStep(3);
                }
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                view === 'studio' && step === 3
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

          {/* Day 5：长期托管资产菜单 */}
          <div className="mt-6">
            <div className="mb-1.5 px-2.5 text-[11px] tracking-wider text-[#7d8394]">托管资产</div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setView('brands')}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                  view === 'brands'
                    ? 'bg-[#eaecef] font-medium text-[#111318]'
                    : 'text-[#414654] hover:bg-[#eaecef]/60 hover:text-[#111318]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban className="h-3.5 w-3.5 text-[#5e6473]" />
                  <span>品牌托管库</span>
                </span>
                <span className="text-xs text-[#7d8394] tabular-nums">{brands.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setView('pushes')}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                  view === 'pushes'
                    ? 'bg-[#eaecef] font-medium text-[#111318]'
                    : 'text-[#414654] hover:bg-[#eaecef]/60 hover:text-[#111318]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Archive className="h-3.5 w-3.5 text-[#5e6473]" />
                  <span>官方推送库</span>
                </span>
                <span className="text-xs text-[#7d8394] tabular-nums">{pushes.length}</span>
              </button>
            </div>
          </div>

          {/* 当前品牌卡片 */}
          <div className="mt-6 px-1">
            <button
              type="button"
              onClick={() => setView('brands')}
              className="w-full rounded-lg border border-[#e4e6ec] bg-white px-3 py-2.5 text-left transition hover:border-[#bfc5d2]"
            >
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#111318]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0d7654]" />
                <span className="truncate">{input.productName || '未命名品牌'}</span>
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[#5e6473]">{displayHost}</div>
            </button>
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
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setView('studio')}
              className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111318] text-xs font-semibold text-white lg:hidden"
              title="返回工作台"
            >
              推
            </button>
            <span className="text-[12.5px] text-[#5e6473] tabular-nums">{todayText}</span>
            {view === 'studio' && input.realWorldEvent && (
              <span className="rounded-full border border-[#e4e6ec] bg-white px-2.5 py-0.5 text-[12px] text-[#414654] tabular-nums">
                {input.realWorldEvent.shortLabel} · {input.realWorldEvent.timingBadge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* 移动端/窄屏完整三入口切换（带选中高亮） */}
            <div className="flex items-center gap-1 lg:hidden">
              <button
                type="button"
                onClick={() => setView('studio')}
                className={`rounded-full px-2.5 py-1 text-[12px] transition ${
                  view === 'studio'
                    ? 'bg-[#111318] font-medium text-white'
                    : 'border border-[#e4e6ec] bg-white text-[#414654]'
                }`}
              >
                工作台
              </button>
              <button
                type="button"
                onClick={() => setView('brands')}
                className={`rounded-full px-2.5 py-1 text-[12px] transition ${
                  view === 'brands'
                    ? 'bg-[#111318] font-medium text-white'
                    : 'border border-[#e4e6ec] bg-white text-[#414654]'
                }`}
              >
                品牌({brands.length})
              </button>
              <button
                type="button"
                onClick={() => setView('pushes')}
                className={`rounded-full px-2.5 py-1 text-[12px] transition ${
                  view === 'pushes'
                    ? 'bg-[#111318] font-medium text-white'
                    : 'border border-[#e4e6ec] bg-white text-[#414654]'
                }`}
              >
                历史({pushes.length})
              </button>
            </div>

            {view === 'studio' && (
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
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e6ec] bg-white px-3 py-1 text-[12.5px] text-[#414654] transition hover:border-[#bfc5d2] hover:text-[#111318]"
            >
              <Settings className="h-3.5 w-3.5 text-[#5e6473]" />
              <span className="hidden sm:inline">{usingRealApi ? 'API' : '演示'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bfc5d2] bg-white px-3 py-1 text-[12.5px] font-medium text-[#111318] transition hover:bg-[#f4f5f7]"
            >
              <User className="h-3.5 w-3.5 text-[#5e6473]" />
              <span>
                {authUser
                  ? `${authUser.display_name}${subscription ? ` · 剩${subscription.daysLeft}天` : ''}`
                  : '登录'}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col px-5 pb-12 sm:px-8">
          {errorMsg && (
            <div className="mx-auto mb-5 flex w-full max-w-2xl items-center gap-2.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs text-[#c92a3e] shadow-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="flex-1">{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="font-medium hover:underline">
                关闭
              </button>
            </div>
          )}

          {view === 'brands' && (
            <BrandLibraryView
              brands={brands}
              activeBrandId={activeBrandId}
              storageMode={storageMode}
              onBack={() => setView('studio')}
              onUseBrand={handleUseBrand}
              onCreateBrand={handleCreateBrand}
              onUpdateBrand={handleUpdateBrand}
              onDeleteBrand={handleDeleteBrand}
              onDispatchBrandNow={handleDispatchBrandNow}
            />
          )}

          {view === 'pushes' && (
            <PushHistoryView
              pushes={pushes}
              brands={brands}
              onOpenPush={handleOpenPush}
              onDeletePush={handleDeletePush}
              onGoCreate={() => {
                setView('studio');
                setStep(1);
              }}
            />
          )}

          {view === 'studio' && step === 1 && (
            <StepIntake
              value={input}
              events={events}
              todayText={todayText}
              onChange={setInput}
              onRefreshEvents={fetchRealWorldEvents}
              onSaveAsBrand={handleSaveCurrentAsBrand}
              savingBrand={savingBrand}
              brandSavedFeedback={brandSavedFeedback}
              onAnalyze={handleAnalyze}
              loading={analyzing}
            />
          )}

          {view === 'studio' && step === 2 && insight && (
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

          {view === 'studio' && step === 3 && assets && (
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
              onArchivePush={handleArchivePush}
              archiving={archiving}
              archivedScore={archivedScore}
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

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={authUser}
        subscription={subscription}
        onAuthenticated={(u, sub) => {
          setAuthUser(u);
          setSubscription(sub);
          loadLibraryData();
        }}
        onLogout={() => {
          setAuthUser(null);
          setSubscription(null);
          loadLibraryData();
        }}
      />
    </div>
  );
}
export default App;
