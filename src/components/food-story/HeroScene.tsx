'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Vector3 } from 'three';
import ParticleMorph from './ParticleMorph';
import HandsOrb from './HandsOrb';
import SeedTree from './SeedTree';
import ScrollController from './ScrollController';
import type { StoryState } from './model';

function CameraDrift({ state }: { state: React.RefObject<StoryState> }) {
  const target = useRef(new Vector3());
  useFrame(({ camera }, delta) => {
    const { chapter, progress } = state.current;
    target.current.set(chapter === 1 ? Math.sin((progress - .5) * Math.PI) * .22 : 0, chapter === 2 ? .55 : .45, 7.7);
    camera.position.lerp(target.current, 1 - Math.exp(-delta * 4)); camera.lookAt(0, chapter === 2 ? .2 : 0, 0);
  });
  return null;
}
export default function HeroScene() {
  const state = useRef<StoryState>({ chapter: 0, progress: 0, pointer: [20, 20], active: true });
  const layer = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true), [mobile] = useState(() => innerWidth < 768);
  const [failed, setFailed] = useState(false);
  const onActive = useCallback((value: boolean) => setActive(value), []);
  useEffect(() => {
    if (!failed) document.querySelector('.new-landing')?.classList.add('food-story-ready');
    return () => document.querySelector('.new-landing')?.classList.remove('food-story-ready');
  }, [failed]);
  if (failed) return null;
  return <>
    <div ref={layer} className="food-story-canvas" aria-hidden="true">
      <Canvas dpr={[1, mobile ? 1 : 1.5]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, .45, 7.7], fov: 39 }} gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
        onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true }); }}>
        <ambientLight intensity={.9} /><directionalLight position={[3, 5, 4]} intensity={2.6} color="#e9f3ce" /><pointLight position={[0, 1, 2]} intensity={6} color="#ffba69" />
        <CameraDrift state={state} /><ParticleMorph state={state} mobile={mobile} /><HandsOrb state={state} /><SeedTree state={state} />
        {!mobile && <EffectComposer multisampling={0}><Bloom luminanceThreshold={1} intensity={.4} mipmapBlur /></EffectComposer>}
      </Canvas>
    </div>
    <ScrollController state={state} layer={layer} onActive={onActive} />
  </>;
}
