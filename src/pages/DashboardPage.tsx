import { ArrowRight, Database, FileText, Folder, HardDrive, Plus } from 'lucide-react';
import type { BucketRecord, FileRecord, StorageStats } from '../types.ts';
import { formatBytes } from '../lib/format.ts';
import { FileBrowserView } from '../components/FileBrowserView.tsx';

interface DashboardPageProps {
  stats: StorageStats | null;
  buckets: BucketRecord[];
  recentFiles: FileRecord[];
  loading: boolean;
  isAdmin: boolean;
  onNavigate: (path: string) => void;
  onOpenCreateBucket: () => void;
  onPreviewFile: (file: FileRecord) => void;
  onRenameFile: (file: FileRecord) => void;
  onDeleteFile: (file: FileRecord) => void;
}

export function DashboardPage({
  stats,
  buckets,
  recentFiles,
  loading,
  isAdmin,
  onNavigate,
  onOpenCreateBucket,
  onPreviewFile,
  onRenameFile,
  onDeleteFile,
}: DashboardPageProps) {
  const kpis = [
    {
      label: 'Total Bucket',
      value: stats ? String(stats.totalBuckets) : '0',
      sub: 'Wadah penyimpanan aktif',
      icon: Database,
    },
    {
      label: 'Total Folder',
      value: stats ? String(stats.totalFolders) : '0',
      sub: 'Direktori terstruktur',
      icon: Folder,
    },
    {
      label: 'Total File',
      value: stats ? String(stats.totalFiles) : '0',
      sub: 'Dokumen akademik valid',
      icon: FileText,
    },
    {
      label: 'Kapasitas Terpakai',
      value: stats ? formatBytes(stats.totalSizeBytes) : '0 B',
      sub: stats ? `dari kuota ${formatBytes(stats.maxQuotaBytes)}` : 'Menghitung kuota',
      icon: HardDrive,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Overview Penyimpanan</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Ringkasan statistik aktual bucket, struktur folder, dan dokumen akademik terbaru.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (isAdmin ? onOpenCreateBucket() : onNavigate('/login'))}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdmin ? 'Buat Bucket' : 'Masuk untuk Kelola'}</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <section aria-label="Statistik penyimpanan">
        {loading && !stats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-28 rounded-xl border border-slate-200 bg-white p-5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                    <Icon className="w-4 h-4 text-[#6366F1]" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">{item.sub}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bucket Storage Section */}
      <section aria-label="Daftar bucket penyimpanan" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1E293B]">Bucket Storage</h2>
          <button
            type="button"
            onClick={() => onNavigate('/buckets')}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#6366F1] hover:text-[#4F46E5] transition-colors"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && buckets.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="h-36 rounded-xl border border-slate-200 bg-white p-4 animate-pulse" />
            ))}
          </div>
        ) : buckets.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#1E293B]">Belum ada bucket tersedia</p>
            <p className="mt-1 text-xs text-[#64748B]">Buat bucket pertama untuk mulai mengorganisir dokumen.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {buckets.map((bucket) => (
              <button
                key={bucket.id}
                type="button"
                onClick={() => onNavigate(`/buckets/${bucket.id}`)}
                className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#6366F1]/50 hover:bg-indigo-50/20 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-lg bg-indigo-50 text-[#6366F1] flex items-center justify-center shrink-0">
                      <Database className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#64748B]">
                      {formatBytes(bucket.totalSize)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[#1E293B] truncate">{bucket.displayName}</h3>
                  <p className="mt-0.5 text-xs font-mono text-[#64748B] truncate">{bucket.name}</p>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
                  <span>{bucket.folderCount} folder</span>
                  <span aria-hidden="true">·</span>
                  <span>{bucket.fileCount} file</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recent Files Section */}
      <section aria-label="File terbaru" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1E293B]">File Terbaru</h2>
          <button
            type="button"
            onClick={() => onNavigate('/files')}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#6366F1] hover:text-[#4F46E5] transition-colors"
          >
            <span>Semua File</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && recentFiles.length === 0 ? (
          <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />
        ) : recentFiles.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#1E293B]">Belum ada dokumen yang diunggah</p>
            <p className="mt-1 text-xs text-[#64748B]">Pilih salah satu bucket untuk mulai mengunggah dokumen.</p>
          </div>
        ) : (
          <FileBrowserView
            files={recentFiles}
            viewMode="list"
            isAdmin={isAdmin}
            showBucketColumn={true}
            onPreview={onPreviewFile}
            onRename={onRenameFile}
            onDelete={onDeleteFile}
            onBucketClick={(bucketId) => onNavigate(`/buckets/${bucketId}`)}
          />
        )}
      </section>
    </div>
  );
}
