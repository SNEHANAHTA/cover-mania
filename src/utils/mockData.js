export const phoneBrands = [
  "Apple", "Samsung", "OnePlus", "Xiaomi", "Realme", "Vivo", "Oppo", "Google", "Motorola"
];

export const phoneModels = {
  Apple: ["iPhone 13", "iPhone 14", "iPhone 14 Pro", "iPhone 15", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16"],
  Samsung: ["Galaxy S22", "Galaxy S23", "Galaxy S23 Ultra", "Galaxy S24", "Galaxy S24 Ultra", "Galaxy Z Flip 5"],
  OnePlus: ["OnePlus 11", "OnePlus 12", "OnePlus Nord 3", "OnePlus Nord CE 3"],
  Google: ["Pixel 7", "Pixel 7 Pro", "Pixel 8", "Pixel 8 Pro"],
  Vivo: ["Vivo V27", "Vivo V29", "Vivo X90", "Vivo X100"],
  Oppo: ["Oppo Reno 10", "Oppo Reno 11", "Oppo Find X6"],
  Xiaomi: ["Xiaomi 13", "Xiaomi 14", "Redmi Note 12", "Poco F5"],
  Realme: ["Realme 11 Pro", "Realme 12 Pro", "Realme GT 3"],
  Motorola: ["Edge 40", "Edge 50 Pro", "Moto G84"]
};

export const coverTypes = ["Glass Cover", "Hard Cover", "Soft Cover"];

export const COVER_PRICES = {
  "Glass Cover": 399,
  "Hard Cover": 299,
  "Soft Cover": 299,
};

export const SHIPPING_FEE = 99;
export const FREE_SHIPPING_THRESHOLD = 598;

export const coupons = [
  { code: "WELCOME10", type: "percent", value: 10, minOrder: 0, label: "10% off on your order" },
  { code: "FLAT50", type: "flat", value: 50, minOrder: 499, label: "₹50 off on orders above ₹499" },
  { code: "COVER20", type: "percent", value: 20, minOrder: 999, label: "20% off on orders above ₹999" },
];
