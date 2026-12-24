import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

/** Titles left out, so "Dr. Samana Khan" gives the same first name as "Samana Khan". */
const TITLES = new Set(['dr', 'mr', 'mrs', 'ms', 'miss', 'prof']);

/**
 * The standard dashboard password for a creator: their first name, then "@bre@then99!".
 * Example: "Dr. Samana Khan" -> "samana@bre@then99!".
 * It can be guessed by anyone who knows the pattern, so an admin can set a different one.
 */
export function creatorPasswordFor(name: string): string {
  const words = name
    .toLowerCase()
    .split(/[\s.]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  const first = words.find((w) => !TITLES.has(w)) ?? words[0] ?? 'creator';
  return `${first}@bre@then99!`;
}

const KEY_LEN = 32;

/** Stored form of a password: "salt:hash" (scrypt). The password itself is never saved. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}:${scryptSync(password, salt, KEY_LEN).toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  if (expected.length !== KEY_LEN) return false;
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, 'base64url'), KEY_LEN), expected);
}

/** A short mark of the stored password. Sessions carry it, so changing the password signs the creator out. */
export function passwordVersion(stored: string): string {
  return createHash('sha256').update(stored).digest('base64url').slice(0, 16);
}

/*
 * The admin has to be able to read a creator's password to send it to them, so a second, encrypted
 * copy is kept (AES-256-GCM). The key comes from the server secret, which is not in the database.
 */
const encryptionKey = (secret: string) => createHmac('sha256', secret).update('creator-password').digest();

export function encryptPassword(password: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(secret), iv);
  const data = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url')).join(':');
}

/** Null when it cannot be read: damaged, or made with an earlier server secret. */
export function decryptPassword(stored: string, secret: string): string | null {
  try {
    const [iv, tag, data] = stored.split(':').map((part) => Buffer.from(part, 'base64url'));
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(secret), iv!, { authTagLength: 16 });
    decipher.setAuthTag(tag!);
    return Buffer.concat([decipher.update(data!), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** What is saved on a creator for a password. */
export function passwordFields(password: string, secret: string | undefined) {
  return {
    passwordHash: hashPassword(password),
    ...(secret ? { passwordEnc: encryptPassword(password, secret) } : {}),
  };
}
