export type PromoGoal = 'authority' | 'traffic' | 'conversion' | 'leads';
export type BudgetMode = 'ultra_low' | 'balanced';
export type PlatformKey = 'website' | 'xiaohongshu' | 'douyin';
export type AssetTabKey = 'website' | 'xiaohongshu' | 'douyin' | 'apple_video';
export type ContentTone = 'editorial' | 'insight' | 'founder';
export type CardTheme = 'swiss_light' | 'linear_slate' | 'obsidian_dark' | 'warm_paper';
export type AppleVoiceStyle = 'male' | 'female';
export type AppleAccentTheme = 'amber' | 'sky' | 'rose';

export interface UploadedImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  base64: string;
}

export interface RealWorldEvent {
  id: string;
  title: string;
  shortLabel: string;
  dateText: string;
  daysUntil?: number;
  timingBadge: string;
  category: string;
  audienceHint?: string;
  angleHint?: string;
  matched?: boolean;
  isCustom?: boolean;
}

export interface ProductInput {
  websiteUrl?: string;
  productName: string;
  productDescription: string;
  targetAudience: string;
  goal: PromoGoal;
  budgetMode: BudgetMode;
  realWorldEvent: RealWorldEvent | null;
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
  attempts?: number;
  isDemo?: boolean;
}

export interface SellingAngle {
  id: string;
  category: string;
  badge: string;
  customerVoice: string;
  hookTitle: string;
  productSupport: string;
  whyItWorks: string;
  bestPlatforms: PlatformKey[];
  selected?: boolean;
}

export interface ProductInsight {
  productSummary: string;
  inferredAudience: string;
  coreStrengths: string[];
  hiddenOpportunity: string;
  angles: SellingAngle[];
}

export interface WebsiteArticleSection {
  heading: string;
  content: string;
}

export interface WebsiteArticleAsset {
  kicker: string;
  title: string;
  subtitle: string;
  eventTieIn: string;
  sections: WebsiteArticleSection[];
  closingCta: string;
  seoKeywords: string[];
}

export interface XhsTitleOption {
  title: string;
  reason: string;
}

export interface XhsCardSlide {
  pageType: 'cover' | 'pain' | 'value' | 'cta';
  kicker: string;
  headline: string;
  subline: string;
  bullets: string[];
  footerNote: string;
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
  websiteArticle?: WebsiteArticleAsset;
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

export interface BrandMonitor {
  id: string;
  brand_name: string;
  website_url: string;
  product_description: string;
  target_audience: string;
  goal: PromoGoal;
  tone: ContentTone;
  last_content_hash: string;
  push_enabled: boolean;
  push_hour: number;
  webhook_url: string;
  notify_email: string;
  last_pushed_at: string | null;
  created_at: string;
  updated_at: string;
  recent_push_count_14d?: number;
  recent_angle_count_14d?: number;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  plan_tier: 'free_trial' | 'personal' | 'agency';
  max_brands: number;
  plan_expires_at: string;
}

export interface SubscriptionStatus {
  active: boolean;
  daysLeft: number;
  planTier: string;
  planLabel: string;
  maxBrands: number;
  expiresAt: string;
}

export interface DailyPushRecord {
  id: string;
  brand_id: string | null;
  brand_name: string;
  website_url: string;
  event_title: string;
  event_badge: string;
  angle_titles: string[];
  assets: GeneratedAssets;
  audit_score: number;
  push_status: 'saved' | 'pushed' | 'failed';
  push_channels: string[];
  created_at: string;
}
