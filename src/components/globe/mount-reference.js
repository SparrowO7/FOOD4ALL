import * as THREE from 'three';

export function mountReference(canvas) {
const host=canvas.parentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07110d, 0.035);
const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
cam.position.set(0, 0, 9);

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const key = new THREE.PointLight(0x3ddc97, 60, 30); key.position.set(4, 4, 6); scene.add(key);
const rim = new THREE.PointLight(0xff6b8b, 40, 30); rim.position.set(-5, -3, 2); scene.add(rim);

// Globe = the bridge between everyone
const world = new THREE.Group(); scene.add(world);
const R = 2.4;
world.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 64),
  new THREE.MeshStandardMaterial({ color: 0x0c2a1f, roughness: .6, metalness: .3 })));
world.add(new THREE.Mesh(new THREE.IcosahedronGeometry(R * 1.01, 4),
  new THREE.MeshBasicMaterial({ color: 0x3ddc97, wireframe: true, transparent: true, opacity: .12 })));
const glow = new THREE.Mesh(new THREE.SphereGeometry(R * 1.15, 32, 32),
  new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 n;void main(){float i=pow(max(0.,.65-dot(n,vec3(0,0,1))),3.);gl_FragColor=vec4(.24,.86,.6,1.)*i;}' }));
scene.add(glow);

// Nodes: donors (amber) -> NGOs (green) -> people (rose)
const C = [0xffb547, 0x3ddc97, 0xff6b8b];
const rnd = () => new THREE.Vector3().randomDirection().multiplyScalar(R);
const nodes = [[], [], []], pulses = [];
C.forEach((c, k) => { for (let i = 0; i < 9; i++) {
  const p = rnd(), m = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 12), new THREE.MeshBasicMaterial({ color: c }));
  m.position.copy(p); world.add(m); nodes[k].push(p);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.09, .13, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: 2 }));
  ring.position.copy(p); ring.lookAt(p.clone().multiplyScalar(2)); ring.userData.ph = Math.random() * 6; world.add(ring); pulses.push(ring);
}});
function arc(a, b, color) {
  const mid = a.clone().add(b).multiplyScalar(.5); mid.setLength(R + a.distanceTo(b) * .55);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .008, 6),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .35 })));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), new THREE.MeshBasicMaterial({ color }));
  dot.userData = { curve, t: Math.random(), s: .15 + Math.random() * .2 }; world.add(dot); travelers.push(dot);
}
const travelers = [];
for (let i = 0; i < 9; i++) { arc(nodes[0][i], nodes[1][i], 0xffb547); arc(nodes[1][i], nodes[2][(i + 3) % 9], 0x3ddc97); }

// Floating low-poly food
const foods = [];
const mat = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .5 });
function apple() { const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), mat(0xff4d5e)));
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .18), mat(0x5a3a1a)); s.position.y = .36; g.add(s);
  const l = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 4), mat(0x3ddc97)); l.position.set(.08, .4, 0); l.rotation.z = -1; g.add(l); return g; }
function bowl() { const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector2(Math.sin(i / 8 * 1.5) * .45 + .02, -Math.cos(i / 8 * 1.5) * .3));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 10), mat(0xf4e9d8)));
  const rice = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6, 0, 6.3, 0, 1.2), mat(0xffffff)); rice.position.y = -.12; g.add(rice); return g; }
function bread() { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .4, 3, 6), mat(0xd99a4e)); m.rotation.z = 1.57; return m; }
function carrot() { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(.12, .6, 6), mat(0xff8a2b)); c.rotation.z = 3.14; g.add(c);
  const t = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 4), mat(0x3ddc97)); t.position.y = .38; g.add(t); return g; }
const makers = [apple, bowl, bread, carrot];
for (let i = 0; i < 16; i++) {
  const f = makers[i % 4](), a = i / 16 * Math.PI * 2, r = 4 + Math.random() * 3;
  f.position.set(Math.cos(a) * r, (Math.random() - .5) * 6, Math.sin(a) * r - 3);
  f.userData = { a, r, y: f.position.y, sp: .5 + Math.random(), rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(.01) };
  scene.add(f); foods.push(f);
}

// Starfield
const sg = new THREE.BufferGeometry(), sp = new Float32Array(3000);
for (let i = 0; i < 3000; i++) sp[i] = (Math.random() - .5) * 60;
sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: .05, color: 0x9fe8c4, transparent: true, opacity: .7 }));
scene.add(stars);


let frame=0, elapsed=0, previous=0, sc=0, mx=0, my=0, visible=true;
const hero=canvas.closest('section');
const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();draw(0);};
const scroll=()=>{const b=hero.getBoundingClientRect();sc=Math.max(0,Math.min(1,-b.top/Math.max(1,hero.offsetHeight-host.clientHeight)));if(reduced.matches)draw(0);};
const pointer=e=>{const b=host.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5;};
function draw(dt){const t=elapsed,wide=host.clientWidth>900;
 world.position.x=wide?THREE.MathUtils.lerp(2.6,0,Math.min(sc*3,1)):0;glow.position.copy(world.position);
 world.rotation.y=t*.1+sc*6;world.rotation.x=.3+my*.3;
 cam.position.x=mx*1.5;cam.position.y=-my-sc*2;cam.position.z=9-Math.sin(sc*Math.PI)*2.5;cam.lookAt(0,-sc*2,0);
 travelers.forEach(d=>{d.userData.t=(d.userData.t+d.userData.s*dt*.6)%1;d.position.copy(d.userData.curve.getPoint(d.userData.t));});
 pulses.forEach(p=>{const k=(t+p.userData.ph)%2/2;p.scale.setScalar(1+k*2);p.material.opacity=1-k;});
 foods.forEach(f=>{const u=f.userData;u.a+=dt*.09*u.sp;f.position.set(Math.cos(u.a)*u.r,u.y+Math.sin(t*u.sp)*.3-sc*4,Math.sin(u.a)*u.r-3);f.rotation.x+=u.rot.x*dt*60;f.rotation.y+=u.rot.y*dt*60;});
 stars.rotation.y=t*.01;renderer.render(scene,cam);}
function loop(now){frame=0;if(!visible||document.hidden||reduced.matches)return;const dt=Math.min(.05,previous?(now-previous)/1000:0);previous=now;elapsed+=dt;draw(dt);frame=requestAnimationFrame(loop);}
function sync(){cancelAnimationFrame(frame);previous=0;if(!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(loop);else draw(0);}
const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();});observer.observe(hero);
const sizing=new ResizeObserver(resize);sizing.observe(host);window.addEventListener('scroll',scroll,{passive:true});hero.addEventListener('pointermove',pointer);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
resize();scroll();sync();
return ()=>{cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();window.removeEventListener('scroll',scroll);hero.removeEventListener('pointermove',pointer);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();};
}
