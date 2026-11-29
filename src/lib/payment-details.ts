/** The few Razorpay payment fields we read. Kept loose so it accepts the SDK's own type. */
export interface RazorpayPaymentLike {
  method?: string;
  card?: { last4?: string; network?: string; type?: string } | null;
  bank?: string | null;
  wallet?: string | null;
  vpa?: string | null;
}

const METHOD_NAMES: Record<string, string> = {
  card: 'Card',
  upi: 'UPI',
  netbanking: 'Net banking',
  wallet: 'Wallet',
  emi: 'EMI',
  paylater: 'Pay later',
};

/** Hides the middle of a UPI ID: "riya.sharma@okaxis" -> "ri****@okaxis". */
export function maskVpa(vpa: string): string {
  const [name, handle] = vpa.split('@');
  if (!handle) return vpa.length > 2 ? `${vpa.slice(0, 2)}****` : vpa;
  return `${name.slice(0, 2)}****@${handle}`;
}

/**
 * A short, safe description of how someone paid, for the invoice and admin.
 * Never includes a full card number: only the network and last four digits.
 */
export function describePayment(p: RazorpayPaymentLike): { method: string; label: string } {
  const method = p.method ?? 'unknown';
  const name = METHOD_NAMES[method] ?? 'Online payment';
  let detail = '';
  if (method === 'card' && p.card?.last4) {
    const network = p.card.network ? `${p.card.network} ` : '';
    const type = p.card.type ? ` (${p.card.type} card)` : '';
    detail = `${network}•••• ${p.card.last4}${type}`;
  } else if (method === 'upi' && p.vpa) detail = maskVpa(p.vpa);
  else if (method === 'netbanking' && p.bank) detail = p.bank;
  else if (method === 'wallet' && p.wallet) detail = p.wallet;
  return { method, label: detail ? `${name} · ${detail}` : name };
}
