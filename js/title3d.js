// Banda Tycoon · title3d.js
// Escena 3D de la pantalla de inicio: un teatro por dentro. Arco dorado, telones de terciopelo,
// torres de luces, butacas y paredes con molduras, con la banda tocando en el escenario.
// Las piezas del teatro son modelos de Polyfork (https://polyfork.dev, licencia CC BY 4.0);
// al arco le sacamos el telón cerrado del medio y lo reemplazamos por cortinas abiertas.
// Tiene su propio renderer: se crea al abrir el menú y se libera al empezar a jugar.

const TT = {on:false, R:null, sc:null, cam:null, band:[], crowd:[], lights:[], beams:[], t:0, models:{}};
const PF_MODELS = {
  arch:'opera-proscenium-arch-19e969', curtain:'proscenium-curtain-bay-4fac1f', truss:'stage-lighting-truss-run-34a824',
  cyclo:'painted-cyclorama-backdrop-a50fc3', seats:'concert-seat-row-b11dd8', wall:'baroque-panelled-wall-8658ed',
  floor:'concert-hall-floor-tile-c35ae9', deck:'hall-stage-deck-1f5a11', riser:'stage-riser-deck-6f7c04',
  stair:'stage-stair-unit-63da58', mic:'vintage-microphone-stand-c5ba82',
  // bar, club, estadio y casa
  barCounter:'bar-counter-run-ab3b08', backBar:'back-bar-shelf-and-f5f279', stool:'bar-stool-0de3c8', jukebox:'jukebox-1e2ea6',
  onyxBar:'backlit-onyx-back-bar-0cb6e3', lounge:'lounge-sofa-c34b3e', partySpk:'portable-party-speaker-92cdc1', neonPylon:'neon-sign-pylon-dcc03c',
  stands:'grandstand-seating-run-fc9023', mast:'floodlight-mast-4482be', roof:'stand-roof-run-cfd457',
  lamp:'arc-floor-lamp-fa0b5f', shelf:'library-shelf-run-570904', boombox:'boombox-d0048f'
};
const PF_CREDIT = 'Opera Proscenium Arch, Proscenium Curtain Bay, Stage Lighting Truss Run, Painted Cyclorama Backdrop, Concert Seat Row, Baroque Panelled Wall, Concert Hall Floor Tile, Hall Stage Deck, Stage Riser Deck, Stage Stair Unit, Vintage Microphone Stand, Bar Counter Run, Back-Bar Shelf and Mirror, Bar Stool, Jukebox, Backlit Onyx Back-Bar Run, Lounge Sofa, Portable Party Speaker, Neon Sign Pylon, Grandstand Seating Run, Floodlight Mast, Stand Roof Run, Arc Floor Lamp, Library Shelf Run y Boombox, de Polyfork (polyfork.dev), licencia CC BY 4.0. Modificados: telón central del arco quitado, colores ajustados, convertidos a glTF.';

function titleBandStyles() {
  // si hay partida guardada, la banda del menú se viste según el género favorito de cada integrante
  const byGen = {rock:'rock', metal:'rock', cumbia:'cumbia', reggae:'cumbia', punk:'punk', tango:'tango', folklore:'tango', trap:'trap', pop:'trap', electro:'trap'};
  const base = ['tango', 'rock', 'trap', 'cumbia', 'punk'];
  if (typeof S === 'object' && S && S.members && S.members.length) {
    const st = S.members.slice(0, 5).map(m => byGen[m.fav] || 'rock');
    while (st.length < 5) st.push(base[st.length]);
    return st;
  }
  return base;
}

