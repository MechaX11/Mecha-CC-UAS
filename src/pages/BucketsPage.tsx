import { ArrowUpRight, Database, Plus, Trash2 } from 'lucide-react';
import type { BucketRecord } from '../types.ts';
import { formatBytes, formatShortDate } from '../lib/format.ts';

interface BucketsPageProps {
  buckets: BucketRecord[];
  loading: boolean;
  isAdmin: boolean;
  onNavigate: (path: string) => void;
  onOpenCreateBucket: () => void;
  onDeleteBucket: (bucket: BucketRecord) => void;
}

export function BucketsPage({
  buckets,
  loading,
  isAdmin,
  onNavigate,
  onOpenCreateBucket,
  onDeleteBucket,
}: BucketsPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Daftar Bucket</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Kelola wadah penyimpanan objek terisolasi untuk setiap kategori dokumen akademik.
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={onOpenCreateBucket}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Bucket</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Masuk Admin untuk Kelola</span>
          </button>
        )}
      </div>

      {loading && buckets.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="h-44 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : buckets.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Database className="w-9 h-9 text-[#64748B] mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#1E293B]">Belum ada bucket</h2>
          <p className="mt-1 text-sm text-[#64748B]">Buat bucket pertama untuk menyimpan folder dan dokumen.</p>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenCreateBucket}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5]"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Bucket Baru</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {buckets.map((bucket) => (
            <div
              key={bucket.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 text-[#6366F1] flex items-center justify-center shrink-0">
                      <Database className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#1E293B] truncate">{bucket.displayName}</h2>
                      <p className="text-xs font-mono text-[#64748B] truncate">{bucket.name}</p>
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteBucket(bucket)}
                      title="Hapus bucket kosong"
                      aria-label={`Hapus bucket ${bucket.displayName}`}
                      className="p-2 text-[#64748B] hover:text-[#DC2626] hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm text-[#64748B] line-clamp-2 leading-relaxed">{bucket.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
                  <span>{bucket.folderCount} folder</span>
                  <span aria-hidden="true">·</span>
                  <span>{bucket.fileCount} file</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatBytes(bucket.totalSize)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(`/buckets/${bucket.id}`)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6366F1] hover:text-[#4F46E5] whitespace-nowrap shrink-0"
                >
                  <span>Buka</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[11px] text-[#64748B] font-mono tabular-nums -mt-2">
                Dibuat {formatShortDate(bucket.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
