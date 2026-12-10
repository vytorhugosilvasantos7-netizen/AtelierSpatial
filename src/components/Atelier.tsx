"use client";

import dynamic from "next/dynamic";
import { ArrowDown, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, ChevronDown, Compass, Copy, Layers2, Maximize2, MousePointer2, Move3D, SlidersHorizontal, Sparkles, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { hotspots, initialChoices, labels, type CameraMode, type Choices } from "@/lib/studio";

const StudioScene = dynamic(() => import("./StudioScene"), {
  ssr: false,
  loading: () => <div className="scene-loading"><span className="loading-mark">A<span>.</span></span><span>Preparando seu espaço</span><i /></div>,
});

const modes: { id: CameraMode; label: string; icon: typeof Layers2 }[] = [
  { id: "aerial", label: "Vista aérea", icon: Layers2 },
  { id: "walk", label: "Caminhada", icon: Move3D },
  { id: "focus", label: "Destaque", icon: Sparkles },
];

function LeadModal({ choices, onClose }: { choices: Choices; onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  async function copyBrief() {
    const brief = `Olá! Gostaria de solicitar um estudo de projeto.\nNome: ${name || "Não informado"}\nE-mail: ${email || "Não informado"}\nPiso: ${labels.floor[choices.floor]}\nParede: ${labels.wall[choices.wall]}\nAtmosfera: ${labels.light[choices.light]}`;
    try {
      await navigator.clipboard.writeText(brief);
      setStatus("Resumo copiado. Compartilhe com o seu arquiteto ou estúdio.");
    } catch {
      setStatus("Não foi possível copiar. Confira as permissões do navegador e tente novamente.");
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close icon-button" onClick={onClose} aria-label="Fechar"><X size={19} /></button>
        <span className="eyebrow"><span className="eyebrow-dot" /> O PRÓXIMO PASSO</span>
        <h2 id="modal-title">Vamos criar algo<br /><em>extraordinário.</em></h2>
        <p>Seu espaço começa com uma conversa. Prepare um resumo das suas escolhas para compartilhar com seu arquiteto ou estúdio.</p>
        <div className="modal-summary"><span>SUA CURADORIA</span><strong>{labels.floor[choices.floor]} · {labels.wall[choices.wall]} · {labels.light[choices.light]}</strong></div>
        <div className="form-grid">
          <label>Seu nome <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos chamar você?" autoFocus /></label>
          <label>Seu e-mail <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></label>
        </div>
        <button className="modal-action" onClick={copyBrief}><Copy size={16} /> Copiar resumo do projeto</button>
        <p className="form-note" role="status">{status || "Nenhuma informação é enviada automaticamente."}</p>
      </section>
    </div>
  );
}

export default function Atelier() {
  const [choices, setChoices] = useState<Choices>(initialChoices);
  const [mode, setMode] = useState<CameraMode>("aerial");
  const [focus, setFocus] = useState(0);
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [movement, setMovement] = useState<string | null>(null);
  const spot = hotspots.find((item) => item.id === selectedHotspot);

  function chooseMode(next: CameraMode) {
    setMode(next);
    setMovement(null);
    if (next === "focus" && mode === "focus") setFocus((current) => (current + 1) % hotspots.length);
  }

  function selectHotspot(id: string) {
    setSelectedHotspot((current) => current === id ? null : id);
  }

  return (
    <main>
      <header className="site-header">
        <a href="#" className="brand" aria-label="AtelierSpatial, início"><span className="brand-icon">A<span>.</span></span><span>atelier<span>spatial</span><small>ARQUITETURA & EXPERIÊNCIA</small></span></a>
        <nav className="header-nav" aria-label="Navegação principal"><a href="#experiencia" className="active">A experiência</a><a href="#curadoria">Materiais</a><a href="#sobre">O projeto</a></nav>
        <button className="header-cta" onClick={() => setModalOpen(true)}>Vamos conversar <ArrowUpRight size={15} /></button>
      </header>

      <section className="intro" id="sobre">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> UM NOVO OLHAR SOBRE O HABITAR <span className="intro-line" /> EST. 2024</div><h1>Espaços para <em>sentir.</em></h1><p>Arquitetura, detalhes e possibilidades. Explore um espaço pensado para a vida acontecer.</p></div>
        <div className="intro-side"><span>ESTÚDIO DE ARQUITETURA DIGITAL</span><div><span>PROJETADO PARA INSPIRAR</span><ArrowDownLeft size={17} /></div></div>
      </section>

      <section className="experience" id="experiencia" aria-label="Experiência interativa 3D">
        <div className="experience-top">
          <div className="project-id"><span className="project-index">01 / 03</span><span className="project-divider" /><div><strong>Casa Essência</strong><small>RESIDENCIAL · CONCEITO ABERTO</small></div></div>
          <div className="live-label"><span /> EXPERIÊNCIA INTERATIVA 3D</div>
        </div>
        <div className={`workspace ${panelOpen ? "" : "panel-closed"}`}>
          <div className="scene-wrap">
            <StudioScene choices={choices} mode={mode} focus={focus} selectedHotspot={selectedHotspot} onHotspot={selectHotspot} movement={movement} />
            <div className="hotspot-access">{hotspots.map((item) => <button key={item.id} onClick={() => selectHotspot(item.id)} aria-pressed={selectedHotspot === item.id}>Conhecer {item.title}</button>)}</div>
            <div className="scene-top-left"><span className="scene-kicker">UM ESTUDO DE POSSIBILIDADES</span><span className="scene-title">O espaço, <em>à sua maneira.</em></span></div>
            <div className="scene-top-right"><span className="north">N <Compass size={18} strokeWidth={1.3} /></span></div>
            {spot && <div className="spot-card"><button onClick={() => setSelectedHotspot(null)} aria-label="Fechar detalhe"><X size={15} /></button><span>{spot.number} / {spot.subtitle}</span><h3>{spot.title}</h3><p>{spot.description}</p></div>}
            <div className="scene-hint"><MousePointer2 size={15} /> {mode === "walk" ? "Arraste para olhar · WASD ou setas para caminhar" : "Arraste para orbitar · role para aproximar"}</div>
            {mode === "walk" && <div className="walk-controls" aria-label="Controles de caminhada">
              {([{ id: "forward", label: "Avançar", Icon: ArrowUp }, { id: "left", label: "Ir à esquerda", Icon: ArrowLeft }, { id: "back", label: "Recuar", Icon: ArrowDown }, { id: "right", label: "Ir à direita", Icon: ArrowRight }] as const).map(({ id, label, Icon }) => <button key={id} aria-label={label} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setMovement(id); }} onPointerUp={() => setMovement(null)} onPointerCancel={() => setMovement(null)} onLostPointerCapture={() => setMovement(null)}><Icon size={16} /></button>)}
            </div>}
            <div className="scene-bottom-right"><Maximize2 size={14} /> 3D</div>
          </div>

          <aside className="curation" id="curadoria">
            <div className="panel-heading"><div><span className="section-number">02 / CURADORIA</span><h2>Faça seu<span>.</span></h2><p>Uma nova perspectiva em cada detalhe.</p></div><SlidersHorizontal size={17} strokeWidth={1.4} /></div>
            <div className="option-group"><div className="option-title"><span>01</span><strong>Material do piso</strong><small>{labels.floor[choices.floor]}</small></div>
              <div className="swatch-grid"><button className={`swatch-option ${choices.floor === "madeira" ? "selected" : ""}`} onClick={() => setChoices({ ...choices, floor: "madeira" })} aria-pressed={choices.floor === "madeira"}><span className="swatch wood">{choices.floor === "madeira" && <Check size={14} />}</span><span>Carvalho</span></button><button className={`swatch-option ${choices.floor === "pedra" ? "selected" : ""}`} onClick={() => setChoices({ ...choices, floor: "pedra" })} aria-pressed={choices.floor === "pedra"}><span className="swatch stone">{choices.floor === "pedra" && <Check size={14} />}</span><span>Pedra clara</span></button></div>
            </div>
            <div className="option-group"><div className="option-title"><span>02</span><strong>Tom das paredes</strong><small>{labels.wall[choices.wall]}</small></div>
              <div className="swatch-grid"><button className={`swatch-option ${choices.wall === "areia" ? "selected" : ""}`} onClick={() => setChoices({ ...choices, wall: "areia" })} aria-pressed={choices.wall === "areia"}><span className="swatch sand">{choices.wall === "areia" && <Check size={14} />}</span><span>Areia suave</span></button><button className={`swatch-option ${choices.wall === "cal" ? "selected" : ""}`} onClick={() => setChoices({ ...choices, wall: "cal" })} aria-pressed={choices.wall === "cal"}><span className="swatch chalk">{choices.wall === "cal" && <Check size={14} />}</span><span>Branco cal</span></button></div>
            </div>
            <div className="option-group atmosphere"><div className="option-title"><span>03</span><strong>Atmosfera</strong><small>{labels.light[choices.light]}</small></div><div className="light-options">{(["dia", "entardecer", "noite"] as const).map((light) => <button key={light} className={choices.light === light ? "selected" : ""} onClick={() => setChoices({ ...choices, light })} aria-pressed={choices.light === light}><Sun size={15} />{light === "dia" ? "Dia" : light === "entardecer" ? "Pôr do sol" : "Noite"}</button>)}</div></div>
            <div className="panel-note"><Sparkles size={16} /><p>Cada escolha conta uma história.<br /><span>Descubra a sua combinação ideal.</span></p></div>
          </aside>
        </div>
        <div className="experience-bottom">
          <div className="view-switcher" aria-label="Modos de câmera">{modes.map(({ id, label, icon: Icon }) => <button key={id} className={mode === id ? "active" : ""} onClick={() => chooseMode(id)} aria-pressed={mode === id}><Icon size={16} /> <span>{label}</span></button>)}</div>
          {mode === "focus" && <button className="focus-next" onClick={() => setFocus((focus + 1) % hotspots.length)}>{hotspots[focus].title} <ArrowRight size={14} /></button>}
          <button className="toggle-panel" onClick={() => setPanelOpen(!panelOpen)} aria-expanded={panelOpen} aria-controls="curadoria"><SlidersHorizontal size={15} /> {panelOpen ? "Ocultar curadoria" : "Abrir curadoria"} <ChevronDown size={14} className={panelOpen ? "rotate" : ""} /></button>
        </div>
      </section>

      <section className="below">
        <div className="below-copy"><span className="eyebrow"><span className="eyebrow-dot" /> SUA VISÃO, NOSSA INSPIRAÇÃO</span><h2>Todo espaço tem uma <em>história.</em><br />Vamos imaginar a sua?</h2></div>
        <div className="below-action"><p>Transforme suas ideias em um lugar único. Comece pelo seu olhar.</p><button onClick={() => setModalOpen(true)}>Solicitar estudo de projeto <ArrowUpRight size={17} /></button></div>
      </section>
      <footer><span>© ATELIERSPATIAL — ARQUITETURA PARA SENTIR</span><span>FEITO PARA IMAGINAR <span className="footer-star">✳</span></span></footer>
      {modalOpen && <LeadModal choices={choices} onClose={() => setModalOpen(false)} />}
    </main>
  );
}
