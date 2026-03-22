import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import type { FileItem, ViewMode, SortField, SortDirection, FileType } from './types';
import { useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import FileBrowser from './components/FileBrowser';
import ContextMenu from './components/ContextMenu';
import Modal from './components/Modal';
import AuthPage from './components/AuthPage';
import AdminPanel from './components/AdminPanel';
import ProfilePanel from './components/ProfilePanel';

function InviteRedirect() {
  const { code } = useParams();
  return <Navigate to={`/?invite=${code}`} replace />;
}

const getFileType = (name: string): FileType => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
  const docExts = ['doc', 'docx', 'pdf', 'txt', 'xls', 'xlsx', 'ppt', 'pptx'];
  const videoExts = ['mp4', 'mkv', 'avi', 'mov', 'wmv'];
  const audioExts = ['mp3', 'wav', 'flac', 'aac', 'ogg'];
  const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
  const codeExts = ['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'html', 'css', 'json'];
  
  if (imageExts.includes(ext)) return 'image';
  if (docExts.includes(ext)) return 'document';
  if (videoExts.includes(ext)) return 'video';
  if (audioExts.includes(ext)) return 'audio';
  if (archiveExts.includes(ext)) return 'archive';
  if (codeExts.includes(ext)) return 'code';
  return 'other';
};

function AppContent() {
  const { user, loading, logout, refreshUser } = useAuth();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: FileItem } | null>(null);
  const [modal, setModal] = useState<{ type: 'newFolder' | 'rename' | 'delete'; item?: FileItem } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (!user) return;
    
    const fetchData = async () => {
      try {
        const [filesRes, foldersRes] = await Promise.all([
          fetch('http://localhost:3001/api/files', { credentials: 'include' }),
          fetch('http://localhost:3001/api/folders', { credentials: 'include' }),
        ]);
        
        if (filesRes.ok && foldersRes.ok) {
          const filesData = await filesRes.json();
          const foldersData = await foldersRes.json();
          
          const loadedFiles: FileItem[] = [
            ...filesData.map((f: any) => ({
              id: f._id,
              name: f.originalName,
              type: 'file' as const,
              fileType: getFileType(f.originalName),
              size: f.size,
              modifiedAt: new Date(f.updatedAt || f.uploadedAt),
              parentId: f.folderId != null ? String(f.folderId) : null,
            })),
            ...foldersData.map((f: any) => ({
              id: f._id,
              name: f.name,
              type: 'folder' as const,
              modifiedAt: new Date(f.updatedAt || f.createdAt),
              parentId: f.parentId != null ? String(f.parentId) : null,
            })),
          ];
          
          setFiles(loadedFiles);
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      }
    };
    
    fetchData();
  }, [user]);

  const currentFiles = files.filter(f => f.parentId === currentFolderId);
  
  const filteredFiles = currentFiles.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedFiles = [...filteredFiles].sort((a, b) => {
    if (a.type === 'folder' && b.type === 'file') return -1;
    if (a.type === 'file' && b.type === 'folder') return 1;
    
    let comparison = 0;
    switch (sortField) {
      case 'name':
        comparison = a.name.localeCompare(b.name);
        break;
      case 'modifiedAt':
        comparison = a.modifiedAt.getTime() - b.modifiedAt.getTime();
        break;
      case 'size':
        comparison = (a.size || 0) - (b.size || 0);
        break;
    }
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  const breadcrumbs = useCallback(() => {
    if (!currentFolderId) return [{ id: null, name: 'My Files', isRoot: true }];
    
    const crumbs: { id: string | null; name: string; isRoot?: boolean }[] = [];
    let current: string | null = currentFolderId;
    
    while (current) {
      const folder = files.find(f => f.id === current);
      if (folder) {
        crumbs.unshift({ id: folder.id, name: folder.name });
        current = folder.parentId;
      } else {
        break;
      }
    }
    
    crumbs.unshift({ id: null, name: 'My Files', isRoot: true });
    return crumbs;
  }, [currentFolderId, files]);

  const handleNavigate = (folderId: string | null) => {
    setCurrentFolderId(folderId);
  };

  const handleCreateFolder = async (name: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, parentId: currentFolderId }),
      });
      
      if (res.ok) {
        const data = await res.json();
        const newFolder: FileItem = {
          id: data.folderId,
          name: data.name,
          type: 'folder',
          parentId: data.parentId,
          modifiedAt: new Date(data.createdAt),
        };
        setFiles([...files, newFolder]);
      }
    } catch (err) {
      console.error('Failed to create folder:', err);
    }
    setModal(null);
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleUpload = async (uploadedFiles: FileList) => {
    const files = Array.from(uploadedFiles);
    const isAdmin = user!.role === 'admin';
    
    if (!isAdmin) {
      const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
      const oversizedFiles = files.filter(f => f.size > MAX_FILE_SIZE);
      
      if (oversizedFiles.length > 0) {
        setUploadError(`File too large. Maximum size is 100MB.`);
        return;
      }
    }
    
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    const storageLimit = user!.storageLimit;
    const availableStorage = (storageLimit ?? Infinity) - usedStorage;
    
    if (storageLimit !== null && totalSize > availableStorage) {
      setUploadError(`Not enough storage. ${formatBytes(totalSize)} exceeds ${formatBytes(availableStorage)} available.`);
      return;
    }
    
    setUploadError('');
    const newUploads = files.map(f => f.name);
    setUploadingFiles(prev => [...prev, ...newUploads]);
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('file', file);
      if (currentFolderId) {
        formData.append('folderId', currentFolderId);
      }
      
      try {
        const res = await fetch('http://localhost:3001/api/files', {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
        
        if (res.ok) {
          const data = await res.json();
          const newFile: FileItem = {
            id: data.fileId,
            name: data.originalName,
            type: 'file',
            fileType: getFileType(data.originalName),
            size: data.size,
            parentId: data.folderId != null ? String(data.folderId) : null,
            modifiedAt: new Date(),
          };
          setFiles(prev => [...prev, newFile]);
        } else if (res.status === 403) {
          const data = await res.json();
          setUploadError(data.error || 'Storage limit exceeded');
        } else if (res.status === 413) {
          setUploadError('File too large. Maximum size is 100MB.');
        }
      } catch (err) {
        console.error('Upload failed:', err);
      }
      
      setUploadingFiles(prev => prev.filter(name => name !== file.name));
    }
    
    refreshUser();
    setIsDragging(false);
  };

  const handleRename = async (name: string) => {
    if (modal?.item) {
      const itemId = modal.item.id;
      const isFolder = modal.item.type === 'folder';
      const endpoint = isFolder ? 'folders' : 'files';
      
      try {
        const res = await fetch(`http://localhost:3001/api/${endpoint}/${itemId}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        
        if (res.ok) {
          setFiles(files.map(f => 
            f.id === itemId ? { ...f, name, modifiedAt: new Date() } : f
          ));
        }
      } catch (err) {
        console.error('Rename failed:', err);
      }
      setModal(null);
    }
  };

  const handleDelete = async () => {
    if (modal?.item) {
      const itemId = modal.item.id;
      const isFolder = modal.item.type === 'folder';
      const endpoint = isFolder ? 'folders' : 'files';
      
      try {
        const res = await fetch(`http://localhost:3001/api/${endpoint}/${itemId}`, {
          method: 'DELETE',
          credentials: 'include',
        });
        
        if (res.ok) {
          setFiles(files.filter(f => f.id !== itemId));
          if (!isFolder) {
            refreshUser();
          }
        }
      } catch (err) {
        console.error('Delete failed:', err);
      }
      setModal(null);
    }
  };

  const handleDownload = async (item: FileItem) => {
    if (item.type === 'file') {
      try {
        const res = await fetch(`http://localhost:3001/api/files/${item.id}/download`, {
          credentials: 'include',
        });
        
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = item.name;
          a.click();
          URL.revokeObjectURL(url);
        }
      } catch (err) {
        console.error('Download failed:', err);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent, item: FileItem) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, item });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files);
    }
    setIsDragging(false);
  };

  const usedStorage = user?.usedStorage ?? 0;

  const totalStorage = user?.storageLimit ?? null;

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div 
      className="app"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {sidebarOpen && (
        <div 
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar 
        usedStorage={usedStorage}
        totalStorage={totalStorage}
        onNewFolder={() => setModal({ type: 'newFolder' })}
        onUpload={(e) => e.target.files && handleUpload(e.target.files)}
        currentFolderId={currentFolderId}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
      />
      
      <div className="main-content">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          username={user.username}
          isAdmin={user.role === 'admin'}
          onLogout={logout}
          onAdminPanel={() => setShowAdminPanel(true)}
          onProfile={() => setShowProfile(true)}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />
        
        {showAdminPanel && user.role === 'admin' ? (
          <AdminPanel onClose={() => setShowAdminPanel(false)} />
        ) : showProfile ? (
          <ProfilePanel onClose={() => setShowProfile(false)} />
        ) : (
          <FileBrowser
            files={sortedFiles}
            breadcrumbs={breadcrumbs()}
            viewMode={viewMode}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortFieldChange={setSortField}
            onSortDirectionChange={setSortDirection}
            onNavigate={handleNavigate}
            onContextMenu={handleContextMenu}
            onDownload={handleDownload}
          />
        )}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          item={contextMenu.item}
          onClose={() => setContextMenu(null)}
          onRename={() => setModal({ type: 'rename', item: contextMenu.item })}
          onDelete={() => setModal({ type: 'delete', item: contextMenu.item })}
          onDownload={() => {
            handleDownload(contextMenu.item);
            setContextMenu(null);
          }}
        />
      )}

      {modal?.type === 'newFolder' && (
        <Modal
          title="New Folder"
          onClose={() => setModal(null)}
          onSubmit={handleCreateFolder}
          submitLabel="Create"
        />
      )}

      {modal?.type === 'rename' && modal.item && (
        <Modal
          title="Rename"
          defaultValue={modal.item.name}
          onClose={() => setModal(null)}
          onSubmit={handleRename}
          submitLabel="Rename"
        />
      )}

      {modal?.type === 'delete' && modal.item && (
        <Modal
          title="Delete"
          message={`Are you sure you want to delete "${modal.item.name}"?`}
          onClose={() => setModal(null)}
          onSubmit={handleDelete}
          submitLabel="Delete"
          danger
        />
      )}

      {isDragging && (
        <div className="drop-zone">
          <span className="drop-zone-text">Drop files to upload</span>
        </div>
      )}

      {uploadError && (
        <div className="upload-error" onClick={() => setUploadError('')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {uploadError}
        </div>
      )}

      {uploadingFiles.length > 0 && (
        <div className="upload-indicator">
          <div className="upload-indicator-header">
            <svg className="upload-spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
            <span>Uploading {uploadingFiles.length} file{uploadingFiles.length > 1 ? 's' : ''}...</span>
          </div>
          <div className="upload-list">
            {uploadingFiles.map(name => (
              <div key={name} className="upload-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/>
                  <polyline points="13,2 13,9 20,9"/>
                </svg>
                <span>{name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/invite/:code" element={<InviteRedirect />} />
        <Route path="/*" element={<AppContent />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
