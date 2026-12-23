// Hole mini-game. Every object is drawn in code, so nothing here belongs to another game.
'use strict';
const KINDS = {
  cube:  {name:'Blocks',       h:.86, c:'#ffc61a'},
  donut: {name:'Donuts',       h:.42, c:'#ff7fb2'},
  berry: {name:'Strawberries', h:.80, c:'#f0322f'},
  orange:{name:'Oranges',      h:.80, c:'#ff8a1f'},
  mint:  {name:'Mints',        h:.40, c:'#ffffff'}
};
const BW = 15, BD = 11;                       // board size in cells

// ---------- Levels: a list of columns {x, z, k: kind, n: how many are stacked}
const LEVELS = [
  {name:'My initials', time:45, goal:['cube','donut'], start:[0,4], cols:(() => {
    const rows = ['m.ddddddddddd.m','...............',
      'o.###..b.#...#o','.#...#.b.##.##.','o#.....b.#.#.#o','.#.###.b.#.#.#.','o#...#.b.#...#o','.#...#.b.#...#.','o.###....#...#o',
      '...............','m.ddddd.ddddd.m'];
    const map = {'#':['cube',2], d:['donut',1], b:['berry',1], o:['orange',1], m:['mint',6]}, out = [];
    rows.forEach((r,z) => [...r].forEach((ch,x) => map[ch] && out.push({x:x-7, z:z-5, k:map[ch][0], n:map[ch][1]})));
    return out;
  })()},
  {name:'The flower', time:40, goal:['berry','orange'], start:[0,4.9], cols:(() => {
    const out = [{x:0,z:0,k:'orange',n:3}], P = (r,a,k,n) => out.push({x:r*Math.cos(a), z:r*Math.sin(a), k, n});
    for (let i=0;i<6;i++) { const a = i*Math.PI/3;
      P(1.15,a,'orange',1); P(2.3,a,'berry',1); P(3.35,a-.16,'berry',1); P(3.35,a+.16,'berry',1); P(4.4,a,'berry',2);
      P(3.2,a+Math.PI/6,'donut',2); }
    for (const s of [-1,1]) for (const [x,z,n] of [[6.6,-4.4,7],[6.6,-1.5,4],[6.6,1.5,4],[6.6,4.4,7],[5.6,-3,2],[5.6,3,2]]) out.push({x:s*x,z,k:'mint',n});
    return out;
  })()},
  {name:'Spiral towers', time:59, goal:['cube','donut','berry','orange','mint'], start:[0,0], cols:(() => {
    const out = [], ks = ['berry','cube','orange','mint','donut']; let th = 2.2, i = 0;
    while (true) { const r = 1.0 + 1.32*th/(2*Math.PI); if (r > 5.02) break;
      const k = ks[Math.floor(i/5)%5], n = Math.min(6, 1+Math.floor(i/10));
      out.push({x:r*1.36*Math.cos(th), z:r*Math.sin(th), k, n: k==='mint'||k==='donut' ? n*2 : n});
      th += 1.12/(r*(1+.36*Math.abs(Math.sin(th)))); i++; }
    return out;
  })()}
];

