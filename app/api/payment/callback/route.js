// MyFatoorah redirects the parent's browser here (?paymentId=...) after payment.
// We verify the real status server-side, then send them to a friendly result page.
import { updatePaymentStatus } from '../../../lib/db';
import { sendTelegram } from '../../../lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// PUBLIC sandbox token (test-only). For production set MYFATOORAH_API_KEY +
// MYFATOORAH_BASE_URL=https://api.myfatoorah.com in your host's env vars.
const SANDBOX_KEY =
  'SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx';
const BASE = process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com';
const KEY = process.env.MYFATOORAH_API_KEY || SANDBOX_KEY;

export async function GET(req) {
  const url = new URL(req.url);
  const origin = url.origin;
  const paymentId = url.searchParams.get('paymentId') || url.searchParams.get('PaymentId');

  const to = (status, extra = {}) => {
    const q = new URLSearchParams({ status, ...extra });
    return Response.redirect(`${origin}/payment/result?${q.toString()}`, 302);
  };

  if (!paymentId || !KEY) return to('error');

  try {
    const res = await fetch(`${BASE}/v2/GetPaymentStatus`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ Key: paymentId, KeyType: 'PaymentId' }),
    });
    const data = await res.json().catch(() => null);
    const d = data && data.Data ? data.Data : {};
    const invoiceStatus = d.InvoiceStatus || 'Unknown';

    const status =
      invoiceStatus === 'Paid' ? 'paid' : invoiceStatus === 'Pending' ? 'pending' : 'failed';

    // Update the saved registration's status (no-op if DB isn't configured).
    await updatePaymentStatus({
      invoiceId: d.InvoiceId,
      reference: d.CustomerReference,
      status,
    });

    // Ping the owner's phone when a payment actually lands.
    if (status === 'paid') {
      await sendTelegram(
        `✅ <b>Payment received</b>\n💰 ${d.InvoiceValue || ''} KWD\n👤 ${d.CustomerName || ''}\n🔖 ${d.CustomerReference || ''}`
      );
    }

    return to(status, {
      ref: d.CustomerReference || '',
      amount: d.InvoiceValue != null ? String(d.InvoiceValue) : '',
    });
  } catch (e) {
    return to('error');
  }
}
