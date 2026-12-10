import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  ActivityAction,
  ActivityLogRecord,
  BucketRecord,
  FileExtension,
  FileRecord,
  FolderRecord,
  StorageStats,
} from '../src/types.ts';
import type { AdminCredentialRecord } from './auth.ts';
import {
  generateValidDocx,
  generateValidPdf,
  generateValidXlsx,
  getAcademicDocumentationJpg,
} from './generators.ts';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB workspace quota

export const ALLOWED_MIME_BY_EXT: Record<FileExtension, string[]> = {
  pdf: ['application/pdf'],
  docx: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ],
  xlsx: [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
  ],
  jpg: ['image/jpeg', 'image/jpg'],
};

export const CANONICAL_MIME_BY_EXT: Record<FileExtension, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
};

interface StoredBucket {
  id: string;
  name: string;
  displayName: string;
  description: string;
  createdAt: string;
}

interface StoredFolder {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  path: string;
  createdAt: string;
}

interface StoredFile {
  id: string;
  bucketId: string;
  folderId: string | null;
  name: string;
  storagePath: string;
  mimeType: string;
  extension: FileExtension;
  size: number;
  uploadedAt: string;
}

interface DatabaseSchema {
  buckets: StoredBucket[];
  folders: StoredFolder[];
  files: StoredFile[];
  activityLogs: ActivityLogRecord[];
  adminCredential: AdminCredentialRecord | null;
  seeded: boolean;
}

const STORAGE_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), 'mechastorage')
  : path.resolve(process.cwd(), 'storage');
export const BUCKETS_ROOT = path.resolve(STORAGE_ROOT, 'buckets');
const METADATA_PATH = path.resolve(STORAGE_ROOT, 'metadata.json');

let state: DatabaseSchema = {
  buckets: [],
  folders: [],
  files: [],
  activityLogs: [],
  adminCredential: null,
  seeded: false,
};

export function resolveConfinedPath(baseDir: string, ...segments: string[]): string {
  const resolvedBase = path.resolve(baseDir);
  for (const segment of segments) {
    if (!segment || segment.includes('\0') || segment.includes('..') || path.isAbsolute(segment)) {
      throw new Error('Jalur direktori atau nama berkas tidak diizinkan.');
    }
  }
  const target = path.resolve(resolvedBase, ...segments);
  if (!target.startsWith(resolvedBase + path.sep)) {
    throw new Error('Akses jalur penyimpanan di luar batas direktori ditolak.');
  }
  return target;
}

export function sanitizeBucketName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(cleaned)) {
    throw new Error(
      'Nama bucket harus 3–50 karakter menggunakan huruf kecil, angka, atau tanda hubung (contoh: bucket-penelitian).'
    );
  }
  return cleaned;
}

export function sanitizeFolderName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '_');
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(cleaned) || cleaned === '.' || cleaned === '..') {
    throw new Error(
      'Nama folder hanya boleh berisi huruf, angka, garis bawah (_), titik (.), atau tanda hubung (-), maksimal 64 karakter.'
    );
  }
  return cleaned;
}

export function validateFileNameAndExt(rawName: string): { safeName: string; extension: FileExtension } {
  const baseName = path.basename(rawName.trim()).replace(/[^a-zA-Z0-9._ -]/g, '_');
  if (!baseName || baseName.startsWith('.') || baseName.length > 120) {
    throw new Error('Nama file tidak valid.');
  }
  const extMatch = baseName.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (!extMatch) {
    throw new Error('File harus memiliki ekstensi yang didukung (.pdf, .docx, .xlsx, .jpg).');
  }
  const rawExt = extMatch[1];
  const normalizedExt = rawExt === 'jpeg' ? 'jpg' : rawExt;
  if (normalizedExt !== 'pdf' && normalizedExt !== 'docx' && normalizedExt !== 'xlsx' && normalizedExt !== 'jpg') {
    throw new Error('Format file tidak didukung. Gunakan PDF, DOCX, XLSX, atau JPG.');
  }
  return { safeName: baseName, extension: normalizedExt };
}

