export const cardModels = ["basic", "premium", "vip", "undecided", "management-only"] as const;
export const cardMaterials = ["aluminium", "titanium", "wood", "other"] as const;
export const cardOptions = ["branding", "profiles", "qr", "management", "maintenance"] as const;
export const managementSolutions = ["senou", "custom"] as const;
export const quoteAction = "card_quote";
export const quoteEmail = "contact@senousolutions.com";

export function isChoice<T extends string>(choices: readonly T[], value: unknown): value is T {
  return choices.some((choice) => choice === value);
}
