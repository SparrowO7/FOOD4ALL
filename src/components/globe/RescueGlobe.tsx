 'use client';
import {useEffect,useRef} from 'react';
import {mountGlobe} from './mount-globe';
export default function RescueGlobe(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{if(!ref.current)return;try{return mountGlobe(ref.current);}catch{/* Headline/actions remain usable without WebGL. */}},[]);
 return <div><canvas ref={ref} aria-hidden="true"/></div>;
}
