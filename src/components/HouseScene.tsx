"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { CELL_SIZE, GRID_SIZE, type Furniture, type House, type Room, type ViewMode } from "@/lib/house";

type Props = { house: House; selected: { x: number; z: number }; onSelect: (x: number, z: number) => void; mode: ViewMode; movement: string | null };
type Materials = ReturnType<typeof makeMaterials>;

const cube = new THREE.BoxGeometry(1, 1, 1);
const sphere = new THREE.SphereGeometry(1, 16, 12);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 20);
const toWorld = (coordinate: number) => (coordinate - (GRID_SIZE - 1) / 2) * CELL_SIZE;

function makeMaterials() {
  const data = new Uint8Array(8 * 8 * 4);
  for (let i = 0; i < 64; i++) {
    data[i * 4] = 126 + (i * 17 % 5);
    data[i * 4 + 1] = 126 + (i * 11 % 5);
    data[i * 4 + 2] = 255;
    data[i * 4 + 3] = 255;
  }
  const normal = new THREE.DataTexture(data, 8, 8, THREE.RGBAFormat);
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(4, 4);
  normal.needsUpdate = true;
  const material = (color: string, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, normalMap: normal, normalScale: new THREE.Vector2(0.18, 0.18) });
  return {
    normal, wood: material("#ba9d79", 0.48), stone: material("#d4d0c4", 0.3), concrete: material("#b9b8b0", 0.75),
    exterior: material("#a6ad8d"), wall: material("#e8e4d8"), trim: material("#887c6b", 0.55),
    fabric: material("#d6c9b8"), dark: material("#6d6354"), bed: material("#ece5d8"), leaf: material("#728767"),
    glass: new THREE.MeshPhysicalMaterial({ color: "#b7d1d1", metalness: 0.05, roughness: 0.12, transmission: 0.7, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    bulb: new THREE.MeshStandardMaterial({ color: "#f6e8c9", emissive: "#efb95f", emissiveIntensity: 0.2 }),
  };
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const environment = new RoomEnvironment();
    const target = generator.fromScene(environment, 0.04);
    const previous = scene.environment;
    scene.environment = target.texture;
    return () => { scene.environment = previous; target.dispose(); environment.dispose(); generator.dispose(); };
  }, [gl, scene]);
  return null;
}

function Box({ position, size, material, onClick }: { position: [number, number, number]; size: [number, number, number]; material: THREE.Material; onClick?: () => void }) {
  return <mesh position={position} scale={size} geometry={cube} material={material} castShadow receiveShadow onClick={onClick ? event => { event.stopPropagation(); onClick(); } : undefined} />;
}

