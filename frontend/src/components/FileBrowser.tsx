import type { FileItem, ViewMode, SortField, SortDirection } from '../types';
import FileIcon from './FileIcon';

interface FileBrowserProps {
  files: FileItem[];
  breadcrumbs: { id: string | null; name: string }[];
  viewMode: ViewMode;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortFieldChange: (field: SortField) => void;
  onSortDirectionChange: (direction: SortDirection) => void;
  onNavigate: (folderId: string | null) => void;
  onContextMenu: (e: React.MouseEvent, item: FileItem) => void;
  onDownload: (item: FileItem) => void;
}

const formatSize = (bytes?: number) => {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
};

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  }).format(date);
};

export default function FileBrowser({
  files,
  breadcrumbs,
  viewMode,
  sortField,
  sortDirection,
  onSortFieldChange,
  onSortDirectionChange,
  onNavigate,
  onContextMenu,
  onDownload,
}: FileBrowserProps) {
  const handleFileClick = (item: FileItem) => {
    if (item.type === 'folder') {
      onNavigate(item.id);
    } else {
      onDownload(item);
    }
  };

  return (
    <>
      <div className="toolbar">
        <div className="breadcrumb">
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb.id ?? 'root'}>
              {index > 0 && <span className="breadcrumb-sep">/</span>}
              <span 
                className={`breadcrumb-item ${index === breadcrumbs.length - 1 ? 'current' : ''}`}
                onClick={() => onNavigate(crumb.id)}
              >
                {crumb.name}
              </span>
            </span>
          ))}
        </div>

        <select 
          className="sort-select"
          value={`${sortField}-${sortDirection}`}
          onChange={(e) => {
            const [field, direction] = e.target.value.split('-') as [SortField, SortDirection];
            onSortFieldChange(field);
            onSortDirectionChange(direction);
          }}
        >
          <option value="name-asc">Name (A-Z)</option>
          <option value="name-desc">Name (Z-A)</option>
          <option value="modifiedAt-desc">Modified (Newest)</option>
          <option value="modifiedAt-asc">Modified (Oldest)</option>
          <option value="size-desc">Size (Largest)</option>
          <option value="size-asc">Size (Smallest)</option>
        </select>
      </div>

      <div className="file-area">
        {files.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
            <p>This folder is empty</p>
            <span>Drop files here or use the upload button</span>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="file-grid">
            {files.map((file) => (
              <div
                key={file.id}
                className="file-item"
                onClick={() => handleFileClick(file)}
                onContextMenu={(e) => onContextMenu(e, file)}
              >
                <div className={`file-icon ${file.type === 'folder' ? 'folder' : file.fileType}`}>
                  <FileIcon type={file.type} fileType={file.fileType} />
                </div>
                <div className="file-name">{file.name}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="file-list">
            {files.map((file) => (
              <div
                key={file.id}
                className="file-item"
                onClick={() => handleFileClick(file)}
                onContextMenu={(e) => onContextMenu(e, file)}
              >
                <div className={`file-icon ${file.type === 'folder' ? 'folder' : file.fileType}`}>
                  <FileIcon type={file.type} fileType={file.fileType} />
                </div>
                <div className="file-info">
                  <div className="file-name">{file.name}</div>
                </div>
                <div className="file-meta">{file.type === 'file' ? formatSize(file.size) : '—'}</div>
                <div className="file-meta">{formatDate(file.modifiedAt)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
