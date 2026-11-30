import { cookies } from 'next/headers';
import { clientIp, handleError, json, parseBody } from '@/lib/http';
import { createOrderSchema } from '@/lib/validation/order';
import { ATTRIBUTION_COOKIE, decodeAttribution } from '@/lib/attribution';
import { getServerEnv } from '@/lib/env';
import { enforceRateLimit } from '@/server/services/rate-limit';
import { createOrder } from '@/server/services/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await enforceRateLimit(`order:${clientIp(req)}`, 10, 600);
    const input = await parseBody(req, createOrderSchema);
    const source = decodeAttribution(
      (await cookies()).get(ATTRIBUTION_COOKIE)?.value,
      getServerEnv().ADMIN_SESSION_SECRET ?? '',
    );
    return json(await createOrder(input, source), { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
