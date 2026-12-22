// Banda Tycoon · chars.js
// Personajes low-poly armados con código: caras planas, proporciones de persona real y colores sólidos.
// Cada integrante es un "muñeco articulado": cadera → torso → cabeza / brazos, y cadera → piernas.
// Así se pueden animar moviendo articulaciones, sin esqueletos ni archivos externos.
// Todo queda dentro de LP para no chocar con los nombres de scene3d.js.

const LP = (() => {
const CH = {mats:{}};
function chMat(c) {
  const k = typeof c === 'number' ? c : String(c);
  if (!CH.mats[k]) CH.mats[k] = new THREE.MeshLambertMaterial({color:c});
  return CH.mats[k];
}
// caja que se angosta arriba (o abajo): la pieza básica del estilo low-poly
function tbox(wB, wT, h, dB, dT, col, pivotTop) {
  const g = new THREE.BoxGeometry(1, h, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    p.setX(i, p.getX(i) * (top ? wT : wB));
    p.setZ(i, p.getZ(i) * (top ? dT : dB));
    if (pivotTop) p.setY(i, p.getY(i) - h / 2); else p.setY(i, p.getY(i) + h / 2);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, chMat(col)); m.castShadow = true; return m;
}
function cbox(w, h, d, col) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), chMat(col)); m.castShadow = true; return m; }
function cyl(rT, rB, h, col, sides) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, sides || 6), chMat(col)); m.castShadow = true; return m; }
function at(o, x, y, z, rx, ry, rz) { o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); return o; }

// ---------- partes ----------
const SKINS = [0xf2c9a0, 0xe0ac7e, 0xc68a5c, 0x9a6440, 0x6e4529];
// pelos: cada función agrega piezas a la cabeza (cabeza mide 0.22 x 0.26 x 0.24, centro en 0,0.13,0)
const HAIRS = {
  corto(h, c) { h.add(at(cbox(.235, .07, .25, c), 0, .27, 0)); h.add(at(cbox(.235, .1, .06, c), 0, .2, -.1)); },
  largo(h, c) { h.add(at(cbox(.24, .08, .255, c), 0, .27, 0)); h.add(at(tbox(.25, .24, .3, .1, .08, c), 0, -.06, -.09)); h.add(at(cbox(.04, .24, .2, c), -.125, .1, -.02)); h.add(at(cbox(.04, .24, .2, c), .125, .1, -.02)); },
  engominado(h, c) { h.add(at(tbox(.235, .2, .08, .25, .22, c), 0, .23, -.01)); h.add(at(cbox(.12, .04, .08, c), -.03, .3, .07, 0, 0, .3)); },
  cresta(h, c) { h.add(at(cbox(.22, .015, .24, 0x2a2018), 0, .265, 0)); for (let i = 0; i < 6; i++) h.add(at(tbox(.07, .015, .2 - Math.abs(i - 2.5) * .025, .06, .02, c), 0, .26, -.13 + i * .05, -.25 + i * .1, 0, 0)); },
  trenzas(h, c) { h.add(at(cbox(.235, .07, .25, c), 0, .27, 0)); h.add(at(cbox(.24, .16, .06, c), 0, .17, -.1)); [-.1, .1].forEach(x => { for (let i = 0; i < 4; i++) h.add(at(cbox(.05, .07, .05, c), x * 1.15, .06 - i * .075, -.06 - i * .012, 0, 0, i % 2 ? .2 : -.2)); }); },
  rulos(h, c) { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; h.add(at(cbox(.09, .09, .09, c), Math.cos(a) * .1, .26 + Math.sin(i * 1.7) * .02, Math.sin(a) * .1 - .01, i, i * .5, 0)); } h.add(at(cbox(.2, .08, .2, c), 0, .3, -.01)); },
  pelado(h, c) {}
};
const HATS = {
  gorra(h, c) { h.add(at(tbox(.25, .22, .09, .265, .23, c), 0, .25, 0)); h.add(at(cbox(.21, .02, .13, 0x1a1a1a), 0, .255, .18)); h.add(at(cbox(.03, .02, .03, 0x1a1a1a), 0, .34, 0)); },
  sombrero(h, c) { h.add(at(cyl(.2, .2, .015, c, 8), 0, .275, 0)); h.add(at(cyl(.11, .13, .11, c, 8), 0, .33, 0)); h.add(at(cyl(.132, .132, .025, 0x1a1a1a, 8), 0, .295, 0)); },
  vincha(h, c) { h.add(at(cbox(.245, .035, .26, c), 0, .23, 0)); }
};
function face(h, o) {
  const white = 0xf4f1ea, dark = 0x241c1a;
  if (o.glasses) {
    h.add(at(cbox(.09, .045, .02, o.glasses), -.055, .15, .125)); h.add(at(cbox(.09, .045, .02, o.glasses), .055, .15, .125));
    h.add(at(cbox(.03, .012, .02, o.glasses), 0, .16, .125));
  } else {
    [-.055, .055].forEach(x => {
      const w = at(cbox(.05, .035, .01, white), x, .15, .121); w.name = 'eye'; h.add(w);
      const p = at(cbox(.022, .03, .012, dark), x + .006, .148, .124); p.name = 'eye'; h.add(p);
      const lid = at(cbox(.055, .012, .012, dark), x, .145, .124); lid.name = 'lid'; lid.visible = false; h.add(lid);
    });
  }
  const bc = o.brow || dark;
  h.userData.browL = at(cbox(.06, .014, .015, bc), -.055, .19, .122, 0, 0, .08); h.add(h.userData.browL);
  h.userData.browR = at(cbox(.06, .014, .015, bc), .055, .19, .122, 0, 0, -.08); h.add(h.userData.browR);
  h.add(at(tbox(.03, .02, .07, .05, .02, o.skin), 0, .08, .12)); // nariz
  h.userData.mouth = at(cbox(.07, .016, .012, 0x8a3a32), 0, .055, .121); h.add(h.userData.mouth);
  if (o.mustache) h.add(at(cbox(.09, .02, .015, o.hairCol), 0, .072, .125));
  if (o.beard) { h.add(at(tbox(.2, .22, .08, .1, .12, o.hairCol), 0, -.02, .07)); h.add(at(cbox(.07, .02, .012, 0x8a3a32), 0, .05, .127)); }
}

