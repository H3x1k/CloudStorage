import { Router, Request, Response } from 'express';
import { Folder } from '../models/Folder.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { name, parentId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    const folder = await Folder.create({
      userId,
      name: name.trim(),
      parentId: parentId || null,
    });

    res.status(201).json({
      folderId: folder._id.toString(),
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
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { parentId } = req.query;

    const query: any = { userId };
    if (parentId !== undefined) {
      query.parentId = parentId === 'null' ? null : parentId;
    }

    const folders = await Folder.find(query).sort({ name: 1 });
    res.json(folders);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list folders' });
  }
});

router.patch('/:folderId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const folder = await Folder.findOne({ _id: req.params.folderId, userId });
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    if (req.body.name) {
      folder.name = req.body.name.trim();
    }

    if (req.body.parentId !== undefined) {
      folder.parentId = req.body.parentId;
    }

    await folder.save();

    res.json({ success: true, folder });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update folder' });
  }
});

router.delete('/:folderId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?._id?.toString();
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const folder = await Folder.findOne({ _id: req.params.folderId, userId });
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    await folder.deleteOne();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

export default router;
