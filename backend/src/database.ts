import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'cloudstorage.db');

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');

export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      storageLimit INTEGER,
      usedStorage INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      parentId INTEGER,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      originalName TEXT NOT NULL,
      storedName TEXT NOT NULL,
      mimeType TEXT,
      size INTEGER NOT NULL,
      folderId INTEGER,
      uploadedAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (folderId) REFERENCES folders(id)
    );

    CREATE TABLE IF NOT EXISTS invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inviteCode TEXT UNIQUE NOT NULL,
      used INTEGER DEFAULT 0,
      usedBy INTEGER,
      registeredAt TEXT,
      expiresAt TEXT NOT NULL,
      createdBy INTEGER,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (usedBy) REFERENCES users(id),
      FOREIGN KEY (createdBy) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_files_userId ON files(userId);
    CREATE INDEX IF NOT EXISTS idx_files_folderId ON files(folderId);
    CREATE INDEX IF NOT EXISTS idx_folders_userId ON folders(userId);
    CREATE INDEX IF NOT EXISTS idx_folders_parentId ON folders(parentId);
    CREATE INDEX IF NOT EXISTS idx_invites_code ON invites(inviteCode);
  `);

  console.log('Database initialized');
}

export default db;
