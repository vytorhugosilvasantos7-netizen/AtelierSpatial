"use client";

import dynamic from "next/dynamic";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Box, Check, ChevronDown, Copy, DoorOpen, Grid2X2, Home, Layers2, Lightbulb, Maximize2, MousePointer2, Plus, RotateCcw, Save, Sofa, Sparkles, Sun, Trash2, Upload, X } from "lucide-react";
import { useState } from "react";
import { useHouseProject } from "@/hooks/useHouseProject";
import { edgeKey, edgeLabels, floorLabels, furnitureLabels, GRID_SIZE, lightLabels, roomLabels, sideLabels, sides, type EdgeType, type FloorType, type Furniture, type LightType, type RoomType, type ViewMode } from "@/lib/house";
import EngineerRecommendations from "@/components/EngineerRecommendations";
import "./house-builder.css";

const HouseScene = dynamic(() => import("./HouseScene"), {
  ssr: false,
  loading: () => <div className="hb-loading"><span>A<span>.</span></span><p>Preparando seu espaço</p><i /></div>,
});

const roomIcons: Record<RoomType, string> = { sala: "◫", cozinha: "▤", quarto: "▱", banheiro: "◉", exterior: "✳" };
const roomColors: Record<RoomType, string> = { sala: "sage", cozinha: "sand", quarto: "clay", banheiro: "blue", exterior: "green" };
const views: { id: ViewMode; label: string; icon: typeof Box }[] = [
  { id: "plan", label: "Planta 3D", icon: Grid2X2 },
  { id: "orbit", label: "Órbita", icon: Box },
  { id: "walk", label: "Caminhada", icon: MousePointer2 },
];

