import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.js';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const userId = req.signedCookies?.session;
  if (!userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const user = User.findById(parseInt(userId, 10));
  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  req.user = User.toPublic(user);
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin required' });
  }
  next();
};