// carga un modelo de Polyfork una sola vez y devuelve copias
function pfLoad(key) {
  if (TT.models[key]) return TT.models[key];
  TT.models[key] = new Promise((res, rej) => {
    new THREE.GLTFLoader().load('models/' + PF_MODELS[key] + '.json', g => {
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = false; o.receiveShadow = true;
        // los colores de Polyfork vienen en espacio lineal; los pasamos a sRGB porque el juego no corrige gamma
        const fix = m => new THREE.MeshLambertMaterial({vertexColors:!!o.geometry.attributes.color, color:m.color ? m.color.clone().convertLinearToSRGB() : 0xffffff});
        o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
        const col = o.geometry.attributes.color;
        if (col && !o.geometry.userData.srgb) {
          const c = new THREE.Color();
          for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).convertLinearToSRGB(); col.setXYZ(i, c.r, c.g, c.b); }
          o.geometry.userData.srgb = true;
        }
      });
      res(g.scene);
    }, undefined, rej);
  });
  return TT.models[key];
}
// pone una copia del modelo en una escena (si la escena sigue viva cuando termina de cargar)
function pfPut(sc, key, x, y, z, ry, s, cb, alive) {
  return pfLoad(key).then(m => {
    if (alive && !alive()) return null;
    const o = m.clone(); o.position.set(x, y, z); o.rotation.y = ry || 0;
    if (s) { if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(s[0], s[1], s[2]); }
    if (cb) cb(o);
    sc.add(o); return o;
  });
}
function pfPlace(key, x, y, z, ry, s, cb) {
  const sc = TT.sc;
  return pfPut(sc, key, x, y, z, ry, s, cb, () => TT.sc === sc);
}
// saca del arco el telón cerrado del medio y deja solo la bambalina de arriba
function carveArch(o) {
  o.traverse(m => {
    if (!m.isMesh || m.name.indexOf('matte') < 0) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const pos = g.attributes.position, keep = [];
    for (let i = 0; i < pos.count; i += 3) if (Math.min(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)) > 5.15) keep.push(i);
    const ng = new THREE.BufferGeometry();
    ['position', 'normal', 'color'].forEach(k => {
      const a = g.attributes[k]; if (!a) return;
      const arr = new Float32Array(keep.length * 3 * a.itemSize);
      keep.forEach((v, n) => { for (let t = 0; t < 3; t++) for (let c = 0; c < a.itemSize; c++) arr[(n * 3 + t) * a.itemSize + c] = a.array[(v + t) * a.itemSize + c]; });
      ng.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize));
    });
    ng.userData.srgb = true;
    m.geometry = ng;
  });
}

