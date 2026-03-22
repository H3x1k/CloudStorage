import { Router, Request, Response } from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import { saveFile, listFiles, getFilePath, deleteFile, getFileInfo } from '../services/storage.js';
import { User } from '../models/User.js';
import { File } from '../models/File.js';

const router = Router();

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '104857600');

const upload = multer({
  storage: multer.memoryStorage(),
});

router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!req.file) return res.status(400).json({ error: 'No file provided' });

    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ error: 'User not found' });

    // Check file size limit (skip for admins)
    if (user.role !== 'admin' && req.file.size > MAX_FILE_SIZE) {
      return res.status(413).json({ error: 'File too large' });
    }

    // Check storage limit (skip for admins with no limit)
    if (user.storageLimit) {
      const usedStorage = user.usedStorage || 0;
      if (usedStorage + req.file.size > user.storageLimit) {
        return res.status(403).json({ error: 'Storage limit exceeded' });
      }
    }

    const folderId = req.body.folderId || null;
    const { fileId } = await saveFile(userId, folderId, req.file);

    user.usedStorage = (user.usedStorage || 0) + req.file.size;
    await user.save();

    res.json({ fileId, originalName: req.file.originalname, size: req.file.size, folderId });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const files = await listFiles(userId);
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list files' });
  }
});

router.get('/:fileId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const file = await getFileInfo(userId, req.params.fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    res.json(file);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get file' });
  }
});

router.delete('/:fileId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const file = await getFileInfo(userId, req.params.fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const deleted = await deleteFile(userId, req.params.fileId);
    if (!deleted) return res.status(404).json({ error: 'File not found' });

    const user = await User.findById(userId);
    if (user) {
      user.usedStorage = Math.max(0, (user.usedStorage || 0) - file.size);
      await user.save();
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

router.patch('/:fileId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const file = await File.findOne({ _id: req.params.fileId, userId });
    if (!file) return res.status(404).json({ error: 'File not found' });

    if (req.body.name) {
      file.originalName = req.body.name;
    }

    await file.save();

    res.json({ success: true, file });
  } catch (error) {
    res.status(500).json({ error: 'Failed to rename file' });
  }
});

router.get('/:fileId/download', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const filePath = await getFilePath(userId, req.params.fileId);
    if (!filePath) return res.status(404).json({ error: 'File not found' });

    const file = await getFileInfo(userId, req.params.fileId);
    
    res.setHeader('Content-Disposition', `attachment; filename="${file?.originalName}"`);
    res.setHeader('Content-Type', file?.mimeType || 'application/octet-stream');
    
    const fileStream = await fs.readFile(filePath);
    res.send(fileStream);
  } catch (error) {
    res.status(500).json({ error: 'Failed to download file' });
  }
});

export default router;