// ---------- el muñeco ----------
// o: {skin, hair, hairCol, hat, hatCol, top, topCol, topCol2, jacket, jacketCol, legsCol, shortLegs, shoeCol, female, glasses, mustache, beard, chain, studs, stripes}
function makeChar(o) {
  const w = o.female ? .9 : 1; // hombros más angostos
  const root = new THREE.Group(), J = {};
  const hips = at(new THREE.Group(), 0, .92, 0); root.add(hips); J.hips = hips;
  // cadera / cinturón
  hips.add(at(tbox(.3 * w + .02, .3 * w, .12, .18, .18, o.legsCol), 0, -.06, 0));
  if (o.belt) hips.add(at(cbox(.32 * w, .04, .19, o.belt), 0, .03, 0));
  // torso
  const torso = at(new THREE.Group(), 0, .02, 0); hips.add(torso); J.torso = torso;
  const tc = o.topCol;
  torso.add(at(tbox(.29 * w, .4 * w, .48, .17, .2, tc), 0, 0, 0));
  if (o.stripes) for (let i = -2; i <= 2; i++) torso.add(at(tbox(.035, .045, .48, .01, .01, o.stripes), i * .07 * w, 0, .095 + Math.abs(i) * -.004));
  if (o.number) torso.add(at(cbox(.1, .12, .01, o.number), 0, .28, -.1));
  if (o.jacket) {
    [-1, 1].forEach(s => {
      torso.add(at(tbox(.12 * w, .15 * w, .5, .19, .22, o.jacketCol), s * .1 * w, -.01, 0));
      torso.add(at(cbox(.05, .2, .02, o.jacketCol), s * .1 * w, .36, .1, -.25, 0, s * .35)); // solapa
    });
    torso.add(at(tbox(.29 * w, .4 * w, .5, .05, .05, o.jacketCol), 0, -.01, -.09));
  }
  if (o.studs) for (let i = 0; i < 8; i++) torso.add(at(cbox(.02, .02, .02, 0xd8d8d8), (i % 2 ? .1 : -.1) * w * (i < 4 ? 1.25 : 1), .1 + (i >> 1) * .09, .112));
  if (o.chain) { for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.2; torso.add(at(cbox(.025, .025, .015, o.chain), Math.sin(a) * .09, .42 - Math.cos(a) * .12, .105)); } torso.add(at(cbox(.05, .05, .02, o.chain), 0, .28, .108)); }
  if (o.tie) torso.add(at(tbox(.05, .03, .24, .01, .01, o.tie), 0, .2, .107));
  // cuello y cabeza
  torso.add(at(cyl(.05, .055, .08, o.skin), 0, .51, 0));
  const head = at(new THREE.Group(), 0, .55, 0); torso.add(head); J.head = head;
  head.add(at(tbox(.2, .22, .26, .22, .24, o.skin), 0, 0, 0));
  [-1, 1].forEach(s => head.add(at(cbox(.025, .06, .04, o.skin), s * .115, .13, 0))); // orejas
  if (o.hair) HAIRS[o.hair](head, o.hairCol);
  if (o.hat) HATS[o.hat](head, o.hatCol);
  face(head, o);
  // brazos
  const sleeve = o.jacket ? o.jacketCol : (o.shortSleeve ? o.skin : tc);
  [-1, 1].forEach(s => {
    const sh = at(new THREE.Group(), s * .215 * w, .44, 0); torso.add(sh);
    if (!o.jacket && o.shortSleeve) sh.add(at(tbox(.13, .135, .13, .14, .15, tc, true), 0, .02, 0));
    sh.add(at(tbox(.1, .12, .3, .11, .13, sleeve, true), 0, 0, 0));
    const el = at(new THREE.Group(), 0, -.3, 0); sh.add(el);
    el.add(at(tbox(.08, .1, .27, .09, .11, o.jacket || !o.shortSleeve ? sleeve : o.skin, true), 0, 0, 0));
    const hand = at(tbox(.08, .07, .1, .06, .07, o.skin, true), 0, -.27, 0); el.add(hand);
    J[s < 0 ? 'armR' : 'armL'] = sh; J[s < 0 ? 'elbowR' : 'elbowL'] = el; J[s < 0 ? 'handR' : 'handL'] = hand;
  });
  // piernas
  [-1, 1].forEach(s => {
    const hp = at(new THREE.Group(), s * .085 * w, -.08, 0); hips.add(hp);
    hp.add(at(tbox(.12, .14, .42, .14, .16, o.legsCol, true), 0, 0, 0));
    const kn = at(new THREE.Group(), 0, -.42, 0); hp.add(kn);
    kn.add(at(tbox(o.flare ? .15 : .1, .12, .38, o.flare ? .16 : .12, .14, o.shortLegs ? o.skin : o.legsCol, true), 0, 0, 0));
    if (o.shortLegs) kn.add(at(cbox(.11, .05, .12, 0xf2f2f2), 0, -.33, 0)); // medias
    const shoe = at(cbox(.12, .07, .22, o.shoeCol), 0, -.39, .04); kn.add(shoe);
    if (o.boots) kn.add(at(cbox(.13, .12, .14, o.shoeCol), 0, -.32, 0));
    J[s < 0 ? 'legR' : 'legL'] = hp; J[s < 0 ? 'kneeR' : 'kneeL'] = kn;
  });
  root.userData.J = J; root.userData.o = o;
  return root;
}

