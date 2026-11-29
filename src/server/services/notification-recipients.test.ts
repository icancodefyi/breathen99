import { beforeEach, describe, expect, it, vi } from 'vitest';

let saved: { emails: string[] } | null = null;
let envList = '';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ getServerEnv: () => ({ ORDER_ALERT_EMAILS: envList }) }));
vi.mock('@/server/models/collections', () => ({
  settingsCol: async () => ({
    findOne: async () => saved,
    updateOne: async (_f: unknown, u: { $set: { emails: string[] } }) => {
      saved = { emails: u.$set.emails };
    },
  }),
}));

const { getNotificationRecipients, saveNotificationRecipients } = await import('./notification-recipients');

beforeEach(() => {
  saved = null;
  envList = '';
});

describe('notification recipients', () => {
  it('uses the list saved in the admin first', async () => {
    envList = 'old@example.com';
    saved = { emails: ['team@example.com'] };
    expect(await getNotificationRecipients()).toEqual(['team@example.com']);
  });

  it('falls back to ORDER_ALERT_EMAILS before anything is saved', async () => {
    envList = 'a@example.com, b@example.com';
    expect(await getNotificationRecipients()).toEqual(['a@example.com', 'b@example.com']);
  });

  it('returns an empty list when nothing is set anywhere', async () => {
    expect(await getNotificationRecipients()).toEqual([]);
  });

  it('saves a cleaned, de-duplicated list', async () => {
    await saveNotificationRecipients([' Team@Example.com ', 'team@example.com', 'ops@example.com'], 'admin');
    expect(saved?.emails).toEqual(['team@example.com', 'ops@example.com']);
  });

  it('refuses more than 20 addresses', async () => {
    const many = Array.from({ length: 21 }, (_, i) => `t${i}@example.com`);
    await expect(saveNotificationRecipients(many, 'admin')).rejects.toThrow();
  });
});
