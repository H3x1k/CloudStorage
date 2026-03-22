import { Router, Request, Response } from 'express';
import { Invite } from '../models/Invite.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import {  v4 as uuidv4 } from 'uuid';

const router = Router();


router.get('/:code/validate', async (req: Request, res: Response) => {
    const invite = Invite.findByCode(req.params.code);

    if (!invite) {
        return res.status(404).json({ error: 'Invite not found' });
    }

    const isValid = !invite.used && new Date() < new Date(invite.expiresAt);
    if (!isValid) {
        const error = invite.used ? 'Invite already used' : 'Invite expired';
        return res.status(400).json({ error });
    }

    res.json({ valid: true, expiresAt: invite.expiresAt });
});

router.use(authenticate);
router.use(requireAdmin);

router.post('/', async (req: Request, res: Response) => {
  const expiresInHours = req.body.expiresInHours || 24;
  const invite = Invite.create({
    inviteCode: uuidv4(),
    expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString(),
    createdBy: (req as any).user.id,
  });
  res.json(Invite.toResponse(invite));
});

router.get('/', async (req: Request, res: Response) => {
    const invites = Invite.findAll();
    res.json({ invites: invites.map(i => Invite.toResponse(i)) });
});

router.delete('/:code', async (req: Request, res: Response) => {
    try {
        const invite = Invite.findByCode(req.params.code);

        if (!invite) {
            return res.status(404).json({ error: 'Invite not found' });
        }

        Invite.deleteByCode(req.params.code);

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete invite' });
    }
});


export default router;
