const test = require("node:test");
const assert = require("node:assert/strict");
const { parseClientInput } = require("../.test-output/client-record.js");
const { saveClient, listClients, deleteClient, isAdminAuthorized, ClientStoreError } = require("../.test-output/server/client-store.js");

const config = { url: "https://example.upstash.io", token: "token" };
const valid = { name: " Maria Silva ", email: "Maria@Email.com", phone: "(11) 99999-9999", location: "São Paulo", notes: "Linha 1\nLinha 2", projectSummary: "2 quartos", consent: true };

test("validates and normalizes client input, requiring consent", () => {
  const parsed = parseClientInput(valid);
  assert.equal(parsed.name, "Maria Silva");
  assert.equal(parsed.email, "maria@email.com");
  assert.equal(parseClientInput({ ...valid, consent: false }), null);
  assert.equal(parseClientInput({ ...valid, email: "invalido" }), null);
  assert.equal(parseClientInput({ ...valid, name: "A" }), null);
  assert.equal(parseClientInput({ ...valid, phone: "abc" }), null);
  assert.equal(parseClientInput({ ...valid, name: "Maria\nSilva" }), null);
  assert.equal(parseClientInput({ ...valid, notes: "x".repeat(1001) }), null);
  assert.equal(parseClientInput({ ...valid, phone: "" }).phone, null);
});

test("stores, lists newest first, and deletes clients through Upstash", async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    const args = JSON.parse(options.body);
    calls.push(args);
    if (args[0] === "HSET") return Response.json({ result: 1 });
    if (args[0] === "HDEL") return Response.json({ result: 1 });
    return Response.json({ result: [
      JSON.stringify({ id: "a", createdAt: "2026-01-01T00:00:00.000Z", name: "A", email: "a@a.com", phone: null, location: null, notes: null, projectSummary: null }),
      "not json",
      JSON.stringify({ id: "b", createdAt: "2026-02-01T00:00:00.000Z", name: "B", email: "b@b.com", phone: null, location: null, notes: null, projectSummary: null }),
    ] });
  };
  const record = await saveClient(parseClientInput(valid), config, fetcher, new Date("2026-03-01T00:00:00Z"));
  assert.equal(record.createdAt, "2026-03-01T00:00:00.000Z");
  assert.equal(calls[0][0], "HSET");
  assert.equal(JSON.parse(calls[0][3]).email, "maria@email.com");
  assert.deepEqual((await listClients(config, fetcher)).map(item => item.id), ["b", "a"]);
  assert.equal(await deleteClient("a", config, fetcher), true);
});

test("rejects missing or invalid Redis configuration and failed requests", async () => {
  await assert.rejects(listClients({}, fetch), error => error instanceof ClientStoreError && error.kind === "configuration");
  await assert.rejects(listClients({ url: "https://evil.example.com", token: "t" }, fetch), error => error.kind === "configuration");
  await assert.rejects(listClients(config, async () => new Response("", { status: 500 })), error => error.kind === "unavailable");
});

test("authorizes admin only with the exact bearer password", () => {
  const request = value => new Request("https://example.test", { headers: value ? { authorization: value } : {} });
  assert.equal(isAdminAuthorized(request("Bearer segredo"), "segredo"), true);
  assert.equal(isAdminAuthorized(request("Bearer errado"), "segredo"), false);
  assert.equal(isAdminAuthorized(request(), "segredo"), false);
  assert.equal(isAdminAuthorized(request("Bearer "), ""), false);
  assert.equal(isAdminAuthorized(request("Bearer segredo"), undefined), false);
});
