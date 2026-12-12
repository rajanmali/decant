import type { components } from "./api-types";

export type Family = components["schemas"]["OwnPerfumeIn"]["wheel_family"];

// The wheel's families in ring order, grouped as on the wheel. A test compares them with the API.
export const FAMILY_GROUPS: Record<string, Family[]> = {
  Floral: ["Floral", "Soft Floral", "Floral Amber"],
  Ambery: ["Soft Amber", "Amber", "Woody Amber"],
  Woody: ["Woods", "Mossy Woods", "Dry Woods"],
  Fresh: ["Aromatic", "Citrus", "Water", "Green", "Fruity"],
};