// Shared by the game and the career journey
function makePieces() {
  if (makePieces.done) return makePieces.done;
  const T = THREE, col = c => new T.Color(c).convertSRGBToLinear();
  const rr = (w,h,r) => { const s = new T.Shape(), x=-w/2, y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h); s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r); s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s; };
  // ---------- Objects: a few coloured parts merged into one shape per kind
  const merge = parts => { const p=[],n=[],c=[]; for (let [g,tint] of parts) { g = g.index ? g.toNonIndexed() : g; const q=g.attributes.position, m=g.attributes.normal;
      for (let i=0;i<q.count;i++) { p.push(q.getX(i),q.getY(i),q.getZ(i)); n.push(m.getX(i),m.getY(i),m.getZ(i));
        const k = col(typeof tint==='function' ? tint(Math.floor(i/3)) : tint); c.push(k.r,k.g,k.b); } }
    const o = new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(p,3)); o.setAttribute('normal',new T.Float32BufferAttribute(n,3)); o.setAttribute('color',new T.Float32BufferAttribute(c,3)); return o; };
  const V = (x,y) => new T.Vector2(x,y);
  const geo = {
    cube: (() => { const g = new T.ExtrudeGeometry(rr(.74,.74,.12), {depth:.72, bevelEnabled:true, bevelSize:.06, bevelThickness:.07, bevelSegments:3, curveSegments:4}); g.rotateX(-Math.PI/2); g.translate(0,.07,0); return merge([[g,'#ffc61a']]); })(),
    donut: (() => { const a = new T.TorusGeometry(.27,.17,12,26), b = new T.TorusGeometry(.27,.178,12,26); a.rotateX(-Math.PI/2); b.rotateX(-Math.PI/2); a.translate(0,.17,0); b.scale(1,.82,1); b.translate(0,.235,0);
      const parts = [[a,'#d98a3d'],[b,'#ff6fa8']], sc = ['#ffffff','#ffd23f','#35b6ff'];
      for (let i=0;i<10;i++) { const s = new T.BoxGeometry(.09,.03,.03), t = i*.63; s.rotateY(i*1.7); s.translate(Math.cos(t)*(.27+.05*(i%3-1)),.385,Math.sin(t)*(.27+.05*(i%3-1))); parts.push([s,sc[i%3]]); }
      return merge(parts); })(),
    berry: (() => { const b = new T.LatheGeometry([V(0,0),V(.12,.03),V(.27,.22),V(.36,.44),V(.33,.58),V(.18,.66),V(0,.67)],18), parts = [[b,'#f0322f']];
      for (let i=0;i<6;i++) { const l = new T.ConeGeometry(.08,.3,4); l.rotateZ(1.35); l.translate(-.15,.67,0); l.rotateY(i*Math.PI/3); parts.push([l,'#2fa84f']); }
      const s = new T.CylinderGeometry(.03,.04,.14,6); s.translate(0,.73,0); parts.push([s,'#2fa84f']);
      for (let i=0;i<14;i++) { const d = new T.SphereGeometry(.026,5,4), t=i*2.4, y=.2+.027*i, r=.27+Math.min(.085,(y-.2)*.38); d.translate(Math.cos(t)*r,y,Math.sin(t)*r); parts.push([d,'#ffd98a']); }
      return merge(parts); })(),
    orange: (() => { const b = new T.SphereGeometry(.38,22,16); b.translate(0,.38,0); const s = new T.CylinderGeometry(.03,.04,.1,6); s.translate(0,.79,0); const l = new T.SphereGeometry(.13,10,6); l.scale(1.2,.22,.6); l.translate(.14,.8,0); return merge([[b,'#ff8a1f'],[s,'#7a4a1d'],[l,'#2fa84f']]); })(),
    mint: (() => { const g = new T.CylinderGeometry(.4,.4,.36,24,1); g.translate(0,.19,0); return merge([[g, f => { const seg = f<48 ? Math.floor(f/2) : (f-48)%24; return Math.floor(seg/3)%2 ? '#ffffff' : '#ff3d5a'; }]]); })()
  };
  return makePieces.done = {geo, merge, rr, V};
}

