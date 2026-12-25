"use client";

import { useState } from "react";
import { isClientRecord, type ClientRecord } from "@/lib/client-record";
import "./clients-admin.css";

export default function ClientsAdmin() {
  const [password, setPassword] = useState("");
  const [clients, setClients] = useState<ClientRecord[] | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(method: "GET" | "DELETE", query = "") {
    const response = await fetch(`/api/clients${query}`, { method, headers: { Authorization: `Bearer ${password}` }, cache: "no-store" });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = data && typeof data === "object" && "error" in data ? (data as { error: unknown }).error : null;
      throw new Error(typeof error === "string" ? error : "Não foi possível concluir a operação.");
    }
    return data;
  }

  async function load() {
    setBusy(true); setMessage("");
    try {
      const data = await call("GET");
      const list = data && typeof data === "object" ? (data as { clients?: unknown }).clients : null;
      if (!Array.isArray(list) || !list.every(isClientRecord)) throw new Error("Resposta inválida do servidor.");
      setClients(list);
    } catch (cause) { setClients(null); setMessage(cause instanceof Error ? cause.message : "Erro desconhecido."); }
    setBusy(false);
  }

  async function remove(client: ClientRecord) {
    if (!window.confirm(`Excluir os dados de ${client.name}? Esta ação não pode ser desfeita.`)) return;
    try { await call("DELETE", `?id=${encodeURIComponent(client.id)}`); setClients(current => current?.filter(item => item.id !== client.id) ?? null); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "Erro desconhecido."); }
  }

  return <main className="ca">
    <h1>Clientes</h1>
    {clients === null ? <form onSubmit={event => { event.preventDefault(); void load(); }}>
      <label>Senha de administrador<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required /></label>
      <button disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
    </form> : <>
      <p>{clients.length} {clients.length === 1 ? "cliente" : "clientes"} · <button className="ca-link" onClick={() => void load()}>Atualizar</button></p>
      <div className="ca-list">{clients.map(client => <article key={client.id}>
        <header><strong>{client.name}</strong><time dateTime={client.createdAt}>{new Date(client.createdAt).toLocaleString("pt-BR")}</time></header>
        <p><a href={`mailto:${client.email}`}>{client.email}</a>{client.phone && <> · {client.phone}</>}{client.location && <> · {client.location}</>}</p>
        {client.projectSummary && <p className="ca-pre"><b>Projeto:</b> {client.projectSummary}</p>}
        {client.notes && <p className="ca-pre"><b>Observações:</b> {client.notes}</p>}
        <button className="ca-danger" onClick={() => void remove(client)}>Excluir</button>
      </article>)}</div>
    </>}
    <p role="status" className="ca-message">{message}</p>
  </main>;
}
