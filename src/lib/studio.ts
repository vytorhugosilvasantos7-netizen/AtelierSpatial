export type CameraMode = "aerial" | "walk" | "focus";
export type Floor = "madeira" | "pedra";
export type Wall = "areia" | "cal";
export type Light = "dia" | "entardecer" | "noite";

export type Choices = {
  floor: Floor;
  wall: Wall;
  light: Light;
};

export const initialChoices: Choices = {
  floor: "madeira",
  wall: "areia",
  light: "dia",
};

export const labels = {
  floor: { madeira: "Carvalho natural", pedra: "Pedra clara" },
  wall: { areia: "Areia suave", cal: "Branco cal" },
  light: { dia: "Luz do dia", entardecer: "Entardecer", noite: "Noturno" },
};

export const hotspots = [
  {
    id: "living",
    number: "01",
    title: "Estar integrado",
    subtitle: "CONVIVER COM LEVEZA",
    description: "Uma composição aberta aproxima estar, jantar e cozinha, mantendo a circulação livre e fluida.",
    position: [-1.4, 1.15, 0.6] as [number, number, number],
  },
  {
    id: "light",
    number: "02",
    title: "Luz que transforma",
    subtitle: "ARQUITETURA NATURAL",
    description: "A grande abertura traz luz natural para o interior e cria uma conexão tranquila com a paisagem.",
    position: [-3.6, 2.15, -3.55] as [number, number, number],
  },
  {
    id: "kitchen",
    number: "03",
    title: "Cozinha essencial",
    subtitle: "FUNCIONALIDADE E FORMA",
    description: "Marcenaria de linhas limpas e uma ilha central tornam o cotidiano parte da arquitetura.",
    position: [2.4, 1.25, -1.65] as [number, number, number],
  },
] as const;
