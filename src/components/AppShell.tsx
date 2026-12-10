import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity,
  Cloud,
  Database,
  Files,
  FolderOpen,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AuthStatus, BucketRecord, StorageStats } from '../types.ts';
import { formatBytes } from '../lib/format.ts';

interface AppShellProps {
  currentPath: string;
  buckets: BucketRecord[];
  stats: StorageStats | null;
  authStatus: AuthStatus;
  searchQuery: string;
  onNavigate: (path: string) => void;
  onSearchSubmit: (query: string) => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  currentPath,
  buckets,
  stats,
  authStatus,
  searchQuery,
  onNavigate,
  onSearchSubmit,
  onLogout,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [queryInput, setQueryInput] = useState(searchQuery);

  useEffect(() => {
    setQueryInput(searchQuery);
  }, [searchQuery]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(queryInput.trim());
    setDrawerOpen(false);
  };

  const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard, active: currentPath === '/' },
    {
      label: 'Buckets',
      path: '/buckets',
      icon: Database,
      active: currentPath === '/buckets' || currentPath.startsWith('/buckets/'),
    },
    { label: 'Semua File', path: '/files', icon: Files, active: currentPath === '/files' },
    { label: 'Aktivitas', path: '/activity', icon: Activity, active: currentPath === '/activity' },
  ];

  const usedBytes = stats?.totalSizeBytes ?? 0;
  const maxBytes = stats?.maxQuotaBytes ?? 100 * 1024 * 1024;
  const usedPct = Math.min(100, Math.max(usedBytes > 0 ? 2 : 0, Math.round((usedBytes / maxBytes) * 100)));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('/');
            setDrawerOpen(false);
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#6366F1] text-white flex items-center justify-center">
            <Cloud className="w-4.5 h-4.5" />
          </span>
          <span className="text-base font-bold tracking-tight text-[#1E293B]">MechaStorage</span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Navigasi utama" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  onNavigate(item.path);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  item.active
                    ? 'bg-indigo-50 text-[#4F46E5]'
                    : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B]">Buckets</span>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">{buckets.length}</span>
          </div>
          <div className="space-y-1">
            {buckets.map((bucket) => {
              const bucketUrl = `/buckets/${bucket.id}`;
              const isSelected = currentPath === bucketUrl || currentPath.startsWith(`${bucketUrl}/`);
              return (
                <button
                  key={bucket.id}
                  type="button"
                  onClick={() => {
                    onNavigate(bucketUrl);
                    setDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/70 text-[#4F46E5] font-medium'
                      : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span className="truncate">{bucket.displayName}</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums shrink-0">{bucket.fileCount}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 bg-[#F8F9FC]/60 shrink-0">
        <div className="flex items-center justify-between text-xs font-medium text-[#1E293B]">
          <span>Storage Used</span>
          <span className="font-mono tabular-nums text-[#64748B]">{usedPct}%</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full rounded-full bg-[#6366F1] transition-all duration-200" style={{ width: `${usedPct}%` }} />
        </div>
        <p className="mt-2 text-xs text-[#64748B] font-mono tabular-nums">
          {formatBytes(usedBytes)} / {formatBytes(maxBytes)}
        </p>
        {stats && (
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {stats.totalBuckets} bucket · {stats.totalFolders} folder · {stats.totalFiles} file
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FC] text-[#1E293B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Mobile Menu + Brand/Section */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden text-base font-bold tracking-tight text-[#1E293B] whitespace-nowrap">
              MechaStorage
            </span>
            <span className="hidden lg:inline text-sm font-medium text-[#64748B] whitespace-nowrap">
              Universitas Pamulang · Repositori Cloud
            </span>
          </div>

          {/* Zone 2: Global Cross-Bucket Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:flex items-center relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Cari nama file lintas bucket..."
              aria-label="Cari nama file lintas bucket"
              className="w-full rounded-lg border border-slate-200 bg-[#F8F9FC] pl-9 pr-16 py-2 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:bg-white focus:border-[#6366F1] focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="absolute right-1.5 px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#1E293B] rounded-md hover:bg-slate-100 transition-colors"
            >
              Cari
            </button>
          </form>

          {/* Zone 3: Primary Account / Admin Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/search')}
              aria-label="Buka pencarian"
              className="sm:hidden p-2 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100"
            >
              <Search className="w-5 h-5" />
            </button>

            {authStatus.authenticated ? (
              <div className="flex items-center gap-2.5">
                <div className="hidden md:flex items-center gap-1.5 text-xs text-[#1E293B]">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span className="max-w-[170px] truncate font-medium">{authStatus.adminEmail}</span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Admin</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