function Furnishing({ type, materials }: { type: Furniture; materials: Materials }) {
  if (type === "none") return null;
  if (type === "sofa") return <group position={[0, 0, 0.25]}><Box position={[0, 0.32, 0]} size={[1.8, 0.5, 0.72]} material={materials.fabric} /><Box position={[0, 0.65, -0.3]} size={[1.8, 0.55, 0.18]} material={materials.fabric} /><Box position={[-0.8, 0.55, 0]} size={[0.2, 0.4, 0.72]} material={materials.fabric} /><Box position={[0.8, 0.55, 0]} size={[0.2, 0.4, 0.72]} material={materials.fabric} /><Box position={[0, 0.22, 1.05]} size={[0.85, 0.12, 0.55]} material={materials.wood} /></group>;
  if (type === "bed") return <group><Box position={[0, 0.28, 0]} size={[1.55, 0.4, 2.1]} material={materials.wood} /><Box position={[0, 0.53, 0]} size={[1.5, 0.22, 2]} material={materials.bed} /><Box position={[0, 0.7, -0.9]} size={[1.65, 0.8, 0.12]} material={materials.trim} /><Box position={[0, 0.68, 0.35]} size={[1.5, 0.12, 1.2]} material={materials.fabric} /><Box position={[-0.37, 0.68, -0.6]} size={[0.6, 0.12, 0.36]} material={materials.bed} /><Box position={[0.37, 0.68, -0.6]} size={[0.6, 0.12, 0.36]} material={materials.bed} /></group>;
  if (type === "counter") return <group><Box position={[0, 0.47, 0]} size={[1.8, 0.9, 0.75]} material={materials.wood} /><Box position={[0, 0.96, 0]} size={[1.9, 0.1, 0.85]} material={materials.stone} /><Box position={[0, 0.53, -1.05]} size={[2.3, 1, 0.55]} material={materials.trim} /><Box position={[0, 1.08, -1.05]} size={[2.4, 0.1, 0.6]} material={materials.stone} /></group>;
  if (type === "table") return <group><Box position={[0, 0.75, 0]} size={[1.5, 0.1, 0.9]} material={materials.wood} />{[-0.6, 0.6].flatMap(x => [-0.3, 0.3].map(z => <Box key={`${x}:${z}`} position={[x, 0.37, z]} size={[0.08, 0.75, 0.08]} material={materials.dark} />))}<Box position={[0, 0.4, 0.95]} size={[0.6, 0.12, 0.55]} material={materials.fabric} /><Box position={[0, 0.4, -0.95]} size={[0.6, 0.12, 0.55]} material={materials.fabric} /></group>;
  return <group><mesh geometry={cylinder} material={materials.trim} position={[0, 0.2, 0]} scale={[0.24, 0.4, 0.24]} castShadow /><mesh geometry={sphere} material={materials.leaf} position={[0, 0.8, 0]} scale={[0.45, 0.55, 0.45]} castShadow /><mesh geometry={sphere} material={materials.leaf} position={[0.25, 1.1, 0]} scale={[0.3, 0.4, 0.3]} castShadow /></group>;
}

function RoomModule({ room, materials, floor, selected, onSelect, night }: { room: Room; materials: Materials; floor: House["floor"]; selected: boolean; onSelect: () => void; night: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (group.current) group.current.scale.y = THREE.MathUtils.damp(group.current.scale.y, 1, 7, delta); });
  return <group ref={group} position={[toWorld(room.x), 0, toWorld(room.z)]} scale={[1, 0.02, 1]}>
    <Box position={[0, 0.06, 0]} size={[2.94, 0.12, 2.94]} material={room.type === "exterior" ? materials.exterior : materials[floor]} onClick={onSelect} />
    {selected && <mesh position={[0, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.12, 0.16, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.75} /></mesh>}
    <group position={[0, 0.12, 0]}><Furnishing type={room.furniture} materials={materials} /></group>
    {room.type !== "exterior" && <><mesh position={[0, 2.55, 0]} geometry={sphere} scale={[0.12, 0.12, 0.12]} material={materials.bulb} />{night && <pointLight position={[0, 2.4, 0]} intensity={8} distance={5} color="#ffd89b" />}</>}
  </group>;
}

function Door({ materials }: { materials: Materials }) {
  const pivot = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (pivot.current) pivot.current.rotation.y = THREE.MathUtils.damp(pivot.current.rotation.y, -0.8, 3, delta); });
  return <group ref={pivot} position={[-0.47, 0, 0]}><Box position={[0.45, 1.05, 0]} size={[0.9, 2.1, 0.07]} material={materials.wood} /><mesh geometry={sphere} material={materials.dark} position={[0.79, 1, 0.06]} scale={[0.04, 0.04, 0.04]} /></group>;
}

