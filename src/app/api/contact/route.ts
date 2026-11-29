import { clientIp, handleError, HttpError, json, parseBody } from '@/lib/http';
import { contactSchema } from '@/lib/validation/contact';
import { isEmailConfigured } from '@/server/services/email';
import { enforceRateLimit } from '@/server/services/rate-limit';
import { sendContactMessage } from '@/server/services/contact';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await enforceRateLimit(`contact:${clientIp(req)}`, 5, 600);
    const input = await parseBody(req, contactSchema);

    // Bots fill in every field. Pretend it worked so they don't learn to avoid the trap.
    if (input.website.trim() !== '') return json({ ok: true });

    if (!isEmailConfigured()) {
      throw new HttpError(
        503,
        'Messages are temporarily unavailable. Please WhatsApp us instead.',
        'email_unconfigured',
      );
    }
    await sendContactMessage(input);
    return json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
