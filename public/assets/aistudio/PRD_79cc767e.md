# Product Requirements Document (PRD)
## MechaStorage — UAS Cloud Computing

| Informasi | Keterangan |
|---|---|
| Versi | 1.0 |
| Status | Perencanaan |
| Platform | Responsive Web Application |
| Bahasa | Indonesia |
| Institusi | Universitas Pamulang |
| Tahun akademik | 2026/2027 |
| Referensi fitur | https://uas-bucket-storage-sepia.vercel.app/ |
| Referensi desain | https://pin.it/2KSjNXt2l |
| Referensi teknologi | https://mechacloud.vercel.app/ |

## 1. Latar belakang
Institusi pendidikan membutuhkan penyimpanan cloud terpusat untuk data mahasiswa, dosen, materi perkuliahan, administrasi, dan arsip akademik. MechaStorage merupakan aplikasi bucket storage yang memungkinkan administrator mengelola bucket, folder, file, dan pencarian dokumen melalui website.

## 2. Tujuan produk
- Memenuhi seluruh kriteria UAS Cloud Computing.
- Membangun penyimpanan cloud yang benar-benar berfungsi, bukan sekadar mockup.
- Menyediakan pengelolaan dokumen terpusat dengan UI modern, minimalis, responsif, dan mudah digunakan.
- Mengintegrasikan frontend, backend, database, dan object storage.
- Menyediakan website publik melalui Vercel.

## 3. Target pengguna
Administrator sebagai pengelola utama; staf akademik, staf administrasi, dosen, dan dosen penguji sebagai calon pengguna. MVP menggunakan satu peran administrator untuk operasi perubahan data.

## 4. Kriteria wajib UAS
| Kriteria | Bobot | Target |
|---|---:|---|
| Pembuatan bucket | 15% | Lima bucket wajib |
| Struktur folder | 20% | Folder sesuai kebutuhan setiap bucket |
| Upload file | 15% | Minimal tiga file valid per bucket |
| Pencarian | 20% | Pencarian berdasarkan nama file dan pengujian hasil |
| Deployment | 30% | Website aktif dan dapat diakses publik |
| **Total** | **100%** | |

## 5. Functional requirements
| ID | Fitur | Prioritas |
|---|---|---|
| FR-01 | Dashboard penyimpanan | Tinggi |
| FR-02 | Membuat bucket | Wajib |
| FR-03 | Daftar bucket | Wajib |
| FR-04 | Menghapus bucket | Wajib |
| FR-05 | Membuat folder | Wajib |
| FR-06 | Navigasi antar-folder | Wajib |
| FR-07 | Upload file | Wajib |
| FR-08 | Drag and drop upload | Tinggi |
| FR-09 | Pencarian nama file lintas bucket | Wajib |
| FR-10 | Download file | Tinggi |
| FR-11 | Hapus file | Tinggi |
| FR-12 | Hapus folder | Tinggi |
| FR-13 | Ubah nama file | Menengah |
| FR-14 | Preview PDF dan JPG | Tinggi |
| FR-15 | Statistik penyimpanan aktual | Tinggi |
| FR-16 | Breadcrumb navigation | Tinggi |
| FR-17 | Grid view dan list view | Menengah |
| FR-18 | Filter tipe file | Menengah |
| FR-19 | Sorting file | Menengah |
| FR-20 | Notifikasi dan riwayat aktivitas | Tinggi |
| FR-21 | Responsive layout | Tinggi |
| FR-22 | Deployment publik | Wajib |
| FR-23 | Autentikasi administrator | Tinggi |

Dashboard menampilkan jumlah bucket, folder, file, kapasitas terpakai, daftar bucket, dan file terbaru. Statistik harus berasal dari data aktual.

