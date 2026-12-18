// Banda Tycoon · data.js
// Datos del juego: géneros, mezclas, temas, lugares, rarezas, personalidades, rivales, equipos y secciones.
// Para sumar contenido (un género, un lugar, un equipo) se edita SOLO este archivo.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => Math.round(n).toLocaleString('es-AR');

// ================= DATOS DEL JUEGO =================
const GEN = {
  rock:{n:'Rock',c:'#ff5a4e',t:['protesta','barrio','desamor','futbol']},
  cumbia:{n:'Cumbia',c:'#2ec4b6',t:['fiesta','amor','barrio','futbol']},
  punk:{n:'Punk',c:'#ff9a1f',t:['protesta','barrio']},
  metal:{n:'Metal',c:'#b8bec6',t:['protesta','desamor']},
  pop:{n:'Pop',c:'#ff7cc0',t:['amor','fiesta','viajes']},
  reggae:{n:'Reggae',c:'#5fd35f',t:['viajes','protesta','amor']},
  trap:{n:'Trap',c:'#b9a2ff',t:['barrio','fiesta']},
  folklore:{n:'Folklore',c:'#e0b04f',t:['viajes','amor']},
  tango:{n:'Tango',c:'#e26b5e',t:['desamor','barrio']},
  electro:{n:'Electrónica',c:'#5fb4ff',t:['fiesta','viajes']}
};
const THEMES = {amor:'Amor',desamor:'Desamor',fiesta:'Fiesta',barrio:'Barrio',protesta:'Protesta',futbol:'Fútbol',viajes:'Viajes'};
// mezclas de géneros: [nombre, bonus de calidad]
const FUS = {
  'cumbia+rock':['Cumbia rock',15],'cumbia+punk':['Cumbia punk',10],'folklore+rock':['Rock folklórico',12],
  'electro+tango':['Electrotango',18],'reggae+rock':['Reggae rock',12],'cumbia+trap':['Cumbia trap',14],
  'folklore+metal':['Folk metal',10],'electro+pop':['Electropop',12],'punk+rock':['Punk rock',10],
  'pop+trap':['Pop urbano',12],'cumbia+electro':['Cumbia digital',13],'reggae+trap':['Reggaetón',11],
  'metal+pop':['Pop metal',-10],'tango+trap':['Tango trap',-6],'metal+reggae':['Reggae metal',-12],'cumbia+metal':['Cumbia metal',-8]
};
function fusion(g) {
  if (g.length === 1) return [GEN[g[0]].n, 0];
  return FUS[[...g].sort().join('+')] || [GEN[g[0]].n + ' con ' + GEN[g[1]].n.toLowerCase(), 0];
}
const W1 = ['Noche','Fuego','Calle','Luna','Corazón','Tormenta','Ruta','Fiebre','Vino','Humo','Tren','Bandera','Esquina','Lluvia','Sol','Radio'];
const W2 = {
  amor:['de tu boca','en el andén','sin final','de verano'], desamor:['rota','que no vuelve','sin vos','de hielo'],
  fiesta:['de sábado','hasta el amanecer','en la terraza','de neón'], barrio:['del conurbano','en la esquina','de la vereda','del pasaje'],
  protesta:['en llamas','sin patrón','de la calle','que grita'], futbol:['de tribuna','de los domingos','en la popular','de campeón'],
  viajes:['al sur','sin mapa','de la ruta','en el horizonte']
};
const VENUES = [
  {id:'bar', n:'El bar de la esquina', cap:40, ticket:6, cost:0, unlock:0, base:12, pull:.8},
  {id:'club', n:'Club de rock', cap:250, ticket:12, cost:300, unlock:300, base:30, pull:.35},
  {id:'teatro', n:'Teatro', cap:1500, ticket:22, cost:3500, unlock:2500, base:150, pull:.28},
  {id:'estadio', n:'Estadio', cap:40000, ticket:35, cost:60000, unlock:30000, base:2000, pull:.65}
];
const HAIR = ['#2b1d1a','#6b3e1c','#e8c15a','#c0392b','#1b1b1b','#8f7dff','#2ec4b6','#f3eee6'];
const SHIRT = ['#ff3b3b','#2e7d4f','#3b5a9a','#1b1b1b','#ff9a1f','#ff7cc0','#f3eee6','#5fb4ff'];
const SKIN = ['#f2c28b','#d9a06b','#a8714a','#7a4a2c','#f6d5b0'];
const ROLES = ['Voz','Guitarra','Bajo','Batería'];
const NAMES = ['Lucho','Maxi','Sofi','Nacho','Vale','Tincho','Cami','Juli','Rama','Flor','Pato','Leo','Mica','Fede','Agus','Lola'];

