import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  customerId: string;
  email: string;
}

export interface AuthedRequest extends Request {
  auth?: AuthPayload;
  guestId?: string;
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-insecure-secret-change-in-env';
}

export function signCustomerToken(payload: AuthPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '30d' });
}

export function attachIdentity(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as AuthPayload;
      req.auth = decoded;
    } catch {
      // Invalid/expired token falls back to guest if provided
    }
  }

  const guestHeader = req.headers['x-guest-id'];
  if (typeof guestHeader === 'string' && guestHeader.trim()) {
    req.guestId = guestHeader.trim().slice(0, 100);
  }

  next();
}

export function requireCustomerAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Please sign in to access your account.' });
    return;
  }
  next();
}

export function requireAdminPasscode(req: Request, res: Response, next: NextFunction): void {
  const configured = process.env.ADMIN_PASSCODE;
  if (!configured) {
    res.status(503).json({ error: 'ADMIN_PASSCODE is not configured on the server.' });
    return;
  }
  const provided = req.headers['x-admin-passcode'];
  if (typeof provided !== 'string' || provided !== configured) {
    res.status(403).json({ error: 'Invalid Studio passcode.' });
    return;
  }
  next();
}
