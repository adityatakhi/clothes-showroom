export function priceInfo(product) {
  if (product.original_price === null || product.original_price === undefined || product.original_price === '') return null;
  const original = Number(product.original_price), discount = Number(product.discount_percent);
  if (!Number.isFinite(original) || original < 0 || !Number.isInteger(discount) || discount < 0 || discount > 100) return null;
  const cents = Math.round(original * 100);
  return { original: cents / 100, discount, sale: Math.round(cents * (100 - discount) / 100) / 100 };
}
export const inr = amount => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',minimumFractionDigits:amount%1?2:0,maximumFractionDigits:2}).format(amount);
