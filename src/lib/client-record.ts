export type ClientInput = {
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  notes: string | null;
  projectSummary: string | null;
};

export type ClientRecord = ClientInput & { id: string; createdAt: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[\d\s().-]{8,20}$/;
const controlCharacters = /[\u0000-\u0008\u000b-\u001f\u007f]/;

function text(value: unknown, max: number, multiline = false): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (trimmed.length > max || controlCharacters.test(trimmed) || (!multiline && /[\n\r]/.test(trimmed))) return undefined;
  return trimmed || null;
}

export function parseClientInput(value: unknown): ClientInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (body.consent !== true) return null;
  const name = text(body.name, 100);
  const email = text(body.email, 254);
  const phone = text(body.phone, 20);
  const location = text(body.location, 100);
  const notes = text(body.notes, 1000, true);
  const projectSummary = text(body.projectSummary, 1000, true);
  if (!name || name.length < 2 || !email || !emailPattern.test(email)) return null;
  if (phone === undefined || location === undefined || notes === undefined || projectSummary === undefined) return null;
  if (phone && !phonePattern.test(phone)) return null;
  return { name, email: email.toLowerCase(), phone, location, notes, projectSummary };
}

export function isClientRecord(value: unknown): value is ClientRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const optional = (entry: unknown) => entry === null || typeof entry === "string";
  return typeof item.id === "string" && typeof item.createdAt === "string" && typeof item.name === "string" &&
    typeof item.email === "string" && optional(item.phone) && optional(item.location) &&
    optional(item.notes) && optional(item.projectSummary);
}
