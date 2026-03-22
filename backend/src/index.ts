import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { authenticate } from './middleware/auth.js';
import filesRouter from './routes/files.js';
import authRouter from './routes/auth.js';
import invitesRouter from './routes/invites.js';
import foldersRouter from './routes/folders.js';
import { initializeDatabase } from './database.js';
import fs from 'fs/promises';
import path from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'dev-secret-change-in-production';
const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data');

async function ensureDataDir() {
  try {
    const dataDir = path.dirname(DB_PATH);
    await fs.mkdir(dataDir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') {
      console.error('Failed to create data directory:', error);
    }
  }
}

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser(COOKIE_SECRET));

app.use('/api/auth', authRouter);
app.use('/api/files', authenticate, filesRouter);
app.use('/api/invites', invitesRouter);
app.use('/api/folders', foldersRouter);

app.get('/api/user/me', authenticate, (req, res) => {
  res.json((req as any).user);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function start() {
  await ensureDataDir();
  initializeDatabase();

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
