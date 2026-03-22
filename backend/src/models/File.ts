import db from '../database.js';

export interface FileRow {
  id: number;
  userId: number;
  originalName: string;
  storedName: string;
  mimeType: string | null;
  size: number;
  folderId: number | null;
  uploadedAt: string;
  updatedAt: string;
}

export interface CreateFileData {
  userId: number;
  originalName: string;
  storedName: string;
  mimeType?: string;
  size: number;
  folderId?: number | null;
}

export const File = {
  create(data: CreateFileData): FileRow {
    const stmt = db.prepare(`
      INSERT INTO files (userId, originalName, storedName, mimeType, size, folderId)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.userId,
      data.originalName,
      data.storedName,
      data.mimeType || null,
      data.size,
      data.folderId ?? null
    );
    return this.findById(result.lastInsertRowid as number)!;
  },

  findById(id: number): FileRow | undefined {
    const stmt = db.prepare('SELECT * FROM files WHERE id = ?');
    return stmt.get(id) as FileRow | undefined;
  },

  findByIdAndUser(fileId: number, userId: number): FileRow | undefined {
    const stmt = db.prepare('SELECT * FROM files WHERE id = ? AND userId = ?');
    return stmt.get(fileId, userId) as FileRow | undefined;
  },

  findByUser(userId: number): FileRow[] {
    const stmt = db.prepare('SELECT * FROM files WHERE userId = ? ORDER BY uploadedAt DESC');
    return stmt.all(userId) as FileRow[];
  },

  update(id: number, data: { originalName?: string }): void {
    if (data.originalName) {
      const stmt = db.prepare(`
        UPDATE files SET originalName = ?, updatedAt = datetime('now') WHERE id = ?
      `);
      stmt.run(data.originalName, id);
    }
  },

  delete(id: number): void {
    const stmt = db.prepare('DELETE FROM files WHERE id = ?');
    stmt.run(id);
  },

  toResponse(file: FileRow) {
    return {
      _id: file.id.toString(),
      id: file.id,
      userId: file.userId,
      originalName: file.originalName,
      storedName: file.storedName,
      mimeType: file.mimeType,
      size: file.size,
      folderId: file.folderId,
      uploadedAt: file.uploadedAt,
      updatedAt: file.updatedAt,
    };
  }
};
