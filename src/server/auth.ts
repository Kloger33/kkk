import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { queryOne } from './db/client.js';

export type UserRole = 'ADMIN' | 'STUDENT' | 'TUTOR';
export const ALL_ROLES: UserRole[] = ['ADMIN', 'STUDENT', 'TUTOR'];

/**
 * The signing secret must come from the environment in production.
 * A missing or short secret would let anyone forge login tokens, so we refuse to run.
 */
function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('[Auth] JWT_SECRET is missing or shorter than 32 characters. Set it in Vercel > Settings > Environment Variables.');
  }
  console.warn('[Auth] JWT_SECRET not set: using an insecure development-only secret.');
  return 'dev-only-insecure-secret-do-not-use-in-production';
}

export const JWT_SECRET = resolveJwtSecret();
export const JWT_EXPIRES_IN = '7d';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  roles: UserRole[];
  status: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** The token only identifies the user; roles and status are re-read from the database on every request. */
export function generateToken(user: { id: number }): string {
  return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/** Loads the user and their current roles. Used by the middleware and by /auth/me. */
export async function loadAuthUser(id: number): Promise<AuthenticatedUser | undefined> {
  const row = await queryOne<{ id: number; name: string; email: string; status: string; roles: UserRole[] | null }>(
    `SELECT u.id, u.name, u.email, u.status,
            COALESCE(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles
       FROM users u LEFT JOIN user_roles r ON r.user_id = u.id
      WHERE u.id = $1
      GROUP BY u.id`,
    [id]
  );
  if (!row) return undefined;
  return { ...row, roles: row.roles ?? [] };
}

/** Requires a valid Bearer token from an active account. */
export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: 'Please log in first.' });
    return;
  }
  let id: number;
  try {
    id = (jwt.verify(header.slice(7), JWT_SECRET) as { id: number }).id;
  } catch (err) {
    const expired = (err as Error).name === 'TokenExpiredError';
    res.status(401).json({ success: false, error: expired ? 'Your session has expired. Please log in again.' : 'Invalid session.' });
    return;
  }
  try {
    const user = await loadAuthUser(id);
    if (!user) {
      res.status(401).json({ success: false, error: 'This account no longer exists.' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({ success: false, error: `This account is ${user.status}. Contact support@khmertutors.com.` });
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** Allows the request when the user holds at least one of the given roles. */
export function requireRoles(allowed: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Please log in first.' });
      return;
    }
    if (!req.user.roles.some((r) => allowed.includes(r))) {
      res.status(403).json({ success: false, error: `This needs one of these roles: ${allowed.join(', ')}.` });
      return;
    }
    next();
  };
}

/**
 * Small per-process limit on repeated attempts (e.g. 10 logins per 15 minutes per IP).
 * Serverless instances each keep their own count, so this slows down guessing rather than
 * stopping it completely.
 */
export function clientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || req.ip || 'unknown';
}

/**
 * Simple in-memory limiter. `keyOf` decides what is counted (by default the visitor's address);
 * returning null skips the limit for that request.
 */
export function rateLimit(max: number, windowMs: number, keyOf: (req: Request) => string | null = clientIp) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keyOf(req);
    if (key === null) {
      next();
      return;
    }
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > max) {
      res.status(429).json({ success: false, error: 'Too many attempts. Please wait a few minutes and try again.' });
      return;
    }
    next();
  };
}