function WallEdge({ edge, kind, materials }: { edge: string; kind: House["edges"][string]; materials: Materials }) {
  if (kind === "open") return null;
  const [axis, xText, zText] = edge.split(":");
  const x = Number(xText); const z = Number(zText);
  const position: [number, number, number] = axis === "h" ? [toWorld(x), 0, toWorld(z) - CELL_SIZE / 2] : [toWorld(x) - CELL_SIZE / 2, 0, toWorld(z)];
  return <group position={position} rotation={[0, axis === "v" ? Math.PI / 2 : 0, 0]}>
    {kind === "wall" ? <Box position={[0, 1.35, 0]} size={[3, 2.7, 0.12]} material={materials.wall} /> : <>
      <Box position={[-1, 1.35, 0]} size={[1, 2.7, 0.12]} material={materials.wall} />
      <Box position={[1, 1.35, 0]} size={[1, 2.7, 0.12]} material={materials.wall} />
      <Box position={[0, 2.4, 0]} size={[1, 0.6, 0.12]} material={materials.wall} />
      {kind === "window" ? <><Box position={[0, 0.5, 0]} size={[1, 1, 0.12]} material={materials.wall} /><Box position={[0, 1.55, 0]} size={[0.94, 1.05, 0.05]} material={materials.glass} /><Box position={[0, 1.55, 0]} size={[0.035, 1.05, 0.09]} material={materials.trim} /></> : <Door materials={materials} />}
    </>}
  </group>;
}

function CameraRig({ mode, selected, movement }: Pick<Props, "mode" | "selected" | "movement">) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const transition = useRef(true);
  const goal = useRef({ position: new THREE.Vector3(), target: new THREE.Vector3() });
  const angle = useRef({ yaw: 0, pitch: 0 });
  const keys = useRef(new Set<string>());
  const drag = useRef<{ x: number; y: number } | null>(null);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const cell = selectedRef.current;
    if (mode === "plan") { goal.current.position.set(0, 25, 0.01); goal.current.target.set(0, 0, 0); }
    else if (mode === "orbit") { goal.current.position.set(17, 18, 21); goal.current.target.set(0, 0, 0); }
    else { goal.current.position.set(toWorld(cell.x), 1.7, toWorld(cell.z) + 0.65); goal.current.target.set(toWorld(cell.x), 1.7, toWorld(cell.z) - 0.35); }
    angle.current = { yaw: 0, pitch: 0 };
    keys.current.clear();
    transition.current = true;
  }, [mode]);
  useEffect(() => {
    if (mode !== "walk") return;
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) { event.preventDefault(); keys.current.add(key); }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clear = () => keys.current.clear();
    const pointerDown = (event: PointerEvent) => { drag.current = { x: event.clientX, y: event.clientY }; gl.domElement.setPointerCapture(event.pointerId); };
    const pointerMove = (event: PointerEvent) => { if (drag.current) { angle.current.yaw -= (event.clientX - drag.current.x) * 0.005; angle.current.pitch = THREE.MathUtils.clamp(angle.current.pitch - (event.clientY - drag.current.y) * 0.005, -0.8, 0.8); drag.current = { x: event.clientX, y: event.clientY }; } };
    const pointerUp = () => { drag.current = null; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", clear);
    gl.domElement.addEventListener("pointerdown", pointerDown); gl.domElement.addEventListener("pointermove", pointerMove); gl.domElement.addEventListener("pointerup", pointerUp); gl.domElement.addEventListener("pointercancel", pointerUp);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); gl.domElement.removeEventListener("pointerdown", pointerDown); gl.domElement.removeEventListener("pointermove", pointerMove); gl.domElement.removeEventListener("pointerup", pointerUp); gl.domElement.removeEventListener("pointercancel", pointerUp); keys.current.clear(); drag.current = null; };
  }, [gl, mode]);
  useFrame((_, delta) => {
    const control = controls.current;
    if (!control) return;
    if (transition.current) {
      const alpha = 1 - Math.exp(-4 * delta);
      camera.position.lerp(goal.current.position, alpha); control.target.lerp(goal.current.target, alpha); camera.lookAt(control.target);
      if (camera.position.distanceTo(goal.current.position) < 0.03 && control.target.distanceTo(goal.current.target) < 0.03) transition.current = false;
      if (mode !== "walk") control.update();
      return;
    }
    if (mode !== "walk") return;
    const { yaw, pitch } = angle.current;
    let forward = 0; let sideways = 0;
    if (keys.current.has("w") || keys.current.has("arrowup") || movement === "forward") forward++;
    if (keys.current.has("s") || keys.current.has("arrowdown") || movement === "back") forward--;
    if (keys.current.has("d") || keys.current.has("arrowright") || movement === "right") sideways++;
    if (keys.current.has("a") || keys.current.has("arrowleft") || movement === "left") sideways--;
    const length = Math.hypot(forward, sideways) || 1;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x + (Math.sin(yaw) * forward + Math.cos(yaw) * sideways) / length * Math.min(delta, 0.05) * 2.2, -7.3, 7.3);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + (-Math.cos(yaw) * forward + Math.sin(yaw) * sideways) / length * Math.min(delta, 0.05) * 2.2, -7.3, 7.3);
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z - Math.cos(yaw) * Math.cos(pitch));
  });
  return <OrbitControls ref={controls} enabled={mode !== "walk"} enableDamping dampingFactor={0.08} minDistance={5} maxDistance={40} maxPolarAngle={Math.PI / 2.05} />;
}

