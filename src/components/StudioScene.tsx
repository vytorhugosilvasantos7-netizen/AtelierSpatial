"use client";

import { Billboard, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { hotspots, type CameraMode, type Choices } from "@/lib/studio";

type SceneProps = {
  choices: Choices;
  mode: CameraMode;
  focus: number;
  selectedHotspot: string | null;
  onHotspot: (id: string) => void;
  movement: string | null;
};

const views = [
  { position: [-4.6, 3.2, 5.3], target: [-1.4, 0.8, 0] },
  { position: [-4.7, 3.3, 2.4], target: [-3.1, 1.5, -3.2] },
  { position: [4.6, 3.4, 4.7], target: [2, 0.9, -1.6] },
] as const;

function CameraRig({ mode, focus, movement }: Pick<SceneProps, "mode" | "focus" | "movement">) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const transition = useRef(true);
  const keys = useRef(new Set<string>());
  const angle = useRef({ yaw: 0, pitch: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const goal = useRef({ position: new THREE.Vector3(), target: new THREE.Vector3() });

  useEffect(() => {
    const view = mode === "aerial"
      ? { position: [10, 11, 12], target: [0, 0, 0] }
      : mode === "walk"
        ? { position: [0, 1.65, 3], target: [0, 1.65, 2] }
        : views[focus];
    goal.current.position.set(...view.position as [number, number, number]);
    goal.current.target.set(...view.target as [number, number, number]);
    angle.current = { yaw: 0, pitch: 0 };
    transition.current = true;
    keys.current.clear();
  }, [mode, focus]);

  useEffect(() => {
    if (mode !== "walk") return;
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        keys.current.add(key);
      }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clear = () => keys.current.clear();
    const pointerDown = (event: PointerEvent) => {
      drag.current = { x: event.clientX, y: event.clientY };
      gl.domElement.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!drag.current) return;
      angle.current.yaw -= (event.clientX - drag.current.x) * 0.005;
      angle.current.pitch = THREE.MathUtils.clamp(angle.current.pitch - (event.clientY - drag.current.y) * 0.005, -0.75, 0.75);
      drag.current = { x: event.clientX, y: event.clientY };
    };
    const pointerUp = () => { drag.current = null; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    gl.domElement.addEventListener("pointerdown", pointerDown);
    gl.domElement.addEventListener("pointermove", pointerMove);
    gl.domElement.addEventListener("pointerup", pointerUp);
    gl.domElement.addEventListener("pointercancel", pointerUp);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      gl.domElement.removeEventListener("pointerdown", pointerDown);
      gl.domElement.removeEventListener("pointermove", pointerMove);
      gl.domElement.removeEventListener("pointerup", pointerUp);
      gl.domElement.removeEventListener("pointercancel", pointerUp);
      keys.current.clear();
      drag.current = null;
    };
  }, [gl, mode]);

  useFrame((_, delta) => {
    const control = controls.current;
    if (!control) return;
    if (transition.current) {
      const alpha = 1 - Math.exp(-4 * delta);
      camera.position.lerp(goal.current.position, alpha);
      control.target.lerp(goal.current.target, alpha);
      camera.lookAt(control.target);
      if (camera.position.distanceTo(goal.current.position) < 0.03 && control.target.distanceTo(goal.current.target) < 0.03) {
        transition.current = false;
      }
      if (mode !== "walk") control.update();
      return;
    }
    if (mode !== "walk") return;
    const { yaw, pitch } = angle.current;
    const forward = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const direction = new THREE.Vector3();
    if (keys.current.has("w") || keys.current.has("arrowup") || movement === "forward") direction.add(forward);
    if (keys.current.has("s") || keys.current.has("arrowdown") || movement === "back") direction.sub(forward);
    if (keys.current.has("d") || keys.current.has("arrowright") || movement === "right") direction.add(right);
    if (keys.current.has("a") || keys.current.has("arrowleft") || movement === "left") direction.sub(right);
    if (direction.lengthSq()) camera.position.addScaledVector(direction.normalize(), Math.min(delta, 0.05) * 2);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.65, 4.65);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -3.35, 3.35);
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z - Math.cos(yaw) * Math.cos(pitch));
  });

  return <OrbitControls ref={controls} enabled={mode !== "walk"} enableDamping dampingFactor={0.08} minDistance={4} maxDistance={25} maxPolarAngle={Math.PI / 2.05} />;
}

