import { Router, Request, Response } from 'express';
import multer from 'multer';
import fs from 'fs/promises';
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
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!req.file) return res.status(400).json({ error: 'No file provided' });

    const user = User.findById(userId);
    if (!user) return res.status(401).json({ error: 'User not found' });

    if (user.role !== 'admin' && req.file.size > MAX_FILE_SIZE) {
      return res.status(413).json({ error: 'File too large' });
    }

    if (user.storageLimit) {
      const usedStorage = user.usedStorage || 0;
      if (usedStorage + req.file.size > user.storageLimit) {
        return res.status(403).json({ error: 'Storage limit exceeded' });
      }
    }

    const folderId = req.body.folderId || null;
    const { fileId } = await saveFile(userId, folderId, req.file);

    User.updateUsedStorage(userId, (user.usedStorage || 0) + req.file.size);

    res.json({ fileId, originalName: req.file.originalname, size: req.file.size, folderId });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const files = await listFiles(userId);
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list files' });
  }
});

router.get('/:fileId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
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
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const file = await getFileInfo(userId, req.params.fileId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const deleted = await deleteFile(userId, req.params.fileId);
    if (!deleted) return res.status(404).json({ error: 'File not found' });

    const user = User.findById(userId);
    if (user) {
      User.updateUsedStorage(userId, Math.max(0, (user.usedStorage || 0) - file.size));
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

router.patch('/:fileId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const fileId = parseInt(req.params.fileId, 10);
    const file = File.findByIdAndUser(fileId, userId);
    if (!file) return res.status(404).json({ error: 'File not found' });

    if (req.body.name) {
      File.update(fileId, { originalName: req.body.name });
    }

    const updatedFile = File.findById(fileId);
    res.json({ success: true, file: updatedFile ? File.toResponse(updatedFile) : undefined });
  } catch (error) {
    res.status(500).json({ error: 'Failed to rename file' });
  }
});

router.get('/:fileId/download', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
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
