import { phoneLabel } from './shopFilters';
import { parseUnitPrice } from '../store/cartSlice';

// Helpers for the admin order pages: dates, the phone an item is for, search and filters, CSV export.

const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric' };
export const formatOrderDate = (date) => new Date(date).toLocaleDateString('en-IN', DATE_OPTIONS);
export const formatOrderDateTime = (date) =>
  new Date(date).toLocaleString('en-IN', { ...DATE_OPTIONS, hour: 'numeric', minute: '2-digit' });

// "Apple iPhone 15", or '' for old items saved without a phone
export const itemPhone = (item) => (item.model ? phoneLabel(item.brand || '', item.model) : item.brand || '');

export const itemUnitPrice = (item) => parseUnitPrice(item.priceRange);

export const shippingAddress = (order) =>
  [order.ship_line1, order.ship_line2, `${order.ship_city}, ${order.ship_state} - ${order.ship_pincode}`].filter(Boolean);

// The day an order was placed, as "YYYY-MM-DD" in local time (matches <input type="date">)
const dayOf = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const searchText = (order) => [
  order.order_number, order.customer_name, order.customer_email, order.ship_name, order.ship_phone,
  order.ship_city, order.ship_pincode, order.tracking_number, order.coupon_code,
  ...order.items.flatMap((i) => [i.title, i.model]),
].filter(Boolean).join(' ').toLowerCase();

// filters: { query, status ('' = any), from, to ('YYYY-MM-DD', inclusive) }
export const filterOrders = (orders, { query = '', status = '', from = '', to = '' }) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return orders.filter((order) => {
    if (status && order.status !== status) return false;
    const day = dayOf(order.created_at);
    if (from && day < from) return false;
    if (to && day > to) return false;
    if (!words.length) return true;
    const text = searchText(order);
    return words.every((w) => text.includes(w));
  });
};

// Orders still to be made: paid and not yet shipped
export const isToMake = (order) => order.status === 'Processing' && order.payment_status === 'paid';

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  // Leading = + - @ would run as a formula in Excel / Sheets
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

const CSV_COLUMNS = [
  'Order', 'Date', 'Status', 'Payment', 'Customer', 'Email', 'Ship to', 'Phone', 'Address', 'City', 'State', 'Pincode',
  'Design', 'Phone model', 'Cover type', 'Qty', 'Unit price', 'Order subtotal', 'Discount', 'Coupon', 'Shipping', 'Order total',
  'Courier', 'Tracking number',
];

// One row per item, with the order's details repeated on each
export const ordersToCsv = (orders) => {
  const rows = [CSV_COLUMNS];
  for (const o of orders) {
    const items = o.items.length ? o.items : [{}];
    for (const item of items) {
      rows.push([
        o.order_number, formatOrderDateTime(o.created_at), o.status, o.payment_status, o.customer_name, o.customer_email,
        o.ship_name, o.ship_phone, [o.ship_line1, o.ship_line2].filter(Boolean).join(', '), o.ship_city, o.ship_state, o.ship_pincode,
        item.title, itemPhone(item), item.coverType, item.quantity, item.priceRange ? itemUnitPrice(item).toFixed(2) : '',
        o.subtotal ?? '', o.discount ?? 0, o.coupon_code, o.shipping_fee, o.total, o.courier, o.tracking_number,
      ]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
};

export const downloadCsv = (filename, csv) => {
  // The BOM makes Excel read ₹ and other non-ASCII text as UTF-8
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// Couriers suggested in the order form (any name can be typed)
export const COURIERS = ['Delhivery', 'Blue Dart', 'DTDC', 'India Post', 'Ecom Express', 'Xpressbees', 'Shadowfax', 'Ekart', 'Shiprocket'];

// Report periods ("2026-12-01" = the day, week starting that Monday, or month)
const SHORT = { day: { day: 'numeric', month: 'short' }, week: { day: 'numeric', month: 'short' }, month: { month: 'short', year: '2-digit' } };
const LONG = { day: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }, month: { month: 'long', year: 'numeric' } };

const asDate = (period) => new Date(`${period}T00:00:00`);
export const periodLabel = (period, group, long = false) => {
  if (group === 'week') {
    const label = asDate(period).toLocaleDateString('en-IN', long ? { day: 'numeric', month: 'short', year: 'numeric' } : SHORT.week);
    return long ? `Week of ${label}` : label;
  }
  return asDate(period).toLocaleDateString('en-IN', long ? LONG[group] : SHORT[group]);
};
