import { createHmac } from 'node:crypto';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { requireAdmin } from '@parikshahub/shared';

const token = (role: string, exp = Date.now() + 60_000) => {
  const body = Buffer.from(JSON.stringify({ adminId: 'a', role, sessionId: 's', exp })).toString('base64url');
  return `${body}.${createHmac('sha256', 'test-secret').update(body).digest('base64url')}`;
};
const run = async (authorization: string, permission?: string) => {
  const req = { headers: { authorization } } as any;
  const json = vi.fn();
  const res = { status: vi.fn().mockReturnThis(), json } as any;
  const next = vi.fn();
  await requireAdmin(permission)(req, res, next);
  return { req, res, next, json };
};

describe('admin authorization middleware', () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-secret';
    process.env.INTERNAL_AUTH_SECRET = 'internal-test-secret';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  });

  it('accepts an active admin session and enforces permissions', async () => {
    const result = await run(`Bearer ${token('EXAM_ADMIN')}`, 'exam:write');
    expect(result.next).toHaveBeenCalledOnce();
    expect(result.req.admin.role).toBe('EXAM_ADMIN');
  });

  it('returns 403 for insufficient permissions', async () => {
    const result = await run(`Bearer ${token('EXAM_ADMIN')}`, 'assessment:write');
    expect(result.res.status).toHaveBeenCalledWith(403);
    expect(result.next).not.toHaveBeenCalled();
  });

  it('returns 401 for candidate, missing, expired, and revoked sessions', async () => {
    for (const authorization of ['', `Bearer ${token('CANDIDATE')}`, `Bearer ${token('EXAM_ADMIN', Date.now() - 1)}`]) {
      const result = await run(authorization, 'exam:write');
      expect(result.res.status).toHaveBeenCalledWith(401);
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const revoked = await run(`Bearer ${token('EXAM_ADMIN')}`, 'exam:write');
    expect(revoked.res.status).toHaveBeenCalledWith(401);
  });

  it('fails closed when the authoritative session store is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const result = await run(`Bearer ${token('EXAM_ADMIN')}`, 'exam:write');
    expect(result.res.status).toHaveBeenCalledWith(401);
    expect(result.next).not.toHaveBeenCalled();
  });
});
