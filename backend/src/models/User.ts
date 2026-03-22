import db from '../database.js';

export interface UserRow {
  id: number;
  username: string;
  passwordHash: string;
  role: 'user' | 'admin';
  storageLimit: number | null;
  usedStorage: number;
  createdAt: string;
}

export interface CreateUserData {
  username: string;
  passwordHash: string;
  role?: 'user' | 'admin';
  storageLimit?: number | null;
  usedStorage?: number;
}

export const User = {
  create(data: CreateUserData): UserRow {
    const stmt = db.prepare(`
      INSERT INTO users (username, passwordHash, role, storageLimit, usedStorage)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.username,
      data.passwordHash,
      data.role || 'user',
      data.storageLimit ?? null,
      data.usedStorage ?? 0
    );
    return this.findById(result.lastInsertRowid as number)!;
  },

  findById(id: number): UserRow | undefined {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id) as UserRow | undefined;
  },

  findByUsername(username: string): UserRow | undefined {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username) as UserRow | undefined;
  },

  updateUsedStorage(id: number, usedStorage: number): void {
    const stmt = db.prepare('UPDATE users SET usedStorage = ? WHERE id = ?');
    stmt.run(usedStorage, id);
  },

  toPublic(user: UserRow) {
    return {
      _id: user.id.toString(),
      id: user.id,
      username: user.username,
      role: user.role,
      storageLimit: user.storageLimit,
      usedStorage: user.usedStorage,
      createdAt: user.createdAt,
    };
  }
};