// ---------- instrumentos ----------
function guitar(body, neckCol, bass) {
  const g = new THREE.Group();
  g.add(at(cbox(.3, .34, .06, body), 0, 0, 0)); g.add(at(cbox(.22, .16, .06, body), .06, .2, 0));
  g.add(at(cbox(.05, bass ? .62 : .5, .03, neckCol), 0, .45 + (bass ? .06 : 0), .01));
  g.add(at(cbox(.08, .12, .03, 0x1a1a1a), 0, bass ? .82 : .74, .01));
  g.add(at(cbox(.12, .04, .01, 0xd8d8d8), 0, -.04, .035)); g.add(at(cbox(.03, .14, .005, 0xeeeeee), 0, .1, .036));
  return g;
}
function bandoneon() {
  // cajas negras octogonales con filete claro y botones nacarados; fuelle rojo con pliegues blancos en zigzag
  const g = new THREE.Group(), black = 0x17131a, cream = 0xf0e6d8, red = 0xb3162a;
  [-1, 1].forEach(s => {
    // prisma de 8 lados acostado: el giro sobre su eje deja una cara plana arriba
    const oct = (r, h, col, x) => { const w = new THREE.Group(), m = cyl(r, r, h, col, 8); m.rotation.y = Math.PI / 8; w.add(m); w.rotation.z = Math.PI / 2; w.position.x = x; g.add(w); };
    oct(.165, .12, black, s * .225); oct(.168, .014, cream, s * .168);
    g.add(at(cbox(.012, .26, .02, cream), s * .235, 0, .157));       // correa del frente
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const bt = cyl(.011, .011, .02, 0xf6f2ea, 6); bt.rotation.z = Math.PI / 2;
      bt.position.set(s * .29, -.1 + r * .04, -.075 + c * .045 + (r % 2) * .02); g.add(bt);
    }
  });
  for (let i = 0; i <= 11; i++) {
    const x = -.16 + i * .029;
    g.add(at(cbox(.004, .292, .292, cream), x, 0, 0));                         // pliegue blanco
    if (i < 11) g.add(at(cbox(.029, .27, .27, red), x + .0145, 0, 0, 0, 0, i % 2 ? .12 : -.12)); // cara roja inclinada
  }
  return g;
}
function keyboard() {
  const g = new THREE.Group();
  g.add(at(cbox(.9, .06, .28, 0x1a1a22), 0, 0, 0));
  g.add(at(cbox(.84, .02, .14, 0xf4f4f4), 0, .035, .05));
  for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) g.add(at(cbox(.028, .02, .08, 0x111111), -.39 + i * .06 + .03, .05, .02));
  [-1, 1].forEach(s => { g.add(at(cbox(.03, .72, .03, 0x555555), s * .3, -.38, -.05, .3, 0, 0)); g.add(at(cbox(.03, .72, .03, 0x555555), s * .3, -.38, -.05, -.3, 0, 0)); });
  return g;
}
function mic() {
  const g = new THREE.Group();
  g.add(at(cyl(.02, .015, .16, 0x222222), 0, 0, 0)); g.add(at(cyl(.035, .03, .05, 0x9a9a9a, 8), 0, .1, 0));
  return g;
}
function drums() {
  const g = new THREE.Group();
  g.add(at(cyl(.28, .28, .22, 0xb01e2a, 12), 0, .28, 0, Math.PI / 2, 0, 0));
  g.add(at(cyl(.2, .2, .02, 0xf2f2f2, 12), 0, .28, .12, Math.PI / 2, 0, 0));
  g.add(at(cbox(.1, .08, .01, 0xffd23f), 0, .28, .135));
  [[-.36, .56, .25], [.36, .56, .25]].forEach(p => g.add(at(cyl(.14, .14, .12, 0xb01e2a, 10), p[0], p[1], p[2], .3, 0, 0)));
  [-.55, .55].forEach(x => { g.add(at(cbox(.02, .9, .02, 0x777777), x, .45, -.05)); g.add(at(cyl(.2, .2, .01, 0xd9a520, 10), x, .92, -.05, .15, 0, 0)); });
  g.add(at(cyl(.16, .16, .14, 0xeeeeee, 10), .5, .55, .35));
  return g;
}