function initTitle3d() {
  if (TT.R || !T3.ok) return !!TT.R;
  if (!THREE.GLTFLoader) return false;
  const cv = $('tcv');
  try { TT.R = makeRenderer(cv); } catch (e) { return false; }
  const R = TT.R, {at, cbox, cyl} = LP;
  R.setPixelRatio(qualPixelRatio());
  R.shadowMap.enabled = QSET[QUAL.level].shadows; R.shadowMap.type = THREE.PCFShadowMap;
  R.setClearColor(0x0c0810);
  const sc = TT.sc = new THREE.Scene();
  sc.fog = new THREE.Fog(0x0c0810, 20, 42);
  sc.add(new THREE.HemisphereLight(0xffe2c0, 0x2a1418, .42));
  const front = new THREE.DirectionalLight(0xfff0dd, .55); front.position.set(2, 9, 10); front.target.position.set(0, 1, -2);
  front.castShadow = QSET[QUAL.level].shadows; front.shadow.mapSize.set(QSET[QUAL.level].map, QSET[QUAL.level].map);
  Object.assign(front.shadow.camera, {left:-6, right:6, top:6, bottom:-3, far:30}); sc.add(front, front.target);

  // ---- base mientras cargan los modelos: piso, escenario y paredes oscuras ----
  const piso = cbox(18, .1, 22, 0x4a3020); piso.position.set(0, -.06, 8); piso.receiveShadow = true; sc.add(piso);
  const tabla = cbox(8.2, .79, 6.2, 0x6a4630); tabla.position.set(0, .4, -1.9); tabla.receiveShadow = true; sc.add(tabla);
  const fondoEsc = cbox(12, 10, .3, 0x140c18); fondoEsc.position.set(0, 5, -7.6); sc.add(fondoEsc);
  [-1, 1].forEach(s => { const p = cbox(.3, 11, 22, 0x24141c); p.position.set(s * 8.5, 5.5, 8); sc.add(p); });
  const techo = cbox(18, .3, 22, 0x140a10); techo.position.set(0, 10.5, 8); sc.add(techo);
  const frente = cbox(18, 11, .3, 0x24141c); frente.position.set(0, 5.5, -.95);
  // pared con hueco por si el arco no carga
  [-1, 1].forEach(s => { const p = cbox(5, 11, .3, 0x24141c); p.position.set(s * 6.5, 5.5, -.95); sc.add(p); });
  const dintel = cbox(8, 4, .3, 0x24141c); dintel.position.set(0, 9, -.95); sc.add(dintel);

  // ---- piezas de Polyfork ----
  pfPlace('arch', 0, 0, 0, 0, 1, carveArch);
  [-1, 1].forEach(s => pfPlace('curtain', s * 3.45, 2.2, .1, 0, [.3, 1.27, 1]));
  for (let x = -3; x <= 3; x += 2) for (let z = -4.6; z <= 1; z += 1) pfPlace('deck', x, 0, z, 0, [1, .8 / .6, 1]);
  pfPlace('riser', 0, .8, -4.1, 0, [1.1, 1, 1]);
  [-1, 1].forEach(s => pfPlace('stair', s * 4.45, 0, .7, s * -Math.PI / 2, [1, .67, 1]));
  pfPlace('cyclo', 0, .8, -5.6, 0, [.75, .9, .75], o => o.traverse(m => { if (m.isMesh) [].concat(m.material).forEach(mt => mt.color.multiplyScalar(.5)); }));
  [-3, -1, 1, 3].forEach(x => { pfPlace('truss', x, 3.6, -.6); pfPlace('truss', x, 3.6, -3.2); });
  for (let x = -7; x <= 7; x += 2) for (let z = 2; z <= 18; z += 2) pfPlace('floor', x, .001, z);
  for (let z = 2; z <= 18; z += 2) [-1, 1].forEach(s => pfPlace('wall', s * 8.2, 0, z, s * -Math.PI / 2));
  for (let r = 0; r < 4; r++) for (let x = -6; x <= 6; x += 2) if (Math.abs(x) > 0) pfPlace('seats', x, 0, 7 + r * 1.3, Math.PI);

  // ---- la banda ----
  const st = titleBandStyles();
  const pos = [[-2.5, -2.1, .3], [-1.2, -1.4, .15], [.1, -.6, 0], [1.4, -1.6, -.2], [2.6, -1.2, -.35]];
  TT.band = st.map((k, i) => {
    const ch = LP.makeChar(LP.STYLES[k]); ch.position.set(pos[i][0], .8, pos[i][1]); ch.rotation.y = pos[i][2]; sc.add(ch);
    ch.userData.kind = k; return ch;
  });
  TT.band.forEach(ch => {
    const J = ch.userData.J, k = ch.userData.kind;
    if (k === 'rock' || k === 'punk') J.torso.add(at(k === 'rock' ? LP.guitar(0xc8202c, 0x6b4423) : LP.guitar(0x111111, 0x3a2a1a, true), -.02, .07, .19, 0, 0, -.93));
    else if (k === 'tango') J.torso.add(at(LP.bandoneon(), 0, .12, .25));
    else if (k === 'cumbia') { const kb = LP.keyboard(); kb.position.set(ch.position.x, 1.75, ch.position.z + .45); kb.rotation.y = ch.rotation.y; sc.add(kb); }
    else pfPlace('mic', ch.position.x, .8, ch.position.z + .42, Math.PI);
  });
  const dr = LP.drums(); dr.position.set(0, 1.2, -3.7); sc.add(dr);
  const bata = LP.makeChar(LP.STYLES.bata); bata.position.set(0, 1.2, -4.25); sc.add(bata); bata.userData.kind = 'bata';
  [-1, 1].forEach(s => bata.userData.J[s < 0 ? 'elbowR' : 'elbowL'].add(at(cbox(.02, .02, .38, 0xe8d2a0), 0, -.25, .12)));
  TT.band.push(bata);
  [-1, 1].forEach(s => { const p = cbox(.8, 1.5, .7, 0x16161a); p.position.set(s * 3.3, 1.55, .55); sc.add(p); [.3, -.3].forEach(y => sc.add(at(cyl(.24, .24, .05, 0x33333a, 10), s * 3.3, 1.55 + y, .91, Math.PI / 2, 0, 0))); });

  // ---- público: fans parados adelante y gente sentada en las butacas ----
  const keys = Object.keys(LP.STYLES);
  TT.crowd = [];
  const persona = (i, sit) => {
    const base = Object.assign({}, LP.STYLES[keys[(i * 5 + 2) % keys.length]]);
    base.skin = LP.SKINS[(i * 3) % LP.SKINS.length];
    base.topCol = [0x2f6fd1, 0xd13a3a, 0x3fa060, 0xe0b04f, 0x7a4fd1, 0xeeeeee, 0x303038][i % 7];
    const p = LP.makeChar(base); p.userData.ph = i * .7; p.userData.sit = sit; return p;
  };
  for (let i = 0; i < 9; i++) {
    const p = persona(i, false);
    p.position.set(-3.4 + (i % 5) * 1.7 + (i > 4 ? .85 : 0), 0, 2.8 + (i > 4 ? 1.2 : 0) + Math.sin(i * 2) * .2);
    p.rotation.y = Math.PI + Math.sin(i) * .25; sc.add(p); TT.crowd.push(p);
  }
  [[-5.25, 7], [2.25, 7], [4.75, 7], [-4.75, 8.3], [3.25, 8.3], [5.25, 9.6]].forEach(([x, z], i) => {
    const p = persona(i + 9, true); p.position.set(x, 0, z + .05); p.rotation.y = Math.PI; sc.add(p); TT.crowd.push(p);
  });

  // ---- luces de escenario de colores que barren ----
  TT.lights = [[0xff3b5c, -2.5], [0x3fa0ff, 2.5], [0xffd23f, 0], [0xff8a3f, -1], [0x9a5bff, 1]].map(([col, x], i) => {
    const l = new THREE.SpotLight(col, 1.7, 16, .38, .6, 1.2); l.position.set(x, 7.2, i < 3 ? -.6 : -3.2); l.target.position.set(x * .5, .8, -2); sc.add(l, l.target); return l;
  });
  TT.beams = TT.lights.slice(0, 3).map(l => {
    const g = new THREE.ConeGeometry(1.1, 6.4, 16, 1, true); g.translate(0, -3.2, 0); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color:l.color, transparent:true, opacity:.08, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, fog:false}));
    m.position.copy(l.position); sc.add(m); m.userData.l = l; return m;
  });
  [-1, 1].forEach(s => [5, 11].forEach(z => { const p = new THREE.PointLight(0xffb060, .4, 8, 1.8); p.position.set(s * 7.4, 3.3, z); sc.add(p); }));

  TT.cam = new THREE.PerspectiveCamera(40, 1, .1, 80);
  return true;
}