function createGame(canvas, ui) {
  const T = THREE, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 90);
  scene.add(new T.HemisphereLight('#ffffff', '#9fc8ff', .78));
  const sun = new T.DirectionalLight('#fff3dc', .72);
  sun.position.set(-7,15,5); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera, {left:-10,right:10,top:9,bottom:-9,near:2,far:32}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  scene.add(sun);

  // The board is really cut open: pixels inside the hole are discarded, and anything
  // below the surface is drawn only where you look at it through the hole.
  const uH = {value:new T.Vector3(0,0,1)}, uC = {value:cam.position}, col = c => new T.Color(c).convertSRGBToLinear();
  const cut = (m, board) => { m.onBeforeCompile = s => {
      s.uniforms.uH = uH; s.uniforms.uC = uC;
      s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>',`#include <project_vertex>
          vec4 w4 = vec4(transformed,1.);
          #ifdef USE_INSTANCING
          w4 = instanceMatrix*w4;
          #endif
          vW = (modelMatrix*w4).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW; uniform vec3 uH, uC;')
        .replace('void main() {', 'void main() {\n' + (board
          ? 'if (distance(vW.xz,uH.xy) < uH.z) discard;'
          : 'if (vW.y < 0.) { vec3 d = vW-uC; vec3 p = uC + d*(-uC.y/d.y); if (distance(p.xz,uH.xy) > uH.z) discard; }'));
    }; m.customProgramCacheKey = () => board ? 'board' : 'item'; return m; };

  const {rr, V} = makePieces();
  const slab = (w,d,r,top,h,hex) => { const g = new T.ExtrudeGeometry(rr(w,d,r), {depth:h, bevelEnabled:false, curveSegments:10}); g.rotateX(-Math.PI/2); g.translate(0,top-h,0);
    const m = new T.Mesh(g, cut(new T.MeshLambertMaterial({color:col(hex)}), true)); m.receiveShadow = true; scene.add(m); return m; };
  slab(BW+.9, BD+.9, 1.1, 0, .5, '#1fa8ee');
  slab(BW+1.7, BD+1.7, 1.5, -.06, 1.1, '#0d6fc4');

  // Hole: rim, well and floor
  const hole = new T.Group(); scene.add(hole);
  const rim = new T.Mesh(new T.RingGeometry(1,1.13,64), new T.MeshBasicMaterial({color:'#ffffff'})); rim.rotation.x = -Math.PI/2; rim.position.y = .015; hole.add(rim);
  const wellG = new T.CylinderGeometry(1,1,5,48,6,true), wc = [], a1 = col('#4a35a0'), a2 = col('#0f0826');
  for (let i=0;i<wellG.attributes.position.count;i++) { const c = a2.clone().lerp(a1, Math.pow((wellG.attributes.position.getY(i)+2.5)/5, 2)); wc.push(c.r,c.g,c.b); }
  wellG.setAttribute('color', new T.Float32BufferAttribute(wc,3)); wellG.translate(0,-2.5,0);
  hole.add(new T.Mesh(wellG, cut(new T.MeshBasicMaterial({vertexColors:true, side:T.BackSide}))));
  const cap = new T.Mesh(new T.CircleGeometry(1,40), cut(new T.MeshBasicMaterial({color:col('#0f0826')}))); cap.rotation.x = -Math.PI/2; cap.position.y = -5; hole.add(cap);

  const {geo} = makePieces();
  const itemMat = cut(new T.MeshLambertMaterial({vertexColors:true})), mesh = {};
  for (const k in KINDS) { const m = new T.InstancedMesh(geo[k], itemMat, 420); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); mesh[k] = m; }

  // ---------- State
  let cols=[], level=null, items=[], eaten=0, total=0, left={}, time=0, state='ready', radius=.85, pop=0, still=9;
  const pos = V(0,4), want = V(0,4), keys = {}, D = new T.Object3D();

  function load(L) {
    level = L; cols = L.cols.map(c => ({x:c.x, z:c.z, k:c.k, lean:0, open:false, s:[]})); items = [];
    L.cols.forEach((c,i) => { for (let j=0;j<c.n;j++) { const h = KINDS[c.k].h, it = {k:c.k, h, c:cols[i], x:c.x, z:c.z, y:j*h, v:0, sunk:false, dead:false, ry:(i*2.4+j*.5)%6.28, rx:0, rz:0, wx:0, wz:0};
      if (c.k==='cube') it.ry = 0; cols[i].s.push(it); items.push(it); } });
    total = items.length; eaten = 0; left = {}; L.goal.forEach(k => left[k] = items.filter(i => i.k===k).length);
    for (const k in left) if (!left[k]) delete left[k];
    time = L.time; radius = .85; pos.set(L.start[0], L.start[1]); want.copy(pos); state = 'ready'; ui.level(L); ui.goals(left); ui.time(time, L.time); ui.state(state, L); draw(0); wake();
  }

  function step(dt) {
    const sp = 11*dt; if (keys.l) want.x -= sp; if (keys.r) want.x += sp; if (keys.u) want.y -= sp; if (keys.d) want.y += sp;
    const e = Math.max(.4, radius-.75); want.x = Math.max(e-BW/2, Math.min(BW/2-e, want.x)); want.y = Math.max(e-BD/2, Math.min(BD/2-e, want.y));
    if (state==='ready' || state==='play') {
      const dx = want.x-pos.x, dz = want.y-pos.y, d = Math.hypot(dx,dz), m = Math.min(d*Math.min(1,dt*14), 10*dt);
      if (d > .02) still = 0;
      if (d > .001) { pos.x += dx/d*m; pos.y += dz/d*m; }
      if (state==='ready' && d > .25) { state = 'play'; ui.state(state, level); }
    }
    const goalR = .85 + .95*Math.sqrt(eaten/Math.max(1,total)); radius += (goalR-radius)*Math.min(1,dt*6); pop = Math.max(0, pop-dt*5);
    for (const c of cols) {
      if (!c.s.length) continue;
      const dx = pos.x-c.x, dz = pos.y-c.z, d = Math.hypot(dx,dz); c.open = d < radius-.12;
      const near = c.open ? 0 : Math.max(0, 1-(d-radius+.12)/.55)*.2; c.lean += (near-c.lean)*Math.min(1,dt*10); c.dx = d ? dx/d : 0; c.dz = d ? dz/d : 0;
      let floor = c.open ? -99 : 0;
      for (let i=0;i<c.s.length;i++) { const it = c.s[i];
        it.v -= 44*dt; it.y += it.v*dt; if (it.y < floor) { it.y = floor; it.v = 0; }
        floor = it.y + it.h;
        if (it.y < -.16) { it.sunk = true; it.wx = c.dz*3+(i%3-1)*1.5; it.wz = -c.dx*3+(i%2-.5)*2; it.vx = c.dx*1.6; it.vz = c.dz*1.6; c.s.splice(i--,1); eat(it); floor = -99; }
      }
    }
    for (const it of items) if (it.sunk && !it.dead) { it.v -= 44*dt; it.y += it.v*dt; it.x += it.vx*dt; it.z += it.vz*dt; it.rx += it.wx*dt; it.rz += it.wz*dt; if (it.y < -5.5) it.dead = true; }
    still += dt; if (state==='play' && still < 2) { time -= dt; ui.time(Math.max(0,time), level.time); if (time <= 0) { state = 'over'; ui.state(state, level); } }
  }
  function eat(it) { eaten++; pop = 1; if (it.k in left && left[it.k] > 0) { left[it.k]--; ui.goals(left, it.k); }
    if (state==='play' && Object.values(left).every(n => !n)) { state = 'won'; ui.state(state, level, Math.ceil(time)); } }

  function draw() {
    const r = radius*(1+(calm?0:.05*pop)); uH.value.set(pos.x,pos.y,r); hole.position.set(pos.x,0,pos.y); hole.scale.set(r,1,r);
    const n = {}; for (const k in mesh) n[k] = 0;
    for (const it of items) { if (it.dead) continue; const c = it.c, L = it.sunk ? 0 : c.lean;
      D.position.set(it.x+(c.dx||0)*L*it.y*.9, it.y, it.z+(c.dz||0)*L*it.y*.9); D.rotation.set(it.rx+(c.dz||0)*L, it.ry, it.rz-(c.dx||0)*L); D.updateMatrix(); mesh[it.k].setMatrixAt(n[it.k]++, D.matrix); }
    for (const k in mesh) { mesh[k].count = n[k]; mesh[k].instanceMatrix.needsUpdate = true; }
    R.render(scene, cam);
  }

  function fit() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w,h,false); cam.aspect = w/h;
    const tilt = cam.aspect > 1.25 ? .98 : cam.aspect > .95 ? 1.08 : 1.2, dir = new T.Vector3(0,Math.sin(tilt),Math.cos(tilt)), v = new T.Vector3(); let lo = 8, hi = 80;
    for (let i=0;i<24;i++) { const d = (lo+hi)/2; cam.position.copy(dir).multiplyScalar(d); cam.lookAt(0,0,.1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let ok = true;
      for (const x of [-1,1]) for (const z of [-1,1]) for (const y of [-1.2,1.8]) { v.set(x*(BW/2+.9), y, z*(BD/2+.9)).project(cam); if (Math.abs(v.x) > .99 || Math.abs(v.y) > .97) ok = false; }
      ok ? hi = d : lo = d; }
    draw(); }

  // ---------- Loop: runs only while the board is on screen and something moves
  let on = true, raf = 0, last = 0, rest = 0;
  // The clock pauses when the player stops moving, so reading the page never costs time
  const busy = () => (state==='play' && still < 2) || items.some(i => i.sunk && !i.dead) || pos.distanceTo(want) > .01 || Object.values(keys).some(Boolean) || pop > 0;
  function tick(t) { raf = 0; const dt = Math.min(.033, (t-last)/1000 || .016); last = t; step(dt/2); step(dt/2); draw(); rest = busy() ? 0 : rest+1; if (on && rest < 40) raf = requestAnimationFrame(tick); }
  function wake() { rest = 0; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0,1,0),0), hit = new T.Vector3();
  const at = e => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(V((e.clientX-b.left)/b.width*2-1, 1-(e.clientY-b.top)/b.height*2), cam); return ray.ray.intersectPlane(plane, hit) && V(hit.x,hit.z); };
  let grab = null;
  canvas.addEventListener('pointerdown', e => { const p = at(e); if (!p) return; if (e.pointerType!=='mouse') { grab = {p, w:want.clone()}; canvas.setPointerCapture(e.pointerId); } else want.copy(p); wake(); });
  canvas.addEventListener('pointermove', e => { const p = at(e); if (!p) return; if (e.pointerType==='mouse') want.copy(p); else if (grab) want.set(grab.w.x+(p.x-grab.p.x)*1.35, grab.w.y+(p.y-grab.p.y)*1.35); else return; wake(); });
  for (const n of ['pointerup','pointercancel']) canvas.addEventListener(n, () => grab = null);
  const K = {ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'d',s:'d'};
  canvas.addEventListener('keydown', e => { if (K[e.key]) { e.preventDefault(); keys[K[e.key]] = 1; wake(); } });
  canvas.addEventListener('keyup', e => { if (K[e.key]) keys[K[e.key]] = 0; }); canvas.addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const seen = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) wake(); }); seen.observe(canvas);
  const sized = new ResizeObserver(fit); sized.observe(canvas);

  // Small pictures of each object, for the goal chips and the editor
  function icons() { const s = new T.Scene(), c = new T.PerspectiveCamera(28,1,.1,20), out = {}; s.add(new T.HemisphereLight('#fff','#bcd6ff',.85)); const l = new T.DirectionalLight('#fff',.65); l.position.set(-2,4,3); s.add(l);
    const pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(112,112,false); const mat = new T.MeshLambertMaterial({vertexColors:true});
    for (const k in geo) { const m = new T.Mesh(geo[k],mat), h = KINDS[k].h/2; m.position.y = -h; s.add(m); c.position.set(.5,1.9,2.1); c.lookAt(0,0,0); R.render(s,c); out[k] = canvas.toDataURL(); s.remove(m); }
    R.setPixelRatio(pr); return out; }

  return {load, icons, fit, moreTime(s) { time += s; state = 'play'; ui.state(state, level); wake(); }, restart() { load(level); }, target(x,z) { want.set(x,z); wake(); }, sim(n) { for (let i=0;i<n;i++) step(1/60); draw(); }, info:() => ({state,eaten,total,left,time,radius})};
}
