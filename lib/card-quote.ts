export const cardModels = ["basic", "premium", "vip", "executive", "team"] as const;
export const cardMaterials = ["aluminium", "titanium", "wood", "other"] as const;
export const cardOptions = ["branding", "profiles", "qr", "sleeve", "leatherSleeve", "shieldSleeve", "flapSleeve", "presentationBox", "samples", "training", "maintenance"] as const;
export const platformOptions = ["training", "maintenance"] as const;
export const requestTypes = ["personal", "organisation", "tender"] as const;
export const deployments = ["hosted", "onPremise", "undecided"] as const;
export const managementSolutions = ["senou", "custom"] as const;
export const contactAction = "contact_form";
export const quoteAction = "card_quote";
export const quoteEmail = "contact@senousolutions.com";

export function isChoice<T extends string>(choices: readonly T[], value: unknown): value is T {
  return choices.some((choice) => choice === value);
}
