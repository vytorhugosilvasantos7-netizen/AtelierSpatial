"use client";

import { useState } from "react";
import { defaultFurniture, edgeKey, isHouse, makeInitialHouse, sides, STORAGE_KEY, type EdgeType, type FloorType, type Furniture, type House, type LightType, type RoomType, type Side } from "@/lib/house";

export function useHouseProject() {
  const [house, setHouse] = useState<House>(makeInitialHouse);
  const [selected, setSelected] = useState({ x: 1, z: 1 });
  const [status, setStatus] = useState("");
  const room = house.rooms.find(item => item.x === selected.x && item.z === selected.z);

  function setRoom(type: RoomType) {
    setHouse(current => {
      const exists = current.rooms.find(item => item.x === selected.x && item.z === selected.z);
      const rooms = exists
        ? current.rooms.map(item => item === exists ? { ...item, type, furniture: defaultFurniture(type) } : item)
        : [...current.rooms, { ...selected, type, furniture: defaultFurniture(type) }];
      const edges = { ...current.edges };
      for (const side of sides) {
        const key = edgeKey(selected.x, selected.z, side);
        if (!(key in edges)) edges[key] = type === "exterior" ? "open" : "wall";
      }
      return { ...current, rooms, edges };
    });
    setStatus("");
  }

  function removeRoom() {
    setHouse(current => {
      const rooms = current.rooms.filter(item => item.x !== selected.x || item.z !== selected.z);
      const retained = new Set(rooms.flatMap(item => sides.map(side => edgeKey(item.x, item.z, side))));
      const edges = Object.fromEntries(Object.entries(current.edges).filter(([key]) => retained.has(key)));
      return { ...current, rooms, edges };
    });
    setStatus("");
  }

  function setFurniture(furniture: Furniture) {
    setHouse(current => ({ ...current, rooms: current.rooms.map(item => item.x === selected.x && item.z === selected.z ? { ...item, furniture } : item) }));
    setStatus("");
  }

  function setEdge(side: Side, value: EdgeType) {
    setHouse(current => ({ ...current, edges: { ...current.edges, [edgeKey(selected.x, selected.z, side)]: value } }));
    setStatus("");
  }

  function setFloor(floor: FloorType) { setHouse(current => ({ ...current, floor })); setStatus(""); }
  function setLight(light: LightType) { setHouse(current => ({ ...current, light })); setStatus(""); }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(house)); setStatus("Projeto salvo neste navegador."); }
    catch { setStatus("Não foi possível salvar. Verifique o armazenamento do navegador."); }
  }
  function load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) { setStatus("Nenhum projeto salvo neste navegador."); return; }
      const parsed: unknown = JSON.parse(saved);
      if (!isHouse(parsed)) { setStatus("O projeto salvo está inválido e não pôde ser aberto."); return; }
      setHouse(parsed);
      setSelected(parsed.rooms[0] ? { x: parsed.rooms[0].x, z: parsed.rooms[0].z } : { x: 0, z: 0 });
      setStatus("Projeto salvo carregado.");
    } catch { setStatus("Não foi possível abrir o projeto salvo neste navegador."); }
  }
  function reset() { setHouse(makeInitialHouse()); setSelected({ x: 1, z: 1 }); setStatus("Projeto inicial restaurado. O projeto salvo não foi alterado."); }

  return { house, selected, setSelected, room, status, setRoom, removeRoom, setFurniture, setEdge, setFloor, setLight, save, load, reset };
}
