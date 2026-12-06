import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export const ADMIN_ROLES = ['SUPER_ADMIN', 'EXAM_ADMIN', 'ASSESSMENT_ADMIN', 'FINANCE_ADMIN'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];
export const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  SUPER_ADMIN: ['*'],
  EXAM_ADMIN: ['exam:read', 'exam:write', 'attendance:write'],
  ASSESSMENT_ADMIN: ['assessment:read', 'assessment:write', 'results:write'],
  FINANCE_ADMIN: ['finance:read', 'finance:write', 'refund:write'],
};
export type AdminClaims = { adminId: string; role: AdminRole; sessionId: string; exp: number };
const DEFAULT_AUTH_SECRET = 'parikshahub-development-secret-change-me';
export function readAdminToken(token: string, secret = process.env.AUTH_SECRET ?? DEFAULT_AUTH_SECRET): AdminClaims {
  const [body, signature] = token.split('.');
  const expected = createHmac('sha256', secret).update(body ?? '').digest('base64url');
  const provided = Buffer.from(signature ?? '');
  const expectedBytes = Buffer.from(expected);
  if (!body || !signature || provided.length !== expectedBytes.length || !timingSafeEqual(provided, expectedBytes)) throw new Error('Invalid administrator token');
  const claims = JSON.parse(Buffer.from(body, 'base64url').toString()) as AdminClaims;
  if (!ADMIN_ROLES.includes(claims.role) || claims.exp < Date.now()) throw new Error('Administrator token expired or invalid');
  return claims;
}
export function requireAdmin(permission?: string) {
  return async (req: Request & { admin?: AdminClaims }, res: Response, next: NextFunction) => {
    try {
      const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
      const claims = readAdminToken(token);
      const internalSecret = process.env.INTERNAL_AUTH_SECRET;
      const applicationUrl = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4101';
      if (!internalSecret) throw new Error('Internal authorization is not configured');
      const timestamp = String(Date.now());
      const signature = createHmac('sha256', internalSecret).update(`${timestamp}.${claims.sessionId}`).digest('base64url');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      let response: globalThis.Response;
      try { response = await fetch(`${applicationUrl}/internal/admin/sessions/${encodeURIComponent(claims.sessionId)}`, { headers: { 'x-internal-timestamp': timestamp, 'x-internal-signature': signature }, signal: controller.signal }); } finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error('Administrator session is not active');
      if (permission && !ROLE_PERMISSIONS[claims.role].includes('*') && !ROLE_PERMISSIONS[claims.role].includes(permission)) return res.status(403).json({ error: 'FORBIDDEN', message: 'Administrator permission required' });
      req.admin = claims;
      next();
    } catch { res.status(401).json({ error: 'UNAUTHORIZED', message: 'Administrator authentication required' }); }
  };
}
