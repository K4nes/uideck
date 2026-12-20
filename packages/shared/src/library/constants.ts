export const PRICING_TIERS = ["free", "freemium", "paid"] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];

export const PRICING_TIER_LABELS: Record<PricingTier, string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
};

export const DEFAULT_TECH_STACK_TAGS = [
  "Tailwind",
  "Motion",
  "GSAP",
  "WebGL",
  "Radix",
] as const;

export const DEFAULT_CATEGORY_TAGS = [
  "Landing Pages",
  "Animations",
  "Backgrounds",
  "Forms",
  "Dashboards",
] as const;

export const ENRICHMENT_STATUSES = ["pending", "ready", "failed"] as const;

export type EnrichmentStatus = (typeof ENRICHMENT_STATUSES)[number];

export const USER_EDITABLE_LIBRARY_FIELDS = [
  "name",
  "url",
  "pricing",
  "stack",
  "categories",
  "personalNote",
] as const;

export type UserEditableLibraryField =
  (typeof USER_EDITABLE_LIBRARY_FIELDS)[number];

export const VAULT_VISIBLE_CATEGORY_LIMIT = 6;
