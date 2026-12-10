const test = require("node:test");
const assert = require("node:assert/strict");
const { makeInitialHouse } = require("../.test-output/house.js");
const { analyzeProject, reasonsForScope } = require("../.test-output/engineer-recommendations.js");
const { parseSearchRequest, searchGooglePlaces } = require("../.test-output/server/google-places.js");
const { enforceSearchRateLimit, RateLimitError } = require("../.test-output/server/rate-limit.js");

test("derives project scope and suggests wet-area searches only when applicable", () => {
  const house = makeInitialHouse();
  const scope = analyzeProject(house);
  assert.deepEqual(scope, { area: 36, rooms: 4, indoorRooms: 3, wetRooms: 1, openings: 4, floors: 1 });
  assert.ok(reasonsForScope(scope).hydraulic);
  assert.equal(reasonsForScope(analyzeProject({ ...house, rooms: house.rooms.filter(room => room.type !== "cozinha") })).hydraulic, undefined);
  assert.deepEqual(reasonsForScope(analyzeProject({ ...house, rooms: [], edges: {} })), {});
});

test("validates location and bounded specialty input", () => {
  assert.deepEqual(parseSearchRequest({ location: " São Paulo, SP ", specialties: ["civil", "hydraulic"] }), { location: "São Paulo, SP", specialties: ["civil", "hydraulic"] });
  assert.equal(parseSearchRequest({ location: "", specialties: ["civil"] }), null);
  assert.equal(parseSearchRequest({ location: "São Paulo\nRJ", specialties: ["civil"] }), null);
  assert.equal(parseSearchRequest({ location: "x".repeat(101), specialties: ["civil"] }), null);
  assert.equal(parseSearchRequest({ location: "São Paulo", specialties: ["civil", "civil"] }), null);
  assert.equal(parseSearchRequest({ location: "São Paulo", specialties: ["unknown"] }), null);
});

test("queries Places server-side, merges duplicate results, and retains attribution", async () => {
  const calls = [];
  const mockFetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ places: [
      { id: "place-1", displayName: { text: "Empresa de teste" }, formattedAddress: "São Paulo", internationalPhoneNumber: "+55 11 99999-9999", websiteUri: "https://example.test", googleMapsUri: "https://maps.google.com/example", attributions: [{ provider: "Fornecedor", providerUri: "https://example.test" }] },
      { id: "closed", displayName: { text: "Fechado" }, businessStatus: "CLOSED_PERMANENTLY" },
    ] }), { status: 200 });
  };
  const results = await searchGooglePlaces({ location: "São Paulo, SP", specialties: ["civil", "hydraulic"] }, "test-key", mockFetch);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://places.googleapis.com/v1/places:searchText");
  assert.equal(calls[0].options.headers["X-Goog-Api-Key"], "test-key");
  assert.match(JSON.parse(calls[0].options.body).textQuery, /São Paulo, SP/);
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(results.length, 1);
  assert.deepEqual(results[0].matchedSpecialties, ["civil", "hydraulic"]);
  assert.deepEqual(results[0].attributions, [{ provider: "Fornecedor", uri: "https://example.test/" }]);
});

test("surfaces missing key, provider failures and malformed responses", async () => {
  const input = { location: "SP", specialties: ["civil"] };
  await assert.rejects(searchGooglePlaces(input, "", async () => { throw new Error("should not run"); }), error => error.kind === "configuration");
  await assert.rejects(searchGooglePlaces(input, "test-key", async () => new Response("", { status: 403 })), error => error.kind === "configuration");
  await assert.rejects(searchGooglePlaces(input, "test-key", async () => new Response("", { status: 429 })), error => error.kind === "quota");
  await assert.rejects(searchGooglePlaces(input, "test-key", async () => { throw new Error("network"); }), error => error.kind === "upstream");
  await assert.rejects(searchGooglePlaces(input, "test-key", async () => new Response('{"places":"invalid"}')), error => error.kind === "upstream");
  await assert.rejects(searchGooglePlaces(input, "test-key", async () => new Response('{"error":{"message":"failed"}}')), error => error.kind === "upstream");
  assert.deepEqual(await searchGooglePlaces(input, "test-key", async () => new Response("{}")), []);
});

test("enforces a shared Upstash limit using a hashed client IP", async () => {
  let command;
  const request = new Request("https://atelier.example/api", { headers: { "x-vercel-forwarded-for": "203.0.113.42" } });
  const allowed = await enforceSearchRateLimit(request, { url: "https://redis-example.upstash.io", token: "private-token" }, async (url, options) => {
    command = JSON.parse(options.body);
    assert.equal(url.hostname, "redis-example.upstash.io");
    assert.equal(options.headers.Authorization, "Bearer private-token");
    return new Response(JSON.stringify({ result: [1, 0] }));
  }, 1_000);
  assert.deepEqual(allowed, { allowed: true, retryAfterSeconds: 0 });
  assert.equal(command[0], "EVAL");
  assert.equal(command[3].includes("203.0.113.42"), false);
  assert.match(command[1], /ZREMRANGEBYSCORE/);
  assert.equal(command[6], 10);
  const blocked = await enforceSearchRateLimit(request, { url: "https://redis-example.upstash.io", token: "private-token" }, async () => new Response(JSON.stringify({ result: [0, 1_001] })));
  assert.deepEqual(blocked, { allowed: false, retryAfterSeconds: 2 });
});

test("fails closed when the limiter is misconfigured or unavailable", async () => {
  const request = new Request("https://atelier.example/api", { headers: { "x-forwarded-for": "203.0.113.42" } });
  await assert.rejects(enforceSearchRateLimit(request, {}, async () => new Response()), error => error instanceof RateLimitError && error.kind === "configuration");
  await assert.rejects(enforceSearchRateLimit(request, { url: "http://redis-example.upstash.io", token: "token" }, async () => new Response()), error => error instanceof RateLimitError && error.kind === "configuration");
  await assert.rejects(enforceSearchRateLimit(request, { url: "https://internal.example", token: "token" }, async () => new Response()), error => error instanceof RateLimitError && error.kind === "configuration");
  await assert.rejects(enforceSearchRateLimit(new Request("https://atelier.example/api"), { url: "https://redis-example.upstash.io", token: "token" }, async () => new Response()), error => error instanceof RateLimitError && error.kind === "client");
  await assert.rejects(enforceSearchRateLimit(request, { url: "https://redis-example.upstash.io", token: "token" }, async () => new Response("", { status: 503 })), error => error instanceof RateLimitError && error.kind === "unavailable");
});
