import type { FileExtension } from '../types.ts';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  const formatted = idx === 0 ? String(Math.round(value)) : value.toFixed(value >= 100 ? 0 : 1).replace('.', ',');
  return `${formatted} ${units[idx]}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getExtensionLabel(ext: FileExtension): string {
  switch (ext) {
    case 'pdf':
      return 'Dokumen PDF';
    case 'docx':
      return 'Dokumen Word';
    case 'xlsx':
      return 'Spreadsheet Excel';
    case 'jpg':
      return 'Gambar JPG';
  }
}

export function isPreviewableExtension(ext: FileExtension): boolean {
  return ext === 'pdf' || ext === 'jpg';
}
