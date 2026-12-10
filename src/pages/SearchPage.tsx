import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import type { BucketRecord, FileRecord } from '../types.ts';
import { searchFilesApi } from '../lib/api.ts';
import { FileBrowserView } from '../components/FileBrowserView.tsx';

interface SearchPageProps {
  initialQuery: string;
  buckets: BucketRecord[];
  isAdmin: boolean;
  refreshTick: number;
  onNavigate: (path: string) => void;
  onPreviewFile: (file: FileRecord) => void;
  onRenameFile: (file: FileRecord) => void;
  onDeleteFile: (file: FileRecord) => void;
}

const FILE_TYPES = [
  { id: 'all', label: 'Semua' },
  { id: 'pdf', label: 'PDF' },
  { id: 'docx', label: 'DOCX' },
  { id: 'xlsx', label: 'XLSX' },
  { id: 'jpg', label: 'JPG' },
] as const;

export function SearchPage({
  initialQuery,
  buckets,
  isAdmin,
  refreshTick,
  onNavigate,
  onPreviewFile,
  onRenameFile,
  onDeleteFile,
}: SearchPageProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedBucket, setSelectedBucket] = useState<string>('');
  const [results, setResults] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(initialQuery);
  }, [initialQuery]);

  const executeSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await searchFilesApi({
        q: initialQuery,
        type: selectedType,
        bucketId: selectedBucket || undefined,
      });
      setResults(res.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan pencarian.');
    } finally {
      setLoading(false);
    }
  }, [initialQuery, selectedType, selectedBucket]);

  useEffect(() => {
    void executeSearch();
  }, [executeSearch, refreshTick]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    onNavigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Pencarian Lintas Bucket</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Temukan dokumen secara cepat di seluruh bucket dan folder MechaStorage berdasarkan nama file.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Masukkan kata kunci nama file (mis. KRS, RPS, Modul, Mahasiswa)..."
              aria-label="Kata kunci pencarian file"
              className="w-full rounded-lg border border-slate-200 bg-[#F8F9FC] pl-10 pr-4 py-2.5 text-sm text-[#1E293B] focus:bg-white focus:border-[#6366F1] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
          >
            Cari Dokumen
          </button>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F8F9FC] rounded-lg border border-slate-200 self-start">
            {FILE_TYPES.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  selectedType === tab.id
                    ? 'bg-white text-[#1E293B] shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter berdasarkan bucket"
            value={selectedBucket}
            onChange={(e) => setSelectedBucket(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1E293B] focus:border-[#6366F1] focus:outline-none self-start sm:self-auto"
          >
            <option value="">Semua Bucket</option>
            {buckets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span>
          {initialQuery
            ? `Menampilkan ${results.length} hasil untuk "${initialQuery}"`
            : `Menampilkan seluruh ${results.length} dokumen terindeks`}
        </span>
      </div>

      {loading ? (
        <div className="h-56 rounded-xl border border-slate-200 bg-white animate-pulse" />
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Search className="w-8 h-8 text-[#64748B] mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#1E293B]">Hasil pencarian tidak ditemukan</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Tidak ada nama file yang cocok dengan kata kunci "{initialQuery}". Coba kata kunci yang lebih singkat.
          </p>
        </div>
      ) : (
        <FileBrowserView
          files={results}
          viewMode="list"
          isAdmin={isAdmin}
          showBucketColumn={true}
          onPreview={onPreviewFile}
          onRename={onRenameFile}
          onDelete={onDeleteFile}
          onBucketClick={(bucketId) => onNavigate(`/buckets/${bucketId}`)}
        />
      )}
    </div>
  );
}
