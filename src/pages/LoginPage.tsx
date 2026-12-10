import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import type { AuthStatus } from '../types.ts';
import { loginAdminAccount, setupAdminAccount } from '../lib/api.ts';

interface LoginPageProps {
  authStatus: AuthStatus;
  onSuccess: (email: string) => void;
  onNavigate: (path: string) => void;
}

export function LoginPage({ authStatus, onSuccess, onNavigate }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authStatus.authenticated) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#16A34A] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1E293B]">Sesi Administrator Aktif</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Anda masuk sebagai <span className="font-medium text-[#1E293B]">{authStatus.adminEmail}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isSetupMode = authStatus.setupRequired;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSetupMode && password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isSetupMode
        ? await setupAdminAccount(email, password)
        : await loginAdminAccount(email, password);
      onSuccess(res.email);
      onNavigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#1E293B] mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Dashboard</span>
      </button>

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-[#6366F1] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#1E293B]">
              {isSetupMode ? 'Aktivasi Administrator Perdana' : 'Masuk Administrator'}
            </h1>
            <p className="text-xs text-[#64748B]">
              {isSetupMode
                ? 'Tetapkan kredensial admin untuk mengelola bucket dan file.'
                : 'Akses penuh untuk membuat, mengubah, dan menghapus data.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Email Administrator
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan Email Anda"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              {isSetupMode ? 'Buat Kata Sandi (Min. 6 Karakter)' : 'Kata Sandi'}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={6}
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {isSetupMode && (
            <div>
              <label htmlFor="admin-password-confirm" className="block text-sm font-medium text-[#1E293B] mb-1.5">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isSetupMode ? 'Aktifkan & Masuk' : 'Masuk Sekarang'}</span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-[#64748B] leading-relaxed">
          Pengunjung publik tidak perlu masuk untuk menelusuri bucket, mencari dokumen, mempratinjau PDF/JPG, atau mengunduh berkas simulasi.
        </div>
      </div>
    </div>
  );
}
