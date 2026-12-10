import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileWarning,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';
import type { FileRecord } from '../types.ts';
import { uploadFileFlow } from '../lib/api.ts';
import { formatBytes, formatDateTime, getExtensionLabel } from '../lib/format.ts';
import { FileIcon } from './FileIcon.tsx';

// 1. Confirm Delete Modal
interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = 'Hapus Permanen',
  loading = false,
  error = null,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="confirm-delete-title" className="text-base font-semibold text-[#1E293B]">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B] leading-relaxed">{description}</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// 2. Create Bucket Modal
interface CreateBucketModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { name: string; displayName: string; description: string }) => Promise<void>;
}

export function CreateBucketModal({ open, onClose, onSubmit }: CreateBucketModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDisplayName('');
      setSlug('');
      setSlugEdited(false);
      setDescription('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleDisplayChange = (val: string) => {
    setDisplayName(val);
    if (!slugEdited) {
      const normalized = val
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setSlug(normalized ? (normalized.startsWith('bucket-') ? normalized : `bucket-${normalized}`) : '');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ name: slug, displayName, description });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat bucket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-bucket-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="create-bucket-title" className="text-lg font-semibold text-[#1E293B]">
            Buat Bucket Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="bucket-display" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Nama Tampilan Bucket
            </label>
            <input
              id="bucket-display"
              type="text"
              required
              value={displayName}
              onChange={(e) => handleDisplayChange(e.target.value)}
              placeholder="Contoh: Penelitian"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bucket-slug" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              ID Bucket Fisik (Slug)
            </label>
            <input
              id="bucket-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value);
              }}
              placeholder="bucket-penelitian"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-mono text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#64748B]">
              Gunakan huruf kecil, angka, dan tanda hubung (-). Harus unik.
            </p>
          </div>

          <div>
            <label htmlFor="bucket-desc" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Deskripsi
            </label>
            <textarea
              id="bucket-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Penyimpanan jurnal, proposal, dan dokumen penelitian..."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Bucket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// 3. Create Folder Modal
interface CreateFolderModalProps {
  open: boolean;
  locationLabel: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export function CreateFolderModal({ open, locationLabel, onClose, onSubmit }: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(name);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat folder.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-folder-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="create-folder-title" className="text-lg font-semibold text-[#1E293B]">
            Buat Folder Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[#64748B]">Lokasi tujuan: {locationLabel}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="folder-name" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Nama Folder
            </label>
            <input
              id="folder-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Modul_Praktikum"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Buat Folder</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// 4. Rename File Modal
interface RenameFileModalProps {
  file: FileRecord | null;
  onClose: () => void;
  onSubmit: (fileId: string, newName: string) => Promise<void>;
}

export function RenameFileModal({ file, onClose, onSubmit }: RenameFileModalProps) {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      setName(file.name);
      setError(null);
    }
  }, [file]);