// pose de cada integrante según su instrumento, con algo de ritmo
function titlePose(ch, t, i) {
  const J = ch.userData.J, k = ch.userData.kind, beat = Math.sin(t * 4 + i);
  if (k !== 'bata') J.hips.position.y = .92 + beat * .012;
  J.head.rotation.x = beat * .08;
  if (k === 'rock' || k === 'punk') {
    J.armL.rotation.set(-.75, 0, .55); J.elbowL.rotation.set(-1.25, 0, -.2);
    J.armR.rotation.set(-.35, 0, -.05); J.elbowR.rotation.set(-1.05 + Math.sin(t * 16 + i) * .25, 0, .35);
    J.legL.rotation.z = .12; J.legR.rotation.z = -.12;
    if (k === 'punk') { J.hips.position.y = .92 + Math.abs(Math.sin(t * 5)) * .08; J.head.rotation.x = Math.sin(t * 10) * .2; }
  } else if (k === 'tango') {
    const fuelle = Math.sin(t * 2.2) * .25;
    J.armL.rotation.set(-.6, 0, -.15 - fuelle * .3); J.elbowL.rotation.set(-1.0, 0, .4 + fuelle);
    J.armR.rotation.set(-.6, 0, .15 + fuelle * .3); J.elbowR.rotation.set(-1.0, 0, -.4 - fuelle);
    J.head.rotation.z = .15; J.torso.rotation.x = .08;
  } else if (k === 'cumbia') {
    J.armL.rotation.set(-.9, 0, -.1); J.elbowL.rotation.set(-.6 + Math.sin(t * 12) * .1, 0, 0);
    J.armR.rotation.set(-.9, 0, .1); J.elbowR.rotation.set(-.6 + Math.cos(t * 12) * .1, 0, 0);
    J.hips.rotation.y = Math.sin(t * 4) * .15; J.torso.rotation.y = -Math.sin(t * 4) * .1;
  } else if (k === 'bata') {
    sitPose(J);
    const hit = Math.sin(t * 10);
    J.armL.rotation.set(-.7, 0, .25); J.armR.rotation.set(-.7, 0, -.25);
    J.elbowL.rotation.set(-.6 + hit * .35, 0, 0); J.elbowR.rotation.set(-.6 - hit * .35, 0, 0);
  } else { // cantante
    J.armR.rotation.set(-1.25, 0, .1); J.elbowR.rotation.set(-1.6, 0, 0);
    J.armL.rotation.set(-.3 + Math.sin(t * 3) * .6, 0, -.6); J.elbowL.rotation.set(-.6, 0, 0);
    J.torso.rotation.y = Math.sin(t * 2) * .15; J.legL.rotation.x = -.2; J.kneeL.rotation.x = .3;
  }
}
function sitPose(J) {
  J.hips.position.y = .56;
  J.legL.rotation.set(-1.45, 0, .12); J.legR.rotation.set(-1.45, 0, -.12); J.kneeL.rotation.x = 1.45; J.kneeR.rotation.x = 1.45;
}

