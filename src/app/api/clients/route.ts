import { parseClientInput } from "@/lib/client-record";
import { ClientStoreError, deleteClient, isAdminAuthorized, listClients, saveClient } from "@/lib/server/client-store";
import { enforceSearchRateLimit, RateLimitError } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
const redis = () => ({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
const storageMessage = "Armazenamento indisponível: configure UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN no servidor.";

async function guard(request: Request, scope: string, max: number): Promise<Response | null> {
  try {
    const limit = await enforceSearchRateLimit(request, redis(), fetch, Date.now(), { scope, max });
    if (!limit.allowed) return json({ error: `Muitas tentativas. Tente novamente em ${limit.retryAfterSeconds} segundos.` }, 429, { "Retry-After": String(limit.retryAfterSeconds) });
    return null;
  } catch (cause) {
    if (cause instanceof RateLimitError && cause.kind === "configuration") return json({ error: storageMessage }, 503);
    if (cause instanceof RateLimitError && cause.kind === "client") return json({ error: "Não foi possível identificar a origem da solicitação com segurança." }, 400);
    return json({ error: "O serviço de proteção está indisponível. Tente novamente em instantes." }, 503);
  }
}

async function admin(request: Request): Promise<Response | null> {
  if (!process.env.ADMIN_PASSWORD?.trim()) return json({ error: "Painel indisponível: configure ADMIN_PASSWORD no servidor." }, 503);
  const limited = await guard(request, "client-admin", 10);
  if (limited) return limited;
  return isAdminAuthorized(request, process.env.ADMIN_PASSWORD) ? null : json({ error: "Senha inválida." }, 401);
}

function storeError(cause: unknown) {
  if (cause instanceof ClientStoreError && cause.kind === "configuration") return json({ error: storageMessage }, 503);
  if (!(cause instanceof ClientStoreError)) console.error("Erro inesperado no cadastro de clientes.");
  return json({ error: "Não foi possível acessar o armazenamento. Tente novamente." }, 502);
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return json({ error: "Envie uma solicitação JSON válida." }, 415);
  const raw = await request.text().catch(() => null);
  if (raw === null) return json({ error: "Não foi possível ler a solicitação." }, 400);
  if (raw.length > 8192) return json({ error: "Solicitação muito grande." }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return json({ error: "Envie uma solicitação JSON válida." }, 400); }
  const input = parseClientInput(body);
  if (!input) return json({ error: "Informe nome, e-mail válido e aceite o uso dos dados para contato." }, 400);
  const limited = await guard(request, "client-submit", 5);
  if (limited) return limited;
  try {
    const record = await saveClient(input, redis());
    return json({ id: record.id }, 201);
  } catch (cause) { return storeError(cause); }
}

export async function GET(request: Request) {
  const denied = await admin(request);
  if (denied) return denied;
  try { return json({ clients: await listClients(redis()) }); } catch (cause) { return storeError(cause); }
}

export async function DELETE(request: Request) {
  const denied = await admin(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Identificador inválido." }, 400);
  try { return json({ deleted: await deleteClient(id, redis()) }); } catch (cause) { return storeError(cause); }
}
