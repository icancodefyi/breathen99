import { revalidatePath } from 'next/cache';
import { handleError, json, parseBody } from '@/lib/http';
import { pricingSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { getPriceTable, savePriceTable } from '@/server/services/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await requireAdminApi(req);
    return json(await getPriceTable());
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, pricingSchema);
    await savePriceTable(body, 'admin');
    // The landing page is cached; refresh it (and checkout) so the new prices show immediately.
    revalidatePath('/');
    revalidatePath('/checkout');
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
