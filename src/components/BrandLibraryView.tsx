import React, { useState } from 'react';
import { Plus, ArrowUpRight, SlidersHorizontal, Trash2, X, Globe, Clock, ArrowLeft, Send } from 'lucide-react';
import { BrandMonitor } from '../types';

interface BrandLibraryViewProps {
  brands: BrandMonitor[];
  activeBrandId: string | null;
  storageMode: string;
  onBack: () => void;
  onUseBrand: (brand: BrandMonitor) => void;
  onCreateBrand: (payload: Partial<BrandMonitor>) => Promise<void>;
  onUpdateBrand: (id: string, patch: Partial<BrandMonitor>) => Promise<void>;
  onDeleteBrand: (id: string) => Promise<void>;
  onDispatchBrandNow: (id: string) => Promise<{
    brandName: string;
    matchedEvent: string;
    avoidedCount: number;
    auditScore: number;
    channels: string[];
  }>;
}

const EMPTY_FORM = {
  brand_name: '',
  website_url: '',
  product_description: '',
  target_audience: '',
  push_enabled: true,
  push_hour: 9,
  webhook_url: '',
  notify_email: '',
};

export const BrandLibraryView: React.FC<BrandLibraryViewProps> = ({
  brands,
  activeBrandId,
  storageMode,
  onBack,
  onUseBrand,
  onCreateBrand,
  onUpdateBrand,
  onDeleteBrand,
  onDispatchBrandNow,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  const handleDispatchNow = async (brandId: string) => {
    if (dispatchingId) return;
    setDispatchingId(brandId);
    setDispatchNotice(null);
    try {
      const res = await onDispatchBrandNow(brandId);
      setDispatchNotice(
        `已完成「${res.brandName}」自动推流：节点 ${res.matchedEvent} · 避开近 14 天 ${res.avoidedCount} 条历史 · 质检 ${res.auditScore} 分 · 已送达 [${res.channels.join(' / ')}]`
      );
    } catch (err) {
      setDispatchNotice(`推送提示：${err instanceof Error ? err.message : '执行失败'}`);
    } finally {
      setDispatchingId(null);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (b: BrandMonitor) => {
    setEditingId(b.id);
    setForm({
      brand_name: b.brand_name,
      website_url: b.website_url,
      product_description: b.product_description,
      target_audience: b.target_audience,
      push_enabled: b.push_enabled,
      push_hour: b.push_hour,
      webhook_url: b.webhook_url,
      notify_email: b.notify_email,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.brand_name.trim() || !form.product_description.trim()) {
      setFormError('请填写品牌名称与产品核心事实');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await onUpdateBrand(editingId, form);
      } else {
        await onCreateBrand(form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[920px] pt-4 pb-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12.5px] text-[#5e6473]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 font-medium text-[#414654] transition hover:text-[#111318]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回工作台
            </button>
            <span className="text-[#bfc5d2]">/</span>
            <span>{storageMode === 'supabase' ? 'Supabase 云端数据库' : '本地持久化存储'}</span>
          </div>
          <h1 className="font-display mt-2 text-[28px] font-medium text-[#111318]">品牌托管库</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#2a2e38]"
        >
          <Plus className="h-3.5 w-3.5" />
          托管新品牌
        </button>
      </div>

      {dispatchNotice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#e4e6ec] bg-white px-4 py-3 text-[12.5px] text-[#111318] shadow-2xs">
          <span>{dispatchNotice}</span>
          <button
            type="button"
            onClick={() => setDispatchNotice(null)}
            className="text-[#7d8394] hover:text-[#111318]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {brands.length === 0 ? (
        <div className="studio-surface rounded-2xl py-16 text-center">
          <p className="text-[14px] text-[#5e6473]">尚未托管任何品牌</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 rounded-full bg-[#111318] px-4 py-2 text-[13px] font-medium text-white"
          >
            添加第一个托管品牌
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {brands.map((b) => {
            const isCurrent = activeBrandId === b.id;
            const host = (b.website_url || '未填官网').replace(/^https?:\/\//, '').replace(/\/$/, '');
            return (
              <div
                key={b.id}
                className={`flex flex-col justify-between rounded-2xl bg-white p-5 transition ${
                  isCurrent ? 'border border-[#111318] shadow-sm' : 'border border-[#e4e6ec] hover:border-[#bfc5d2]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${b.push_enabled ? 'bg-[#0d7654]' : 'bg-[#bfc5d2]'}`}
                        />
                        <h3 className="truncate text-[16px] font-medium text-[#111318]">{b.brand_name}</h3>
                        {isCurrent && (
                          <span className="rounded-full bg-[#f3f5f8] px-2 py-0.5 text-[11px] text-[#414654]">
                            当前工作区
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#7d8394]">
                        <Globe className="h-3 w-3" />
                        <span className="truncate">{host}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateBrand(b.id, { push_enabled: !b.push_enabled })}
                      className="rounded-full border border-[#e4e6ec] bg-[#f4f5f7] px-2.5 py-1 text-[11.5px] text-[#414654] transition hover:border-[#bfc5d2] hover:text-[#111318]"
                    >
                      {b.push_enabled ? `每日 ${String(b.push_hour).padStart(2, '0')}:00` : '已暂停'}
                    </button>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#5e6473]">
                    {b.product_description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-[12px] text-[#7d8394] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      近 14 天已归档 {b.recent_push_count_14d || 0} 篇
                    </span>
                    <span>·</span>
                    <span>
                      推送通道：{b.webhook_url || b.notify_email ? '已配置' : '待配置'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#e4e6ec] pt-3.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] text-[#5e6473] transition hover:bg-[#f4f5f7] hover:text-[#111318]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      推送配置
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBrand(b.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] text-[#7d8394] transition hover:bg-red-50 hover:text-[#c92a3e]"
                      title="移除品牌"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={dispatchingId === b.id}
                      onClick={() => handleDispatchNow(b.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e4e6ec] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#111318] transition hover:border-[#111318] disabled:opacity-40"
                    >
                      <Send className="h-3 w-3" />
                      {dispatchingId === b.id ? '推送中…' : '立即推一次'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseBrand(b)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#2a2e38]"
                    >
                      载入
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 极简新建/编辑托管弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-2xl border border-[#e4e6ec] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e4e6ec] px-5 py-4">
              <h2 className="text-[15px] font-medium text-[#111318]">
                {editingId ? '编辑品牌与推送配置' : '托管新品牌'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-[#7d8394] hover:bg-[#f4f5f7] hover:text-[#111318]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 p-5">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-[#c92a3e]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] text-[#5e6473]">品牌名称 *</label>
                  <input
                    type="text"
                    value={form.brand_name}
                    onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                    placeholder="如：稿达"
                    className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13px] text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-[#5e6473]">官网链接</label>
                  <input
                    type="text"
                    value={form.website_url}
                    onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                    placeholder="https://igaoda.cn"
                    className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13px] text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] text-[#5e6473]">产品核心事实 *</label>
                <textarea
                  rows={3}
                  value={form.product_description}
                  onChange={(e) => setForm({ ...form, product_description: e.target.value })}
                  placeholder="简要说明产品定位、核心功能与可验证标准…"
                  className="w-full resize-none rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13px] leading-relaxed text-[#111318] focus:border-[#111318] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-[#e4e6ec] pt-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] text-[#5e6473]">企微 / 飞书 / 钉钉 Webhook</label>
                  <input
                    type="text"
                    value={form.webhook_url}
                    onChange={(e) => setForm({ ...form, webhook_url: e.target.value })}
                    placeholder="https://qyapi.weixin.qq.com/..."
                    className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13px] text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-[#5e6473]">每日收件邮箱</label>
                  <input
                    type="email"
                    value={form.notify_email}
                    onChange={(e) => setForm({ ...form, notify_email: e.target.value })}
                    placeholder="team@yourbrand.com"
                    className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13px] text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-[#f4f5f7] px-3.5 py-2.5">
                <label className="flex items-center gap-2 text-[13px] text-[#111318]">
                  <input
                    type="checkbox"
                    checked={form.push_enabled}
                    onChange={(e) => setForm({ ...form, push_enabled: e.target.checked })}
                    className="accent-[#111318]"
                  />
                  启用每日自动推送
                </label>
                <div className="flex items-center gap-2 text-[12.5px] text-[#5e6473]">
                  <span>推送时间</span>
                  <select
                    value={form.push_hour}
                    onChange={(e) => setForm({ ...form, push_hour: Number(e.target.value) })}
                    className="rounded-md border border-[#e4e6ec] bg-white px-2 py-1 text-[12.5px] text-[#111318]"
                  >
                    {[7, 8, 9, 10, 12, 15, 18, 20].map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e4e6ec] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-[#e4e6ec] px-3.5 py-1.5 text-[13px] text-[#5e6473] hover:bg-[#f4f5f7]"
              >
                取消
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="rounded-lg bg-[#111318] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#2a2e38] disabled:opacity-40"
              >
                {saving ? '保存中…' : '保存配置'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
