import { Router, Request, Response } from 'express';
import { Folder } from '../models/Folder.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { name, parentId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    const folder = Folder.create({
      userId,
      name: name.trim(),
      parentId: parentId ? parseInt(parentId, 10) : null,
    });

    res.status(201).json({
      folderId: folder.id.toString(),
      name: folder.name,
      parentId: folder.parentId,
      createdAt: folder.createdAt,
    });
  } catch (error) {
    console.error('Create folder error:', error);
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { parentId } = req.query;

    let parentIdValue: number | null | undefined = undefined;
    if (parentId !== undefined) {
      parentIdValue = parentId === 'null' ? null : parseInt(parentId as string, 10);
    }

    const folders = Folder.findByUser(userId, parentIdValue);
    res.json(folders.map(f => Folder.toResponse(f)));
  } catch (error) {
    res.status(500).json({ error: 'Failed to list folders' });
  }
});

router.patch('/:folderId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const folderId = parseInt(req.params.folderId, 10);
    const folder = Folder.findByIdAndUser(folderId, userId);
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    const updates: { name?: string; parentId?: number | null } = {};

    if (req.body.name) {
      updates.name = req.body.name.trim();
    }

    if (req.body.parentId !== undefined) {
      updates.parentId = req.body.parentId === null || req.body.parentId === 'null' 
        ? null 
        : parseInt(req.body.parentId, 10);
    }

    if (Object.keys(updates).length > 0) {
      Folder.update(folderId, updates);
    }

    const updatedFolder = Folder.findById(folderId);
    res.json({ success: true, folder: updatedFolder ? Folder.toResponse(updatedFolder) : undefined });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update folder' });
  }
});

router.delete('/:folderId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const folderId = parseInt(req.params.folderId, 10);
    const folder = Folder.findByIdAndUser(folderId, userId);
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    Folder.delete(folderId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

export default router;
