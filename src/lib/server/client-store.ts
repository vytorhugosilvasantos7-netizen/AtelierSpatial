import { randomUUID, timingSafeEqual, createHash } from "node:crypto";
import { isClientRecord, type ClientInput, type ClientRecord } from "../client-record";
import { getRedisEndpoint, RateLimitError } from "./rate-limit";

const HASH_KEY = "atelier:clients";

export class ClientStoreError extends Error {
  constructor(public readonly kind: "configuration" | "unavailable") {
    super(`Client store error: ${kind}`);
  }
}

type Configuration = { url?: string; token?: string };

async function command(configuration: Configuration, args: (string | number)[], fetcher: typeof fetch): Promise<unknown> {
  const url = configuration.url?.trim();
  const token = configuration.token?.trim();
  if (!url || !token) throw new ClientStoreError("configuration");
  let endpoint: URL;
  try { endpoint = getRedisEndpoint(url); } catch (cause) {
    if (cause instanceof RateLimitError) throw new ClientStoreError("configuration");
    throw cause;
  }
  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch { throw new ClientStoreError("unavailable"); }
  if (!response.ok) throw new ClientStoreError("unavailable");
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new ClientStoreError("unavailable"); }
  if (!payload || typeof payload !== "object" || !("result" in payload)) throw new ClientStoreError("unavailable");
  return (payload as { result: unknown }).result;
}

export async function saveClient(input: ClientInput, configuration: Configuration, fetcher: typeof fetch = fetch, now = new Date()): Promise<ClientRecord> {
  const record: ClientRecord = { ...input, id: randomUUID(), createdAt: now.toISOString() };
  await command(configuration, ["HSET", HASH_KEY, record.id, JSON.stringify(record)], fetcher);
  return record;
}

export async function listClients(configuration: Configuration, fetcher: typeof fetch = fetch): Promise<ClientRecord[]> {
  const result = await command(configuration, ["HVALS", HASH_KEY], fetcher);
  if (!Array.isArray(result)) throw new ClientStoreError("unavailable");
  const records: ClientRecord[] = [];
  for (const entry of result) {
    if (typeof entry !== "string") continue;
    try {
      const parsed: unknown = JSON.parse(entry);
      if (isClientRecord(parsed)) records.push(parsed);
    } catch { /* ignore corrupted entries */ }
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteClient(id: string, configuration: Configuration, fetcher: typeof fetch = fetch): Promise<boolean> {
  const result = await command(configuration, ["HDEL", HASH_KEY, id], fetcher);
  return result === 1;
}

export function isAdminAuthorized(request: Request, password: string | undefined): boolean {
  const expected = password?.trim();
  const header = request.headers.get("authorization") ?? "";
  if (!expected || !header.startsWith("Bearer ")) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header.slice(7)), digest(expected));
}