function persistState(): void {
  fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  const tempPath = path.resolve(STORAGE_ROOT, `metadata.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempPath, METADATA_PATH);
}

function loadStateFromDisk(): void {
  fs.mkdirSync(BUCKETS_ROOT, { recursive: true });
  if (fs.existsSync(METADATA_PATH)) {
    const raw = fs.readFileSync(METADATA_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    state = {
      buckets: Array.isArray(parsed.buckets) ? parsed.buckets : [],
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      files: Array.isArray(parsed.files) ? parsed.files : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      adminCredential: parsed.adminCredential ?? null,
      seeded: Boolean(parsed.seeded),
    };
  }
}

export function addActivityLog(
  actor: string,
  action: ActivityAction,
  targetType: ActivityLogRecord['targetType'],
  targetName: string,
  detail: string
): ActivityLogRecord {
  const entry: ActivityLogRecord = {
    id: crypto.randomUUID(),
    actor,
    action,
    targetType,
    targetName,
    detail,
    createdAt: new Date().toISOString(),
  };
  state.activityLogs.unshift(entry);
  if (state.activityLogs.length > 250) {
    state.activityLogs = state.activityLogs.slice(0, 250);
  }
  persistState();
  return entry;
}

export async function initializeStorageAndSeed(): Promise<void> {
  loadStateFromDisk();

  if (state.seeded && state.buckets.length >= 5) {
    // Ensure physical folders/files still exist on disk if metadata was present
    for (const bucket of state.buckets) {
      fs.mkdirSync(resolveConfinedPath(BUCKETS_ROOT, bucket.name), { recursive: true });
    }
    return;
  }

  const now = Date.now();
  const isoAt = (offsetMinutes: number) => new Date(now - offsetMinutes * 60_000).toISOString();

  const bucketDefs: Array<{ name: string; displayName: string; description: string; folders: string[] }> = [
    {
      name: 'bucket-akademik',
      displayName: 'Akademik',
      description: 'Data mahasiswa, rekap nilai akademik, kartu rencana studi, dan transkrip nilai.',
      folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
    },
    {
      name: 'bucket-dosen',
      displayName: 'Dosen',
      description: 'Data dosen pengajar, rencana pembelajaran semester (RPS), dan materi pengajaran.',
      folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
    },
    {
      name: 'bucket-materi',
      displayName: 'Materi',
      description: 'Modul perkuliahan, salindia presentasi virtualisasi, dan tugas kuliah.',
      folders: ['Modul_Perkuliahan', 'Presentasi', 'Tugas_Kuliah'],
    },
    {
      name: 'bucket-administrasi',
      displayName: 'Administrasi',
      description: 'Dokumen surat masuk, surat keluar, dan rekap administrasi program studi.',
      folders: ['Surat_Masuk', 'Surat_Keluar', 'Dokumen_Administrasi'],
    },
    {
      name: 'bucket-arsip',
      displayName: 'Arsip',
      description: 'Arsip akademik mahasiswa, arsip dosen, dan dokumentasi kegiatan tahunan.',
      folders: ['Arsip_Mahasiswa', 'Arsip_Dosen', 'Arsip_Tahunan'],
    },
  ];

  const bucketMap = new Map<string, StoredBucket>();
  const folderMap = new Map<string, StoredFolder>();

  state.buckets = [];
  state.folders = [];
  state.files = [];

  for (let bIdx = 0; bIdx < bucketDefs.length; bIdx++) {
    const def = bucketDefs[bIdx];
    const bucket: StoredBucket = {
      id: crypto.randomUUID(),
      name: def.name,
      displayName: def.displayName,
      description: def.description,
      createdAt: isoAt(120 - bIdx * 5),
    };
    state.buckets.push(bucket);
    bucketMap.set(def.name, bucket);
    fs.mkdirSync(resolveConfinedPath(BUCKETS_ROOT, def.name), { recursive: true });

    for (let fIdx = 0; fIdx < def.folders.length; fIdx++) {
      const folderName = def.folders[fIdx];
      const folder: StoredFolder = {
        id: crypto.randomUUID(),
        bucketId: bucket.id,
        parentId: null,
        name: folderName,
        path: folderName,
        createdAt: isoAt(90 - bIdx * 4 - fIdx),
      };
      state.folders.push(folder);
      folderMap.set(`${def.name}/${folderName}`, folder);
      fs.mkdirSync(resolveConfinedPath(BUCKETS_ROOT, def.name, folderName), { recursive: true });
    }
  }

  interface SeedFileSpec {
    bucketName: string;
    folderPath: string;
    fileName: string;
    ext: FileExtension;
    offsetMin: number;
    build: () => Promise<Buffer> | Buffer;
  }

  const seedSpecs: SeedFileSpec[] = [
    {
      bucketName: 'bucket-akademik',
      folderPath: 'Data_Mahasiswa',
      fileName: 'Data_Mahasiswa.xlsx',
      ext: 'xlsx',
      offsetMin: 55,
      build: () =>
        generateValidXlsx(
          'Data Mahasiswa Simulasi',
          ['NIM_Simulasi', 'Nama_Simulasi', 'Program_Studi', 'Angkatan', 'Status'],
          [
            ['20261001', 'Mahasiswa Simulasi 01', 'Teknik Informatika', 2026, 'Aktif'],
            ['20261002', 'Mahasiswa Simulasi 02', 'Teknik Informatika', 2026, 'Aktif'],
            ['20261003', 'Mahasiswa Simulasi 03', 'Sistem Informasi', 2025, 'Aktif'],
            ['20261004', 'Mahasiswa Simulasi 04', 'Teknik Informatika', 2025, 'Aktif'],
          ]
        ),
    },
    {
      bucketName: 'bucket-akademik',
      folderPath: 'Data_Nilai',
      fileName: 'Rekap_Nilai.xlsx',
      ext: 'xlsx',
      offsetMin: 52,
      build: () =>
        generateValidXlsx(
          'Rekap Nilai Cloud Computing',
          ['NIM_Simulasi', 'Mata_Kuliah', 'Tugas', 'UTS', 'UAS', 'Nilai_Akhir', 'Huruf'],
          [
            ['20261001', 'Cloud Computing', 90, 88, 92, 90, 'A'],
            ['20261002', 'Cloud Computing', 85, 84, 86, 85, 'A'],
            ['20261003', 'Cloud Computing', 78, 80, 82, 80, 'B+'],
            ['20261004', 'Cloud Computing', 88, 86, 90, 88, 'A'],
          ]
        ),
    },
    {
      bucketName: 'bucket-akademik',
      folderPath: 'Kartu_Rencana_Studi',
      fileName: 'KRS_Mahasiswa.pdf',
      ext: 'pdf',
      offsetMin: 48,
      build: () =>
        generateValidPdf(
          'KARTU RENCANA STUDI (SIMULASI)',
          'Semester Ganjil Tahun Akademik 2026/2027',
          [
            'NIM Simulasi     : 20261001',
            'Nama Simulasi    : Mahasiswa Simulasi 01',
            'Program Studi    : Teknik Informatika (S1)',
            'Total SKS Diambil: 20 SKS',
            ' ',
            'Daftar Mata Kuliah:',
            '1. TIF401 - Cloud Computing (3 SKS)',
            '2. TIF402 - Arsitektur Terdistribusi (3 SKS)',
            '3. TIF403 - Keamanan Jaringan Modern (3 SKS)',
            '4. TIF404 - Rekayasa Perangkat Lunak (3 SKS)',
          ]
        ),
    },
    {
      bucketName: 'bucket-dosen',
      folderPath: 'Data_Dosen',
      fileName: 'Data_Dosen.xlsx',
      ext: 'xlsx',
      offsetMin: 44,
      build: () =>
        generateValidXlsx(
          'Data Dosen Simulasi',
          ['Kode_Dosen', 'Nama_Dosen_Simulasi', 'Bidang_Keahlian', 'Status'],
          [
            ['DSN-01', 'Dosen Simulasi Cloud A', 'Cloud & Virtualisasi', 'Aktif'],
            ['DSN-02', 'Dosen Simulasi Jaringan B', 'Keamanan Jaringan', 'Aktif'],
            ['DSN-03', 'Dosen Simulasi Sistem C', 'Sistem Terdistribusi', 'Aktif'],
          ]
        ),
    },
    {
      bucketName: 'bucket-dosen',
      folderPath: 'RPS',
      fileName: 'RPS_Cloud_Computing.pdf',
      ext: 'pdf',
      offsetMin: 40,
      build: () =>
        generateValidPdf(
          'RENCANA PEMBELAJARAN SEMESTER',
          'Mata Kuliah: Cloud Computing (3 SKS) — Simulasi',
          [
            'Pertemuan 01-03 : Pengantar Komputasi Awan & Model Layanan (IaaS, PaaS, SaaS)',
            'Pertemuan 04-06 : Virtualisasi, Kontainerisasi, dan Orkestrasi',
            'Pertemuan 07    : Evaluasi Tengah Semester (UTS)',
            'Pertemuan 08-10 : Object Storage, Bucket Policy, dan Manajemen Metadata',
            'Pertemuan 11-13 : Keamanan Cloud, Enkripsi, dan High Availability',
            'Pertemuan 14    : Proyek Akhir & Presentasi UAS (MechaStorage)',
          ]
        ),
    },
    {
      bucketName: 'bucket-dosen',
      folderPath: 'Materi_Pengajaran',
      fileName: 'Materi_Pengajaran.docx',
      ext: 'docx',
      offsetMin: 36,
      build: () =>
        generateValidDocx('Panduan Materi Pengajaran Cloud Computing', [
          {
            heading: '1. Capaian Pembelajaran',
            body: 'Mahasiswa mampu merancang arsitektur penyimpanan objek berbasis bucket dan folder dengan kontrol akses administrator.',
          },
          {
            heading: '2. Metode Praktikum',
            body: 'Setiap kelompok membangun portal penyimpanan cloud menggunakan dataset akademik simulasi tanpa data pribadi nyata.',
          },
        ]),
    },
    {
      bucketName: 'bucket-materi',
      folderPath: 'Modul_Perkuliahan',
      fileName: 'Modul_Cloud_Computing.pdf',
      ext: 'pdf',
      offsetMin: 32,
      build: () =>
        generateValidPdf(
          'MODUL PERKULIAHAN CLOUD COMPUTING',
          'Bab 4: Penyimpanan Objek & Manajemen Bucket Terpusat',
          [
            '1. Konsep Bucket & Namespace Terisolasi',
            '   Setiap bucket berperan sebagai wadah tingkat atas dengan kebijakan akses tersendiri.',
            '2. Konsistensi Metadata dan Objek Fisik',
            '   Operasi unggah dan hapus harus menjaga keselarasan antara indeks database dan objek.',
            '3. Pencarian Lintas Bucket',
            '   Indeks nama berkas mempermudah penemuan dokumen secara cepat di berbagai kategori.',
          ]
        ),
    },
    {
      bucketName: 'bucket-materi',
      folderPath: 'Presentasi',
      fileName: 'Materi_Virtualisasi.pdf',
      ext: 'pdf',
      offsetMin: 28,
      build: () =>
        generateValidPdf(
          'SALINDIA PRESENTASI: VIRTUALISASI',
          'Hypervisor Tipe 1 vs Tipe 2 dan Kontainer',
          [
            'Slide 1 : Evolusi Infrastruktur Server Tradisional ke Virtualisasi',
            'Slide 2 : Perbandingan KVM, Xen, VMware ESXi, dan Docker Container',
            'Slide 3 : Isolasi Resource CPU, Memori, dan Penyimpanan Blok/Objek',
            'Slide 4 : Studi Kasus Penerapan Object Storage pada Kampus Digital',
          ]
        ),
    },
    {
      bucketName: 'bucket-materi',
      folderPath: 'Tugas_Kuliah',
      fileName: 'Tugas_Cloud_Computing.docx',
      ext: 'docx',
      offsetMin: 24,
      build: () =>
        generateValidDocx('Lembar Tugas Proyek UAS Cloud Computing', [
          {
            heading: 'Instruksi Pengerjaan',
            body: 'Buatlah 5 bucket wajib (Akademik, Dosen, Materi, Administrasi, Arsip), struktur folder terorganisir, minimal 3 file valid per bucket, fitur pencarian, serta publikasi aplikasi web.',
          },
          {
            heading: 'Kriteria Pengujian',
            body: 'Pastikan seluruh dokumen PDF dan JPG dapat dipratinjau serta dokumen DOCX dan XLSX dapat diunduh dengan benar.',
          },
        ]),
    },
    {
      bucketName: 'bucket-administrasi',
      folderPath: 'Surat_Masuk',
      fileName: 'Surat_Masuk.pdf',
      ext: 'pdf',
      offsetMin: 20,
      build: () =>
        generateValidPdf(
          'SURAT MASUK AKADEMIK (SIMULASI)',
          'Nomor: 042/SIM-AKD/UNPAM/2026',
          [
            'Perihal  : Pemberitahuan Jadwal Evaluasi Proyek UAS Cloud Computing',
            'Kepada   : Koordinator Laboratorium & Pengelola MechaStorage',
            ' ',
            'Dengan hormat,',
            'Dokumen ini merupakan contoh surat masuk simulasi untuk keperluan',
            'pengujian pengarsipan pada bucket-administrasi/Surat_Masuk.',
          ]
        ),
    },
    {
      bucketName: 'bucket-administrasi',
      folderPath: 'Surat_Keluar',
      fileName: 'Surat_Keluar.docx',
      ext: 'docx',
      offsetMin: 16,
      build: () =>
        generateValidDocx('Surat Keluar Administrasi Akademik (Simulasi)', [
          {
            heading: 'Nomor: 108/SIM-OUT/UNPAM/2026',
            body: 'Surat pengantar simulasi pengesahan struktur repositori cloud akademik tahun ajaran 2026/2027.',
          },
        ]),
    },
    {
      bucketName: 'bucket-administrasi',
      folderPath: 'Dokumen_Administrasi',
      fileName: 'Rekap_Administrasi.xlsx',
      ext: 'xlsx',
      offsetMin: 12,
      build: () =>
        generateValidXlsx(
          'Rekap Administrasi',
          ['Kode_Dokumen', 'Kategori', 'Unit_Terkait', 'Periode', 'Status'],
          [
            ['ADM-2026-01', 'Surat Masuk', 'Fakultas Ilmu Komputer', 'Ganjil 2026', 'Terarsip'],
            ['ADM-2026-02', 'Surat Keluar', 'Program Studi TI', 'Ganjil 2026', 'Terarsip'],
            ['ADM-2026-03', 'Berita Acara', 'Laboratorium Cloud', 'Ganjil 2026', 'Terverifikasi'],
          ]
        ),
    },
    {
      bucketName: 'bucket-arsip',
      folderPath: 'Arsip_Mahasiswa',
      fileName: 'Arsip_Mahasiswa.pdf',
      ext: 'pdf',
      offsetMin: 9,
      build: () =>
        generateValidPdf(
          'ARSIP DATA AKADEMIK MAHASISWA',
          'Kategori: Arsip Digital Simulasi (2026)',
          [
            'Ringkasan Arsip:',
            '- Total berkas simulasi aktif : 3 berkas per bucket',
            '- Status verifikasi checksum  : Valid',
            '- Kebijakan retensi           : Arsip tahunan terpusat',
          ]
        ),
    },
    {
      bucketName: 'bucket-arsip',
      folderPath: 'Arsip_Dosen',
      fileName: 'Arsip_Dosen.docx',
      ext: 'docx',
      offsetMin: 6,
      build: () =>
        generateValidDocx('Arsip Berita Acara Pengajaran Dosen (Simulasi)', [
          {
            heading: 'Ringkasan Arsip Semester',
            body: 'Dokumen simulasi rekapitulasi kehadiran perkuliahan dan kelengkapan RPS mata kuliah Cloud Computing.',
          },
        ]),
    },
    {
      bucketName: 'bucket-arsip',
      folderPath: 'Arsip_Tahunan',
      fileName: 'Dokumentasi_Akademik.jpg',
      ext: 'jpg',
      offsetMin: 3,
      build: () => getAcademicDocumentationJpg(),
    },
  ];

  for (const spec of seedSpecs) {
    const bucket = bucketMap.get(spec.bucketName)!;
    const folder = folderMap.get(`${spec.bucketName}/${spec.folderPath}`)!;
    const buffer = await spec.build();
    const relStoragePath = `${spec.bucketName}/${spec.folderPath}/${spec.fileName}`;
    const physicalPath = resolveConfinedPath(BUCKETS_ROOT, spec.bucketName, spec.folderPath, spec.fileName);
    fs.writeFileSync(physicalPath, buffer);

    state.files.push({
      id: crypto.randomUUID(),
      bucketId: bucket.id,
      folderId: folder.id,
      name: spec.fileName,
      storagePath: relStoragePath,
      mimeType: CANONICAL_MIME_BY_EXT[spec.ext],
      extension: spec.ext,
      size: buffer.length,
      uploadedAt: isoAt(spec.offsetMin),
    });
  }

  state.activityLogs = [
    {
      id: crypto.randomUUID(),
      actor: 'Sistem MechaStorage',
      action: 'SEED_SYSTEM',
      targetType: 'system',
      targetName: 'Dataset Awal UAS',
      detail: 'Berhasil menginisialisasi 5 bucket wajib, 16 folder, dan 15 dokumen simulasi valid.',
      createdAt: isoAt(2),
    },
  ];

  state.seeded = true;
  persistState();
}

export function getAdminCredential(): AdminCredentialRecord | null {
  return state.adminCredential;
}

export function setAdminCredential(record: AdminCredentialRecord): void {
  if (state.adminCredential) {
    throw new Error('Akun administrator sudah diaktifkan sebelumnya.');
  }
  state.adminCredential = record;
  persistState();
}

export function listBuckets(): BucketRecord[] {
  return state.buckets.map((bucket) => {
    const bucketFolders = state.folders.filter((f) => f.bucketId === bucket.id);
    const bucketFiles = state.files.filter((f) => f.bucketId === bucket.id);
    const totalSize = bucketFiles.reduce((sum, file) => sum + file.size, 0);
    return {
      ...bucket,
      folderCount: bucketFolders.length,
      fileCount: bucketFiles.length,
      totalSize,
    };
  });
}

export function getBucketByIdOrName(idOrName: string): BucketRecord | null {
  const found = state.buckets.find((b) => b.id === idOrName || b.name === idOrName);
  if (!found) return null;
  const bucketFolders = state.folders.filter((f) => f.bucketId === found.id);
  const bucketFiles = state.files.filter((f) => f.bucketId === found.id);
  return {
    ...found,
    folderCount: bucketFolders.length,
    fileCount: bucketFiles.length,
    totalSize: bucketFiles.reduce((sum, file) => sum + file.size, 0),
  };
}

export function createBucket(nameInput: string, displayNameInput: string, description: string, actor: string): BucketRecord {
  const name = sanitizeBucketName(nameInput);
  if (state.buckets.some((b) => b.name === name)) {
    throw new Error(`Bucket dengan nama "${name}" sudah ada.`);
  }
  const displayName = displayNameInput.trim() || name;
  if (displayName.length > 64) {
    throw new Error('Nama tampilan bucket maksimal 64 karakter.');
  }

  const dirPath = resolveConfinedPath(BUCKETS_ROOT, name);
  fs.mkdirSync(dirPath, { recursive: true });

  const bucket: StoredBucket = {
    id: crypto.randomUUID(),
    name,
    displayName,
    description: description.trim() || 'Bucket penyimpanan dokumen akademik.',
    createdAt: new Date().toISOString(),
  };

  state.buckets.push(bucket);
  addActivityLog(actor, 'CREATE_BUCKET', 'bucket', bucket.name, `Membuat bucket baru "${bucket.displayName}" (${bucket.name}).`);

  return {
    ...bucket,
    folderCount: 0,
    fileCount: 0,
    totalSize: 0,
  };
}

export function deleteBucket(bucketId: string, actor: string): void {
  const idx = state.buckets.findIndex((b) => b.id === bucketId);
  if (idx === -1) {
    throw new Error('Bucket tidak ditemukan.');
  }
  const bucket = state.buckets[idx];
  const hasFolders = state.folders.some((f) => f.bucketId === bucket.id);
  const hasFiles = state.files.some((f) => f.bucketId === bucket.id);

  if (hasFolders || hasFiles) {
    throw new Error('Bucket masih berisi folder atau file. Kosongkan isi bucket terlebih dahulu sebelum menghapus.');
  }

  const dirPath = resolveConfinedPath(BUCKETS_ROOT, bucket.name);
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }

  state.buckets.splice(idx, 1);
  addActivityLog(actor, 'DELETE_BUCKET', 'bucket', bucket.name, `Menghapus bucket kosong "${bucket.displayName}".`);
}

export function listFolders(bucketId: string, parentId?: string | null): FolderRecord[] {
  return state.folders
    .filter((f) => {
      if (f.bucketId !== bucketId) return false;
      if (parentId === undefined) return true;
      return f.parentId === parentId;
    })
    .map((folder) => ({
      ...folder,
      subfolderCount: state.folders.filter((sub) => sub.parentId === folder.id).length,
      fileCount: state.files.filter((file) => file.folderId === folder.id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getFolderById(folderId: string): FolderRecord | null {
  const folder = state.folders.find((f) => f.id === folderId);
  if (!folder) return null;
  return {
    ...folder,
    subfolderCount: state.folders.filter((sub) => sub.parentId === folder.id).length,
    fileCount: state.files.filter((file) => file.folderId === folder.id).length,
  };
}

export function getFolderByPath(bucketId: string, folderPath: string): FolderRecord | null {
  const normalized = folderPath.replace(/^\/+|\/+$/g, '');
  const folder = state.folders.find((f) => f.bucketId === bucketId && f.path === normalized);
  if (!folder) return null;
  return {
    ...folder,
    subfolderCount: state.folders.filter((sub) => sub.parentId === folder.id).length,
    fileCount: state.files.filter((file) => file.folderId === folder.id).length,
  };
}

export function createFolder(bucketId: string, parentId: string | null, rawName: string, actor: string): FolderRecord {
  const bucket = state.buckets.find((b) => b.id === bucketId);
  if (!bucket) {
    throw new Error('Bucket tujuan tidak ditemukan.');
  }

  const name = sanitizeFolderName(rawName);
  let parentPath = '';
  if (parentId) {
    const parent = state.folders.find((f) => f.id === parentId && f.bucketId === bucketId);
    if (!parent) {
      throw new Error('Folder induk tidak ditemukan pada bucket ini.');
    }
    parentPath = parent.path;
  }

  const fullPath = parentPath ? `${parentPath}/${name}` : name;
  if (state.folders.some((f) => f.bucketId === bucketId && f.path.toLowerCase() === fullPath.toLowerCase())) {
    throw new Error(`Folder "${name}" sudah ada di lokasi ini.`);
  }

  const segments = fullPath.split('/');
  const physicalDir = resolveConfinedPath(BUCKETS_ROOT, bucket.name, ...segments);
  fs.mkdirSync(physicalDir, { recursive: true });

  const folder: StoredFolder = {
    id: crypto.randomUUID(),
    bucketId,
    parentId,
    name,
    path: fullPath,
    createdAt: new Date().toISOString(),
  };

  state.folders.push(folder);
  addActivityLog(actor, 'CREATE_FOLDER', 'folder', `${bucket.name}/${fullPath}`, `Membuat folder "${name}" di bucket ${bucket.displayName}.`);

  return {
    ...folder,
    subfolderCount: 0,
    fileCount: 0,
  };
}

export function deleteFolder(folderId: string, actor: string): void {
  const idx = state.folders.findIndex((f) => f.id === folderId);
  if (idx === -1) {
    throw new Error('Folder tidak ditemukan.');
  }
  const folder = state.folders[idx];
  const bucket = state.buckets.find((b) => b.id === folder.bucketId);
  const hasSubfolders = state.folders.some((f) => f.parentId === folder.id);
  const hasFiles = state.files.some((f) => f.folderId === folder.id);

  if (hasSubfolders || hasFiles) {
    throw new Error('Folder tidak kosong. Hapus seluruh subfolder dan file di dalamnya terlebih dahulu.');
  }

  if (bucket) {
    const physicalDir = resolveConfinedPath(BUCKETS_ROOT, bucket.name, ...folder.path.split('/'));
    if (fs.existsSync(physicalDir)) {
      fs.rmSync(physicalDir, { recursive: true, force: true });
    }
  }

  state.folders.splice(idx, 1);
  addActivityLog(
    actor,
    'DELETE_FOLDER',
    'folder',
    `${bucket?.name || folder.bucketId}/${folder.path}`,
    `Menghapus folder kosong "${folder.name}".`
  );
}

function hydrateFile(file: StoredFile): FileRecord {
  const bucket = state.buckets.find((b) => b.id === file.bucketId);
  const folder = file.folderId ? state.folders.find((f) => f.id === file.folderId) : null;
  return {
    ...file,
    bucketName: bucket?.name || '',
    bucketDisplayName: bucket?.displayName || '',
    folderPath: folder?.path || '',
  };
}

export function listFiles(options: {
  bucketId?: string;
  folderId?: string | null;
  type?: string;
  q?: string;
  sort?: string;
  order?: string;
  limit?: number;
}): FileRecord[] {
  let result = state.files.slice();

  if (options.bucketId) {
    result = result.filter((f) => f.bucketId === options.bucketId);
  }
  if (options.folderId !== undefined) {
    result = result.filter((f) => f.folderId === options.folderId);
  }
  if (options.type && options.type !== 'all') {
    const t = options.type.toLowerCase();
    result = result.filter((f) => f.extension === t);
  }
  if (options.q) {
    const query = options.q.trim().toLowerCase();
    result = result.filter((f) => f.name.toLowerCase().includes(query));
  }

  const hydrated = result.map(hydrateFile);

  const sortField = options.sort || 'uploadedAt';
  const dir = options.order === 'asc' ? 1 : -1;

  hydrated.sort((a, b) => {
    if (sortField === 'name') {
      return a.name.localeCompare(b.name) * dir;
    }
    if (sortField === 'size') {
      return (a.size - b.size) * dir;
    }
    return (new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()) * dir;
  });

  if (options.limit && options.limit > 0) {
    return hydrated.slice(0, options.limit);
  }
  return hydrated;
}

export function getFileById(fileId: string): FileRecord | null {
  const found = state.files.find((f) => f.id === fileId);
  return found ? hydrateFile(found) : null;
}

export function getPhysicalFilePath(file: FileRecord): string {
  const segments = file.storagePath.split('/').filter(Boolean);
  return resolveConfinedPath(BUCKETS_ROOT, ...segments);
}

export function validateUploadTarget(
  bucketId: string,
  folderId: string | null,
  rawName: string,
  size: number
): {
  bucket: StoredBucket;
  folder: StoredFolder | null;
  safeName: string;
  extension: FileExtension;
  storagePath: string;
  physicalPath: string;
} {
  const bucket = state.buckets.find((b) => b.id === bucketId);
  if (!bucket) {
    throw new Error('Bucket tujuan tidak ditemukan.');
  }

  let folder: StoredFolder | null = null;
  if (folderId) {
    folder = state.folders.find((f) => f.id === folderId && f.bucketId === bucketId) || null;
    if (!folder) {
      throw new Error('Folder tujuan tidak ditemukan pada bucket ini.');
    }
  }

  if (size <= 0 || size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Ukuran file harus lebih dari 0 byte dan maksimal 10 MB.');
  }

  const { safeName, extension } = validateFileNameAndExt(rawName);
  const collision = state.files.some(
    (f) => f.bucketId === bucketId && f.folderId === folderId && f.name.toLowerCase() === safeName.toLowerCase()
  );
  if (collision) {
    throw new Error(`File "${safeName}" sudah ada pada folder ini.`);
  }

  const segments = folder ? [bucket.name, ...folder.path.split('/'), safeName] : [bucket.name, safeName];
  const physicalPath = resolveConfinedPath(BUCKETS_ROOT, ...segments);
  const storagePath = segments.join('/');

  return { bucket, folder, safeName, extension, storagePath, physicalPath };
}

export function commitUploadedFile(params: {
  bucketId: string;
  folderId: string | null;
  name: string;
  storagePath: string;
  extension: FileExtension;
  size: number;
  actor: string;
}): FileRecord {
  const physicalPath = resolveConfinedPath(BUCKETS_ROOT, ...params.storagePath.split('/'));
  if (!fs.existsSync(physicalPath)) {
    throw new Error('Objek fisik belum ditemukan di penyimpanan. Silakan unggah ulang.');
  }
  const stat = fs.statSync(physicalPath);

  const file: StoredFile = {
    id: crypto.randomUUID(),
    bucketId: params.bucketId,
    folderId: params.folderId,
    name: params.name,
    storagePath: params.storagePath,
    mimeType: CANONICAL_MIME_BY_EXT[params.extension],
    extension: params.extension,
    size: stat.size,
    uploadedAt: new Date().toISOString(),
  };

  state.files.push(file);
  const hydrated = hydrateFile(file);
  addActivityLog(
    params.actor,
    'UPLOAD_FILE',
    'file',
    file.name,
    `Mengunggah "${file.name}" ke ${hydrated.bucketDisplayName}${hydrated.folderPath ? `/${hydrated.folderPath}` : ''}.`
  );

  return hydrated;
}

export function renameFile(fileId: string, newRawName: string, actor: string): FileRecord {
  const file = state.files.find((f) => f.id === fileId);
  if (!file) {
    throw new Error('File tidak ditemukan.');
  }

  const requestedTrimmed = newRawName.trim();
  const hasDot = requestedTrimmed.includes('.');
  const candidateName = hasDot ? requestedTrimmed : `${requestedTrimmed}.${file.extension}`;
  const { safeName, extension } = validateFileNameAndExt(candidateName);

  if (extension !== file.extension) {
    throw new Error(`Ekstensi file tidak dapat diubah (tetap .${file.extension}).`);
  }

  const duplicate = state.files.some(
    (f) =>
      f.id !== file.id &&
      f.bucketId === file.bucketId &&
      f.folderId === file.folderId &&
      f.name.toLowerCase() === safeName.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`Nama file "${safeName}" sudah digunakan di folder yang sama.`);
  }

  const bucket = state.buckets.find((b) => b.id === file.bucketId);
  const folder = file.folderId ? state.folders.find((f) => f.id === file.folderId) : null;
  if (!bucket) {
    throw new Error('Bucket induk tidak ditemukan.');
  }

  const oldPath = resolveConfinedPath(BUCKETS_ROOT, ...file.storagePath.split('/'));
  const newSegments = folder ? [bucket.name, ...folder.path.split('/'), safeName] : [bucket.name, safeName];
  const newPath = resolveConfinedPath(BUCKETS_ROOT, ...newSegments);

  if (fs.existsSync(oldPath) && oldPath !== newPath) {
    fs.renameSync(oldPath, newPath);
  }

  const oldName = file.name;
  file.name = safeName;
  file.storagePath = newSegments.join('/');
  persistState();

  addActivityLog(actor, 'RENAME_FILE', 'file', safeName, `Mengubah nama file "${oldName}" menjadi "${safeName}".`);
  return hydrateFile(file);
}

export function deleteFile(fileId: string, actor: string): void {
  const idx = state.files.findIndex((f) => f.id === fileId);
  if (idx === -1) {
    throw new Error('File tidak ditemukan.');
  }
  const file = state.files[idx];
  const hydrated = hydrateFile(file);
  const physicalPath = resolveConfinedPath(BUCKETS_ROOT, ...file.storagePath.split('/'));
  if (fs.existsSync(physicalPath)) {
    fs.unlinkSync(physicalPath);
  }

  state.files.splice(idx, 1);
  addActivityLog(
    actor,
    'DELETE_FILE',
    'file',
    file.name,
    `Menghapus file "${file.name}" dari ${hydrated.bucketDisplayName}${hydrated.folderPath ? `/${hydrated.folderPath}` : ''}.`
  );
}

export function getStorageStats(): StorageStats {
  const breakdownByType: StorageStats['breakdownByType'] = {
    pdf: { count: 0, size: 0 },
    docx: { count: 0, size: 0 },
    xlsx: { count: 0, size: 0 },
    jpg: { count: 0, size: 0 },
  };

  let totalSizeBytes = 0;
  for (const file of state.files) {
    totalSizeBytes += file.size;
    breakdownByType[file.extension].count += 1;
    breakdownByType[file.extension].size += file.size;
  }

  const bucketBreakdown = listBuckets().map((b) => ({
    id: b.id,
    name: b.name,
    displayName: b.displayName,
    fileCount: b.fileCount,
    folderCount: b.folderCount,
    totalSize: b.totalSize,
  }));

  return {
    totalBuckets: state.buckets.length,
    totalFolders: state.folders.length,
    totalFiles: state.files.length,
    totalSizeBytes,
    maxQuotaBytes: MAX_QUOTA_BYTES,
    breakdownByType,
    bucketBreakdown,
  };
}

export function listActivityLogs(limit = 100): ActivityLogRecord[] {
  return state.activityLogs.slice(0, limit);
}
