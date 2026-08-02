// Owner dashboard — lists every registration and its payment status.
// Protected by middleware.js (HTTP Basic Auth via ADMIN_PASSWORD).
import { listRegistrations } from '../lib/db';

export const dynamic = 'force-dynamic';

const C = {
  bg: '#eef4f3',
  card: '#ffffff',
  ink: '#0c3b39',
  sub: '#5a7a78',
  line: '#e2eff0',
  teal: '#0f766e',
};

function money(n) {
  if (n == null || n === '') return '—';
  return `${Number(n).toLocaleString('en-US')} KWD`;
}
function when(s) {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString('en-GB', {
      timeZone: 'Asia/Kuwait',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(s);
  }
}
const STATUS_STYLE = {
  paid: { bg: '#dcfce7', fg: '#166534', label: 'Paid' },
  pending: { bg: '#fef3c7', fg: '#92400e', label: 'Pending' },
  failed: { bg: '#fee2e2', fg: '#991b1b', label: 'Failed' },
};

function Badge({ status }) {
  const st = STATUS_STYLE[status] || { bg: '#e5e7eb', fg: '#374151', label: status || '—' };
  return (
    <span
      style={{
        background: st.bg,
        color: st.fg,
        fontWeight: 700,
        fontSize: '12px',
        padding: '3px 10px',
        borderRadius: '999px',
        whiteSpace: 'nowrap',
      }}
    >
      {st.label}
    </span>
  );
}

function Stat({ label, value }) {
  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.line}`,
        borderRadius: '14px',
        padding: '16px 18px',
        minWidth: '150px',
      }}
    >
      <div style={{ color: C.sub, fontSize: '13px', fontWeight: 600 }}>{label}</div>
      <div style={{ color: C.ink, fontSize: '26px', fontWeight: 800, marginTop: '2px' }}>{value}</div>
    </div>
  );
}

export default async function AdminPage() {
  const rows = await listRegistrations();

  const wrap = (children) => (
    <main
      style={{
        minHeight: '100vh',
        background: C.bg,
        padding: '28px 20px 60px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        color: C.ink,
      }}
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 4px' }}>
          Aqua Kids — Registrations
        </h1>
        <p style={{ color: C.sub, margin: '0 0 22px' }}>Owner dashboard</p>
        {children}
      </div>
    </main>
  );

  if (rows === null) {
    return wrap(
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.line}`,
          borderRadius: '14px',
          padding: '22px',
        }}
      >
        <strong>Database not connected yet.</strong>
        <p style={{ color: C.sub, marginTop: '8px' }}>
          Set <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_KEY</code> in your
          environment variables and redeploy.
        </p>
      </div>
    );
  }

  const paid = rows.filter((r) => r.payment_status === 'paid');
  const revenue = paid.reduce((a, r) => a + (Number(r.amount) || 0), 0);

  return wrap(
    <>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <Stat label="Total signups" value={rows.length} />
        <Stat label="Paid" value={paid.length} />
        <Stat label="Revenue (paid)" value={money(revenue)} />
      </div>

      <div
        style={{
          background: C.card,
          border: `1px solid ${C.line}`,
          borderRadius: '16px',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f6fafb', color: C.sub, textAlign: 'left' }}>
                {['Date', 'Parent', 'Phone', 'Children', 'Amount', 'Method', 'Status'].map((h) => (
                  <th key={h} style={{ padding: '12px 14px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: C.sub }}>
                    No registrations yet.
                  </td>
                </tr>
              )}
              {rows.map((r) => {
                const p = r.parent || {};
                const kids = Array.isArray(r.kids) ? r.kids : [];
                const kidText =
                  kids.length === 0
                    ? `${r.num_kids || 0} child(ren)`
                    : kids
                        .map((k) => (k.name ? `${k.name}${k.age ? ` (${k.age})` : ''}` : 'child'))
                        .join(', ');
                return (
                  <tr key={r.id} style={{ borderTop: `1px solid ${C.line}` }}>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: C.sub }}>
                      {when(r.created_at)}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700 }}>{p.name || '—'}</div>
                      <div style={{ color: C.sub, fontSize: '12px' }}>{p.email || ''}</div>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>{p.phone || '—'}</td>
                    <td style={{ padding: '12px 14px', maxWidth: '260px' }}>{kidText}</td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontWeight: 700 }}>
                      {money(r.amount)}
                    </td>
                    <td style={{ padding: '12px 14px', textTransform: 'capitalize' }}>
                      {r.payment_method || '—'}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <Badge status={r.payment_status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