// Rarezas de los músicos: rango de stats, costo de firma y fans necesarios para que acepten
const RAR = {
  comun:{n:'Común', c:'#b8bec6', st:[3,5], cost:120, fans:0, w:60},
  raro:{n:'Raro', c:'#5fb4ff', st:[6,8], cost:900, fans:200, w:28},
  epico:{n:'Épico', c:'#b388ff', st:[9,12], cost:4500, fans:2000, w:10},
  leyenda:{n:'Leyenda', c:'#ffd23f', st:[13,16], cost:22000, fans:15000, w:2}
};
// Personalidades: cambian los stats (y "Problemático" puede arruinar un show)
const TRAITS = {
  virtuoso:{n:'Virtuoso', d:'+3 instrumento', mod:{skill:3}},
  compositor:{n:'Compositor nato', d:'+3 composición', mod:{comp:3}},
  showman:{n:'Showman', d:'+3 carisma', mod:{car:3}},
  problematico:{n:'Problemático', d:'+2 en todo, pero a veces arma lío en los shows', mod:{skill:2, comp:2, car:2}, risk:true},
  tranqui:{n:'Tranqui', d:'sin sorpresas', mod:{}}
};

// Bandas rivales de la IA: compiten en los rankings
const RIVALS0 = [
  {name:'Los Corrosivos', g:'punk', fans:60, pow:1},
  {name:'Cumbia Galáctica', g:'cumbia', fans:250, pow:1.2},
  {name:'Neón Sur', g:'electro', fans:900, pow:1.4},
  {name:'Las Furias del Riachuelo', g:'rock', fans:3500, pow:1.6}
];
const moodFace = v => v >= 70 ? '😄' : v >= 45 ? '🙂' : v >= 25 ? '😐' : '😠';
const moodCol = v => v < 25 ? 'var(--acc)' : v < 45 ? '#ff9a1f' : 'var(--ok)';

// Equipos: instrumentos por rol (suman al stat de instrumento) y cosas para toda la banda
const GEAR_T = {bonus:[0, 1, 3, 6, 10], cost:[0, 250, 1500, 8000, 40000], fans:[0, 0, 300, 3000, 10000], col:['#8a8f99', '#c9a06b', '#ff3b3b', '#5fb4ff', '#ffd23f']};
const INST = {
  Voz:{key:'voz', i:'🎤', n:['Micrófono de karaoke', 'Micrófono dinámico usado', 'Micrófono de estudio', 'Micrófono vintage de válvulas', 'Micrófono dorado de leyenda']},
  Guitarra:{key:'guitarra', i:'🎸', n:['Guitarra criolla prestada', 'Eléctrica usada', 'Eléctrica profesional', 'Guitarra vintage del 59', 'Guitarra firmada por una leyenda']},
  Bajo:{key:'bajo', i:'🎸', n:['Bajo de juguete', 'Bajo usado de 4 cuerdas', 'Bajo activo profesional', 'Bajo vintage', 'Bajo firmado por una leyenda']},
  'Batería':{key:'bateria', i:'🥁', n:['Batería de lata', 'Batería usada', 'Batería profesional', 'Batería vintage de colección', 'Batería de estadio firmada']}
};
const BANDGEAR = {
  sonido:{i:'🔊', t:'Equipo de sonido', d:v => '+' + v + ' de rendimiento en los shows', n:['Parlante de la casa', 'Equipo de sonido chico', 'PA profesional', 'Line array de estadio'], v:[0, 4, 8, 14], cost:[0, 600, 3000, 15000]},
  van:{i:'🚐', t:'Transporte', d:v => 'tocar cuesta ' + v + ' de energía', n:['Colectivo y a pie', 'Combi usada', 'Micro con cuchetas (+ánimo después de cada show)'], v:[30, 22, 15], cost:[0, 2000, 12000]},
  estudio:{i:'🎚️', t:'Estudio de grabación', d:v => v ? 'grabar sale ' + v + '% menos' : 'pagás el estudio entero', n:['Sin estudio propio', 'Home studio en la pieza', 'Estudio propio'], v:[0, 25, 50], cost:[0, 1500, 9000]}
};
const gearOf = m => GEAR_T.bonus[S.gear?.[INST[m.rol].key] || 0];
const gigEnergy = () => BANDGEAR.van.v[S.gear?.van || 0];

