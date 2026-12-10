"use client";

import { ArrowUpRight, BriefcaseBusiness, Check, Copy, MapPin, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useEngineerSearch } from "@/hooks/useEngineerSearch";
import { reasonsForScope, specialtyLabels, type ProjectScope } from "@/lib/engineer-recommendations";
import { roomLabels, type House } from "@/lib/house";
import type { Engineer } from "@/lib/engineer-directory";
import "./engineer-recommendations.css";

function GoogleAttribution() {
  return <div className="er-google-attribution"><img src="/google-maps-attribution.svg" alt="Google Maps" height={18} /></div>;
}

function ContactModal({ engineer, scope, house, location, onClose }: { engineer: Engineer; scope: ProjectScope; house: House; location: string; onClose: () => void }) {
  const [copyStatus, setCopyStatus] = useState("");
  const rooms = Object.entries(roomLabels).map(([type, label]) => {
    const count = house.rooms.filter(room => room.type === type).length;
    return count ? `${count} ${label.toLowerCase()}` : null;
  }).filter(Boolean).join(" · ");
  const text = `Olá! Gostaria de solicitar um orçamento para meu projeto.\nLocalização: ${location}\nÁrea modular estimada: ${scope.area} m² (inclui área externa)\nPavimentos: ${scope.floors}\nMódulos: ${rooms}\nCozinhas e banheiros: ${scope.wetRooms}\nPortas e janelas: ${scope.openings}`;
  const number = engineer.internationalPhone?.replace(/[^\d+]/g, "") || "";
  const whatsapp = /^\+55\d{10,11}$/.test(number) ? `https://wa.me/${number.slice(1)}?text=${encodeURIComponent(text)}` : null;

  useEffect(() => {
    const previous = document.activeElement;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [onClose]);

  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopyStatus("Resumo copiado. Compartilhe-o pelo canal de sua preferência."); }
    catch { setCopyStatus("Não foi possível copiar. Confira as permissões do navegador e tente novamente."); }
  }

  return <div className="hb-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="hb-modal er-modal" role="dialog" aria-modal="true" aria-labelledby="er-modal-title">
      <button className="hb-modal-close" onClick={onClose} aria-label="Fechar" autoFocus><X size={19} /></button>
      <div className="hb-kicker"><span /> SOLICITAR ORÇAMENTO</div>
      <h2 id="er-modal-title">Converse sobre <em>seu projeto.</em></h2>
      <p>Contato selecionado: <strong>{engineer.name}</strong>. Confira a habilitação e o registro antes de contratar.</p>
      <div className="hb-modal-summary"><span>RESUMO QUE SERÁ COMPARTILHADO</span><strong>{scope.area} m² estimados · {scope.floors} pavimento · {scope.rooms} módulos</strong><small>{rooms} · {scope.wetRooms} {scope.wetRooms === 1 ? "área molhada" : "áreas molhadas"} · {scope.openings} portas ou janelas</small><small>{location}</small></div>
      {whatsapp && <><a className="hb-modal-copy er-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">Abrir mensagem no WhatsApp <ArrowUpRight size={15} /></a><p className="er-modal-help">Se o número tiver WhatsApp, você poderá revisar e enviar a mensagem no aplicativo.</p></>}
      <button className={whatsapp ? "er-copy-secondary" : "hb-modal-copy"} onClick={copy}><Copy size={15} /> Copiar resumo do projeto</button>
      <p className="hb-modal-note" role="status">{copyStatus || (whatsapp ? "Nenhuma mensagem é enviada automaticamente." : "Não há número internacional brasileiro disponível para envio; copie o resumo e use o telefone ou site informado.")}</p>
      <GoogleAttribution />
      {engineer.attributions.map((item, index) => <div className="er-provider" key={`${item.provider}-${index}`}>{item.uri ? <a href={item.uri} target="_blank" rel="noopener noreferrer">{item.provider}</a> : item.provider}</div>)}
    </section>
  </div>;
}