export default function HouseBuilder() {
  const project = useHouseProject();
  const { house, room, selected } = project;
  const [mode, setMode] = useState<ViewMode>("orbit");
  const [movement, setMovement] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const area = house.rooms.length * 9;
  const itemCount = house.rooms.filter(item => item.furniture !== "none").length;
  const summary = Object.entries(roomLabels).map(([type, label]) => {
    const count = house.rooms.filter(item => item.type === type).length;
    return count ? `${count} ${label.toLowerCase()}` : null;
  }).filter(Boolean).join(" · ") || "Nenhum cômodo";
  const itemsSummary = Object.entries(furnitureLabels).filter(([type]) => type !== "none").map(([type, label]) => {
    const count = house.rooms.filter(item => item.furniture === type).length;
    return count ? `${count} ${label.toLowerCase()}` : null;
  }).filter(Boolean).join(" · ") || "Nenhum móvel";

  async function copyBrief() {
    const text = `Olá! Gostaria de conversar sobre meu projeto.\nNome: ${name || "Não informado"}\nE-mail: ${email || "Não informado"}\nCômodos: ${summary}\nÁrea modular estimada: ${area} m²\nMóveis: ${itemsSummary}\nPiso: ${floorLabels[house.floor]}\nIluminação: ${lightLabels[house.light]}`;
    try { await navigator.clipboard.writeText(text); setCopyStatus("Resumo copiado. Compartilhe com seu arquiteto ou estúdio."); }
    catch { setCopyStatus("Não foi possível copiar. Confira as permissões do navegador."); }
  }

  async function submitClient() {
    setSending(true);
    try {
      const response = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, location: "", projectSummary: `${summary}. ${area} m². Móveis: ${itemsSummary}. Piso: ${floorLabels[house.floor]}. Iluminação: ${lightLabels[house.light]}.`, consent }),
        cache: "no-store",
      });
      const data: unknown = await response.json().catch(() => null);
      const error = data && typeof data === "object" ? (data as { error?: unknown }).error : null;
      setCopyStatus(response.ok ? "Solicitação enviada! Entraremos em contato em breve." : typeof error === "string" ? error : "Não foi possível enviar sua solicitação.");
    } catch { setCopyStatus("Não foi possível enviar. Verifique sua conexão."); }
    setSending(false);
  }

  return <main className="hb">
    <header className="hb-header">
      <a className="hb-brand" href="#"><span className="hb-logo">A<span>.</span></span><span>atelier<span>spatial</span><small>ARQUITETURA & EXPERIÊNCIA</small></span></a>
      <div className="hb-header-center"><span className="hb-live-dot" /> SEU ESTÚDIO DE CRIAÇÃO <span className="hb-header-divider" /> PROJETO 01</div>
      <div className="hb-header-actions"><a href="#engenheiros" className="hb-engineers-link">Engenheiros</a><a href="/estudio" className="hb-gallery-link">Estúdio autoral</a><button onClick={project.save}><Save size={15} /> <span>Salvar projeto</span></button></div>
    </header>

    <div className="hb-heading">
      <div><div className="hb-kicker"><span /> SEU ESPAÇO, SUA HISTÓRIA <i /> PROJETO INTERATIVO</div><h1>Imagine. Crie. <em>Habite.</em></h1><p>Um lugar para dar forma às suas ideias, um espaço de cada vez.</p></div>
      <div className="hb-heading-aside"><span>SEU PROJETO COMEÇA AQUI</span><strong>Feito por você <ArrowDown size={15} /></strong></div>
    </div>

    <section className="hb-studio" aria-label="Construtor de casa">
      <div className="hb-studio-header"><div className="hb-project"><span className="hb-project-icon"><Home size={17} /></span><div><strong>Minha casa</strong><small>PROJETO RESIDENCIAL · EM CRIAÇÃO</small></div><ChevronDown size={14} /></div><div className="hb-project-meta"><span><i /> PROJETO INTERATIVO</span><span className="hb-meta-line" /><span>ÁREA ESTIMADA <b>{area} m²</b></span></div></div>
      <div className="hb-workspace">
        <aside className="hb-sidebar hb-left">
          <div className="hb-panel-heading"><div><span className="hb-section-number">01 / CONSTRUA</span><h2>Comece pela <em>planta.</em></h2><p>Selecione um quadrado e escolha o que deseja criar.</p></div><Layers2 size={17} /></div>
          <div className="hb-divider" />
          <div className="hb-label-row"><strong>Planta modular</strong><span>5 × 5</span></div>
          <p className="hb-help">Cada módulo representa 3 × 3 m.</p>
          <div className="hb-grid" role="group" aria-label="Grade da planta">
            {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => {
              const x = index % GRID_SIZE; const z = Math.floor(index / GRID_SIZE);
              const cell = house.rooms.find(item => item.x === x && item.z === z);
              const isSelected = x === selected.x && z === selected.z;
              return <button key={`${x}:${z}`} className={`${cell ? roomColors[cell.type] : "empty"} ${isSelected ? "selected" : ""}`} onClick={() => project.setSelected({ x, z })} aria-label={`Coluna ${x + 1}, linha ${z + 1}: ${cell ? roomLabels[cell.type] : "vazio"}`} aria-pressed={isSelected}>{cell ? roomIcons[cell.type] : <Plus size={12} />}</button>;
            })}
          </div>
          <div className="hb-grid-caption"><span><i /> MÓDULO SELECIONADO</span><span>{selected.x + 1} / {selected.z + 1}</span></div>
          <div className="hb-divider" />
          <div className="hb-label-row"><strong>{room ? "Alterar cômodo" : "Adicionar cômodo"}</strong><Plus size={14} /></div>
          <p className="hb-help">Escolha um uso para este módulo.</p>
          <div className="hb-room-options">{(Object.keys(roomLabels) as RoomType[]).map(type => <button key={type} className={room?.type === type ? "active" : ""} onClick={() => project.setRoom(type)} aria-pressed={room?.type === type}><span className={`hb-room-icon ${roomColors[type]}`}>{roomIcons[type]}</span><span>{roomLabels[type]}</span>{room?.type === type && <Check size={13} />}</button>)}</div>
          {room && <button className="hb-remove" onClick={project.removeRoom}><Trash2 size={13} /> Remover este módulo</button>}
        </aside>

        <div className="hb-canvas-column">
          <div className="hb-canvas">
            <HouseScene house={house} selected={selected} onSelect={(x, z) => project.setSelected({ x, z })} mode={mode} movement={movement} />
            <div className="hb-canvas-title"><span>UM ESPAÇO PARA IMAGINAR</span><strong>Sua casa, <em>do seu jeito.</em></strong></div>
            <div className="hb-compass">N <span>✧</span></div>
            <div className="hb-canvas-hint"><MousePointer2 size={14} /> {mode === "walk" ? "Arraste para olhar · WASD ou setas para andar" : "Arraste para orbitar · role para aproximar"}</div>
            <div className="hb-canvas-indicator"><Maximize2 size={14} /> 3D</div>
            {mode === "walk" && <div className="hb-walk-controls" aria-label="Controles de caminhada">{([{ id: "forward", label: "Avançar", Icon: ArrowUp }, { id: "left", label: "Ir à esquerda", Icon: ArrowLeft }, { id: "back", label: "Recuar", Icon: ArrowDown }, { id: "right", label: "Ir à direita", Icon: ArrowRight }] as const).map(({ id, label, Icon }) => <button key={id} aria-label={label} onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); setMovement(id); }} onPointerUp={() => setMovement(null)} onPointerCancel={() => setMovement(null)} onLostPointerCapture={() => setMovement(null)}><Icon size={16} /></button>)}</div>}
          </div>
          <div className="hb-canvas-toolbar"><div className="hb-view-switch" aria-label="Modos de visualização">{views.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setMovement(null); setMode(id); }} className={mode === id ? "active" : ""} aria-pressed={mode === id}><Icon size={15} /><span>{label}</span></button>)}</div><span className="hb-toolbar-note"><span /> VISUALIZAÇÃO AO VIVO</span></div>
          <div className="hb-project-summary"><div><span>SEU PROJETO ATÉ AGORA</span><strong>{summary}</strong><small className="hb-item-summary">Móveis: {itemsSummary}</small></div><div><span>MÓDULOS</span><strong>{String(house.rooms.length).padStart(2, "0")}</strong></div><div><span>ÁREA ESTIMADA</span><strong>{area} <small>m²</small></strong></div></div>
        </div>

        <aside className="hb-sidebar hb-right">
          <div className="hb-panel-heading"><div><span className="hb-section-number">02 / PERSONALIZE</span><h2>Os detalhes <em>importam.</em></h2><p>Experimente materiais e dê vida ao seu espaço.</p></div><Sparkles size={17} /></div>
          <div className="hb-divider" />
          <div className="hb-option-heading"><span>01</span><div><strong>Acabamento do piso</strong><small>{floorLabels[house.floor]}</small></div></div>
          <div className="hb-materials">{(Object.keys(floorLabels) as FloorType[]).map(floor => <button key={floor} onClick={() => project.setFloor(floor)} className={house.floor === floor ? "active" : ""} aria-pressed={house.floor === floor}><span className={`hb-material ${floor}`}>{house.floor === floor && <Check size={14} />}</span><small>{floorLabels[floor]}</small></button>)}</div>
          <div className="hb-divider" />
          <div className="hb-option-heading"><span>02</span><div><strong>Atmosfera</strong><small>Como a luz transforma o espaço</small></div></div>
          <div className="hb-light-options">{(Object.keys(lightLabels) as LightType[]).map(light => <button key={light} onClick={() => project.setLight(light)} className={house.light === light ? "active" : ""} aria-pressed={house.light === light}><Sun size={15} /><span>{lightLabels[light]}</span></button>)}</div>
          <div className="hb-divider" />
          <div className="hb-option-heading"><span>03</span><div><strong>Módulo selecionado</strong><small>{room ? `${roomLabels[room.type]} · ${selected.x + 1} / ${selected.z + 1}` : "Escolha ou adicione um cômodo"}</small></div></div>
          {room ? <div className="hb-edit-options">
            <label><span><Sofa size={14} /> Móvel básico</span><select value={room.furniture} onChange={event => project.setFurniture(event.target.value as Furniture)}>{(Object.keys(furnitureLabels) as Furniture[]).map(item => <option key={item} value={item}>{furnitureLabels[item]}</option>)}</select></label>
            <div className="hb-edge-title"><DoorOpen size={14} /> Paredes e aberturas</div>
            {sides.map(side => <label key={side} className="hb-edge-row"><span>{sideLabels[side]}</span><select aria-label={`Lado ${sideLabels[side]}`} value={house.edges[edgeKey(selected.x, selected.z, side)]} onChange={event => project.setEdge(side, event.target.value as EdgeType)}>{(Object.keys(edgeLabels) as EdgeType[]).map(item => <option key={item} value={item}>{edgeLabels[item]}</option>)}</select></label>)}
            <p className="hb-edge-help">Lados entre módulos são compartilhados.</p>
          </div> : <div className="hb-empty-note"><Plus size={16} /> Selecione um cômodo à esquerda para editar os detalhes.</div>}
        </aside>
      </div>
      <div className="hb-studio-footer"><div><Lightbulb size={15} /><span>DICA <b>Selecione um módulo para começar a criar.</b></span></div><div className="hb-footer-actions"><button onClick={project.load}><Upload size={14} /> Abrir salvo</button><button onClick={() => { if (window.confirm("Restaurar o projeto inicial? As alterações não salvas serão perdidas.")) project.reset(); }}><RotateCcw size={14} /> Restaurar</button></div></div>
    </section>
    <div className="hb-status" role="status">{project.status}</div>
    <EngineerRecommendations house={house} />
    <section className="hb-cta"><div><div className="hb-kicker"><span /> DO SONHO À REALIDADE</div><h2>O próximo capítulo começa <em>aqui.</em></h2><p>Seu projeto é único. Vamos conversar sobre como torná-lo realidade?</p></div><button onClick={() => { setCopyStatus(""); setModal(true); }}>Solicitar consultoria <ArrowUpRight size={17} /></button></section>
    <footer className="hb-page-footer"><span>© ATELIERSPATIAL — ARQUITETURA PARA SENTIR</span><span>FEITO PARA IMAGINAR ✳</span></footer>

    {modal && <div className="hb-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(false); }} onKeyDown={event => { if (event.key === "Escape") setModal(false); }}><section className="hb-modal" role="dialog" aria-modal="true" aria-labelledby="hb-modal-title"><button className="hb-modal-close" onClick={() => setModal(false)} aria-label="Fechar"><X size={19} /></button><div className="hb-kicker"><span /> O PRÓXIMO PASSO</div><h2 id="hb-modal-title">Vamos criar algo <em>extraordinário.</em></h2><p>Prepare um resumo do seu projeto para compartilhar com um profissional.</p><div className="hb-modal-summary"><span>SEU PROJETO</span><strong>{summary}</strong><small>{area} m² estimados · {itemCount} {itemCount === 1 ? "móvel" : "móveis"} · {floorLabels[house.floor]} · {lightLabels[house.light]}</small></div><div className="hb-modal-fields"><label>Seu nome<input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="Como chamar você?" /></label><label>Seu e-mail<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="voce@email.com" /></label><label>Telefone (opcional)<input type="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="(11) 99999-9999" maxLength={20} /></label></div><label className="hb-modal-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> Autorizo o armazenamento dos meus dados e do resumo do projeto para contato.</label><button className="hb-modal-copy" onClick={submitClient} disabled={sending || !consent || name.trim().length < 2 || !email.trim()}><ArrowUpRight size={15} /> {sending ? "Enviando…" : "Enviar solicitação"}</button><button className="hb-modal-copy hb-modal-secondary" onClick={copyBrief}><Copy size={15} /> Copiar resumo do projeto</button><p className="hb-modal-note" role="status">{copyStatus || "Seus dados só são enviados se você autorizar e clicar em “Enviar solicitação”."}</p></section></div>}
  </main>;
}
