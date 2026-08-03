// Saves registrations that don't go through online payment (cash / instalments)
// and sends the phone notification. Online payments are handled in
// /api/payment/create instead.
import { insertRegistration } from '../../lib/db';
import { sendTelegram, formatNewRegistration } from '../../lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const reference =
      (body.reference && String(body.reference).slice(0, 100)) || `SPL-${Date.now()}`;
    const method = body.paymentMethod || 'cash';

    await insertRegistration({
      reference,
      parent: body.parent || null,
      kids: body.kids || null,
      giveaway: body.giveaway || null,
      num_kids: body.numKids != null ? Number(body.numKids) : null,
      amount: body.amount != null ? Number(body.amount) : null,
      payment_method: method,
      lang: body.lang === 'ar' ? 'ar' : 'en',
      invoice_id: null,
      payment_status: 'unpaid',
    });

    await sendTelegram(
      formatNewRegistration({
        ...body,
        reference,
        statusLabel: method === 'instalments' ? 'Instalment plan' : 'Cash at reception',
      })
    );

    return Response.json({ ok: true, reference });
  } catch (e) {
    return Response.json(
      { ok: false, error: String(e && e.message ? e.message : e) },
      { status: 500 }
    );
  }
}
