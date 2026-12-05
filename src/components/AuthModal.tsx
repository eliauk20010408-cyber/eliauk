import React, { useState } from 'react';
import { X, LogOut, ShieldCheck } from 'lucide-react';
import { AuthUser, SubscriptionStatus } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  subscription: SubscriptionStatus | null;
  onAuthenticated: (user: AuthUser, subscription: SubscriptionStatus) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  user,
  subscription,
  onAuthenticated,
  onLogout,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const resp = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          ...(mode === 'register' ? { displayName } : {}),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || (mode === 'login' ? '登录失败' : '注册失败'));
      }
      setAuthToken(data.token);
      onAuthenticated(data.user, data.subscription);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-sm rounded-2xl border border-[#e4e6ec] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e4e6ec] px-5 py-4">
          <h2 className="text-[15px] font-medium text-[#111318]">
            {user ? '账号与订阅状态' : mode === 'login' ? '登录推流官' : '注册账号'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#7d8394] hover:bg-[#f4f5f7] hover:text-[#111318]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user && subscription ? (
          <div className="space-y-4 p-5">
            <div className="rounded-xl border border-[#e4e6ec] bg-[#f8f9fb] p-4">
              <div className="text-[14px] font-medium text-[#111318]">{user.display_name}</div>
              <div className="mt-0.5 text-[12.5px] text-[#5e6473]">{user.email}</div>

              <div className="mt-4 space-y-2 border-t border-[#e4e6ec] pt-3 text-[12.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#5e6473]">当前套餐</span>
                  <span className="font-medium text-[#111318]">{subscription.planLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5e6473]">托管上限</span>
                  <span className="font-medium text-[#111318] tabular-nums">{subscription.maxBrands} 个品牌</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5e6473]">有效期状态</span>
                  <span
                    className={`font-medium tabular-nums ${
                      subscription.active ? 'text-[#0d7654]' : 'text-[#c92a3e]'
                    }`}
                  >
                    {subscription.active ? `正常 · 剩余 ${subscription.daysLeft} 天` : '已到期（已熔断）'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthToken('');
                onLogout();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e4e6ec] bg-white py-2.5 text-[13px] font-medium text-[#414654] transition hover:border-[#bfc5d2] hover:text-[#111318]"
            >
              <LogOut className="h-3.5 w-3.5" />
              退出登录
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            {/* 登录 / 注册切换 */}
            <div className="grid grid-cols-2 rounded-xl bg-[#f4f5f7] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-[13px] transition ${
                  mode === 'login' ? 'bg-white font-medium text-[#111318] shadow-2xs' : 'text-[#5e6473]'
                }`}
              >
                登录
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-[13px] transition ${
                  mode === 'register' ? 'bg-white font-medium text-[#111318] shadow-2xs' : 'text-[#5e6473]'
                }`}
              >
                注册（送 3 天）
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-[#c92a3e]">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-[12px] text-[#5e6473]">称呼 / 品牌团队名（选填）</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="如：稿达编辑部"
                  className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13.5px] text-[#111318] focus:border-[#111318] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[12px] text-[#5e6473]">邮箱</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13.5px] text-[#111318] focus:border-[#111318] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] text-[#5e6473]">密码</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                className="w-full rounded-lg border border-[#e4e6ec] px-3 py-2 text-[13.5px] text-[#111318] focus:border-[#111318] focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div className="flex items-center gap-1.5 text-[11.5px] text-[#5e6473]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0d7654]" />
                <span>注册即享独立品牌库与 3 天体验期，到期自动停推不扣费</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#111318] py-2.5 text-[13.5px] font-medium text-white transition hover:bg-[#2a2e38] disabled:opacity-40"
            >
              {submitting ? '请稍候…' : mode === 'login' ? '立即登录' : '创建账号并开始体验'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
