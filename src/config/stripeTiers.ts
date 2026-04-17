/**
 * Stripe Product & Price ID mapping for all platform tiers.
 * 
 * Each tier maps to a Stripe product with a monthly recurring price.
 * Enterprise uses a $0 placeholder price — actual pricing is custom/contact sales.
 * 
 * To add future a la carte add-ons, create new entries in STRIPE_ADDONS below.
 */

export const STRIPE_TIERS = {
  starter: {
    product_id: "prod_TnYQCqw3068vAR",
    price_id: "price_1SpxJHRub3mNG8BOiUrVM36g",
    name: "Starter",
    amount: 9900, // $99.00
  },
  foundation: {
    product_id: "prod_TnYLWpuj8anZkg",
    price_id: "price_1SqQBXRub3mNG8BOnMG4tK9H", // Default price (duplicate to be archived)
    name: "Foundation",
    amount: 19900, // $199.00
  },
  essential: {
    product_id: "prod_U5rK6lV4lxsW4W",
    price_id: "price_1T7fc7Rub3mNG8BOHmMZgkRn",
    name: "Essential",
    amount: 29900, // $299.00
  },
  growth: {
    product_id: "prod_U5rLxpDRLtacWP",
    price_id: "price_1T7fccRub3mNG8BOWAqz8D8N",
    name: "Growth",
    amount: 49900, // $499.00
  },
  pro: {
    product_id: "prod_U5rLmZaBcSImTj",
    price_id: "price_1T7fcwRub3mNG8BOKBUnKk52",
    name: "Pro",
    amount: 99900, // $999.00
  },
  enterprise: {
    product_id: "prod_U5rMRpyx8XIWLV",
    price_id: "price_1T7fdNRub3mNG8BOjnnMg7N5",
    name: "Enterprise",
    amount: 0, // Custom pricing — contact sales
  },
} as const;

export type StripeTierKey = keyof typeof STRIPE_TIERS;
export type StripeTier = typeof STRIPE_TIERS[StripeTierKey];

/** Lookup a tier by Stripe product ID (used in check-subscription) */
export const getTierByProductId = (productId: string): StripeTierKey | undefined => {
  return (Object.keys(STRIPE_TIERS) as StripeTierKey[]).find(
    key => STRIPE_TIERS[key].product_id === productId
  );
};

/** Lookup a tier by Stripe price ID */
export const getTierByPriceId = (priceId: string): StripeTierKey | undefined => {
  return (Object.keys(STRIPE_TIERS) as StripeTierKey[]).find(
    key => STRIPE_TIERS[key].price_id === priceId
  );
};

/**
 * Future a la carte add-on products.
 * Add entries here as you create upsell products in Stripe.
 * 
 * Example:
 * export const STRIPE_ADDONS = {
 *   extra_phone_line: {
 *     product_id: "prod_xxx",
 *     price_id: "price_xxx",
 *     name: "Extra Phone Line",
 *     amount: 2900, // $29.00/mo
 *     type: "recurring" as const,
 *   },
 *   premium_voice_pack: {
 *     product_id: "prod_yyy",
 *     price_id: "price_yyy",
 *     name: "Premium Voice Pack",
 *     amount: 4900, // $49.00 one-time
 *     type: "one_time" as const,
 *   },
 * } as const;
 */
export const STRIPE_ADDONS = {} as const;
