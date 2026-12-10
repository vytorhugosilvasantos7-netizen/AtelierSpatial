export const GRID_SIZE = 5;
export const CELL_SIZE = 3;
export const STORAGE_KEY = "atelier-spatial-house-v1";

export const roomLabels = {
  sala: "Sala",
  cozinha: "Cozinha",
  quarto: "Quarto",
  banheiro: "Banheiro",
  exterior: "Área externa",
} as const;
export const furnitureLabels = {
  none: "Sem móvel",
  sofa: "Sofá",
  table: "Mesa",
  bed: "Cama",
  counter: "Bancada",
  plant: "Planta",
} as const;
export const edgeLabels = { wall: "Parede", door: "Porta", window: "Janela", open: "Aberto" } as const;
export const floorLabels = { wood: "Carvalho", stone: "Pedra clara", concrete: "Cimento" } as const;
export const lightLabels = { day: "Dia", sunset: "Pôr do sol", night: "Noite" } as const;

export type RoomType = keyof typeof roomLabels;
export type Furniture = keyof typeof furnitureLabels;
export type EdgeType = keyof typeof edgeLabels;
export type FloorType = keyof typeof floorLabels;
export type LightType = keyof typeof lightLabels;
export type ViewMode = "plan" | "orbit" | "walk";
export type Side = "north" | "east" | "south" | "west";
export type Room = { x: number; z: number; type: RoomType; furniture: Furniture };
export type House = { version: 1; rooms: Room[]; edges: Record<string, EdgeType>; floor: FloorType; light: LightType };

export const sideLabels: Record<Side, string> = { north: "Superior", east: "Direita", south: "Inferior", west: "Esquerda" };

export function edgeKey(x: number, z: number, side: Side): string {
  if (side === "north") return `h:${x}:${z}`;
  if (side === "south") return `h:${x}:${z + 1}`;
  if (side === "west") return `v:${x}:${z}`;
  return `v:${x + 1}:${z}`;
}

export const sides: Side[] = ["north", "east", "south", "west"];

export function defaultFurniture(type: RoomType): Furniture {
  return { sala: "sofa", cozinha: "counter", quarto: "bed", banheiro: "none", exterior: "plant" }[type] as Furniture;
}

export function makeInitialHouse(): House {
  const rooms: Room[] = [
    { x: 1, z: 1, type: "sala", furniture: "sofa" },
    { x: 2, z: 1, type: "cozinha", furniture: "counter" },
    { x: 1, z: 2, type: "quarto", furniture: "bed" },
    { x: 2, z: 2, type: "exterior", furniture: "plant" },
  ];
  const edges: Record<string, EdgeType> = {};
  for (const room of rooms) for (const side of sides) edges[edgeKey(room.x, room.z, side)] = "wall";
  edges[edgeKey(1, 1, "east")] = "open";
  edges[edgeKey(1, 1, "south")] = "door";
  edges[edgeKey(2, 1, "south")] = "open";
  edges[edgeKey(1, 2, "east")] = "door";
  edges[edgeKey(1, 1, "north")] = "window";
  edges[edgeKey(2, 1, "north")] = "window";
  edges[edgeKey(2, 2, "south")] = "open";
  edges[edgeKey(2, 2, "east")] = "open";
  return { version: 1, rooms, edges, floor: "wood", light: "day" };
}

export function isHouse(value: unknown): value is House {
  if (!value || typeof value !== "object") return false;
  const house = value as Record<string, unknown>;
  if (house.version !== 1 || !Array.isArray(house.rooms) || house.rooms.length > GRID_SIZE * GRID_SIZE ||
      typeof house.floor !== "string" || !Object.hasOwn(floorLabels, house.floor) ||
      typeof house.light !== "string" || !Object.hasOwn(lightLabels, house.light) ||
      !house.edges || typeof house.edges !== "object" || Array.isArray(house.edges)) return false;
  const positions = new Set<string>();
  for (const item of house.rooms) {
    if (!item || typeof item !== "object") return false;
    const room = item as Record<string, unknown>;
    if (!Number.isInteger(room.x) || !Number.isInteger(room.z) ||
        (room.x as number) < 0 || (room.x as number) >= GRID_SIZE ||
        (room.z as number) < 0 || (room.z as number) >= GRID_SIZE ||
        typeof room.type !== "string" || !Object.hasOwn(roomLabels, room.type) ||
        typeof room.furniture !== "string" || !Object.hasOwn(furnitureLabels, room.furniture)) return false;
    const key = `${room.x}:${room.z}`;
    if (positions.has(key)) return false;
    positions.add(key);
  }
  const validEdges = new Set((house.rooms as Room[]).flatMap(room => sides.map(side => edgeKey(room.x, room.z, side))));
  return Object.entries(house.edges).every(([key, edge]) => validEdges.has(key) && typeof edge === "string" && Object.hasOwn(edgeLabels, edge)) &&
    [...validEdges].every(key => Object.hasOwn(house.edges as object, key));
}
