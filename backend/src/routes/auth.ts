import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Invite } from '../models/Invite.js';

const router = Router();
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'dev-secret-change-in-production';

router.post('/register', async (req: Request, res: Response) => {
    try {
        const { username, password, inviteCode } = req.body;

        const invite = Invite.findByCode(inviteCode);
        if (!invite || invite.used || new Date() > new Date(invite.expiresAt)) {
            return res.status(400).json({ error: 'Invalid or expired invite code' });
        }

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        const existing = User.findByUsername(username);
        if (existing) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = User.create({
            username,
            passwordHash,
            role: 'user',
            storageLimit: 10 * 1024 * 1024 * 1024,
            usedStorage: 0,
        });

        Invite.markAsUsed(invite.id, user.id);

        res.cookie('session', user.id.toString(), {
            httpOnly: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            signed: true,
        });

        res.status(201).json({ user: User.toPublic(user) });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = User.findByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.cookie('session', user.id.toString(), {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      signed: true,
    });

    res.json({ user: User.toPublic(user) });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('session', { signed: true });
  res.json({ success: true });
});

export default router;
