// Shown after the parent returns from the MyFatoorah payment page.
export const dynamic = 'force-dynamic';

const STATES = {
  paid: {
    emoji: '✅',
    color: '#0f766e',
    title: 'Payment successful',
    msg: 'Thank you! Your child’s registration is confirmed. A receipt has been sent by MyFatoorah.',
  },
  pending: {
    emoji: '⏳',
    color: '#b45309',
    title: 'Payment pending',
    msg: 'Your payment is still being processed. If it was completed, you’ll be confirmed shortly.',
  },
  failed: {
    emoji: '⚠️',
    color: '#b91c1c',
    title: 'Payment not completed',
    msg: 'The payment did not go through. No charge was made — please try again.',
  },
  error: {
    emoji: '⚠️',
    color: '#b91c1c',
    title: 'Something went wrong',
    msg: 'We couldn’t confirm the payment. If you were charged, please contact us.',
  },
};

export default function PaymentResult({ searchParams }) {
  const s = STATES[searchParams?.status] || STATES.error;
  const ref = searchParams?.ref;
  const amount = searchParams?.amount;

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#e9f6f3',
        padding: '24px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '22px',
          padding: '40px 32px',
          maxWidth: '440px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(12,59,57,0.12)',
        }}
      >
        <div style={{ fontSize: '52px', lineHeight: 1 }}>{s.emoji}</div>
        <h1 style={{ margin: '18px 0 8px', color: s.color, fontSize: '26px', fontWeight: 800 }}>
          {s.title}
        </h1>
        <p style={{ margin: 0, color: '#4b6a68', fontSize: '16px', lineHeight: 1.55 }}>{s.msg}</p>

        {(ref || amount) && (
          <div
            style={{
              margin: '22px 0 4px',
              padding: '14px 16px',
              background: '#f6fafd',
              border: '1px solid #e2eff8',
              borderRadius: '14px',
              color: '#0c3b39',
              fontSize: '14px',
            }}
          >
            {amount && (
              <div>
                Amount: <strong>{amount} KWD</strong>
              </div>
            )}
            {ref && (
              <div>
                Reference: <strong>{ref}</strong>
              </div>
            )}
          </div>
        )}

        <a
          href="/"
          style={{
            display: 'inline-block',
            marginTop: '26px',
            background: 'linear-gradient(135deg,#14a89a,#0f766e)',
            color: '#fff',
            textDecoration: 'none',
            fontWeight: 700,
            padding: '13px 26px',
            borderRadius: '999px',
          }}
        >
          Back to Aqua Kids Academy
        </a>
      </div>
    </main>
  );
}