function Box({ position, size, color, roughness = 1 }: { position: [number, number, number]; size: [number, number, number]; color: string; roughness?: number }) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={roughness} /></mesh>;
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.23, 0.16, 0.44, 16]} /><meshStandardMaterial color="#b4a08a" /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = i * Math.PI / 4;
        return <mesh key={i} position={[Math.sin(a) * 0.22, 0.75 + (i % 3) * 0.11, Math.cos(a) * 0.22]} rotation={[Math.cos(a) * 0.48, 0, -Math.sin(a) * 0.48]} castShadow><sphereGeometry args={[0.14, 8, 12]} /><meshStandardMaterial color={i % 2 ? "#52674f" : "#6f7e60"} /></mesh>;
      })}
    </group>
  );
}

function Room({ choices, selectedHotspot, onHotspot }: Pick<SceneProps, "choices" | "selectedHotspot" | "onHotspot">) {
  const floor = choices.floor === "madeira" ? "#bda17b" : "#c9c6b9";
  const wall = choices.wall === "areia" ? "#d8d0bf" : "#efede4";
  const lighting = {
    dia: { ambient: 1.6, sun: 3.2, color: "#fff1d7", background: "#dedbd1" },
    entardecer: { ambient: 1.1, sun: 2.8, color: "#ffba7d", background: "#cfc1ad" },
    noite: { ambient: 0.65, sun: 0.8, color: "#aebfd9", background: "#939a98" },
  }[choices.light];
  return (
    <>
      <color attach="background" args={[lighting.background]} />
      <ambientLight intensity={lighting.ambient} />
      <directionalLight position={[-5, 9, 5]} intensity={lighting.sun} color={lighting.color} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} />
      <pointLight position={[2, 3, -1]} intensity={choices.light === "noite" ? 22 : 4} color="#ffca83" distance={8} />
      <group>
        <Box position={[0, -0.14, 0]} size={[10, 0.28, 8]} color={floor} />
        {choices.floor === "madeira" && Array.from({ length: 19 }, (_, i) => <Box key={i} position={[-4.5 + i * 0.5, 0.005, 0]} size={[0.012, 0.01, 7.98]} color="#a98c6d" />)}
        <Box position={[0, 1.6, -3.95]} size={[10, 3.2, 0.12]} color={wall} />
        <Box position={[-4.95, 1.6, 0]} size={[0.12, 3.2, 8]} color={wall} />
        {/* Window overlays give the cutaway model a calm exterior backdrop. */}
        <Box position={[-2.8, 1.85, -3.87]} size={[3.45, 2.1, 0.04]} color="#b4c1b2" />
        <Box position={[-2.8, 1.85, -3.83]} size={[0.045, 2.15, 0.05]} color="#706d5e" />
        <Box position={[-2.8, 0.82, -3.81]} size={[3.55, 0.06, 0.08]} color="#706d5e" />
        <Box position={[-4.52, 1.85, -3.81]} size={[0.05, 2.1, 0.08]} color="#706d5e" />
        <Box position={[-1.08, 1.85, -3.81]} size={[0.05, 2.1, 0.08]} color="#706d5e" />
        <Box position={[-2.8, 2.91, -3.81]} size={[3.55, 0.06, 0.08]} color="#706d5e" />

        {/* Living room */}
        <Box position={[-1.9, 0.03, 0.85]} size={[4.5, 0.05, 3.15]} color="#e5dece" />
        <Box position={[-2.5, 0.34, 1.55]} size={[2.75, 0.48, 0.9]} color="#d2c5b2" />
        <Box position={[-2.5, 0.73, 1.92]} size={[2.75, 0.55, 0.22]} color="#c6b7a4" />
        <Box position={[-3.72, 0.58, 1.55]} size={[0.28, 0.6, 0.9]} color="#c6b7a4" />
        <Box position={[-1.27, 0.58, 1.55]} size={[0.28, 0.6, 0.9]} color="#c6b7a4" />
        <Box position={[-3.2, 0.65, 1.5]} size={[0.55, 0.18, 0.55]} color="#e8e0d3" />
        <Box position={[-1.8, 0.65, 1.5]} size={[0.55, 0.18, 0.55]} color="#a8927e" />
        <mesh position={[-2.1, 0.38, 0.15]} castShadow><cylinderGeometry args={[0.7, 0.7, 0.09, 32]} /><meshStandardMaterial color="#8f775e" /></mesh>
        <mesh position={[-2.1, 0.2, 0.15]} castShadow><cylinderGeometry args={[0.09, 0.25, 0.35, 16]} /><meshStandardMaterial color="#77644f" /></mesh>
        <mesh position={[-2.1, 0.48, 0.15]}><cylinderGeometry args={[0.11, 0.13, 0.1, 16]} /><meshStandardMaterial color="#d7c4a4" /></mesh>
        <Box position={[-4.1, 0.39, -0.8]} size={[0.85, 0.45, 0.85]} color="#a99279" />
        <Box position={[-4.35, 0.75, -0.8]} size={[0.2, 0.5, 0.85]} color="#a99279" />
        <Plant position={[-4.2, 0, -3.05]} scale={1.3} />
        <Plant position={[-0.3, 0, -3.4]} scale={0.85} />

        {/* Kitchen and dining */}
        <Box position={[2.45, 0.48, -3.45]} size={[4.3, 0.95, 0.85]} color="#a99982" />
        <Box position={[2.45, 0.98, -3.45]} size={[4.4, 0.1, 0.9]} color="#e0d9ca" />
        <Box position={[2.45, 2.35, -3.67]} size={[4.3, 0.85, 0.48]} color="#c3b6a2" />
        {[1.1, 2.2, 3.3].map((x) => <Box key={x} position={[x, 0.5, -3.01]} size={[0.018, 0.8, 0.01]} color="#8b7b68" />)}
        <Box position={[2.1, 0.47, -1.38]} size={[2.8, 0.9, 1]} color="#a99982" />
        <Box position={[2.1, 0.96, -1.38]} size={[2.95, 0.1, 1.1]} color="#e7dfd0" />
        {[1.25, 2.85].map((x) => <group key={x}><mesh position={[x, 2.32, -1.38]}><sphereGeometry args={[0.18, 16, 12]} /><meshStandardMaterial color="#d0b894" emissive="#a67639" emissiveIntensity={choices.light === "noite" ? 0.6 : 0.12} /></mesh><Box position={[x, 2.75, -1.38]} size={[0.02, 0.7, 0.02]} color="#6e6556" /></group>)}
        <Box position={[2.3, 0.72, 1.25]} size={[2.2, 0.12, 1.15]} color="#9b8268" />
        {[1.45, 3.15].map((x) => [0.83, 1.67].map((z) => <Box key={`${x}-${z}`} position={[x, 0.35, z]} size={[0.09, 0.7, 0.09]} color="#76614d" />))}
        {[1.5, 2.3, 3.1].map((x) => <group key={x}><Box position={[x, 0.43, 2.18]} size={[0.55, 0.1, 0.5]} color="#ad9e89" /><Box position={[x, 0.72, 2.4]} size={[0.55, 0.5, 0.08]} color="#ad9e89" /><Box position={[x - 0.2, 0.2, 2.2]} size={[0.07, 0.4, 0.07]} color="#76614d" /><Box position={[x + 0.2, 0.2, 2.2]} size={[0.07, 0.4, 0.07]} color="#76614d" /></group>)}
        <Plant position={[4.35, 0, 3.1]} scale={1.2} />
      </group>
      {hotspots.map((spot) => (
        <Billboard key={spot.id} position={spot.position}>
          <mesh onClick={(event) => { event.stopPropagation(); onHotspot(spot.id); }}>
            <circleGeometry args={[0.22, 32]} />
            <meshBasicMaterial color={selectedHotspot === spot.id ? "#74856a" : "#fbfbf3"} />
          </mesh>
          <mesh position={[0, 0, 0.01]}><planeGeometry args={[0.13, 0.018]} /><meshBasicMaterial color={selectedHotspot === spot.id ? "#ffffff" : "#64745d"} /></mesh>
          <mesh position={[0, 0, 0.01]}><planeGeometry args={[0.018, 0.13]} /><meshBasicMaterial color={selectedHotspot === spot.id ? "#ffffff" : "#64745d"} /></mesh>
        </Billboard>
      ))}
    </>
  );
}

export default function StudioScene(props: SceneProps) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [10, 11, 12], fov: 40 }} gl={{ antialias: true }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}>
      <Suspense fallback={null}>
        <Room choices={props.choices} selectedHotspot={props.selectedHotspot} onHotspot={props.onHotspot} />
        <CameraRig mode={props.mode} focus={props.focus} movement={props.movement} />
      </Suspense>
    </Canvas>
  );
}