export default function EngineerRecommendations({ house }: { house: House }) {
  const [location, setLocation] = useState("");
  const [consent, setConsent] = useState(false);
  const [selected, setSelected] = useState<Engineer | null>(null);
  const { status, results, scope, message, retry } = useEngineerSearch(house, location, consent);
  const reasons = reasonsForScope(scope);

  return <section className="er" id="engenheiros" aria-labelledby="er-title">
    <div className="er-heading">
      <div><div className="hb-kicker"><span /> CONEXÕES QUE CONSTROEM</div><h2 id="er-title">O profissional certo para <em>cada ideia.</em></h2><p>Encontre profissionais e escritórios relacionados ao escopo da sua casa.</p></div>
      <div className="er-demo-badge"><span /> BUSCA POR LOCALIZAÇÃO</div>
    </div>
    <div className="er-panel">
      <div className="er-search-row">
        <div className="er-search-intro"><span className="er-search-icon"><MapPin size={19} /></span><div><strong>Onde será seu projeto?</strong><small>Informe a cidade, região ou CEP para iniciar a busca.</small></div></div>
        <label className="er-location"><span>CIDADE, REGIÃO OU CEP</span><div><Search size={16} /><input value={location} onChange={event => setLocation(event.target.value)} placeholder="Ex.: São Paulo, SP" autoComplete="address-level2" maxLength={100} /></div></label>
      </div>
      <label className="er-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /><span>Autorizo enviar a localização informada e as categorias de engenharia ao Google Places para buscar profissionais. A planta completa não é enviada.</span></label>
      <div className="er-scope"><span>ESCOPO CONSIDERADO</span><div><strong>{scope.area} m²</strong> estimados</div><i /><div><strong>{scope.rooms}</strong> módulos</div><i /><div><strong>{scope.wetRooms}</strong> {scope.wetRooms === 1 ? "área molhada" : "áreas molhadas"}</div><i /><div><strong>{scope.openings}</strong> portas e janelas</div><i /><div><strong>{scope.floors}</strong> {scope.floors === 1 ? "pavimento" : "pavimentos"}</div></div>
      <div className="er-results" aria-live="polite" aria-busy={status === "loading"}>
        {status === "location" && <div className="er-state"><span className="er-state-icon"><MapPin size={19} /></span><div><strong>Comece pela localização</strong><p>Informe uma cidade, região ou CEP para encontrar profissionais.</p></div></div>}
        {status === "permission" && <div className="er-state"><span className="er-state-icon"><Search size={19} /></span><div><strong>Autorize a busca</strong><p>Marque a autorização acima para consultar o Google Places automaticamente.</p></div></div>}
        {status === "project" && <div className="er-state"><span className="er-state-icon"><BriefcaseBusiness size={19} /></span><div><strong>Sua planta está vazia</strong><p>Adicione ao menos um módulo para identificar as categorias de busca.</p></div></div>}
        {status === "loading" && <div className="er-state"><span className="er-spinner" /><div><strong>Buscando possibilidades</strong><p>Consultando profissionais e escritórios para sua região.</p></div></div>}
        {status === "error" && <div className="er-state er-error"><span className="er-state-icon">!</span><div><strong>Não foi possível buscar agora</strong><p>{message}</p><button onClick={retry}>Tentar novamente</button></div></div>}
        {status === "ready" && results.length === 0 && <div className="er-state"><span className="er-state-icon"><Search size={19} /></span><div><strong>Nenhum resultado encontrado</strong><p>Tente outra cidade, região ou CEP e refaça a busca.</p><button onClick={retry}>Tentar novamente</button></div></div>}
        {status === "ready" && results.length > 0 && <>
          <div className="er-result-heading"><div><strong>{results.length} {results.length === 1 ? "resultado encontrado" : "resultados encontrados"}</strong><span> · busca por {location.trim()}</span></div><span>CATEGORIAS CONFORME SUA PLANTA</span></div>
          <div className="er-cards">{results.map(engineer => {
            const initials = engineer.name.split(" ").filter(Boolean).map(part => part[0]).slice(0, 2).join("");
            return <article className="er-card" key={engineer.id}>
              <div className="er-card-top"><div className="er-avatar">{initials}</div><span className="er-card-label">RESULTADO DE BUSCA</span></div>
              <h3>{engineer.name}</h3>
              <div className="er-specialty">Buscas: {engineer.matchedSpecialties.map(specialty => specialtyLabels[specialty]).join(" · ")}</div>
              <div className="er-card-line"><MapPin size={14} /><span>{engineer.address || "Endereço não informado"}</span></div>
              <div className="er-match"><span><Check size={13} /> RELAÇÃO COM O PROJETO</span>{engineer.matchedSpecialties.map(specialty => reasons[specialty] && <p key={specialty}>{reasons[specialty]}</p>)}</div>
              <div className="er-registration">Registro profissional: não verificado</div>
              {engineer.phone && <div className="er-contact-line">Telefone: {engineer.phone}</div>}
              <div className="er-links">{engineer.website && <a href={engineer.website} target="_blank" rel="noopener noreferrer">Site <ArrowUpRight size={12} /></a>}{engineer.mapsUrl && <a href={engineer.mapsUrl} target="_blank" rel="noopener noreferrer">Ver no Google Maps <ArrowUpRight size={12} /></a>}</div>
              {engineer.attributions.map((item, index) => <div className="er-provider" key={`${item.provider}-${index}`}>{item.uri ? <a href={item.uri} target="_blank" rel="noopener noreferrer">{item.provider}</a> : item.provider}</div>)}
              <button onClick={() => setSelected(engineer)}>Solicitar orçamento <ArrowUpRight size={15} /></button>
            </article>;
          })}</div>
          <GoogleAttribution />
        </>}
      </div>
      <div className="er-disclaimer">Resultados do Google Places baseados nos termos pesquisados; a localização e a especialidade não são garantidas. Confirme área de atuação, habilitação e registro no CREA antes de contratar. As sugestões não substituem avaliação técnica.</div>
    </div>
    {selected && <ContactModal engineer={selected} scope={scope} house={house} location={location.trim()} onClose={() => setSelected(null)} />}
  </section>;
}
