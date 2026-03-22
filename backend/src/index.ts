import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { authenticate } from './middleware/auth.js';
import filesRouter from './routes/files.js';
import authRouter from './routes/auth.js';
import invitesRouter from './routes/invites.js';
import foldersRouter from './routes/folders.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'dev-secret-change-in-production';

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
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/cloudstorage';
  
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    console.log('Note: Make sure MongoDB is running. You can install it with: brew install mongodb-community');
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