## 6. Struktur bucket dan folder
```text
bucket-akademik/
  Data_Mahasiswa/
  Data_Nilai/
  Kartu_Rencana_Studi/
  Transkrip_Nilai/
bucket-dosen/
  Data_Dosen/
  RPS/
  Materi_Pengajaran/
bucket-materi/
  Modul_Perkuliahan/
  Presentasi/
  Tugas_Kuliah/
bucket-administrasi/
  Surat_Masuk/
  Surat_Keluar/
  Dokumen_Administrasi/
bucket-arsip/
  Arsip_Mahasiswa/
  Arsip_Dosen/
  Arsip_Tahunan/
```
Target awal: 5 bucket, 16 folder, minimal 15 file.

## 7. Dataset awal
| Bucket | File | Folder |
|---|---|---|
| Akademik | Data_Mahasiswa.xlsx | Data_Mahasiswa |
| Akademik | Rekap_Nilai.xlsx | Data_Nilai |
| Akademik | KRS_Mahasiswa.pdf | Kartu_Rencana_Studi |
| Dosen | Data_Dosen.xlsx | Data_Dosen |
| Dosen | RPS_Cloud_Computing.pdf | RPS |
| Dosen | Materi_Pengajaran.docx | Materi_Pengajaran |
| Materi | Modul_Cloud_Computing.pdf | Modul_Perkuliahan |
| Materi | Materi_Virtualisasi.pdf | Presentasi |
| Materi | Tugas_Cloud_Computing.docx | Tugas_Kuliah |
| Administrasi | Surat_Masuk.pdf | Surat_Masuk |
| Administrasi | Surat_Keluar.docx | Surat_Keluar |
| Administrasi | Rekap_Administrasi.xlsx | Dokumen_Administrasi |
| Arsip | Arsip_Mahasiswa.pdf | Arsip_Mahasiswa |
| Arsip | Arsip_Dosen.docx | Arsip_Dosen |
| Arsip | Dokumentasi_Akademik.jpg | Arsip_Tahunan |

Gunakan dokumen simulasi yang valid, dapat dibuka, dan tidak mengandung data pribadi nyata.

## 8. UI/UX design
### Design direction
Modern Minimalist Cloud Storage Dashboard. Gunakan referensi Pinterest untuk arah visual dan website UAS Bucket Storage untuk inventaris fitur. Buat implementasi dan aset orisinal.

| Komponen | Spesifikasi awal |
|---|---|
| Background | Off-white |
| Sidebar | Putih atau abu-abu muda |
| Font | Inter atau Plus Jakarta Sans |
| Ikon | Lucide Icons |
| Radius | 8–12 px |
| Shadow | Minimal |
| Layout | Desktop-first, responsive |
| Animasi | Halus, menghormati reduced motion |
| Komponen | Reusable, spacing konsisten |

### Color palette
| Token | HEX |
|---|---|
| Background | #F8F9FC |
| Surface | #FFFFFF |
| Primary | #6366F1 |
| Text primary | #1E293B |
| Text secondary | #64748B |
| Success | #16A34A |
| Danger | #DC2626 |

Sesuaikan kontras warna teks dan tombol agar memenuhi aksesibilitas.

### Wireframe dashboard
```text
+------------------+---------------------------------------------+
| MechaStorage     | Search...                       Profil     |
| Dashboard        +---------------------------------------------+
| Buckets          | Overview                     + Buat Bucket |
| Semua File       | [Bucket] [Folder] [File] [Storage Used]      |
| Aktivitas        |                                             |
|                  | Bucket Storage                              |
| BUCKETS          | [Akademik] [Dosen] [Materi] [Admin] [Arsip]  |
| Akademik         |                                             |
| Dosen            | File Terbaru                                |
| Materi           | Nama File | Bucket | Ukuran | Aksi          |
| Administrasi     |                                             |
| Arsip            |                                             |
| Storage Used     |                                             |
+------------------+---------------------------------------------+
```
Pada mobile, sidebar menjadi drawer dan kartu serta tabel menyesuaikan lebar layar. Jangan menampilkan tombol yang tidak berfungsi.

