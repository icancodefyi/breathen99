import 'server-only';
import { cookies } from 'next/headers';
import { getServerEnv } from '@/lib/env';
import { creatorsCol } from '@/server/models/collections';
import type { CreatorDoc } from '@/server/models/types';
import {
  creatorPasswordFor,
  decryptPassword,
  passwordFields,
  passwordVersion,
  verifyPassword,
} from '@/lib/creator-password';
import { CREATOR_COOKIE, readCreatorToken } from '@/lib/creator-session';
import { HttpError } from '@/lib/http';
import { findActiveCreator, getCreator } from './creators';

/**
 * Checks a creator's password. Returns the password version for their session, or null.
 * A creator added before passwords existed has none saved: their name-based one works, and is saved then.
 */
export async function checkCreatorPassword(slug: string, password: string): Promise<string | null> {
  const creator = await findActiveCreator(slug);
  if (!creator) return null;
  if (creator.passwordHash) {
    return verifyPassword(password, creator.passwordHash) ? passwordVersion(creator.passwordHash) : null;
  }
  if (password !== creatorPasswordFor(creator.name)) return null;
  const fields = passwordFields(password, getServerEnv().ADMIN_SESSION_SECRET);
  await (await creatorsCol()).updateOne({ slug }, { $set: { ...fields, updatedAt: new Date() } });
  return passwordVersion(fields.passwordHash);
}

/** The signed-in creator, only if the session belongs to this page's slug and is still good. */
export async function getSignedInCreator(slug: string): Promise<CreatorDoc | null> {
  const { ADMIN_SESSION_SECRET } = getServerEnv();
  if (!ADMIN_SESSION_SECRET) return null;
  const session = readCreatorToken((await cookies()).get(CREATOR_COOKIE)?.value, ADMIN_SESSION_SECRET);
  if (!session || session.slug !== slug) return null;
  const creator = await findActiveCreator(slug);
  if (!creator?.passwordHash || passwordVersion(creator.passwordHash) !== session.version) return null;
  return creator;
}

/** Admin action: save a chosen password, or go back to the name-based one when none is given. */
export async function setCreatorPassword(slug: string, password?: string) {
  const creator = await getCreator(slug);
  if (!creator) throw new HttpError(404, 'Creator not found.');
  const fields = passwordFields(password ?? creatorPasswordFor(creator.name), getServerEnv().ADMIN_SESSION_SECRET);
  await (await creatorsCol()).updateOne({ slug }, { $set: { ...fields, updatedAt: new Date() } });
}

/**
 * Gives every creator added before passwords existed their name-based one. Safe to run again and again:
 * only creators with no password are touched.
 */
export async function seedCreatorPasswords() {
  const col = await creatorsCol();
  const missing = await col.find({ passwordHash: { $exists: false } }).toArray();
  const { ADMIN_SESSION_SECRET } = getServerEnv();
  for (const c of missing) {
    await col.updateOne(
      { slug: c.slug, passwordHash: { $exists: false } },
      { $set: { ...passwordFields(creatorPasswordFor(c.name), ADMIN_SESSION_SECRET), updatedAt: new Date() } },
    );
  }
}

/** The password the admin can show. Null when it cannot be read back, so a new one has to be set. */
export function readableCreatorPassword(
  creator: Pick<CreatorDoc, 'name' | 'passwordHash' | 'passwordEnc'>,
): string | null {
  const { ADMIN_SESSION_SECRET } = getServerEnv();
  const { passwordHash, passwordEnc } = creator;
  const saved = passwordEnc && ADMIN_SESSION_SECRET ? decryptPassword(passwordEnc, ADMIN_SESSION_SECRET) : null;
  // Falls back to the name-based one, which still works out after the server secret is changed.
  return (
    [saved, creatorPasswordFor(creator.name)].find((p) => p && passwordHash && verifyPassword(p, passwordHash)) ?? null
  );
}
