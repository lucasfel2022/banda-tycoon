// Banda Tycoon · props.js
// Objetos en el estilo low-poly nuevo: amplificadores, parlantes, consola, paneles acústicos,
// pósters, alfombras, plantas, tocadiscos, luces de foto y muebles.
// Todo se arma con las piezas de chars.js (LP). Los objetos quietos de cada sala se "hornean":
// se juntan en una sola malla con colores por vértice, así el celu dibuja una pieza en vez de cientos.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

const PR = (() => {
  const {at, cbox, cyl, tbox} = LP;
  const hex = c => typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c;

  // ---------- horneado: junta las mallas de un grupo en una sola ----------
  function bake(g) {
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    const pos = [], nor = [], col = [], keep = [], c = new THREE.Color(), nm = new THREE.Matrix3();
    g.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      if (!m || Array.isArray(m) || m.transparent || m.map || (m.emissive && m.emissive.getHex()) || m.isMeshBasicMaterial) { keep.push(o); return; }
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      const p = geo.attributes.position, n = geo.attributes.normal, vc = geo.attributes.color, v = new THREE.Vector3();
      c.copy(m.color);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mx); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        if (vc) col.push(vc.getX(i) * c.r, vc.getY(i) * c.g, vc.getZ(i) * c.b); else col.push(c.r, c.g, c.b);
      }
    });
    const out = new THREE.Group(); out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale);
    if (pos.length) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const mesh = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({vertexColors:true}));
      mesh.castShadow = mesh.receiveShadow = true; out.add(mesh);
    }
    // lo que no se puede hornear (brillos, texturas, transparencias) queda como está
    keep.forEach(o => { const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); o.parent.remove(o); mx.decompose(o.position, o.quaternion, o.scale); out.add(o); });
    return out;
  }

  // ---------- equipos ----------
  function amp(w, h, body, cloth) { // amplificador combo
    const g = new THREE.Group(); w = w || 1; h = h || .9; body = hex(body || 0x1b1b1f); cloth = hex(cloth || 0x3a3036);
    g.add(at(tbox(w, w * .96, h, .5, .48, body), 0, 0, 0));
    g.add(at(cbox(w * .86, h * .62, .02, cloth), 0, h * .38, .25));
    for (let i = 0; i < 5; i++) g.add(at(cbox(w * .84, .012, .022, 0x2a2228), 0, h * .12 + i * h * .13, .255));
    g.add(at(cbox(w * .9, h * .16, .02, 0x2a2a2e), 0, h * .82, .25));
    for (let i = 0; i < 6; i++) g.add(at(cyl(.025, .025, .03, 0xd8d8d8, 8), -w * .3 + i * w * .12, h * .82, .27, Math.PI / 2, 0, 0));
    g.add(at(cbox(w * .22, .04, .015, 0xd9a520), 0, h * .64, .27));
    g.add(at(cbox(w * .36, .05, .08, 0x111111), 0, h + .02, 0));
    [-1, 1].forEach(s => g.add(at(cbox(.06, .03, .48, 0x444448), s * w * .44, .01, 0)));
    return g;
  }
  function cab(w, h, body) { // bafle con dos conos
    const g = new THREE.Group(); w = w || 1; h = h || 1.6; body = hex(body || 0x18181c);
    g.add(at(tbox(w, w * .95, h, .7, .66, body), 0, 0, 0));
    [[h * .68, .34], [h * .3, .2]].forEach(([y, r]) => {
      g.add(at(cyl(r * w * 1.05, r * w * 1.05, .04, 0x2a2a30, 12), 0, y, .34, Math.PI / 2, 0, 0));
      g.add(at(cyl(r * w * .8, r * w * .55, .05, 0x3a3a42, 12), 0, y, .35, Math.PI / 2, 0, 0));
      g.add(at(cyl(r * w * .22, r * w * .22, .06, 0x55555e, 8), 0, y, .36, Math.PI / 2, 0, 0));
    });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => g.add(at(cbox(.06, .06, .03, 0x777780), a * w * .44, h / 2 + b * h * .45, .34)));
    return g;
  }
  function monitor() { // monitor de estudio chico
    const g = new THREE.Group();
    g.add(at(tbox(.42, .4, .62, .44, .42, 0x16161a), 0, 0, 0));
    g.add(at(cyl(.15, .1, .04, 0xe8c15a, 12), 0, .22, .22, Math.PI / 2, 0, 0));
    g.add(at(cyl(.05, .05, .04, 0xd8d8d8, 8), 0, .48, .22, Math.PI / 2, 0, 0));
    return g;
  }
  function console_(w) { // consola de mezcla (sin los faders, que se animan aparte)
    const g = new THREE.Group(); w = w || 5;
    g.add(at(tbox(w, w, .85, 1.5, 1.4, 0x1d1b22), 0, 0, 0));
    const top = at(cbox(w, .1, 1.5, 0x2c2a33), 0, .9, 0, -.18, 0, 0); g.add(top);
    for (let i = 0; i < 14; i++) {
      const x = -w / 2 + .25 + i * (w - .5) / 13;
      for (let k = 0; k < 4; k++) g.add(at(cyl(.04, .04, .04, [0xff6b6b, 0xffd23f, 0x5fb4ff, 0xd8d8d8][k], 6), x, 1.02 + k * .05, -.55 + k * .18, -.18, 0, 0));
      g.add(at(cbox(.03, .02, .55, 0x0e0e12), x, .97, .38, -.18, 0, 0));
    }
    g.add(at(cbox(w * .96, .14, .3, 0x26242c), 0, 1.12, -.7));
    return g;
  }
  function micStand(col) {
    const g = new THREE.Group();
    [0, 2.1, 4.2].forEach(a => g.add(at(cbox(.03, .03, .32, 0x55555c), Math.sin(a) * .13, .04, Math.cos(a) * .13, -.25, a, 0)));
    g.add(at(cyl(.015, .015, 1.45, 0x6a6a72, 6), 0, .75, 0));
    g.add(at(cyl(.045, .03, .16, 0x2a2a2e, 8), 0, 1.52, .05, -.4, 0, 0));
    g.add(at(cyl(.05, .05, .07, hex(col || 0xb8bcc4), 8), 0, 1.6, .09, -.4, 0, 0));
    return g;
  }
  function drumKit() {
    const g = LP.drums(); g.scale.setScalar(1.25);
    g.add(at(cyl(.2, .2, .5, 0x222226, 8), 0, .25, -.55)); // banqueta
    return g;
  }
  function guitarStand(col) {
    const g = new THREE.Group();
    [-1, 1].forEach(s => g.add(at(cbox(.03, .03, .4, 0x333338), s * .12, .05, 0, 0, s * .5, 0)));
    g.add(at(cbox(.03, .75, .03, 0x333338), 0, .4, -.08));
    const gt = LP.guitar(hex(col || 0xc8202c), 0x6b4423); gt.position.set(0, .35, .02); gt.rotation.x = -.15; g.add(gt);
    return g;
  }
  function keyboardStand() { const g = LP.keyboard(); g.position.y = .78; const o = new THREE.Group(); o.add(g); return o; }

  // ---------- paredes y decoración ----------
  // paneles acústicos de espuma: cada panel tiene canaletas en triángulo, como la goma espuma real
  function foam(cols, rows, c1, c2) {
    const g = new THREE.Group(); c1 = hex(c1 || 0x2c3744); c2 = hex(c2 || 0x34414f);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const p = new THREE.Group(); p.position.set(i * 1.05 + .5, j * 1.05 + .5, 0); g.add(p);
      const c = (i + j) % 2 ? c1 : c2, vert = (i + j) % 2;
      p.add(at(cbox(1, 1, .06, c), 0, 0, .03));
      for (let k = 0; k < 4; k++) {
        // prisma de 3 caras: una arista apunta hacia afuera (+z)
        const w = cyl(.13, .13, .98, c, 3);
        if (vert) w.position.set(-.375 + k * .25, 0, .08); else { w.position.set(0, -.375 + k * .25, .08); w.rotation.z = Math.PI / 2; }
        p.add(w);
      }
    }
    return g;
  }
  function brick(cols, rows, c1, c2) {
    const g = new THREE.Group();
    for (let r = 0; r < rows; r++) for (let b = 0; b < cols; b++) g.add(at(cbox(.96, .42, .14, (r * 7 + b * 3) % 5 ? hex(c1 || 0x8a3a2a) : hex(c2 || 0x6e2e22)), b + (r % 2) * .5, r * .48 + .21, .07));
    return g;
  }
  function rug(w, d, c1, c2, c3) {
    const g = new THREE.Group();
    g.add(at(cbox(w, .03, d, hex(c1 || 0x8e1b2a)), 0, .015, 0));
    g.add(at(cbox(w - .3, .035, d - .3, hex(c2 || 0xa3243a)), 0, .02, 0));
    g.add(at(cbox(w - .7, .04, .1, hex(c3 || 0xffd23f)), 0, .025, -d / 2 + .5)); g.add(at(cbox(w - .7, .04, .1, hex(c3 || 0xffd23f)), 0, .025, d / 2 - .5));
    for (let i = 0; i < 3; i++) g.add(at(cbox(.25, .045, .25, hex(c3 || 0xffd23f)), -w / 4 + i * w / 4, .028, 0, 0, Math.PI / 4, 0));
    return g;
  }
  function plant(h) {
    const g = new THREE.Group(); h = h || 1.2;
    g.add(at(tbox(.32, .42, .42, .32, .42, 0xb0603a), 0, 0, 0));
    g.add(at(cbox(.38, .04, .38, 0x3a2414), 0, .42, 0));
    for (let i = 0; i < 7; i++) {
      const a = i * .9, l = h * (.55 + (i % 3) * .15);
      const leaf = at(tbox(.04, .22, l, .04, .06, i % 2 ? 0x3c8a4a : 0x2f7040), Math.sin(a) * .05, .42, Math.cos(a) * .05, Math.cos(a) * .4, 0, Math.sin(a) * .4);
      g.add(leaf);
    }
    return g;
  }
  function desk(w, d, h, col) {
    const g = new THREE.Group(); col = hex(col || 0x6b4423);
    g.add(at(cbox(w, .08, d, col), 0, h - .04, 0));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(at(tbox(.08, .07, h - .08, .08, .07, 0x3a2414), a * (w / 2 - .1), 0, b * (d / 2 - .1))));
    return g;
  }
  function chair(col) {
    const g = new THREE.Group(); col = hex(col || 0x1b1b1f);
    g.add(at(cyl(.22, .26, .06, 0x333338, 5), 0, .03, 0));
    g.add(at(cyl(.03, .03, .42, 0x555560, 6), 0, .24, 0));
    g.add(at(tbox(.5, .48, .1, .48, .46, col), 0, .45, 0));
    g.add(at(tbox(.46, .4, .55, .08, .08, col), 0, .55, -.22, -.12, 0, 0));
    return g;
  }
  function softbox() { // luz de estudio de fotos
    const g = new THREE.Group();
    [0, 2.1, 4.2].forEach(a => g.add(at(cbox(.03, .03, .45, 0x444448), Math.sin(a) * .18, .05, Math.cos(a) * .18, -.3, a, 0)));
    g.add(at(cyl(.02, .02, 2.2, 0x55555c, 6), 0, 1.1, 0));
    g.add(at(tbox(.25, .9, .7, .25, .9, 0x1b1b1f), 0, 2.0, 0, Math.PI / 2 - .25, 0, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.86, .86), new THREE.MeshBasicMaterial({color:0xfdfaf0}));
    face.position.set(0, 2.36, .62); face.rotation.x = -.25; g.add(face);
    return g;
  }
  function crate(n) { // cajón de discos
    const g = new THREE.Group();
    g.add(at(cbox(.7, .4, .5, 0x8a5a2a), 0, .2, 0));
    for (let i = 0; i < (n || 8); i++) g.add(at(cbox(.62, .36, .02, [0xff3b3b, 0x2f6fd1, 0xffd23f, 0x3fa060, 0x7a4fd1, 0xeeeeee][i % 6]), 0, .38, -.2 + i * .05, -.15, 0, 0));
    return g;
  }
  function turntable() { // mueble con bandeja; el disco y el brazo se animan aparte
    const g = new THREE.Group();
    g.add(at(tbox(4.6, 4.5, 1, 2.4, 2.3, 0x6b4423), 0, 0, 0));
    for (let i = 0; i < 3; i++) g.add(at(cbox(1.3, .7, .02, 0x5a3820), -1.5 + i * 1.5, .5, 1.17));
    g.add(at(tbox(2.6, 2.5, .3, 1.9, 1.8, 0x2a2a2e), 0, 1, 0));
    g.add(at(cbox(2.5, .02, 1.8, 0x3a3a3e), 0, 1.31, 0));
    g.add(at(cyl(.06, .06, .04, 0xd8d8d8, 8), 1, 1.34, .7)); g.add(at(cyl(.06, .06, .04, 0xd8d8d8, 8), .8, 1.34, .7));
    return g;
  }
  function vinyl() {
    const g = new THREE.Group();
    g.add(at(cyl(.78, .78, .03, 0x121018, 24), 0, 0, 0));
    for (let r = .38; r < .76; r += .1) g.add(at(cyl(r, r, .034, 0x1d1b24, 24), 0, 0, 0));
    return g;
  }
  // póster con dibujo propio (sin marcas ni bandas reales)
  function poster(kind, w, h) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w);
    const x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const pal = {rock:['#1b1b1f', '#ff3b3b', '#ffd23f'], cumbia:['#2f6fd1', '#ffd23f', '#ff7cc0'], tango:['#14101c', '#e0303c', '#f4efe6'], punk:['#f4efe6', '#111111', '#3fd28a'], festival:['#7a4fd1', '#ff8a3f', '#8af0ff']}[kind] || ['#222', '#fff', '#f00'];
    x.fillStyle = pal[0]; x.fillRect(0, 0, W, H);
    x.fillStyle = pal[1];
    if (kind === 'rock') { x.beginPath(); x.moveTo(W / 2, H * .15); x.lineTo(W * .2, H * .62); x.lineTo(W * .45, H * .58); x.lineTo(W * .35, H * .88); x.lineTo(W * .8, H * .4); x.lineTo(W * .55, H * .44); x.closePath(); x.fill(); }
    else if (kind === 'cumbia') { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? pal[1] : pal[2]; x.beginPath(); x.arc(W / 2, H * .45, W * (.45 - i * .07), 0, 7); x.fill(); } }
    else if (kind === 'tango') { x.strokeStyle = pal[1]; x.lineWidth = 10; x.beginPath(); for (let a = 0; a < 11; a += .1) { const r = 70 - a * 6; x.lineTo(W / 2 + Math.cos(a) * r, H * .42 + Math.sin(a) * r); } x.stroke(); }
    else if (kind === 'punk') { x.font = '900 120px Impact, sans-serif'; x.textAlign = 'center'; x.fillText('¡OI!', W / 2, H * .55); x.fillStyle = pal[2]; x.fillRect(0, H * .7, W, 18); }
    else { for (let i = 0; i < 12; i++) { x.fillStyle = [pal[1], pal[2]][i % 2]; x.beginPath(); x.arc(W * (i % 4) / 3, H * Math.floor(i / 4) / 3 + 30, 26, 0, 7); x.fill(); } }
    x.fillStyle = pal[2]; x.font = '700 30px Bungee, Impact, sans-serif'; x.textAlign = 'center';
    x.fillText({rock:'EN VIVO', cumbia:'BAILANTA', tango:'MILONGA', punk:'PUNK', festival:'FESTIVAL'}[kind] || 'SHOW', W / 2, H - 24);
    const t = new THREE.CanvasTexture(cv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({map:t}));
    return m;
  }
  function cables(points, col) { // cable tirado en el piso
    const g = new THREE.Group();
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      g.add(at(cbox(.04, .03, l, hex(col || 0x111114)), (a[0] + b[0]) / 2, .015, (a[1] + b[1]) / 2, 0, Math.atan2(dx, dz), 0));
    }
    return g;
  }
  function backdrop(w, h, col) { // fondo de papel para fotos, curvo abajo
    const g = new THREE.Group(); col = hex(col || 0xe8e4dc);
    g.add(at(cbox(w, h, .05, col), 0, h / 2 + .5, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI / 2; g.add(at(cbox(w, .05, .2, col), 0, .5 - Math.sin(a) * .5 + .02, .5 - Math.cos(a) * .5 + .02, a, 0, 0)); }
    g.add(at(cbox(w, .05, 2.5, col), 0, .025, 1.7));
    g.add(at(cyl(.08, .08, w + .4, 0x333338, 8), 0, h + .55, 0, 0, 0, Math.PI / 2));
    return g;
  }
  function lampDesk() {
    const g = new THREE.Group();
    g.add(at(cyl(.18, .2, .05, 0x2a2a2e, 8), 0, 0, 0)); g.add(at(cyl(.025, .025, .8, 0x2a2a2e, 6), 0, .4, 0, 0, 0, .3));
    g.add(at(tbox(.35, .12, .3, .35, .12, 0xffd23f), -.2, .72, 0, 0, 0, 2.5));
    return g;
  }
  function mug() { const g = new THREE.Group(); g.add(at(cyl(.4, .38, .85, 0xf3eee6, 10), 0, .42, 0)); g.add(at(cyl(.34, .34, .02, 0x3a2414, 10), 0, .84, 0)); g.add(at(cbox(.08, .45, .3, 0xf3eee6), .44, .45, 0)); return g; }
  function counter(w) { // mostrador de la casa de música
    const g = new THREE.Group();
    g.add(at(tbox(w, w, 1.05, 1.2, 1.2, 0x4a2e1c), 0, 0, 0));
    g.add(at(cbox(w + .1, .08, 1.3, 0x8a5a2a), 0, 1.08, 0));
    for (let i = 0; i < 4; i++) g.add(at(cbox(.03, .9, .02, 0x3a2414), -w / 2 + (i + 1) * w / 5, .5, .61));
    return g;
  }
  function register() { const g = new THREE.Group(); g.add(at(tbox(.7, .6, .35, .55, .45, 0x2a2a2e), 0, 0, 0)); g.add(at(cbox(.5, .25, .04, 0x3fd28a), 0, .5, -.1, -.3, 0, 0)); return g; }

  return {bake, amp, cab, monitor, console:console_, micStand, drumKit, guitarStand, keyboardStand, foam, brick, rug, plant, desk, chair, softbox, crate, turntable, vinyl, poster, cables, backdrop, lampDesk, mug, counter, register, hex};
})();
