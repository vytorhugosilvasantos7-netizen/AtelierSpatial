import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

const script = `
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local cutoff = now - window
redis.call("ZREMRANGEBYSCORE", KEYS[1], "-inf", cutoff)
local count = redis.call("ZCARD", KEYS[1])
if count >= tonumber(ARGV[3]) then
  local first = redis.call("ZRANGE", KEYS[1], 0, 0, "WITHSCORES")
  return {0, math.max(1, tonumber(first[2]) + window - now)}
end
redis.call("ZADD", KEYS[1], now, ARGV[4])
redis.call("PEXPIRE", KEYS[1], window)
return {1, 0}
`;

export class RateLimitError extends Error {
  constructor(public readonly kind: "configuration" | "unavailable" | "client", public readonly retryAfterSeconds = 0) {
    super(`Search rate limiter error: ${kind}`);
  }
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",", 1)[0]?.trim();
  if (!ip || !isIP(ip)) throw new RateLimitError("client");
  return ip;
}

export function getRedisEndpoint(value: string): URL {
  let endpoint: URL;
  try { endpoint = new URL(value); } catch { throw new RateLimitError("configuration"); }
  if (endpoint.protocol !== "https:" || !endpoint.hostname.endsWith(".upstash.io") ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
      (endpoint.pathname !== "/" && endpoint.pathname !== "")) {
    throw new RateLimitError("configuration");
  }
  return endpoint;
}

export async function enforceSearchRateLimit(
  request: Request,
  configuration: { url?: string; token?: string },
  fetcher: typeof fetch = fetch,
  now = Date.now(),
  options: { scope?: string; max?: number } = {},
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const url = configuration.url?.trim();
  const token = configuration.token?.trim();
  if (!url || !token) throw new RateLimitError("configuration");
  const endpoint = getRedisEndpoint(url);
  const ip = getClientIp(request);
  const key = `${options.scope ?? "engineer-search"}:${createHmac("sha256", token).update(ip).digest("hex")}`;

  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", script, 1, key, now, WINDOW_MS, options.max ?? MAX_REQUESTS, randomUUID()]),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch { throw new RateLimitError("unavailable"); }
  if (!response.ok) throw new RateLimitError("unavailable");

  let payload: unknown;
  try { payload = await response.json(); } catch { throw new RateLimitError("unavailable"); }
  if (!payload || typeof payload !== "object" || !("result" in payload)) throw new RateLimitError("unavailable");
  const result = (payload as { result: unknown }).result;
  if (!Array.isArray(result) || result.length !== 2 ||
      (result[0] !== 0 && result[0] !== 1) ||
      typeof result[1] !== "number" || !Number.isFinite(result[1]) || result[1] < 0) {
    throw new RateLimitError("unavailable");
  }

  return { allowed: result[0] === 1, retryAfterSeconds: result[0] === 0 ? Math.max(1, Math.ceil(result[1] / 1000)) : 0 };
}
