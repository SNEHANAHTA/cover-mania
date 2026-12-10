// Small formatting helpers shared by the product card, Shop and Home.

// 399 -> "₹399"  (marketing copy, filter chips)
export const formatRupees = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`;

// 698 -> "₹698.00"  (cart, checkout, orders and admin totals)
export const formatPrice = (amount) => `₹${Number(amount).toFixed(2)}`;

// "₹299.00 - ₹399.00" -> ["₹299", "₹399"];  "₹399.00" -> ["₹399"]
export const priceParts = (label) =>
  String(label || '').replace(/\.00(?!\d)/g, '').split(/\s+[-–]\s+/).filter(Boolean);

// Product "₹299.00 - ₹399.00" -> 299 (Infinity when there's no price, so it sorts last)
export const startingPrice = (product) => {
  const match = String(product.priceRange ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : Infinity;
};

// Product discount "-40%" -> 40
export const discountPercent = (product) => parseInt(String(product.discount ?? '').replace(/\D/g, ''), 10) || 0;

// "-40%" -> "40% off" (anything else is shown as it is)
export const discountLabel = (discount) => {
  const match = /^-?\s*(\d+(?:\.\d+)?)\s*%$/.exec(String(discount).trim());
  return match ? `${match[1]}% off` : discount;
};

// (3, 'design') -> "3 designs"
export const pluralize = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;
