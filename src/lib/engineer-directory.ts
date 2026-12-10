export const specialties = ["civil", "structural", "electrical", "hydraulic"] as const;
export type Specialty = typeof specialties[number];

export type Attribution = { provider: string; uri: string | null };
export type Engineer = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  internationalPhone: string | null;
  website: string | null;
  mapsUrl: string | null;
  attributions: Attribution[];
  matchedSpecialties: Specialty[];
};

export type EngineerSearchRequest = { location: string; specialties: Specialty[] };

export function isEngineer(value: unknown): value is Engineer {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const optional = (entry: unknown) => entry === null || typeof entry === "string";
  return typeof item.id === "string" && typeof item.name === "string" &&
    optional(item.address) && optional(item.phone) && optional(item.internationalPhone) &&
    optional(item.website) && optional(item.mapsUrl) &&
    Array.isArray(item.matchedSpecialties) && item.matchedSpecialties.every((entry: unknown) => typeof entry === "string" && specialties.includes(entry as Specialty)) &&
    Array.isArray(item.attributions) && item.attributions.every((entry: unknown) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
      const attribution = entry as Record<string, unknown>;
      return typeof attribution.provider === "string" && optional(attribution.uri);
    });
}
