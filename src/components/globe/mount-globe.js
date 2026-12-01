import * as THREE from 'three';

/** Port of the supplied reference, scoped to one lazy-mounted hero. */
export function mountGlobe(canvas, {reference = false} = {}) {
const host = canvas.parentElement;
const media = matchMedia('(prefers-reduced-motion: reduce)');
const low = innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
const count = low ? 5 : 9;
let visible = true, disposed = false, frame = 0, elapsed = 0, previous = 0;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b1e16, 0.035);
const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
cam.position.set(0, 0, 9);

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const key = new THREE.PointLight(0xc5f46e, 60, 30); key.position.set(4, 4, 6); scene.add(key);
const rim = new THREE.PointLight(0xe6bca6, 40, 30); rim.position.set(-5, -3, 2); scene.add(rim);

// Globe = the bridge between everyone
const world = new THREE.Group(); scene.add(world);
const R = 2.4;
world.add(new THREE.Mesh(new THREE.SphereGeometry(R, low ? 32 : 64, low ? 32 : 64),
  new THREE.MeshStandardMaterial({ color: 0x153d2b, roughness: .6, metalness: .3 })));
world.add(new THREE.Mesh(new THREE.IcosahedronGeometry(R * 1.01, 4),
  new THREE.MeshBasicMaterial({ color: 0xc5f46e, wireframe: true, transparent: true, opacity: .12 })));
const glow = new THREE.Mesh(new THREE.SphereGeometry(R * 1.15, 32, 32),
  new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 n;void main(){float i=pow(max(0.,.65-dot(n,vec3(0,0,1))),3.);gl_FragColor=vec4(.55,.78,.32,1.)*i;}' }));
scene.add(glow);

// Nodes: donors (amber) -> NGOs (green) -> people (rose)
const C = [0xf5b312, 0xc5f46e, 0xe6bca6];
function geo(lat, lon, radius = R * 1.014) {
 const phi = lat * Math.PI / 180, theta = (lon - 79) * Math.PI / 180;
 return new THREE.Vector3(radius * Math.cos(phi) * Math.sin(theta), radius * Math.sin(phi), radius * Math.cos(phi) * Math.cos(theta));
}
const places = [[28.6,77.2],[19.1,72.9],[1.3,103.8],[25.2,55.3],[-1.3,36.8],[35.7,139.7],[40.2,44.5],[-6.2,106.8],[30.0,31.2]];
let geoIndex = 0;
const rnd = () => {const [lat,lon]=places[geoIndex++ % places.length]; return geo(lat + (geoIndex % 3 - 1) * 3,lon + (geoIndex % 4 - 1.5) * 4);};
// Stylized geographic outlines; illustrative rather than operational coverage.
const outlines = [
 [[35,74],[34,78],[30,81],[28,88],[28,96],[24,94],[22,89],[20,87],[16,82],[9,78],[8,77],[12,75],[20,73],[23,68],[28,70],[31,74],[35,74]],
 [[36,28],[42,40],[51,48],[55,62],[58,87],[53,112],[45,132],[35,140],[24,121],[20,108],[10,105],[2,103],[9,98],[22,94]],
 [[36,-6],[34,12],[30,32],[16,42],[4,50],[-12,40],[-34,19],[-28,12],[-4,9],[4,-8],[16,-17],[30,-10],[36,-6]],
 [[49,-10],[58,-5],[65,18],[57,35],[47,40],[39,28],[36,12],[43,-1],[49,-10]],
 [[-11,114],[-15,136],[-24,153],[-38,145],[-35,116],[-11,114]],
 ];
for (const points of outlines) {
 const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([lat,lon])=>geo(lat,lon,R*1.006)));
 world.add(new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xc5f46e,transparent:true,opacity:.52})));
}
const nodes = [[], [], []], pulses = [];
C.forEach((c, k) => { for (let i = 0; i < count; i++) {
  const p = rnd(), m = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 12), new THREE.MeshBasicMaterial({ color: c }));
  m.position.copy(p); world.add(m); nodes[k].push(p);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.045, .065, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: 2 }));
  ring.position.copy(p); ring.lookAt(p.clone().multiplyScalar(2)); ring.userData.ph = Math.random() * 6; world.add(ring); pulses.push(ring);
}});
function arc(a, b, color) {
  const mid = a.clone().add(b).multiplyScalar(.5); mid.setLength(R + a.distanceTo(b) * .55);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .008, 6),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .35 })));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 8), new THREE.MeshBasicMaterial({ color }));
  dot.userData = { curve, t: Math.random(), s: .15 + Math.random() * .2 }; world.add(dot); travelers.push(dot);
}
const travelers = [];
for (let i = 0; i < count; i++) { arc(nodes[0][i], nodes[1][i], 0xf5b312); arc(nodes[1][i], nodes[2][(i + 3) % count], 0xc5f46e); }

