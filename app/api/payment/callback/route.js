// MyFatoorah redirects the parent's browser here (?paymentId=...) after payment.
// We verify the real status server-side, then send them to a friendly result page.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BASE = process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com';
const KEY = process.env.MYFATOORAH_API_KEY;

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

    return to(status, {
      ref: d.CustomerReference || '',
      amount: d.InvoiceValue != null ? String(d.InvoiceValue) : '',
    });
  } catch (e) {
    return to('error');
  }
}