function titleFrame(t) {
  if (!TT.R) return;
  const cv = $('tcv'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.floor(w * TT.R.getPixelRatio()) || cv.height !== Math.floor(h * TT.R.getPixelRatio())) TT.R.setSize(w, h, false);
  TT.band.forEach((ch, i) => titlePose(ch, t, i));
  TT.crowd.forEach((p, i) => {
    const J = p.userData.J, ph = p.userData.ph;
    if (p.userData.sit) { // sentados: cabecean y aplauden de vez en cuando
      sitPose(J); J.head.rotation.x = Math.sin(t * 4 + ph) * .1;
      const clap = Math.sin(t * .5 + ph) > .6, cl = Math.sin(t * 14) * .2;
      J.armL.rotation.set(clap ? -1.1 : -.3, 0, clap ? .45 + cl : 0); J.armR.rotation.set(clap ? -1.1 : -.3, 0, clap ? -.45 - cl : 0);
      J.elbowL.rotation.x = J.elbowR.rotation.x = -.8;
      return;
    }
    const jump = Math.max(0, Math.sin(t * 4 + ph));
    J.hips.position.y = .92 + jump * .07;
    const up = Math.sin(t * .7 + ph) > .3;
    J.armL.rotation.set(up ? -2.8 + jump * .3 : 0, 0, up ? .2 : -.1); J.armR.rotation.set(up && i % 2 ? -2.8 + jump * .3 : 0, 0, up ? -.2 : .1);
    J.head.rotation.x = -.15 + jump * .1;
  });
  TT.lights.forEach((l, i) => { l.target.position.x = Math.sin(t * .9 + i * 2) * 2.6; l.intensity = 1.3 + Math.max(0, Math.sin(t * 4 + i)) * .9; });
  TT.beams.forEach(b => { b.lookAt(b.userData.l.target.position); b.material.opacity = .04 + b.userData.l.intensity * .022; });
  // cámara: desde la platea; en pantallas anchas la banda queda a la derecha (el menú va a la izquierda)
  const wide = w / h > 1.15, port = w / h < .8;
  TT.cam.aspect = w / h; TT.cam.fov = port ? 60 : 40; TT.cam.updateProjectionMatrix();
  const sway = Math.sin(t * .1);
  TT.cam.position.set((wide ? -3.2 : 0) + sway * (port ? .6 : 1.4), port ? 3.8 : 3.6, port ? 15 : 12.5);
  TT.cam.lookAt((wide ? -3.2 : 0) + sway * .5, port ? 1.0 : 2.3, -2);
  TT.R.render(TT.sc, TT.cam);
}

function disposeTitle3d() {
  if (!TT.R) return;
  try {
    TT.sc.traverse(o => { if (o.geometry && !o.geometry.userData.srgb) o.geometry.dispose(); });
    TT.R.dispose(); TT.R.forceContextLoss();
  } catch (e) {}
  // un canvas que perdió el contexto no sirve más: lo cambiamos por uno nuevo para la próxima vez
  const old = $('tcv'); if (old) old.replaceWith(old.cloneNode(false));
  TT.R = null; TT.sc = null; TT.band = []; TT.crowd = []; TT.beams = []; TT.lights = [];
}
