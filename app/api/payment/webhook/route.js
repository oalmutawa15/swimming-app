// MyFatoorah server-to-server webhook.
// Fires even if the customer never returns to the site, so you always learn the
// real outcome of a payment.
//
// Security: we do NOT trust the webhook body. We use it only as a trigger, then
// re-query MyFatoorah (GetPaymentStatus) with our secret API key to get the
// authoritative status — a forged webhook cannot fake a "paid" result.
// If you also set MYFATOORAH_WEBHOOK_SECRET, we additionally check the
// myfatoorah-signature header (advisory) for defense in depth.
import crypto from 'node:crypto';
import { updatePaymentStatus } from '../../../lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SANDBOX_KEY =
  'SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx';
const BASE = process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com';
const KEY = process.env.MYFATOORAH_API_KEY || SANDBOX_KEY;
const WEBHOOK_SECRET = process.env.MYFATOORAH_WEBHOOK_SECRET || '';

export async function POST(req) {
  const raw = await req.text();

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  // Advisory signature check (only if a secret is configured).
  const sig = req.headers.get('myfatoorah-signature') || '';
  if (WEBHOOK_SECRET && sig) {
    const computed = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(raw, 'utf8')
      .digest('base64');
    if (computed !== sig) {
      console.warn('[myfatoorah-webhook] signature mismatch — confirming via API instead');
    }
  }

  // Pull identifiers from whatever shape the event uses.
  const data = event.Data || event.data || {};
  const invoiceId = data.InvoiceId || data.invoiceId;
  const paymentId = data.PaymentId || data.paymentId;
  const key = paymentId || invoiceId;
  const keyType = paymentId ? 'PaymentId' : 'InvoiceId';

  // Authoritative status straight from MyFatoorah.
  let status = 'unknown';
  let details = {};
  if (key) {
    try {
      const res = await fetch(`${BASE}/v2/GetPaymentStatus`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ Key: String(key), KeyType: keyType }),
      });
      const d = await res.json().catch(() => null);
      const inv = d && d.Data ? d.Data : {};
      const st = inv.InvoiceStatus || 'Unknown';
      status = st === 'Paid' ? 'paid' : st === 'Pending' ? 'pending' : 'failed';
      details = {
        invoiceId: inv.InvoiceId,
        reference: inv.CustomerReference,
        amount: inv.InvoiceValue,
        customer: inv.CustomerName,
      };
    } catch (e) {
      console.error('[myfatoorah-webhook] status query failed:', e);
    }
  }

  // Update the saved registration (no-op if DB isn't configured).
  if (status !== 'unknown') {
    await updatePaymentStatus({
      invoiceId: details.invoiceId || invoiceId,
      reference: details.reference,
      status,
    });
  }

  // Reliable log record — visible in Vercel → project → deployment → Runtime Logs.
  console.log(
    '[myfatoorah-webhook]',
    JSON.stringify({
      event: (event.Event && event.Event.Name) || event.EventType || 'unknown',
      status,
      ...details,
    })
  );

  // Always ack so MyFatoorah doesn't retry a handled event.
  return Response.json({ received: true, status });
}

// Some setups do a GET health check when saving the webhook URL.
export async function GET() {
  return Response.json({ ok: true, endpoint: 'myfatoorah-webhook' });
}
