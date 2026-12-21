// Banda Tycoon · scene3d.js
// Escenas 3D voxel con Three.js: casa, sala, estudio, escenarios y una escena por solapa.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

// ================= 3D VOXEL (Three.js) =================
// Etapa 1: la casa en 3D. La sala, el estudio y los shows siguen en pixel art (2D).
// ¿El navegador puede mostrar 3D? Si no (compu vieja, aceleración por hardware apagada,
// drivers), el juego usa las escenas en pixel art 2D.
function webglOK() {
  if (typeof THREE === 'undefined') return false;
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))); }
  catch (e) { return false; }
}
const T3 = {ok:webglOK() && QUAL.pref !== '2d', inited:false, mats:{}, pick:[], hover:null, chars:[], fx:[], sig:''};
const SP3 = {banda:[2.6, 4.1, .2], componer:[2.6, 1.9, 1], ensayo:[5.2, 4.3, .2], diario:[7.8, 1.7, 1.2], avisos:[7.8, 4.3, .2],
  canciones:[10.7, 4.7, .3], tienda:[10.8, .5, .8], shows:[14, 4.5, .2], descansar:[1, 1.6, 4.4]};
function mat(c, em) {
  const k = c + (em || '');
  return T3.mats[k] || (T3.mats[k] = new THREE.MeshLambertMaterial(em ? {color:c, emissive:em} : {color:c}));
}
const HIT = typeof THREE !== 'undefined' ? new THREE.MeshBasicMaterial({transparent:true, opacity:0, depthWrite:false}) : null;
// caja voxel: (x,y,z) es la esquina mínima, como en una grilla
function vox(p, w, h, d, c, x, y, z, spot, em) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c === 'hit' ? HIT : mat(c, em));
  m.position.set(x + w / 2, y + h / 2, z + d / 2);
  if (c !== 'hit') { m.castShadow = true; m.receiveShadow = true; }
  if (spot) { m.userData.spot = spot; T3.pick.push(m); }
  p.add(m); return m;
}
// pantalla angosta (celular parado): etiquetas más chicas y cortas
const narrow3 = () => !!(T3.box && T3.box.clientWidth < 520);
function fallback2d(err, chosen) {
  if (!T3.ok) return;
  T3.ok = false;
  console.warn('Banda Tycoon: sin 3D, uso las escenas 2D.', err);
  render();
  if (!chosen) toastMsg('Tu navegador no puede mostrar 3D, así que el juego pasó al modo pixel art 2D. Todo lo demás funciona igual. Si activás la aceleración de gráficos del navegador, mirá ⚙️ Gráficos.');
}
function init3d() {
  if (T3.inited || !T3.ok) return;
  T3.inited = true;
  const box = $('s3'), cvs = $('c3');
  let R3;
  try { R3 = makeRenderer(cvs); }
  catch (e) { fallback2d(e); return; }
  // si el celu se queda sin memoria de video, esperamos a que el navegador lo recupere antes de pasar a 2D
  cvs.addEventListener('webglcontextlost', ev => { ev.preventDefault(); T3.lost = true; setTimeout(() => { if (T3.lost) fallback2d('contexto WebGL perdido'); }, 5000); });
  cvs.addEventListener('webglcontextrestored', () => { T3.lost = false; });
  R3.setPixelRatio(qualPixelRatio());
  R3.shadowMap.enabled = QSET[QUAL.level].shadows; R3.shadowMap.type = QUAL.level === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#1a1426');
  const cam = new THREE.PerspectiveCamera(30, 320 / 150, .1, 200);
  cam.position.set(17, 12.5, 19.5); cam.lookAt(7.4, 1.5, 4.8);
  const amb = new THREE.HemisphereLight('#fff1dc', '#3b2f4a', .8); sc.add(amb);
  const sun = new THREE.DirectionalLight('#ffe8c8', .65); sun.position.set(12, 18, 16); sun.castShadow = true;
  sun.shadow.mapSize.set(QSET[QUAL.level].map, QSET[QUAL.level].map); Object.assign(sun.shadow.camera, {left:-14, right:14, top:14, bottom:-14}); sun.target.position.set(8, 0, 5);
  sc.add(sun, sun.target);
  const lamp = new THREE.PointLight('#ffd27a', .9, 8); lamp.position.set(6.9, 2.6, 1); sc.add(lamp);
  const tvLight = new THREE.PointLight('#5fb4ff', 0, 6); tvLight.position.set(12.1, 1.3, 6.6); sc.add(tvLight);
  Object.assign(T3, {R3, sc, cam, amb, sun, lamp, tvLight, box, cvs, ray:new THREE.Raycaster(), mouse:new THREE.Vector2()});
  buildRoom();
  houseDecor(sc);
  T3.dyn = new THREE.Group(); sc.add(T3.dyn);
  const rs = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(rs).observe(box); rs();
  // etiquetas HTML encima del 3D
  $('lab3').innerHTML = SPOTS.map(s => `<span class="l3" data-l="${s.id}">${s.label}</span>`).join('');
  cvs.addEventListener('mousemove', e => { const s = pick3(e); T3.hover = s; cvs.style.cursor = s && !busy ? 'pointer' : 'default'; });
  cvs.addEventListener('mouseleave', () => { T3.hover = null; });
  cvs.addEventListener('click', e => {
    if (busy || stage.show || stage.act || !S) return;
    const s = pick3(e); if (!s) return;
    useSpot3(s);
  });
  // en el celular los objetos son chicos: las etiquetas también se pueden tocar
  $('lab3').addEventListener('click', e => {
    const l = e.target.closest('[data-l]'); if (!l || busy || stage.show || stage.act || !S) return;
    useSpot3(l.dataset.l);
  });
}
function useSpot3(s) { if (s === 'descansar') rest(); else { if (s === 'ensayo' || s === 'shows') sfx('door'); go(s); } }
function pick3(e) {
  const b = T3.cvs.getBoundingClientRect();
  T3.mouse.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
  T3.ray.setFromCamera(T3.mouse, T3.cam);
  const hit = T3.ray.intersectObjects(T3.pick, false)[0];
  return hit ? hit.object.userData.spot : null;
}
function buildRoom() {
  const g = new THREE.Group(); T3.sc.add(g);
  // piso de tablones y paredes
  for (let i = 0; i < 8; i++) vox(g, 16, .3, 1.5, i % 2 ? '#5a3d2b' : '#654532', 0, -.3, i * 1.5);
  vox(g, 16, 5.2, .3, '#3b2f4a', 0, 0, -.3);
  vox(g, .3, 5.2, 12, '#35293f', -.3, 0, 0);
  for (let x = .5; x < 16; x += 1) vox(g, .5, 5.2, .04, '#43354f', x, 0, 0);
  for (let z = .5; z < 12; z += 1) vox(g, .04, 5.2, .5, '#3d3048', 0, 0, z);
  vox(g, 16, .3, .1, '#2a2033', 0, 0, 0); vox(g, .1, .3, 12, '#2a2033', 0, 0, 0);
  // alfombra
  { const r = PR.rug(6.4, 4.2); r.position.set(8.2, 0, 7.1); g.add(r); }
  // ventana en la pared izquierda (de noche)
  vox(g, .1, 2.6, 4.2, '#2a2033', 0, 1.6, 1.9); vox(g, .12, 2.2, 3.8, '#0b1030', 0, 1.8, 2.1, null, '#0b1030');
  vox(g, .14, 2.2, .14, '#2a2033', 0, 1.8, 3.93); vox(g, .14, .14, 3.8, '#2a2033', 0, 2.85, 2.1);
  vox(g, .15, .4, .4, '#f3eee6', 0, 3.4, 4.9, null, '#9a9aa0');
  for (let i = 0; i < 6; i++) vox(g, .15, .06, .06, '#f3eee6', 0, 2 + (i * .37) % 1.9, 2.3 + (i * .61) % 3.4, null, '#888');
  vox(g, .3, 3.2, .45, '#c0392b', .05, 1.3, 1.5); vox(g, .3, 3.2, .45, '#c0392b', .05, 1.3, 6.1);
  // sillón (descansar)
  vox(g, 1.6, 1.4, 4.6, 'hit', .2, 0, 1.9, 'descansar');
  pfAdd(g, 'lounge', .85, 0, 3.15, Math.PI / 2, 1.15); pfAdd(g, 'lounge', .85, 0, 5.45, Math.PI / 2, 1.15);
  // teclado (componer)
  vox(g, 2.4, 1.9, 1.1, 'hit', 1.4, 0, .4, 'componer');
  { const kb = PR.keyboardStand(); kb.scale.set(2.5, 1.2, 1.5); kb.position.set(2.6, 0, .95); g.add(kb); g.add(LP.at(LP.cbox(.55, .7, .04, 0xf3eee6), 2.6, 1.55, .62, -.2, 0, 0)); }
  // foto de la banda (la parte de adentro es dinámica)
  vox(g, 1.7, 1.3, .08, '#c9a06b', 1.75, 2.6, 0, 'banda'); vox(g, 1.45, 1.05, .1, '#5fb4ff', 1.88, 2.72, 0, 'banda'); vox(g, 1.45, .3, .11, '#3fbf3f', 1.88, 2.72, 0, 'banda');
  // puerta de la sala (ensayo)
  vox(g, 1.9, 3.5, .12, '#4a2e1c', 4.25, 0, 0, 'ensayo'); vox(g, 2.1, .14, .16, '#2a2033', 4.15, 3.5, 0);
  for (const [px, py, ph] of [[4.4, 1.95, 1.35], [5.25, 1.95, 1.35], [4.4, .25, 1.5], [5.25, .25, 1.5]]) vox(g, .7, ph, .14, '#5a3a22', px, py, 0, 'ensayo');
  vox(g, .1, .14, .22, '#e8c15a', 5.9, 1.6, 0); vox(g, 1.3, .42, .1, '#121018', 4.55, 3.75, 0, 'ensayo'); vox(g, 1.1, .2, .11, '#ffd23f', 4.65, 3.86, 0, 'ensayo', '#7a6000');
  // escritorio con el diario
  vox(g, 2.5, .14, 1.2, '#6b4423', 6.55, 1.1, .25, 'diario');
  for (const [lx, lz] of [[6.65, .35], [8.9, .35], [6.65, 1.3], [8.9, 1.3]]) vox(g, .1, 1.1, .1, '#4a2e17', lx, 0, lz);
  vox(g, .85, .07, .55, '#f4ecd8', 7.35, 1.24, .55, 'diario'); vox(g, .85, .08, .06, '#8e1b2a', 7.35, 1.24, .55, 'diario'); vox(g, .04, .08, .55, '#c9a06b', 7.76, 1.24, .55);
  vox(g, .5, .05, .05, '#ff3b3b', 8.35, 1.25, .8);
  vox(g, .07, 1.05, .07, '#888', 6.8, 1.24, .45); vox(g, .55, .28, .45, '#ffd23f', 6.55, 2.15, .3, null, '#8a6a00');
  // tablón de avisos (los papelitos son dinámicos)
  vox(g, 2.1, 1.45, .1, '#6b4423', 6.75, 2.65, 0, 'avisos'); vox(g, 1.9, 1.25, .12, '#c9a06b', 6.85, 2.75, 0, 'avisos');
  // estante de discos (los discos son dinámicos)
  vox(g, 2.7, .12, .6, '#6b4423', 9.4, 3.1, 0, 'canciones'); vox(g, 2.7, .12, .6, '#6b4423', 9.4, 4.1, 0, 'canciones');
  vox(g, 2.7, 2, .6, 'hit', 9.4, 3, 0, 'canciones');
  // rincón de equipos (guitarra y ampli son dinámicos)
  vox(g, 2.2, 2.6, 1.2, 'hit', 9.6, 0, 0, 'tienda');
  // puerta de salida (shows)
  vox(g, 2, 3.7, .12, '#2e5a3f', 13, 0, 0, 'shows'); vox(g, 2.2, .14, .16, '#2a2033', 12.9, 3.7, 0);
  vox(g, 1.35, 1.6, .14, '#ffd23f', 13.33, 1.55, 0, 'shows'); vox(g, 1.15, 1.4, .16, '#ff3b3b', 13.43, 1.65, 0, 'shows', '#400');
  vox(g, .9, .25, .18, '#ffd23f', 13.55, 2.6, 0, 'shows', '#7a6000');
  vox(g, .1, .14, .22, '#e8c15a', 14.75, 1.7, 0); vox(g, 1.5, .42, .1, '#121018', 13.25, 3.95, 0, 'shows'); vox(g, 1.3, .2, .11, '#3fd28a', 13.35, 4.06, 0, 'shows', '#0a5030');
  // planta
  { const pl = PR.plant(1.6); pl.position.set(15.4, 0, .7); g.add(pl); }
  [['cumbia', 12.35, 3.4, .18, 0], ['rock', .08, 3.3, 8.6, Math.PI / 2]].forEach(([k, x, y, z, r]) => { const p = PR.poster(k, .9, 1.3); p.position.set(x, y, z); p.rotation.y = r; g.add(p); });
  // tele (aparece cuando descansan)
  T3.tv = new THREE.Group(); T3.sc.add(T3.tv);
  vox(T3.tv, 1.4, .5, .8, '#2a2033', 11.4, 0, 5); vox(T3.tv, 1.3, .9, .6, '#1b1b1b', 11.45, .5, 5.1);
  T3.tvScreen = vox(T3.tv, 1.1, .7, .05, '#5fb4ff', 11.55, .6, 5.7, null, '#5fb4ff');
  T3.tv.visible = false;
}
// Partes de la casa que cambian con la partida: foto, discos, avisos, guitarra y ampli
function rebuildDyn() {
  const sig = JSON.stringify([S.members.map(m => m.look), S.songs.filter(s => s.rec).map(s => s.g[0]), (S.cands || []).map(c => c.rar), S.gear && [S.gear.guitarra, S.gear.sonido]]);
  if (sig === T3.sig) return;
  T3.sig = sig;
  const d = T3.dyn;
  T3.pick = T3.pick.filter(m => m.parent !== d);
  while (d.children.length) { const c = d.children.pop(); c.geometry.dispose(); }
  S.members.forEach((m, i) => { const x = 2 + i * .34; vox(d, .22, .3, .12, m.look.shirt, x, 2.85, .02, 'banda'); vox(d, .2, .2, .12, m.look.skin, x + .01, 3.15, .02, 'banda'); vox(d, .22, .07, .13, m.look.hair, x, 3.33, .02, 'banda'); });
  const recs = S.songs.filter(s => s.rec).slice().reverse().slice(0, 20);
  recs.forEach((s, i) => { const row = i < 10 ? 0 : 1, col = i % 10; vox(d, .2, .8, .55, GEN[s.g[0]].c, 9.55 + col * .26, row ? 4.22 : 3.22, .02, 'canciones'); });
  (S.cands || []).slice(0, 5).forEach((c, i) => { const px = 7 + (i % 3) * .58, py = 3.55 - Math.floor(i / 3) * .62; vox(d, .45, .52, .05, '#f4ecd8', px, py - .2, .12, 'avisos'); vox(d, .1, .1, .08, RAR[c.rar].c, px + .17, py + .26, .12, 'avisos'); });
  const gl = S.gear ? S.gear.guitarra : 0, gc = GEAR_T.col[gl];
  vox(d, .12, 1.1, .1, '#c9a06b', 10.55, 1.75, .08, 'tienda'); vox(d, .5, .55, .14, gc, 10.36, 1.25, .06, 'tienda', gl >= 4 ? '#5a4500' : null); vox(d, .65, .45, .14, gc, 10.28, .95, .06, 'tienda', gl >= 4 ? '#5a4500' : null);
  vox(d, .2, .16, .16, '#121018', 10.51, 1.12, .07); vox(d, .3, .1, .2, '#2a2033', 10.46, 2.85, 0);
  const sl = S.gear ? S.gear.sonido : 0, aw = .8 + sl * .25;
  vox(d, aw, aw * .9, .6, '#1b1b1b', 11.9 - aw, 0, .2, 'tienda'); vox(d, aw - .2, .12, .05, '#555', 12 - aw, aw * .9 - .2, .8, 'tienda');
  vox(d, aw * .6, aw * .45, .04, '#333', 11.9 - aw * .8, .12, .8, 'tienda');
}
// Músico low-poly (personajes nuevos de chars.js). Se viste según su género favorito,
// usa sus colores de pelo, piel y remera, y suma los accesorios de su rareza.
// Devuelve las mismas articulaciones que usaba el muñeco voxel: piernas, brazos, cabeza y ojos.
const FEMALE = ['Sofi', 'Vale', 'Cami', 'Juli', 'Flor', 'Mica', 'Lola'];
function lpSpec(m) {
  const L = m.look || {}, fav = m.fav || 'rock', fem = FEMALE.includes(m.name);
  const hex = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
  const o = {skin:hex(L.skin || '#d9a06b'), hairCol:hex(L.hair || '#2b1d1a'), topCol:hex(L.shirt || '#3b5a9a'), female:fem,
    hair:L.long ? 'largo' : (fem ? 'trenzas' : 'corto'), legsCol:0x2f4f86, shoeCol:0x2a1d14};
  const g = {
    rock() { o.legsCol = 0x2f4f86; o.boots = true; o.belt = 0x3a2a1a; },
    metal() { o.hair = 'largo'; o.topCol = 0x1b1b1f; o.legsCol = 0x1b1b1f; o.boots = true; o.studs = true; o.shoeCol = 0x111111; },
    cumbia() { o.stripes = 0xf2f2ee; o.shortSleeve = true; o.shortLegs = true; o.legsCol = 0x1d1d24; o.shoeCol = 0xf4f4f4; if (!fem) o.hat = 'gorra', o.hatCol = 0xf2f2f2; },
    reggae() { o.hair = 'rulos'; o.shortSleeve = true; o.stripes = 0xffd23f; o.legsCol = 0x3a5a2a; o.shortLegs = !fem; o.shoeCol = 0x8a5a2a; },
    punk() { o.hair = 'cresta'; o.studs = true; o.shortSleeve = true; o.legsCol = 0xa3262c; o.boots = true; o.shoeCol = 0x111111; o.belt = 0x111111; },
    tango() { o.hair = fem ? 'largo' : 'engominado'; o.jacket = true; o.jacketCol = 0x35353c; o.legsCol = 0x35353c; o.shoeCol = 0x0f0f0f; o.tie = 0x7a1520; if (!fem) { o.hat = 'sombrero'; o.hatCol = 0x2b2b30; o.mustache = true; } },
    folklore() { o.hat = 'sombrero'; o.hatCol = 0x5a3a20; o.legsCol = 0x4a3a2a; o.boots = true; o.shoeCol = 0x3a2414; o.belt = 0x8a5a2a; },
    pop() { o.shortSleeve = true; o.legsCol = 0xf2f2ee; o.shoeCol = 0xff7cc0; },
    trap() { o.chain = 0xd9a520; o.legsCol = 0x2a2a33; o.shoeCol = 0xf4f4f4; },
    electro() { o.glasses = 0x5fb4ff; o.legsCol = 0x1d1d24; o.shoeCol = 0xf4f4f4; }
  };
  (g[fav] || g.rock)();
  // rareza: raro = gorra, épico = vincha y cadena, leyenda = campera de cuero, lentes y cadena
  if (m.rar === 'raro') { o.hat = 'gorra'; o.hatCol = hex(RAR.raro.c); }
  if (m.rar === 'epico') { o.hat = 'vincha'; o.hatCol = hex(RAR.epico.c); o.chain = 0xd9a520; }
  if (m.rar === 'leyenda') { o.jacket = true; o.jacketCol = 0x1b1b1f; o.glasses = 0x111111; o.chain = 0xd9a520; }
  if (o.hat && o.hair === 'cresta') o.hat = null;
  return o;
}
function makeChar(m) {
  const g = LP.makeChar(lpSpec(m)), J = g.userData.J, eyes = [], closed = [];
  g.scale.setScalar(1.12); // un poco más grandes que en el menú, para que se lean bien de lejos
  J.head.traverse(o => { if (o.name === 'eye') eyes.push(o); if (o.name === 'lid') closed.push(o); });
  // el muñeco viejo tenía su "izquierda" en -x: mapeamos por lado para que las poses sigan iguales
  g.userData = {J, legL:J.legR, legR:J.legL, armL:J.armR, armR:J.armL, head:J.head, eyes, closed};
  return g;
}
function syncChars() {
  const key = S.members.map(m => m.name + m.rar + JSON.stringify(m.look)).join('|');
  if (key === T3.charKey) return;
  T3.charKey = key;
  T3.chars.forEach(c => T3.sc.remove(c.g));
  T3.chars = S.members.map((m, i) => { const g = makeChar(m); T3.sc.add(g); const st = {g, x:4 + i * 2.6, z:8 + (i % 2), tx:0, tz:0, wait:R(0, 3)}; st.tx = st.x; st.tz = st.z; g.position.set(st.x, 0, st.z); return st; });
}
function pose(c, o) {
  const u = c.g.userData;
  // sentado (batería, jurado): rodillas dobladas y cadera baja, como se sienta una persona de verdad
  const sit = (o.legL || 0) < -1.2 && (o.legR || 0) < -1.2;
  c.g.position.set(o.x, (o.y || 0) - (sit ? .45 : 0), o.z); c.g.rotation.set(0, o.ry || 0, o.rz || 0);
  u.legL.rotation.x = o.legL || 0; u.legR.rotation.x = o.legR || 0;
  if (u.J) { u.J.hips.position.y = sit ? .56 : .92; u.J.kneeL.rotation.x = u.J.kneeR.rotation.x = sit ? 1.45 : 0; }
  u.armL.rotation.x = o.armL || 0; u.armR.rotation.x = o.armR || 0;
  u.armL.rotation.z = o.armLz || 0; u.armR.rotation.z = o.armRz || 0;
  u.head.rotation.x = o.head || 0;
  u.eyes.forEach(e => e.visible = !o.sleep); u.closed.forEach(e => e.visible = !!o.sleep);
}
function wander(c, i, t, dt) {
  const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
  if (d < .05) { c.wait -= dt; if (c.wait <= 0) { c.tx = R(3.2, 14.5); c.tz = R(2.8, 10.8); c.wait = R(2, 6); } pose(c, {x:c.x, z:c.z, ry:c.ry || 0}); return; }
  const sp = Math.min(d, 1.4 * dt); c.x += dx / d * sp; c.z += dz / d * sp; c.ry = Math.atan2(dx, dz);
  const sw = Math.sin(t * 9 + i) * .6;
  pose(c, {x:c.x, z:c.z, ry:c.ry, legL:sw, legR:-sw, armL:-sw * .8, armR:sw * .8});
}
// efectos 3D: notas, lamparitas de ideas, bollos de papel
function fxNote(x, y, z, col) {
  const g = new THREE.Group(); vox(g, .14, .1, .05, col, 0, 0, 0, null, col); vox(g, .04, .35, .05, col, .1, .05, 0, null, col); vox(g, .14, .05, .05, col, .1, .36, 0, null, col);
  g.position.set(x, y, z); T3.sc.add(g); T3.fx.push({o:g, vy:.7, life:1.8, kind:'up'});
}
function fxBulb(x, y, z) {
  const g = new THREE.Group(); vox(g, .3, .3, .3, '#ffd23f', -.15, 0, -.15, null, '#ffb000'); vox(g, .16, .12, .16, '#a9a1b8', -.08, -.12, -.08);
  g.position.set(x, y, z); T3.sc.add(g); T3.fx.push({o:g, vy:.35, life:2, kind:'up'});
}
function fxPaper(x, y, z) {
  const g = new THREE.Group(); vox(g, .16, .16, .16, '#f4ecd8', -.08, 0, -.08); g.position.set(x, y, z); T3.sc.add(g);
  T3.fx.push({o:g, vx:R(-1.2, 1.5), vy:R(1.5, 2.5), vz:R(.5, 2.2), life:99, kind:'throw'});
}
function fxTick(dt) {
  for (let i = T3.fx.length - 1; i >= 0; i--) {
    const f = T3.fx[i]; f.life -= dt;
    if (f.kind === 'up') { f.o.position.y += f.vy * dt; f.o.rotation.y += dt * 2; const s = Math.min(1, f.life); f.o.scale.setScalar(Math.max(.01, s)); }
    else if (f.o.position.y > .08) { f.vy -= 6 * dt; f.o.position.x += f.vx * dt; f.o.position.y += f.vy * dt; f.o.position.z += f.vz * dt; f.o.rotation.x += dt * 5; }
    else f.o.position.y = .08;
    if (f.life <= 0) { T3.sc.remove(f.o); T3.fx.splice(i, 1); }
  }
}
function clearFx() { T3.fx.forEach(f => T3.sc.remove(f.o)); T3.fx = []; }
// cuadro a cuadro de la casa 3D
function frameHouse(t, dt) {
  rebuildDyn(); syncChars();
  const a = stage.act, C = T3.chars;
  const night = a && a.type === 'rest';
  T3.amb.intensity += ((night ? .32 : .8) - T3.amb.intensity) * .08;
  T3.sun.intensity += ((night ? .12 : .65) - T3.sun.intensity) * .08;
  T3.tv.visible = !!night; T3.tvLight.intensity = night ? .9 : 0;
  if (night) { const col = ['#5fb4ff', '#3fd28a', '#ff7cc0', '#ffd23f'][Math.floor(t * 3) % 4]; T3.tvScreen.material = mat(col, col); T3.tvLight.color.set(col); }
  if (T3.mode !== (a ? a.type : 'idle')) { T3.mode = a ? a.type : 'idle'; clearFx(); C.forEach(c => { c.tx = c.x; c.tz = c.z; }); }
  const fast = Math.sin(t * 14), slow = Math.sin(t * 5);
  if (a && a.type === 'compose') {
    pose(C[0], {x:2.6, z:1.75, ry:Math.PI, armL:-1.1 + fast * .25, armR:-1.1 - fast * .25});
    pose(C[1], {x:1.25, y:.45, z:3.6, ry:Math.PI / 2, legL:-1.5, legR:-1.5, armL:-.9, armR:-.7 + slow * .4, head:slow * .1});
    pose(C[2], {x:7.8, z:1.95, ry:Math.PI, armR:-1 + Math.sin(t * 6) * .2, head:.35});
    pose(C[3], {x:6.2, z:4.6, ry:.4, armL:-1.2 + fast * .5, armR:-1.2 - fast * .5});
    if (Math.random() < .03) { const i = RI(0, 3), p = [[2.6, 1.75], [1.25, 3.6], [7.8, 1.95], [6.2, 4.6]][i]; if (Math.random() < .4) fxBulb(p[0], 2.6, p[1]); else fxNote(p[0], 2.3, p[1], pick(['#ffd23f', '#ff7cc0', '#5fb4ff'])); }
    if (Math.random() < .012 && T3.fx.filter(f => f.kind === 'throw').length < 14) fxPaper(7.9, 1.6, 1.4);
  } else if (night) {
    pose(C[0], {x:1.25, y:.45, z:3, ry:Math.PI / 2, legL:-1.5, legR:-1.5, head:.35, sleep:true});
    pose(C[1], {x:1.25, y:.45, z:5.2, ry:Math.PI / 2, legL:-1.5, legR:-1.5, head:-.2 + slow * .05, rz:.15, sleep:true});
    pose(C[2], {x:8, y:.25, z:7, ry:0, rz:Math.PI / 2, armL:-.3, sleep:true});
    pose(C[3], {x:12.1, y:.45, z:7.3, ry:Math.PI, legL:-1.5, legR:-1.5, armL:-1.2 + fast * .08, armR:-1.2 - fast * .08});
    if (Math.random() < .03) { const p = pick([[1.25, 2.3, 3], [1.25, 2.3, 5.2], [8.6, 1, 7]]); T3.fx.push({o:zSprite(p), vy:.5, life:2, kind:'up', z:true}); }
  } else C.forEach((c, i) => wander(c, i, t, dt));
  fxTick(dt);
  T3.R3.render(T3.sc, T3.cam);
  // etiquetas y zetas proyectadas a la pantalla
  const w = T3.box.clientWidth, h = T3.box.clientHeight, v = new THREE.Vector3();
  const showLab = !a;
  document.querySelectorAll('#lab3 .l3').forEach(el => {
    const p = SP3[el.dataset.l]; v.set(p[0], p[1], p[2]).project(T3.cam);
    el.style.display = showLab ? '' : 'none';
    el.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px) translate(-50%,-50%)`;
    el.classList.toggle('on', T3.hover === el.dataset.l);
  });
  $('zz3').innerHTML = T3.fx.filter(f => f.z).map(f => { v.copy(f.o.position).project(T3.cam); return `<span style="left:${(v.x + 1) / 2 * w}px;top:${(1 - v.y) / 2 * h}px;opacity:${Math.min(1, f.life)};font-size:${12 + (2 - f.life) * 8}px">Z</span>`; }).join('');
  // barra de progreso de la actividad
  const pr = $('prog3');
  if (a) {
    const p = Math.min(1, a.t / a.dur);
    pr.style.display = 'block';
    pr.innerHTML = `<div><b>${esc(a.label)}</b><span>${PHASES[a.type][Math.min(2, Math.floor(p * 3))]}</span></div><i style="width:${p * 100}%"></i>`;
  } else pr.style.display = 'none';
}
// ---------- Etapa 2: sala de ensayo, escenarios y estudio en 3D ----------
const V3 = {};          // escenas ya armadas (se arman una sola vez)
const FLOATS = [];      // textos flotantes (+XP) proyectados encima del 3D
function newScene(bg, amb, dir) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
  const h = new THREE.HemisphereLight('#fff1dc', '#2a2033', amb); sc.add(h); sc.userData.hemi = h;
  const d = new THREE.DirectionalLight('#ffe8c8', dir); d.position.set(6, 14, 14); d.castShadow = true;
  d.shadow.mapSize.set(QSET[QUAL.level].map, QSET[QUAL.level].map); Object.assign(d.shadow.camera, {left:-14, right:14, top:14, bottom:-14}); d.target.position.set(8, 0, 4);
  sc.add(d, d.target);
  return sc;
}
// cartel con texto dibujado en un canvas (para neones y pantallas)
function textPlane(text, w, h, fg, bg) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  let fs = Math.round(cv.height * .55);
  g.font = `700 ${fs}px 'Pixelify Sans', monospace`;
  const tw = g.measureText(text).width; if (tw > cv.width * .9) { fs = Math.floor(fs * cv.width * .9 / tw); g.font = `700 ${fs}px 'Pixelify Sans', monospace`; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = fg; g.shadowBlur = 18; g.fillStyle = fg; g.fillText(text, cv.width / 2, cv.height / 2 + 4);
  const tex = new THREE.CanvasTexture(cv);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map:tex, transparent:bg === 'transparent'}));
}
function cyl(p, r, h, c, x, y, z, rx, em) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), mat(c, em));
  m.position.set(x, y, z); if (rx) m.rotation.x = rx; m.castShadow = true; p.add(m); return m;
}
function drumKit3(p, x, y, z) {
  const g = PR.drumKit(); g.position.set(x, y, z + .1); p.add(g); return g;
}
function micStand3(p, x, y, z) {
  const g = PR.micStand(); g.position.set(x, y, z); g.rotation.y = Math.PI; p.add(g); return g;
}
function axe(rol) { // guitarra o bajo colgado del músico
  const gl = S.gear ? S.gear[INST[rol].key] : 0, bass = rol === 'Bajo';
  const col = bass ? 0x1f1f1f : parseInt((gl ? GEAR_T.col[gl] : '#ff3b3b').slice(1), 16);
  const g = LP.guitar(col, 0x6b4423, bass);
  g.position.set(-.02, 1.0, .2); g.rotation.z = -.93; return g;
}
function headphones3(c) {
  const h = c.g.userData.head;
  [[-.13, .14], [.13, .14]].forEach(([x, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .1, .1), mat('#1b1b1b')); m.position.set(x, y, 0); h.add(m); });
  const band = new THREE.Mesh(new THREE.BoxGeometry(.29, .03, .05), mat('#1b1b1b')); band.position.set(0, .3, 0); h.add(band);
}
function charsFor(o) {
  const key = S.members.map(m => m.name + m.rar + JSON.stringify(m.look)).join('|') + JSON.stringify(S.gear || {});
  if (o.charKey === key) return;
  o.charKey = key;
  (o.chars || []).forEach(c => o.sc.remove(c.g));
  o.chars = S.members.map(m => {
    const c = {g:makeChar(m)};
    if (m.rol === 'Guitarra' || m.rol === 'Bajo') { c.axe = axe(m.rol); c.g.add(c.axe); }
    if (o.studio) headphones3(c);
    o.sc.add(c.g); return c;
  });
}
function crowdPerson(sc) {
  const g = new THREE.Group();
  vox(g, .6, .75, .4, pick(SHIRT), -.3, .5, -.2); vox(g, .5, .5, .3, '#2a3f6e', -.25, 0, -.15);
  vox(g, .45, .45, .45, pick(SKIN), -.225, 1.25, -.225); vox(g, .48, .12, .48, pick(HAIR), -.24, 1.66, -.24);
  const arms = new THREE.Group(); vox(arms, .14, .55, .14, '#d9a06b', -.42, 1.15, -.07); vox(arms, .14, .55, .14, '#d9a06b', .28, 1.15, -.07); g.add(arms);
  const lighter = new THREE.Group(); lighter.position.set(.35, 1.1, 0);
  vox(lighter, .14, .6, .14, '#d9a06b', -.07, 0, -.07); vox(lighter, .1, .14, .08, '#3b5a9a', -.05, .6, -.04);
  vox(lighter, .07, .12, .07, '#ffb000', -.035, .74, -.035, null, '#ff8c00'); vox(lighter, .04, .07, .04, '#fff2a0', -.02, .8, -.02, null, '#ffe680');
  g.add(lighter); lighter.visible = false;
  g.userData = {arms, lighter, ph:Math.random() * 6, lit:Math.random() < .65}; g.rotation.y = Math.PI;
  g.traverse(o => { o.castShadow = false; });
  sc.add(g); return g;
}
const VCAM = {sala:[[8, 5.2, 12.5], [8, 2, 2.5]], bar:[[8, 6.2, 20.5], [8, 2.3, 3]], club:[[8, 6.6, 21], [8, 2.5, 3]], teatro:[[8, 6.5, 18.5], [8, 2.7, 3]], estadio:[[8, 8.5, 25], [8, 3.6, 3]], studio:[[9, 5.5, 15.5], [8, 2.2, 3]]};
function buildVenue(kind) {
  const night = kind !== 'sala';
  const sc = newScene({sala:'#2a3440', bar:'#2a1612', club:'#0d0a14', teatro:'#1a0a0e', estadio:'#070b22'}[kind], night ? .45 : .8, night ? .35 : .55);
  const o = {sc, kind, crowd:[], beams:[]};
  const h = {sala:.15, bar:.5, club:.7, teatro:.8, estadio:1.3}[kind]; o.h = h;
  vox(sc, 24, .3, 22, {sala:'#3b2f2a', bar:'#3b2a20', club:'#1b1622', teatro:'#4a2e1c', estadio:'#1e3a1e'}[kind], -4, -.3, -4);
  if (kind === 'sala') {
    vox(sc, 16, 6, .3, '#2a3440', 0, 0, -.3); vox(sc, .3, 6, 12, '#26303b', -.3, 0, 0); vox(sc, .3, 6, 12, '#26303b', 16, 0, 0);
    deco(sc, (g, at) => {
      const f = PR.foam(14, 5); f.position.set(.6, .55, 0); g.add(f);
      const r = PR.rug(6.2, 3.6, 0x5a2a3a, 0x6b2f3a, 0xffd23f); r.position.set(8, 0, 7.4); g.add(r);
      const pl = PR.plant(1.5); pl.position.set(15.3, 0, 7.5); g.add(pl);
      const gs = PR.guitarStand(0x2f6fd1); gs.position.set(.7, 0, 7.6); gs.rotation.y = .6; g.add(gs);
      g.add(PR.cables([[2.4, 2.2], [3, 4.5], [5.5, 5.6], [7.6, 5.2]]));
      g.add(PR.cables([[13.7, 2.2], [13, 4.6], [10.5, 5.5], [8.6, 5.3]], 0x2a1a30));
    });
    [['rock', 1.2], ['punk', 14.2]].forEach(([k, x]) => { const p = PR.poster(k, 1.3, 1.8); p.position.set(x, 3.4, .25); sc.add(p); });
  } else if (kind === 'bar') {
    for (let r = 0; r < 13; r++) for (let b = -1; b < 11; b++) vox(sc, 1.9, .62, .3, (r + b) % 3 ? '#6a3226' : '#5a2a20', b * 2 + (r % 2), r * .7, -.3);
    const sign = textPlane('BAR', 3, 1.1, '#ff3b3b', '#120a0a'); sign.position.set(13, 5.2, .05); sc.add(sign);
    const lt = new THREE.PointLight('#ff5a4e', .8, 10); lt.position.set(13, 5, 1.5); sc.add(lt);
    for (const tx of [1, 15]) { vox(sc, 1.2, .1, 1.2, '#4a2e1c', tx - .6, 1.1, 9); vox(sc, .12, 1.1, .12, '#2a2033', tx - .06, 0, 9.54); vox(sc, .2, .35, .2, '#3fbf3f', tx - .1, 1.2, 9.4); }
  } else if (kind === 'club') {
    vox(sc, 24, 9, .3, '#17121f', -4, 0, -.3);
    for (let i = 0; i < 3; i++) {
      const col = ['#ff3b3b', '#5fb4ff', '#ffd23f'][i], sp = new THREE.SpotLight(col, 2.2, 22, .35, .5); sp.position.set(4 + i * 4, 9, 6);
      sc.add(sp, sp.target);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 14, 1, true), new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:.12, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}));
      sc.add(cone); o.beams.push({sp, cone, i});
    }
    const sign = textPlane('CLUB', 3.4, 1.1, '#5fb4ff', '#0d0a14'); sign.position.set(8, 6.6, .05); sc.add(sign);
  } else if (kind === 'teatro') {
    for (let x = -4; x < 20; x += .8) vox(sc, .5, 9, .3, '#8e1b2a', x, 0, -.3), vox(sc, .3, 9, .35, '#a3243a', x + .5, 0, -.35);
    // arco dorado, cortinas recogidas y torres de luces: modelos de Polyfork (los mismos del menú)
    if (THREE.GLTFLoader && typeof pfPut === 'function') {
      const k = 1.62, curtains = [];
      pfPut(sc, 'arch', 8, h - .8 * k, 6.7, 0, k, carveArch).catch(() => {});
      [-1, 1].forEach(s => pfPut(sc, 'curtain', 8 + s * 5.55, h + .8, 6.75, 0, [.42, 2.1, 1]).catch(() => {}));
      [2, 4, 6, 8, 10, 12, 14].forEach(x => pfPut(sc, 'truss', x, 4.2, 3.8).catch(() => {}));
    } else {
      vox(sc, 24, .7, .5, '#d4a63a', -4, 7.3, -.2); for (let x = -4; x < 20; x += 1) vox(sc, .5, .5, .4, '#d4a63a', x, 6.8, -.1);
      for (const sx of [-.5, 14]) for (let i = 0; i < 4; i++) vox(sc, .6, 8, .6, i % 2 ? '#a3243a' : '#8e1b2a', sx + i * .45, 0, 6 - i * .3);
    }
  } else {
    for (let i = 0; i < 80; i++) vox(sc, .08, .08, .08, '#f3eee6', -10 + (i * 37) % 36, 5 + (i * 13) % 12, -6 - (i * 7) % 6, null, '#ffffff');
    for (const tx of [-1, 16.4]) { vox(sc, .5, 10, .5, '#555', tx, 0, 0); vox(sc, 1.4, .9, .5, '#f3eee6', tx - .45, 10, 0, null, '#ffffee'); }
    vox(sc, 15, .4, .4, '#666', .5, 8, .3); vox(sc, .4, 8, .4, '#666', .5, 0, .3); vox(sc, .4, 8, .4, '#666', 15.1, 0, .3);
    const scr = textPlane(S.band.toUpperCase().slice(0, 22), 10, 3, '#ffd23f', '#1d2a55'); scr.position.set(8, 5, .1); sc.add(scr); o.screen = scr;
    for (let i = 0; i < 3; i++) {
      const col = ['#ff3b3b', '#5fb4ff', '#f3eee6'][i], sp = new THREE.SpotLight(col, 2, 30, .3, .5); sp.position.set(3 + i * 5, 8, 2); sc.add(sp, sp.target);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 14, 1, true), new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:.1, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}));
      sc.add(cone); o.beams.push({sp, cone, i});
    }
  }
  // escenario
  vox(sc, 14, h, 6.6, '#2b2233', 1, 0, -.2); vox(sc, 14, .08, .12, '#6a5a80', 1, h - .06, 6.3);
  vox(sc, 3.2, .5, 2.4, '#3d3248', 6.4, h, .4);
  [2.1, 13.9].forEach(ax => { const c = PR.cab(1.05, 1.5); c.position.set(ax, h, 1.2); sc.add(c); });
  [3.6, 12.4].forEach(ax => { const a = PR.amp(.9, .8); a.position.set(ax, h, 1.1); sc.add(a); });
  o.mic = micStand3(sc, 8, h, 5.2);
  o.kit = drumKit3(sc, 8, h + .5, 1.9);
  if (kind !== 'sala') for (let i = 0; i < 70; i++) { const p = crowdPerson(sc); p.position.set(R(-1, 17), 0, R(7.6, 14)); p.visible = false; o.crowd.push(p); }
  o.crowd.sort((a, b) => a.position.z - b.position.z);
  venueDecor(o, kind);
  return o;
}
// muebles de Polyfork (si el cargador está y los modelos cargan; si no, queda la escena voxel)
const pfOK = () => THREE.GLTFLoader && typeof pfPut === 'function';
function pfAdd(sc, key, x, y, z, ry, s, cb) { if (pfOK()) pfPut(sc, key, x, y, z, ry, s, cb).catch(() => {}); }
function houseDecor(sc) {
  pfAdd(sc, 'lamp', .8, 0, 7.1, 0);
  pfAdd(sc, 'shelf', .2, 0, 8.6, Math.PI / 2, 1.2);
  pfAdd(sc, 'boombox', 2.6, 0, 8.6, .6, 1.1);
}
function venueDecor(o, kind) {
  const sc = o.sc, h = o.h;
  if (kind === 'bar') {
    // barra con banquetas a la izquierda del escenario y la rocola a la derecha
    for (let z = 1.5; z <= 5.5; z += 2) { pfAdd(sc, 'barCounter', -.9, 0, z, Math.PI / 2); pfAdd(sc, 'backBar', -2.3, 0, z, Math.PI / 2); }
    [1.2, 2.4, 3.6, 4.8, 6].forEach(z => pfAdd(sc, 'stool', .2, 0, z, -Math.PI / 2));
    pfAdd(sc, 'jukebox', 16.1, 0, 6.6, -Math.PI / 2.4, 1.2);
  } else if (kind === 'club') {
    for (let z = 1.5; z <= 5.5; z += 2) pfAdd(sc, 'onyxBar', 16.6, 0, z, -Math.PI / 2);
    [2.5, 5.2].forEach(z => pfAdd(sc, 'lounge', -.3, 0, z, Math.PI / 2));
    [[.2, 6.6], [15.8, 6.6]].forEach(([x, z]) => pfAdd(sc, 'neonPylon', x, 0, z, 0, 1.2));
    [[3, 6.9], [13, 6.9]].forEach(([x, z]) => pfAdd(sc, 'partySpk', x, 0, z, 0, 1.3));
  } else if (kind === 'estadio') {
    // tribunas con techo a los dos costados y torres de luz atrás
    for (let z = -4; z <= 14; z += 1) {
      pfAdd(sc, 'stands', -5.8, 0, z, Math.PI / 2); pfAdd(sc, 'stands', 21.8, 0, z, -Math.PI / 2);
      if (z % 2 === 0) { pfAdd(sc, 'roof', -6.3, 0, z, Math.PI / 2, [2, 1, 1]); pfAdd(sc, 'roof', 22.3, 0, z, -Math.PI / 2, [2, 1, 1]); }
    }
    [[-4, -5], [20, -5]].forEach(([x, z]) => pfAdd(sc, 'mast', x, 0, z, 0, 1.1));
  }
}
function buildStudio() {
  const sc = newScene('#1f2a33', .75, .5), o = {sc, studio:true, faders:[]};
  vox(sc, 24, .3, 22, '#2b2233', -4, -.3, -4);
  vox(sc, 18, 6, .3, '#1f2a33', -1, 0, -.3);
  deco(sc, (g, at) => {
    const f = PR.foam(7, 4, 0x26333e, 0x2b3a47); f.position.set(.3, .9, 0); g.add(f);
    const c = PR.console(5); c.position.set(3.3, 0, 4.2); g.add(c);
    [1.25, 5.35].forEach(x => { const m = PR.monitor(); m.position.set(x, 1.25, 3.75); m.rotation.y = x < 3 ? .25 : -.25; g.add(m); });
    const ch = PR.chair(0x2a2a33); ch.position.set(3.3, 0, 6.2); g.add(ch);
    const pl = PR.plant(1.2); pl.position.set(6.9, 0, 1); g.add(pl);
  });
  for (let i = 0; i < 14; i++) o.faders.push(vox(sc, .12, .1, .16, i % 4 ? '#ffd23f' : '#ff3b3b', 1.04 + i * .33, 1.02, 3.9));
  // pantalla con la onda de sonido
  o.wcv = document.createElement('canvas'); o.wcv.width = 512; o.wcv.height = 160; o.wtex = new THREE.CanvasTexture(o.wcv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshBasicMaterial({map:o.wtex})); scr.position.set(3.3, 3, .2); sc.add(scr);
  vox(sc, 4.4, 1.5, .1, '#121018', 1.1, 2.25, .08);
  o.prod = {g:makeChar({look:{hair:'#1b1b1b', shirt:'#3b5a9a', skin:'#d9a06b', long:false}})}; headphones3(o.prod); sc.add(o.prod.g);
  // pared de vidrio y cabina
  vox(sc, .3, 5, 9, '#555', 7.6, 0, 0); 
  const glass = new THREE.Mesh(new THREE.BoxGeometry(.08, 3, 7), new THREE.MeshLambertMaterial({color:'#9fd3ff', transparent:true, opacity:.18}));
  glass.position.set(7.75, 2.6, 4.2); sc.add(glass);
  sc.remove(sc.children[sc.children.length - 2]);
  vox(sc, .3, 1.1, 9, '#555', 7.6, 0, 0); vox(sc, .3, 1, 9, '#555', 7.6, 4.1, 0); vox(sc, .3, 5, .6, '#555', 7.6, 0, 0); vox(sc, .3, 5, .6, '#555', 7.6, 0, 8.4);
  deco(sc, (g, at) => {
    const f = PR.foam(7, 5); f.position.set(8.2, .5, .02); g.add(f);
    const r = PR.rug(6.5, 5, 0x3b2f2a, 0x4a3a30, 0xc9a06b); r.position.set(12, 0, 4); g.add(r);
    const a = PR.amp(1, .9); a.position.set(14.6, 0, 6); a.rotation.y = -.5; g.add(a);
    const gs = PR.guitarStand(0xffd23f); gs.position.set(9.2, 0, 6.6); gs.rotation.y = .5; g.add(gs);
  });
  o.rec = textPlane('● REC', 2, .6, '#ff3b3b', '#120a0a'); o.rec.position.set(11.8, 5.4, .1); sc.add(o.rec);
  o.mic = micStand3(sc, 12, 0, 4.4); o.kit = drumKit3(sc, 12, 0, 2.2);
  return o;
}
const BUILDERS = {studio:() => buildStudio(), banda:() => buildBanda(), casting:() => buildCasting(), tienda:() => buildStore(), componer:() => buildComposeRoom(), canciones:() => buildRecords(), diario:() => buildDiary()};
function getScene(kind) { if (!V3[kind]) V3[kind] = BUILDERS[kind] ? BUILDERS[kind]() : buildVenue(kind); return V3[kind]; }
// coloca a la banda sobre el escenario, tocando (o no)
function bandPose(o, t, playing, speed, perf, base) {
  const C = o.chars, h = base.h, sp = speed || 1, b = Math.sin(t * 8 * sp), b2 = Math.sin(t * 16 * sp);
  const jump = playing && perf > 55 ? Math.abs(Math.sin(t * 4 * sp)) * .18 : 0;
  const pos = base.pos;
  // voz
  pose(C[0], {x:pos[0][0], y:h + (playing ? jump : 0), z:pos[0][1], ry:0, armR:playing ? -1.5 : -.1, armL:playing ? -.4 + b * .3 : 0, head:playing ? b * .12 : Math.sin(t * 2) * .03});
  // guitarra y bajo
  pose(C[1], {x:pos[1][0], y:h + (playing ? Math.abs(Math.sin(t * 4 * sp + 1)) * .15 : 0), z:pos[1][1], ry:.35, armL:-1.1, armR:playing ? -.7 + b2 * .35 : -.6, head:playing ? b * .15 : 0});
  pose(C[2], {x:pos[2][0], y:h + (playing ? Math.abs(Math.sin(t * 4 * sp + 2)) * .1 : 0), z:pos[2][1], ry:-.35, armL:-1.1, armR:playing ? -.7 + b * .3 : -.6, head:playing ? b * .1 : 0});
  // batería (sentado)
  pose(C[3], {x:pos[3][0], y:base.dy, z:pos[3][1], ry:0, legL:-1.5, legR:-1.5, armL:playing ? -1.1 + b2 * .5 : -.9, armR:playing ? -1.1 - b2 * .5 : -.9, head:playing ? b * .12 : 0});
}
function moveCam(k, t, sway) {
  const [p, l] = VCAM[k];
  T3.cam.position.set(p[0] + (sway ? Math.sin(t * .4) * 1.2 : 0), p[1], p[2]);
  T3.cam.lookAt(l[0], l[1], l[2]);
}
function frameVenue(kind, t, dt, m) {
  const o = getScene(kind); charsFor(o);
  bandPose(o, t, m.playing, m.slow ? .55 : m.speed, m.slow ? 40 : (m.perf || 60), {h:o.h, dy:o.h + .5 + .1, pos:[[8, 4.4], [4.6, 3.8], [11.4, 3.8], [8, 1.05]]});
  o.crowd.forEach((p, i) => {
    p.visible = i < (m.crowd || 0);
    if (!p.visible) return;
    const u = p.userData, hype = (m.perf || 50) > 45;
    if (m.slow) { // tema lento: encendedores y balanceo
      p.position.y = 0; u.arms.visible = false; u.lighter.visible = u.lit;
      p.rotation.z = Math.sin(t * 1.6 + p.position.x * .3) * .12; u.lighter.rotation.z = Math.sin(t * 1.6 + p.position.x * .3) * .25;
    } else {
      p.rotation.z = 0; u.lighter.visible = false;
      p.position.y = hype ? Math.max(0, Math.sin(t * 9 + u.ph)) * .35 : 0;
      u.arms.visible = (m.perf || 50) > 60 && Math.sin(t * 5 + u.ph) > -.2;
    }
  });
  o.beams.forEach(bm => {
    const tx = 8 + Math.sin(t * (.8 + bm.i * .3) + bm.i * 2) * 6, tz = 4 + Math.cos(t * .7 + bm.i) * 3;
    bm.sp.target.position.set(tx, 0, tz);
    const a = bm.sp.position, dir = new THREE.Vector3(tx - a.x, -a.y, tz - a.z), len = dir.length();
    bm.cone.position.set(a.x + dir.x / 2, a.y + dir.y / 2, a.z + dir.z / 2);
    bm.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate().normalize());
    bm.cone.scale.set(1, len / 9, 1);
    bm.cone.visible = bm.sp.visible = !!m.playing || kind === 'estadio';
  });
  if (m.reh && Math.random() < .03 + m.p * .08) { const c = pick(o.chars); fxDrop(o.sc, c.g.position.x + R(-.3, .3), c.g.position.y + 2, c.g.position.z + .2); }
  if (m.reh && Math.random() < .02) { const c = pick(o.chars); FLOATS.push({x:c.g.position.x, y:c.g.position.y + 2.4, z:c.g.position.z, text:'+XP', life:1.2, col:'#b9a2ff'}); }
  dropTick(o, dt);
  partyFx(o, kind, t, dt, m);
  moveCam(kind, t, m.playing);
  T3.R3.render(o.sc, T3.cam);
}
// papelitos (teatro y estadio con buen show) y fuegos artificiales (estadio)
const PARTY = ['#ff3b3b', '#ffd23f', '#5fb4ff', '#3fd28a', '#ff7cc0', '#f3eee6'];
function partyFx(o, kind, t, dt, m) {
  o.party = o.party || [];
  const big = kind === 'estadio' || kind === 'teatro', good = (m.perf || 0) >= 60;
  if (m.playing && big && good && !m.slow && o.party.filter(q => q.k === 'c').length < 120)
    for (let i = 0; i < 3; i++) {
      const col = pick(PARTY), q = vox(o.sc, .14, .02, .1, col, R(-1, 17), R(7, 10), R(5, 14), null, col);
      q.castShadow = false; o.party.push({o:q, k:'c', vy:-R(.6, 1.2), sp:R(2, 6), life:9});
    }
  if (m.playing && kind === 'estadio' && Math.random() < dt * 1.4) {
    const cx = R(0, 16), cy = R(8, 12), cz = R(-5, -1), col = pick(PARTY);
    for (let i = 0; i < 28; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(R(-1, 1)), sp = R(3, 5);
      const q = vox(o.sc, .16, .16, .16, col, cx, cy, cz, null, col); q.castShadow = false;
      o.party.push({o:q, k:'f', vx:Math.sin(ph) * Math.cos(th) * sp, vy:Math.cos(ph) * sp, vz:Math.sin(ph) * Math.sin(th) * sp * .4, life:R(1.1, 1.6)});
    }
    if (AU.on && au()) { const n = AU.ctx.currentTime + .02; noise(n, .35, .12, 300, 'lowpass'); noise(n + .05, .6, .05, 4000); }
  }
  for (let i = o.party.length - 1; i >= 0; i--) {
    const q = o.party[i]; q.life -= dt;
    if (q.k === 'c') { q.o.position.y += q.vy * dt; q.o.position.x += Math.sin(t * q.sp + i) * dt * .5; q.o.rotation.x += dt * q.sp; q.o.rotation.z += dt * q.sp * .7; if (q.o.position.y < .05) q.life = 0; }
    else { q.vy -= 4 * dt; q.o.position.x += q.vx * dt; q.o.position.y += q.vy * dt; q.o.position.z += q.vz * dt; q.o.scale.setScalar(Math.max(.05, q.life)); }
    if (q.life <= 0 || (!m.playing && q.k === 'f')) { o.sc.remove(q.o); q.o.geometry.dispose(); o.party.splice(i, 1); }
  }
}
function fxDrop(sc, x, y, z) { const m = vox(sc, .07, .12, .07, '#5fb4ff', x, y, z, null, '#1d4f80'); (T3.drops || (T3.drops = [])).push({m, sc, vy:0, life:1}); }
function dropTick(o, dt) {
  (T3.drops || []).forEach(d => { d.vy -= 5 * dt; d.m.position.y += d.vy * dt; d.life -= dt; });
  (T3.drops || []).filter(d => d.life <= 0).forEach(d => d.sc.remove(d.m));
  if (T3.drops) T3.drops = T3.drops.filter(d => d.life > 0);
}
function frameStudio(t, dt, a) {
  const o = getScene('studio'); charsFor(o);
  const p = a.t / a.dur, ph = Math.min(2, Math.floor(p * 3)), C = o.chars, b = Math.sin(t * 9), b2 = Math.sin(t * 16);
  // productor en la consola, mirando hacia la cabina
  pose(o.prod, {x:3.3, z:5.6, ry:Math.PI + .5, armL:-1.2 + Math.sin(t * 3) * .1, armR:-1.2 + Math.sin(t * 2.3 + 1) * .15, head:b * .05});
  o.faders.forEach((f, i) => { f.position.z = 3.98 + Math.sin(t * 1.5 + i) * .35; });
  // por pistas: batería, luego guitarra y bajo, luego voz
  C.forEach(c => { c.g.visible = false; });
  o.kit.visible = ph === 0; o.mic.visible = ph === 2;
  if (ph === 0) { C[3].g.visible = true; pose(C[3], {x:12, y:.6, z:1.35, legL:-1.5, legR:-1.5, armL:-1.1 + b2 * .5, armR:-1.1 - b2 * .5, head:b * .1}); }
  if (ph === 1) { C[1].g.visible = C[2].g.visible = true; pose(C[1], {x:10.4, z:3.6, ry:.3, armL:-1.1, armR:-.7 + b2 * .35, head:b * .12}); pose(C[2], {x:13.6, z:3.6, ry:-.3, armL:-1.1, armR:-.7 + b * .3, head:b * .1}); }
  if (ph === 2) { C[0].g.visible = true; pose(C[0], {x:12, z:3.6, armR:-1.5, armL:-.3 + b * .2, head:b * .1}); }
  o.rec.visible = Math.floor(t * 2) % 2 === 0;
  // onda de sonido en la pantalla
  const g = o.wcv.getContext('2d'), col = GEN[a.song.g[0]].c, W = o.wcv.width, H = o.wcv.height;
  g.fillStyle = '#121018'; g.fillRect(0, 0, W, H);
  const end = Math.round(W * p);
  g.fillStyle = col;
  for (let x = 4; x < end; x += 4) { const hh = Math.max(2, Math.abs(Math.sin(x * .09) + Math.sin(x * .021 + 1) * .8) * 30); g.fillRect(x, H / 2 - hh, 2, hh * 2); }
  g.fillStyle = '#f3eee6'; g.fillRect(end, 8, 2, H - 16);
  o.wtex.needsUpdate = true;
  moveCam('studio', t, false);
  T3.R3.render(o.sc, T3.cam);
}
// textos flotantes y barra superior en las escenas que no son la casa
function overlay3(info) {
  const labs = LABS.splice(0);
  const w = T3.box.clientWidth, h = T3.box.clientHeight, v = new THREE.Vector3();
  for (let i = FLOATS.length - 1; i >= 0; i--) { const f = FLOATS[i]; f.life -= 1 / 60; f.y += .02; if (f.life <= 0) FLOATS.splice(i, 1); }
  $('zz3').innerHTML = FLOATS.map(f => { v.set(f.x, f.y, f.z).project(T3.cam); return `<span style="left:${(v.x + 1) / 2 * w}px;top:${(1 - v.y) / 2 * h}px;opacity:${Math.min(1, f.life)};font-size:14px;color:${f.col}">${f.text}</span>`; }).join('')
    + labs.map(l => { v.set(l.x, l.y, l.z).project(T3.cam); return `<span class="l3" style="left:${(v.x + 1) / 2 * w}px;top:${(1 - v.y) / 2 * h}px;color:${l.col};background:${l.bg};font-size:${narrow3() ? 10 : 12}px">${l.text}</span>`; }).join('');
  const pr = $('prog3');
  if (info) { pr.style.display = 'block'; pr.innerHTML = `<div><b>${esc(info.title)}</b><span>${esc(info.sub)}</span></div>${info.p == null ? '' : `<i style="width:${info.p * 100}%"></i>`}`; }
  else pr.style.display = 'none';
}
// elige qué escena 3D mostrar según lo que está pasando
function frame3d(t, dt) {
  const a = stage.act, sh = stage.show;
  const house = !sh && (view === 'casa' || (a && (a.type === 'compose' || a.type === 'rest'))) && !(a && (a.type === 'rehearse' || a.type === 'record'));
  if (house) { T3.cam.position.set(17, 12.5, 19.5); T3.cam.lookAt(7.4, 1.5, 4.8); frameHouse(t, dt); return; }
  document.querySelectorAll('#lab3 .l3').forEach(el => el.style.display = 'none');
  if (sh) {
    const kind = VKIND[sh.venue], i = Math.min(sh.songs.length - 1, Math.floor(sh.t / SONG_SECS)), song = sh.songs[i];
    const slow = isSlow(song);
    frameVenue(kind, t, dt, {playing:true, perf:sh.perf, crowd:sh.crowd, slow});
    overlay3({title:'EN VIVO · ' + VENUES[sh.venue].n, sub:(slow ? '🔥 tema lento · ' : '♪ ') + (i + 1) + '/' + sh.songs.length + ' "' + song.title + '"', p:sh.t / sh.dur});
  } else if (a && a.type === 'rehearse') {
    const p = a.t / a.dur;
    frameVenue('sala', t, dt, {playing:true, speed:.8 + .7 * p, perf:50, reh:true, p});
    overlay3({title:a.label, sub:PHASES.rehearse[Math.min(2, Math.floor(p * 3))], p});
  } else if (a && a.type === 'record') {
    frameStudio(t, dt, a);
    overlay3({title:a.label, sub:PHASES.record[Math.min(2, Math.floor(a.t / a.dur * 3))], p:a.t / a.dur});
  } else if (view === 'banda') { frameBanda(t, dt); overlay3({title:'Sesión de fotos', sub:'Flash cada 7 segundos · el color del nombre es su rareza', p:null});
  } else if (view === 'avisos') { frameCasting(t, dt); overlay3({title:'Casting', sub:'Cada candidato toca 4 segundos · el jurado opina', p:null});
  } else if (view === 'tienda') { frameStore(t, dt); overlay3({title:'Casa de música', sub:'Tu guitarra actual gira en el pedestal', p:null});
  } else if (view === 'componer') { frameCompose(t, dt); overlay3({title:'Componer', sub:cSel.length ? 'Así reacciona la banda a ' + fusion(cSel)[0].toLowerCase() : 'Elegí géneros abajo y mirá cómo reaccionan', p:null});
  } else if (view === 'canciones') { frameRecords(t, dt); overlay3({title:'Tocadiscos', sub:'Ranking de esta semana en la pared', p:null});
  } else if (view === 'diario') { frameDiary(t, dt); overlay3({title:'Diario de la banda', sub:'Semana ' + S.week, p:null});
  } else if (view === 'shows') {
    const best = VENUES.reduce((acc, v, i) => S.fans >= v.unlock ? i : acc, 0);
    frameVenue(VKIND[best], t, dt, {playing:false, crowd:0});
    overlay3({title:VENUES[best].n, sub:'Elegí abajo dónde tocar y el setlist', p:null});
  } else {
    frameVenue('sala', t, dt, {playing:false});
    overlay3({title:'Sala de ensayo', sub:'Lista para ensayar', p:null});
  }
}
const VKIND = ['bar', 'club', 'teatro', 'estadio'];
const TEMPO = {};
function isSlow(song) { if (!(song.id in TEMPO)) TEMPO[song.id] = makeTune(song).bpm; return TEMPO[song.id] < 100; }

// ---------- Etapa 3: una escena 3D para cada solapa ----------
// arma un grupo de decorado con props.js y lo hornea en una sola malla
function deco(sc, fn) { const g = new THREE.Group(); fn(g, LP.at); const b = PR.bake(g); sc.add(b); return b; }
function room(o, wall, floor) { vox(o.sc, 24, .3, 20, floor, -4, -.3, -4); vox(o.sc, 24, 9, .3, wall, -4, 0, -.3); }
function setCam(p, l) { T3.cam.position.set(p[0], p[1], p[2]); T3.cam.lookAt(l[0], l[1], l[2]); }
function partyBurst(o, x, y, z, n) {
  o.party = o.party || [];
  for (let i = 0; i < n; i++) { const col = pick(PARTY), q = vox(o.sc, .12, .02, .09, col, x + R(-3, 3), y + R(0, 2), z + R(-2, 2), null, col); q.castShadow = false; o.party.push({o:q, k:'c', vy:-R(.8, 1.6), sp:R(2, 6), life:6}); }
}
function partyTick(o, t, dt) {
  (o.party || []).slice().forEach((q, i) => {
    q.life -= dt;
    if (q.k === 'c') { q.o.position.y += q.vy * dt; q.o.rotation.x += dt * q.sp; q.o.rotation.z += dt * q.sp * .7; if (q.o.position.y < .05) q.life = 0; }
    else { q.o.position.y += q.vy * dt; q.o.rotation.y += dt * 4; q.o.scale.setScalar(Math.max(.05, Math.min(1, q.life))); }
    if (q.life <= 0) { o.sc.remove(q.o); q.o.geometry.dispose(); o.party.splice(o.party.indexOf(q), 1); }
  });
}
function rise(o, x, y, z, col, kind) { o.party = o.party || []; const q = vox(o.sc, kind === 'steam' ? .14 : .12, kind === 'steam' ? .14 : .12, kind === 'steam' ? .14 : .12, col, x, y, z, null, col); q.castShadow = false; o.party.push({o:q, k:'u', vy:kind === 'steam' ? .5 : .9, life:kind === 'steam' ? 1.6 : 1.4}); }
const LABS = [];
function lab(x, y, z, text, col, bg) { LABS.push({x, y, z, text, col:col || '#f3eee6', bg:bg || 'rgba(18,16,24,.82)'}); }
function idleBreath(t, i) { return Math.sin(t * 2 + i) * .03; }

// --- Banda: sesión de fotos
function buildBanda() {
  const sc = newScene('#16243a', .85, .55), o = {sc};
  vox(sc, 24, .3, 20, '#2e5a8a', -4, -.3, -4); vox(sc, 24, 9, .3, '#2e5a8a', -4, 0, -.3);
  for (let i = 0; i < 6; i++) vox(sc, 24, .12, .12, '#3366a0', -4, .02 + i * .1, i * .1);
  deco(sc, (g, at) => {
    const b = PR.backdrop(12, 5.5, 0x5f8fc0); b.position.set(8, 0, .4); g.add(b);
  });
  vox(sc, 9.4, .25, 2.6, '#1d3d63', 3.3, 0, 2.6);
  [[1.4, .6], [14.6, -.6]].forEach(([x, r]) => { const s = PR.softbox(); s.position.set(x, 0, 5.2); s.rotation.y = r; sc.add(s); });
  vox(sc, .5, .4, .8, '#1b1b1b', 7.75, 1.3, 9.2); vox(sc, .08, 1.3, .08, '#555', 7.96, 0, 9.5);
  return o;
}
function frameBanda(t, dt) {
  const o = getScene('banda'); charsFor(o);
  const xs = [7.1, 5.3, 10.7, 8.9], C = o.chars;
  C.forEach((c, i) => {
    const m = S.members[i], ph = (t + i * 2.6) % 10, sad = m.mood < 30, b = Math.sin(t * 10);
    let p = {x:xs[i], y:.25 + idleBreath(t, i), z:3.9, ry:(8 - xs[i]) * .08, head:idleBreath(t, i)};
    if (sad) Object.assign(p, {armL:-1.1, armR:-1.1, armLz:.9, armRz:-.9, head:.35});
    else if (ph < 2) Object.assign(p, {armR:-2.7 + b * .25, armRz:-.2});                          // saluda
    else if (ph < 3.5 && (m.rol === 'Guitarra' || m.rol === 'Bajo')) Object.assign(p, {armL:-1.1, armR:-.7 + Math.sin(t * 16) * .4, y:.25 + Math.abs(b) * .12}); // guitarra al aire
    else if (ph < 3.5) Object.assign(p, {armL:-2.9, armR:-2.9, y:.25 + Math.abs(Math.sin(t * 6)) * .3}); // salto con brazos arriba
    pose(c, p);
    lab(xs[i], i % 2 ? 2.5 : 2.95, 3.9, esc(m.name) + ' · ' + m.rol + ' · Nv ' + m.lvl + ' ' + moodFace(m.mood), RAR[m.rar].c);
  });
  // flash de la foto
  const ft = t % 7, hemi = o.sc.userData.hemi;
  hemi.intensity = ft < .12 ? 2.6 : .85;
  if (ft < .12 && !o.shot) { o.shot = true; if (AU.on && au()) noise(AU.ctx.currentTime, .08, .08, 3000); } else if (ft >= .12) o.shot = false;
  const a = Math.sin(t * .25) * .35;
  setCam([8 + Math.sin(a) * 10.5, 3.9, 3.9 + Math.cos(a) * 10.5], [8, 1.5, 3.9]);
  T3.R3.render(o.sc, T3.cam);
}

// --- Contratar: casting
function buildCasting() {
  const sc = newScene('#2a3440', .7, .45), o = {sc};
  room(o, '#2a3440', '#3b2f2a');
  deco(sc, (g, at) => {
    const f = PR.foam(14, 5); f.position.set(.6, .55, 0); g.add(f);
    [3.9, 12.1].forEach(x => { const c = PR.cab(.9, 1.3); c.position.set(x, 0, 2.6); c.rotation.y = x < 8 ? .3 : -.3; g.add(c); });
    const pl = PR.plant(1.4); pl.position.set(15, 0, 7.5); g.add(pl);
  });
  vox(sc, 4.6, .4, 3.2, '#3d3248', 5.7, 0, 1.4); vox(sc, 4.6, .06, .1, '#ffd23f', 5.7, .38, 4.55);
  const sp = new THREE.SpotLight('#ffffff', 1.6, 14, .4, .5); sp.position.set(8, 7, 3); sp.target.position.set(8, 0, 3); sc.add(sp, sp.target);
  o.glow = new THREE.PointLight('#ffffff', 1.4, 6); o.glow.position.set(8, 3.2, 4); sc.add(o.glow);
  deco(sc, (g, at) => {
    const d = PR.desk(6.2, 1.2, 1.07); d.position.set(8, 0, 7.8); g.add(d);
    for (let i = 0; i < 3; i++) { const c = PR.chair(); c.position.set(5.95 + i * 2, 0, 8.85); c.rotation.y = Math.PI; g.add(c); g.add(at(LP.cbox(.5, .02, .35, 0xf4ecd8), 5.95 + i * 2, 1.08, 7.55, 0, (i - 1) * .2, 0)); }
  });
  o.mic = micStand3(sc, 8, .4, 3.7); o.kit = drumKit3(sc, 8, .4, 2.6);
  return o;
}
function frameCasting(t, dt) {
  const o = getScene('casting'); charsFor(o);
  // jurado: los primeros 3 integrantes, sentados de espaldas a la cámara
  const cands = S.cands || [];
  let cand = null, idx = 0;
  if (T3.celebrate && T3.celebrate.t > 0) cand = T3.celebrate.m;
  else if (cands.length) { idx = Math.floor(t / 4) % cands.length; cand = cands[idx]; }
  const key = cand ? cand.name + cand.rol + cand.rar + JSON.stringify(cand.look) : '';
  if (o.candKey !== key) {
    if (o.cand) o.sc.remove(o.cand.g);
    o.cand = null; o.candKey = key;
    if (cand) { o.cand = {g:makeChar(cand)}; if (cand.rol === 'Guitarra' || cand.rol === 'Bajo') o.cand.g.add(axe(cand.rol)); o.sc.add(o.cand.g); }
  }
  const old = cand ? S.members[ROLES.indexOf(cand.rol)] : null;
  const better = cand && old && (cand.skill + cand.comp + cand.car) > (old.skill + old.comp + old.car);
  const b = Math.sin(t * 10), b2 = Math.sin(t * 16);
  o.kit.visible = !!cand && cand.rol === 'Batería'; o.mic.visible = !!cand && cand.rol === 'Voz';
  if (o.cand) {
    const cel = T3.celebrate && T3.celebrate.t > 0, jump = cel ? Math.abs(Math.sin(t * 7)) * .6 : 0;
    if (cand.rol === 'Batería' && !cel) pose(o.cand, {x:8, y:.95, z:1.75, legL:-1.5, legR:-1.5, armL:-1.1 + b2 * .5, armR:-1.1 - b2 * .5, head:b * .1});
    else if (cel) pose(o.cand, {x:8, y:.4 + jump, z:3, armL:-2.9, armR:-2.9});
    else if (cand.rol === 'Voz') pose(o.cand, {x:8, y:.4, z:3, armR:-1.5, armL:-.4 + b * .3, head:b * .12});
    else pose(o.cand, {x:8, y:.4 + Math.abs(Math.sin(t * 4)) * .1, z:3, armL:-1.1, armR:-.7 + b2 * .35, head:b * .12});
    o.glow.color.set(RAR[cand.rar].c);
    if (cel) { if (Math.random() < .3) partyBurst(o, 8, 6, 3.5, 3); lab(8, 3, 3, '¡Bienvenido/a, ' + esc(cand.name) + '!', '#121018', '#ffd23f'); }
    else lab(8, cand.rol === 'Batería' ? 3.2 : 2.9, 3, esc(cand.name) + ' · ' + RAR[cand.rar].n + ' · $' + fmt(cand.cost) + ' (' + (idx + 1) + '/' + cands.length + ')', RAR[cand.rar].c);
  }
  o.chars.forEach((c, i) => {
    c.g.visible = i < 3;
    if (i >= 3) return;
    pose(c, {x:5.95 + i * 2, y:.45, z:8.6, ry:Math.PI, legL:-1.5, legR:-1.5, armL:-1.3, armR:-1.3});
    const hd = c.g.userData.head;
    if (o.cand && !(T3.celebrate && T3.celebrate.t > 0)) { if (better) { hd.rotation.x = Math.sin(t * 6 + i) * .25; hd.rotation.y = 0; } else { hd.rotation.y = Math.sin(t * 7 + i) * .45; hd.rotation.x = 0; } }
    else hd.rotation.y = 0;
  });
  if (o.cand && !(T3.celebrate && T3.celebrate.t > 0)) lab(8, 2.6, 8.6, better ? '👍 El jurado aprueba' : '👎 El jurado no se convence', better ? '#3fd28a' : '#ff5a4e');
  if (!cand) lab(8, 2, 3, 'No hay candidatos: publicá un aviso', '#a9a1b8');
  if (T3.celebrate) T3.celebrate.t -= dt;
  partyTick(o, t, dt);
  setCam([13.5, 6.4, 16.5], [8, 1.7, 4.5]);
  T3.R3.render(o.sc, T3.cam);
}

// --- Equipos: casa de música
function buildStore() {
  const sc = newScene('#3a2a20', .8, .5), o = {sc};
  room(o, '#6b4423', '#4a3428');
  for (let y = .6; y < 8; y += .5) vox(sc, 24, .06, .05, '#5a3a22', -4, y, 0);
  o.wall = [];
  for (let i = 1; i <= 4; i++) {
    const g = new THREE.Group(); g.position.set(1.4 + i * 2.2, 3.1, .45); sc.add(g);
    const c = GEAR_T.col[i];
    const gt = LP.guitar(PR.hex(c), 0xe8c890); gt.scale.setScalar(2.7); gt.position.set(0, -.95, 0); g.add(gt);
    vox(g, .3, .08, .3, '#2a2033', -.15, 1.55, -.2);
    o.wall.push(g);
  }
  drumKit3(sc, 2.4, 0, 4.2);
  deco(sc, (g, at) => {
    const a1 = PR.amp(1.2, 1); a1.position.set(13.6, 0, 1.8); g.add(a1);
    const a2 = PR.amp(1, .8, 0xe8e0d0, 0x8a7a6a); a2.position.set(13.6, 1.05, 1.8); g.add(a2);
    const c1 = PR.cab(1.1, 1.8, 0x1b1b1f); c1.position.set(15.1, 0, 1.8); g.add(c1);
    const ct = PR.counter(3.4); ct.position.set(12.3, 0, 6.05); g.add(ct);
    const rg = PR.register(); rg.position.set(13.2, 1.12, 6.05); rg.rotation.y = Math.PI; g.add(rg);
    const r = PR.rug(5, 3.5, 0x2e5a3f, 0x3a6a4a, 0xe8c15a); r.position.set(7.5, 0, 6); g.add(r);
    const pl = PR.plant(1.3); pl.position.set(.6, 0, 8.5); g.add(pl);
  });
  [['festival', 3.4], ['cumbia', 11.9]].forEach(([k, x]) => { const p = PR.poster(k, 1.2, 1.7); p.position.set(x, 5.3, .2); sc.add(p); });
  o.keeper = {g:makeChar({look:{hair:'#8a8f99', shirt:'#2e7d4f', skin:'#f2c28b', long:false}})}; sc.add(o.keeper.g);
  cyl(sc, .8, .6, '#2a2033', 7.5, .3, 5.2); cyl(sc, .7, .06, '#ffd23f', 7.5, .62, 5.2, 0, '#5a4500');
  o.disp = new THREE.Group(); o.disp.position.set(7.5, 1.8, 5.2); sc.add(o.disp);
  const sp = new THREE.SpotLight('#fff1c8', 1.5, 12, .35, .5); sp.position.set(7.5, 7, 6); sp.target.position.set(7.5, 0, 5.2); sc.add(sp, sp.target);
  return o;
}
function frameStore(t, dt) {
  const o = getScene('tienda');
  const gl = S.gear.guitarra, key = 'g' + gl;
  if (o.dispKey !== key) { o.dispKey = key; while (o.disp.children.length) o.disp.remove(o.disp.children[0]); const a = axe('Guitarra'); a.position.set(0, 0, 0); a.rotation.z = 0; a.scale.setScalar(1.8); o.disp.add(a); }
  o.disp.rotation.y += dt * .9;
  o.disp.position.y = 1.8 + Math.sin(t * 2) * .08;
  o.wall.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.2 + i) * .03; lab(g.position.x, g.position.y + 1.95, .5, (gl >= i + 1 ? '✓ ' : '') + 'Nv ' + (i + 1), gl >= i + 1 ? '#3fd28a' : '#f3eee6'); });
  const waving = T3.bought > 0;
  pose(o.keeper, {x:12, z:4.6, ry:-.2, armR:waving ? -2.7 + Math.sin(t * 10) * .3 : -.2, head:Math.sin(t * 1.5) * .05});
  if (waving) { T3.bought -= dt; if (Math.random() < .5) rise(o, 7.5 + R(-1.2, 1.2), R(1, 3), 5.2 + R(-1, 1), pick(['#ffd23f', '#f3eee6', '#5fb4ff']), 'star'); lab(12, 2.6, 4.6, '¡Gracias por tu compra!', '#121018', '#ffd23f'); }
  lab(7.5, 3.6, 5.2, 'Tu guitarra: ' + INST.Guitarra.n[gl], GEAR_T.col[gl]);
  partyTick(o, t, dt);
  const a = Math.sin(t * .2) * .2;
  setCam([8 + Math.sin(a) * 9, 5.4, 4 + Math.cos(a) * 12.5], [7.8, 2.5, 3.6]);
  T3.R3.render(o.sc, T3.cam);
}

// --- Componer: la banda reacciona a los géneros que elegís
function buildComposeRoom() {
  const sc = newScene('#3b2f4a', .85, .55), o = {sc};
  room(o, '#3b2f4a', '#5a3d2b');
  for (let x = -3.5; x < 20; x += 1) vox(sc, .5, 9, .05, '#43354f', x, 0, 0);
  deco(sc, (g, at) => {
    const r = PR.rug(6.4, 4.2); r.position.set(8, 0, 4.7); g.add(r);
    const kb = PR.keyboardStand(); kb.scale.set(2.6, 1.1, 1.6); kb.position.set(8, 0, 1.6); g.add(kb);
    g.add(at(LP.cbox(.6, .75, .04, 0xf3eee6), 8, 1.6, 1.3, -.2, 0, 0));
    const pl = PR.plant(1.5); pl.position.set(14.8, 0, 1.2); g.add(pl);
    const a = PR.amp(.9, .8); a.position.set(11.6, 0, 1.4); a.rotation.y = -.3; g.add(a);
  });
  [['tango', 3.2], ['rock', 12.8]].forEach(([k, x]) => { const p = PR.poster(k, 1.3, 1.8); p.position.set(x, 3.6, .1); sc.add(p); });
  pfAdd(sc, 'lounge', 2.4, 0, 3.6, Math.PI / 2 - .3); pfAdd(sc, 'lamp', 1.2, 0, 1.4); pfAdd(sc, 'shelf', 14, 0, .3, 0, 1.3);
  return o;
}
function frameCompose(t, dt) {
  const o = getScene('componer'); charsFor(o);
  const pos = [[8, 2.3, Math.PI], [5.3, 3.6, .6], [10.7, 3.6, -.6], [8, 5.2, 0]];
  o.chars.forEach((c, i) => {
    const m = S.members[i], [x, z, ry] = pos[i], hd = c.g.userData.head;
    if (c.axe) c.axe.visible = false;
    if (!cSel.length) { pose(c, {x, z, ry, y:idleBreath(t, i), armR:i === 0 ? -1.1 + Math.sin(t * 8) * .2 : 0, armL:i === 0 ? -1.1 - Math.sin(t * 8) * .2 : 0}); hd.rotation.y = 0;
      lab(x, 2.5, z, esc(m.name) + (narrow3() ? ' ♥ ' : ': le gusta el ') + GEN[m.fav].n.toLowerCase(), GEN[m.fav].c); return; }
    const likes = cSel.includes(m.fav);
    if (likes) { pose(c, {x, z, ry, y:Math.abs(Math.sin(t * 6 + i)) * .45, armL:-2.9, armR:-2.9}); hd.rotation.y = 0; if (Math.random() < .04) rise(o, x, 2.4, z, '#ff7cc0', 'heart'); }
    else { pose(c, {x, z, ry, armL:-1.1, armR:-1.1, armLz:.9, armRz:-.9}); hd.rotation.y = Math.sin(t * 7 + i) * .45; }
    lab(x, 2.6, z, (likes ? '😄 ¡Le copa! ' : '😒 Ni ahí · ') + esc(m.name), likes ? '#3fd28a' : '#ff9a1f');
  });
  partyTick(o, t, dt);
  setCam([8, 4.6, 12], [8, 1.3, 3.4]);
  T3.R3.render(o.sc, T3.cam);
}

// --- Canciones: tocadiscos y ranking
function buildRecords() {
  const sc = newScene('#1d1926', 1, .6), o = {sc};
  room(o, '#2f2940', '#2a2033');
  deco(sc, (g, at) => {
    const tt = PR.turntable(); tt.position.set(8, 0, 4.4); g.add(tt);
    [[3.6, 7], [12.4, 7.2]].forEach(([x, z], i) => { const c = PR.crate(); c.position.set(x, 0, z); c.rotation.y = i ? -.3 : .3; g.add(c); });
    const r = PR.rug(6, 3.4, 0x2a2238, 0x3a2f4a, 0xff7cc0); r.position.set(8, 0, 7.2); g.add(r);
  });
  pfAdd(sc, 'jukebox', 15.4, 0, 6.4, -Math.PI / 2.5, 1.3); pfAdd(sc, 'boombox', 1.4, 0, 7.5, .5, 1.3);
  o.vinyl = new THREE.Group(); o.vinyl.position.set(7.3, 1.38, 4.4); sc.add(o.vinyl);
  o.vinyl.add(PR.vinyl());
  o.label = cyl(o.vinyl, .26, .05, '#ff3b3b', 0, .01, 0); vox(o.vinyl, .1, .02, .5, '#f3eee6', -.05, .035, .05);
  vox(sc, .12, .25, .12, '#8a8f99', 8.6, 1.3, 3.7); o.arm = vox(sc, 1.1, .06, .08, '#c3ced6', 7.6, 1.5, 3.8);
  o.spk = [];
  for (const sx of [2.4, 12.4]) { const g = new THREE.Group(); g.position.set(sx + .65, 0, 3.9); sc.add(g); g.add(PR.cab(1.3, 2.6)); o.spk.push(g); }
  o.bcv = document.createElement('canvas'); o.bcv.width = 768; o.bcv.height = 420; o.btex = new THREE.CanvasTexture(o.bcv);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.83), new THREE.MeshBasicMaterial({map:o.btex})); board.position.set(8, 4.3, .1); sc.add(board);
  vox(sc, 7.3, 4.1, .1, '#121018', 4.35, 2.25, -.02);
  return o;
}
function drawBoard(o) {
  const mine = S.songs.filter(s => s.rec && rankOf(s)).map(s => ({t:s.title, b:S.band, r:rankOf(s), you:true, c:GEN[s.g[0]].c}));
  const rivals = S.rhits.map(h => ({t:h.title, b:h.band, r:Math.max(1, Math.round(110 - h.q * h.hype * 1.05)), c:GEN[h.g].c}));
  const list = [...mine, ...rivals].sort((a, b) => a.r - b.r).slice(0, 6);
  const key = JSON.stringify(list);
  if (o.boardKey === key) return; o.boardKey = key;
  const g = o.bcv.getContext('2d'), W = 768, H = 420;
  g.fillStyle = '#121018'; g.fillRect(0, 0, W, H);
  g.font = "700 40px 'Pixelify Sans', monospace"; g.fillStyle = '#ffd23f'; g.fillText('RANKING', 24, 52);
  g.font = "600 26px system-ui, sans-serif";
  if (!list.length) { g.fillStyle = '#a9a1b8'; g.fillText('Nada sonando todavía. ¡Grabá un tema!', 24, 120); }
  list.forEach((x, i) => {
    const y = 96 + i * 54;
    g.fillStyle = x.you ? 'rgba(255,210,63,.15)' : 'rgba(255,255,255,.04)'; g.fillRect(16, y - 30, W - 32, 46);
    g.fillStyle = x.c; g.fillRect(16, y - 30, 8, 46);
    g.fillStyle = x.you ? '#ffd23f' : '#f3eee6'; g.fillText((x.r > 100 ? '100+' : '#' + x.r) + '  ' + x.t, 36, y);
    g.fillStyle = '#a9a1b8'; g.textAlign = 'right'; g.fillText(x.b, W - 28, y); g.textAlign = 'left';
  });
  o.btex.needsUpdate = true;
}
function frameRecords(t, dt) {
  const o = getScene('canciones');
  const playing = AU.loop && !AU.loop.auto ? S.songs.find(s => s.id === AU.loop.songId) : null;
  if (playing) {
    o.vinyl.rotation.y -= dt * 3.4;
    o.label.material = mat(GEN[playing.g[0]].c);
    o.arm.rotation.y = .35;
    const bpm = AU.loop.tune.bpm, pulse = 1 + Math.pow(Math.abs(Math.sin(t * Math.PI * bpm / 60)), 6) * .07;
    o.spk.forEach(s => s.scale.set(pulse, pulse, pulse));
    if (Math.random() < .08) rise(o, pick([3, 7.3, 13]) + R(-.4, .4), 2.4, 4.3, pick(['#ffd23f', '#ff7cc0', '#5fb4ff']), 'note');
    lab(7.3, 2.2, 4.4, '♪ ' + esc(playing.title), GEN[playing.g[0]].c);
  } else { o.arm.rotation.y = 0; o.spk.forEach(s => s.scale.set(1, 1, 1)); lab(7.3, 2.2, 4.4, 'Tocá ▶ en un tema para escucharlo acá', '#a9a1b8'); }
  drawBoard(o);
  partyTick(o, t, dt);
  setCam([8, 4.4, 14.5], [8, 2.9, 3.4]);
  T3.R3.render(o.sc, T3.cam);
}

// --- Diario: el cuaderno se escribe solo
function buildDiary() {
  const sc = newScene('#140f18', .45, .35), o = {sc};
  vox(sc, 16, .4, 9, '#6b4423', 0, 0, -1); for (let z = -.5; z < 8; z += 1.5) vox(sc, 16, .02, .05, '#5a3a22', 0, .4, z);
  o.pcv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 512; c.height = 640; return c; });
  o.ptex = o.pcv.map(c => new THREE.CanvasTexture(c));
  o.ptex.forEach((tx, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.75), new THREE.MeshLambertMaterial({map:tx})); p.rotation.x = -Math.PI / 2; p.rotation.z = i ? -.04 : .04; p.position.set(6.45 + i * 3.1, .46, 3.4); sc.add(p); });
  vox(sc, 6.6, .05, 4.1, '#8e1b2a', 4.7, .4, 1.35); vox(sc, .12, .07, 3.9, '#c9a06b', 7.94, .43, 1.45);
  o.pen = new THREE.Group(); sc.add(o.pen); const pm = cyl(o.pen, .06, 1.3, '#3b5a9a', 0, .65, 0); pm.rotation.z = .5; cyl(o.pen, .03, .15, '#c3ced6', -.32, .08, 0).rotation.z = .5;
  const lamp = new THREE.PointLight('#ffd27a', 1.5, 12); lamp.position.set(3, 4, 2); sc.add(lamp);
  const dl = PR.lampDesk(); dl.scale.setScalar(3.6); dl.position.set(2.4, .4, .8); sc.add(dl);
  const mg = PR.mug(); mg.position.set(13, .4, 3.6); sc.add(mg);
  const pl = PR.plant(1.6); pl.position.set(15, .4, .6); sc.add(pl);
  vox(sc, 1.6, .25, 2.2, '#2e5a8a', 12.2, .4, 6); vox(sc, 1.6, .2, 2.2, '#c0392b', 12.3, .65, 6.1);
  return o;
}
function wrapText(g, txt, x, y, maxW, lh) {
  const words = txt.split(' '); let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = test; }
  if (line) g.fillText(line, x, y); return y + lh;
}
function paper(g) {
  g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = '#c9d6e8'; g.lineWidth = 2; for (let y = 60; y < 640; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = '#e26b5e'; g.beginPath(); g.moveTo(50, 0); g.lineTo(50, 640); g.stroke();
  g.fillStyle = '#2b1d1a'; g.font = "600 36px 'Caveat', cursive";
}
function frameDiary(t, dt) {
  const o = getScene('diario');
  const entries = S.log.slice(0, 7).map(l => typeof l === 'string' ? l : 'Semana ' + l.w + ': ' + l.t);
  const newest = entries[0] || '';
  if (o.last !== newest) { o.last = newest; o.typed = 0; o.leftKey = null; }
  // página izquierda: las anteriores
  const lk = entries.slice(1).join('|');
  if (o.leftKey !== lk) { o.leftKey = lk; const g = o.pcv[0].getContext('2d'); paper(g); let y = 52; entries.slice(1, 5).forEach(e => { y = wrapText(g, e, 60, y, 430, 40); }); o.ptex[0].needsUpdate = true; }
  // página derecha: la última novedad, escribiéndose
  const before = o.typed;
  o.typed = Math.min(newest.length, o.typed + dt * 18);
  if (Math.floor(before) !== Math.floor(o.typed) || !o.drawnOnce) {
    o.drawnOnce = true;
    const g = o.pcv[1].getContext('2d'); paper(g);
    g.font = "700 34px 'Caveat', cursive"; g.fillStyle = '#8e1b2a'; g.fillText('Última novedad', 60, 52);
    g.font = "600 40px 'Caveat', cursive"; g.fillStyle = '#2b1d1a';
    wrapText(g, newest.slice(0, Math.floor(o.typed)), 60, 132, 430, 40);
    o.ptex[1].needsUpdate = true;
  }
  const writing = o.typed < newest.length;
  const px = 8.2 + (writing ? (o.typed % 26) / 26 * 2.3 : 2.4), pz = 2.3 + (writing ? Math.min(2.6, Math.floor(o.typed / 26) * .25) : 3);
  o.pen.position.set(px, .5 + (writing ? Math.abs(Math.sin(t * 18)) * .06 : .25), pz);
  if (Math.random() < .08) rise(o, 13 + R(-.2, .2), 1.4, 3.6 + R(-.2, .2), '#e8e4f0', 'steam');
  partyTick(o, t, dt);
  setCam([8, 8.4, 9.6], [8, .4, 3.3]);
  T3.R3.render(o.sc, T3.cam);
}

function zSprite(p) { const o = new THREE.Object3D(); o.position.set(p[0], p[1], p[2]); T3.sc.add(o); return o; }

