import 'dotenv/config';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { prisma } from '../apps/application-service/src/database.js';

const scrypt = promisify(scryptCallback);
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');

const admin = await prisma.adminUser.findUnique({ where: { email } });
if (!admin) throw new Error('Administrator account not found');

const salt = randomBytes(16).toString('hex');
const derived = (await scrypt(password, salt, 64) as Buffer).toString('hex');
await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash: `${salt}.${derived}`, active: true } });
console.log(`Administrator password reset for ${admin.email}`);
await prisma.$disconnect();