## 9. Halaman website
| Halaman | Route | Fungsi |
|---|---|---|
| Dashboard | `/` | Ringkasan penyimpanan |
| Buckets | `/buckets` | Daftar bucket |
| Bucket detail | `/buckets/[id]` | Isi bucket |
| Folder detail | `/buckets/[id]/[...path]` | Isi folder |
| Semua file | `/files` | Daftar dokumen |
| Search | `/search` | Hasil pencarian |
| Aktivitas | `/activity` | Riwayat aktivitas |
| Login | `/login` | Autentikasi |

## 10. User flow
```mermaid
flowchart TD
 A[Buka URL publik] --> B[Dashboard]
 B --> C[Pilih bucket]
 B --> D[Login administrator]
 D --> E[Buat atau kelola bucket]
 E --> C
 C --> F[Pilih folder]
 F --> G[Kelola file]
 G --> H[Upload]
 G --> I[Cari dan unduh]
 G --> J[Hapus dengan konfirmasi]
 H --> K[Supabase Storage]
 I --> K
 J --> K
```
Operasi perubahan data harus memiliki sesi administrator yang valid. Pengunjung publik hanya memperoleh akses baca terhadap data simulasi yang diizinkan.

## 11. Technology stack
| Teknologi | Fungsi |
|---|---|
| Next.js | Frontend dan backend API |
| TypeScript | Bahasa pemrograman |
| Tailwind CSS | Styling |
| shadcn/ui | Komponen UI |
| Supabase Storage | Object storage |
| Supabase PostgreSQL | Metadata dan log |
| Supabase Auth | Autentikasi |
| GitHub | Repository dan version control |
| Vercel | Hosting dan deployment |

## 12. Arsitektur sistem
```mermaid
flowchart TD
 U[User / Browser] --> F
 subgraph V[Vercel Cloud]
 F[Next.js Frontend] --> A[Next.js Backend API]
 end
 subgraph S[Supabase Cloud]
 ST[Storage: Buckets dan Files]
 DB[PostgreSQL: Metadata dan Log]
 AU[Auth: User Session]
 end
 A --> ST
 A --> DB
 A --> AU
 F -->|Upload terotorisasi| ST
 GH[GitHub Repository] -->|Deployment| V
```
File tidak disimpan pada filesystem lokal Vercel. Upload dilakukan langsung ke Supabase melalui mekanisme terotorisasi. Metadata dan objek storage harus tetap konsisten; kegagalan parsial ditangani dengan retry atau kompensasi yang aman.

## 13. Database schema
| Tabel | Kolom |
|---|---|
| buckets | id UUID PK, name TEXT UNIQUE, description TEXT, created_at TIMESTAMPTZ |
| folders | id UUID PK, bucket_id UUID FK, parent_id UUID FK nullable, name TEXT, path TEXT, created_at TIMESTAMPTZ |
| files | id UUID PK, bucket_id UUID FK, folder_id UUID FK nullable, name TEXT, storage_path TEXT, mime_type TEXT, size BIGINT, uploaded_at TIMESTAMPTZ |
| activity_logs | id UUID PK, user_id UUID FK, action TEXT, target_type TEXT, target_name TEXT, created_at TIMESTAMPTZ |

Nama bucket pada metadata harus sesuai dengan ID bucket fisik Supabase. Terapkan unique constraint pada path dalam bucket, indeks pencarian nama, validasi relasi folder terhadap bucket, dan pembatasan ukuran file. Jangan menggunakan tabel metadata sebagai pengganti bucket fisik.

```mermaid
erDiagram
 BUCKETS ||--o{ FOLDERS : contains
 BUCKETS ||--o{ FILES : contains
 FOLDERS o|--o{ FOLDERS : parent
 FOLDERS o|--o{ FILES : contains
 AUTH_USERS ||--o{ ACTIVITY_LOGS : performs
```

