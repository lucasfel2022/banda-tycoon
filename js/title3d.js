// Banda Tycoon · title3d.js
// Escena 3D de la pantalla de inicio: un pasaje de barrio de noche, casas chorizo, faroles,
// guirnaldas de lamparitas, la banda tocando arriba de una tarima y la gente mirando.
// Tiene su propio renderer: se crea al abrir el menú y se libera al empezar a jugar.

const TT = {on:false, R:null, sc:null, cam:null, band:[], crowd:[], lights:[], t:0};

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

function titleTex(draw, w, h, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

function initTitle3d() {
  if (TT.R || !T3.ok) return !!TT.R;
  const cv = $('tcv');
  try { TT.R = makeRenderer(cv); } catch (e) { return false; }
  const R = TT.R, {at, cbox, cyl, tbox} = LP;
  R.setPixelRatio(qualPixelRatio());
  R.shadowMap.enabled = QSET[QUAL.level].shadows; R.shadowMap.type = THREE.PCFShadowMap;
  R.setClearColor(0x0b0a1c);
  const sc = TT.sc = new THREE.Scene();
  sc.fog = new THREE.Fog(0x0b0a1c, 14, 34);
  sc.add(new THREE.HemisphereLight(0x8090ff, 0x2a1a22, .5));
  const moon = new THREE.DirectionalLight(0xaab8ff, .45); moon.position.set(-6, 12, 4); moon.castShadow = QSET[QUAL.level].shadows;
  moon.shadow.mapSize.set(QSET[QUAL.level].map, QSET[QUAL.level].map); Object.assign(moon.shadow.camera, {left:-8, right:8, top:8, bottom:-8, far:40}); sc.add(moon);

  // ---- calle de adoquines y veredas ----
  const adoq = titleTex((x, w, h) => {
    x.fillStyle = '#2b2a33'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const o = r % 2 ? 16 : 0, v = 52 + ((r * 7 + c * 13) % 5) * 7;
      x.fillStyle = `rgb(${v},${v - 2},${v + 8})`; x.fillRect(c * 32 + o - 30 + 2, r * 32 + 2, 28, 28);
      x.fillStyle = `rgb(${v},${v - 2},${v + 8})`; x.fillRect(c * 32 + o + 2, r * 32 + 2, 28, 28);
    }
  }, 256, 256, [4, 10]);
  const calle = new THREE.Mesh(new THREE.PlaneGeometry(7, 30), new THREE.MeshLambertMaterial({map:adoq}));
  calle.rotation.x = -Math.PI / 2; calle.position.set(0, 0, 0); calle.receiveShadow = true; sc.add(calle);
  [-1, 1].forEach(s => { const v = cbox(1.3, .18, 30, 0x55505a); v.position.set(s * 4.1, .09, 0); v.receiveShadow = true; sc.add(v); const cord = cbox(.12, .2, 30, 0x77707a); cord.position.set(s * 3.45, .1, 0); sc.add(cord); });

  // ---- casas chorizo a los dos lados ----
  const colores = [0xc96f4a, 0xe3c07a, 0x7fa6a0, 0xb85c6e, 0xd9d2c0, 0x8a7fb5, 0xd98f5c];
  let ci = 0;
  [-1, 1].forEach(s => {
    for (let z = -13; z < 13; z += 3.2) {
      const col = colores[ci++ % colores.length], h = 3.6 + ((ci * 37) % 5) * .2, xw = s * 4.9;
      const casa = new THREE.Group(); casa.position.set(xw, 0, z); casa.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; sc.add(casa);
      const pared = cbox(3.1, h, .5, col); pared.position.set(0, h / 2, 0); pared.receiveShadow = true; casa.add(pared);
      casa.add(at(cbox(3.2, .22, .66, 0xefe6d6), 0, h, .02)); // cornisa
      casa.add(at(cbox(3.2, .3, .56, 0x4a4048), 0, .15, .02)); // zócalo
      // puerta de madera con banderola
      casa.add(at(cbox(.9, 2.1, .1, 0x5a3420), -.7, 1.15, .27));
      casa.add(at(cbox(.96, .08, .12, 0x2a1a10), -.7, 2.24, .27));
      casa.add(at(cbox(.8, .35, .08, 0xffcf7a), -.7, 2.5, .27));
      // ventana con reja; algunas con luz
      const luz = (ci % 3) !== 0;
      casa.add(at(cbox(.9, 1.2, .08, luz ? 0xffc864 : 0x1e2338), .75, 1.55, .27));
      for (let i = 0; i < 5; i++) casa.add(at(cbox(.035, 1.25, .05, 0x141418), .45 + i * .15, 1.55, .32));
      casa.add(at(cbox(1, .05, .3, 0xefe6d6), .75, .9, .35));
      // balconcito arriba
      if (h > 3.9) {
        casa.add(at(cbox(1.2, .07, .5, 0xefe6d6), .2, 3.05, .45));
        for (let i = 0; i < 7; i++) casa.add(at(cbox(.03, .45, .03, 0x141418), -.35 + i * .18, 3.3, .66));
        casa.add(at(cbox(1.2, .04, .04, 0x141418), .2, 3.52, .66));
        casa.add(at(cbox(.7, .9, .06, luz ? 0xffd98a : 0x262a40), .2, 3.55, .27));
      }
      // maceta con planta
      if (ci % 2) { casa.add(at(cbox(.25, .22, .25, 0xa0522d), 1.35, .41, .5)); casa.add(at(cbox(.32, .28, .32, 0x3c8a4a), 1.35, .65, .5, 0, .6, 0)); }
    }
  });

  // ---- cartel fileteado del bar ----
  const cartel = titleTex((x, w, h) => {
    x.fillStyle = '#16101e'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffd23f'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
    x.strokeStyle = '#e0303c'; x.lineWidth = 4; x.strokeRect(24, 24, w - 48, h - 48);
    x.font = 'italic 700 74px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = '#16101e'; x.fillStyle = '#ffd23f';
    x.strokeText('Bar El Pasaje', w / 2, h / 2 - 10); x.fillText('Bar El Pasaje', w / 2, h / 2 - 10);
    x.font = 'italic 30px Georgia, serif'; x.fillStyle = '#3fd2c8'; x.fillText('~ música en vivo ~', w / 2, h / 2 + 50);
    [[60, h / 2], [w - 60, h / 2]].forEach(([a, b], i) => { x.save(); x.translate(a, b); x.scale(i ? -1 : 1, 1); x.strokeStyle = '#3fd2c8'; x.lineWidth = 5; x.beginPath(); for (let k = 0; k < 11; k += .1) { const r = 30 - k * 2.6; x.lineTo(Math.cos(k) * r, Math.sin(k) * r); } x.stroke(); x.restore(); });
  }, 768, 256);
  const cart = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), new THREE.MeshBasicMaterial({map:cartel}));
  cart.position.set(0, 4.4, -8.9); sc.add(cart);

  // ---- tarima al fondo del pasaje ----
  const fondo = cbox(9, 6, .4, 0x3a2f45); fondo.position.set(0, 3, -9.2); fondo.receiveShadow = true; sc.add(fondo);
  const tarima = cbox(6.4, .5, 3.2, 0x6a4630); tarima.position.set(0, .25, -7.2); tarima.castShadow = tarima.receiveShadow = true; sc.add(tarima);
  for (let i = 0; i < 6; i++) sc.add(at(cbox(.03, .51, 3.2, 0x3e2818), -3.2 + i * 1.28 + .64, .25, -7.2));
  const riser = cbox(2, .4, 1.3, 0x2c2236); riser.position.set(0, .7, -8.2); riser.receiveShadow = true; sc.add(riser);
  // parlantes
  [-1, 1].forEach(s => { const p = cbox(.8, 1.4, .7, 0x16161a); p.position.set(s * 3.6, 1.2, -7.6); p.castShadow = true; sc.add(p); [.25, -.25].forEach(y => sc.add(at(cyl(.22, .22, .05, 0x33333a, 10), s * 3.6, 1.2 + y, -7.24, Math.PI / 2, 0, 0))); });

  // ---- la banda ----
  const st = titleBandStyles();
  const pos = [[-2.3, -7.0, .3], [-1.0, -6.5, .15], [.3, -6.1, 0], [1.6, -6.8, -.2], [2.6, -6.4, -.35]];
  TT.band = st.map((k, i) => {
    const ch = LP.makeChar(LP.STYLES[k]); ch.position.set(pos[i][0], .5, pos[i][1]); ch.rotation.y = pos[i][2]; sc.add(ch);
    ch.userData.kind = k; return ch;
  });
  TT.band.forEach(ch => {
    const J = ch.userData.J, k = ch.userData.kind;
    if (k === 'rock' || k === 'punk') J.torso.add(at(k === 'rock' ? LP.guitar(0xc8202c, 0x6b4423) : LP.guitar(0x111111, 0x3a2a1a, true), -.02, .07, .19, 0, 0, -.93));
    else if (k === 'tango') J.torso.add(at(LP.bandoneon(), 0, .12, .25));
    else if (k === 'cumbia') { const kb = LP.keyboard(); kb.position.set(ch.position.x, 1.45, ch.position.z + .45); kb.rotation.y = ch.rotation.y; sc.add(kb); }
    else { const m = new THREE.Group(); m.add(at(cbox(.02, 1.4, .02, 0x555555), 0, .7, 0)); m.add(at(cyl(.18, .18, .02, 0x333333, 8), 0, .01, 0)); m.add(at(LP.mic(), 0, 1.45, 0, -.3, 0, 0)); m.position.set(ch.position.x, .5, ch.position.z + .5); sc.add(m); }
  });
  // baterista en la tarima de atrás
  const dr = LP.drums(); dr.position.set(0, .9, -7.85); sc.add(dr);
  const bata = LP.makeChar(LP.STYLES.bata); bata.position.set(0, .9, -8.35); sc.add(bata); bata.userData.kind = 'bata';
  [-1, 1].forEach(s => bata.userData.J[s < 0 ? 'elbowR' : 'elbowL'].add(at(cbox(.02, .02, .38, 0xe8d2a0), 0, -.25, .12)));
  TT.band.push(bata);

  // ---- la gente, de espaldas mirando ----
  const keys = Object.keys(LP.STYLES);
  TT.crowd = [];
  for (let i = 0; i < 11; i++) {
    const base = Object.assign({}, LP.STYLES[keys[(i * 5 + 2) % keys.length]]);
    base.skin = LP.SKINS[(i * 3) % LP.SKINS.length];
    base.topCol = [0x2f6fd1, 0xd13a3a, 0x3fa060, 0xe0b04f, 0x7a4fd1, 0xeeeeee, 0x303038][i % 7];
    const p = LP.makeChar(base);
    p.position.set(-2.6 + (i % 6) * 1.05 + (i > 5 ? .5 : 0) + Math.sin(i * 3) * .15, 0, -4.1 + (i > 5 ? 1.3 : 0) + Math.cos(i * 2) * .2);
    p.rotation.y = Math.PI + Math.sin(i) * .25; p.scale.setScalar(.95 + (i % 3) * .04);
    p.userData.ph = i * .7; sc.add(p); TT.crowd.push(p);
  }

  // ---- faroles y luces ----
  [[-3.4, 2], [3.4, -3], [-3.4, -8]].forEach(([x, z]) => {
    sc.add(at(cyl(.06, .09, 4.2, 0x1a1a20, 6), x, 2.1, z));
    sc.add(at(cbox(.5, .05, .05, 0x1a1a20), x - Math.sign(x) * .25, 4.1, z));
    const fa = new THREE.Mesh(new THREE.BoxGeometry(.3, .4, .3), new THREE.MeshBasicMaterial({color:0xffd88a}));
    fa.position.set(x - Math.sign(x) * .45, 3.85, z); sc.add(fa);
    const pl = new THREE.PointLight(0xffb860, .9, 9, 1.6); pl.position.set(x - Math.sign(x) * .45, 3.6, z); sc.add(pl);
  });
  TT.lights = [[0xff3b5c, -2.2], [0x3fa0ff, 2.2], [0xffd23f, 0]].map(([col, x]) => {
    const l = new THREE.SpotLight(col, 1.6, 14, .45, .6); l.position.set(x, 5.5, -4); l.target.position.set(x * .4, .5, -7); sc.add(l, l.target); return l;
  });
  // guirnaldas de lamparitas cruzando el pasaje
  const bulbCols = [0xffd23f, 0xff6b6b, 0x7fe0ff, 0x7fff9a];
  for (let z = -6.5; z <= -.5; z += 3) {
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, x = -4.4 + u * 8.8, y = 4.6 - Math.sin(u * Math.PI) * .7 + Math.sin(z) * .1;
      const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshBasicMaterial({color:bulbCols[(i + z) & 3]}));
      b.position.set(x, y, z + u * .6); sc.add(b);
    }
  }
  // luna y estrellas
  const luna = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 10), new THREE.MeshBasicMaterial({color:0xf4eed8, fog:false}));
  luna.position.set(-6, 13, -24); sc.add(luna);
  const sg = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 260; i++) sp.push((Math.random() - .5) * 60, 8 + Math.random() * 18, -26 + Math.random() * 6);
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sc.add(new THREE.Points(sg, new THREE.PointsMaterial({color:0xffffff, size:.12, fog:false})));

  TT.cam = new THREE.PerspectiveCamera(42, 1, .1, 80);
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
    J.hips.position.y = .56;
    J.legL.rotation.set(-1.45, 0, .15); J.legR.rotation.set(-1.45, 0, -.15); J.kneeL.rotation.x = 1.45; J.kneeR.rotation.x = 1.45;
    const hit = Math.sin(t * 10);
    J.armL.rotation.set(-.7, 0, .25); J.armR.rotation.set(-.7, 0, -.25);
    J.elbowL.rotation.set(-.6 + hit * .35, 0, 0); J.elbowR.rotation.set(-.6 - hit * .35, 0, 0);
  } else { // cantante
    J.armR.rotation.set(-1.25, 0, .1); J.elbowR.rotation.set(-1.6, 0, 0);
    J.armL.rotation.set(-.3 + Math.sin(t * 3) * .6, 0, -.6); J.elbowL.rotation.set(-.6, 0, 0);
    J.torso.rotation.y = Math.sin(t * 2) * .15; J.legL.rotation.x = -.2; J.kneeL.rotation.x = .3;
  }
}

