import { Router, Request, Response } from 'express';
import { Invite } from '../models/Invite';
import { authenticate, requireAdmin } from '../middleware/auth';
import {  v4 as uuidv4 } from 'uuid';

const router = Router();


// /:code/validate needs to be public
router.get('/:code/validate', async (req, res) => {
    const invite = await Invite.findOne({ inviteCode: req.params.code });

    if (!invite) {
        return res.status(404).json({ error: 'Invite not found' });
    }

    const isValid = !invite.used && new Date() < invite.expiresAt;
    if (!isValid) {
        const error = invite.used ? 'Invite already used' : 'invite expired';
        return res.status(400).json({ error });
    }

    res.json({ valid: true, expiresAt: invite.expiresAt});
})

// the rest of the invite endpoints require admin
router.use(authenticate);
router.use(requireAdmin);

router.post('/', async (req, res) => {
  const expiresInHours = req.body.expiresInHours || 24;
  const invite = await Invite.create({
    inviteCode: uuidv4(),
    expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
    createdBy: (req as any).user._id,
  });
  res.json(invite);
});

router.get('/', async (req, res) => {
    const invites = await Invite.find()
        .sort({ createdAt: -1 })
        .populate('createdBy', 'username')
        .populate('usedBy', 'username');
    res.json({ invites });
})

router.delete('/:code', async (req, res) => {
    try {
        const invite = await Invite.findOneAndDelete({ inviteCode: req.params.code });

        if (!invite) {
            return res.status(404).json({ error: 'Invite not found' });
        }

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete invite' });
    }
})


export default router
