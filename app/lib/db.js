// Tiny Supabase (PostgREST) helper — server-side only.
// Uses the SECRET service key, which bypasses row-level security. Never import
// this into a client component. If the env vars aren't set, every function
// no-ops gracefully so the rest of the site keeps working.
const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
const TABLE = 'registrations';

export function dbReady() {
  return Boolean(URL && KEY);
}

function headers(extra = {}) {
  return {
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function insertRegistration(row) {
  if (!dbReady()) return null;
  try {
    const res = await fetch(`${URL}/rest/v1/${TABLE}`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=representation' }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      console.error('[db] insert failed', res.status, await res.text().catch(() => ''));
      return null;
    }
    const data = await res.json().catch(() => null);
    return Array.isArray(data) ? data[0] : data;
  } catch (e) {
    console.error('[db] insert error', e);
    return null;
  }
}

export async function updatePaymentStatus({ invoiceId, reference, status }) {
  if (!dbReady()) return null;
  const patch = { payment_status: status };
  if (status === 'paid') patch.paid_at = new Date().toISOString();

  let filter = '';
  if (invoiceId) filter = `invoice_id=eq.${encodeURIComponent(String(invoiceId))}`;
  else if (reference) filter = `reference=eq.${encodeURIComponent(reference)}`;
  else return null;

  try {
    const res = await fetch(`${URL}/rest/v1/${TABLE}?${filter}`, {
      method: 'PATCH',
      headers: headers({ Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      console.error('[db] update failed', res.status, await res.text().catch(() => ''));
      return null;
    }
    return res.json().catch(() => null);
  } catch (e) {
    console.error('[db] update error', e);
    return null;
  }
}

export async function listRegistrations() {
  if (!dbReady()) return null; // null = "not configured" (distinct from empty list)
  try {
    const res = await fetch(
      `${URL}/rest/v1/${TABLE}?select=*&order=created_at.desc`,
      { headers: headers(), cache: 'no-store' }
    );
    if (!res.ok) return [];
    return res.json().catch(() => []);
  } catch (e) {
    console.error('[db] list error', e);
    return [];
  }
}
