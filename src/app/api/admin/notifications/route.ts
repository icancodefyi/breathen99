import { handleError, json, parseBody } from '@/lib/http';
import { notificationRecipientsSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { getNotificationRecipients, saveNotificationRecipients } from '@/server/services/notification-recipients';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await requireAdminApi(req);
    return json({ emails: await getNotificationRecipients() });
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, notificationRecipientsSchema);
    await saveNotificationRecipients(body.emails, 'admin');
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