// Secciones de la casa (el orden es el de la barra de navegación)
const VIEWS = [
  {id:'casa', n:'Casa', i:'🏠'},
  {id:'banda', n:'Banda', i:'🖼️'},
  {id:'avisos', n:'Contratar', i:'📌'},
  {id:'tienda', n:'Equipos', i:'🎸'},
  {id:'componer', n:'Componer', i:'🎹'},
  {id:'canciones', n:'Canciones', i:'💿'},
  {id:'ensayo', n:'Ensayar', i:'🥁'},
  {id:'shows', n:'Shows', i:'🎤'},
  {id:'diario', n:'Diario', i:'📓'}
];


// ================= CARRERA, EVENTOS Y LOGROS =================
// Duración de la carrera en semanas (52 = 1 año). Para una carrera de 10 años, poné 520.
const CAREER_WEEKS = 260;
// Probabilidad de que aparezca un evento al pasar una semana, y semanas mínimas entre eventos.
const EVENT_CHANCE = .22, EVENT_GAP = 3;
// Probabilidad de un evento justo antes de un show.
const SHOW_EVENT_CHANCE = .2;

// Eventos con decisión. Cada uno tiene:
//   when: 'show' (antes de tocar) o 'week' (al pasar la semana)
//   cond: cuándo puede aparecer (opcional)
//   text: el texto (puede usar el estado de la partida)
//   options: [{label, desc, run}] — run aplica la consecuencia y devuelve el texto del resultado.
//   En los eventos de show, run devuelve {msg, mod} donde mod modifica el show, o {msg, cancel:true}.
const EVENTS = [
  {id:'afonico', when:'show', icon:'🎤', title:'El cantante se quedó afónico',
    text:() => `${mem('Voz').name} se despertó sin voz y el show es hoy.`,
    options:[
      {label:'Cancelar el show', desc:'Perdés algunos fans, pero se recupera.', run:() => { const l = Math.round(S.fans * .03); S.fans -= l; mem('Voz').mood = clamp(mem('Voz').mood + 10); return {cancel:true, msg:`Suspendieron la fecha. Se fueron ${fmt(l)} fans, pero ${mem('Voz').name} descansó la voz.`}; }},
      {label:'Toca igual', desc:'El show rinde menos, pero el público valora el aguante.', run:() => { mem('Voz').mood = clamp(mem('Voz').mood - 15); return {msg:`${mem('Voz').name} cantó como pudo. El público lo bancó a muerte.`, mod:{perf:-15, fans:1.15}}; }}
    ]},
  {id:'apagon', when:'show', icon:'⚡', title:'¡Se cortó la luz!',
    text:() => 'En el medio del show se apagó todo. El público espera a oscuras.',
    options:[
      {label:'Seguir unplugged', desc:'Arriesgado: puede ser histórico o un desastre.', run:() => Math.random() < .5
        ? {msg:'Siguieron con la criolla y el público con las linternas del celu. ¡Un show histórico que se hizo viral!', mod:{perf:20, fans:1.5}}
        : {msg:'Sin sonido no se escuchaba nada. Fue un papelón.', mod:{perf:-20}}},
      {label:'Esperar que vuelva', desc:'Show normal, pero se va parte del público.', run:() => ({msg:'Volvió la luz a los 40 minutos. Para ese entonces, mucha gente ya se había ido.', mod:{att:.7}})}
    ]},
  {id:'fan', when:'show', icon:'🙋', title:'Un fan se subió al escenario',
    text:() => 'En el segundo tema un pibe se trepó al escenario y le pide el micrófono al cantante.',
    options:[
      {label:'Dejarlo cantar un tema', desc:'Momento viral y la banda queda como gente copada.', run:() => { S.members.forEach(m => m.car += 0); return {msg:'El pibe cantó el estribillo y el lugar se vino abajo. El video está en todos lados.', mod:{perf:8, fans:1.1}}; }},
      {label:'Que lo baje seguridad', desc:'No pasa nada, pero algunos los tildan de agrandados.', run:() => { const l = Math.round(S.fans * .02); S.fans -= l; return {msg:`Seguridad lo bajó. En redes los trataron de agrandados: −${fmt(l)} fans.`, mod:{}}; }}
    ]},
  {id:'discografica', when:'week', icon:'📝', title:'Una discográfica te ofrece contrato',
    cond:() => S.fans >= 1500 && !S.label,
    text:() => `Una discográfica grande quiere firmar a ${S.band}: $10.000 ya, pero durante un año se quedan con el 70% de las regalías y te piden temas de ${GEN[eventData().g].n.toLowerCase()}.`,
    options:[
      {label:'Firmar', desc:'+$10.000, pero menos regalías y un género impuesto.', run:() => { S.money += 10000; S.label = {g:eventData().g, until:S.week + 52}; return `Firmaron. Durante un año, los temas que no sean de ${GEN[S.label.g].n.toLowerCase()} salen peor y las regalías bajan al 30%.`; }},
      {label:'Seguir independientes', desc:'Sin plata extra, pero con libertad.', run:() => { moodAll(8); return 'La banda celebró la decisión: libertad ante todo. +ánimo para todos.'; }}
    ]},
  {id:'publicidad', when:'week', icon:'🥤', title:'Quieren tu tema para una publicidad',
    cond:() => S.songs.some(s => s.rec),
    text:() => `Una marca de gaseosa quiere usar "${eventData().song}" en su publicidad de verano.`,
    options:[
      {label:'Aceptar', desc:'Mucha plata y fans nuevos, pero te dicen "vendidos".', run:() => { const cash = 3000 + Math.round(S.fans * .5), f = Math.round(S.fans * .06); S.money += cash; S.fans += f; moodAll(-5); return `Cobraron $${fmt(cash)} y sumaron ${fmt(f)} fans. Los de siempre los acusan de vendidos y a la banda le cayó mal.`; }},
      {label:'Rechazar', desc:'Sube el respeto del público.', run:() => { moodAll(8); return 'Dijeron que no. Los fans lo celebraron en redes y la banda quedó orgullosa.'; }}
    ]},
  {id:'solidario', when:'week', icon:'🤝', title:'Festival solidario',
    text:() => 'Te invitan a tocar gratis en un festival a beneficio de un comedor del barrio.',
    options:[
      {label:'Ir', desc:'No cobrás, pero ganás fans y ánimo. Cansa.', run:() => { const f = Math.round(S.fans * .06) + 100; S.fans += f; moodAll(10); S.energy = Math.max(0, S.energy - 20); return `Tocaron gratis y fue hermoso: +${fmt(f)} fans y la banda con el ánimo por las nubes.`; }},
      {label:'No ir', desc:'Descansan esa semana.', run:() => { S.energy = Math.min(100, S.energy + 20); return 'Se quedaron descansando. Nadie se enteró… por ahora.'; }}
    ]},
  {id:'solista', when:'week', icon:'🎸', title:'El guitarrista quiere sacar un disco solista',
    text:() => `${mem('Guitarra').name} anda con ganas de grabar sus propias canciones.`,
    options:[
      {label:'Bancarlo', desc:'Se pone contento, pero un mes rinde menos.', run:() => { const m = mem('Guitarra'); m.mood = clamp(m.mood + 20); m.tmp = {skill:-3, weeks:4}; return `${m.name} está feliz con su proyecto, aunque durante 4 semanas va a estar con la cabeza en otro lado.`; }},
      {label:'Prohibírselo', desc:'Se enoja mucho y se puede ir.', run:() => { const m = mem('Guitarra'); m.mood = clamp(m.mood - 30); return `${m.name} se calentó feo. Ojo con su ánimo.`; }}
    ]},
  {id:'pelea', when:'week', icon:'💢', title:'Dos integrantes se pelearon',
    text:() => { const [a, b] = eventData().pair.map(i => S.members[i].name); return `${a} y ${b} se agarraron a los gritos en la sala por un arreglo de un tema.`; },
    options:[
      {label:'Mediar vos', desc:'Te lleva una semana, pero se arreglan.', run:() => { eventData().pair.forEach(i => S.members[i].mood = clamp(S.members[i].mood + 10)); advanceWeek(); return 'Te sentaste con los dos toda la semana. Terminaron abrazados.'; }},
      {label:'Que lo resuelvan solos', desc:'O se arreglan, o uno se va.', run:() => {
        const pair = eventData().pair;
        if (Math.random() < .5) { pair.forEach(i => S.members[i].mood = clamp(S.members[i].mood + 5)); return 'Se arreglaron solos con una birra de por medio.'; }
        const i = pick(pair), m = S.members[i], l = Math.round(S.fans * .05); S.fans -= l;
        const rp = genCand(m.rol, 'comun'); S.members[i] = rp; stage.walk = [];
        return `No se arreglaron: ${m.name} se fue de la banda y se llevó ${fmt(l)} fans. Entró ${rp.name} de reemplazo.`; }}
    ]},
  {id:'novio', when:'week', icon:'💘', title:'El baterista se puso de novio',
    text:() => `${mem('Batería').name} está enamorado y viene faltando a los ensayos.`,
    options:[
      {label:'Darle espacio', desc:'Rinde menos un tiempo, pero queda contento.', run:() => { const m = mem('Batería'); m.mood = clamp(m.mood + 10); m.tmp = {skill:-3, weeks:4}; return `${m.name} agradeció la comprensión. Un mes va a estar más en la luna que en la batería.`; }},
      {label:'Exigirle compromiso', desc:'Vuelve, pero de mala onda.', run:() => { const m = mem('Batería'); m.mood = clamp(m.mood - 20); return `${m.name} volvió a los ensayos… con cara de pocos amigos.`; }}
    ]},
  {id:'famoso', when:'week', icon:'⭐', title:'Un músico famoso quiere sumarse',
    cond:() => S.fans >= 3000,
    text:() => { const c = eventData().cand; return `${c.name}, ${c.rol.toLowerCase()} con mucha trayectoria, quiere sumarse a la banda gratis. Reemplazaría a ${mem(c.rol).name}.`; },
    options:[
      {label:'Aceptarlo', desc:'Un músico épico gratis, pero los demás se ponen celosos.', run:() => { const c = eventData().cand, i = ROLES.indexOf(c.rol), old = S.members[i]; const {cost, ...m} = c; S.members[i] = m; stage.walk = []; S.members.forEach((x, j) => { if (j !== i) x.mood = clamp(x.mood - 12); }); return `${c.name} entró a la banda y ${old.name} se fue. El resto está celoso.`; }},
      {label:'Rechazarlo', desc:'La banda se siente valorada.', run:() => { moodAll(8); return 'Le dijeron que no. La banda se sintió valorada: +ánimo para todos.'; }}
    ]}
];

