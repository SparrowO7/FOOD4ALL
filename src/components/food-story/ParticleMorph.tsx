'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, ShaderMaterial, Vector2 } from 'three';
import { ease, handPoint, random, type StoryState } from './model';

export default function ParticleMorph({ state, mobile }: { state: React.RefObject<StoryState>; mobile: boolean }) {
  const material = useRef<ShaderMaterial>(null);
  const count = mobile ? 5000 : 10000;
  const data = useMemo(() => {
    const rand = random();
    const scatter = new Float32Array(count * 3), hands = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      scatter.set([(rand() - .5) * 6, (rand() - .5) * 4.2, (rand() - .5) * 2.6], i * 3);
      const p = handPoint(i % 2 ? 1 : -1, rand() < .45 ? 0 : 1 + Math.floor(rand() * 6), rand(), rand());
      hands.set(p.toArray(), i * 3);
    }
    return { scatter, hands };
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uMorph: { value: 0 }, uAlpha: { value: 1 }, uPointer: { value: new Vector2(20, 20) } }), []);
  useFrame(({ clock }) => {
    if (!material.current) return;
    const s = state.current;
    const live = material.current.uniforms;
    live.uTime.value = clock.elapsedTime;
    live.uMorph.value = ease(s.progress / .65);
    live.uAlpha.value = s.chapter === 0 ? 1 - ease((s.progress - .78) / .22) * .8 : 0;
    live.uPointer.value.lerp(new Vector2(...s.pointer), .06);
  });
  return <points frustumCulled={false} rotation={[.6, 0, 0]}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[data.scatter, 3]} />
      <bufferAttribute attach="attributes-target" args={[data.hands, 3]} />
    </bufferGeometry>
    <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending}
      vertexShader={`attribute vec3 target; uniform float uTime,uMorph; uniform vec2 uPointer; varying float vLight;
        void main(){vec3 drift=position; drift.x+=sin(uTime*.35+position.y*2.)*.17; drift.y+=cos(uTime*.4+position.x)*.16; vec3 p=mix(drift,target,uMorph); p.y+=sin(uTime*.8+position.x)*.025;
        vec2 delta=p.xy-uPointer; float d=length(delta); p.xy+=normalize(delta+vec2(.001))*.16*exp(-d*d*2.);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        gl_PointSize=min(3.2,14./-mv.z); vLight=.35+.65*fract(position.x*13.7);}`}
      fragmentShader={`uniform float uAlpha; varying float vLight; void main(){float d=length(gl_PointCoord-.5); if(d>.5)discard;
        vec3 color=mix(vec3(.21,.39,.28),vec3(.71,.95,.23),vLight*.65);
        gl_FragColor=vec4(color,(1.-smoothstep(.12,.5,d))*uAlpha*.85);}`} />
  </points>;
}
