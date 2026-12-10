import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  extractBearerToken,
  getEnvAdminConfig,
  hashPassword,
  issueSessionToken,
  requireAdmin,
  revokeSessionToken,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  commitUploadedFile,
  createBucket,
  createFolder,
  deleteBucket,
  deleteFile,
  deleteFolder,
  getAdminCredential,
  getBucketByIdOrName,
  getFileById,
  getFolderById,
  getFolderByPath,
  getPhysicalFilePath,
  getStorageStats,
  initializeStorageAndSeed,
  listActivityLogs,
  listBuckets,
  listFiles,
  listFolders,
  MAX_FILE_SIZE_BYTES,
  renameFile,
  setAdminCredential,
  validateUploadTarget,
} from './server/store.ts';
import type { FileExtension } from './src/types.ts';

interface PendingUploadTicket {
  bucketId: string;
  folderId: string | null;
  safeName: string;
  extension: FileExtension;
  storagePath: string;
  physicalPath: string;
  expectedSize: number;
  uploaded: boolean;
  actor: string;
  expiresAt: number;
}

const pendingUploads = new Map<string, PendingUploadTicket>();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

export async function createApp() {
  await initializeStorageAndSeed();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // --- Auth Routes ---
  app.get('/api/auth/status', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    const storedAdmin = getAdminCredential();
    const setupRequired = !envAdmin && !storedAdmin;
    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    res.json({
      authenticated: Boolean(session),
      setupRequired,
      adminEmail: session?.email || null,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    const existing = getAdminCredential();
    if (envAdmin || existing) {
      res.status(409).json({
        error: 'Akun administrator sudah dikonfigurasi. Silakan masuk menggunakan formulir login.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Masukkan alamat email administrator yang valid.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter dan maksimal 128 karakter.' });
      return;
    }

    try {
      const { hash, salt } = hashPassword(password);
      setAdminCredential({
        email,
        passwordHash: hash,
        salt,
        claimedAt: new Date().toISOString(),
      });
      const session = issueSessionToken(email);
      res.status(201).json({
        token: session.token,
        email,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengaktifkan akun administrator.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      const emailMatch = email === envAdmin.email.toLowerCase();
      const { hash, salt } = hashPassword(envAdmin.password);
      const passMatch = verifyPassword(password, salt, hash);
      if (!emailMatch || !passMatch) {
        res.status(401).json({ error: 'Email atau kata sandi administrator salah.' });
        return;
      }
      const session = issueSessionToken(envAdmin.email);
      res.json({ token: session.token, email: envAdmin.email, expiresAt: session.expiresAt });
      return;
    }

    const stored = getAdminCredential();
    if (!stored) {
      res.status(400).json({
        error: 'Akun administrator belum diaktifkan. Silakan buat kata sandi administrator terlebih dahulu.',
      });
      return;
    }

    if (email !== stored.email.toLowerCase() || !verifyPassword(password, stored.salt, stored.passwordHash)) {
      res.status(401).json({ error: 'Email atau kata sandi administrator salah.' });
      return;
    }

    const session = issueSessionToken(stored.email);
    res.json({ token: session.token, email: stored.email, expiresAt: session.expiresAt });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokeSessionToken(token);
    }
    res.json({ ok: true });
  });

  // --- Stats & Activity ---
  app.get('/api/stats', (_req, res) => {
    res.json(getStorageStats());
  });

  app.get('/api/activity', (req, res) => {
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 100;
    res.json({ logs: listActivityLogs(Number.isFinite(limit) ? limit : 100) });
  });

  // --- Buckets ---
  app.get('/api/buckets', (_req, res) => {
    res.json({ buckets: listBuckets() });
  });

  app.get('/api/buckets/:id', (req, res) => {
    const bucket = getBucketByIdOrName(req.params.id);
    if (!bucket) {
      res.status(404).json({ error: 'Bucket tidak ditemukan.' });
      return;
    }
    const folders = listFolders(bucket.id, null);
    const files = listFiles({ bucketId: bucket.id, folderId: null, sort: 'uploadedAt', order: 'desc' });
    res.json({ bucket, folders, files });
  });

  app.post('/api/buckets', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName : name;
      const description = typeof req.body?.description === 'string' ? req.body.description : '';
      const bucket = createBucket(name, displayName, description, req.adminEmail || 'Administrator');
      res.status(201).json({ bucket });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal membuat bucket.' });
    }
  });

  app.delete('/api/buckets/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      deleteBucket(String(req.params.id), req.adminEmail || 'Administrator');
      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus bucket.';
      res.status(message.includes('tidak ditemukan') ? 404 : 400).json({ error: message });
    }
  });

  // --- Folders ---
  app.get('/api/folders', (req, res) => {
    const bucketId = typeof req.query.bucketId === 'string' ? req.query.bucketId : '';
    if (!bucketId) {
      res.status(400).json({ error: 'Parameter bucketId diperlukan.' });
      return;
    }
    const bucket = getBucketByIdOrName(bucketId);
    if (!bucket) {
      res.status(404).json({ error: 'Bucket tidak ditemukan.' });
      return;
    }

    const pathQuery = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    if (pathQuery) {
      const currentFolder = getFolderByPath(bucket.id, pathQuery);
      if (!currentFolder) {
        res.status(404).json({ error: 'Folder tidak ditemukan.' });
        return;
      }
      const folders = listFolders(bucket.id, currentFolder.id);
      const files = listFiles({ bucketId: bucket.id, folderId: currentFolder.id });
      res.json({ bucket, currentFolder, folders, files });
      return;
    }

    const parentIdParam = req.query.parentId;
    const parentId =
      parentIdParam === 'null' || parentIdParam === ''
        ? null
        : typeof parentIdParam === 'string'
          ? parentIdParam
          : undefined;
    res.json({ folders: listFolders(bucket.id, parentId) });
  });

  app.post('/api/folders', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const bucketId = typeof req.body?.bucketId === 'string' ? req.body.bucketId : '';
      const parentId = typeof req.body?.parentId === 'string' && req.body.parentId ? req.body.parentId : null;
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const folder = createFolder(bucketId, parentId, name, req.adminEmail || 'Administrator');
      res.status(201).json({ folder });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal membuat folder.' });
    }
  });

  app.delete('/api/folders/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const folder = getFolderById(String(req.params.id));
      if (!folder) {
        res.status(404).json({ error: 'Folder tidak ditemukan.' });
        return;
      }
      deleteFolder(folder.id, req.adminEmail || 'Administrator');
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menghapus folder.' });
    }
  });

  // --- Files & Search ---
  app.get('/api/files', (req, res) => {
    const bucketId = typeof req.query.bucketId === 'string' ? req.query.bucketId : undefined;
    const folderIdRaw = req.query.folderId;
    const folderId =
      folderIdRaw === 'null' ? null : typeof folderIdRaw === 'string' && folderIdRaw ? folderIdRaw : undefined;
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const order = typeof req.query.order === 'string' ? req.query.order : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;

    res.json({ files: listFiles({ bucketId, folderId, type, q, sort, order, limit }) });
  });

  app.get('/api/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const bucketId = typeof req.query.bucketId === 'string' ? req.query.bucketId : undefined;
    const files = listFiles({ q, type, bucketId, sort: 'name', order: 'asc' });
    res.json({ files, query: q, total: files.length });
  });

  app.post('/api/files/upload-url', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const bucketId = typeof req.body?.bucketId === 'string' ? req.body.bucketId : '';
      const folderId = typeof req.body?.folderId === 'string' && req.body.folderId ? req.body.folderId : null;
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const size = Number(req.body?.size || 0);

      const target = validateUploadTarget(bucketId, folderId, name, size);
      const uploadToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = Date.now() + 5 * 60_000;

      pendingUploads.set(uploadToken, {
        bucketId: target.bucket.id,
        folderId: target.folder?.id || null,
        safeName: target.safeName,
        extension: target.extension,
        storagePath: target.storagePath,
        physicalPath: target.physicalPath,
        expectedSize: size,
        uploaded: false,
        actor: req.adminEmail || 'Administrator',
        expiresAt,
      });

      res.json({
        uploadToken,
        uploadUrl: '/api/files/upload',
        expiresAt,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Otorisasi upload gagal.' });
    }
  });

  app.post('/api/files/upload', requireAdmin, upload.single('file'), (req, res) => {
    const uploadToken = typeof req.body?.uploadToken === 'string' ? req.body.uploadToken : '';
    const ticket = pendingUploads.get(uploadToken);

    if (!ticket || Date.now() > ticket.expiresAt) {
      pendingUploads.delete(uploadToken);
      res.status(400).json({ error: 'Token upload tidak valid atau sudah kedaluwarsa.' });
      return;
    }

    if (!req.file || !req.file.buffer) {
      res.status(400).json({ error: 'Berkas upload tidak ditemukan.' });
      return;
    }

    if (req.file.buffer.length > MAX_FILE_SIZE_BYTES) {
      res.status(400).json({ error: 'Ukuran berkas melebihi batas maksimal 10 MB.' });
      return;
    }

    try {
      fs.mkdirSync(path.dirname(ticket.physicalPath), { recursive: true });
      fs.writeFileSync(ticket.physicalPath, req.file.buffer);
      ticket.uploaded = true;
      res.json({ ok: true, size: req.file.buffer.length });
    } catch {
      res.status(500).json({ error: 'Gagal menulis berkas ke penyimpanan server.' });
    }
  });

  app.post('/api/files/complete', requireAdmin, (req: AuthenticatedRequest, res) => {
    const uploadToken = typeof req.body?.uploadToken === 'string' ? req.body.uploadToken : '';
    const ticket = pendingUploads.get(uploadToken);

    if (!ticket || !ticket.uploaded) {
      res.status(400).json({ error: 'Upload belum selesai atau token tidak ditemukan.' });
      return;
    }

    try {
      const file = commitUploadedFile({
        bucketId: ticket.bucketId,
        folderId: ticket.folderId,
        name: ticket.safeName,
        storagePath: ticket.storagePath,
        extension: ticket.extension,
        size: ticket.expectedSize,
        actor: req.adminEmail || ticket.actor,
      });
      pendingUploads.delete(uploadToken);
      res.status(201).json({ file });
    } catch (err) {
      pendingUploads.delete(uploadToken);
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyelesaikan unggahan file.' });
    }
  });

  app.get('/api/files/:id/preview', (req, res) => {
    const file = getFileById(req.params.id);
    if (!file) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
      return;
    }
    if (file.extension !== 'pdf' && file.extension !== 'jpg') {
      res.status(400).json({ error: 'Pratinjau hanya tersedia untuk dokumen PDF dan gambar JPG.' });
      return;
    }
    const physicalPath = getPhysicalFilePath(file);
    if (!fs.existsSync(physicalPath)) {
      res.status(404).json({ error: 'Objek file fisik tidak ditemukan di server.' });
      return;
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.name)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(physicalPath);
  });

  app.get('/api/files/:id/download', (req, res) => {
    const file = getFileById(req.params.id);
    if (!file) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
      return;
    }
    const physicalPath = getPhysicalFilePath(file);
    if (!fs.existsSync(physicalPath)) {
      res.status(404).json({ error: 'Objek file fisik tidak ditemukan di server.' });
      return;
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(physicalPath, file.name);
  });

  app.patch('/api/files/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const updated = renameFile(String(req.params.id), name, req.adminEmail || 'Administrator');
      res.json({ file: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah nama file.';
      res.status(msg.includes('tidak ditemukan') ? 404 : 400).json({ error: msg });
    }
  });

  app.delete('/api/files/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      deleteFile(String(req.params.id), req.adminEmail || 'Administrator');
      res.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus file.';
      res.status(msg.includes('tidak ditemukan') ? 404 : 400).json({ error: msg });
    }
  });

  // Multer error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Ukuran file melebihi batas maksimal 10 MB.' });
      return;
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = await createApp();

  // --- Vite Dev Middleware or Static Prod Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MechaStorage server listening on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start MechaStorage server:', err);
    process.exit(1);
  });
}
