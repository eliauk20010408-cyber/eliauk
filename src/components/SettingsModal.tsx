import React from 'react';
import { X, Key, Cpu, Info, ExternalLink } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-xl border border-[#E6E8EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFF0F3] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E8EC] bg-[#F7F8FA] text-[#09090B]">
              <Key className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#09090B]">模型与 API 凭据设置</h2>
              <p className="text-xs text-[#71717A]">支持零成本演示预览，或接入 Google Gemini API 实时生成</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[#71717A] transition hover:bg-[#F4F5F7] hover:text-[#09090B]"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* 运行模式切换 */}
          <div className="rounded-lg border border-[#E6E8EC] bg-[#FAFAFB] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#09090B]">演示模式（无需 API Key 预览完整链路）</span>
              <button
                type="button"
                onClick={() => onChange({ ...settings, demoMode: !settings.demoMode })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  settings.demoMode ? 'bg-[#09090B]' : 'bg-[#D4D4D8]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    settings.demoMode ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717A]">
              开启时使用内置官方演示成稿跑通全流程；关闭后由本地后端调用真实的 Google Gemini 模型。
            </p>
          </div>

          {/* API Key 输入 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#27272A]">Gemini API Key</label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#414654] hover:text-[#111318] hover:underline"
              >
                前往 Google AI Studio 获取 <ExternalLink className="h-3 w-3" />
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
                  ? '后端 .env 已配置默认 Key（此处留空即自动使用）'
                  : '粘贴 AIza... 开头的 Gemini API Key'
              }
              className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#09090B] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#71717A]">
              凭据仅存于本机浏览器 localStorage，经由本地后端代理转发，不写入代码仓库。
            </p>
          </div>

          {/* 模型选择 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#27272A]">
                <Cpu className="h-3.5 w-3.5 text-[#71717A]" />
                选题与撰稿模型
              </label>
              <select
                value={settings.textModel}
                onChange={(e) => onChange({ ...settings, textModel: e.target.value })}
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
              >
                {TEXT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#27272A]">
                <Cpu className="h-3.5 w-3.5 text-[#71717A]" />
                配图生成模型（可选）
              </label>
              <select
                value={settings.imageModel}
                onChange={(e) => onChange({ ...settings, imageModel: e.target.value })}
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-2 text-xs text-[#09090B] focus:border-[#09090B] focus:outline-none"
              >
                {IMAGE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2.5 rounded-lg border border-[#E6E8EC] bg-[#F7F8FA] p-3 text-xs leading-relaxed text-[#52525B]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717A]" />
            <div>
              单次完整选题与多渠道官方物料生成成本约 <span className="font-mono font-semibold text-[#09090B]">¥0.01～¥0.03</span>，可在顶部状态栏实时核算费用。
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#EFF0F3] px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg bg-[#09090B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
          >
            保存并返回
          </button>
        </div>
      </div>
    </div>
  );
};
