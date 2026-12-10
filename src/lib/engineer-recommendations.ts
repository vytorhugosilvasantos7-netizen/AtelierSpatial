import { CELL_SIZE, type House } from "./house";
import type { Specialty } from "./engineer-directory";

export const specialtyLabels: Record<Specialty, string> = {
  civil: "Engenharia civil",
  structural: "Engenharia estrutural",
  electrical: "Engenharia elétrica",
  hydraulic: "Engenharia hidráulica e sanitária",
};

export type ProjectScope = {
  area: number;
  rooms: number;
  indoorRooms: number;
  wetRooms: number;
  openings: number;
  floors: number;
};

export function analyzeProject(house: Pick<House, "rooms" | "edges">): ProjectScope {
  const rooms = house.rooms.length;
  return {
    area: rooms * CELL_SIZE * CELL_SIZE,
    rooms,
    indoorRooms: house.rooms.filter(room => room.type !== "exterior").length,
    wetRooms: house.rooms.filter(room => room.type === "cozinha" || room.type === "banheiro").length,
    openings: Object.values(house.edges).filter(edge => edge === "door" || edge === "window").length,
    floors: rooms ? 1 : 0,
  };
}

export function reasonsForScope(scope: ProjectScope): Partial<Record<Specialty, string>> {
  if (!scope.rooms) return {};
  const reasons: Partial<Record<Specialty, string>> = {
    civil: `Planejamento geral para ${scope.area} m² estimados em ${scope.floors} pavimento.`,
  };
  if (scope.indoorRooms) {
    reasons.structural = `Avaliação estrutural de ${scope.indoorRooms} módulos internos e ${scope.openings} portas ou janelas.`;
    reasons.electrical = `Planejamento elétrico para ${scope.indoorRooms} módulos internos.`;
  }
  if (scope.wetRooms) reasons.hydraulic = `Instalações para ${scope.wetRooms} ${scope.wetRooms === 1 ? "cozinha ou banheiro" : "cozinhas ou banheiros"}.`;
  return reasons;
}
