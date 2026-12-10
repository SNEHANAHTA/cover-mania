// Product SKUs run CM0001, CM0001-1, CM0001-2, … A new product gets the number after the highest
// one in use, so deleting the newest product frees its SKU for the next one; numbers below the
// highest that aren't used are left alone. SKUs in any other form (e.g. CM0001-62-2) are allowed
// but don't count. Shared by the admin form and the server.

export const SKU_BASE = 'CM0001';
const SKU_PATTERN = /^CM0001(?:-(\d+))?$/i;

// CM0001 -> 0, CM0001-12 -> 12, anything else -> null
export const skuNumber = (sku) => {
  const match = String(sku ?? '').trim().match(SKU_PATTERN);
  return match ? Number(match[1] ?? 0) : null;
};

export const nextSku = (skus) => {
  const numbers = skus.map(skuNumber).filter((n) => n !== null);
  return numbers.length ? `${SKU_BASE}-${Math.max(...numbers) + 1}` : SKU_BASE;
};

// Compare SKUs the way the database does (case and outer spaces don't matter)
export const skuKey = (sku) => String(sku ?? '').trim().toLowerCase();
