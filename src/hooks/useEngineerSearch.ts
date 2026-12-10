"use client";

import { useEffect, useMemo, useState } from "react";
import type { House } from "@/lib/house";
import { isEngineer, type Engineer } from "@/lib/engineer-directory";
import { analyzeProject, reasonsForScope } from "@/lib/engineer-recommendations";

type SearchState = {
  status: "location" | "permission" | "project" | "loading" | "error" | "ready";
  results: Engineer[];
  message?: string;
};

export function useEngineerSearch(house: House, location: string, consent: boolean) {
  const { rooms, edges } = house;
  const scope = useMemo(() => analyzeProject({ rooms, edges }), [rooms, edges]);
  const specialtyKey = Object.keys(reasonsForScope(scope)).join(",");
  const [state, setState] = useState<SearchState>({ status: "location", results: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!location.trim()) { setState({ status: "location", results: [] }); return; }
    if (!specialtyKey) { setState({ status: "project", results: [] }); return; }
    if (!consent) { setState({ status: "permission", results: [] }); return; }
    const controller = new AbortController();
    setState({ status: "loading", results: [] });
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/engineers/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ location: location.trim(), specialties: specialtyKey.split(",") }),
          signal: controller.signal,
          cache: "no-store",
        });
        const data: unknown = await response.json();
        if (!data || typeof data !== "object") throw new Error("Resposta inválida do serviço de busca.");
        const payload = data as { error?: unknown; results?: unknown };
        if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Não foi possível buscar profissionais.");
        if (!Array.isArray(payload.results) || !payload.results.every(isEngineer)) throw new Error("Resposta inválida do serviço de busca.");
        setState({ status: "ready", results: payload.results });
      } catch (cause) {
        if (!controller.signal.aborted) setState({ status: "error", results: [], message: cause instanceof Error ? cause.message : "Não foi possível buscar profissionais." });
      }
    }, 1000);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [location, specialtyKey, consent, attempt]);

  return { ...state, scope, retry: () => setAttempt(current => current + 1) };
}
