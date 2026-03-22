export type FileType = 'folder' | 'image' | 'document' | 'video' | 'audio' | 'archive' | 'code' | 'other';

export interface FileItem {
  id: string;
  name: string;
  type: 'folder' | 'file';
  fileType?: FileType;
  size?: number;
  modifiedAt: Date;
  parentId: string | null;
}

export interface Folder extends FileItem {
  type: 'folder';
}

export interface File extends FileItem {
  type: 'file';
  fileType: FileType;
  size: number;
}

export type ViewMode = 'grid' | 'list';
export type SortField = 'name' | 'modifiedAt' | 'size';
export type SortDirection = 'asc' | 'desc';
