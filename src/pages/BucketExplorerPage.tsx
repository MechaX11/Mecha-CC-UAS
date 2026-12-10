import { useCallback, useEffect, useState, type DragEvent } from 'react';
import {
  ChevronRight,
  FolderPlus,
  LayoutGrid,
  List,
  Lock,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { BucketRecord, FileRecord, FolderRecord } from '../types.ts';
import { fetchBucketDetail, fetchFolderDetail } from '../lib/api.ts';
import { FileIcon } from '../components/FileIcon.tsx';
import { FileBrowserView } from '../components/FileBrowserView.tsx';

interface BucketExplorerPageProps {
  bucketId: string;
  folderPath: string;
  isAdmin: boolean;
  refreshTick: number;
  onNavigate: (path: string) => void;
  onOpenCreateFolder: (bucket: BucketRecord, parentFolder: FolderRecord | null) => void;
  onDeleteFolder: (folder: FolderRecord) => void;
  onOpenUpload: (bucket: BucketRecord, folder: FolderRecord | null, droppedFiles?: File[]) => void;
  onPreviewFile: (file: FileRecord) => void;
  onRenameFile: (file: FileRecord) => void;
  onDeleteFile: (file: FileRecord) => void;
}

export function BucketExplorerPage({
  bucketId,
  folderPath,
  isAdmin,
  refreshTick,
  onNavigate,
  onOpenCreateFolder,
  onDeleteFolder,
  onOpenUpload,
  onPreviewFile,
  onRenameFile,
  onDeleteFile,
}: BucketExplorerPageProps) {
  const [bucket, setBucket] = useState<BucketRecord | null>(null);
  const [currentFolder, setCurrentFolder] = useState<FolderRecord | null>(null);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [isDragOver, setIsDragOver] = useState(false);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (folderPath) {
        const res = await fetchFolderDetail(bucketId, folderPath);
        setBucket(res.bucket);
        setCurrentFolder(res.currentFolder);
        setFolders(res.folders);
        setFiles(res.files);
      } else {
        const res = await fetchBucketDetail(bucketId);
        setBucket(res.bucket);
        setCurrentFolder(null);
        setFolders(res.folders);
        setFiles(res.files);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat isi direktori.');
    } finally {
      setLoading(false);
    }
  }, [bucketId, folderPath]);

  useEffect(() => {
    void loadContent();
  }, [loadContent, refreshTick]);

  const pathSegments = folderPath ? folderPath.split('/').filter(Boolean) : [];

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!isAdmin || !bucket) return;
    if (e.dataTransfer.files?.length) {
      onOpenUpload(bucket, currentFolder, Array.from(e.dataTransfer.files));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 rounded-lg bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="h-56 rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (error || !bucket) {
    return (
      <div className="rounded-xl border border-rose-200 bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-[#1E293B]">Direktori tidak ditemukan</h1>
        <p className="mt-1.5 text-sm text-[#64748B]">{error || 'Bucket atau folder yang Anda cari tidak tersedia.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('/buckets')}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5]"
        >
          Kembali ke Daftar Bucket
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-[#64748B]">
        <button
          type="button"
          onClick={() => onNavigate('/buckets')}
          className="hover:text-[#1E293B] transition-colors"
        >
          Buckets
        </button>
        <ChevronRight className="w-4 h-4 shrink-0" />
        <button
          type="button"
          onClick={() => onNavigate(`/buckets/${bucket.id}`)}
          className={`transition-colors ${
            pathSegments.length === 0 ? 'font-semibold text-[#1E293B]' : 'hover:text-[#1E293B]'
          }`}
        >
          {bucket.displayName}
        </button>

        {pathSegments.map((seg, idx) => {
          const targetPath = pathSegments.slice(0, idx + 1).join('/');
          const isLast = idx === pathSegments.length - 1;
          return (
            <span key={targetPath} className="inline-flex items-center gap-1.5">
              <ChevronRight className="w-4 h-4 shrink-0" />
              <button
                type="button"
                onClick={() => onNavigate(`/buckets/${bucket.id}/${targetPath}`)}
                className={`transition-colors ${
                  isLast ? 'font-semibold text-[#1E293B]' : 'hover:text-[#1E293B]'
                }`}
              >
                {seg}
              </button>
            </span>
          );
        })}
      </nav>

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
            {currentFolder ? currentFolder.name : bucket.displayName}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {currentFolder
              ? `Folder di dalam ${bucket.name}/${currentFolder.path}`
              : `${bucket.description}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* View Toggle */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/60">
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

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onOpenCreateFolder(bucket, currentFolder)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Buat Folder</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenUpload(bucket, currentFolder)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Upload File</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Drag & Drop Dropzone (Admin) OR Read-only Notice (Public) */}
      {isAdmin ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => onOpenUpload(bucket, currentFolder)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenUpload(bucket, currentFolder);
            }
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
            isDragOver
              ? 'border-[#6366F1] bg-indigo-50/70'
              : 'border-slate-200 bg-white hover:border-[#6366F1]/50 hover:bg-indigo-50/20'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-sm">
            <UploadCloud className="w-5 h-5 text-[#6366F1]" />
            <span className="font-medium text-[#1E293B]">
              Seret & lepas file (PDF, DOCX, XLSX, JPG) ke area ini untuk mengunggah ke lokasi saat ini
            </span>
            <span className="text-xs text-[#64748B]">(Maks. 10 MB)</span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#64748B]">
            <Lock className="w-4 h-4 text-[#6366F1] shrink-0" />
            <span>Anda dalam mode hanya-baca. Anda dapat melihat, mempratinjau, dan mengunduh dokumen.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="text-xs font-semibold text-[#6366F1] hover:text-[#4F46E5] whitespace-nowrap self-start sm:self-auto"
          >
            Masuk Administrator
          </button>
        </div>
      )}

      {/* Subfolders */}
      {folders.length > 0 && (
        <section aria-label="Daftar folder" className="space-y-3">
          <h2 className="text-sm font-semibold text-[#1E293B]">
            Folder ({folders.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-2 hover:border-[#6366F1]/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(`/buckets/${bucket.id}/${folder.path}`)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <FileIcon type="folder" size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E293B] truncate" title={folder.name}>
                      {folder.name}
                    </p>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      {folder.fileCount} file · {folder.subfolderCount} subfolder
                    </p>
                  </div>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder)}
                    title="Hapus folder kosong"
                    aria-label={`Hapus folder ${folder.name}`}
                    className="p-1.5 text-[#64748B] hover:text-[#DC2626] hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Files inside current directory */}
      <section aria-label="Daftar file" className="space-y-3">
        <h2 className="text-sm font-semibold text-[#1E293B]">
          File ({files.length})
        </h2>

        {files.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-[#1E293B]">
              {folders.length > 0
                ? 'Tidak ada file langsung di tingkat direktori ini'
                : 'Folder ini masih kosong'}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {folders.length > 0
                ? 'Buka salah satu folder di atas atau unggah dokumen langsung ke sini.'
                : 'Unggah dokumen PDF, DOCX, XLSX, atau JPG ke lokasi ini.'}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenUpload(bucket, currentFolder)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5]"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Upload File</span>
              </button>
            )}
          </div>
        ) : (
          <FileBrowserView
            files={files}
            viewMode={viewMode}
            isAdmin={isAdmin}
            showBucketColumn={false}
            onPreview={onPreviewFile}
            onRename={onRenameFile}
            onDelete={onDeleteFile}
          />
        )}
      </section>
    </div>
  );
}