function titleFrame(t) {
  if (!TT.R) return;
  const cv = $('tcv'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.floor(w * TT.R.getPixelRatio()) || cv.height !== Math.floor(h * TT.R.getPixelRatio())) TT.R.setSize(w, h, false);
  TT.band.forEach((ch, i) => titlePose(ch, t, i));
  TT.crowd.forEach((p, i) => {
    const J = p.userData.J, ph = p.userData.ph, jump = Math.max(0, Math.sin(t * 4 + ph));
    J.hips.position.y = .92 + jump * .07;
    const up = Math.sin(t * .7 + ph) > .3;
    J.armL.rotation.set(up ? -2.8 + jump * .3 : 0, 0, up ? .2 : -.1); J.armR.rotation.set(up && i % 2 ? -2.8 + jump * .3 : 0, 0, up ? -.2 : .1);
    J.head.rotation.x = -.15 + jump * .1;
  });
  TT.lights.forEach((l, i) => { l.target.position.x = Math.sin(t * .9 + i * 2) * 2.4; l.intensity = 1.2 + Math.max(0, Math.sin(t * 4 + i)) * .8; });
  // cámara: en pantallas anchas la banda queda a la derecha (el menú va a la izquierda)
  const wide = w / h > 1.15, port = w / h < .8;
  TT.cam.aspect = w / h; TT.cam.fov = port ? 58 : 38; TT.cam.updateProjectionMatrix();
  const sway = Math.sin(t * .12);
  TT.cam.position.set((wide ? -2.2 : 0) + sway * (port ? .5 : 1.2), port ? 3.4 : 3.3, port ? 5.6 : 3.4);
  TT.cam.lookAt((wide ? -2.0 : 0) + sway * .4, port ? 1.6 : 1.5, -7);
  TT.R.render(TT.sc, TT.cam);
}

function disposeTitle3d() {
  if (!TT.R) return;
  try {
    TT.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
    TT.R.dispose(); TT.R.forceContextLoss();
  } catch (e) {}
  // un canvas que perdió el contexto no sirve más: lo cambiamos por uno nuevo para la próxima vez
  const old = $('tcv'); if (old) old.replaceWith(old.cloneNode(false));
  TT.R = null; TT.sc = null; TT.band = []; TT.crowd = [];
}