// Floating low-poly food
const foods = [];
const mat = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .5 });
function apple() { const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), mat(0xff4d5e)));
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .18), mat(0x5a3a1a)); s.position.y = .36; g.add(s);
  const l = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 4), mat(0xc5f46e)); l.position.set(.08, .4, 0); l.rotation.z = -1; g.add(l); return g; }
function bowl() { const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector2(Math.sin(i / 8 * 1.5) * .45 + .02, -Math.cos(i / 8 * 1.5) * .3));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 10), mat(0xf4e9d8)));
  const rice = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6, 0, 6.3, 0, 1.2), mat(0xffffff)); rice.position.y = -.12; g.add(rice); return g; }
function bread() { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .4, 3, 6), mat(0xd99a4e)); m.rotation.z = 1.57; return m; }
function carrot() { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(.12, .6, 6), mat(0xff8a2b)); c.rotation.z = 3.14; g.add(c);
  const t = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 4), mat(0xc5f46e)); t.position.y = .38; g.add(t); return g; }
const makers = [apple, bowl, bread, carrot];
for (let i = 0; i < (low ? 8 : 16); i++) {
  const f = makers[i % 4](), a = i / 16 * Math.PI * 2, r = 4 + Math.random() * 3;
  f.position.set(Math.cos(a) * r, (Math.random() - .5) * 6, Math.sin(a) * r - 3);
  f.userData = { a, r, y: f.position.y, sp: .5 + Math.random(), rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(.01) };
  scene.add(f); foods.push(f);
}

// Starfield
const sg = new THREE.BufferGeometry(), sp = new Float32Array(low ? 1500 : 3000);
for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - .5) * 60;
sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: .05, color: 0xb9d8a4, transparent: true, opacity: .7 }));
scene.add(stars);

// Scoped parallax and scroll camera. Stop scheduling frames when not visible.
let mx = 0, my = 0, sc = 0;
const hero = host.closest('section');
const pointer = e => {const b=host.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5;};
const scroll = () => {if(media.matches){sc=0;return;}const b=hero.getBoundingClientRect();sc=Math.max(0,Math.min(1,-b.top/Math.max(1,b.height)));if(media.matches)draw(0);};
function resize() {
 const w=host.clientWidth,h=host.clientHeight;
 renderer.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();
 draw(0);
}
function draw(dt) {
 const t=elapsed,wide=host.clientWidth>=768;
 world.position.set(wide?2.6-sc*.7:0,wide?-.18:-.1,0);glow.position.copy(world.position);
 // Keep India visible, with a restrained sweep rather than rotating it away.
 world.rotation.y = media.matches ? 0 : reference ? t*.1 : Math.sin(t*.12)*.22 + sc*.35;
 world.rotation.x = .16 + (media.matches?0:my*.10);
 cam.position.x=media.matches?0:mx*.35;cam.position.y=media.matches?0:-my*.25;
 cam.position.z=wide?9-sc*.75:9.7-sc*.5;cam.lookAt(0,0,0);
 travelers.forEach(d=>{d.userData.t=(d.userData.t+dt*d.userData.s*.35)%1;d.position.copy(d.userData.curve.getPoint(d.userData.t));});
 pulses.forEach(p=>{const k=(t+p.userData.ph)%2/2;p.scale.setScalar(1+k*2);p.material.opacity=(1-k)*.7;});
 foods.forEach(f=>{const u=f.userData;u.a+=dt*.055*u.sp;f.position.set(Math.cos(u.a)*u.r,u.y+Math.sin(t*u.sp)*.3-sc,Math.sin(u.a)*u.r-3);f.rotation.x+=u.rot.x*dt*30;f.rotation.y+=u.rot.y*dt*30;});
 stars.rotation.y=t*.008;
 renderer.render(scene,cam);
}
function tick(now) {
 frame=0;if(disposed||!visible||document.hidden||media.matches)return;
 const dt=Math.min(.05,previous?(now-previous)/1000:0);previous=now;elapsed+=dt;draw(dt);
 frame=requestAnimationFrame(tick);
}
function sync() {
 cancelAnimationFrame(frame);frame=0;previous=0;
 if(disposed)return;
 if(media.matches){sc=0;draw(0);return;}
 if(visible&&!document.hidden)frame=requestAnimationFrame(tick);
}
const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();});observer.observe(hero);
const sizing=new ResizeObserver(resize);sizing.observe(host);
hero.addEventListener('pointermove',pointer);window.addEventListener('scroll',scroll,{passive:true});
document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync);
const lost=e=>{e.preventDefault();cancelAnimationFrame(frame);};
const restored=()=>{resize();sync();};canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
resize();scroll();sync();
return () => {
 disposed=true;cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();
 hero.removeEventListener('pointermove',pointer);window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync);
 canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
 const geometries=new Set(),materials=new Set();scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(m=>materials.add(m));});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();
};
}