// ---------- los 5 estilos del prototipo ----------
const STYLES = {
  rock: {name:'Nacho · rock', skin:SKINS[1], hair:'largo', hairCol:0x1c1410, topCol:0xf2f2ee, jacket:true, jacketCol:0x1b1b1f, legsCol:0x2f4f86, shoeCol:0x2a1d14, boots:true, belt:0x3a2a1a, beard:true},
  cumbia: {name:'Pato · cumbia', skin:SKINS[3], hair:'corto', hairCol:0x15100c, hat:'gorra', hatCol:0xf2f2f2, topCol:0x1f8a4c, stripes:0xf2f2ee, number:0xf2f2ee, shortSleeve:true, legsCol:0x1d1d24, shortLegs:true, shoeCol:0xf4f4f4, chain:0xd9a520},
  punk: {name:'Fede · punk', skin:SKINS[0], hair:'cresta', hairCol:0x3fd28a, topCol:0x1d1d1d, studs:true, shortSleeve:true, legsCol:0xa3262c, shoeCol:0x111111, boots:true, belt:0x111111},
  tango: {name:'Don Rulo · tango', skin:SKINS[1], hair:'engominado', hairCol:0x2a221e, hat:'sombrero', hatCol:0x2b2b30, mustache:true, topCol:0xf2efe8, jacket:true, jacketCol:0x35353c, tie:0x7a1520, legsCol:0x35353c, shoeCol:0x0f0f0f, brow:0x2a221e},
  bata: {name:'Cami · batería', female:true, skin:SKINS[0], hair:'rulos', hairCol:0xa8441c, hat:'vincha', hatCol:0xffd23f, topCol:0x2f6fd1, shortSleeve:true, legsCol:0x23232b, shoeCol:0xb01e2a, boots:true},
  trap: {name:'Juli · trap', female:true, skin:SKINS[2], hair:'trenzas', hairCol:0x1a1210, topCol:0x7a4fd1, legsCol:0x2a2a33, shoeCol:0xf4f4f4, chain:0xd9a520, glasses:0x111111}
};

  return {makeChar, guitar, bandoneon, keyboard, mic, drums, STYLES, SKINS, at, cbox, cyl, tbox, mat:chMat};
})();
