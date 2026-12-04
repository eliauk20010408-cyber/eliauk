import React from 'react';
import { X, Key, Cpu, Sparkles, Info, ExternalLink } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  hasServerApiKey: boolean;
}

const TEXT_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen（推荐 · 高性价比）' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon（更强洞察 · 稍贵）' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash（极速低价）' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash（经典高性价比）' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro（深度推理）' },
];

const IMAGE_MODELS = [
  { id: 'gemini-3.1-flash-image', label: 'Nano Banana 2 (gemini-3.1-flash-image)' },
  { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1 (gemini-nano-banana-2.1)' },
  { id: 'gemini-2.5-flash-image', label: 'Nano Banana (gemini-2.5-flash-image)' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onChange,
  hasServerApiKey,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Key className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">Gemini API 与模型设置</h2>
              <p className="text-xs text-stone-500">支持免费演示体验，或填入 API Key 接入真实模型</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* 运行模式切换 */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-semibold text-stone-800">演示模式（免 API Key 体验）</span>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...settings, demoMode: !settings.demoMode })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.demoMode ? 'bg-rose-600' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.demoMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
              开启后无需 API Key 即可跑通完整流程并下载小红书卡片/抖音脚本（适合给合伙人快速演示）；关闭后将调用真实的 Google Gemini 模型。
            </p>
          </div>

          {/* API Key 输入 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-stone-800">Gemini API Key</label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
              >
                去 Google AI Studio 获取 Key <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              type="password"
              value={settings.apiKey}
              onChange={(e) =>
                onChange({
                  ...settings,
                  apiKey: e.target.value,
                  demoMode: e.target.value.trim() ? false : settings.demoMode,
                })
              }
              placeholder={
                hasServerApiKey
                  ? '后端 .env 已配置默认 Key（此处留空将使用后端配置）'
                  : '粘贴 AIza... 开头的 Gemini API Key'
              }
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-stone-400">
              Key 仅保存在您本机浏览器的 localStorage 中，并通过本地代理发送至 Google API。
            </p>
          </div>

          {/* 模型选择 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                <Cpu className="h-3.5 w-3.5 text-stone-500" />
                洞察与文案模型
              </label>
              <select
                value={settings.textModel}
                onChange={(e) => onChange({ ...settings, textModel: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 focus:border-rose-500 focus:outline-none"
              >
                {TEXT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                <Cpu className="h-3.5 w-3.5 text-stone-500" />
                AI 配图模型（可选）
              </label>
              <select
                value={settings.imageModel}
                onChange={(e) => onChange({ ...settings, imageModel: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 focus:border-rose-500 focus:outline-none"
              >
                {IMAGE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 会员与 API 计费温馨提示 */}
          <div className="flex gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs leading-relaxed text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <span className="font-semibold">关于 Google AI Ultra 会员与 API 额度提醒：</span>
              Google AI Ultra 赠送的积分主要用于 Gemini 网页/Flow/Antigravity 等产品；网站后台调用的 Gemini API 需要在{' '}
              <span className="font-medium underline">Google AI Studio</span> 申请 API Key（带有免费试用额度，按量付费也极便宜，跑一次完整洞察+文案约 ¥0.01～¥0.03）。
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl bg-stone-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-stone-800"
          >
            保存并返回
          </button>
        </div>
      </div>
    </div>
  );
};
