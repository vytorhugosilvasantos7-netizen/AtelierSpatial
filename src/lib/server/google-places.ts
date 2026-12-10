import { specialties, type Attribution, type Engineer, type EngineerSearchRequest, type Specialty } from "../engineer-directory";

type ProviderFailure = "configuration" | "quota" | "upstream";

export class PlacesError extends Error {
  constructor(public readonly kind: ProviderFailure) {
    super(`Places provider error: ${kind}`);
  }
}

const queries: Record<Specialty, string> = {
  civil: "engenheiro civil",
  structural: "engenheiro estrutural",
  electrical: "engenheiro eletricista",
  hydraulic: "engenheiro hidráulico sanitário",
};

export function parseSearchRequest(value: unknown): EngineerSearchRequest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.location !== "string") return null;
  const location = input.location.trim();
  if (location.length < 2 || location.length > 100 || !/^[\p{L}\p{M}\p{N} ,.'’\-/]+$/u.test(location)) return null;
  if (!Array.isArray(input.specialties) || input.specialties.length < 1 || input.specialties.length > specialties.length) return null;
  if (!input.specialties.every((item: unknown) => typeof item === "string" && specialties.includes(item as Specialty))) return null;
  const requested = input.specialties as Specialty[];
  if (new Set(requested).size !== requested.length) return null;
  return { location, specialties: requested };
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function safeUrl(value: unknown): string | null {
  const raw = optionalString(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch { return null; }
}

function parseAttributions(value: unknown): Attribution[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new PlacesError("upstream");
  return value.map(item => {
    const record = object(item);
    const provider = optionalString(record?.provider);
    if (!provider) throw new PlacesError("upstream");
    return { provider, uri: safeUrl(record?.providerUri) };
  });
}

function parsePlaces(value: unknown, specialty: Specialty): Engineer[] {
  const result = object(value);
  if (!result) throw new PlacesError("upstream");
  if (result.error !== undefined) throw new PlacesError("upstream");
  if (result.places === undefined) return [];
  if (!Array.isArray(result.places)) throw new PlacesError("upstream");
  return result.places.flatMap(item => {
    const place = object(item);
    if (!place) throw new PlacesError("upstream");
    if (place.businessStatus === "CLOSED_PERMANENTLY") return [];
    const id = optionalString(place.id);
    const name = optionalString(object(place.displayName)?.text);
    if (!id || !name) throw new PlacesError("upstream");
    return [{
      id, name,
      address: optionalString(place.formattedAddress),
      phone: optionalString(place.nationalPhoneNumber),
      internationalPhone: optionalString(place.internationalPhoneNumber),
      website: safeUrl(place.websiteUri),
      mapsUrl: safeUrl(place.googleMapsUri),
      attributions: parseAttributions(place.attributions),
      matchedSpecialties: [specialty],
    }];
  });
}

export async function searchGooglePlaces(input: EngineerSearchRequest, apiKey: string, fetcher: typeof fetch = fetch, signal?: AbortSignal): Promise<Engineer[]> {
  if (!apiKey.trim()) throw new PlacesError("configuration");
  const searches = input.specialties.map(async specialty => {
    let response: Response;
    try {
      response = await fetcher("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus,places.attributions",
        },
        body: JSON.stringify({ textQuery: `${queries[specialty]} em ${input.location}`, languageCode: "pt-BR", regionCode: "BR", pageSize: 5 }),
        cache: "no-store",
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
      });
    } catch { throw new PlacesError("upstream"); }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new PlacesError("configuration");
      if (response.status === 429) throw new PlacesError("quota");
      throw new PlacesError("upstream");
    }
    let data: unknown;
    try { data = await response.json(); } catch { throw new PlacesError("upstream"); }
    return parsePlaces(data, specialty);
  });

  const groups = await Promise.all(searches);
  const merged = new Map<string, Engineer>();
  for (const result of groups.flat()) {
    const existing = merged.get(result.id);
    if (existing) {
      for (const specialty of result.matchedSpecialties) {
        if (!existing.matchedSpecialties.includes(specialty)) existing.matchedSpecialties.push(specialty);
      }
    } else merged.set(result.id, result);
  }
  return [...merged.values()];
}
