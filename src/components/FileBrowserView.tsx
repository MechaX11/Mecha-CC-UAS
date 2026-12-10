import { Download, Eye, Pencil, Trash2 } from 'lucide-react';
import type { FileRecord } from '../types.ts';
import { formatBytes, formatDateTime, getExtensionLabel, isPreviewableExtension } from '../lib/format.ts';
import { FileIcon } from './FileIcon.tsx';

interface FileBrowserViewProps {
  files: FileRecord[];
  viewMode: 'list' | 'grid';
  isAdmin: boolean;
  showBucketColumn?: boolean;
  onPreview: (file: FileRecord) => void;
  onRename: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
  onBucketClick?: (bucketId: string) => void;
}

export function FileBrowserView({
  files,
  viewMode,
  isAdmin,
  showBucketColumn = true,
  onPreview,
  onRename,
  onDelete,
  onBucketClick,
}: FileBrowserViewProps) {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {files.map((file) => {
          const canPreview = isPreviewableExtension(file.extension);
          const downloadUrl = `/api/files/${encodeURIComponent(file.id)}/download`;
          return (
            <div
              key={file.id}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <FileIcon type={file.extension} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1E293B] truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] truncate">
                    {showBucketColumn ? `${file.bucketDisplayName} · ` : ''}
                    {file.folderPath || 'Akar Bucket'}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#64748B]">
                    <span>{getExtensionLabel(file.extension)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-[#64748B] font-mono tabular-nums truncate">
                  {formatDateTime(file.uploadedAt)}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() => onPreview(file)}
                      title="Pratinjau file"
                      aria-label={`Pratinjau ${file.name}`}
                      className="p-2 text-[#64748B] hover:text-[#6366F1] hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  )}
                  <a
                    href={downloadUrl}
                    download={file.name}
                    title="Unduh file"
                    aria-label={`Unduh ${file.name}`}
                    className="p-2 text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => onRename(file)}
                        title="Ubah nama"
                        aria-label={`Ubah nama ${file.name}`}
                        className="p-2 text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(file)}
                        title="Hapus file"
                        aria-label={`Hapus ${file.name}`}
                        className="p-2 text-[#64748B] hover:text-[#DC2626] hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-[#F8F9FC] text-xs font-semibold text-[#64748B]">
              <th className="py-3 px-4">Nama File</th>
              {showBucketColumn && <th className="py-3 px-4">Bucket</th>}
              <th className="py-3 px-4 hidden md:table-cell">Folder</th>
              <th className="py-3 px-4 text-right">Ukuran</th>
              <th className="py-3 px-4 hidden lg:table-cell">Diunggah</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {files.map((file) => {
              const canPreview = isPreviewableExtension(file.extension);
              const downloadUrl = `/api/files/${encodeURIComponent(file.id)}/download`;
              return (
                <tr key={file.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-4 max-w-[260px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileIcon type={file.extension} size="sm" />
                      <div className="min-w-0">
                        <p className="font-medium text-[#1E293B] truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-xs text-[#64748B] sm:hidden">
                          {file.bucketDisplayName} · {formatBytes(file.size)}
                        </p>
                      </div>
                    </div>
                  </td>

                  {showBucketColumn && (
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {onBucketClick ? (
                        <button
                          type="button"
                          onClick={() => onBucketClick(file.bucketId)}
                          className="text-sm text-[#1E293B] hover:text-[#6366F1] hover:underline transition-colors"
                        >
                          {file.bucketDisplayName}
                        </button>
                      ) : (
                        <span className="text-sm text-[#1E293B]">{file.bucketDisplayName}</span>
                      )}
                    </td>
                  )}

                  <td className="py-2.5 px-4 text-xs text-[#64748B] hidden md:table-cell max-w-[180px] truncate">
                    {file.folderPath || 'Akar Bucket'}
                  </td>

                  <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                    {formatBytes(file.size)}
                  </td>

                  <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-[#64748B] hidden lg:table-cell whitespace-nowrap">
                    {formatDateTime(file.uploadedAt)}
                  </td>

                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      {canPreview && (
                        <button
                          type="button"
                          onClick={() => onPreview(file)}
                          title="Pratinjau"
                          aria-label={`Pratinjau ${file.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#6366F1] hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">Pratinjau</span>
                        </button>
                      )}
                      <a
                        href={downloadUrl}
                        download={file.name}
                        title="Unduh"
                        aria-label={`Unduh ${file.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden xl:inline">Unduh</span>
                      </a>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRename(file)}
                            title="Ubah nama"
                            aria-label={`Ubah nama ${file.name}`}
                            className="p-1.5 text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(file)}
                            title="Hapus"
                            aria-label={`Hapus ${file.name}`}
                            className="p-1.5 text-[#64748B] hover:text-[#DC2626] hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
