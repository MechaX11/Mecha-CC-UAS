import { useCallback, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import type { ActivityAction, ActivityLogRecord } from '../types.ts';
import { fetchActivityLogs } from '../lib/api.ts';
import { formatDateTime } from '../lib/format.ts';

interface ActivityPageProps {
  refreshTick: number;
}

const ACTION_LABELS: Record<ActivityAction, string> = {
  CREATE_BUCKET: 'Buat Bucket',
  DELETE_BUCKET: 'Hapus Bucket',
  CREATE_FOLDER: 'Buat Folder',
  DELETE_FOLDER: 'Hapus Folder',
  UPLOAD_FILE: 'Upload File',
  RENAME_FILE: 'Ubah Nama File',
  DELETE_FILE: 'Hapus File',
  SEED_SYSTEM: 'Inisialisasi Sistem',
};

const TARGET_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'bucket', label: 'Bucket' },
  { id: 'folder', label: 'Folder' },
  { id: 'file', label: 'File' },
] as const;

export function ActivityPage({ refreshTick }: ActivityPageProps) {
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchActivityLogs(150);
      setLogs(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat aktivitas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs, refreshTick]);

  const filteredLogs = filter === 'all' ? logs : logs.filter((log) => log.targetType === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Riwayat Aktivitas</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Catatan kronologis perubahan bucket, folder, dan dokumen yang tercatat di server.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white rounded-lg border border-slate-200 self-start sm:self-auto">
          {TARGET_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === tab.id ? 'bg-[#F8F9FC] text-[#1E293B] font-semibold' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Activity className="w-8 h-8 text-[#64748B] mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#1E293B]">Belum ada catatan aktivitas untuk kategori ini</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F9FC] text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Aktivitas</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4 hidden md:table-cell">Keterangan</th>
                  <th className="py-3 px-4 text-right">Aktor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#1E293B] whitespace-nowrap">
                      <span
                        className={
                          log.action.startsWith('DELETE')
                            ? 'text-[#DC2626]'
                            : log.action.startsWith('CREATE') || log.action === 'UPLOAD_FILE'
                              ? 'text-[#16A34A]'
                              : 'text-[#1E293B]'
                        }
                      >
                        {ACTION_LABELS[log.action]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#1E293B] max-w-[220px] truncate">
                      {log.targetName}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] hidden md:table-cell">
                      {log.detail}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[#64748B] whitespace-nowrap">
                      {log.actor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
