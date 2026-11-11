export const DEFAULT_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR = 369;
export const MAX_ARPAN_ITEM_QUANTITY = 20;

export type BasicArpanPricingConfig = {
  basicArpanExtraUnitPrice: number;
  maxItemQuantity: number;
  currency: "INR";
};

export function readBasicArpanExtraUnitPrice(
  rawValue = process.env.PUJA_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR,
) {
  if (rawValue === undefined || rawValue.trim() === "") {
    return DEFAULT_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR;
  }
  if (!/^\d{1,7}$/.test(rawValue)) {
    throw new Error("PUJA_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR must be a whole rupee amount from 0 to 9999999.");
  }
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < 0 || value > 9_999_999) {
    throw new Error("PUJA_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR must be a whole rupee amount from 0 to 9999999.");
  }
  return value;
}

export function getBasicArpanPricingConfig(): BasicArpanPricingConfig {
  return {
    basicArpanExtraUnitPrice: readBasicArpanExtraUnitPrice(),
    maxItemQuantity: MAX_ARPAN_ITEM_QUANTITY,
    currency: "INR",
  };
}
