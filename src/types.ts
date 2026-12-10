export type FileExtension = 'pdf' | 'docx' | 'xlsx' | 'jpg';

export interface BucketRecord {
  id: string;
  name: string;
  displayName: string;
  description: string;
  createdAt: string;
  folderCount: number;
  fileCount: number;
  totalSize: number;
}

export interface FolderRecord {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  path: string;
  createdAt: string;
  subfolderCount: number;
  fileCount: number;
}

export interface FileRecord {
  id: string;
  bucketId: string;
  bucketName: string;
  bucketDisplayName: string;
  folderId: string | null;
  folderPath: string;
  name: string;
  storagePath: string;
  mimeType: string;
  extension: FileExtension;
  size: number;
  uploadedAt: string;
}

export type ActivityAction =
  | 'CREATE_BUCKET'
  | 'DELETE_BUCKET'
  | 'CREATE_FOLDER'
  | 'DELETE_FOLDER'
  | 'UPLOAD_FILE'
  | 'RENAME_FILE'
  | 'DELETE_FILE'
  | 'SEED_SYSTEM';

export interface ActivityLogRecord {
  id: string;
  actor: string;
  action: ActivityAction;
  targetType: 'bucket' | 'folder' | 'file' | 'system';
  targetName: string;
  detail: string;
  createdAt: string;
}

export interface StorageStats {
  totalBuckets: number;
  totalFolders: number;
  totalFiles: number;
  totalSizeBytes: number;
  maxQuotaBytes: number;
  breakdownByType: Record<FileExtension, { count: number; size: number }>;
  bucketBreakdown: Array<{
    id: string;
    name: string;
    displayName: string;
    fileCount: number;
    folderCount: number;
    totalSize: number;
  }>;
}

export interface AuthStatus {
  authenticated: boolean;
  setupRequired: boolean;
  adminEmail: string | null;
}

export interface UploadAuthorization {
  uploadToken: string;
  uploadUrl: string;
  expiresAt: number;
}
