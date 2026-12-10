import nodemailer from 'nodemailer';

// Optional email. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM in backend/.env to send;
// ADMIN_ALERT_EMAIL gets a note for every paid order. Without SMTP_HOST, emails are only logged.

// Read lazily: .env is loaded by db.js, which may be evaluated after this module
const env = (name) => process.env[name] || '';

let transport;
const getTransport = () => {
  if (transport === undefined) {
    transport = env('SMTP_HOST')
      ? nodemailer.createTransport({
        host: env('SMTP_HOST'),
        port: Number(env('SMTP_PORT')) || 587,
        secure: Number(env('SMTP_PORT')) === 465,
        auth: env('SMTP_USER') ? { user: env('SMTP_USER'), pass: env('SMTP_PASS') } : undefined,
      })
      : null;
  }
  return transport;
};

const siteUrl = () => (env('PUBLIC_SITE_URL') || 'http://localhost:5173').replace(/\/$/, '');

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Never throws: a mail problem must not break an order or a status change
export const sendMail = async ({ to, subject, text, html }) => {
  if (!to) return;
  const mail = getTransport();
  if (!mail) {
    console.log(`[mail not sent: SMTP not set up] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await mail.sendMail({ from: env('MAIL_FROM') || env('SMTP_USER'), to, subject, text, html });
  } catch (err) {
    console.error(`[mail failed] to=${to} subject="${subject}": ${err.message}`);
  }
};

const itemLines = (items) => items.map((i) =>
  `${i.quantity} x ${i.title} (${[i.brand, i.model].filter(Boolean).join(' ')}, ${i.coverType})`);

export const sendNewOrderAlert = (order, items) => {
  if (!env('ADMIN_ALERT_EMAIL')) return Promise.resolve();
  const lines = itemLines(items);
  const text = [
    `New paid order ${order.order_number}: ₹${Number(order.total).toFixed(2)}`,
    `${order.ship_name}, ${order.ship_city} ${order.ship_pincode}`,
    '',
    ...lines,
    '',
    `${siteUrl()}/admin/orders/${order.id}`,
  ].join('\n');
  return sendMail({
    to: env('ADMIN_ALERT_EMAIL'),
    subject: `New order ${order.order_number} – ₹${Number(order.total).toFixed(2)}`,
    text,
    html: `<p><strong>New paid order ${escapeHtml(order.order_number)}</strong>: ₹${Number(order.total).toFixed(2)}</p>
      <p>${escapeHtml(order.ship_name)}, ${escapeHtml(order.ship_city)} ${escapeHtml(order.ship_pincode)}</p>
      <ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
      <p><a href="${siteUrl()}/admin/orders/${order.id}">Open in admin</a></p>`,
  });
};

const STATUS_TEXT = {
  Processing: 'is being prepared',
  Shipped: 'has been shipped',
  'Out for Delivery': 'is out for delivery',
  Delivered: 'has been delivered',
  Cancelled: 'has been cancelled',
};

export const sendStatusUpdate = (order, email, name) => {
  const tracking = order.tracking_number
    ? `Courier: ${order.courier || '—'}, tracking number: ${order.tracking_number}${order.tracking_url ? ` (${order.tracking_url})` : ''}`
    : '';
  const headline = `Your CoverMania order ${order.order_number} ${STATUS_TEXT[order.status] || `is now ${order.status}`}.`;
  return sendMail({
    to: email,
    subject: `Order ${order.order_number}: ${order.status}`,
    text: [`Hi ${name || 'there'},`, '', headline, tracking, '', `Track it here: ${siteUrl()}/account`].filter((l) => l !== null).join('\n'),
    html: `<p>Hi ${escapeHtml(name || 'there')},</p><p>${escapeHtml(headline)}</p>
      ${tracking ? `<p>${escapeHtml(tracking)}</p>` : ''}
      <p><a href="${siteUrl()}/account">See your orders</a></p>`,
  });
};
