import React, { useState } from 'react';
import { ArrowUpRight, Trash2, Calendar, ArrowLeft } from 'lucide-react';
import { BrandMonitor, DailyPushRecord } from '../types';

interface PushHistoryViewProps {
  pushes: DailyPushRecord[];
  brands: BrandMonitor[];
  onOpenPush: (record: DailyPushRecord) => void;
  onDeletePush: (id: string) => Promise<void>;
  onGoCreate: () => void;
}

export const PushHistoryView: React.FC<PushHistoryViewProps> = ({
  pushes,
  brands,
  onOpenPush,
  onDeletePush,
  onGoCreate,
}) => {
  const [filterBrandId, setFilterBrandId] = useState<string>('all');

  const filtered =
    filterBrandId === 'all' ? pushes : pushes.filter((p) => p.brand_id === filterBrandId);

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="mx-auto w-full max-w-[920px] pt-4 pb-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12.5px] text-[#5e6473]">
            <button
              type="button"
              onClick={onGoCreate}
              className="inline-flex items-center gap-1 font-medium text-[#414654] transition hover:text-[#111318]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回工作台
            </button>
            <span className="text-[#bfc5d2]">/</span>
            <span>14 天卖点去重记忆</span>
          </div>
          <h1 className="font-display mt-2 text-[28px] font-medium text-[#111318]">官方推送库</h1>
        </div>

        {/* 极简品牌筛选条 */}
        {brands.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterBrandId('all')}
              className={`rounded-full px-3 py-1 text-[12.5px] transition ${
                filterBrandId === 'all'
                  ? 'bg-[#111318] font-medium text-white'
                  : 'border border-[#e4e6ec] bg-white text-[#5e6473] hover:text-[#111318]'
              }`}
            >
              全部 ({pushes.length})
            </button>
            {brands.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setFilterBrandId(b.id)}
                className={`rounded-full px-3 py-1 text-[12.5px] transition ${
                  filterBrandId === b.id
                    ? 'bg-[#111318] font-medium text-white'
                    : 'border border-[#e4e6ec] bg-white text-[#5e6473] hover:text-[#111318]'
                }`}
              >
                {b.brand_name}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="studio-surface rounded-2xl py-16 text-center">
          <p className="text-[14px] text-[#5e6473]">暂无归档的官方发布包</p>
          <p className="mt-1.5 text-[12.5px] text-[#7d8394]">
            在工作台生成物料后点击「归档入库」，系统会自动记录并用于近 14 天角度去重
          </p>
          <button
            type="button"
            onClick={onGoCreate}
            className="mt-5 rounded-full bg-[#111318] px-4 py-2 text-[13px] font-medium text-white"
          >
            前往生成今日官方物料
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const headline =
              item.assets?.websiteArticle?.title ||
              item.assets?.xiaohongshu?.titles?.[0]?.title ||
              item.angle_titles?.[0] ||
              `${item.brand_name} 官方发布包`;
            return (
              <div
                key={item.id}
                className="studio-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4 transition hover:border-[#bfc5d2]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#7d8394] tabular-nums">
                    <span className="font-medium text-[#111318]">{item.brand_name}</span>
                    <span>·</span>
                    <span>{formatTime(item.created_at)}</span>
                    {item.event_title && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f5f8] px-2 py-0.5 text-[11.5px] text-[#414654]">
                          <Calendar className="h-3 w-3" />
                          {item.event_title}
                        </span>
                      </>
                    )}
                    <span className="rounded-full bg-[#eef7f3] px-2 py-0.5 text-[11px] font-medium text-[#0d7654]">
                      质检 {item.audit_score} 分
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-[15px] font-medium text-[#111318]">{headline}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDeletePush(item.id)}
                    className="rounded-lg p-2 text-[#7d8394] transition hover:bg-red-50 hover:text-[#c92a3e]"
                    title="删除记录"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPush(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#e4e6ec] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#111318] transition hover:border-[#111318]"
                  >
                    打开预览
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
