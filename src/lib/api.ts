import type {
  ActivityLogRecord,
  AuthStatus,
  BucketRecord,
  FileRecord,
  FolderRecord,
  StorageStats,
  UploadAuthorization,
} from '../types.ts';

// Kept strictly in JS memory per security best practices (never persisted in localStorage)
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Permintaan gagal dengan status ${response.status}.`;
    throw new Error(message);
  }

  return data as T;
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  return apiRequest<AuthStatus>('/api/auth/status');
}

export async function setupAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const res = await apiRequest<{ token: string; email: string }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginAdminAccount(
  email: string,
  password: string
): Promise<{ token: string; email: string }> {
  const res = await apiRequest<{ token: string; email: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function logoutAdminAccount(): Promise<void> {
  try {
    await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchStats(): Promise<StorageStats> {
  return apiRequest<StorageStats>('/api/stats');
}

export async function fetchBuckets(): Promise<BucketRecord[]> {
  const res = await apiRequest<{ buckets: BucketRecord[] }>('/api/buckets');
  return res.buckets;
}

export async function fetchBucketDetail(idOrName: string): Promise<{
  bucket: BucketRecord;
  folders: FolderRecord[];
  files: FileRecord[];
}> {
  return apiRequest(`/api/buckets/${encodeURIComponent(idOrName)}`);
}

export async function createBucketApi(payload: {
  name: string;
  displayName: string;
  description: string;
}): Promise<BucketRecord> {
  const res = await apiRequest<{ bucket: BucketRecord }>('/api/buckets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.bucket;
}

export async function deleteBucketApi(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/buckets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchFolderDetail(
  bucketId: string,
  folderPath: string
): Promise<{
  bucket: BucketRecord;
  currentFolder: FolderRecord;
  folders: FolderRecord[];
  files: FileRecord[];
}> {
  const params = new URLSearchParams({ bucketId, path: folderPath });
  return apiRequest(`/api/folders?${params.toString()}`);
}

export async function createFolderApi(payload: {
  bucketId: string;
  parentId: string | null;
  name: string;
}): Promise<FolderRecord> {
  const res = await apiRequest<{ folder: FolderRecord }>('/api/folders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.folder;
}

export async function deleteFolderApi(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/folders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchFiles(params: {
  bucketId?: string;
  folderId?: string | null;
  type?: string;
  q?: string;
  sort?: string;
  order?: string;
  limit?: number;
} = {}): Promise<FileRecord[]> {
  const query = new URLSearchParams();
  if (params.bucketId) query.set('bucketId', params.bucketId);
  if (params.folderId === null) query.set('folderId', 'null');
  else if (params.folderId) query.set('folderId', params.folderId);
  if (params.type && params.type !== 'all') query.set('type', params.type);
  if (params.q) query.set('q', params.q);
  if (params.sort) query.set('sort', params.sort);
  if (params.order) query.set('order', params.order);
  if (params.limit) query.set('limit', String(params.limit));

  const res = await apiRequest<{ files: FileRecord[] }>(`/api/files?${query.toString()}`);
  return res.files;
}

export async function searchFilesApi(params: {
  q: string;
  type?: string;
  bucketId?: string;
}): Promise<{ files: FileRecord[]; query: string; total: number }> {
  const query = new URLSearchParams({ q: params.q });
  if (params.type && params.type !== 'all') query.set('type', params.type);
  if (params.bucketId) query.set('bucketId', params.bucketId);
  return apiRequest(`/api/search?${query.toString()}`);
}

export async function renameFileApi(id: string, name: string): Promise<FileRecord> {
  const res = await apiRequest<{ file: FileRecord }>(`/api/files/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
  return res.file;
}

export async function deleteFileApi(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/files/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadFileFlow(
  bucketId: string,
  folderId: string | null,
  file: File,
  onProgress?: (percent: number) => void
): Promise<FileRecord> {
  onProgress?.(5);

  // Step 1: Request authorized upload ticket
  const auth = await apiRequest<UploadAuthorization>('/api/files/upload-url', {
    method: 'POST',
    body: JSON.stringify({
      bucketId,
      folderId,
      name: file.name,
      size: file.size,
    }),
  });

  onProgress?.(20);

  // Step 2: Upload binary file with live progress
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', auth.uploadUrl, true);
    if (memoryAuthToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${memoryAuthToken}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(90, 20 + Math.round((event.loaded / event.total) * 70));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText);
          reject(new Error(parsed.error || 'Gagal mengunggah berkas ke server.'));
        } catch {
          reject(new Error('Gagal mengunggah berkas ke server.'));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah berkas.'));

    const formData = new FormData();
    formData.append('uploadToken', auth.uploadToken);
    formData.append('file', file);
    xhr.send(formData);
  });

  onProgress?.(95);

  // Step 3: Commit metadata after verifying physical object
  const completed = await apiRequest<{ file: FileRecord }>('/api/files/complete', {
    method: 'POST',
    body: JSON.stringify({ uploadToken: auth.uploadToken }),
  });

  onProgress?.(100);
  return completed.file;
}

export async function fetchActivityLogs(limit = 100): Promise<ActivityLogRecord[]> {
  const res = await apiRequest<{ logs: ActivityLogRecord[] }>(`/api/activity?limit=${limit}`);
  return res.logs;
}
