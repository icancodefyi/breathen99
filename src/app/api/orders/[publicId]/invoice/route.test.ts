import { beforeEach, describe, expect, it, vi } from 'vitest';

const getOrderByPublicId = vi.fn();
const renderInvoice = vi.fn();

vi.mock('@/server/services/rate-limit', () => ({ enforceRateLimit: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/server/services/orders', () => ({ getOrderByPublicId }));
vi.mock('@/server/services/invoices', () => ({ renderInvoice }));

const { GET } = await import('./route');

const id = 'a'.repeat(32);
const call = (publicId = id) =>
  GET(new Request(`http://x/api/orders/${publicId}/invoice`), { params: Promise.resolve({ publicId }) });

beforeEach(() => {
  vi.clearAllMocks();
  getOrderByPublicId.mockResolvedValue({ publicId: id, status: 'paid' });
  renderInvoice.mockResolvedValue({
    filename: 'breathEN-invoice-BRE-2025-26-0007.pdf',
    content: Buffer.from('%PDF-1.7 test'),
    number: 'BRE/2025-26/0007',
  });
});

describe('GET /api/orders/[publicId]/invoice', () => {
  it('returns the PDF as a download for a paid order', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="breathEN-invoice-BRE-2025-26-0007.pdf"');
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toContain('%PDF');
  });

  it('has no invoice for an order that is not paid', async () => {
    getOrderByPublicId.mockResolvedValue({ publicId: id, status: 'created' });
    expect((await call()).status).toBe(404);
    expect(renderInvoice).not.toHaveBeenCalled();
  });

  it('404s for an unknown order', async () => {
    getOrderByPublicId.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
  });

  it('404s for an id that is not a real order id, without touching the database', async () => {
    expect((await call('not-an-id')).status).toBe(404);
    expect(getOrderByPublicId).not.toHaveBeenCalled();
  });
});