  if (!file) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(file.id, name);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah nama file.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-file-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="rename-file-title" className="text-lg font-semibold text-[#1E293B]">
            Ubah Nama File
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="rename-input" className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Nama File Baru
            </label>
            <input
              id="rename-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#6366F1] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#64748B]">Ekstensi file tetap dipertahankan (.{file.extension}).</p>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// 5. Upload File Modal (Drag & Drop + Progress + Validation + Retry)
interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

interface UploadModalProps {
  open: boolean;
  bucketId: string;
  folderId: string | null;
  locationLabel: string;
  initialFiles?: File[];
  onClose: () => void;
  onUploaded: () => void;
}

export function UploadModal({
  open,
  bucketId,
  folderId,
  locationLabel,
  initialFiles,
  onClose,
  onUploaded,
}: UploadModalProps) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const validateClientFile = (file: File): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'].includes(ext)) {
      return 'Format tidak didukung. Hanya PDF, DOCX, XLSX, atau JPG.';
    }
    if (file.size <= 0) {
      return 'Ukuran file tidak boleh kosong (0 B).';
    }
    if (file.size > 10 * 1024 * 1024) {
      return 'Ukuran melebihi batas maksimal 10 MB.';
    }
    return null;
  };

  const runUpload = async (item: UploadItem) => {
    const clientErr = validateClientFile(item.file);
    if (clientErr) {
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, status: 'error', error: clientErr, progress: 0 } : x))
      );
      return;
    }

    setItems((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, status: 'uploading', error: undefined, progress: 5 } : x))
    );

    try {
      await uploadFileFlow(bucketId, folderId, item.file, (pct) => {
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, progress: pct } : x)));
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: 'success', progress: 100 } : x)));
      onUploaded();
    } catch (err) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? {
                ...x,
                status: 'error',
                error: err instanceof Error ? err.message : 'Gagal mengunggah file.',
              }
            : x
        )
      );
    }
  };

  const enqueueFiles = (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList);
    if (filesArray.length === 0) return;

    const newItems: UploadItem[] = filesArray.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      progress: 0,
      status: 'pending',
    }));

    setItems((prev) => [...newItems, ...prev]);
    for (const item of newItems) {
      void runUpload(item);
    }
  };

  useEffect(() => {
    if (open) {
      setItems([]);
      if (initialFiles && initialFiles.length > 0) {
        enqueueFiles(initialFiles);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      enqueueFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="text-lg font-semibold text-[#1E293B]">
              Upload Dokumen
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">Tujuan: {locationLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog upload"
            className="p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-4 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging ? 'border-[#6366F1] bg-indigo-50/50' : 'border-slate-200 bg-[#F8F9FC]'
          }`}
        >
          <UploadCloud className="w-8 h-8 mx-auto text-[#6366F1]" />
          <p className="mt-2 text-sm font-medium text-[#1E293B]">
            Seret dan lepas file ke sini, atau pilih dari perangkat
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Format yang diizinkan: PDF, DOCX, XLSX, JPG · Maksimal 10 MB per file
          </p>
          <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors cursor-pointer">
            <span>Pilih File</span>
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) {
                  enqueueFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
          </label>
        </div>

        {items.length > 0 && (
          <div className="mt-4 max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {items.map((item) => (
              <div key={item.id} className="p-3 bg-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1E293B] truncate">{item.file.name}</p>
                    <p className="text-xs text-[#64748B] font-mono tabular-nums">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    {item.status === 'uploading' && (
                      <span className="text-xs font-mono tabular-nums text-[#6366F1]">{item.progress}%</span>
                    )}
                    {item.status === 'success' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                        <CheckCircle2 className="w-4 h-4" />
                        Selesai
                      </span>
                    )}
                    {item.status === 'error' && (
                      <button
                        type="button"
                        onClick={() => void runUpload(item)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:underline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Coba lagi
                      </button>
                    )}
                  </div>
                </div>

                {item.status === 'uploading' && (
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#6366F1] transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {item.status === 'error' && item.error && (
                  <p className="mt-1.5 text-xs text-[#DC2626]">{item.error}</p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// 6. Preview Modal (PDF & JPG)
interface PreviewModalProps {
  file: FileRecord | null;
  onClose: () => void;
}

export function PreviewModal({ file, onClose }: PreviewModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [file]);

  if (!file) return null;

  const previewUrl = `/api/files/${encodeURIComponent(file.id)}/preview`;
  const downloadUrl = `/api/files/${encodeURIComponent(file.id)}/download`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
        className="w-full max-w-4xl h-[85vh] flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <FileIcon type={file.extension} size="sm" />
            <div className="min-w-0">
              <h2 id="preview-modal-title" className="text-sm font-semibold text-[#1E293B] truncate">
                {file.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <span>{getExtensionLabel(file.extension)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
                <span aria-hidden="true">·</span>
                <span className="hidden sm:inline">{formatDateTime(file.uploadedAt)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E293B] border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Tab Baru</span>
            </a>
            <a
              href={downloadUrl}
              download={file.name}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#F8F9FC] overflow-auto flex items-center justify-center p-4">
          {file.extension === 'pdf' ? (
            <iframe
              src={previewUrl}
              title={`Pratinjau ${file.name}`}
              className="w-full h-full rounded-lg border border-slate-200 bg-white"
            />
          ) : file.extension === 'jpg' ? (
            imgFailed ? (
              <div className="text-center p-8 rounded-xl border border-slate-200 bg-white max-w-sm">
                <FileWarning className="w-8 h-8 text-[#64748B] mx-auto" />
                <p className="mt-2 text-sm font-medium text-[#1E293B]">Pratinjau gambar tidak dapat dimuat</p>
                <p className="mt-1 text-xs text-[#64748B]">Silakan unduh file untuk membukanya di perangkat Anda.</p>
              </div>
            ) : (
              <img
                src={previewUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="max-w-full max-h-full object-contain rounded-lg border border-slate-200 bg-white"
              />
            )
          ) : (
            <div className="text-center p-8 rounded-xl border border-slate-200 bg-white max-w-sm">
              <FileWarning className="w-8 h-8 text-[#64748B] mx-auto" />
              <p className="mt-2 text-sm font-medium text-[#1E293B]">Pratinjau langsung tidak tersedia</p>
              <p className="mt-1 text-xs text-[#64748B]">Gunakan tombol Unduh untuk membuka dokumen ini.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
