import { parseSearchRequest, PlacesError, searchGooglePlaces } from "@/lib/server/google-places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return error("Envie uma solicitação JSON válida.", 415);
  if (!request.body) return error("Informe a localização e as especialidades.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4096) { await reader.cancel(); return error("Solicitação muito grande.", 413); }
      chunks.push(value);
    }
  } catch { return error("Não foi possível ler a solicitação.", 400); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let body: unknown;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); } catch { return error("Envie uma solicitação JSON válida.", 400); }
  const input = parseSearchRequest(body);
  if (!input) return error("Informe uma cidade, região ou CEP válido e as especialidades do projeto.", 400);
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey?.trim()) return error("Busca indisponível: configure GOOGLE_PLACES_API_KEY no servidor.", 503);
  try {
    const results = await searchGooglePlaces(input, apiKey, fetch, request.signal);
    return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    if (!(cause instanceof PlacesError)) console.error("Erro inesperado na busca de profissionais.");
    if (cause instanceof PlacesError && cause.kind === "configuration") return error("A chave do Google Places foi recusada. Verifique a configuração e o faturamento.", 503);
    if (cause instanceof PlacesError && cause.kind === "quota") return error("O limite de consultas foi atingido. Tente novamente mais tarde.", 429);
    return error("Não foi possível consultar o Google Places. Tente novamente.", 502);
  }
}
