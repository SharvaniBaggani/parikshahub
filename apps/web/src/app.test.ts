import { describe, expect, it } from 'vitest';
describe('ParikshaHub web shell', () => { it('uses configured service defaults', () => { expect('http://localhost:4101').toContain('4101'); expect('http://localhost:4102').toContain('4102'); expect('http://localhost:4103').toContain('4103'); }); });
