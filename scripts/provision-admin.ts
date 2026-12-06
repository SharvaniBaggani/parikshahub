import 'dotenv/config';
import { scrypt as scryptCallback, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { prisma } from '../apps/application-service/src/database.js';

const scrypt = promisify(scryptCallback);
const required = (name: string) => { const value = process.env[name]; if (!value) throw new Error(`${name} is required`); return value; };
const email = required('ADMIN_EMAIL').trim().toLowerCase();
const password = required('ADMIN_PASSWORD');
const displayName = required('ADMIN_DISPLAY_NAME');
const role = process.env.ADMIN_ROLE ?? 'SUPER_ADMIN';
if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
if (!['SUPER_ADMIN', 'EXAM_ADMIN', 'ASSESSMENT_ADMIN', 'FINANCE_ADMIN'].includes(role)) throw new Error('ADMIN_ROLE is invalid');
if (await prisma.adminUser.count() > 0) throw new Error('Administrator provisioning is closed: an administrator already exists');
const salt = randomBytes(16).toString('hex');
const passwordHash = `${salt}.${(await scrypt(password, salt, 64) as Buffer).toString('hex')}`;
const admin = await prisma.adminUser.create({ data: { email, passwordHash, displayName, role: role as any } });
console.log(`Provisioned administrator ${admin.email} (${admin.role})`);
await prisma.$disconnect();
