import { useCallback, useEffect, useState } from 'react';
import type { AuthStatus, BucketRecord, FileRecord, FolderRecord, StorageStats } from './types.ts';
import {
  createBucketApi,
  createFolderApi,
  deleteBucketApi,
  deleteFileApi,
  deleteFolderApi,
  fetchAuthStatus,
  fetchBuckets,
  fetchFiles,
  fetchStats,
  logoutAdminAccount,
  renameFileApi,
} from './lib/api.ts';
import { AppShell } from './components/AppShell.tsx';
import {
  ConfirmDeleteModal,
  CreateBucketModal,
  CreateFolderModal,
  PreviewModal,
  RenameFileModal,
  UploadModal,
} from './components/Modals.tsx';
import { ToastStack, type ToastMessage } from './components/Toast.tsx';
import { ActivityPage } from './pages/ActivityPage.tsx';
import { AllFilesPage } from './pages/AllFilesPage.tsx';
import { BucketExplorerPage } from './pages/BucketExplorerPage.tsx';
import { BucketsPage } from './pages/BucketsPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';

type DeleteTarget =
  | { kind: 'bucket'; item: BucketRecord }
  | { kind: 'folder'; item: FolderRecord }
  | { kind: 'file'; item: FileRecord };

export default function App() {
  const [route, setRoute] = useState<{ pathname: string; search: string }>(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authenticated: false,
    setupRequired: false,
    adminEmail: null,
  });

  const [buckets, setBuckets] = useState<BucketRecord[]>([]);
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [recentFiles, setRecentFiles] = useState<FileRecord[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modals State
  const [createBucketOpen, setCreateBucketOpen] = useState(false);
  const [createFolderCtx, setCreateFolderCtx] = useState<{
    bucket: BucketRecord;
    parentFolder: FolderRecord | null;
  } | null>(null);
  const [uploadCtx, setUploadCtx] = useState<{
    bucket: BucketRecord;
    folder: FolderRecord | null;
    droppedFiles?: File[];
  } | null>(null);
  const [renameTarget, setRenameTarget] = useState<FileRecord | null>(null);
  const [previewTarget, setPreviewTarget] = useState<FileRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setRoute({ pathname: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshGlobalData = useCallback(async () => {
    try {
      const [authRes, statsRes, bucketsRes, recentRes] = await Promise.all([
        fetchAuthStatus(),
        fetchStats(),
        fetchBuckets(),
        fetchFiles({ sort: 'uploadedAt', order: 'desc', limit: 8 }),
      ]);
      setAuthStatus(authRes);
      setStats(statsRes);
      setBuckets(bucketsRes);
      setRecentFiles(recentRes);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal memuat data server.');
    } finally {
      setInitialLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void refreshGlobalData();
  }, [refreshGlobalData, refreshTick]);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const handleLogout = async () => {
    await logoutAdminAccount();
    setAuthStatus((prev) => ({ ...prev, authenticated: false, adminEmail: null }));
    pushToast('success', 'Anda telah keluar dari sesi administrator.');
    triggerRefresh();
  };

  const handleCreateBucket = async (payload: { name: string; displayName: string; description: string }) => {
    const created = await createBucketApi(payload);
    pushToast('success', `Bucket "${created.displayName}" berhasil dibuat.`);
    triggerRefresh();
  };

  const handleCreateFolder = async (name: string) => {
    if (!createFolderCtx) return;
    const created = await createFolderApi({
      bucketId: createFolderCtx.bucket.id,
      parentId: createFolderCtx.parentFolder?.id || null,
      name,
    });
    pushToast('success', `Folder "${created.name}" berhasil dibuat.`);
    triggerRefresh();
  };

  const handleRenameFile = async (fileId: string, newName: string) => {
    const updated = await renameFileApi(fileId, newName);
    pushToast('success', `Nama file diubah menjadi "${updated.name}".`);
    triggerRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      if (deleteTarget.kind === 'bucket') {
        await deleteBucketApi(deleteTarget.item.id);
        pushToast('success', `Bucket "${deleteTarget.item.displayName}" berhasil dihapus.`);
      } else if (deleteTarget.kind === 'folder') {
        await deleteFolderApi(deleteTarget.item.id);
        pushToast('success', `Folder "${deleteTarget.item.name}" berhasil dihapus.`);
      } else {
        await deleteFileApi(deleteTarget.item.id);
        pushToast('success', `File "${deleteTarget.item.name}" berhasil dihapus.`);
      }
      setDeleteTarget(null);
      triggerRefresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus item.');
    } finally {
      setDeleting(false);
    }
  };

  const searchParams = new URLSearchParams(route.search);
  const currentSearchQuery = route.pathname === '/search' ? searchParams.get('q') || '' : '';

  const renderPage = () => {
    const path = route.pathname;

    if (path === '/') {
      return (
        <DashboardPage
          stats={stats}
          buckets={buckets}
          recentFiles={recentFiles}
          loading={initialLoading}
          isAdmin={authStatus.authenticated}
          onNavigate={navigate}
          onOpenCreateBucket={() => setCreateBucketOpen(true)}
          onPreviewFile={(file) => setPreviewTarget(file)}
          onRenameFile={(file) => setRenameTarget(file)}
          onDeleteFile={(file) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'file', item: file });
          }}
        />
      );
    }

    if (path === '/buckets') {
      return (
        <BucketsPage
          buckets={buckets}
          loading={initialLoading}
          isAdmin={authStatus.authenticated}
          onNavigate={navigate}
          onOpenCreateBucket={() => setCreateBucketOpen(true)}
          onDeleteBucket={(bucket) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'bucket', item: bucket });
          }}
        />
      );
    }

    if (path.startsWith('/buckets/')) {
      const rest = path.slice('/buckets/'.length);
      const segments = rest.split('/').filter(Boolean).map(decodeURIComponent);
      const bucketId = segments[0] || '';
      const folderPath = segments.slice(1).join('/');
      return (
        <BucketExplorerPage
          bucketId={bucketId}
          folderPath={folderPath}
          isAdmin={authStatus.authenticated}
          refreshTick={refreshTick}
          onNavigate={navigate}
          onOpenCreateFolder={(bucket, parentFolder) => setCreateFolderCtx({ bucket, parentFolder })}
          onDeleteFolder={(folder) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'folder', item: folder });
          }}
          onOpenUpload={(bucket, folder, droppedFiles) =>
            setUploadCtx({ bucket, folder, droppedFiles })
          }
          onPreviewFile={(file) => setPreviewTarget(file)}
          onRenameFile={(file) => setRenameTarget(file)}
          onDeleteFile={(file) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'file', item: file });
          }}
        />
      );
    }

    if (path === '/files') {
      return (
        <AllFilesPage
          buckets={buckets}
          isAdmin={authStatus.authenticated}
          refreshTick={refreshTick}
          onNavigate={navigate}
          onPreviewFile={(file) => setPreviewTarget(file)}
          onRenameFile={(file) => setRenameTarget(file)}
          onDeleteFile={(file) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'file', item: file });
          }}
        />
      );
    }

    if (path === '/search') {
      return (
        <SearchPage
          initialQuery={currentSearchQuery}
          buckets={buckets}
          isAdmin={authStatus.authenticated}
          refreshTick={refreshTick}
          onNavigate={navigate}
          onPreviewFile={(file) => setPreviewTarget(file)}
          onRenameFile={(file) => setRenameTarget(file)}
          onDeleteFile={(file) => {
            setDeleteError(null);
            setDeleteTarget({ kind: 'file', item: file });
          }}
        />
      );
    }

    if (path === '/activity') {
      return <ActivityPage refreshTick={refreshTick} />;
    }

    if (path === '/login') {
      return (
        <LoginPage
          authStatus={authStatus}
          onSuccess={(email) => {
            setAuthStatus({ authenticated: true, setupRequired: false, adminEmail: email });
            pushToast('success', `Selamat datang, ${email}. Mode administrator aktif.`);
            triggerRefresh();
          }}
          onNavigate={navigate}
        />
      );
    }

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h1 className="text-lg font-semibold text-[#1E293B]">Halaman tidak ditemukan</h1>
        <p className="mt-1 text-sm text-[#64748B]">Rute "{path}" tidak tersedia di MechaStorage.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#6366F1] rounded-lg hover:bg-[#4F46E5]"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  };

  return (
    <>
      <AppShell
        currentPath={route.pathname}
        buckets={buckets}
        stats={stats}
        authStatus={authStatus}
        searchQuery={currentSearchQuery}
        onNavigate={navigate}
        onSearchSubmit={(query) => navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')}
        onLogout={handleLogout}
      >
        {renderPage()}
      </AppShell>

      {/* Modals */}
      <CreateBucketModal
        open={createBucketOpen}
        onClose={() => setCreateBucketOpen(false)}
        onSubmit={handleCreateBucket}
      />

      <CreateFolderModal
        open={Boolean(createFolderCtx)}
        locationLabel={
          createFolderCtx
            ? `${createFolderCtx.bucket.displayName}${
                createFolderCtx.parentFolder ? ` / ${createFolderCtx.parentFolder.path}` : ''
              }`
            : ''
        }
        onClose={() => setCreateFolderCtx(null)}
        onSubmit={handleCreateFolder}
      />

      <UploadModal
        open={Boolean(uploadCtx)}
        bucketId={uploadCtx?.bucket.id || ''}
        folderId={uploadCtx?.folder?.id || null}
        locationLabel={
          uploadCtx
            ? `${uploadCtx.bucket.displayName}${uploadCtx.folder ? ` / ${uploadCtx.folder.path}` : ''}`
            : ''
        }
        initialFiles={uploadCtx?.droppedFiles}
        onClose={() => setUploadCtx(null)}
        onUploaded={() => {
          triggerRefresh();
        }}
      />

      <RenameFileModal
        file={renameTarget}
        onClose={() => setRenameTarget(null)}
        onSubmit={handleRenameFile}
      />

      <PreviewModal file={previewTarget} onClose={() => setPreviewTarget(null)} />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'bucket'
            ? `Hapus Bucket "${deleteTarget.item.displayName}"?`
            : deleteTarget?.kind === 'folder'
              ? `Hapus Folder "${deleteTarget.item.name}"?`
              : `Hapus File "${deleteTarget?.item.name || ''}"?`
        }
        description={
          deleteTarget?.kind === 'bucket'
            ? 'Bucket hanya dapat dihapus apabila tidak memiliki folder maupun file di dalamnya.'
            : deleteTarget?.kind === 'folder'
              ? 'Folder hanya dapat dihapus apabila sudah kosong tanpa subfolder atau file.'
              : 'File akan dihapus secara permanen dari penyimpanan server dan daftar dokumen.'
        }
        loading={deleting}
        error={deleteError}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