function World({ house, selected, onSelect, mode, movement }: Props) {
  const materials = useMemo(makeMaterials, []);
  useEffect(() => () => { Object.values(materials).forEach(item => item.dispose()); }, [materials]);
  useEffect(() => { materials.bulb.emissiveIntensity = house.light === "night" ? 2 : 0.2; }, [house.light, materials]);
  const lighting = { day: { ambient: 1.15, sun: 3.2, color: "#fff1d8", background: "#e5e5dc" }, sunset: { ambient: 0.8, sun: 2.8, color: "#ffbf87", background: "#d8c8b7" }, night: { ambient: 0.35, sun: 0.5, color: "#a9bbdd", background: "#9da5a2" } }[house.light];
  return <>
    <color attach="background" args={[lighting.background]} />
    <Environment />
    <ambientLight intensity={lighting.ambient} />
    <directionalLight position={[-8, 18, 9]} intensity={lighting.sun} color={lighting.color} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-bias={-0.0003} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#d5d8ce" roughness={1} /></mesh>
    <gridHelper args={[GRID_SIZE * CELL_SIZE, GRID_SIZE, "#a9b0a2", "#bfc5ba"]} position={[0, 0.015, 0]} />
    {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => {
      const x = index % GRID_SIZE; const z = Math.floor(index / GRID_SIZE);
      return <mesh key={`${x}:${z}`} position={[toWorld(x), 0.025, toWorld(z)]} rotation={[-Math.PI / 2, 0, 0]} onClick={mode === "walk" ? undefined : event => { event.stopPropagation(); onSelect(x, z); }}><planeGeometry args={[2.94, 2.94]} /><meshBasicMaterial color={selected.x === x && selected.z === z ? "#a5b79e" : "#ffffff"} transparent opacity={selected.x === x && selected.z === z ? 0.22 : 0.025} depthWrite={false} /></mesh>;
    })}
    {house.rooms.map(room => <RoomModule key={`${room.x}:${room.z}`} room={room} materials={materials} floor={house.floor} selected={room.x === selected.x && room.z === selected.z} onSelect={() => { if (mode !== "walk") onSelect(room.x, room.z); }} night={house.light === "night"} />)}
    {Object.entries(house.edges).map(([edge, kind]) => <WallEdge key={edge} edge={edge} kind={kind} materials={materials} />)}
    <CameraRig mode={mode} selected={selected} movement={movement} />
  </>;
}

export default function HouseScene(props: Props) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: [17, 18, 21], fov: 40 }} gl={{ antialias: true }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}><World {...props} /></Canvas>;
}
