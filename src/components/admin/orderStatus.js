// Statuses an admin can move an order through, in workflow order
export const ORDER_STATUSES = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const STATUS_TONES = new Map([
  ['Processing', 'accent'],
  ['Shipped', 'primary'],
  ['Out for Delivery', 'primary'],
  ['Delivered', 'green'],
  ['Cancelled', 'secondary'],
]);

// Order status -> StatusBadge tone; anything unexpected gets the neutral light tone
export const statusTone = (status) => STATUS_TONES.get(status) ?? 'light';
