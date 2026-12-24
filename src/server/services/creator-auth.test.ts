import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCreatorToken } from '@/lib/creator-session';
import { hashPassword, passwordVersion } from '@/lib/creator-password';

const SECRET = 's'.repeat(40);
const h = vi.hoisted(() => ({
  docs: new Map<string, { slug: string; name: string; active: boolean; passwordHash?: string; passwordEnc?: string }>(),
  token: undefined as string | undefined,
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => (h.token ? { value: h.token } : undefined) }) }));
vi.mock('@/lib/env', () => ({ getServerEnv: () => ({ ADMIN_SESSION_SECRET: 's'.repeat(40) }) }));
vi.mock('@/server/models/collections', () => ({
  creatorsCol: async () => ({
    find: () => ({ toArray: async () => [...h.docs.values()].filter((d) => !d.passwordHash) }),
    updateOne: async ({ slug }: { slug: string }, { $set }: { $set: object }) => Object.assign(h.docs.get(slug)!, $set),
  }),
}));
vi.mock('./creators', () => ({
  getCreator: async (slug: string) => h.docs.get(slug) ?? null,
  findActiveCreator: async (slug: string) => (h.docs.get(slug)?.active ? h.docs.get(slug) : null),
}));

import {
  checkCreatorPassword,
  getSignedInCreator,
  readableCreatorPassword,
  seedCreatorPasswords,
  setCreatorPassword,
} from './creator-auth';

async function signIn(slug: string, password: string) {
  const version = await checkCreatorPassword(slug, password);
  h.token = version ? createCreatorToken(SECRET, { slug, version }) : undefined;
  return version;
}

describe('creator sign-in', () => {
  beforeEach(() => {
    h.token = undefined;
    h.docs.clear();
    h.docs.set('dr-samana', { slug: 'dr-samana', name: 'Dr Samana', active: true });
    h.docs.set('riya', { slug: 'riya', name: 'Riya', active: true, passwordHash: hashPassword('riya@bre@then99!') });
  });

  it('saves the name-based password on the first sign-in of an older creator', async () => {
    expect(await signIn('dr-samana', 'wrong')).toBeNull();
    expect(h.docs.get('dr-samana')!.passwordHash).toBeUndefined();
    const version = await signIn('dr-samana', 'samana@bre@then99!');
    expect(version).toBe(passwordVersion(h.docs.get('dr-samana')!.passwordHash!));
    expect((await getSignedInCreator('dr-samana'))?.slug).toBe('dr-samana');
  });

  it('never opens another creator’s page', async () => {
    await signIn('riya', 'riya@bre@then99!');
    expect(await getSignedInCreator('dr-samana')).toBeNull();
    expect(await signIn('dr-samana', 'riya@bre@then99!')).toBeNull();
  });

  it('signs the creator out when the password changes or the link is switched off', async () => {
    await signIn('riya', 'riya@bre@then99!');
    await setCreatorPassword('riya', 'something-else-1');
    expect(await getSignedInCreator('riya')).toBeNull();
    expect(readableCreatorPassword(h.docs.get('riya')!)).toBe('something-else-1');

    await signIn('riya', 'something-else-1');
    h.docs.get('riya')!.active = false;
    expect(await getSignedInCreator('riya')).toBeNull();
    expect(await checkCreatorPassword('riya', 'something-else-1')).toBeNull();
  });

  it('seeds older creators once and can show the password without storing it as text', async () => {
    const riyaHash = h.docs.get('riya')!.passwordHash;
    await seedCreatorPasswords();
    const seeded = h.docs.get('dr-samana')!;
    expect(seeded.passwordEnc).toBeDefined();
    expect(JSON.stringify(seeded)).not.toContain('@bre@');
    expect(readableCreatorPassword(seeded)).toBe('samana@bre@then99!');
    expect(h.docs.get('riya')!.passwordHash).toBe(riyaHash);
  });

  it('shows nothing when the saved copy cannot be read and the password is not the name-based one', async () => {
    await setCreatorPassword('riya', 'something-else-1');
    h.docs.get('riya')!.passwordEnc = 'damaged';
    expect(readableCreatorPassword(h.docs.get('riya')!)).toBeNull();
  });
});
