// Telegram notification helper — server-side only.
// Sends you a message when a child is registered. No-ops gracefully if the
// TELEGRAM_* env vars aren't set.
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT = process.env.TELEGRAM_CHAT_ID;

export function notifyReady() {
  return Boolean(TOKEN && CHAT);
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendTelegram(text) {
  if (!notifyReady()) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) console.error('[notify] telegram error', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) {
    console.error('[notify] telegram failed', e);
    return false;
  }
}

// Builds a readable "new signup" message from the registration payload.
export function formatNewRegistration(p) {
  const parent = p.parent || {};
  const kids = Array.isArray(p.kids) ? p.kids : [];
  const lines = [];
  lines.push('🏊 <b>New registration</b>');
  lines.push(`👤 ${esc(parent.name || p.name || '—')}`);
  if (parent.phone || p.phone) lines.push(`📞 ${esc(parent.phone || p.phone)}`);
  if (parent.email || p.email) lines.push(`✉️ ${esc(parent.email || p.email)}`);

  const count = p.numKids || kids.length || 0;
  lines.push(`👶 <b>${esc(count)}</b> child${count === 1 ? '' : 'ren'}`);
  kids.slice(0, 6).forEach((k) => {
    const bits = [k.name || 'child'];
    if (k.age) bits.push(`${k.age}y`);
    if (k.gender) bits.push(esc(k.gender));
    if (k.level) bits.push(esc(k.level));
    lines.push(`   • ${esc(bits.join(', '))}`);
  });

  if (p.amount != null) lines.push(`💰 ${esc(p.amount)} KWD`);
  if (p.paymentMethod) lines.push(`💳 ${esc(p.paymentMethod)}`);
  if (p.statusLabel) lines.push(`📌 ${esc(p.statusLabel)}`);
  if (p.reference) lines.push(`🔖 ${esc(p.reference)}`);

  return lines.join('\n');
}
