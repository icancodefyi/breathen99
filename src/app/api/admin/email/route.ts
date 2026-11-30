import { z } from 'zod';
import { handleError, json, parseBody } from '@/lib/http';
import { getServerEnv } from '@/lib/env';
import { SITE_URL } from '@/lib/site-url';
import { requireAdminApi } from '@/server/services/admin-auth';
import { isEmailConfigured, sendEmail } from '@/server/services/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Whether the email settings are present on this server. Shows no passwords. */
export async function GET(req: Request) {
  try {
    await requireAdminApi(req);
    const env = getServerEnv();
    return json({
      configured: isEmailConfigured(),
      gmailUserSet: Boolean(env.GMAIL_USER),
      passwordSet: Boolean(env.GMAIL_APP_PASSWORD),
      from: env.EMAIL_FROM || env.GMAIL_USER || null,
      siteUrl: SITE_URL,
    });
  } catch (err) {
    return handleError(err);
  }
}

/** Sends one test email to the address the admin enters, and reports the exact error if it fails. */
export async function POST(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, z.object({ to: z.string().trim().email().max(200) }));
    try {
      await sendEmail({
        to: body.to,
        subject: 'breathEN test email',
        text: 'This is a test email from the breathEN admin. If you can read this, order emails can be delivered.',
        html: '<p>This is a test email from the breathEN admin. If you can read this, order emails can be delivered.</p>',
      });
      return json({ ok: true });
    } catch (err) {
      return json({ ok: false, error: err instanceof Error ? err.message : 'Unknown error' }, { status: 200 });
    }
  } catch (err) {
    return handleError(err);
  }
}
