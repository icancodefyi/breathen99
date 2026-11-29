import { handleError, json } from '@/lib/http';
import { getStorefrontPricing } from '@/server/services/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public: the prices the checkout shows. The server still prices every order itself. */
export async function GET() {
  try {
    return json(await getStorefrontPricing());
  } catch (err) {
    return handleError(err);
  }
}