## 14. API requirements
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/buckets` | Daftar bucket |
| POST | `/api/buckets` | Buat bucket |
| DELETE | `/api/buckets/[id]` | Hapus bucket |
| GET | `/api/folders` | Daftar folder |
| POST | `/api/folders` | Buat folder |
| DELETE | `/api/folders/[id]` | Hapus folder |
| GET | `/api/files` | Daftar file |
| POST | `/api/files/upload-url` | Otorisasi upload |
| POST | `/api/files/complete` | Verifikasi objek dan simpan metadata |
| GET | `/api/files/[id]/download` | Download terotorisasi |
| PATCH | `/api/files/[id]` | Ubah nama file |
| DELETE | `/api/files/[id]` | Hapus file |
| GET | `/api/search` | Pencarian nama file |
| GET | `/api/stats` | Statistik aktual |
| GET | `/api/activity` | Riwayat aktivitas |

## 15. Non-functional requirements
| Aspek | Ketentuan |
|---|---|
| Performance | Target dashboard dimuat dalam 3 detik pada jaringan normal; ukur pada pengujian |
| Security | HTTPS, autentikasi, RLS, Storage Policies |
| Responsiveness | Desktop, tablet, mobile |
| File validation | Validasi nama, format, ukuran dan izin |
| File size | Maksimal 10 MB per file sebagai konfigurasi awal |
| File format | PDF, DOCX, XLSX, JPG |
| Accessibility | Kontras, keyboard, focus state, label, touch target |
| Reliability | Data tetap ada setelah refresh |
| Maintainability | Kode modular dan terdokumentasi |
| Error handling | Pesan informatif dan pemulihan kegagalan |
| Compatibility | Chrome, Edge, Firefox modern |

## 16. Security requirements
- Service Role Key hanya pada server; jangan mengekspos secret ke browser atau repository.
- Gunakan `.env.example` tanpa nilai rahasia.
- Bucket private secara default. Gunakan signed URL berumur pendek untuk download dan preview yang diizinkan.
- Verifikasi identitas dan otorisasi administrator pada setiap endpoint mutasi; terapkan RLS dan Storage Policies.
- Validasi input server-side dan batasi path agar tidak mengakses objek yang tidak diizinkan.
- Konfirmasi penghapusan; tolak penghapusan bucket/folder yang masih berisi data.
- Pengunjung publik hanya dapat melihat data simulasi yang telah diizinkan; siapkan metode akses penguji secara aman.
- Jangan memasukkan dokumen akademik nyata atau kredensial dalam dataset dan laporan.

## 17. UI states
| State | Perilaku |
|---|---|
| Loading | Skeleton atau indikator proses |
| Empty | Petunjuk ketika bucket/folder kosong |
| Success | Notifikasi setelah operasi benar-benar berhasil |
| Error | Pesan kegagalan dan opsi tindakan |
| Upload | Progress, status, validasi, retry |
| Confirmation | Dialog sebelum penghapusan |
| No results | Informasi pencarian tidak ditemukan |
| Unauthorized | Arahkan ke login atau jelaskan keterbatasan izin |

## 18. Acceptance criteria
- [ ] Lima bucket wajib tersedia secara fisik di Supabase Storage.
- [ ] Administrator dapat membuat bucket tambahan.
- [ ] Administrator dapat menghapus bucket kosong.
- [ ] Setiap bucket mempunyai struktur folder.
- [ ] Folder dan subfolder dapat dibuat.
- [ ] Minimal tiga file valid tersedia di setiap bucket.
- [ ] Upload melalui tombol berhasil.
- [ ] Upload melalui drag and drop berhasil.
- [ ] File tersimpan di lokasi yang sesuai.
- [ ] Pencarian nama file lintas bucket berhasil.
- [ ] Hasil pencarian sesuai kata kunci.
- [ ] PDF dan JPG dapat dipratinjau.
- [ ] DOCX dan XLSX dapat diunduh.
- [ ] File dan folder kosong dapat dihapus dengan konfirmasi.
- [ ] Metadata konsisten dengan objek storage.
- [ ] Statistik dashboard menggunakan data aktual.
- [ ] Data tetap tersedia setelah refresh.
- [ ] Pengguna tanpa izin tidak dapat mengubah data.
- [ ] UI responsif pada desktop dan mobile.
- [ ] Source code tersedia di GitHub.
- [ ] Aplikasi berhasil di-deploy melalui Vercel.
- [ ] URL dapat diakses publik.
- [ ] Tidak ada error kritis pada pengujian.
- [ ] Dokumentasi dan bukti pengujian tersedia.

## 19. Tahapan pengembangan
1. Recon & Planning: analisis soal, inventaris fitur referensi, desain Pinterest, PRD.
2. Architecture: rancangan database, API, storage, keamanan.
3. UI/UX Design: buat DESIGN.md dan komponen reusable.
4. Frontend Development: dashboard, bucket, folder, file manager, search.
5. Backend Development: Supabase, Auth, Storage, API.
6. Integration & Seeding: lima bucket, 16 folder, 15 file simulasi.
7. Testing & Design Review: pengujian fungsi, keamanan, responsivitas, fidelity referensi.
8. Deployment: GitHub, environment variables, Vercel.
9. Documentation: PDF, screenshot, arsitektur, ZIP.

Gunakan pendekatan Replica Skill yang diadaptasi secara clean-room dan Anti-Slop: observasi referensi yang sah, implementasi orisinal, desain konsisten, aksesibilitas, pengujian nyata, dan pengungkapan batasan. Jangan mengklaim hasil tes yang belum dijalankan.

## 20. Deliverables akhir
| Deliverable | Format |
|---|---|
| PRD | PRD.md |
| Pedoman desain | DESIGN.md |
| Frontend | Next.js / TypeScript |
| Backend | Next.js API |
| Database schema | SQL |
| Dataset simulasi | Minimal 15 file |
| Repository | GitHub |
| Website aktif | URL Vercel |
| Dokumentasi instalasi | README.md |
| Konfigurasi contoh | .env.example |
| Laporan praktikum | PDF |
| Bukti pengujian | Screenshot |
| Source code lengkap dan konfigurasi | ZIP |

Laporan PDF harus memuat diagram alur arsitektur, penjelasan implementasi setiap komponen, dan screenshot bukti keberhasilan setiap tahapan. Arsip ZIP harus memuat frontend, backend, dan berkas konfigurasi yang diperlukan tanpa secret.

## 21. Out of scope
AI, pembayaran/langganan, kolaborasi real-time, integrasi Google Drive, aplikasi mobile native, dan sistem multi-tenant.

## 22. Definition of Done
Seluruh kriteria UAS terpenuhi, fitur utama berfungsi secara nyata, integrasi Supabase selesai, source code tersedia di GitHub, website publik aktif di Vercel, pengujian lulus, dan dokumen pengumpulan lengkap.

## 23. Asumsi dan batasan verifikasi
- Sumber persyaratan akademik: `Salinan SOAL_UAS_PROJECT_CLOUD COMPUTING _SUBARKAH ABDULLAH - Subarkah Abdullah.pdf`, khususnya bagian penugasan dan bobot penilaian.
- Nama MechaStorage, palet warna, framework, autentikasi, struktur database, batas 10 MB, dan folder tambahan merupakan usulan rancangan awal.
- Kesamaan fitur dan visual dengan kedua situs referensi belum terverifikasi secara menyeluruh. Inventaris fitur dan audit desain harus dilakukan sebelum implementasi; perbarui PRD bila terdapat perbedaan.
- Diagram dan wireframe merupakan rancangan, bukan bukti implementasi. Seluruh checklist pengujian belum dikerjakan.
