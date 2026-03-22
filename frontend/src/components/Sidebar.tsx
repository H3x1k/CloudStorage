interface SidebarProps {
  usedStorage: number;
  totalStorage: number | null;
  onNewFolder: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  currentFolderId: string | null;
  onNavigate: (id: string | null) => void;
  isOpen: boolean;
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export default function Sidebar({ 
  usedStorage, 
  totalStorage, 
  onNewFolder, 
  onUpload,
  currentFolderId,
  onNavigate,
  isOpen
}: SidebarProps) {
  const isUnlimited = totalStorage === null;
  const storagePercent = isUnlimited ? 0 : (usedStorage / totalStorage) * 100;

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <span>CloudStorage</span>
        </div>
      </div>

      <div className="storage-info">
        <div className="storage-label">Storage</div>
        {isUnlimited ? (
          <div className="storage-text">
            {formatBytes(usedStorage)} used (Unlimited)
          </div>
        ) : (
          <>
            <div className="storage-bar">
              <div className="storage-fill" style={{ width: `${storagePercent}%` }} />
            </div>
            <div className="storage-text">
              {formatBytes(usedStorage)} of {formatBytes(totalStorage)} used
            </div>
          </>
        )}
      </div>

      <nav className="sidebar-nav">
        <button 
          className={`nav-item ${currentFolderId === null ? 'active' : ''}`}
          onClick={() => onNavigate(null)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9,22 9,12 15,12 15,22"/>
          </svg>
          My Files
        </button>
        <button className="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12,6 12,12 16,14"/>
          </svg>
          Recent
        </button>
        <button className="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
          </svg>
          Starred
        </button>
        <button className="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3,6 5,6 21,6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          Trash
        </button>
      </nav>

      <div className="sidebar-actions">
        <button className="btn btn-primary" onClick={onNewFolder}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            <line x1="12" y1="11" x2="12" y2="17"/>
            <line x1="9" y1="14" x2="15" y2="14"/>
          </svg>
          New Folder
        </button>
        <label className="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17,8 12,3 7,8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          Upload
          <input 
            type="file" 
            multiple 
            style={{ display: 'none' }}
            onChange={onUpload}
          />
        </label>
      </div>
    </aside>
  );
}
