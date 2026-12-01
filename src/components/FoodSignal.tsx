'use client';
import {useEffect, useRef} from 'react';

/** Small canvas scene: a food batch passing through a living network. */
export default function FoodSignal(){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  const ctx=el.getContext('2d');if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer={x:0,y:0};let frame=0,raf=0,width=0,height=0,dpr=1,visible=true;
  const resize=()=>{const box=el.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);width=box.width;height=box.height;el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();};
  const onPointer=(e:PointerEvent)=>{const r=el.getBoundingClientRect();pointer.x=(e.clientX-r.left-r.width/2)/r.width;pointer.y=(e.clientY-r.top-r.height/2)/r.height;if(motion.matches)draw();};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible&&!motion.matches)tick();});observer.observe(el);
  const ro=new ResizeObserver(resize);ro.observe(el);
  function draw(){if(!ctx||!width||!height)return;ctx.clearRect(0,0,width,height);const cx=width*.51+pointer.x*15,cy=height*.49+pointer.y*12;const scale=Math.min(width,height);const ring=scale*.31;
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*.5);glow.addColorStop(0,'#a7ec66');glow.addColorStop(.24,'#91d64c66');glow.addColorStop(1,'#83d44e00');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
   ctx.save();ctx.translate(cx,cy);
   for(let i=0;i<3;i++){const radius=ring*(.7+i*.21);ctx.beginPath();ctx.ellipse(0,0,radius,radius*.52,-.35,0,Math.PI*2);ctx.strokeStyle=i===1?'#a8e87668':'#a8e87632';ctx.lineWidth=i===1?1.6:1;ctx.stroke();}
   const count=36;for(let i=0;i<count;i++){const a=i/count*Math.PI*2+frame*.001*(i%2?1:-1);const r=ring*(.88+(i%3)*.09),x=Math.cos(a)*r,y=Math.sin(a)*r*.52;ctx.beginPath();ctx.arc(x,y,i%7===0?3.3:1.7,0,Math.PI*2);ctx.fillStyle=i%7===0?'#efffb1':'#94d65d91';ctx.fill();}
   const pts=[[-ring*.82,-ring*.12],[ring*.87,-ring*.25],[ring*.29,ring*.62]];pts.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#d8ff9a';ctx.fill();ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.strokeStyle='#d8ff9a88';ctx.stroke();if(i<2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(pts[i+1][0],pts[i+1][1]);ctx.strokeStyle='#c6f79055';ctx.setLineDash([4,7]);ctx.stroke();ctx.setLineDash([]);}});
   ctx.restore();
  }
  function tick(){cancelAnimationFrame(raf);if(!visible||motion.matches)return;frame++;draw();raf=requestAnimationFrame(tick);}
  const onMotion=()=>{cancelAnimationFrame(raf);draw();if(!motion.matches)tick();};
  el.addEventListener('pointermove',onPointer);motion.addEventListener('change',onMotion);resize();if(!motion.matches)tick();
  return()=>{visible=false;cancelAnimationFrame(raf);observer.disconnect();ro.disconnect();el.removeEventListener('pointermove',onPointer);motion.removeEventListener('change',onMotion);};
 },[]);
 return <canvas ref={canvas} className="signal-canvas" aria-hidden="true"/>;
}
