'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, InstancedMesh, Object3D, Vector3 } from 'three';
import { ease, random, type StoryState } from './model';

export default function SeedTree({ state }: { state: React.RefObject<StoryState> }) {
  const group = useRef<Group>(null), branches = useRef<InstancedMesh>(null), leaves = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const tree = useMemo(() => {
    const rand = random(81), limbs: { a: Vector3; b: Vector3; depth: number; radius: number }[] = [], buds: Vector3[] = [];
    function grow(a: Vector3, direction: Vector3, length: number, radius: number, depth: number) {
      const b = a.clone().addScaledVector(direction, length);
      limbs.push({ a, b, depth, radius });
      if (depth >= 5) { for (let i = 0; i < 2; i++) buds.push(b.clone().add(new Vector3((rand() - .5) * .4, rand() * .22, (rand() - .5) * .4))); return; }
      for (let i = 0; i < 3; i++) {
        const angle = i * Math.PI * 2 / 3 + rand() * 1.4 + depth;
        const next = direction.clone().multiplyScalar(.8).add(new Vector3(Math.cos(angle) * .95, .05 + rand() * .35, Math.sin(angle) * .95)).normalize();
        grow(b, next, length * (.65 + rand() * .12), radius * .61, depth + 1);
      }
    }
    grow(new Vector3(0, -1.9, 0), new Vector3(.05, 1, 0).normalize(), 1.15, .13, 0);
    return { limbs, buds };
  }, []);
  useFrame(({ clock }) => {
    const s = state.current;
    if (!group.current || !branches.current || !leaves.current) return;
    group.current.visible = s.chapter === 2;
    if (s.chapter !== 2) return;
    group.current.rotation.y = Math.sin(clock.elapsedTime * .12) * .12;
    const growth = ease((s.progress - .12) / .72);
    tree.limbs.forEach((limb, i) => {
      const t = ease(growth * 7 - limb.depth);
      const direction = limb.b.clone().sub(limb.a);
      dummy.position.copy(limb.a).addScaledVector(direction, t * .5);
      dummy.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
      dummy.scale.set(limb.radius * Math.max(t, .001), direction.length() * Math.max(t, .001), limb.radius * Math.max(t, .001));
      dummy.updateMatrix(); branches.current!.setMatrixAt(i, dummy.matrix);
    });
    tree.buds.forEach((p, i) => {
      const t = ease((growth - .64) / .36 - (i % 7) * .025);
      dummy.position.copy(p); dummy.rotation.set(.4, i * 2.4, .5);
      dummy.scale.set(.043 * t, .079 * t, .035 * t); dummy.updateMatrix(); leaves.current!.setMatrixAt(i, dummy.matrix);
    });
    branches.current.instanceMatrix.needsUpdate = true; leaves.current.instanceMatrix.needsUpdate = true;
  });
  return <group ref={group}>
    <instancedMesh ref={branches} args={[undefined, undefined, tree.limbs.length]} frustumCulled={false}><cylinderGeometry args={[.65, 1, 1, 5]} /><meshStandardMaterial color="#54744d" roughness={.9} flatShading /></instancedMesh>
    <instancedMesh ref={leaves} args={[undefined, undefined, tree.buds.length]} frustumCulled={false}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#8cad45" emissive="#94c52c" emissiveIntensity={.55} toneMapped={false} /></instancedMesh>
    <mesh position={[0, -1.95, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.25, 1.55, 60]} /><meshBasicMaterial color="#416337" transparent opacity={.17} /></mesh>
  </group>;
}
