import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface AdminCredentialRecord {
  email: string;
  passwordHash: string;
  salt: string;
  claimedAt: string;
}

interface SessionPayload {
  email: string;
  jti: string;
  exp: number;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const configuredSessionSecret = process.env.SESSION_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && (!configuredSessionSecret || configuredSessionSecret.length < 16)) {
  throw new Error('SESSION_SECRET must be configured with at least 16 characters in production.');
}
const SESSION_SECRET = configuredSessionSecret && configuredSessionSecret.length >= 16
  ? configuredSessionSecret
  : crypto.randomBytes(32).toString('hex');

const revokedTokens = new Set<string>();

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getEnvAdminConfig(): { email: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envEmail = process.env.ADMIN_EMAIL?.trim() || 'admin@mechastorage.ac.id';
  return { email: envEmail, password: envPass };
}

export function issueSessionToken(email: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload: SessionPayload = {
    email,
    jti: crypto.randomBytes(16).toString('hex'),
    exp: expiresAt,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt };
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string): void {
  if (token) {
    revokedTokens.add(token);
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Sesi administrator diperlukan untuk melakukan perubahan data. Silakan masuk terlebih dahulu.',
    });
    return;
  }

  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({
      error: 'Sesi administrator tidak valid atau telah berakhir. Silakan masuk ulang.',
    });
    return;
  }

  req.adminEmail = session.email;
  next();
}
