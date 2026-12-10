import { FileSpreadsheet, FileText, Folder, Image as ImageIcon } from 'lucide-react';
import type { FileExtension } from '../types.ts';

interface FileIconProps {
  type: FileExtension | 'folder';
  size?: 'sm' | 'md' | 'lg';
}

export function FileIcon({ type, size = 'md' }: FileIconProps) {
  const boxClass =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-lg';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-4.5 h-4.5';

  if (type === 'folder') {
    return (
      <div className={`${boxClass} flex items-center justify-center bg-indigo-50 text-[#6366F1] shrink-0`}>
        <Folder className={iconClass} />
      </div>
    );
  }

  if (type === 'pdf') {
    return (
      <div className={`${boxClass} flex items-center justify-center bg-rose-50 text-rose-600 shrink-0`}>
        <FileText className={iconClass} />
      </div>
    );
  }

  if (type === 'xlsx') {
    return (
      <div className={`${boxClass} flex items-center justify-center bg-emerald-50 text-emerald-600 shrink-0`}>
        <FileSpreadsheet className={iconClass} />
      </div>
    );
  }

  if (type === 'docx') {
    return (
      <div className={`${boxClass} flex items-center justify-center bg-sky-50 text-sky-600 shrink-0`}>
        <FileText className={iconClass} />
      </div>
    );
  }

  return (
    <div className={`${boxClass} flex items-center justify-center bg-amber-50 text-amber-600 shrink-0`}>
      <ImageIcon className={iconClass} />
    </div>
  );
}
