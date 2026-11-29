import 'server-only';
import { getServerEnv } from '@/lib/env';
import { settingsCol } from '@/server/models/collections';
import { HttpError } from '@/lib/http';

/** The team inboxes that get order alerts and contact messages. Managed in the admin, with the env var as a fallback. */
export async function getNotificationRecipients(): Promise<string[]> {
  const doc = await (await settingsCol()).findOne({ _id: 'notifications' as never });
  if (doc) return (doc as unknown as { emails: string[] }).emails;
  // Nothing saved in the admin yet: use ORDER_ALERT_EMAILS if the server has it set.
  return (getServerEnv().ORDER_ALERT_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
}

export async function saveNotificationRecipients(emails: string[], updatedBy: string) {
  const unique = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (unique.length > 20) throw new HttpError(400, 'Use up to 20 addresses.');
  await (
    await settingsCol()
  ).updateOne(
    { _id: 'notifications' as never },
    { $set: { emails: unique, updatedAt: new Date(), updatedBy } as never },
    { upsert: true },
  );
}
