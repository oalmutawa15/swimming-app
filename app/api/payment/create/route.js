// Creates a MyFatoorah payment and returns the hosted payment-page URL.
// The API key stays server-side (never sent to the browser).
import { insertRegistration } from '../../../lib/db';
import { sendTelegram, formatNewRegistration } from '../../../lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// PUBLIC sandbox token from MyFatoorah's docs — test-only, no real transactions.
// For production: set MYFATOORAH_API_KEY (your live token) and
// MYFATOORAH_BASE_URL=https://api.myfatoorah.com in your host's env vars.
const SANDBOX_KEY =
  'SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx';
const BASE = process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com';
const KEY = process.env.MYFATOORAH_API_KEY || SANDBOX_KEY;

export async function POST(req) {
  try {
    if (!KEY) {
      return Response.json(
        { error: 'Payment is not configured (missing MYFATOORAH_API_KEY).' },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const amount = Number(body.amount);
    if (!amount || amount <= 0) {
      return Response.json({ error: 'Invalid amount.' }, { status: 400 });
    }

    // Our own order reference (used to match the payment back to this signup).
    const reference =
      (body.reference && String(body.reference).slice(0, 100)) || `SPL-${Date.now()}`;

    // Build absolute callback URLs from the request origin.
    const origin =
      req.headers.get('origin') ||
      `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('host')}`;

    const payload = {
      NotificationOption: 'LNK', // return a link only (no SMS/email from MyFatoorah)
      InvoiceValue: amount,
      CustomerName: (body.name || 'Aqua Kids Parent').slice(0, 100),
      DisplayCurrencyIso: 'KWD',
      Language: body.lang === 'ar' ? 'AR' : 'EN',
      CustomerReference: reference,
      CallBackUrl: `${origin}/api/payment/callback`,
      ErrorUrl: `${origin}/api/payment/callback`,
    };
    if (body.email) payload.CustomerEmail = String(body.email).slice(0, 100);
    if (body.phone) {
      payload.CustomerMobile = String(body.phone).replace(/[^0-9]/g, '').slice(-11);
      payload.MobileCountryCode = '+965';
    }

    const res = await fetch(`${BASE}/v2/SendPayment`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);

    if (!data || !data.IsSuccess || !data.Data || !data.Data.InvoiceURL) {
      return Response.json(
        {
          error: (data && data.Message) || 'Could not start the payment.',
          validation: data && data.ValidationErrors,
        },
        { status: 502 }
      );
    }

    // Save the registration (pending) so it shows on the owner dashboard and can
    // be matched to the payment result later. Never blocks the payment.
    await insertRegistration({
      reference,
      parent: body.parent || null,
      kids: body.kids || null,
      giveaway: body.giveaway || null,
      num_kids: body.numKids != null ? Number(body.numKids) : null,
      amount,
      payment_method: body.paymentMethod || null,
      lang: body.lang === 'ar' ? 'ar' : 'en',
      invoice_id: String(data.Data.InvoiceId),
      payment_status: 'pending',
    });

    // Notify the owner's phone that a child is being registered.
    await sendTelegram(
      formatNewRegistration({ ...body, reference, statusLabel: 'Awaiting online payment' })
    );

    return Response.json({
      url: data.Data.InvoiceURL,
      invoiceId: data.Data.InvoiceId,
    });
  } catch (e) {
    return Response.json(
      { error: 'Payment server error.', message: String(e && e.message ? e.message : e) },
      { status: 500 }
    );
  }
}
