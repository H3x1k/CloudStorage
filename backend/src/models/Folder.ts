import db from '../database.js';

export interface FolderRow {
  id: number;
  userId: number;
  name: string;
  parentId: number | null;
  createdAt: string;
}

export interface CreateFolderData {
  userId: number;
  name: string;
  parentId?: number | null;
}

export const Folder = {
  create(data: CreateFolderData): FolderRow {
    const stmt = db.prepare(`
      INSERT INTO folders (userId, name, parentId)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(
      data.userId,
      data.name,
      data.parentId ?? null
    );
    return this.findById(result.lastInsertRowid as number)!;
  },

  findById(id: number): FolderRow | undefined {
    const stmt = db.prepare('SELECT * FROM folders WHERE id = ?');
    return stmt.get(id) as FolderRow | undefined;
  },

  findByIdAndUser(folderId: number, userId: number): FolderRow | undefined {
    const stmt = db.prepare('SELECT * FROM folders WHERE id = ? AND userId = ?');
    return stmt.get(folderId, userId) as FolderRow | undefined;
  },

  findByUser(userId: number, parentId?: number | null): FolderRow[] {
    let stmt;
    if (parentId === undefined || parentId === null) {
      stmt = db.prepare('SELECT * FROM folders WHERE userId = ? ORDER BY name ASC');
      return stmt.all(userId) as FolderRow[];
    }
    stmt = db.prepare('SELECT * FROM folders WHERE userId = ? AND parentId = ? ORDER BY name ASC');
    return stmt.all(userId, parentId) as FolderRow[];
  },

  update(id: number, data: { name?: string; parentId?: number | null }): void {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.parentId !== undefined) {
      updates.push('parentId = ?');
      values.push(data.parentId);
    }

    if (updates.length > 0) {
      values.push(id);
      const stmt = db.prepare(`UPDATE folders SET ${updates.join(', ')} WHERE id = ?`);
      stmt.run(...values);
    }
  },

  delete(id: number): void {
    const stmt = db.prepare('DELETE FROM folders WHERE id = ?');
    stmt.run(id);
  },

  toResponse(folder: FolderRow) {
    return {
      _id: folder.id.toString(),
      id: folder.id,
      userId: folder.userId,
      name: folder.name,
      parentId: folder.parentId,
      createdAt: folder.createdAt,
    };
  }
};