// Logros: check devuelve true cuando se cumple.
const ACHIEVEMENTS = [
  {id:'tema1', icon:'🎼', n:'Primer tema', d:'Componé tu primera canción.', check:() => S.songs.length >= 1},
  {id:'grab1', icon:'💿', n:'En la radio', d:'Grabá tu primer tema.', check:() => S.songs.some(s => s.rec)},
  {id:'fans1k', icon:'👥', n:'Mil fans', d:'Llegá a 1.000 fans.', check:() => S.fans >= 1000},
  {id:'fans10k', icon:'🔥', n:'Fenómeno', d:'Llegá a 10.000 fans.', check:() => S.fans >= 10000},
  {id:'teatro', icon:'🎭', n:'Gran teatro', d:'Destrabá el teatro.', check:() => S.fans >= VENUES[2].unlock},
  {id:'estadio', icon:'🏟️', n:'Estadio lleno', d:'Llená el estadio.', check:() => S.won},
  {id:'leyenda', icon:'😎', n:'Una leyenda en la banda', d:'Tené un músico leyenda.', check:() => S.members.some(m => m.rar === 'leyenda')},
  {id:'temas10', icon:'📚', n:'Repertorio', d:'Componé 10 canciones.', check:() => S.songs.length >= 10},
  {id:'premio', icon:'🏆', n:'Premiados', d:'Ganá un Bandoneón de Oro.', check:() => (S.awards || 0) >= 1},
  {id:'top1', icon:'🥇', n:'Número uno', d:'Poné un tema en el puesto #1 del ranking.', check:() => S.songs.some(s => rankOf(s) === 1)}
];
