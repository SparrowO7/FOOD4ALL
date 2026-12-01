'use client';
import {useEffect,useRef} from 'react';
import {mountReference} from './mount-reference';
export default function LoadingGlobe(){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{if(!canvas.current)return;try{return mountReference(canvas.current);}catch(error){console.warn('Loading globe unavailable',error);}},[]);
 return <div className="journey-globe"><canvas ref={canvas} aria-hidden="true"/></div>;
}
