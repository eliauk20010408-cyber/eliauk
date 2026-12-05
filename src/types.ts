export type PromoGoal = 'traffic' | 'leads' | 'conversion';
export type BudgetMode = 'ultra_low' | 'balanced';
export type PlatformKey = 'xiaohongshu' | 'douyin';
export type AssetTabKey = 'xiaohongshu' | 'douyin' | 'apple_video';
export type ContentTone = 'authentic' | 'educational' | 'sharp';
export type CardTheme = 'editorial' | 'bold_red' | 'clean_tech' | 'dark_contrast';
export type AppleVoiceStyle = 'male' | 'female';
export type AppleAccentTheme = 'amber' | 'sky' | 'rose';

export interface UploadedImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
}

export interface ProductInput {
  websiteUrl?: string;
  productName: string;
  productDescription: string;
  targetAudience: string;
  goal: PromoGoal;
  budgetMode: BudgetMode;
  images: UploadedImage[];
}

export interface FetchedWebsiteSnapshot {
  url: string;
  productName: string;
  pageTitle: string;
  metaDescription: string;
  headings: string[];
  productDescription: string;
  contentHash: string;
  charCount: number;
  isSpaHint: boolean;
}

export interface UsageMetrics {
  inputTokens: number;
  outputTokens: number;
  estimatedCostRmb: number;
  model: string;
  isDemo?: boolean;
}

export interface SellingAngle {
  id: string;
  category: string; // 如：痛点直击 / 对比反差 / 场景代入 / 省钱省时 / 情绪共鸣
  badge: string; // 如：高点击潜力 / 强转化 / 易传播
  customerVoice: string; // 站在终端客户立场的真实内心独白/痛点
  hookTitle: string; // 核心宣传卖点/一句话钩子（可编辑）
  productSupport: string; // 对应产品功能/亮点支撑
  whyItWorks: string; // 为什么能吸引客户来访问和使用
  bestPlatforms: PlatformKey[];
  selected?: boolean;
}

export interface ProductInsight {
  productSummary: string; // 一句话核心价值
  inferredAudience: string; // 精准目标人群画像
  coreStrengths: string[]; // 提炼出的3~4个产品硬实力
  hiddenOpportunity: string; // 容易被商家忽略、但用户特别买单的隐藏卖点
  angles: SellingAngle[];
}

export interface XhsTitleOption {
  title: string;
  reason: string;
}

export interface XhsCardSlide {
  pageType: 'cover' | 'pain' | 'value' | 'cta';
  kicker: string; // 顶部小标签
  headline: string; // 主大字
  subline: string; // 副标题
  bullets: string[]; // 要点列表
  footerNote: string; // 底部小字
}

export interface XiaohongshuAsset {
  titles: XhsTitleOption[];
  body: string;
  hashtags: string[];
  slides: XhsCardSlide[];
  imagePrompt: string;
  complianceTips: string[];
}

export interface DouyinHook {
  hook: string;
  visualTip: string;
  reason: string;
}

export interface DouyinScene {
  sceneNo: number;
  timeRange: string;
  visual: string;
  voiceover: string;
  onScreenText: string;
  audioTip: string;
}

export interface DouyinAsset {
  hooks: DouyinHook[];
  estimatedSeconds: number;
  fullVoiceover: string;
  jianyingText: string;
  scenes: DouyinScene[];
  videoTitle: string;
  hashtags: string[];
  pinnedComment: string;
  replyScripts: string[];
}

export interface AppleVideoSpecCard {
  big: string;
  unit: string;
  title: string;
  sub: string;
}

export interface AppleVideoBlueprint {
  openingLine1: string;
  openingLine2: string;
  heroTagline: string;
  heroSubtitle: string;
  feature1Label: string;
  feature1Title1: string;
  feature1Title2: string;
  calloutTitle: string;
  calloutSub: string;
  feature2Label: string;
  feature2Title1: string;
  feature2Title2: string;
  hudBadge: string;
  hudMetric: string;
  hudCaption: string;
  bentoTitle: string;
  specs: AppleVideoSpecCard[];
  closingSlogan: string;
  ctaPill: string;
  voiceCues: string[];
}

export interface RenderedAppleVideo {
  videoUrl: string;
  fileName: string;
  durationSec: number;
  fileSizeMb: number;
}

export interface GeneratedAssets {
  xiaohongshu?: XiaohongshuAsset;
  douyin?: DouyinAsset;
  appleVideo?: AppleVideoBlueprint;
  strategyNote: string;
}

export interface AppSettings {
  apiKey: string;
  textModel: string;
  imageModel: string;
  demoMode: boolean;
}
