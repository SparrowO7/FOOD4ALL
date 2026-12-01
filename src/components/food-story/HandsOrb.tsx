'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three';
import { ease, handPoint, type StoryState } from './model';

function Palm({ side }: { side: number }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    for (let part = 0; part < 7; part++) {
      const n = part === 0 ? 16 : 10, m = part === 0 ? 12 : 8;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = handPoint(side, part, i / n, j / m), b = handPoint(side, part, (i + 1) / n, j / m);
        const c = handPoint(side, part, (i + 1) / n, (j + 1) / m), d = handPoint(side, part, i / n, (j + 1) / m);
        vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray());
      }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(vertices, 3)); g.computeVertexNormals(); return g;
  }, [side]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#476854" roughness={.86} flatShading side={2} /></mesh>;
}
export function CuppedHands() { return <group rotation={[.6, 0, 0]}><Palm side={-1} /><Palm side={1} /></group>; }

export default function HandsOrb({ state }: { state: React.RefObject<StoryState> }) {
  const hero = useRef<Group>(null), chain = useRef<Group>(null), orb = useRef<Mesh>(null), trail = useRef<Group>(null);
  const path = useMemo(() => new CatmullRomCurve3([new Vector3(-2.2, .15, 0), new Vector3(-1.1, .95, -.2), new Vector3(0, .15, 0), new Vector3(1.1, .95, -.2), new Vector3(2.2, .15, 0)]), []);
  useFrame(({ clock }) => {
    const { chapter, progress } = state.current;
    if (hero.current) hero.current.visible = chapter === 0 && progress > .78;
    if (chain.current) chain.current.visible = chapter === 1;
    if (trail.current) trail.current.visible = chapter === 1;
    if (orb.current) {
      orb.current.visible = chapter < 2 || progress < .2;
      if (chapter === 1) orb.current.position.copy(path.getPoint(ease(progress)));
      else orb.current.position.set(0, chapter === 2 ? .5 - ease(progress / .2) * 2.4 : .55 + Math.sin(clock.elapsedTime) * .07, 0);
      orb.current.scale.setScalar(chapter === 2 ? .21 * (1 - ease(progress / .2)) + .05 : .22);
      orb.current.rotation.y = clock.elapsedTime * .24;
    }
  });
  return <>
    <group ref={hero}><CuppedHands /></group>
    <group ref={chain}>{[-2.2, 0, 2.2].map(x => <group key={x} position={[x, -.38, 0]} scale={.48}><CuppedHands /></group>)}</group>
    <group ref={trail}><Line points={path.getPoints(80)} color="#bb8346" transparent opacity={.24} lineWidth={1} /></group>
    <mesh ref={orb}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#bf7735" emissive="#ff9b36" emissiveIntensity={1.3} toneMapped={false} roughness={.3} /></mesh>
  </>;
}
