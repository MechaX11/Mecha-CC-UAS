import { useCallback, useEffect, useState } from 'react';
import { LayoutGrid, List, Search } from 'lucide-react';
import type { BucketRecord, FileRecord } from '../types.ts';
import { fetchFiles } from '../lib/api.ts';
import { FileBrowserView } from '../components/FileBrowserView.tsx';

interface AllFilesPageProps {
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

export function AllFilesPage({
  buckets,
  isAdmin,
  refreshTick,
  onNavigate,
  onPreviewFile,
  onRenameFile,
  onDeleteFile,
}: AllFilesPageProps) {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedBucket, setSelectedBucket] = useState<string>('');
  const [searchText, setSearchText] = useState('');
  const [sortOption, setSortOption] = useState<string>('uploadedAt:desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sort, order] = sortOption.split(':');
    try {
      const list = await fetchFiles({
        bucketId: selectedBucket || undefined,
        type: selectedType,
        q: searchText.trim() || undefined,
        sort,
        order,
      });
      setFiles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar file.');
    } finally {
      setLoading(false);
    }
  }, [selectedBucket, selectedType, searchText, sortOption]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles, refreshTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">Semua File</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Jelajahi, saring, urutkan, dan pratinjau seluruh dokumen dari semua bucket.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/60 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="Tampilan daftar"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'list' ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Tampilan grid"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'grid' ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter & Sorting Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented File Type Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F8F9FC] rounded-lg border border-slate-200">
            {FILE_TYPES.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedType === tab.id
                    ? 'bg-white text-[#1E293B] shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search, Bucket, and Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Saring nama file..."
                aria-label="Saring nama file"
                className="w-full rounded-lg border border-slate-200 bg-[#F8F9FC] pl-9 pr-3 py-2 text-xs text-[#1E293B] focus:bg-white focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter bucket"
              value={selectedBucket}
              onChange={(e) => setSelectedBucket(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            >
              <option value="">Semua Bucket</option>
              {buckets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.displayName}
                </option>
              ))}
            </select>

            <select
              aria-label="Urutkan file"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            >
              <option value="uploadedAt:desc">Terbaru diunggah</option>
              <option value="uploadedAt:asc">Terlama diunggah</option>
              <option value="name:asc">Nama (A – Z)</option>
              <option value="name:desc">Nama (Z – A)</option>
              <option value="size:desc">Ukuran terbesar</option>
              <option value="size:asc">Ukuran terkecil</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />
      ) : files.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#1E293B]">Tidak ada file yang sesuai filter</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Ubah kata kunci, pilihan bucket, atau tipe dokumen untuk melihat hasil lainnya.
          </p>
        </div>
      ) : (
        <FileBrowserView
          files={files}
          viewMode={viewMode}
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
