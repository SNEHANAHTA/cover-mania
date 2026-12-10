// "12 MG Road, Near Park, Mumbai, Maharashtra - 400001" (line 2 only when there is one)
export const formatAddressLine = (address) =>
  `${address.line1}${address.line2 ? `, ${address.line2}` : ''}, ${address.city}, ${address.state} - ${address.pincode}`;

// The filled-in parts joined by commas: the text the map searches for
export const addressSearchText = (address) =>
  [address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(', ');
