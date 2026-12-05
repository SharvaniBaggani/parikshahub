import { describe, expect, it } from 'vitest';

const enabled = process.env.RUN_INTEGRATION_TESTS === '1';
describe.skipIf(!enabled)('Application Service HTTP integration', () => {
  it('completes the candidate journey against the running service', async () => {
    const base = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4101';
    const suffix = Date.now();
    const registered = await fetch(`${base}/auth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fullName: 'Integration Candidate', email: `integration-${suffix}@example.com`, phone: `+919999${String(suffix).slice(-6)}`, dateOfBirth: '1995-01-01', password: 'test-password-123' }) });
    expect(registered.status).toBe(201);
    const auth = await registered.json() as { accessToken: string };
    const created = await fetch(`${base}/applications`, { method: 'POST', headers: { authorization: `Bearer ${auth.accessToken}`, 'content-type': 'application/json' }, body: '{}' });
    expect(created.status).toBe(201);
    const application = await created.json() as { id: string };
    const submitted = await fetch(`${base}/applications/${application.id}/submit`, { method: 'POST', headers: { authorization: `Bearer ${auth.accessToken}` } });
    expect(submitted.status).toBe(200);
  });
});
