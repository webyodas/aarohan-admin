import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { getPublicSiteUrl } from '../services/api';

interface AdminLoginProps {
  onSuccess: () => void;
}

const VALID_USERNAME = 'admin';
const VALID_PASSCODE = 'aarohan@2026';

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState('admin');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (username.trim().toLowerCase() === VALID_USERNAME && passcode === VALID_PASSCODE) {
      onSuccess();
      return;
    }
    setError('Invalid admin ID or passcode. Please check and try again.');
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F6FAFF] px-4 py-10 text-[#062357]">
      <div className="w-full max-w-md rounded-3xl border border-[#062357]/12 bg-white p-6 shadow-xl shadow-[#062357]/8 sm:p-8">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aarohan-emblem.png"
            alt="Aarohan emblem"
            width={40}
            height={32}
            className="h-9 w-auto object-contain"
          />
          <span className="h-7 w-px bg-[#062357]/18" aria-hidden="true" />
          <div>
            <img
              src="/assets/aarohan-wordmark-dark.png"
              alt="Aarohan"
              width={126}
              height={18}
              className="h-4 w-auto object-contain object-left"
            />
            <p className="mt-0.5 text-xs font-medium text-[#526A92]">Admin Desk</p>
          </div>
        </div>

        <div className="mt-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E4] px-3 py-1 text-xs font-semibold text-[#B94E00]">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Counsellor &amp; Appointments Management</span>
          </span>
          <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-[#062357]">
            Sign in to Aarohan Admin
          </h1>
          <p className="mt-1.5 text-sm text-[#2B436E]">
            Review appointment leads and manage active counsellors.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-semibold text-[#062357]">
              Admin ID
            </label>
            <input
              id="admin-user"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-4 py-3 text-sm font-medium text-[#062357]"
              placeholder="admin…"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#062357]">
              Passcode
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-pass"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] py-3 pl-4 pr-11 text-sm font-medium text-[#062357]"
                placeholder="Enter passcode…"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#526A92] hover:text-[#062357]"
              >
                {showPasscode ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="admin-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#062357] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#062357]/15 hover:bg-[#0B357E]"
          >
            <Lock className="h-4 w-4 text-[#FF941A]" strokeWidth={2.1} aria-hidden="true" />
            <span>Open Admin Desk</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#062357]/10 pt-5 text-xs text-[#526A92]">
          <span>Aarohan Counselling Center</span>
          <a
            href={getPublicSiteUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#1669D9] hover:text-[#062357]"
          >
            <span>Public Website</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
