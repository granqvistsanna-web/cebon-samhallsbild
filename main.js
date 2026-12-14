// Samhället – Cebon. Scen, kontroller, routing och gränssnitt.
// Innehållet (texterna) ligger i content.js. Här ligger bara 3D och beteende.
import { SITE, PLACES, IMAGE, STEPS, PRODUCTS, INTRO } from './content.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
// ?render=<plats>: stillbild till webben (isometrisk, utan gränssnitt). Se README.md. Stillbild = allt står still, som vid reducerad rörelse.
const RENDER = params.get('render');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || RENDER !== null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const href = p => SITE + p.link;

// GitHub Pages låter webbläsaren spara filerna i 10 minuter. Möter en gammal cachad index.html en ny main.js saknas element:
// hämta färska kopior en gång och ladda om. Lägg till id här när main.js börjar använda ett nytt element i index.html.
if (['card-back', 'card-keeps-title', 'intro-lines'].some(id => !$(id))) {
  if (!sessionStorage.getItem('samhallet-fresh')) {
    sessionStorage.setItem('samhallet-fresh', '1');
    await Promise.all([location.pathname, './index.html', './main.js', './content.js'].map(u => fetch(u, { cache: 'reload' }).catch(() => {})));
    location.reload();
    await new Promise(() => {}); // stannar här tills sidan laddas om
  }
} else sessionStorage.removeItem('samhallet-fresh');

// Var varje plats står i 3D och hur högt etiketten sitter. Nyckel = id i content.js.
// Stadsplan 1 ur sketches/stadsplan.html, "Ån genom stan": planens x åt höger och z mot kameran, torget i (6, 0).
// PLAN vrider den mot översiktskameran (45°), lägger torget i origo och skalar till 0,72.
const PLAN = (x, z) => [0.509 * (x - 6 + z), 0.509 * (z - x + 6)];
const LAYOUT = {
  bostader: { pos: PLAN(22, 23), pinY: 9.5 },
  skola: { pos: PLAN(-30, 18), pinY: 7.5 },
  sjukhus: { pos: PLAN(30, -19), pinY: 11.5 },
  foretag: { pos: PLAN(60, -14), pinY: 16 },
  militarbas: { pos: PLAN(-54, -14), pinY: 8 },
};

// ?render=<modell>: ett löst föremål ur models/, t.ex. batteri, vattentorn eller saker/radio. Allt som inte är en plats eller hero.
const ITEM = RENDER && RENDER !== 'hero' && !LAYOUT[RENDER] && /^[a-z/-]+$/.test(RENDER) ? RENDER : null;

// Riktiga modeller: id → './models/<namn>.glb'. Tom = platshållarna i kod används.
// En modell ersätter platsens byggnader. Platta, ring och batterienhet ligger kvar. Se README.md.
// ?platshallare visar platshållarna i stället, för att jämföra.
const PLACEHOLDERS = new URLSearchParams(location.search).has('platshallare');
const MODELS = PLACEHOLDERS ? {} : { sjukhus: './models/sjukhus.glb', foretag: './models/foretag.glb', skola: './models/skola.glb', bostader: './models/bostader.glb', militarbas: './models/militarbas.glb' };
const BATTERY = PLACEHOLDERS ? null : './models/batteri.glb'; // batterienheten, samma modell vid alla platser (batteri.py)
const TOWER = PLACEHOLDERS ? null : './models/vattentorn.glb'; // vattentornet (vattentorn.py)
const MAST = PLACEHOLDERS ? null : './models/mobilmast.glb'; // mobilmasten (mobilmast.py)
const ROUNDABOUT = PLACEHOLDERS ? null : './models/rondell.glb'; // rondellens mittö och refuger (rondell.py)
const BRIDGE = PLACEHOLDERS ? null : './models/bro.glb'; // bron över ån (bro.py)
const CHURCH = PLACEHOLDERS ? null : './models/kyrka.glb'; // kyrkan (kyrka.py)
const HUB = PLACEHOLDERS ? null : './models/torgbatteri.glb'; // mittbatteriet på torget (torgbatteri.py)
const TRIM = PLACEHOLDERS ? null : './models/stadshus.glb'; // takrännor, vindskivor, skorstenshuvar och farstukvistar på stadens hus (stadshus.py)

// ---------- Textversion: för sökmotorer, skärmläsare och som reservläge ----------
$('places').innerHTML = PLACES.map(p => `
  <article class="place" id="plats-${esc(p.id)}">
    ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt || '')}" loading="lazy">` : ''}
    <p class="kicker">${esc(p.kicker)}</p>
    <h2>${esc(p.title)}</h2>
    <p class="lead">${esc(p.lead)}</p>
    ${p.text.map(t => `<p>${esc(t)}</p>`).join('')}
    <div class="keeps"><h3>Det här hålls igång</h3><ul>${p.keeps.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
    <a class="cta" href="${esc(href(p))}" target="_top" tabindex="-1">${esc(p.cta)}</a>
  </article>`).join('');
if (IMAGE.src) $('figure').innerHTML = `<figure><img src="${esc(IMAGE.src)}" alt="${esc(IMAGE.alt)}"></figure>`;

// Meny på smala skärmar: knappen fäller ut listan.
const setMenu = on => { $('top').classList.toggle('menu-open', on); $('menu-btn').setAttribute('aria-expanded', on); };
$('menu-btn').onclick = () => setMenu(!$('top').classList.contains('menu-open'));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
addEventListener('pointerdown', e => { if (!$('top').contains(e.target)) setMenu(false); });

function showFallback() {
  document.body.classList.remove('intro');
  document.body.classList.add('fallback');
  document.querySelectorAll('#text a').forEach(a => a.removeAttribute('tabindex'));
  $('loader').remove();
}

// ---------- Laddare: en laddningsring som fylls cell för cell ----------
const CELLS = 12;
$('charge').innerHTML = Array.from({ length: CELLS }, (_, i) =>
  `<rect x="46" y="4" width="8" height="17" rx="2.5" transform="rotate(${i * 30} 50 50)"/>`).join('');
const cells = [...$('charge').children];
const progress = k => cells.forEach((c, i) => c.classList.toggle('on', i < Math.round(k * CELLS)));
const stuckTimer = setTimeout(() => ($('stuck').hidden = false), 12000);

// Introt visas bara vid första besöket. ?intro visar det ändå, för att titta på det igen.
let skipIntro = !params.has('intro') && (reduceMotion || /^#\/(omrade\/|om$)/.test(location.hash) || localStorage.getItem('samhallet-intro') === '1');
$('intro-lines').innerHTML = INTRO.map(t => `<p>${esc(t)}</p>`).join('');
let onSkip = () => {};
$('skip').onclick = () => { skipIntro = true; onSkip(); };
$('skip').hidden = skipIntro; // inget att hoppa över vid djuplänk, reducerad rörelse eller andra besöket

let THREE, OrbitControls, RoomEnvironment;
try {
  if (params.has('fallback') || !document.createElement('canvas').getContext('webgl2')) throw null;
  const steps = [import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/environments/RoomEnvironment.js')];
  let done = 0;
  steps.forEach(p => p.then(() => progress(++done / (steps.length + 1 + Object.keys(MODELS).length))));
  [THREE, { OrbitControls }, { RoomEnvironment }] = await Promise.all(steps);
  await init(done);
} catch (e) {
  if (e) console.warn('Samhället: visar textversionen.', e);
  showFallback();
} finally {
  clearTimeout(stuckTimer);
}

async function init(stepsDone) {
  const { Vector3, Color, MathUtils } = THREE;
  const lerp = MathUtils.lerp;
  const smooth = x => MathUtils.smoothstep(x, 0, 1);

  // ---------- Renderare, scen, himmel ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: RENDER !== null, preserveDrawingBuffer: RENDER !== null });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; // AgX gör den vita leran grå
  renderer.domElement.setAttribute('aria-hidden', 'true');
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 165, 470); // börjar bakom staden, så staden förblir skarp och kullarna löses upp i dis
  // Avstånd i toner: vanlig dimma ger alla kullar samma ton. Här lättar diset på krönen, så varje ås tecknar sig mot dalen bakom,
  // och det färgas på vägen ut: svalare på dagen, mörkare silhuetter på natten, innan allt löses upp i himlens färg vid horisonten.
  // Gäller alla material med dimma, därför i three.js egna shader-bitar. Höjden över havet räknas ur kamerans matris.
  const SC = THREE.ShaderChunk;
  SC.fog_pars_vertex += '\n#ifdef USE_FOG\n varying float vFogY;\n#endif';
  SC.fog_pars_fragment += '\n#ifdef USE_FOG\n varying float vFogY;\n#endif';
  SC.fog_vertex += '\n#ifdef USE_FOG\n vFogY = dot(viewMatrix[1].xyz, mvPosition.xyz) + cameraPosition.y;\n#endif';
  SC.fog_fragment = `#ifdef USE_FOG
    float fogFactor = pow(smoothstep(fogNear, fogFar, vFogDepth), mix(1., 2.2, smoothstep(2., 26., vFogY)));
    float fogNight = 1. - smoothstep(.02, .5, fogColor.g);
    vec3 fogMid = fogColor * mix(vec3(.84, .96, 1.12), vec3(.42, .5, .58), fogNight);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogMid, fogColor, fogFactor * fogFactor), fogFactor);
  #endif`;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  // Himmel: fyra färger efter höjd, följer kameran, ingen tonmappning så att färgerna matchar sidan.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, d: { value: new Color() }, n: { value: 0 } }, // n = natt: stjärnorna tänds
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 a, b, c, d; uniform float n; varying vec3 p;
      void main(){ vec3 dir = normalize(p); float y = dir.y;
        vec3 col = mix(a, b, smoothstep(-1., -.15, y)); col = mix(col, c, smoothstep(-.1, .12, y)); col = mix(col, d, smoothstep(.12, .6, y));
        vec3 cell = floor(dir * 120.); float s = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453); // en stjärna i var fyrtionde ruta
        col += n * step(.975, s) * smoothstep(.02, .25, y) * smoothstep(.3, .05, length(fract(dir * 120.) - .5)) * (s - .97) * 30. * vec3(.75, .9, 1.);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 1, 1000);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.06, enablePan: false, minDistance: 28, minPolarAngle: 0.35, maxPolarAngle: 1.32 });

  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.position.set(-64, 32, 30); // låg sol bakom till vänster: skuggorna faller mot betraktaren och åt höger, som i en modell
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 240 }); // täcker de närmaste kullarna
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun);

  // Ljus per läge: varm sol och sval himmel på dagen, svalt månljus vid strömavbrott. sky = golv, horisont, strax över, zenit.
  const MOOD = [
    { sky: ['#ead9d0', '#f5eae5', '#f8ddcd', '#d5e6e6'], sun: '#fff2e6', si: 3.2, hs: '#bcc4ee', hg: '#eee6e2', hi: 1.05, env: 0.16, ex: 1.2 }, // nästan vit sol, så väggarna förblir pappersvita mot marken; sval lila skugga
    { sky: ['#071d27', '#0f3e51', '#0b2f3e', '#04131a'], sun: '#8dbcf2', si: 0.5, hs: '#2b6a8c', hg: '#081c26', hi: 0.36, env: 0.02, ex: 1.1 }, // månljus: himlen lyser uppifrån, så mark och tak skiljer sig från väggar och träd
  ].map(m => ({ ...m, sky: m.sky.map(c => new Color(c)), sun: new Color(m.sun), hs: new Color(m.hs), hg: new Color(m.hg) }));

  // ---------- Material: Cebons färger, en uppgift var. Papper = mark och väggar, bläck = tak och å, ljus turkos = träd och fönster, orange bara för det som har ström ----------
  // Platsernas hus har ljusast vägg (clay) och mörkast, mättat tak (roofInk). Stadens hus ligger nära markens papperston med ljusa, gråa tak,
  // så att staden blir lågkontrast bakgrund och de fem platserna står ut.
  const ORANGE = new Color('#FD9215');
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o });
  const basic = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const M = {
    clay: std(0xfbf7f3), town: std(0xddd2ca), roof: std(0xc6c7c3), roofInk: std(0x37677a), road: std(0xc3c6c5), kerb: std(0xfbf6f1, { side: THREE.DoubleSide }), pad: std(0xfbf6f2), stage: std(0xfffdfb), stageEdge: std(0x3f6c7c), siteBulb: basic(0),
    ground: std(0xffffff, { vertexColors: true }), bank: std(0xe3d5cb), water: std(0x4f8597, { roughness: 0.3, metalness: 0.05 }),
    tree: std(0xffffff), trunk: std(0x6f5e55), plinth: std(0xa9998f), stone: std(0xffffff, { flatShading: true }), blob: std(0xffffff, { flatShading: true }), cloud: std(0xffffff, { flatShading: true, roughness: 1, transparent: true, depthWrite: false }),
    winG: basic(0), winB: basic(0), winC: basic(0), bulb: basic(0),
    solar: std(0x2c5163, { roughness: 0.35, metalness: 0.3 }), accent: basic(ORANGE), ring: basic(0xffffff),
    heli: basic(0), helipad: std(0x2c5566), sheet: std(0xfbf7f3, { side: THREE.DoubleSide }), flag: std(0x5f9c95, { side: THREE.DoubleSide }),
  };
  // Mjuka kort: en rundad ruta som tonar ut över en marginal. Mörka under hus och plattor (kontaktskugga), så att inget svävar.
  // Samma kort, varma och additiva, är ljuset som faller på mark och väggar runt det som har ström.
  // Per kort i instansfärgen: r = hörnradie, g = styrka, b = marginal, allt i världsenheter.
  const card = (color, blending = THREE.NormalBlending) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending,
    uniforms: { c: { value: new Color(color) }, k: { value: 1 } },
    vertexShader: `varying vec2 vP, vH; varying vec3 vI;
      void main(){ vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        vP = position.xy * s; vH = s * .5; vI = instanceColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 c; uniform float k; varying vec2 vP, vH; varying vec3 vI;
      void main(){ vec2 q = abs(vP) - (vH - vI.z - vI.x);
        float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - vI.x; // avstånd utanför fotavtrycket
        float a = 1. - clamp(d / vI.z, 0., 1.);
        gl_FragColor = vec4(c, a * a * vI.y * k);
        #include <colorspace_fragment>
      }`,
  });
  M.ao = card('#4c5488'); M.glow = card('#F2600C', THREE.AdditiveBlending); // glow: varmt ljus som faller på mark, plattor och väggar där batterierna driver något
  const waterT = { value: 0 }; // åns klocka, står still vid reducerad rörelse
  const C = {
    winDay: new Color('#86a6ae'), winDark: new Color('#0d2a35'), warm: new Color('#ffcf8f'),
    bulbDay: new Color('#ece6dc'), bulbDark: new Color('#1b3a46'), ring: new Color('#ffc480'),
    cloudDay: new Color('#ffffff'), cloudNight: new Color('#3d5e6b'), candle: new Color('#d9b48c'),
    heliDay: new Color('#f5eae5'), heliDark: new Color('#3d5e6b'), aoDay: new Color('#4c5488'), aoNight: new Color('#01080c'),
  };

  // ---------- Byggklossar: allt samlas per sort och ritas som InstancedMesh ----------
  // ponytail: platshållargeometri i kod. En GLB i MODELS ersätter en plats byggnader.
  const V2 = THREE.Vector2;
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    roof: new THREE.ExtrudeGeometry(new THREE.Shape([new V2(-0.5, 0), new V2(0.5, 0), new V2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
    hip: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), // tältak: pyramid med 1×1 bas
    hangar: new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), // halvcylinder längs x
    cyl: new THREE.CylinderGeometry(1, 1, 1, 48).translate(0, 0.5, 0),
    cone: new THREE.ConeGeometry(0.5, 1, 7).translate(0, 0.5, 0), stem: new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0),
    ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1),
    plane: new THREE.PlaneGeometry(1, 1),
    ball: new THREE.SphereGeometry(1, 8, 6),
    ring: new THREE.TorusGeometry(1, 0.011, 6, 96).rotateX(Math.PI / 2),
    band: new THREE.TorusGeometry(1, 0.07, 3, 40).rotateX(Math.PI / 2), // helikopterplattans cirkel
    dome: new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), // radarkupol
  };
  const world = new THREE.Group(), clouds = new THREE.Group();
  scene.add(world, clouds);
  const P = {};
  const part = (key, geo, mat, cast = true, receive = true, parent = world) => (P[key] = { geo, mat, cast, receive, parent, items: [] });
  part('box', G.box, M.clay); part('roof', G.roof, M.roofInk); part('hangar', G.hangar, M.clay);
  part('boxT', G.box, M.town); part('roofT', G.roof, M.roof); // stadens hus
  part('hip', G.hip, M.roofInk); part('hipT', G.hip, M.roof);
  part('door', G.plane, M.roofInk, false, false); part('plinth', G.box, M.plinth, false); // sockeln i en ljus, varm grå
  part('plot', G.box, std(0xe7e5da), false); part('hedge', G.box, std(0xbed8cf)); // villatomt med häck
  part('slab', G.box, M.roofInk); part('slabT', G.box, M.roof); // platta tak: en tunn skiva i takfärgen
  // Stadshusens snickerier (stadshus.py): building() lägger ut lägena här, modellen ritar dem när den har laddats.
  // Gruppen hänger inte i scenen, så utan modell syns inget. Som P-delar följer de med raise() (gårdarna i backarna).
  const offstage = new THREE.Group();
  for (const k of ['gutter', 'pipe', 'barge', 'cap', 'porch']) part('trim_' + k, G.box, M.clay, false, false, offstage);
  part('road', G.box, M.road, false); part('kerb', G.box, M.kerb); part('pad', G.cyl, M.pad, false);
  part('stage', G.cyl, M.stage, false); part('stageEdge', G.cyl, M.stageEdge); part('siteBulb', G.ball, M.siteBulb, false, false); // upphöjda platsscener
  part('ring', G.ring, M.ring, false, false); part('accent', G.box, M.accent, false, false);
  part('winG', G.plane, M.winG, false, false); part('winB', G.plane, M.winB, false, false); part('winC', G.plane, M.winC, false, false); // C: stearinljus vid avbrott
  part('cylT', G.cyl, M.town); part('solar', G.box, M.solar);
  part('post', G.box, M.plinth); part('bulb', G.ball, M.bulb, false, false);
  part('cone', G.cone, M.tree); part('blob', G.ico, M.blob); part('trunk', G.stem, M.trunk);
  part('cloud', G.ico1, M.cloud, false, false, clouds); part('stone', new THREE.DodecahedronGeometry(1, 0), M.stone);
  part('disc', G.cyl, M.helipad); part('heli', G.box, M.heli, false, false); part('band', G.band, M.heli, false, false); // helikopterplattan
  part('dome', G.dome, M.clay); part('wire', G.ring, M.plinth, false); // radarkupol och stängseltråd
  part('ao', G.plane, M.ao, false, false); part('glow', G.plane, M.glow, false, false); // kontaktskuggor och batteriljus
  const battGroup = new THREE.Group(); world.add(battGroup); // batterienheterna, gömda under avbrott utan batterier
  part('battBox', G.box, M.clay, true, true, battGroup); part('battAccent', G.box, M.accent, false, false, battGroup); part('battAo', G.plane, M.ao, false, false, battGroup);

  const dummy = new THREE.Object3D();
  function put(key, x, y, z, sx, sy, sz, ry = 0, owner = null, color = null) {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    P[key].items.push({ m: dummy.matrix.clone(), owner, color });
  }

  function put3(key, x, y, z, sx, sy, sz, rx, ry, rz, owner = null, color = null) {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    P[key].items.push({ m: dummy.matrix.clone(), owner, color });
  }
  // Kontaktskugga: ett mjukt mörkt kort på marken runt ett fotavtryck (w × d, eller en cirkel med radien r). m = hur långt den når ut.
  const soft = (key, x, y, z, w, d, ry, m, s = 1, r = 0, owner = null) => put3(key, x, y, z, w + 2 * m, d + 2 * m, 1, -Math.PI / 2, 0, ry, owner, new Color(r, s, m));
  const shade = (...a) => soft('ao', ...a), pool = (...a) => soft('glow', ...a); // pool: samma kort som ljus på marken
  const disc = (key, x, y, z, R, m, s = 1) => soft(key, x, y, z, 2 * R, 2 * R, 0, m, s, R); // runt fotavtryck med radien R
  // mark() minns hur många delar som finns; raise() lyfter allt som lagts till sedan dess (platsernas scener, gårdar i backarna).
  const mark = () => Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.items.length]));
  const raise = (n0, dy) => { for (const k in P) for (const it of P[k].items.slice(n0[k])) it.m.elements[13] += dy; };
  const anims = []; // rörliga detaljer på platserna (flagga, radar): { owner, obj, fn(t) }
  const footprints = [], lamps = [], batteries = [], litSpots = [], stageLamps = [];
  const LIFT = 0.45; // platsscenernas höjd över marken
  const FACES = [[0, false], [Math.PI / 2, true], [Math.PI, false], [-Math.PI / 2, true]];
  function windows(x, z, w, h, d, ry, key, owner) {
    const floors = Math.max(1, Math.round((h - 0.4) / 1.6));
    for (const [fa, side] of FACES) {
      const len = side ? d : w, half = (side ? w : d) / 2 + 0.03;
      const cols = Math.max(1, Math.floor((len - 0.4) / 1.35));
      const a = ry + fa, cs = Math.cos(a), sn = Math.sin(a);
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
        const u = (c - (cols - 1) / 2) * (len / cols), px = x + u * cs + half * sn, pz = z - u * sn + half * cs;
        if (!f && fa === Math.PI && c === cols >> 1) put('door', px, 0.42, pz, 0.42, 0.84, 1, a, owner); // dörren mot torget
        else put(key === 'winG' && !owner && Math.abs(Math.sin(px * 12.9 + pz * 78.2) * 43758) % 1 < 0.12 ? 'winC' : key, px, (f + 0.55) * (h / floors), pz, 0.5, f ? 0.68 : 0.8, 1, a, owner); // vart åttonde stadsfönster tänder ljus
      }
    }
  }
  // win: 'G' = elnätet (släcks vid avbrott), 'B' = batteribackup (lyser orange), null = inga fönster.
  // sun: solpaneler på det platta taket (på andra halvan än trapphuset).
  // hip: tältak i stället för sadeltak. Under taket sticker en tunn ljus takfotslist ut, så taket får en kant och inte ser ut som en kloss.
  // trim: stadshusens snickerier (takrännor, stuprör, vindskivor, skorstenshuv), porch: farstukvist vid dörren. Bara stadens hus.
  function building(x, z, w, h, d, { ry = 0, roof = 0, hip = false, wing = false, win = 'G', owner = null, sun = false, trim = true, porch = true } = {}) {
    const t = owner ? '' : 'T'; // platsernas hus eller stadens
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; // husets egna x/z till världen
    const local = (key, lx, y, lz, sx, sy, sz) => { const [px, pz] = at(lx, lz); put(key, px, y, pz, sx, sy, sz, ry, owner); };
    put('box' + t, x, 0, z, w, h, d, ry, owner);
    put('plinth', x, 0, z, w + 0.04, 0.2, d + 0.04, ry, owner);
    shade(x, owner ? 0.26 : 0.05, z, w, d, ry, MathUtils.clamp(0.5 + h * 0.2, 0.9, 2.4), 1, 0, owner); // höga hus mörknar längre ut
    if (roof) {
      put('box' + t, x, h - 0.07, z, w + 0.42, 0.07, d + 0.38, ry, owner);
      put((hip ? 'hip' : 'roof') + t, x, h, z, w + 0.35, roof, d + 0.3, ry, owner);
      if (w >= 2 && h < 3) { // villa: skorsten och tomt
        local('box' + t, w * 0.2, h, d * 0.22, 0.26, roof + 0.3, 0.26); // skorsten genom ena takfallet
        // Tomten i en ljust grönaktig papperston, med häck eller låg vit staket runt baksida och sidor. Framsidan mot torget står öppen.
        // wing: tomten breddas så vinkelflygeln (som läggs på +x) får plats. Höjden skiftar en aning så grannars tomter inte flimrar där de möts.
        const x0 = -w / 2 - 0.45, x1 = w / 2 + 0.45 + (wing ? 1.9 : 0), z0 = -d / 2 - 0.7, z1 = d / 2 + 0.45, cx = (x0 + x1) / 2, n = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758) % 1;
        local('plot', cx, 0.005 + n * 0.015, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0);
        const [k, th, hh] = n < 0.6 ? ['hedge', 0.28, 0.38] : ['box' + t, 0.05, 0.28];
        local(k, cx, 0, z1 - th / 2, x1 - x0, hh, th);
        local(k, x0 + th / 2, 0, (z0 + z1) / 2, th, hh, z1 - z0); local(k, x1 - th / 2, 0, (z0 + z1) / 2, th, hh, z1 - z0);
      }
    } else {
      put('slab' + t, x, h, z, w + 0.2, 0.12, d + 0.2, ry, owner);
      const W = w + 0.2, D = d + 0.2, e = 0.1, y = h + 0.12; // låg takkant runt skivan
      local('box' + t, 0, y, (D - e) / 2, W, 0.22, e); local('box' + t, 0, y, -(D - e) / 2, W, 0.22, e);
      local('box' + t, (W - e) / 2, y, 0, e, 0.22, D); local('box' + t, -(W - e) / 2, y, 0, e, 0.22, D);
      if (sun) for (const lz of [-0.2, 0.2]) local('solar', -w * 0.2, y + 0.12, lz * d, w * 0.45, 0.06, d * 0.3);
      if (w >= 2.5 && d >= 2.5) { local('box' + t, w * 0.22, y, -d * 0.22, 0.8, 0.6, 1); local('slab' + t, w * 0.22, y + 0.6, -d * 0.22, 0.9, 0.06, 1.1); } // trapphus
    }
    if (win) windows(x, z, w, h, d, ry, win === 'B' ? 'winB' : 'winG', owner);
    if (!owner && trim && roof) {
      for (const s of [-1, 1]) { // rännor längs takfötterna, stuprör vid de främre hörnen
        local('trim_gutter', s * ((w + 0.42) / 2 + 0.03), h, 0, 1, 1, d + 0.3);
        local('trim_pipe', s * (w / 2 + 0.06), 0, -d / 2 + 0.15, 1, h, 1);
        if (hip) { const [px, pz] = at(0, s * ((d + 0.38) / 2 + 0.03)); put('trim_gutter', px, h, pz, 1, 1, w + 0.35, ry + Math.PI / 2); } // tältak: rännor runt om
        else local('trim_barge', 0, h, s * ((d + 0.3) / 2 + 0.015), w + 0.35, roof, 1); // sadeltak: vindskivor på gavlarna
      }
      if (w >= 2 && h < 3) local('trim_cap', w * 0.2, h + roof + 0.3, d * 0.22, 1, 1, 1); // huv på villans skorsten
    }
    if (!owner && porch && win) { // farstukvisten vid dörren (samma kolumn som windows() lägger dörren i)
      const cols = Math.max(1, Math.floor((w - 0.4) / 1.35)), [px, pz] = at(-((cols >> 1) - (cols - 1) / 2) * (w / cols), -d / 2);
      put('trim_porch', px, 0, pz, 1, 1, 1, ry + Math.PI);
    }
    if (win === 'B') { // batteridrivet hus: fönstren lyser upp marken runt huset och väggens nedre del
      litSpots.push(new Vector3(x, h * 0.6, z));
      pool(x, 0.27, z, w, d, ry, 4.2, 0.85, 0, owner);
      const m = Math.min(2.4, h * 0.7);
      for (const [fa, side] of FACES) { const a = ry + fa, half = (side ? w : d) / 2 + 0.015; put('glow', x + half * Math.sin(a), 0.26, z + half * Math.cos(a), side ? d : w, 2 * m, 1, a, owner, new Color(0, 0.75, m)); }
    }
    footprints.push([x, z, Math.hypot(w, d) / 2]);
  }
  function battery(x, z, ry = 0, s = 1) {
    put('battBox', x, 0, z, 1.3 * s, 1 * s, 0.9 * s, ry);
    put('battAccent', x, 1 * s, z, 1.02 * s, 0.07, 0.5 * s, ry);
    soft('battAo', x, 0.26, z, 1.3 * s, 0.9 * s, ry, 0.6); disc('glow', x, 0.275, z, 0.5 * s, 3.2 * s, 0.9);
    batteries.push(new Vector3(x, 1.2 * s, z));
    footprints.push([x, z, 1 * s]);
  }
  function lamp(x, z) {
    put('post', x, 0, z, 0.12, 2.3, 0.12); put('bulb', x, 2.4, z, 0.2, 0.2, 0.2);
    lamps.push(new Vector3(x, 2.45, z)); footprints.push([x, z, 0.4]);
  }

  // ---------- Marken: platt under staden, kullar utanför, en å i en flack dal ----------
  // ponytail: staden står på plan mark (hus, vägar och plattor räknar med y = 0). Kullar inne i staden kräver att de följer ground().
  const TOWN = 58;
  const curve = (pts, n, closed = false) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)), closed).getSpacedPoints(n);
  const polyDist = (pts, x, z) => { // kortaste avståndet i planet till en linje av punkter
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], dx = pts[i].x - a.x, dz = pts[i].z - a.z;
      const t = MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
      best = Math.min(best, (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2);
    }
    return Math.sqrt(best);
  };
  // Ån är stadens ryggrad: in bakifrån till vänster, under bron mitt i stan och ut framför till höger. Skola och Militärbas på västra stranden.
  const river = curve([[-300, -180], [-200, -120], [-130, -78], [-84, -52], [-54, -36], [-31, -22], [-18, -9], [-13, 4], [-9, 18], [1, 33], [22, 47], [52, 60], [100, 78], [160, 100], [260, 140]].map(([x, z]) => PLAN(x, z)), 220);
  // Vägarna ut ur stan ligger här, före marken, eftersom marken planar ut sig under dem.
  const road = (pts, n) => curve(pts.map(([x, z]) => PLAN(x, z)), n);
  // Storgatan i två halvor från rondellens kant (11,67 i planen = 8,4 här), väster över ån och öster mot Företag. Raka närmast rondellen.
  const west = road([[-5.67, 0], [-9, 0.4], [-13, 1], [-24, 1.5], [-40, 2], [-66, 6], [-100, 4], [-160, -6], [-240, -16]], 160);
  const east = road([[17.67, 0], [21, 0.1], [30, 1], [54, 3], [90, 6], [130, 8], [190, 12], [270, 16]], 160);
  const lane = road([[54, 3], [64, 22], [96, 40], [150, 52], [210, 60], [290, 66]], 90);
  // Kullarna utan vägar.
  function hill(x, z) {
    const r = Math.hypot(x, z);
    if (r <= TOWN) return 0;
    const roll = 0.5 + 0.25 * (Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) + Math.sin(x * 0.043 - z * 0.037 + 2)); // 0–1: långa åsar
    const knoll = 0.5 + 0.5 * Math.sin(x * 0.11 + z * 0.07) * Math.sin(z * 0.13 - x * 0.05); // 0–1: små kullar närmast staden
    const valley = MathUtils.smoothstep(polyDist(river, x, z), 8, 46); // marken ligger kvar på noll längs ån
    return valley * (MathUtils.smoothstep(r, TOWN, TOWN + 70) * (3 + 26 * roll) + MathUtils.smoothstep(r, TOWN, TOWN + 14) * 2.2 * knoll);
  }
  // Marken: kullarna, men plan tvärs över vägarna ute i backarna, som en vägbank. Inom 6 från vägens mitt ligger marken på vägens höjd,
  // sedan går den mjukt över i kullen till 13 ut. Så sticker marken aldrig upp genom vägbanan, och fordon, träd och vägen följer samma yta.
  function ground(x, z) {
    if (Math.hypot(x, z) <= TOWN) return 0;
    let best = Infinity, bx = 0, bz = 0;
    for (const pts of [west, east, lane]) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], dx = pts[i].x - a.x, dz = pts[i].z - a.z;
      const t = MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), px = a.x + dx * t, pz = a.z + dz * t, d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < best) { best = d; bx = px; bz = pz; }
    }
    const h = hill(x, z);
    return best > 169 ? h : MathUtils.lerp(hill(bx, bz), h, MathUtils.smoothstep(Math.sqrt(best), 6, 13));
  }
  const land = new THREE.PlaneGeometry(1500, 1500, 300, 300).rotateX(-Math.PI / 2); // räcker förbi diset på alla skärmar; rutor på 5, så vägbanken blir smal
  for (let i = 0, lp = land.attributes.position; i < lp.count; i++) lp.setY(i, ground(lp.getX(i), lp.getZ(i)));
  land.computeVertexNormals();
  // Markens färg: papper i några mjuka toner. Ängar lite varmare eller grönare, toppar ljusare, sluttningar och svackor en aning mörkare, fuktigt nära ån.
  const GC = { paper: new Color('#ecdbcd'), warm: new Color('#edd4b8'), sage: new Color('#d8dcc4'), top: new Color('#f4ebe3'), shade: new Color('#dccbbd'), damp: new Color('#d4c2b3') };
  const gcol = [], gc = new Color();
  for (let i = 0, lp = land.attributes.position, ln = land.attributes.normal; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i), h = lp.getY(i);
    const field = Math.sin(x * 0.031 + 0.7) * Math.cos(z * 0.026 - 1.1) + 0.5 * Math.sin((x + z) * 0.052 + 2.3); // −1,5…1,5: stora fläckar
    gc.copy(GC.paper)
      .lerp(GC.warm, MathUtils.smoothstep(field, 0, 1) * 0.9)
      .lerp(GC.sage, MathUtils.smoothstep(-field, 0.1, 1) * 0.9)
      .lerp(GC.top, MathUtils.smoothstep(h, 12, 26) * 0.6)
      .lerp(GC.shade, MathUtils.smoothstep(1 - ln.getY(i), 0.02, 0.12) * 0.7)
      .lerp(GC.damp, (1 - MathUtils.smoothstep(polyDist(river, x, z), 5, 20)) * 0.75);
    gcol.push(gc.r, gc.g, gc.b);
  }
  land.setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3));
  const terrain = new THREE.Mesh(land, M.ground);
  terrain.receiveShadow = true; world.add(terrain);
  // Ett band som följer marken mellan två avstånd från mittlinjen (o0, o1) och två höjder (y0, y1): ån, vägbanan, kantstenen och dess sida.
  // cut(x, z, i) lämnar luckor, till exempel i kantstenen där en annan väg ansluter.
  function strip(pts, o0, o1, y0, y1, mat, cut) {
    const pos = [], idx = [], uv = [], hole = [];
    let along = 0;
    pts.forEach((q, i) => {
      if (i) along += q.distanceTo(pts[i - 1]);
      uv.push(0, along, 1, along); // u tvärs över bandet, v = sträcka längs det
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (const [o, y] of [[o1(i), y1], [o0(i), y0]]) { const x = q.x - (b.z - a.z) / L * o, z = q.z + (b.x - a.x) / L * o; pos.push(x, ground(x, z) + y, z); hole[i] ||= cut?.(x, z, i); }
      if (i && !hole[i] && !hole[i - 1]) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
    });
    const geo = new THREE.BufferGeometry().setIndex(idx).setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; world.add(mesh); return mesh;
  }
  const ribbon = (pts, width, mat, lift) => strip(pts, i => -width(i) / 2, i => width(i) / 2, lift, lift, mat);
  // Gångbar väg: mörkare, svalare beläggning med en ljus, lite upphöjd kantsten på var sida. Vägbanan ligger på 0,12, kantstenen på 0,2.
  // Storgatan och landsvägen har två filer (halva bredden RW), gatorna upp till plattorna en (SW).
  const RW = 1.6, SW = 1.1, KW = 0.3, RY = 0.12, KY = 0.2;
  const k = o => () => o;
  function paved(pts, cut, w = RW, y = RY) {
    strip(pts, k(-w), k(w), y, y, M.road);
    for (const s of [1, -1]) {
      strip(pts, k(s * w), k(s * (w + KW)), KY, KY, M.kerb, cut);
      strip(pts, k(s * (w + KW)), k(s * (w + KW)), -0.1, KY, M.kerb, cut); // kantstenens utsida
    }
  }
  // Ån: blöt strandkant under, ljust grunt vatten längs kanterna, mörkare mitt och svaga krusningar som driver nedströms.
  const riverW = i => 5.2 + 1.3 * Math.sin(i * 0.33);
  ribbon(river, i => riverW(i) + 2.6, M.bank, 0.03);
  ribbon(river, riverW, M.water, 0.06);
  M.water.onBeforeCompile = sh => {
    sh.uniforms.wT = waterT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;\nuniform float wT;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float e = abs(vW.x * 2. - 1.), shore = smoothstep(.45, 1., e);
      diffuseColor.rgb = mix(diffuseColor.rgb * .82, vec3(.56, .72, .76), shore * .8); // djup mitt, grunt vid kanten
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, .94), smoothstep(.9, 1., e) * .55); // ljus strandlinje
      float w = sin(vW.y * .9 - wT * 1.1 + sin(vW.x * 7. + vW.y * .13) * 1.6) * sin(vW.y * .23 - wT * .4 + vW.x * 3.);
      diffuseColor.rgb += smoothstep(.55, .95, w) * (1. - shore) * .14; // krusningar
      `);
  };
  // Shader-tillägg för standardmaterialen. key håller isär programmen (three känner annars bara igen funktionens text).
  const tweak = (mat, key, f) => {
    const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
    mat.onBeforeCompile = sh => { prev.call(mat, sh); f(sh); };
    mat.customProgramCacheKey = () => pk + key;
  };
  const withWorld = sh => { // vW = läget i världen, för effekter som ligger fast i landskapet
    if (sh.vertexShader.includes('varying vec3 vW;')) return;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wP = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wP = instanceMatrix * wP;
      #endif
      vW = (modelMatrix * wP).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;');
  };
  // Molnskuggor: stora mjuka fläckar som driver över kullarna på dagen. Staden lämnas ljus. Avstängt vid reducerad rörelse och på natten.
  const cloudT = { value: 0 }, cloudK = { value: 0 };
  for (const m of [M.ground, M.bank, M.road, M.kerb, M.tree, M.blob]) tweak(m, 'cloud', sh => {
    withWorld(sh); sh.uniforms.cloudT = cloudT; sh.uniforms.cloudK = cloudK;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float cloudT, cloudK;
      float cHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(cHash(i), cHash(i + vec2(1., 0.)), f.x), mix(cHash(i + vec2(0., 1.)), cHash(i + vec2(1.)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 cP = (vW.xz + cloudT * vec2(2.2, .8)) * .011;
      float cS = smoothstep(.5, .78, cNoise(cP) * .7 + cNoise(cP * 2.3 + 7.) * .3) * smoothstep(42., 80., length(vW.xz));
      diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .82, .93), cS * cloudK);`);
  });
  // Månkant: ytor som vänder sig bort från betraktaren får en sval ljus kant på natten, så att krön, slätter och tak går att läsa i mörkret.
  const rimK = { value: 0 };
  for (const [m, amt] of [[M.ground, 1], [M.bank, 1], [M.roofInk, 1.5], [M.roof, 1.2], [M.tree, 0.5], [M.blob, 0.5]]) tweak(m, 'rim' + amt, sh => {
    sh.uniforms.rimK = rimK;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float rimK;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(.13, .3, .4) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * rimK * ${amt.toFixed(1)};`);
  });
  // Dimma i ådalen på natten: ett brett, mjukt band strax över vattnet som följer ån och tunnas ut i slingor.
  const mist = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: waterT, a: { value: 0 }, c: { value: new Color('#8fb6c4') } },
    vertexShader: 'varying vec2 vUv; varying float vR; void main(){ vUv = uv; vR = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, a; uniform vec3 c; varying vec2 vUv; varying float vR;
      void main(){ float e = 1. - abs(vUv.x * 2. - 1.);
        float wisp = .62 + .38 * sin(vUv.y * .19 + sin(vUv.x * 5. + t * .07) * 1.4) * sin(vUv.y * .071 - t * .04 + vUv.x * 2.);
        gl_FragColor = vec4(c, a * smoothstep(0., .75, e) * wisp * smoothstep(250., 110., vR));
        #include <colorspace_fragment>
      }`,
  });
  const mistMesh = strip(river, () => -17, () => 17, 1.3, 1.3, mist);
  put('pad', 0, 0, 0, 5.5, 0.12, 5.5); // torg
  disc('ao', 0, 0.14, 0, 4.05, 1.4); disc('glow', 0, 0.215, 0, 4.05, 7, 0.5); // under mittbatteriets sockel, och dess sken över torget

  const ids = PLACES.map(p => p.id).filter(id => LAYOUT[id]);
  function free(x, z, r, maxR = TOWN - 3) {
    const d = Math.hypot(x, z);
    if (d > maxR - r || d < 8.7 + r || polyDist(river, x, z) < 4.5 + r || roads.some(q => polyDist(q, x, z) < (q.length > 12 ? 2 : 1.5) + r)) return false; // breda vägar och korta gator
    for (const id of ids) { const p = LAYOUT[id].pos; if (Math.hypot(p[0] - x, p[1] - z) < 10 + r) return false; }
    return footprints.every(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) > fr + r);
  }
  // ---------- Vägnät (plan 1): Storgatan genom rondellen och över bron, korta gator upp till varje plats, landsvägen ut åt höger ----------
  const rondell = new THREE.Mesh(new THREE.RingGeometry(5.5, 8.4, 64).rotateX(-Math.PI / 2), M.road);
  rondell.position.y = RY + 0.008; rondell.receiveShadow = true; world.add(rondell); // över Storgatans ände, som går in under ringen
  // Gatorna upp till plattorna. Militärbasen och Företag ligger bakom Storgatan, Skola och Bostäder framför.
  const sideAt = { sjukhus: [[30, 1], [30, -5.6]], bostader: [[22, 0.6], [22, 9.4]], skola: [[-30, 1.75], [-30, 4.4]], militarbas: [[-54, 4.15], [-54, -0.4]], foretag: [[60, 3.5], [60, -0.4]] };
  const sides = Object.fromEntries(Object.entries(sideAt).map(([id, pts]) => [id, road(pts, 12)])); // många punkter, så kantstenens lucka bara blir där gatan ansluter
  const roads = [west, east, lane, ...Object.values(sides)];
  const nearest = (pts, x, z) => pts.reduce((m, q, i) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(pts[m].x - x, pts[m].z - z) ? i : m), 0);
  // Korsningarna med trafikljus: landsvägen och gatorna till Sjukhus och Skola mot Storgatan. R = korsningens radie, stopplinjen ligger strax utanför.
  const cross = [[lane, east, 3.4, RW], [sides.sjukhus, east, 2, SW], [sides.skola, west, 2, SW]].map(([b, main, R, w]) => ({ p: b[0], b, main, R, w }));
  // Bron: där Storgatan skär ån. Brobanan räcker över vattnet och den blöta kanten, längre om vägen går snett över.
  const bridges = [];
  for (let i = 1; i < west.length && !bridges.length; i++) for (let j = 1; j < river.length; j++) {
    const p = west[i - 1], q = west[i], a = river[j - 1], b = river[j], dx = q.x - p.x, dz = q.z - p.z, ex = b.x - a.x, ez = b.z - a.z, den = dx * ez - dz * ex;
    const t = ((a.x - p.x) * ez - (a.z - p.z) * ex) / den, u = ((a.x - p.x) * dz - (a.z - p.z) * dx) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const L = Math.hypot(dx, dz), sin = Math.abs(den) / (L * Math.hypot(ex, ez)), ry = Math.atan2(dx, dz), c = p.clone().lerp(q, t);
    const span = (riverW(j) + 2.6) / 2 / sin + 0.8, dir = new Vector3(dx / L, 0, dz / L);
    // Brons ändar; den som hamnar inne i rondellen flyttas ut till ringens kantsten.
    const [e0, e1] = [-span, span].map(t => { const e = c.clone().addScaledVector(dir, t), r = Math.hypot(e.x, e.z); return r < 9.2 ? e.lerp(c, (9.2 - r) / span) : e; });
    const m = e0.clone().lerp(e1, 0.5), half = e0.distanceTo(e1) / 2, bw = RW + KW + 0.1; // brobanan är lika bred som gatan med kantsten
    put('road', m.x, 0.1, m.z, bw * 2, 0.2, half * 2, ry); // brobanan
    const rails = P.box.items.length; // räckena, som modellen ersätter
    for (const s of [1, -1]) put('box', m.x + Math.cos(ry) * bw * s, 0.3, m.z - Math.sin(ry) * bw * s, 0.16, 0.5, half * 2, ry); // räcken
    bridges.push({ p: m, half, ry, rails }); break;
  }
  const onBridge = (x, z) => bridges.some(b => Math.hypot(x - b.p.x, z - b.p.z) < b.half);
  const onPad = (x, z) => ids.some(id => Math.hypot(LAYOUT[id].pos[0] - x, LAYOUT[id].pos[1] - z) < 9.9);
  // Anslutande gator (landsvägen och gatorna till plattorna) börjar mitt i Storgatan och ligger en aning lägre, så att Storgatans beläggning täcker skarven.
  // Storgatans kantsten öppnas bara bredvid den anslutande gatan, inte bakom dess början på andra sidan.
  const branches = [[lane, RW], ...Object.values(sides).map(m => [m, SW])];
  const beside = (m, w, x, z) => { const d = polyDist(m, x, z); return d < w + KW + 0.05 && d < Math.hypot(x - m[0].x, z - m[0].z) - 0.01; };
  const intoRing = m => [m[0].clone().lerp(m[1], -1.2), ...m]; // en bit in under rondellen, så hörnen mot ringen sluter tätt
  for (const main of [west, east]) paved(intoRing(main), (x, z) => Math.hypot(x, z) < 8.3 || onBridge(x, z) || onPad(x, z) || branches.some(([m, w]) => beside(m, w, x, z)));
  for (const [m, w] of branches) paved(m, (x, z) => polyDist(west, x, z) < RW + KW + 0.05 || polyDist(east, x, z) < RW + KW + 0.05 || onPad(x, z), w, RY - 0.01);
  // Streckad mittlinje mellan filerna, inte i korsningarna.
  for (const [m, y] of [[west, RY], [east, RY], [lane, RY - 0.01]]) strip(m, k(-0.08), k(0.08), y + 0.012, y + 0.012, M.kerb, (x, z, i) => i % 3 === 0 || cross.some(j => Math.hypot(x - j.p.x, z - j.p.z) < j.R + 0.6));
  for (const m of roads) for (let i = 1; i < m.length; i++) if (Math.hypot(m[i].x, m[i].z) < TOWN) footprints.push([m[i].x, m[i].z, m.length > 12 ? 2.3 : 1.7]);
  // Rondellens kantsten: korta stenar runt ytterkanten, med öppningar där Storgatan går ut.
  const SG = -Math.PI / 4; // Storgatan österut, sett uppifrån
  for (let n = 0, R = 8.4 + KW / 2; n < 64; n++) {
    const a = (n + 0.5) / 64 * Math.PI * 2;
    if ([SG, SG + Math.PI].some(f => Math.cos(a - f) > 0 && R * Math.abs(Math.sin(a - f)) < RW + KW)) continue;
    put('kerb', Math.cos(a) * R, 0, Math.sin(a) * R, KW, KY, R * Math.PI * 2 / 64 + 0.02, -a);
  }
  // Lyktor växelvis på var sida av Storgatan genom stan, inte på bron, i en gatumynning, vid trafikljusen eller inne på plattorna.
  for (const main of [west, east]) for (let i = 4, side = 1; i < main.length; i += 4, side = -side) {
    const q = main[i], d = main[i - 1], L = q.distanceTo(d), x = q.x + (q.z - d.z) / L * (RW + KW + 0.45) * side, z = q.z - (q.x - d.x) / L * (RW + KW + 0.45) * side;
    if (Math.hypot(x, z) > TOWN - 6 || polyDist(river, x, z) < 5 || branches.some(([m, w]) => polyDist(m, x, z) < w + KW + 1.2) || cross.some(j => Math.hypot(x - j.p.x, z - j.p.z) < j.R + 3.5) || ids.some(id => Math.hypot(LAYOUT[id].pos[0] - x, LAYOUT[id].pos[1] - z) < 11.2)) continue;
    lamp(x, z);
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) lamp(Math.cos(a) * 4.8, Math.sin(a) * 4.8); // torget är rondellens mitt
  // Trafikljus i korsningarna, ett för varje håll trafiken kommer ifrån: mörk låda på stolpe, rött överst och grönt under, vända mot trafiken.
  // Storgatans ljus står före korsningen på sidan bort från gatan som ansluter (där ligger annars plattan). Landsvägen får ett eget. Släcks med elnätet.
  const signals = cross.flatMap((j, n) => {
    const i = nearest(j.main, j.p.x, j.p.z), d = new Vector3().subVectors(j.main[i + 1], j.main[i - 1]).setY(0).normalize(), b = new Vector3().subVectors(j.b[1], j.b[0]).setY(0).normalize();
    const far = new Vector3(-d.z, 0, d.x).multiplyScalar(-Math.sign(b.dot(new Vector3(-d.z, 0, d.x))) * (RW + KW + 0.45));
    const heads = [d, d.clone().negate()].map(f => ({ j: n, main: true, face: f, at: j.p.clone().addScaledVector(f, -(j.R + 0.6)).add(far) }));
    if (j.b === lane) heads.push({ j: n, main: false, face: b.clone().negate(), at: j.p.clone().addScaledVector(b, j.R + 0.6).add(new Vector3(-b.z, 0, b.x).multiplyScalar(-(RW + KW + 0.45))) });
    for (const { at, face } of heads) {
      put('post', at.x, 0, at.z, 0.12, 1.6, 0.12); put('slab', at.x, 1.45, at.z, 0.34, 0.85, 0.26, Math.atan2(face.x, face.z));
      footprints.push([at.x, at.z, 0.5]);
    }
    return heads;
  });

  // ---------- Mittbatteriet: ett stort batteri på torget. Bläckkropp, papperslapp med orange blixt, tre laddningsringar som lyser vid avbrott ----------
  const hub = new THREE.Group(); world.add(hub);
  const hubCyl = new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0); // få sidor: leksakskänsla som husen
  const hubRings = [0, 1, 2].map(() => basic(0)); // ett material per ring, så laddningen kan fyllas nerifrån
  const hubPart = (geo, mat, y, sx, sy, sz, cast = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.y = y; m.scale.set(sx, sy, sz); m.castShadow = cast; m.receiveShadow = true; hub.add(m); return m;
  };
  hubPart(hubCyl, M.trunk, 0, 3.1, 0.14, 3.1, false); hubPart(hubCyl, M.pad, 0.1, 3, 0.25, 3); // sockel med mörk list, som husen
  hubPart(hubCyl, M.clay, 0.35, 1.78, 0.4, 1.78); // minuspolens fot
  hubPart(hubCyl, M.roofInk, 0.35, 1.6, 5.4, 1.6); // kroppen
  hubRings.forEach((m, i) => hubPart(hubCyl, m, 1.05 + i * 0.85, 1.63, 0.6, 1.63, false));
  hubPart(hubCyl, M.clay, 3.85, 1.63, 1.3, 1.63); // papperslappen
  hubPart(hubCyl, M.clay, 5.75, 1.66, 0.22, 1.66); hubPart(hubCyl, M.clay, 5.97, 0.62, 0.5, 0.62); // axel och pluspol
  const bolt = new THREE.ExtrudeGeometry(new THREE.Shape([[0.12, 0.52], [-0.3, -0.04], [-0.03, -0.04], [-0.14, -0.52], [0.3, 0.06], [0.03, 0.06]].map(([x, y]) => new V2(x, y))), { depth: 0.12, bevelEnabled: false });
  const boltM = hubPart(bolt, M.accent, 4.5, 1, 1, 1, false);
  boltM.rotation.y = Math.PI / 4; boltM.position.set(Math.SQRT1_2 * 1.58, 4.5, Math.SQRT1_2 * 1.58); // mot översiktskameran
  hub.scale.set(1.3, 1.55, 1.3); // drygt 10 högt: syns som stadens mitt, sockeln slutar innanför lyktorna

  // ---------- Rörliga detaljer: flaggan vajar, radarn snurrar (står still vid reducerad rörelse) ----------
  const Y = 0.22; // platsplattans ovansida
  function flag(x, y, z, owner, s = 1) {
    const geo = new THREE.PlaneGeometry(1.3, 0.8, 6, 1).translate(0.69, -0.4, 0), pos = geo.attributes.position, x0 = Float32Array.from({ length: pos.count }, (_, i) => pos.getX(i));
    const m = new THREE.Mesh(geo, M.flag); m.position.set(x, y, z); m.scale.setScalar(s); m.castShadow = true; world.add(m);
    anims.push({ owner, obj: m, fn: t => {
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(x0[i] * 4 - t * 3) * 0.1 * x0[i]);
      pos.needsUpdate = true; m.rotation.y = Math.sin(t * 0.4) * 0.3;
    } });
  }
  function radar(x, y, z, owner) {
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
    const foot = new THREE.Mesh(G.box, M.roofInk); foot.scale.set(0.22, 0.5, 0.22);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.8, 8, 1, true, -0.55, 1.1).translate(0, 0.85, -2), M.sheet);
    for (const o of [foot, dish]) { o.castShadow = o.receiveShadow = true; g.add(o); }
    anims.push({ owner, obj: g, fn: t => (g.rotation.y = t * 0.7) });
  }

  function sweepDish(x, y, z, owner) { // liten parabol på en fot: lutar bakåt och sveper långsamt fram och tillbaka
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.05, 0.14, 24), M.clay);
    bowl.position.set(0, 0.15, 0.1); bowl.rotation.x = -50 * Math.PI / 180; bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
    anims.push({ owner, obj: g, fn: t => (g.rotation.y = Math.sin(t * 0.35) * 0.8) });
  }
  function jeep(ox, oz, owner) { // terrängbilen: backar ut från platsen vid hangarporten, kör västerut på plattan, vänder och parkerar igen
    if (!M.camo) (M.camo = M.clay.clone()).color.set('#b9c9c0'); // samma grågröna som modellens *_camo
    const g = new THREE.Group(); world.add(g);
    const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; g.add(m); };
    part(G.box, M.camo, 0, 0.14, 0, 0.5, 0.26, 0.95); part(G.box, M.camo, 0, 0.4, -0.18, 0.48, 0.2, 0.5); // kaross och flak, nosen mot +z
    part(G.box, M.clay, 0, 0.4, 0.07, 0.46, 0.2, 0.03); // vindrutans ram
    const wheel = new THREE.CylinderGeometry(0.12, 0.12, 0.56, 14).rotateZ(Math.PI / 2);
    for (const z of [-0.3, 0.3]) part(wheel, M.clay, 0, 0.12, z);
    part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14).rotateX(Math.PI / 2), M.clay, 0, 0.32, -0.5); // reservhjul bak
    const path = pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new Vector3(ox + x, Y, oz + z)), false, 'centripetal');
    const out = path([[6.08, -1.65], [6.08, -0.75], [6.3, -0.05], [6.9, 0.2]]); // backar ut ur fickan, nosen svänger mot väster
    const loop = path([[6.9, 0.2], [5.6, 0.5], [2, 0.55], [-2.4, 0.55], [-3.15, 0.4], [-3.3, 0.15], [-3.1, -0.15], [-2.4, -0.25], [2, -0.25], [4.9, -0.25], [5.75, -0.55], [6.08, -1.05], [6.08, -1.65]]);
    const dir = new Vector3(), at = (curve, u, back) => {
      const y = g.position.y; g.position.copy(curve.getPointAt(u)).setY(y); curve.getTangentAt(u, dir); if (back) dir.negate(); // y: plattans höjd läggs på efteråt
      g.rotation.y = Math.atan2(dir.x, dir.z);
    };
    const PARK = 6, OUT = 4, STOP = 0.8, LOOP = loop.getLength() / 0.8; // 0,8 enheter i sekunden på plattan
    at(out, 0, true);
    anims.push({ owner, obj: g, fn: t => {
      let p = t % (PARK + OUT + STOP + LOOP);
      if (p < PARK) return at(out, 0, true);
      if ((p -= PARK) < OUT) return at(out, smooth(p / OUT), true);
      if ((p -= OUT) < STOP) return at(out, 1, true);
      at(loop, smooth((p - STOP) / LOOP), false);
    } });
  }
  function beacon(x, y, z, owner, phase = 0) { // varningsljus som blinkar i toppen av en mast
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M.accent); m.position.set(x, y, z); world.add(m);
    anims.push({ owner, obj: m, fn: t => (m.visible = (t + phase) % 1.6 < 0.2) });
  }
  function barrier(x, y, z, owner) { // bommen vid grinden: armen (mot -x) lyfts då och då och sänks igen
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
    const arm = new THREE.Mesh(G.box, M.clay); arm.scale.set(1.3, 0.06, 0.05); arm.position.set(-0.7, -0.03, 0); g.add(arm);
    for (const d of [0.23, 0.58, 0.93, 1.28]) { const s = new THREE.Mesh(G.box, M.roofInk); s.scale.set(0.16, 0.07, 0.06); s.position.set(-d, -0.035, 0); g.add(s); }
    g.traverse(o => o.isMesh && (o.castShadow = true));
    anims.push({ owner, obj: g, fn: t => { const p = t % 14, up = p < 1.2 ? p / 1.2 : p < 4.5 ? 1 : p < 5.7 ? 1 - (p - 4.5) / 1.2 : 0; g.rotation.z = -1.35 * (0.5 - Math.cos(up * Math.PI) / 2); } });
  }

  // ---------- De fem platserna: bara byggnaderna som berättelsen nämner har batteri (B) ----------
  const BUILD = {
    bostader(b) { // den förberedda villan och flerfamiljshuset har batteri, grannarna inte
      b.bld(-3.6, -3, 3.2, 2.3, 4, { ry: 0.3, roof: 1.15, win: 'B' }); b.battery(-1.2, -5.2, 0.3);
      b.bld(2.6, 0.6, 3.4, 6.6, 6.6, { win: 'B', sun: true }); b.battery(5.3, -3.4);
      b.bld(-5.4, 2.6, 2.6, 2.1, 3.4, { ry: 1.6, roof: 0.95, hip: true });
      b.bld(-1.6, 5.4, 2.6, 2.1, 3.4, { ry: 3, roof: 0.95 });
      b.bld(3.8, 6.4, 2.4, 2, 3.2, { ry: 3.2, roof: 0.9 });
      b.bld(0, -6.4, 2.4, 2, 3, { ry: 0, roof: 0.9, hip: true });
      // Flerfamiljshuset får balkonger mot gården och uteplatser med häck, så det ser bott i ut
      const rail = new Color('#c8ddd4'), hedge = new Color('#acccc2');
      for (let f = 1; f < 4; f++) {
        const y = f * 1.65 - 0.06;
        for (const z of [-1.05, 2.25]) { b.put('slab', 4.6, y, z, 0.62, 0.1, 2.5); b.put('box', 4.88, y + 0.1, z, 0.06, 0.48, 2.5, 0, rail); }
        b.put('slab', 2.6, y, 4.22, 2.5, 0.1, 0.62); b.put('box', 2.6, y + 0.1, 4.5, 2.5, 0.48, 0.06, 0, rail);
      }
      for (const z of [-1.05, 2.25]) b.put('box', 5.25, Y, z, 0.32, 0.4, 2.4, 0, hedge);
      // Lekplats mot ån bakom häcken: sandlåda och gungställning med två gungor
      b.put('box', 6.8, Y, 0.7, 2.4, 0.03, 4.2, 0, new Color('#eadccd'));
      b.put('box', 6.6, Y, -0.65, 1.1, 0.16, 1.0); b.put('box', 6.6, Y, -0.65, 0.9, 0.18, 0.8, 0, new Color('#e3cfb4'));
      for (const z of [0.55, 2.55]) for (const s of [1, -1]) b.put3('slab', 7 + 0.36 * s, Y, z, 0.07, 1.55, 0.07, 0, 0, 0.235 * s);
      b.put('slab', 7, Y + 1.46, 1.55, 0.08, 0.08, 2.1);
      for (const z of [1.1, 2]) {
        for (const d of [-0.13, 0.13]) b.put('post', 7, Y + 0.45, z + d, 0.02, 1.02, 0.02);
        b.put('box', 7, Y + 0.42, z, 0.2, 0.05, 0.38, 0, rail);
      }
    },
    skola(b) { // huvudbyggnaden blir trygghetspunkt, idrottshallen får vänta
      b.bld(-1, -3, 9, 3.2, 3.2, { win: 'B' }); b.put('roof', -1, 3.2, -3, 3.6, 1.4, 9.4, Math.PI / 2);
      b.bld(-4.4, 2.2, 3.4, 3.6, 5, { win: 'G' });
      b.put('road', 2.6, Y, 3, 6, 0.03, 5); // skolgården
      b.battery(4.9, -3.2, Math.PI / 2);
      // Fotbollsplan på gården: mittlinje, två mål och ett lågt staket med öppning mot skolan
      b.put('box', 2.6, Y + 0.03, 3, 0.07, 0.012, 4.4); b.put('wire', 2.6, Y + 0.03, 3, 0.75, 1, 0.75);
      const net = new Color('#d3e4dc');
      for (const [x, dir] of [[0.15, 1], [5.05, -1]]) {
        for (const z of [2.3, 3.7]) { b.put('box', x, Y, z, 0.08, 0.72, 0.08); b.put('box', x - dir * 0.25, Y, z, 0.5, 0.05, 0.05); }
        b.put('box', x, Y + 0.68, 3, 0.08, 0.08, 1.48); b.put3('box', x - dir * 0.5, Y, 3, 0.04, 0.8, 1.4, 0, 0, -dir * 0.6, net); // nätet
      }
      for (let x = -0.5; x <= 5.75; x += 1.04) for (const z of [0.4, 5.6]) if (z > 1 || x > 1.5) b.put('post', x, Y, z, 0.06, 0.62, 0.06);
      for (let z = 0.4; z <= 5.65; z += 1.04) for (const x of [-0.5, 5.7]) b.put('post', x, Y, z, 0.06, 0.62, 0.06);
      b.put('post', 3.6, Y + 0.56, 0.4, 4.2, 0.05, 0.05); b.put('post', 2.6, Y + 0.56, 5.6, 6.2, 0.05, 0.05);
      for (const x of [-0.5, 5.7]) b.put('post', x, Y + 0.56, 3, 0.05, 0.05, 5.2);
      // Cykelställ längs skolhuset och en flaggstång vid grinden
      b.put('post', 1.6, Y + 0.02, -0.55, 2.2, 0.04, 0.04);
      for (let x = 0.7; x <= 2.5; x += 0.45) { b.put('post', x, Y, -0.55, 0.04, 0.42, 0.04); b.put('post', x, Y + 0.4, -0.55, 0.04, 0.04, 0.4); }
      b.put('box', -1.4, Y, 6.5, 0.5, 0.15, 0.5); b.put('post', -1.4, Y, 6.5, 0.08, 5, 0.08); b.put('bulb', -1.4, Y + 5.02, 6.5, 0.09, 0.09, 0.09);
      b.flag(-1.4, Y + 4.95, 6.5);
    },
    sjukhus(b) { // hela sjukhuset är skyddat
      b.bld(0, 0, 10, 4, 3.4, { win: 'B', sun: true }); b.bld(0, 0, 3.4, 8.4, 9.6, { win: 'B' });
      // Helikopterplattan på taket: mörk skiva, vit ring och H och kantljus. Lyser orange när batterierna tar över.
      b.put('disc', 0, 8.52, 0, 1.5, 0.07, 1.5); b.put('band', 0, 8.6, 0, 1.18, 0.25, 1.18);
      b.put('heli', -0.32, 8.59, 0, 0.16, 0.02, 0.95); b.put('heli', 0.32, 8.59, 0, 0.16, 0.02, 0.95); b.put('heli', 0, 8.59, 0, 0.5, 0.02, 0.15);
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) b.put('heli', Math.cos(a) * 1.42, 8.59, Math.sin(a) * 1.42, 0.1, 0.07, 0.1);
      b.lit(0, 8.8, 0);
      // Ambulansintag: skärmtak på pelare med en skylt med kors, och en uppmålad uppställningsplats
      b.put('slab', -3.3, 1.5, 2.55, 2.4, 0.14, 1.7);
      for (const x of [-4.35, -2.25]) b.put('box', x, Y, 3.25, 0.14, 1.3, 0.14);
      b.put('box', -3.3, 1.64, 3.32, 0.72, 0.72, 0.06);
      b.put('accent', -3.3, 1.76, 3.36, 0.14, 0.48, 0.02); b.put('accent', -3.3, 1.93, 3.36, 0.48, 0.14, 0.02);
      b.put('road', -3.3, Y, 4.1, 1.7, 0.02, 3.2); b.put('door', -3.3, 0.8, 1.76, 1.2, 1.15, 1);
      b.battery(5.6, 3.6, 0, 1.15); b.battery(-5.6, 3.6, 0, 1.15);
      b.bld(-6.6, -1.2, 2.2, 1.4, 1.4, { win: null, ry: Math.PI / 2 }); b.put('post', -6.9, 1.4, -1.9, 0.16, 0.7, 0.16); // reservaggregat med avgasrör, på den sida kameran ser (röken: se Ögonblick)
    },
    foretag(b) { // kylrum, butik och ett litet kontor har batteri, kontorstornet inte
      b.bld(-3, -2.6, 3.6, 13.5, 3.6, { win: 'G' });
      b.bld(3, -3.6, 3, 4.4, 3.4, { win: 'B', sun: true });
      b.bld(-2.6, 3.6, 5, 2.6, 3, { win: 'B' });
      b.bld(3.6, 2.6, 3.4, 2.6, 4.4, { win: 'B' });
      b.battery(0.4, -0.2, Math.PI / 2, 1.5);
    },
    militarbas(b) { // ledningscentralen har batteri, hangarerna inga fönster
      const camo = new Color('#b9c9c0'); // dämpad grågrön på hangarerna
      b.put('hangar', -3, 0, -2.2, 6, 2.4, 2.4, 0, camo); b.put('hangar', 3, 0, -2.2, 6, 2.4, 2.4, 0, camo);
      b.put('door', -6.02, 1.07, -2.2, 2.8, 1.7, 1, -Math.PI / 2); b.put('door', 6.02, 1.07, -2.2, 2.8, 1.7, 1, Math.PI / 2);
      b.bld(-1, 4.4, 6.4, 2.6, 2.6, { win: 'B', sun: true });
      b.battery(3.8, 4.4, 0, 1.25);
      b.put('post', -6, 0, 2.5, 0.35, 7, 0.35); b.put('box', -6, 7, 2.5, 1.6, 0.25, 1.6); // mast med roterande radar
      b.radar(-6, 7.25, 2.5);
      b.flag(-3.4, Y + 3.98, 6.35, 0.55); // på modellens flaggstång vid entrén
      b.beacon(1.85, Y + 5.08, 3.45); // på antennen på ledningscentralens tak
      b.beacon(-5.25, Y + 1.48, 3.95, 0.8); // på radarkupolens topp, i otakt med antennen
      b.sweepDish(-1, Y + 3.0, 4.95); // på modellens parabolfot på taket
      b.jeep();
      b.barrier(6.08, Y + 0.77, 3.65); // på modellens bomstolpe
      b.put('box', -5.5, Y, 4.1, 1.7, 0.5, 1.7); b.put('dome', -5.5, Y + 0.5, 4.1, 1.15, 1.3, 1.15); // radarkupol
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 22) b.put('post', Math.cos(a) * 8.3, 0, Math.sin(a) * 8.3, 0.1, 0.9, 0.1);
      for (const y of [0.48, 0.82]) b.put('wire', 0, y, 0, 8.3, 4, 8.3); // stängseltråd
    },
  };
  const zones = ids.map(id => {
    const [ox, oz] = LAYOUT[id].pos;
    // Scenen: en upphöjd skiva med mörkare kant och ljus ovansida, som en modellplatta. Allt på platsen lyfts med LIFT.
    // Under den ett bredare, lägre trappsteg, så att plattan blir en sockel med kant och inte en platt skiva.
    put('stageEdge', ox, 0, oz, 9.95, 0.2, 9.95); disc('ao', ox, 0.212, oz, 9.95, 2.8, 0.6); disc('ao', ox, 0.215, oz, 9.25, 0.9, 0.7);
    disc('glow', ox, 0.22, oz, 9.95, 6, 0.34); disc('glow', ox, LIFT + 0.235, oz, 8.6, 0.4, 0.2); // scenlyktornas sken: ut över marken runt sockeln, och svagt över plattan
    put('stageEdge', ox, 0, oz, 9.25, LIFT + 0.16, 9.25); put('stage', ox, LIFT + 0.1, oz, 9.05, 0.12, 9.05);
    put('ring', ox, LIFT + 0.24, oz, 9.12, 9.12, 9.12);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 18) { // lyktring längs kanten, på batteri vid avbrott
      const x = ox + Math.cos(a) * 8.75, z = oz + Math.sin(a) * 8.75;
      put('post', x, LIFT + 0.22, z, 0.05, 0.32, 0.05); put('siteBulb', x, LIFT + 0.58, z, 0.09, 0.09, 0.09);
      stageLamps.push(new Vector3(x, LIFT + 0.6, z));
    }
    const n0 = mark(), l0 = litSpots.length, a0 = anims.length, b0 = batteries.length;
    BUILD[id]({
      bld: (x, z, w, h, d, o) => building(ox + x, oz + z, w, h, d, { ...o, owner: id }),
      battery: (x, z, ry, s) => battery(ox + x, oz + z, ry, s),
      put: (key, x, y, z, sx, sy, sz, ry = 0, color = null) => put(key, ox + x, y, oz + z, sx, sy, sz, ry, id, color),
      put3: (key, x, y, z, sx, sy, sz, rx, ry, rz, color = null) => put3(key, ox + x, y, oz + z, sx, sy, sz, rx, ry, rz, id, color),
      lit: (x, y, z) => litSpots.push(new Vector3(ox + x, y, oz + z)),
      flag: (x, y, z, s) => flag(ox + x, y, oz + z, id, s),
      radar: (x, y, z) => radar(ox + x, y, oz + z, id),
      beacon: (x, y, z, phase) => beacon(ox + x, y, oz + z, id, phase),
      sweepDish: (x, y, z) => sweepDish(ox + x, y, oz + z, id),
      jeep: () => jeep(ox, oz, id),
      barrier: (x, y, z) => barrier(ox + x, y, oz + z, id),
    });
    raise(n0, LIFT);
    litSpots.slice(l0).forEach(v => (v.y += LIFT)); anims.slice(a0).forEach(a => (a.obj.position.y += LIFT));
    batteries.slice(b0).forEach(v => { v.y += LIFT; v.base = LIFT; v.place = id; });
    footprints.push([ox, oz, 10.2]);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 14, 16).translate(0, 7, 0));
    hit.position.set(ox, 0, oz); hit.visible = false; hit.userData.zone = id; scene.add(hit);
    return { id, pos: new Vector3(ox, 0, oz), hit };
  });

  // ---------- Staden runt torget: kvarter och villor på elnätet ----------
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rnd0 = rnd;
  // Stadens egen infrastruktur på elnätet, med varsin röd hinderlampa. until = timmar efter avbrottet innan reserven tar slut.
  const spot = (r0, a0, rad) => { for (let a = a0; a < a0 + 7; a += 0.1) for (const r of [r0, r0 + 4, r0 - 4]) if (free(Math.cos(a) * r, Math.sin(a) * r, rad)) return [Math.cos(a) * r, Math.sin(a) * r]; };
  const beacons = [];
  let mast;
  { // mobilmasten: batterireserv i några timmar
    const [x, z] = spot(26, 2.4, 1.2);
    mast = { x, z, post: P.post.items.length, fins: P.boxT.items.length }; // stolpen och de tre antennerna, som modellen ersätter
    put('post', x, 0, z, 0.3, 12, 0.3);
    for (const a of [0, 2.1, 4.2]) put('boxT', x + Math.sin(a) * 0.3, 10, z + Math.cos(a) * 0.3, 0.45, 1.3, 0.12, a);
    footprints.push([x, z, 1.2]); beacons.push({ p: new Vector3(x, 12.3, z), until: 3 });
  }
  let tower;
  { // vattentornet: pumparna står still, tornet räcker ungefär ett dygn
    const [x, z] = spot(22, 5.3, 2.8);
    tower = { x, z, from: P.cylT.items.length }; // tornets tre cylindrar, som modellen ersätter
    put('cylT', x, 0, z, 0.7, 6.6, 0.7); put('cylT', x, 6.4, z, 1.9, 2.2, 1.9); put('cylT', x, 8.6, z, 2.05, 0.2, 2.05); disc('ao', x, 0.05, z, 0.7, 1.6);
    footprints.push([x, z, 2.8]); beacons.push({ p: new Vector3(x, 9.1, z), until: 24 });
  }
  // Kyrkan vid sidan av torget (inte framför mittbatteriet): absiden mot torget, tornet utåt. Efter masten och tornet, så de står kvar där de stod.
  // church minns platshållarens delar (från n0 till n1), som modellen ersätter.
  let church;
  { const at = spot(15, 2.2, 4.6); if (at) {
    const [x, z] = at, ry = Math.atan2(x, z);
    church = { x, z, ry, n0: mark() };
    building(x, z, 3.2, 3.6, 6, { ry, roof: 2, trim: false, porch: false });
    const tx = x + Math.sin(ry) * 3.6, tz = z + Math.cos(ry) * 3.6;
    put('boxT', tx, 0, tz, 1.7, 6.5, 1.7, ry); put('roofT', tx, 6.5, tz, 1.8, 3.4, 1.8, ry); shade(tx, 0.05, tz, 1.7, 1.7, ry, 1.6);
    footprints.push([tx, tz, 1.4], [x - Math.sin(ry) * 3.6, z - Math.cos(ry) * 3.6, 1.4]); // tornet och absiden
    church.n1 = mark();
  } }
  for (let gx = -44; gx <= 44; gx += 3.7) for (let gz = -44; gz <= 44; gz += 3.7) {
    const x = gx + (rnd() - 0.5) * 1.2, z = gz + (rnd() - 0.5) * 1.2, r = Math.hypot(x, z);
    if (r > 34 + rnd() * 10) continue;
    const big = r < 14 && rnd() < 0.65;
    const [w, h, d] = big ? [3.2, 3.6 + Math.floor(rnd() * 3) * 1.6, 3.4] : [2.2 + rnd() * 0.8, 1.9 + rnd() * 0.6, 3 + rnd()];
    const kind = rnd(), L = !big && kind < 0.33, hip = !big && kind > 0.7; // villor: var tredje får en vinkelflygel, några tältak
    if (!free(x, z, Math.hypot(w, d) / 2 + (L ? 1 : 0))) continue;
    const ry = Math.atan2(x, z) + (rnd() - 0.5) * 0.2;
    building(x, z, w, h, d, { ry, hip, wing: L, roof: big ? (rnd() < 0.5 ? 0 : 1.4) : (w + 0.35) * 0.36 }); // ~35° taklutning
    if (L) { // flygeln står vinkelrätt mot huset, i ena bakre hörnet
      const lx = w / 2 + 0.85, lz = -d / 2 + 0.85;
      building(x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry), 1.7, h * 0.9, 2.1, { ry: ry + Math.PI / 2, roof: 2.05 * 0.36, porch: false }); // flygelns dörrsida står mot huset
    }
  }

  // Träd (fast slump: samma varje gång). Fem sorter av samma tre former, många små och några stora.
  // Luft runt staden: några få träd mellan husen och glest närmast utanför. Dungarna tätnar först en bit ut på kullarna.
  const SAGE = [new Color('#d3e4dc'), new Color('#bed8cf'), new Color('#c8ddd4'), new Color('#acccc2'), new Color('#9dc2b7')];
  function tree(x, z, s, rnd = rnd0) { // rnd: egen slump för träd som läggs till i efterhand, så att resten står kvar
    const y = ground(x, z) - 0.1, col = SAGE[Math.floor(rnd() * SAGE.length)], kind = rnd(), ry = rnd() * 6;
    const cone = (y0, w, h) => put('cone', x, y + y0 * s, z, w * s, h * s, w * s, ry, null, col);
    const blob = (dx, y0, dz, w) => put('blob', x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, y + y0 * s, z + (dz * Math.cos(ry) - dx * Math.sin(ry)) * s, w * s, w * 1.08 * s, w * s, ry, null, col);
    put('trunk', x, y, z, 0.16 * s, 1 * s, 0.16 * s);
    if (kind < 0.3) cone(0.8, 2.2, 3); // gran
    else if (kind < 0.55) { cone(0.7, 2.4, 1.7); cone(1.6, 1.9, 1.6); cone(2.5, 1.3, 1.5); } // gran i tre våningar
    else if (kind < 0.75) blob(0, 1.9, 0, 1.2); // lövträd
    else if (kind < 0.9) { blob(-0.5, 1.6, 0.2, 0.9); blob(0.5, 1.8, -0.2, 1); blob(0, 2.5, 0.3, 0.8); } // yvigt lövträd
    else cone(0.6, 1.1, 4.8); // smal och hög
  }
  for (let n = 0; n < 3000; n++) {
    const inTown = n < 200, a = rnd() * Math.PI * 2, r = inTown ? 7 + Math.sqrt(rnd()) * (TOWN - 9) : TOWN - 4 + 300 * rnd() ** 1.7;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.55 + 1.25 * rnd() ** 2.2;
    const grove = Math.sin(x * 0.08 + 1) * Math.sin(z * 0.07 + 2) + 0.6 * Math.sin((x - z) * 0.035); // gläntor där värdet är lågt
    if (grove < (inTown ? 0.1 : lerp(0.5, -0.05, MathUtils.smoothstep(r, TOWN, TOWN + 45))) || !free(x, z, 1.1 * s, inTown ? undefined : 400)) continue;
    tree(x, z, s);
    if (r < TOWN) footprints.push([x, z, 0.9 * s]);
  }
  // Stenar längs ån: små tillplattade stenar på strandkanten och några i det grunda, tätare i krökar och vid bron. Egen slump, så träd och moln står kvar.
  let sSeed = 11; const srnd = () => ((sSeed = (sSeed * 16807) % 2147483647) / 2147483647);
  const STONE = ['#b9b4ae', '#a3a6a4', '#c9bdb1', '#a8998e', '#d6cec6'].map(c => new Color(c));
  river.forEach((q, i) => {
    if (i < 1 || i > river.length - 2 || Math.hypot(q.x, q.z) > 170) return;
    const a = river[i - 1], b = river[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    const bend = Math.abs(Math.atan2((q.x - a.x) * (b.z - q.z) - (q.z - a.z) * (b.x - q.x), (q.x - a.x) * (b.x - q.x) + (q.z - a.z) * (b.z - q.z)));
    const n = 2 + bend * 24 + 6 * (1 - MathUtils.smoothstep(Math.min(...bridges.map(b => q.distanceTo(b.p))), 4, 22)); // stenar per punkt
    for (let k = 0; k < n; k++) {
      if (srnd() > n - k) break;
      const side = srnd() < 0.5 ? 1 : -1, wet = srnd() < 0.25, off = riverW(i) / 2 + (wet ? -0.3 - srnd() * 0.9 : srnd() * 1.6), t = srnd() - 0.5;
      const x = q.x + nx * off * side + dx * t * 0.5, z = q.z + nz * off * side + dz * t * 0.5;
      if (roads.some(r => polyDist(r, x, z) < 2) || onBridge(x, z)) continue;
      const s = (0.16 + 0.4 * srnd() ** 2) * (1 + bend * 3);
      put('stone', x, ground(x, z) + (wet ? 0.04 : 0.02), z, s * (1 + srnd() * 0.5), s * 0.45, s, srnd() * 6, null, STONE[Math.floor(srnd() * STONE.length)]);
    }
  });
  // Förgrund: några stora träd och stenblock nära översiktskameran, delvis utanför bild, så att bilden får ett närmaste lager.
  // Lägena räknas från kamerans håll (längs, åt sidan), inte från stadens plan, och hoppas över om ån eller en väg går där.
  for (const [along, lat, s, k] of [[57, -27, 3.4, 0.45], [62, -20, 2.7, 0.95], [52, -34, 2.3, 0.2], [48, -27, 1.5], [56, 29, 3.6, 0.45], [61, 22, 2.8, 0.2], [50, 36, 2.2, 0.8], [51, 27, 1.2], [45, -33, 0.8]]) {
    const x = (along + lat) * Math.SQRT1_2, z = (along - lat) * Math.SQRT1_2;
    if (!free(x, z, 1.5, 400)) continue;
    if (k) tree(x, z, s, (i => () => [0.9, k, along][i++ % 3])(0)); // mörkaste gröna tonen: närmast = djupast
    else put('stone', x, ground(x, z) + s * 0.1, z, s * 1.4, s * 0.8, s, along, null, STONE[Math.round(s * 10) % STONE.length]);
  }
  // Gårdar ute bland kullarna: boningshus och lada, åt alla håll. Deras fönster lyser i skymningen och slocknar med elnätet,
  // sedan syns bara ett stearinljus här och var. De flesta ligger bortom staden sett från översikten ([grader från det hållet, avstånd]).
  // Lägena provas utåt tills marken är flack och varken ån eller en väg går där.
  const farms = [];
  for (const [deg, r0] of [[-36, 92], [-22, 140], [-8, 176], [6, 112], [20, 160], [34, 118], [-62, 100], [62, 104], [118, 112], [-124, 118], [176, 150]]) for (let t = 0; t < 5; t++) {
    const a = Math.PI * 1.25 + MathUtils.degToRad(deg), r = r0 + t * 13, ox = Math.cos(a), oz = Math.sin(a), x = ox * r, z = oz * r;
    if (!free(x, z, 8, 400) || Math.abs(ground(x + 4, z) - ground(x - 4, z)) + Math.abs(ground(x, z + 4) - ground(x, z - 4)) > 1.4) continue;
    const n0 = mark(), ry = Math.atan2(x, z), y = ground(x, z) - 0.35; // dörren mot staden, huset en aning nedsänkt i backen
    building(x, z, 3, 3.3, 5.2, { ry, roof: 1.3 });
    building(x - oz * 7 + ox * 1.5, z + ox * 7 + oz * 1.5, 4.2, 3, 7.5, { ry: ry + Math.PI / 2, roof: 1.9, win: null }); // ladan
    raise(n0, y);
    farms.push(new Vector3(x - ox * 3.3, y + 1.7, z - oz * 3.3));
    break;
  }
  // Moln: klungor av tillplattade klot över kullarna, på plats redan från första bilden.
  for (let c = 0; c < 9; c++) {
    const a = (c + rnd() * 0.5) / 9 * Math.PI * 2, r = 120 + rnd() * 160, y = 36 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r;
    for (let k = 0; k < 4; k++) {
      const s = 4 + rnd() * 4, u = (rnd() * 2 - 1) * 2, w = (k - 1.5) * 5.5; // längs ett band runt staden
      put('cloud', x + u * Math.cos(a) - w * Math.sin(a), y + rnd() * 1.4 * 0.6, z + u * Math.sin(a) + w * Math.cos(a), s, s * 0.6, s, rnd() * 6);
    }
  }

  // Bygg alla InstancedMesh
  const meshes = [];
  for (const p of Object.values(P)) {
    const mesh = new THREE.InstancedMesh(p.geo, p.mat, p.items.length);
    p.items.forEach((it, i) => { mesh.setMatrixAt(i, it.m); if (it.color) mesh.setColorAt(i, it.color); });
    if (p.items.some(it => it.color)) p.items.forEach((it, i) => !it.color && mesh.setColorAt(i, C.cloudDay)); // vit = ingen ton
    mesh.castShadow = p.cast; mesh.receiveShadow = p.receive;
    p.parent.add(mesh); p.mesh = mesh; meshes.push(mesh);
  }
  P.ao.mesh.renderOrder = P.battAo.mesh.renderOrder = -1; // före allt annat genomskinligt
  const ringMesh = P.ring.mesh;
  ringMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ringMesh.count * 3), 3);
  // Gömmer en plats platshållare när en riktig modell har laddats.
  function hidePlaceholders(id) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const p of Object.values(P)) {
      p.items.forEach((it, i) => it.owner === id && p.mesh.setMatrixAt(i, zero));
      p.mesh.instanceMatrix.needsUpdate = true;
    }
    // Rörliga detaljer (flaggan, radarn) står kvar: modellen ritar stången eller masten på samma ställe.
  }

  // ---------- Ljusglorior (i stället för bloom): en mjuk prick per lampa ----------
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  // size i världsenheter: three räknar punktstorlek utan FOV, så den delas med tan(fov/2) för grund-FOV 32°.
  function halos(points, size, color) {
    const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(points), new THREE.PointsMaterial({
      map: haloTex, size: size / Math.tan(MathUtils.degToRad(16)), color, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    }));
    pts.frustumCulled = false; pts.visible = false; scene.add(pts); return pts;
  }
  const gridHalos = halos(lamps, 3, C.warm);
  const battHalos = halos(batteries, 4, ORANGE);
  const beaconHalos = beacons.map(b => halos([b.p], 2.4, new Color('#ff4a3d')));
  const SIG = [new Color('#5fe08a'), new Color('#ff4a3d')], SIG_OFF = new Color('#3a4248'), NONE = new Color(0);
  // Lamporna i trafikljusen: rött överst och grönt under, på lådans sida mot trafiken. Färgen sätts varje bild efter korsningens fas.
  const lensAt = signals.flatMap(({ at, face }) => [2.08, 1.67].map(y => new Vector3(at.x - face.x * 0.14, y, at.z - face.z * 0.14)));
  const lenses = new THREE.InstancedMesh(G.ball, new THREE.MeshBasicMaterial({ toneMapped: false }), lensAt.length);
  lensAt.forEach((q, i) => { dummy.position.copy(q); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.1); dummy.updateMatrix(); lenses.setMatrixAt(i, dummy.matrix); lenses.setColorAt(i, SIG_OFF); });
  world.add(lenses);
  const signalHalos = halos(lensAt, 1.3, new Color('#ffffff'));
  signalHalos.material.vertexColors = true;
  signalHalos.geometry.setAttribute('color', new THREE.Float32BufferAttribute(lensAt.flatMap(() => [0, 0, 0]), 3));
  const pools = halos(litSpots, 4.6, ORANGE);
  const stageHalos = halos(stageLamps, 1.1, C.warm);
  const hubHalo = halos([new Vector3(0, 4, 0)], 12, ORANGE);
  const farmHalos = halos(farms, 3.2, C.warm), farmCandles = halos(farms.filter((_, i) => i % 2 === 0), 2, C.candle); // gårdarnas fönster, och stearinljus i varannan

  // Energiströmmar: prickar som löper från varje batteri till byggnaden det driver.
  const streams = batteries.map(a => {
    const b = litSpots.reduce((m, q) => (q.distanceTo(a) < m.distanceTo(a) ? q : m));
    const top = Math.max(a.y, b.y) + 2.5;
    return new THREE.CatmullRomCurve3([a.clone(), a.clone().lerp(b, 0.3).setY(top), a.clone().lerp(b, 0.7).setY(top), b.clone()]);
  });
  const streamLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(streams.flatMap(c => {
    const pts = c.getPoints(40); return pts.slice(1).flatMap((q, i) => [pts[i], q]);
  })), new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  streamLines.visible = false; scene.add(streamLines);
  const streamDots = halos(new Array(streams.length * 6).fill(0).map(() => new Vector3()), 0.7, ORANGE);

  // Ljusvågen: när batterierna slår till går en orange våg ut från varje plats.
  // ponytail: platt expanderande skiva i stället för emissive i vägmaterialen; byt om riktiga modeller kräver att ljuset följer vägytan.
  const waveMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { r: { value: 9.2 }, a: { value: 0 }, c: { value: new Color('#F2600C') } }, // djupare orange: additivt över mörk mark blir det annars gult
    vertexShader: 'varying float d; void main(){ d = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float r, a; uniform vec3 c; varying float d;
      void main(){ float k = exp(-pow((d - r) / 1.1, 2.)) + .3 * exp(-pow((d - r + 6.) / 2.6, 2.));
        gl_FragColor = vec4(c, k * a * smoothstep(8.6, 9.6, d));
        #include <colorspace_fragment>
      }`,
  });
  const waveGeo = new THREE.CircleGeometry(25, 96).rotateX(-Math.PI / 2);
  const waves = ids.map(id => { const w = new THREE.Mesh(waveGeo, waveMat); w.position.set(LAYOUT[id].pos[0], 0.3, LAYOUT[id].pos[1]); w.visible = false; scene.add(w); return w; });

  // Liv: trafik på vägnätet och fåglar. Allt står still vid reducerad rörelse.
  // En tur är en sluten slinga av vägsträckor. Fordonen håller till höger, saktar in i kurvor och stannar vid hållplatser och bakom varandra.
  const mod = MathUtils.euclideanModulo, P2 = (x, z) => new Vector3(x, 0, z), rev = a => a.slice().reverse();
  // Storgatan genom rondellen: in från ena änden, ett halvt varv moturs sett uppifrån, ut i den andra. Radie 6,15 + en halv fil = mitt i ringen (5,5–8,4).
  // En mjuk kurva genom gatans egna punkter och ringen, så in- och utfarten svänger jämnt. Punkterna ute på gatan styr bara riktningen och klipps bort.
  const arc = (from, to) => {
    const a = Math.atan2(from[0].z, from[0].x), ring = Array.from({ length: 13 }, (_, i) => { const t = a - 0.5 - i * (Math.PI - 1) / 12; return P2(Math.cos(t) * 6.15, Math.sin(t) * 6.15); });
    return curve([from[3], from[0], ...ring, to[0], to[3]].map(q => [q.x, q.z]), 48).filter(q => Math.hypot(q.x, q.z) < 8.35);
  };
  const iL = nearest(east, lane[0].x, lane[0].z); // där landsvägen tar av
  // Från rondellen ut på landsvägen, med svängen rundad: en båge från Storgatan in på landsvägen, med korsningen som hörn.
  const toLane = [...east.slice(0, iL - 2), ...new THREE.QuadraticBezierCurve3(east[iL - 2], lane[0], lane[2]).getPoints(8), ...lane.slice(3)];
  const ENDS = [west.at(-1), east.at(-1), lane.at(-1)], [W, E, L] = ENDS; // vägarnas ändar ute i diset
  function trip(...legs) { // THREE.CurvePath ger läget efter körd sträcka
    const pts = legs.flat().filter((q, i, all) => !i || q.distanceTo(all[i - 1]) > 0.01), path = new THREE.CurvePath();
    if (pts[0].distanceTo(pts.at(-1)) < 0.01) pts.pop();
    pts.forEach((q, i) => path.add(Object.assign(new THREE.LineCurve3(q, pts[(i + 1) % pts.length]), { arcLengthDivisions: 1 })));
    return path;
  }
  const TRIP = {
    thru: trip(rev(west), arc(west, east), east, rev(east), arc(east, west), west), // Storgatan hela vägen, över bron och tillbaka
    lane: trip(rev(west), arc(west, east), toLane, rev(toLane), arc(east, west), west), // in över bron, ut på landsvägen och tillbaka
  };
  // Fordon av några lådor var: [bredd, höjd, längd, underkant, framåt, färg]. Utan färg får lådan fordonets egen. Orange används inte: det är batteriernas färg.
  const AXLE = M.plinth.color, GLASS = C.winDay, INK = M.roofInk.color;
  const KIND = {
    car: [[0.95, 0.3, 0.3, 0, 0.6, AXLE], [0.95, 0.3, 0.3, 0, -0.6, AXLE], [0.9, 0.38, 1.9, 0.16, 0], [0.78, 0.3, 0.95, 0.54, -0.12, GLASS], [0.82, 0.06, 1, 0.84, -0.12]],
    van: [[1.05, 0.3, 0.3, 0, 0.8, AXLE], [1.05, 0.3, 0.3, 0, -0.8, AXLE], [1, 0.45, 2.5, 0.16, 0], [1, 0.8, 1.6, 0.61, -0.45, M.clay.color], [0.9, 0.42, 0.55, 0.61, 0.65, GLASS]],
  };
  KIND.amb = [...KIND.van, [0.5, 0.12, 0.22, 1.41, 0.1]]; // ambulansen: skåpbil med ljusramp
  for (const parts of Object.values(KIND)) for (const p of parts) p.m = new THREE.Matrix4().makeTranslation(0, p[3], p[4]).scale(new Vector3(p[0], p[1], p[2]));
  // [tur, sort, färg, start x, z, hållplatser [x, z, sekunder] …]. Starten är också stillbilden vid reducerad rörelse.
  // Når två en korsning i samma ögonblick kör den som står först här, alltså ambulansen.
  const past = (main, q) => main[nearest(main, q.x, q.z) + 5]; // en bit förbi korsningen, så att den som står stilla inte står mitt i den
  const [SJ, SKm, BO, FR, BR] = [past(east, sides.sjukhus[0]), past(west, sides.skola[0]), sides.bostader[0], sides.foretag[0], bridges[0].p];
  const fleet = [
    [TRIP.thru, 'amb', INK, SJ.x, SJ.z, [SJ.x, SJ.z, 8]], // står vid gatan upp till Sjukhus
    [TRIP.thru, 'van', SAGE[1], FR.x, FR.z, [FR.x, FR.z, 6], [E.x, E.z, 8]], // levererar till Företag (gatan dit går från Storgatan, inte från landsvägen)
    [TRIP.thru, 'car', M.clay.color, BR.x, BR.z, [W.x, W.z, 4]], // på bron
    [TRIP.thru, 'car', SAGE[3], east[40].x, east[40].z, [E.x, E.z, 9]],
    [TRIP.lane, 'car', SAGE[0], lane[30].x, lane[30].z, [L.x, L.z, 6]],
    [TRIP.thru, 'car', SAGE[2], west[50].x, west[50].z, [W.x, W.z, 5]],
    [TRIP.thru, 'car', M.clay.color, 0, 6.65, [SKm.x, SKm.z, 3]], // i rondellen; stannar vid Skola
    [TRIP.lane, 'car', SAGE[1], east[24].x, east[24].z, [BO.x, BO.z, 3]], // stannar vid Bostäder
  ].map(([path, kind, color, x, z, ...stops], i) => {
    const ends = path.getCurveLengths(), at = (x, z) => { const j = nearest(path.curves.map(c => c.v1), x, z); return j ? ends[j - 1] : 0; };
    const c = { i, path, len: path.getLength(), parts: KIND[kind], color, half: KIND[kind][2][2] / 2, stops: stops.map(([x, z, wait]) => [at(x, z), wait]),
      s: at(x, z), v: 0, hold: 0, vis: 0, pos: new Vector3(), h: new Vector3(),
      a: new Vector3(), b: new Vector3(), probe: [0, 1].map(() => Object.assign(new Vector3(), { d: new Vector3() })) }; // fram- och bakaxel, och två punkter längre fram i egen fil
    aim(c, c.s);
    return c;
  });
  function aim(c, from) { // nästa hållplats, räknat i körd sträcka
    c.goal = Infinity;
    for (const [s, wait] of c.stops) { const g = from + mod(s - from, c.len); if (g < c.goal) { c.goal = g; c.wait = wait; } }
  }
  const boxes = new THREE.InstancedMesh(G.box, std(0xffffff), fleet.reduce((n, c) => n + c.parts.length, 0));
  boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false; scene.add(boxes);
  fleet.flatMap(c => c.parts.map(p => p[5] || c.color)).forEach((col, n) => boxes.setColorAt(n, col));
  const heads = halos(fleet.map(() => new Vector3()), 1.2, new Color('#ffe6c8'));
  const veh = new THREE.Object3D(), m4 = new THREE.Matrix4();
  veh.rotation.order = 'YXZ'; // sväng först, luta sedan i backarna
  const roadY = (x, z) => ground(x, z) + RY + bridges.reduce((y, b) => Math.max(y, (0.3 - RY) * (1 - MathUtils.smoothstep(Math.hypot(x - b.p.x, z - b.p.z), b.half - 0.2, b.half + 0.6))), 0); // brobanans ovansida (0,3), ner från kanten först när fordonet lämnat den
  const side = (q, d) => { q.x -= d.z * RW / 2; q.z += d.x * RW / 2; }; // mitt i högra filen: högertrafik
  const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  // Korsningarna styrs av trafikljusen: grönt för Storgatan, rött åt alla håll en stund, grönt för gatan som ansluter, rött igen.
  // Den som har rött stannar vid stopplinjen om den hinner, och ingen kör in medan någon från andra hållet är kvar i korsningen.
  // Vid avbrott är ljusen släckta: då släpper varje korsning igenom ett fordon i taget, efter ett stopp (fyrvägsstopp).
  // Överallt annars räcker det att hålla avstånd till den som kör framför. I rondellen delar de två körriktningarna aldrig körbana.
  const junctions = cross.map((j, n) => ({ ...j, owner: null, occ: new Map(), t: n * 6.3, phase: n ? [14, 4] : [9, 5] })); // sekunder grönt: Storgatan, anslutande gata
  const green = (j, main) => { const [a, b] = j.phase, t = j.t % (a + b + 5); return main ? t < a : t >= a + 2.5 && t < a + 2.5 + b; };
  let dark = false; // trafikljusen är släckta: varje korsning blir stopp åt alla håll (sätts i updateMood)
  // Ute i diset vid vägarnas ändar släpps fordonen tillbaka minst HEAD sekunder isär, så att de inte kommer in i stan i klump.
  const HEAD = 9, left = ENDS.map(() => -99);
  let clock = 0;
  function drive(dt) {
    const hp = heads.geometry.attributes.position;
    let n = 0;
    clock += dt;
    for (const j of junctions) j.t += dt;
    for (const c of fleet) {
      // Fart: fortare på landsvägen, lugnt i kurvor, mjuk inbromsning mot hållplatsen.
      let want = Math.hypot(c.pos.x, c.pos.z) > TOWN ? 9 : 4.5;
      if (c.bend) want = Math.min(want, 2.6);
      if (c.hold > 0) { c.hold -= dt; want = 0; }
      else if (c.goal - c.s < 0.05) { c.hold = c.wait; aim(c, c.s + 0.1); want = 0; }
      else want = Math.min(want, Math.sqrt(6 * (c.goal - c.s)));
      const e = ENDS.findIndex(q => flat(c.pos, q) < 1.5); // längst ut, osynlig
      if (e < 0) c.cleared = -1;
      else if (c.hold <= 0 && c.cleared !== e) { if (clock - left[e] < HEAD) want = 0; else { left[e] = clock; c.cleared = e; } }
      // Ingen kör igenom någon annan: håll avstånd till den som kör framför, och vänta utanför en korsning som är upptagen.
      for (const o of fleet) { // också ute i diset, men inte den som står still längst ut
        if (o === c || (o.vis < 0.5 && o.v < 0.1) || c.h.dot(o.h) < 0.5) continue;
        c.probe.forEach((q, k) => { if (Math.min(flat(q, o.a), flat(q, o.b)) < 1.05) want = Math.min(want, k ? o.v + 1 : o.v); });
        // Luft till den framför i samma fil: drygt en sekunds lucka i farten, så att kön sprider ut sig när den kommer igång.
        const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z, ahead = dx * c.h.x + dz * c.h.z;
        if (ahead > 0 && Math.abs(dx * c.h.z - dz * c.h.x) < 1 && c.h.dot(o.h) > 0.8) want = Math.min(want, Math.max(0, (ahead - c.half - o.half - 1.2) / 1.1));
      }
      for (const j of junctions) {
        const dist = flat(c.pos, j.p), inside = dist < j.R, main = polyDist(j.main, c.pos.x, c.pos.z) < RW + 0.3;
        if (dark) {
          const uses = inside || c.probe.some(q => flat(q, j.p) < j.R);
          if (j.owner === c && !uses) j.owner = null;
          if (uses && (j.owner ??= c) !== c) want = 0;
          if (uses && j.owner === c && c.stopAt !== j) { c.stopAt = j; c.hold = Math.max(c.hold, 1.4); }
          if (!uses && c.stopAt === j) c.stopAt = null;
          continue;
        }
        j.owner = null; if (c.stopAt === j) c.stopAt = null;
        if (inside) { if (!j.occ.has(c)) j.occ.set(c, main); continue; }
        j.occ.delete(c);
        if (c.vis < 0.99 || c.h.x * (j.p.x - c.pos.x) + c.h.z * (j.p.z - c.pos.z) <= 0) continue; // kör inte mot korsningen
        const gap = dist - j.R - c.half; // kvar till stopplinjen
        const go = green(j, main) && ![...j.occ.values()].some(m => m !== main);
        if (!go && gap > c.v * c.v / 12) want = Math.min(want, Math.sqrt(Math.max(0, 5 * (gap - 0.15)))); // hinner inte stanna: kör över
      }
      c.v += MathUtils.clamp(want - c.v, -6 * dt, 3 * dt); c.s += c.v * dt;
      // Läge och riktning ur fram- och bakaxel på banan, så rundas hörnen av sig själva.
      const at = (t, v) => c.path.getPoint(mod(c.s + t, c.len) / c.len, v);
      at(-0.7, c.b); at(0.7, c.a); at(c.half + 1.8, c.probe[0]); at(c.half + 3.2, c.probe[1]); // känselpunkterna en bit framför nosen: i kö blir det luft mellan fordonen
      c.h.subVectors(c.a, c.b).normalize(); c.probe[1].d.subVectors(c.probe[1], c.probe[0]).normalize(); c.probe[0].d.subVectors(c.probe[0], c.a).normalize();
      c.bend = c.probe[1].d.dot(c.h) < 0.95;
      side(c.b, c.h); side(c.a, c.h); side(c.probe[0], c.probe[0].d); side(c.probe[1], c.probe[1].d);
      const ya = roadY(c.a.x, c.a.z), yb = roadY(c.b.x, c.b.z);
      c.pos.addVectors(c.a, c.b).multiplyScalar(0.5).setY((ya + yb) / 2);
      c.vis = MathUtils.smoothstep(Math.min(...ENDS.map(e => flat(c.pos, e))), 1, 7); // krymper bort i landsvägens ände och väntar där en stund
      veh.position.copy(c.pos); veh.rotation.set(-Math.atan2(ya - yb, 1.4), Math.atan2(c.h.x, c.h.z), 0); veh.scale.setScalar(c.vis); veh.updateMatrix();
      for (const p of c.parts) boxes.setMatrixAt(n++, m4.multiplyMatrices(veh.matrix, p.m));
      hp.setXYZ(c.i, c.pos.x + c.h.x * c.half, c.vis > 0.5 ? c.pos.y + 0.45 : -99, c.pos.z + c.h.z * c.half);
    }
    boxes.instanceMatrix.needsUpdate = hp.needsUpdate = true;
  }
  const BIRDS = Array.from({ length: 5 }, (_, n) => ({ n, R: 30 + rnd() * 20, h: 22 + rnd() * 12, lap: 60 + rnd() * 45, a0: rnd() * Math.PI * 2 }));
  const wings = new THREE.InstancedMesh(new THREE.BufferGeometry().setFromPoints([new Vector3(0, 0, 0.35), new Vector3(0, 0, -0.35), new Vector3(1.05, 0, -0.25)]),
    new THREE.MeshBasicMaterial({ color: 0x5d7884, side: THREE.DoubleSide }), BIRDS.length * 2);
  wings.frustumCulled = false; scene.add(wings);
  function flap(t) {
    BIRDS.forEach(({ n, R, h, lap, a0 }) => {
      const a = a0 + t * Math.PI * 2 / lap, f = Math.sin(t * Math.PI * 2 + n) * 0.55;
      dummy.position.set(Math.cos(a) * R, h + Math.sin(t * 0.7 + n) * 0.6, Math.sin(a) * R);
      [1, -1].forEach((side, k) => {
        dummy.rotation.set(0, -a, f * side); dummy.scale.set(side, 1, 1); dummy.updateMatrix(); wings.setMatrixAt(n * 2 + k, dummy.matrix);
      });
    });
    wings.instanceMatrix.needsUpdate = true;
  }
  let lifeT = 0;
  drive(0); flap(0); anims.forEach(a => a.fn(0));
  // Puls från varje batterienhet
  const pulses = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), batteries.length);
  pulses.visible = false; scene.add(pulses);
  // Laddning: en båge runt varje batteri som visar hur mycket som är kvar.
  const chargeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { level: { value: 1 }, a: { value: 0 }, c: { value: ORANGE } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float level, a; uniform vec3 c; varying vec2 p;
      void main(){ float f = fract(atan(p.x, -p.y) / 6.2831853 + 1.);
        gl_FragColor = vec4(c, a * (f < level ? 1. : .16));
        #include <colorspace_fragment>
      }`,
  });
  const chargeRings = new THREE.InstancedMesh(new THREE.RingGeometry(1.2, 1.38, 64).rotateX(-Math.PI / 2), chargeMat, batteries.length);
  batteries.forEach((b, i) => { dummy.position.set(b.x, 0.32 + (b.base || 0), b.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar((b.y - (b.base || 0)) / 1.2); dummy.updateMatrix(); chargeRings.setMatrixAt(i, dummy.matrix); });
  chargeRings.visible = false; scene.add(chargeRings);

  // ---------- Hover: ridå, ring och krusning i orange, ett värde per plats ----------
  const glowT = { value: 0.4 };
  const glowA = { value: new Color('#FD9215') }, glowB = { value: new Color('#F2600C') };
  const curtainGeo = new THREE.CylinderGeometry(9.2, 9.2, 12, 64, 1, true).translate(0, 6, 0);
  const rippleGeo = new THREE.RingGeometry(9.3, 9.65, 96).rotateX(-Math.PI / 2);
  const glows = zones.map(z => {
    const curtain = new THREE.Mesh(curtainGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { t: glowT, amt: { value: 0 }, a: glowA, b: glowB },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t, amt; uniform vec3 a, b; varying vec2 vUv;
        void main(){ float bands = .72 + .28 * sin((vUv.y * 3. - t * .45) * 6.2832);
          gl_FragColor = vec4(mix(a, b, vUv.y), pow(1. - vUv.y, 1.3) * bands * amt * .6);
          #include <colorspace_fragment>
        }`,
    }));
    const ripple = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, depthWrite: false, toneMapped: false }));
    curtain.position.copy(z.pos).setY(LIFT + 0.22); ripple.position.copy(z.pos).setY(LIFT + 0.26);
    scene.add(curtain, ripple);
    return { amt: 0, curtain, ripple };
  });

  // ---------- Riktiga modeller (om MODELS har några) ----------
  let item = null; // föremålet i ?render=<modell>
  if (BATTERY || TOWER || HUB || MAST || CHURCH || BRIDGE || ROUNDABOUT || TRIM || ids.some(id => MODELS[id])) {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const total = stepsDone + 1 + Object.keys(MODELS).length;
    let done = stepsDone;
    if (!M.camo) (M.camo = M.clay.clone()).color.set('#b9c9c0'); // *_camo: leran i hangarernas grågröna
    if (!M.camoTone) (M.camoTone = M.clay.clone()).color.set('#b2c3ba'); // *_tone: en aning mörkare, ribborna på hangarerna
    const dress = o => { // material efter delens namn
      const name = `${o.name} ${o.parent?.name ?? ''}`; // gltfpack -kn lägger namnet på en föräldernod, three döper meshen till mesh_N
      const lit = /_(light|window)\b/i.test(name);
      // Namnets slut väljer material: *_light/*_window lyser orange, *_glass släcks (inget batteri), *_roof mörkt tak, *_solar, *_plinth, *_helipad,
      // *_hedge och *_plot som platshållarens häck och tomt, *_camo militärbasens grågröna hangarer, *_tone deras ribbor,
      // *_accent Cebons orange och *_ink det mörka (batterienheten). Resten blir lera.
      const kind = name.match(/_(glass|roof|solar|plinth|helipad|hedge|plot|camo|tone|accent|ink)\b/i)?.[1].toLowerCase();
      o.material = lit ? M.winB : { glass: M.winG, roof: M.roofInk, solar: M.solar, plinth: M.plinth, helipad: M.helipad, hedge: P.hedge.mat, plot: P.plot.mat, camo: M.camo, tone: M.camoTone, accent: M.accent, ink: M.roofInk }[kind] ?? M.clay;
      o.castShadow = !lit && kind !== 'accent'; o.receiveShadow = true;
    };
    // Batterienheten: Sculta-modellen ritas i platshållarlådans lägen, en InstancedMesh per del.
    // Modellen passas in i enhetslådan (som G.box: 1 × 1 × 1, botten i y 0), så lådans matriser ger rätt storlek och vridning.
    if (BATTERY) try {
      const unit = (await loader.loadAsync(BATTERY)).scene; unit.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(unit), size = bb.getSize(new Vector3()), c = bb.getCenter(new Vector3());
      const fit = new THREE.Matrix4().makeScale(1 / size.x, 1 / size.y, 1 / size.z).multiply(new THREE.Matrix4().makeTranslation(-c.x, -bb.min.y, -c.z));
      const items = P.battBox.items;
      unit.traverse(o => {
        if (!o.isMesh) return;
        dress(o);
        const im = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit, o.matrixWorld)), o.material, items.length);
        items.forEach((it, i) => im.setMatrixAt(i, it.m));
        im.castShadow = o.castShadow; im.receiveShadow = true; battGroup.add(im);
      });
      P.battBox.mesh.visible = P.battAccent.mesh.visible = false;
    } catch (e) {
      console.warn('Samhället: batterimodellen kunde inte laddas, lådorna står kvar.', e);
    }
    // Vattentornet: modellen ställs där platshållaren stod (skala 1, foten i origo), dörren mot översiktskameran.
    if (MAST) try { // mobilmasten: stål i stadens takgrå, teknikskåpet i stadens lera
      const model = (await loader.loadAsync(MAST)).scene;
      model.traverse(o => {
        if (!o.isMesh) return;
        dress(o); const cab = /_cabinet\b/.test(`${o.name} ${o.parent?.name}`);
        if (o.material === M.clay) o.material = cab ? M.town : M.roof;
      });
      model.position.set(mast.x, 0, mast.z); model.rotation.y = Math.PI / 4; world.add(model);
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      P.post.mesh.setMatrixAt(mast.post, none); P.post.mesh.instanceMatrix.needsUpdate = true;
      for (let i = mast.fins; i < mast.fins + 3; i++) P.boxT.mesh.setMatrixAt(i, none);
      P.boxT.mesh.instanceMatrix.needsUpdate = true;
    } catch (e) {
      console.warn('Samhället: mobilmasten kunde inte laddas, platshållaren står kvar.', e);
    }
    if (ROUNDABOUT) try { // rondellen: läggs ovanpå körbanan och torget i origo, ersätter inget
      const model = (await loader.loadAsync(ROUNDABOUT)).scene;
      if (!M.grass) (M.grass = M.clay.clone()).color.set('#cfe2d8'); // mjukt salviagrönt, som de ljusaste träden
      model.traverse(o => {
        if (!o.isMesh) return;
        dress(o); const name = `${o.name} ${o.parent?.name}`;
        if (/_plot\b/.test(name)) o.material = M.grass; else if (/apron/.test(name)) o.material = M.roof; // gräset och den ljusgrå stensättningen
      });
      world.add(model);
    } catch (e) {
      console.warn('Samhället: rondellen kunde inte laddas.', e);
    }
    if (TRIM) try { // stadshusens snickerier: varje del i stadshus.glb ritas i lägena building() lade ut (P.trim_*)
      const model = (await loader.loadAsync(TRIM)).scene; model.updateMatrixWorld(true);
      model.traverse(o => {
        if (!o.isMesh) return;
        dress(o); if (o.material === M.roofInk) o.material = M.roof; // rännor och huvar i stadens takgrå
        const items = P['trim_' + `${o.parent?.name} ${o.name}`.match(/(gutter|pipe|barge|cap|porch)/)[1]].items;
        const im = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, items.length);
        items.forEach((it, i) => im.setMatrixAt(i, it.m));
        im.castShadow = o.castShadow; im.receiveShadow = true; world.add(im);
      });
    } catch (e) {
      console.warn('Samhället: stadshusens detaljer kunde inte laddas.', e);
    }
    if (BRIDGE && bridges.length) try { // bron: allt runt brobanan, som ligger kvar i koden. Sträcks längs bron till brobanans längd.
      const model = (await loader.loadAsync(BRIDGE)).scene, { p, half, ry, rails } = bridges[0];
      model.traverse(o => o.isMesh && dress(o));
      model.position.set(p.x, 0, p.z); model.rotation.y = ry; model.scale.z = half * 2 / 9.92; world.add(model); // 9,92 = L i bro.py
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      P.box.mesh.setMatrixAt(rails, none); P.box.mesh.setMatrixAt(rails + 1, none); P.box.mesh.instanceMatrix.needsUpdate = true;
    } catch (e) {
      console.warn('Samhället: bron kunde inte laddas, räckena står kvar.', e);
    }
    if (CHURCH && church) try { // kyrkan: vit lera, stadens tak, fönstren tänds av stearinljus vid avbrott
      const model = (await loader.loadAsync(CHURCH)).scene;
      model.traverse(o => {
        if (!o.isMesh) return;
        dress(o); const name = `${o.name} ${o.parent?.name}`;
        if (/_glass\b/.test(name)) o.material = M.winC; else if (/_roof\b/.test(name)) o.material = M.roof;
      });
      model.position.set(church.x, 0, church.z); model.rotation.y = church.ry; world.add(model);
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      for (const k in church.n0) if (k !== 'ao' && church.n1[k] > church.n0[k]) { // kontaktskuggorna står kvar
        for (let i = church.n0[k]; i < church.n1[k]; i++) P[k].mesh.setMatrixAt(i, none);
        P[k].mesh.instanceMatrix.needsUpdate = true;
      }
    } catch (e) {
      console.warn('Samhället: kyrkan kunde inte laddas, platshållaren står kvar.', e);
    }
    if (TOWER) try {
      const model = (await loader.loadAsync(TOWER)).scene;
      model.traverse(o => { if (!o.isMesh) return; dress(o); if (o.material === M.clay) o.material = M.town; if (/_roof\b/.test(`${o.name} ${o.parent?.name}`)) o.material = M.roof; }); // stadens lera och tak, som husen runt
      model.position.set(tower.x, 0, tower.z); model.rotation.y = Math.PI / 4; world.add(model);
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = tower.from; i < tower.from + 3; i++) P.cylT.mesh.setMatrixAt(i, none);
      P.cylT.mesh.instanceMatrix.needsUpdate = true;
    } catch (e) {
      console.warn('Samhället: vattentornet kunde inte laddas, platshållaren står kvar.', e);
    }
    // Mittbatteriet: modellen tar platshållarens plats i gruppen hub (som skalar den), blixten vriden mot översiktskameran.
    // charge1–3 får platshållarens ringmaterial, så laddningen tänds nerifrån som förut.
    if (HUB) try {
      const model = (await loader.loadAsync(HUB)).scene, old = [...hub.children];
      model.traverse(o => {
        if (!o.isMesh) return;
        const name = `${o.name} ${o.parent?.name ?? ''}`, ring = name.match(/charge(\d)/);
        dress(o);
        if (ring) o.material = hubRings[ring[1] - 1];
        else if (/_trunk\b/.test(name)) o.material = M.trunk;
        else if (/_pad\b/.test(name)) o.material = M.pad;
        o.castShadow = !ring && o.material !== M.accent && !/_trunk\b/.test(name);
      });
      model.rotation.y = Math.PI / 4; hub.add(model);
      old.forEach(o => (o.visible = false));
    } catch (e) {
      console.warn('Samhället: mittbatteriet kunde inte laddas, platshållaren står kvar.', e);
    }
    await Promise.all(ids.filter(id => MODELS[id]).map(async id => {
      try {
        const model = (await loader.loadAsync(MODELS[id])).scene;
        model.traverse(o => o.isMesh && dress(o));
        // Passa in på plattan: högst 15 bred och 14 hög, centrerad, står på plattan (som är lyft LIFT).
        let box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new Vector3());
        model.scale.multiplyScalar(Math.min(15 / Math.max(size.x, size.z), 14 / size.y));
        box = new THREE.Box3().setFromObject(model);
        const c = box.getCenter(new Vector3());
        const [ox, oz] = LAYOUT[id].pos;
        model.position.add(new Vector3(ox - c.x, LIFT + 0.22 - box.min.y, oz - c.z));
        world.add(model);
        hidePlaceholders(id);
        LAYOUT[id].pinY = Math.max(LAYOUT[id].pinY, box.max.y - box.min.y + 2);
      } catch (e) {
        console.warn(`Samhället: modellen för ${id} kunde inte laddas, platshållaren ligger kvar.`, e);
      }
      progress(++done / total);
    }));
    if (ITEM) { // långt utanför staden, största måttet 2, står på marken
      item = (await loader.loadAsync(`./models/${ITEM}.glb`)).scene;
      item.traverse(o => o.isMesh && dress(o));
      const size = new THREE.Box3().setFromObject(item).getSize(new Vector3());
      item.scale.multiplyScalar(2 / Math.max(size.x, size.y, size.z));
      const box = new THREE.Box3().setFromObject(item), c = box.getCenter(new Vector3());
      item.position.add(new Vector3(400 - c.x, -box.min.y, 400 - c.z)); scene.add(item);
    }
  }
  progress(1);

  // ---------- Kamera: översikt som fyller bredden även på stående skärmar ----------
  const overview = { pos: new Vector3(), target: new Vector3() };
  let ovDist = 120;
  function frame() {
    const a = innerWidth / innerHeight;
    camera.fov = a >= 1 ? 32 : Math.min(56, 32 + (1 - a) * 44);
    camera.aspect = a; camera.updateProjectionMatrix();
    const tv = Math.tan(MathUtils.degToRad(camera.fov / 2));
    ovDist = Math.max(43 / tv, 47 / (tv * a)); // plan 1 är bred: Militärbas längst till vänster, Företag längst till höger
    // Lågt, så att kullarna och diset fyller bilden ovanför staden. Målet ligger över marken, så staden hamnar i bildens nedre del.
    overview.target.set(-3, a >= 1 ? 7 : 2, 3); // lite åt vänster, så Militärbas får plats i kanten
    overview.pos.setFromSphericalCoords(ovDist, a >= 1 ? 1.17 : 0.98, Math.PI / 4).add(overview.target);
    controls.maxDistance = ovDist * 1.5;
    scene.fog.near = ovDist * 1.1; scene.fog.far = ovDist * 3.2; camera.far = ovDist * 6;
    camera.updateProjectionMatrix();
    if (RENDER === null) renderer.setSize(innerWidth, innerHeight); // stillbilden har sin egen storlek
  }
  frame();

  // Flygning: fast längd, sfäriska koordinater och en liten dipp, så att kameran cirklar in och aldrig går över toppen.
  let fly = null, lastTouch = 0;
  const sph = new THREE.Spherical(), tmp = new Vector3();
  function flyTo(pos, target, ms, done) {
    if (reduceMotion || ms === 0) { camera.position.copy(pos); controls.target.copy(target); fly = null; done?.(); return; }
    controls.enableDamping = false; controls.update(); controls.enableDamping = true; // nollar kvarvarande fart från en dragning
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const b = new THREE.Spherical().setFromVector3(pos.clone().sub(target));
    b.theta = a.theta + MathUtils.euclideanModulo(b.theta - a.theta + Math.PI, Math.PI * 2) - Math.PI; // kortaste vägen runt
    fly = { t0: performance.now(), ms, a, b, from: controls.target.clone(), to: target.clone(), done };
  }
  controls.addEventListener('start', () => { fly = null; lastTouch = performance.now(); hideHint(); });
  controls.addEventListener('end', () => (lastTouch = performance.now()));

  // Platsen hamnar mitt i den fria ytan: till höger om kortet på datorn, ovanför bottenkortet på mobilen.
  function placeView(z) {
    const r = 9, out = z.pos.clone().setY(0).normalize(), side = new Vector3(-out.z, 0, out.x);
    const card = $('card'), tv = Math.tan(MathUtils.degToRad(camera.fov / 2)), desk = innerWidth > 760;
    // Den fria ytan bredvid kortet ska rymma platsen (cirka 24 enheter).
    const freePx = desk ? Math.min(innerWidth - card.offsetWidth - 32, innerHeight) : Math.min(innerWidth, innerHeight - card.offsetHeight);
    const view = out.multiplyScalar(r * 3.6).add(side.multiplyScalar(r * 1.2)).setY(r * 2.2 + 8);
    const tall = Math.max(0, LAYOUT[z.id].pinY - 10); // höga hus (Företags torn) får siktet högre upp och kameran en bit längre bort
    view.setLength(Math.max(view.length(), 24 * innerHeight / (2 * tv * Math.max(freePx, 200))) * (1 + tall * 0.035));
    const center = z.pos.clone().setY(2 + tall * 0.6), dist = view.length();
    const wpp = 2 * dist * tv / innerHeight; // världsenheter per pixel
    const fwd = view.clone().negate().normalize(), right = new Vector3().crossVectors(fwd, camera.up).normalize();
    center.add(desk
      ? right.multiplyScalar(-(16 + card.offsetWidth) / 2 * wpp)
      : new Vector3().crossVectors(right, fwd).multiplyScalar(-card.offsetHeight / 2 * wpp));
    return { pos: center.clone().add(view), target: center };
  }

  // ---------- Etiketter (riktiga knappar, i tabbordning) ----------
  let hovered = -1, current = -1;
  const pins = zones.map((z, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'pin glass'; b.textContent = PLACES.find(p => p.id === z.id).title;
    b.onclick = () => go(z.id);
    b.onpointerenter = () => (hovered = i);
    b.onpointerleave = b.onblur = () => { if (hovered === i) hovered = -1; };
    b.onfocus = () => { if (b.matches(':focus-visible')) hovered = i; };
    li.append(b); $('pins').append(li); return b;
  });

  // ---------- Kort och routing ----------
  const go = id => (location.hash = id ? '#/omrade/' + id : '#/');
  let keepFocus = false;
  function open(i, focus) {
    const p = PLACES.find(q => q.id === zones[i].id), card = $('card');
    current = i; prodOn = null; card.classList.remove('is-product'); $('card-keeps-title').textContent = 'Det här hålls igång';
    $('card-kicker').textContent = p.kicker; $('card-title').textContent = p.title; $('card-lead').textContent = p.lead;
    $('card-body').innerHTML = (p.image ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt || '')}">` : '') + p.text.map(t => `<p>${esc(t)}</p>`).join('');
    $('card-keeps').innerHTML = p.keeps.map(k => `<li>${esc(k)}</li>`).join('');
    $('card-cta').href = href(p); $('card-cta').textContent = p.cta;
    const prod = productAt(p.id); $('card-product').hidden = !prod;
    if (prod) { $('card-product').textContent = 'Batteriet här: ' + prod.title; $('card-product').onclick = () => goProduct(prod, p.id); }
    $('card-count').textContent = `${i + 1} av ${zones.length}`;
    card.classList.remove('fresh'); void card.offsetWidth; card.classList.add('fresh');
    card.inert = false; card.scrollTop = 0;
    document.body.classList.add('open');
    pins.forEach((b, j) => b.classList.toggle('active', j === i));
    controls.minDistance = 12;
    renderMoment();
    const v = placeView(zones[i]); flyTo(v.pos, v.target, 1700);
    if (focus) card.focus({ preventScroll: true });
  }
  function close() {
    if (current < 0 && !prodOn) return;
    const was = current, card = $('card'), hadFocus = card.contains(document.activeElement) || document.activeElement === document.body;
    current = -1; prodOn = null; renderMoment();
    document.body.classList.remove('open');
    card.inert = true;
    pins.forEach(b => b.classList.remove('active'));
    flyTo(overview.pos, overview.target, 1500, () => (controls.minDistance = 28));
    if (hadFocus) (pins[was] || hubPin)?.focus({ preventScroll: true });
  }
  // Om oss: kortet öppnas över samhället. Utan 3D (reservläget) går länken kvar till kampanjsajten.
  const aboutLink = $('about-link'), workLink = $('menu').querySelector('a[href="./"]');
  aboutLink.href = '#/om'; aboutLink.removeAttribute('target');
  let aboutOpen = false;
  function route() {
    const i = zones.findIndex(z => location.hash === '#/omrade/' + z.id), about = location.hash === '#/om';
    const [, pid, from] = location.hash.match(/^#\/produkt\/([^/]+)\/?(.*)$/) || [], prod = PRODUCTS.find(q => q.id === pid);
    if (i >= 0) open(i, !keepFocus); else if (prod) openProduct(prod, zones.findIndex(z => z.id === from), !keepFocus); else close();
    keepFocus = false;
    if (about === aboutOpen) return;
    aboutOpen = about;
    document.body.classList.toggle('about', about);
    $('about').inert = !about;
    (about ? workLink : aboutLink).removeAttribute('aria-current');
    (about ? aboutLink : workLink).setAttribute('aria-current', 'page');
    if (about) { $('about').scrollTop = 0; $('about').focus({ preventScroll: true }); setMenu(false); }
    else if ($('about').contains(document.activeElement) || document.activeElement === document.body) aboutLink.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  $('card-close').onclick = $('about-close').onclick = $('about-back').onclick = () => go();
  $('overview').onclick = () => (current >= 0 || prodOn ? go() : flyTo(overview.pos, overview.target, 1500));
  $('next').onclick = () => { keepFocus = true; go(zones[(current + 1) % zones.length].id); };
  $('prev').onclick = () => { keepFocus = true; go(zones[(current + zones.length - 1) % zones.length].id); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && (current >= 0 || prodOn || aboutOpen)) go(); });

  // ---------- Produkter: varje batteri är klickbart och öppnar sin produkt (texterna står i content.js) ----------
  const productAt = place => PRODUCTS.find(p => p.at.includes(place));
  // Produkten visas i samma kort som platserna (#/produkt/<id>/<plats>). Kameran flyger till batteriets plats; mittbatteriet har ingen plats.
  const goProduct = (p, place) => (location.hash = '#/produkt/' + p.id + (place && place !== 'torget' ? '/' + place : ''));
  let prodOn = null;
  function openProduct(p, i, focus) {
    const card = $('card'), from = i >= 0 ? PLACES.find(q => q.id === zones[i].id) : null;
    prodOn = p; current = i; hideHint();
    card.classList.add('is-product');
    $('card-title').textContent = p.title; $('card-lead').textContent = p.lead; $('card-body').innerHTML = '';
    $('card-keeps-title').textContent = 'I korthet'; $('card-keeps').innerHTML = p.facts.map(f => `<li>${esc(f)}</li>`).join('');
    $('card-cta').href = href(p); $('card-cta').textContent = p.cta;
    $('card-kicker').textContent = p.kicker; $('card-count').textContent = '';
    $('card-back').innerHTML = '<i class="arr back" aria-hidden="true"></i>' + esc(from ? 'Tillbaka till ' + from.title : 'Tillbaka till samhället');
    $('card-back').onclick = () => go(from?.id);
    card.classList.remove('fresh'); void card.offsetWidth; card.classList.add('fresh');
    card.inert = false; card.scrollTop = 0;
    document.body.classList.add('open');
    pins.forEach((b, j) => b.classList.toggle('active', j === i)); hubPin?.classList.toggle('active', i < 0);
    renderMoment();
    if (i >= 0) { controls.minDistance = 12; const v = placeView(zones[i]); flyTo(v.pos, v.target, 1700); }
    if (focus) card.focus({ preventScroll: true });
  }
  // Osynliga träffytor runt varje batteri och mittbatteriet; en orange ring på marken visar vilket man pekar på.
  const prodHits = [...batteries.map(b => ({ x: b.x, z: b.z, base: b.base || 0, s: (b.y - (b.base || 0)) / 1.2, place: b.place })),
    { x: 0, z: 0, base: 0.3, s: 3.1, h: 10, place: 'torget' }].filter(b => productAt(b.place)).map(b => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * b.s, 1.1 * b.s, b.h || 1.4 * b.s, 12).translate(0, (b.h || 1.4 * b.s) / 2, 0));
    m.position.set(b.x, b.base, b.z); m.visible = false; m.userData = { product: productAt(b.place), place: b.place, s: b.s }; scene.add(m); return m;
  });
  const hoverRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false }));
  hoverRing.visible = false; scene.add(hoverRing);
  // Varje batteri får en orange ring som vidgas och tonar ut, så att man ser att det går att klicka på.
  // I översikten är träffytorna större (inte mittbatteriets, det är stort nog).
  // Ringen är en mjuk krusning: skarp framkant, svans som tonar inåt, växer snabbt och saktar in (ease-out) medan den tonar ut.
  // Varje batteri har sin egen fas, så att de inte blinkar i takt. Vid reducerad rörelse står ringen still.
  const pulseGeo = new THREE.RingGeometry(0.6, 1.4, 64).rotateX(-Math.PI / 2);
  pulseGeo.setAttribute('phase', new THREE.InstancedBufferAttribute(Float32Array.from(prodHits, (_, i) => reduceMotion ? 0 : (i * 0.618) % 1), 1));
  const pulse = new THREE.InstancedMesh(pulseGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0.3 }, c: { value: ORANGE } },
    vertexShader: `attribute float phase; uniform float t; varying float vP; varying float vR;
      void main(){ vP = fract(t + phase); vR = length(position.xz);
        float grow = 1. + .55 * (1. - pow(1. - vP, 3.));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * vec3(grow, 1., grow), 1.); }`,
    fragmentShader: `uniform vec3 c; varying float vP; varying float vR;
      void main(){ float band = smoothstep(.6, 1.28, vR) * (1. - smoothstep(1.3, 1.4, vR));
        float fade = smoothstep(0., .08, vP) * pow(1. - vP, 1.8);
        gl_FragColor = vec4(c, band * band * fade * .6);
        #include <colorspace_fragment>
      }`,
  }), prodHits.length);
  pulse.frustumCulled = false; scene.add(pulse);
  function pulseRings(now) {
    pulse.visible = battGroup.visible;
    if (!reduceMotion) pulse.material.uniforms.t.value = now / 3000; // lugn: en ring var tredje sekund per batteri
    const k = current < 0 ? 1.8 : 1;
    prodHits.forEach((m, i) => {
      const kk = m.userData.product === hubProd ? 1 : k; m.scale.set(kk, 1, kk);
      dummy.position.set(m.position.x, m.position.y + 0.3, m.position.z); dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(m.userData.s * kk); dummy.updateMatrix(); pulse.setMatrixAt(i, dummy.matrix); // växten sker i shadern
    });
    pulse.instanceMatrix.needsUpdate = true;
  }
  const ringAt = m => { hoverRing.visible = !!m; if (m) { hoverRing.position.set(m.position.x, m.position.y + 0.3, m.position.z); hoverRing.scale.setScalar(m.userData.s); } };
  // Mittbatteriet får en etikett som platserna, sist i tabbordningen, så att det nås med tangentbordet.
  const hubProd = productAt('torget'), hubHit = prodHits.find(m => m.userData.product === hubProd);
  const hubPin = hubProd && (() => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'pin glass'; b.textContent = hubProd.title;
    b.onclick = () => goProduct(hubProd);
    b.onpointerenter = () => ringAt(hubHit);
    b.onpointerleave = b.onblur = () => ringAt(null);
    b.onfocus = () => { if (b.matches(':focus-visible')) ringAt(hubHit); };
    li.append(b); $('pins').append(li); return b;
  })();

  // Klick och hover i 3D: genomskinliga cylindrar per plats, så att luckor mellan husen också räknas.
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hits = zones.map(z => z.hit);
  let downAt = null, lastPick = 0;
  const pick = e => { // batterier först (de står inne i platsernas cylindrar), sedan platserna. Gömda batterier går inte att klicka på.
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const p = battGroup.visible && ray.intersectObjects(prodHits, false)[0];
    if (p) return { zone: -1, prod: p.object };
    const h = ray.intersectObjects(hits, false)[0];
    return { zone: h ? zones.findIndex(z => z.id === h.object.userData.zone) : -1 };
  };
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => (downAt = [e.clientX, e.clientY]));
  cv.addEventListener('click', e => { // click, inte pointerup: annars stänger samma klick produktkortet direkt (closedby=any)
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const { zone, prod } = pick(e);
    if (prod) goProduct(prod.userData.product, prod.userData.place); else if (zone >= 0) go(zones[zone].id);
  });
  cv.addEventListener('pointermove', e => {
    moveHint(e);
    if (e.buttons) { hovered = -1; return; }
    const now = performance.now(); if (now - lastPick < 60) return; lastPick = now;
    const { zone, prod } = pick(e);
    hovered = zone; ringAt(prod);
    cv.style.cursor = hovered >= 0 || prod ? 'pointer' : '';
  });
  cv.addEventListener('pointerleave', () => { hovered = -1; hoverRing.visible = false; $('hint').classList.remove('show'); });

  // "Dra för att utforska": följer muspekaren tills första dragningen. På pekskärm står den still ovanför raden.
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let hintOn = false;
  const hint = $('hint');
  if (!fine) hint.classList.add('static');
  function showHint() { hintOn = true; if (!fine) hint.classList.add('show'); }
  function hideHint() { hintOn = false; hint.classList.remove('show'); }
  function moveHint(e) {
    if (!hintOn || !fine) return;
    hint.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    hint.classList.add('show');
  }

  // ---------- Strömavbrott ----------
  // Skymning med varma fönster och gatlampor → nätet flimrar och faller ("thunk") → mörker. Avbrottet börjar utan batterier;
  // växeln i panelen slår på dem, och då slår de till i orange med en våg. Tid och steg står kvar, så man jämför samma ögonblick.
  let blackout = false, dropped = true, seqT0 = 0, announced = true, flashT = -1e9, batt = true, ready = false, wasOn = false;
  // Natt är standard (avbrottet börjar en vinterkväll); Dag i fältet är ett val som sparas i webbläsaren.
  let day = localStorage.getItem('samhallet-dag') === '1';
  let nightK = day ? 0 : 1, battK = 0, flash = 0;
  let introDark = false, litAt = -Infinity, dawnAt = Infinity; // introt: natt med släckta ljus tills litAt, sedan flimrar de igång; gryning från dawnAt
  const status = $('status');
  let statusTimer = 0;
  function say(text, ms) {
    clearTimeout(statusTimer);
    status.textContent = text; status.classList.toggle('show', !!text);
    if (ms) statusTimer = setTimeout(() => status.classList.remove('show'), ms);
  }
  // Tiden sedan elen gick: spelas upp steg för steg, eller välj ett steg själv. Stegen och texterna står i content.js.
  // ponytail: grov laddmodell (vinter, små solpaneler, bara det viktigaste igång): kvar ungefär hälften efter en vecka. Byt mot Cebons siffror om de finns.
  const dayAt = h => { const t = (17 + h) % 24; return MathUtils.smoothstep(t, 7.5, 9.5) * (1 - MathUtils.smoothstep(t, 14, 16)); };
  const CHARGE = [1];
  for (let i = 1; i <= 168 * 20; i++) CHARGE.push(Math.min(1, CHARGE[i - 1] + (0.07 * dayAt(i / 20) - 0.022) / 20));
  const chargeAt = h => CHARGE[Math.round(MathUtils.clamp(h, 0, 168) * 20)];
  let hrs = 0, step = 0, auto = false, heldSince = 0, pct = -1, isNight = false;
  const stepBtns = STEPS.map(([, label], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.onclick = () => { auto = false; setStep(i); };
    $('steps').append(b); return b;
  });
  function setStep(i) {
    step = i;
    stepBtns.forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.toggle('past', j < i); });
    $('steps').style.setProperty('--p', i / (STEPS.length - 1));
    if (announced) narrate(STEPS[i][batt ? 2 : 3]);
    showLamps();
  }
  // Ljus, samband och information. Med batterier håller alla tre (masten är nere, men radion och skolans samband går).
  // Utan batterier är ljuset borta direkt, och mobilen fungerar bara tills masten har tömt sin reserv efter 3 tim.
  const needs = [...$('lamps').children];
  needs.forEach(li => li.append(Object.assign(document.createElement('span'), { className: 'sr-only' })));
  function showLamps() {
    const up = STEPS[step][0] < 3;
    [batt, batt || up, batt || up].forEach((on, i) => { needs[i].classList.toggle('on', on); needs[i].lastChild.textContent = on ? ' fungerar' : ' fungerar inte'; });
  }
  const modeBtns = [...$('mode').children];
  function setBatt(on) {
    batt = on; pct = -1;
    modeBtns.forEach((b, i) => b.setAttribute('aria-pressed', !!i === on));
    showLamps(); renderMoment();
    if (announced) narrate(STEPS[step][on ? 2 : 3]);
  }
  modeBtns.forEach((b, i) => (b.onclick = () => { if (batt !== !!i) setBatt(!!i); }));
  function narrate(text) { // skärmläsare via #status, synligt i panelen
    say(text);
    const p = $('clock-say'); p.textContent = text; p.classList.remove('fresh'); void p.offsetWidth; p.classList.add('fresh');
  }
  const fmtH = h => h < 1 ? Math.round(h * 60) + ' min' : h < 24 ? Math.floor(h) + ' tim' : Math.floor(h / 24) + ' dygn';
  let shownT = '';
  $('blackout').onclick = e => {
    blackout = !blackout; seqT0 = performance.now(); announced = false; hideHint();
    if (blackout) { hrs = 0; auto = !reduceMotion; setBatt(true); setStep(0); $('clock-say').textContent = ''; } // med batterier först; Utan batterier jämför
    const b = $('blackout'); b.classList.toggle('on', blackout); // knappen byter text i stället för att vara en av/på-knapp
    b.querySelector('.full').textContent = blackout ? 'Avsluta strömavbrott' : 'Starta strömavbrott';
    b.querySelector('.short').textContent = blackout ? 'Avsluta' : 'Strömavbrott';
    document.body.classList.toggle('outage', blackout); renderMoment();
    requestAnimationFrame(() => { measureRoom(); shownRoom = -1; }); // panelen har fått sin plats
    if (!blackout) say('Strömmen är tillbaka.', 3500);
    else { dropped = false; say(''); }
  };
  const T = reduceMotion ? 0 : 1; // tider i sekvensen; noll = direkt till slutläget
  // Plats för avbrottspanelen: när den står vid högerkanten flyttas staden åt vänster och krymper tills den ryms bredvid,
  // när den ligger överst (mobil) flyttas staden nedåt. room tonar 0 → 1 så att bilden glider i stället för att hoppa.
  let room = 0, roomX = 0, roomY = 0, roomZ = 1, shownRoom = -1;
  function measureRoom() {
    const r = $('clock').getBoundingClientRect(), W = innerWidth, H = innerHeight;
    roomX = roomY = 0; roomZ = 1;
    if (!r.width) return;
    if (r.left > W * 0.4) { // vid högerkanten
      const free = r.left - 16, tv = Math.tan(MathUtils.degToRad(camera.fov / 2));
      const half = 54 / (ovDist * tv * camera.aspect) * W / 2; // stadens halva bredd i px, med lite luft
      roomZ = MathUtils.clamp(free / 2 / half, 0.55, 1); roomX = (W - free) / 2;
    } else if (r.bottom < H * 0.6) { // överst
      const top = r.bottom + 8 - H * 0.18; // staden börjar ungefär en femtedel ner i bilden
      if (top > 0) { roomY = -top / 2; roomZ = MathUtils.clamp(1 - top / H, 0.7, 1); }
    }
  }
  function applyRoom(dt) {
    room += ((document.body.classList.contains('outage') && !document.body.classList.contains('open') ? 1 : 0) - room) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 3));
    if (Math.abs(room - shownRoom) < 1e-4) return;
    shownRoom = room;
    camera.zoom = 1 + (roomZ - 1) * room;
    if (room > 1e-3) camera.setViewOffset(innerWidth, innerHeight, roomX * room, roomY * room, innerWidth, innerHeight); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function updateMood(now, dt) {
    applyRoom(dt);
    const t = (now - seqT0) / 1000, k = reduceMotion ? 1 : 1 - Math.exp(-dt * 2.6);
    const dawn = (now - dawnAt) / 4000; // introts gryning: en jämn övergång till dag på 4 s i stället för den snabba vanliga
    if (dawn >= 0 && dawn < 1 && !blackout) nightK = Math.min(nightK, 1 - smooth(dawn));
    else nightK += ((blackout || introDark || !day ? 1 : 0) - nightK) * k;
    battGroup.visible = hub.visible = !blackout || batt; // utan batterier finns inga batterier i bilden
    let live = 1; // elnätet: 1 = på, flimrar 2,2–2,6 s, sedan 0
    if (blackout) {
      const fail = T ? MathUtils.clamp((t - 2.2) / 0.4, 0, 1) : 1;
      live = fail === 0 ? 1 : (Math.sin(t * 53) + Math.sin(t * 31) > 0.3 ? 1 : 0.15) * (1 - fail);
      if (fail === 1 && !dropped) { dropped = true; sound.thunk(); }
    }
    const lit = MathUtils.clamp((now - litAt) / 600, 0, 1);
    if (lit < 1) live *= lit * (Math.sin(now * 0.053) + Math.sin(now * 0.031) > 0.3 ? 1 : 0.3);
    ready = blackout && t >= 3 * T;
    if (ready && !announced) { announced = true; heldSince = now; narrate(STEPS[step][batt ? 2 : 3]); }
    const battOn = ready && batt;
    if (battOn !== wasOn && (wasOn = battOn)) { flashT = now; sound.chime(); }
    dark = blackout && dropped;
    // Scenen glider mot valt steg på ungefär en sekund; siffrorna i panelen byter direkt till stegets värden i stället för att rulla.
    // Scenen förblir natt hela avbrottet: dygnen syns i klockan och i laddningen, inte som blinkande dagsljus.
    const goal = blackout ? STEPS[step][0] : hrs, gap = goal - hrs;
    hrs = reduceMotion ? goal : hrs + Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * 3, 0.5) * dt);
    if (hrs !== goal) heldSince = now;
    if (auto && announced && step < STEPS.length - 1 && now - heldSince > 5500) setStep(step + 1);
    const night = nightK, charge = chargeAt(hrs);
    if (night > 0.5 !== isNight) { // mörkt gränssnitt när scenen är mörk
      isNight = !isNight; document.body.classList.toggle('night', isNight);
      document.querySelector('meta[name=theme-color]').content = isNight ? '#0F3E51' : '#F5EAE5';
    }
    const mins = Math.round((17 + goal) * 60) % 1440, tt = fmtH(goal) + `kl. ${String(Math.floor(mins / 60)).padStart(2, '0')}.${String(mins % 60).padStart(2, '0')}`;
    if (tt !== shownT) {
      shownT = tt; $('elapsed').textContent = fmtH(goal); $('time').textContent = tt.slice(fmtH(goal).length);
      const big = document.querySelector('.clock-big'); big.classList.remove('fresh'); void big.offsetWidth; big.classList.add('fresh');
    }
    if ((batt ? Math.round(chargeAt(goal) * 100) : 0) !== pct) { pct = batt ? Math.round(chargeAt(goal) * 100) : 0; $('meter').textContent = batt ? pct + ' %' : 'Inga'; $('cell').style.setProperty('--c', pct + '%'); }
    battK += ((battOn ? 1 : 0) - battK) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 6));
    const gridK = nightK * live;
    flash = reduceMotion ? 0 : Math.max(0, 1 - (now - flashT) / 900);
    const w = (now - flashT) / 1000; // ljusvågen ut från varje plats
    waves.forEach(m => (m.visible = !reduceMotion && blackout && w > 0 && w < 1.6));
    waveMat.uniforms.r.value = 9.2 + 12.8 * (1 - (1 - MathUtils.clamp(w / 1.4, 0, 1)) ** 2);
    waveMat.uniforms.a.value = 0.55 * (1 - MathUtils.clamp(w / 1.6, 0, 1));
    streamLines.visible = streamDots.visible = battK > 0.01;
    streamLines.material.opacity = battK * 0.5; streamDots.material.opacity = battK;
    if (streamDots.visible) {
      const dp = streamDots.geometry.attributes.position;
      streams.forEach((c, i) => { for (let j = 0; j < 6; j++) { c.getPointAt((glowT.value * 0.11 + j / 6 + i * 0.13) % 1, tmp); dp.setXYZ(i * 6 + j, tmp.x, tmp.y, tmp.z); } });
      dp.needsUpdate = true;
    }
    heads.material.opacity = night * 0.8; heads.visible = night > 0.01;
    wings.visible = night < 0.5;

    const [d, n] = MOOD, u = sky.material.uniforms;
    ['a', 'b', 'c', 'd'].forEach((key, i) => u[key].value.lerpColors(d.sky[i], n.sky[i], night));
    scene.fog.color.copy(u.b.value);
    sun.color.lerpColors(d.sun, n.sun, night); sun.intensity = lerp(d.si, n.si, night);
    hemi.color.lerpColors(d.hs, n.hs, night); hemi.groundColor.lerpColors(d.hg, n.hg, night); hemi.intensity = lerp(d.hi, n.hi, night);
    scene.environmentIntensity = lerp(d.env, n.env, night); renderer.toneMappingExposure = lerp(d.ex, n.ex, night);

    M.ao.uniforms.c.value.lerpColors(C.aoDay, C.aoNight, night); M.ao.uniforms.k.value = lerp(0.42, 0.7, night);
    M.glow.uniforms.k.value = battK; P.glow.mesh.visible = battK > 0.01;
    M.winG.color.lerpColors(C.winDay, C.winDark, night).lerp(C.warm, gridK);
    M.winB.color.lerpColors(C.winDay, C.winDark, night).lerp(C.warm, gridK).lerp(ORANGE, battK);
    const flick = reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(now * 0.013) * Math.sin(now * 0.0071);
    const candle = (blackout ? MathUtils.smoothstep(hrs, 0.05, 0.25) : 0) * night * 0.55 * flick;
    M.winC.color.copy(M.winG.color).lerp(C.candle, candle); // stearinljus i grannarnas fönster
    farmHalos.material.opacity = gridK; farmHalos.visible = gridK > 0.01;
    farmCandles.material.opacity = candle; farmCandles.visible = candle > 0.01;
    M.bulb.color.lerpColors(C.bulbDay, C.bulbDark, night).lerp(C.warm, gridK);
    M.siteBulb.color.lerpColors(C.bulbDay, C.bulbDark, night).lerp(C.warm, gridK).lerp(ORANGE, battK); // scenlyktorna går på batteri
    stageHalos.material.color.copy(C.warm).lerp(ORANGE, battK); stageHalos.material.opacity = Math.max(gridK, battK * night) * 0.7; stageHalos.visible = stageHalos.material.opacity > 0.01;
    M.heli.color.lerpColors(C.heliDay, C.heliDark, night).lerp(ORANGE, battK);
    cloudT.value = lifeT; cloudK.value = reduceMotion ? 0 : 1 - night;
    rimK.value = night; mist.uniforms.a.value = night * 0.42; mistMesh.visible = night > 0.01; u.n.value = night;
    M.cloud.color.lerpColors(C.cloudDay, C.cloudNight, night); M.cloud.opacity = 1 - night; clouds.visible = night < 0.99;
    chargeRings.visible = battK > 0.01; chargeMat.uniforms.level.value = charge; chargeMat.uniforms.a.value = battK * 0.9;
    const blink = reduceMotion ? 1 : 0.2 + 0.8 * Math.sin(now / 2600 * Math.PI) ** 4; // hinderljusen glöder upp och ner, ingen hård blinkning
    beaconHalos.forEach((h, i) => { h.material.opacity = (blackout && hrs >= beacons[i].until ? 0 : blink) * (0.35 + 0.65 * night); h.visible = h.material.opacity > 0.01; });
    const sc = signalHalos.geometry.attributes.color;
    signals.forEach((h, i) => {
      const g = green(junctions[h.j], h.main), on = live > 0.5; // fladdrar med elnätet, mörkt vid avbrott
      [on && !g && SIG[1], on && g && SIG[0]].forEach((col, k) => { sc.setXYZ(2 * i + k, ...(col || NONE).toArray()); lenses.setColorAt(2 * i + k, col || SIG_OFF); });
    });
    sc.needsUpdate = lenses.instanceColor.needsUpdate = true; signalHalos.material.opacity = live * (0.35 + 0.65 * night); signalHalos.visible = signalHalos.material.opacity > 0.01;
    gridHalos.material.opacity = gridK * 0.8; gridHalos.visible = gridK > 0.01;
    const breathe = reduceMotion ? 1 : 0.94 + 0.06 * Math.sin(now / 1000 * 0.7); // lugn andning, ca 9 s per andetag
    battHalos.material.opacity = battK * breathe; battHalos.visible = battK > 0.01;
    pools.material.opacity = battK * 0.32; pools.visible = battK > 0.01;
    const fillT = reduceMotion ? 9 : (now - flashT) / 1000; // mittbatteriets ringar tänds nerifrån, sedan andas de
    hubRings.forEach((m, i) => m.color.lerpColors(C.winDay, C.winDark, nightK).lerp(ORANGE, battK * MathUtils.clamp((fillT - i * 0.3) * 4, 0, 1) * breathe));
    hubHalo.material.opacity = battK * breathe * 0.7; hubHalo.visible = battK > 0.01;
    pulses.visible = battK > 0.01 && !reduceMotion;
    if (pulses.visible) {
      const ph = Math.min(1, (now / 1000 % 12) / 5.5), out = 1 - (1 - ph) ** 3; // en ring på 5,5 s som saktar in, sedan vila tills nästa (12 s)
      batteries.forEach((b, i) => {
        dummy.position.set(b.x, 0.3 + (b.base || 0), b.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1 + out * 4); dummy.updateMatrix();
        pulses.setMatrixAt(i, dummy.matrix);
      });
      pulses.instanceMatrix.needsUpdate = true;
      pulses.material.opacity = Math.sin(Math.PI * Math.min(1, ph * 1.6)) ** 2 * (1 - ph) * battK * 0.32; // tonar in och ut, aldrig ett ryck
    }
  }

  // ---------- Ljud: syntetiserat, skapas först vid klick på Ljud ----------
  const sound = (() => {
    let ac = null, master = null, on = false;
    function start() {
      ac = new AudioContext(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0, last = 0; i < ch.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; ch[i] = last * 3.5; } // brunt brus
      const wind = ac.createBufferSource(); wind.buffer = buf; wind.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      const lfo = ac.createOscillator(), depth = ac.createGain(); lfo.frequency.value = 0.07; depth.gain.value = 220;
      lfo.connect(depth).connect(lp.frequency);
      const g = ac.createGain(); g.gain.value = 0.22;
      wind.connect(lp).connect(g).connect(master); wind.start(); lfo.start();
    }
    function tone(type, f0, f1, dur, vol, attack = 0.005) {
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
    let humG = null;
    return {
      hum(want) { // aggregatets brum: sågtand och fyrkant genom lågpass, tonas in och ut
        if (!ac) return;
        if (!humG) {
          const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
          humG = ac.createGain(); humG.gain.value = 0; lp.connect(humG).connect(master);
          [['sawtooth', 48], ['square', 96.6]].forEach(([type, f]) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(lp); o.start(); });
        }
        humG.gain.setTargetAtTime(want ? 0.1 : 0, ac.currentTime, 0.4);
      },
      toggle() {
        if (!ac) start();
        on = !on; ac.resume();
        master.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.25);
        return on;
      },
      thunk() { if (on) { tone('sine', 95, 32, 0.7, 0.9); tone('triangle', 60, 28, 0.35, 0.35); } },
      chime() { if (on) { tone('sine', 523, 523, 1.6, 0.06, 0.25); setTimeout(() => on && tone('sine', 784, 784, 1.8, 0.05, 0.3), 180); } },
      suspend(s) { if (ac) s ? ac.suspend() : on && ac.resume(); },
    };
  })();
  $('sound').onclick = e => e.currentTarget.setAttribute('aria-pressed', sound.toggle());
  $('day').setAttribute('aria-pressed', day);
  $('day').onclick = e => { day = !day; e.currentTarget.setAttribute('aria-pressed', day); localStorage.setItem('samhallet-dag', day ? '1' : '0'); };

  // ---------- Ögonblick: varje plats visar sitt eget avbrott när kortet är öppet ----------
  // Sjukhus: nedräkning tills aggregatet startar, sedan rök. Militärbas: batteri eller aggregat. Skola: grannar går hit med ficklampor.
  // ponytail: rökpuffar som krympande klot, inga partiklar med genomskinlighet per puff. Byt om röken ska bli mjukare.
  const idx = id => zones.findIndex(z => z.id === id);
  const at = (id, x, y, z) => new Vector3(LAYOUT[id].pos[0] + x, y, LAYOUT[id].pos[1] + z);
  const GAP = 10; // sekunder innan sjukhusets aggregat är igång
  let mom = { id: null, t0: 0, gen: false, n: 0, shown: '' };
  // Aggregatet på basen finns bara i jämförelsen.
  const genSet = new THREE.Group(), genAt = at('militarbas', -4.6, LIFT + 0.22, -5.2); // på sidan kameran ser, framför hangaren
  const gm = (geo, mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; genSet.add(m); };
  gm(G.box, M.town, 1.8, 0.95, 1.05, 0, 0, 0); gm(G.box, M.roof, 1.9, 0.08, 1.15, 0, 0.95, 0); gm(G.box, M.trunk, 0.5, 0.5, 0.02, -0.4, 0.25, 0.53);
  gm(G.cyl, M.trunk, 0.09, 0.75, 0.09, 0.6, 1, -0.25);
  genSet.position.copy(genAt); genSet.visible = false; scene.add(genSet);
  const stacks = { sjukhus: at('sjukhus', -6.9, LIFT + 2.2, -1.9), militarbas: genAt.clone().add(new Vector3(0.6, 1.8, -0.25)) };
  // Rök: en pool av puffar som stiger, växer och krymper bort.
  const PUFFS = 64, puffs = new THREE.InstancedMesh(G.ico, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }), PUFFS);
  // Avgaser: sotig och mörk vid röret, grå och utspädd högre upp. Varje puff har sin egen ton, så plymen blir smutsig och ojämn.
  const SOOT = new Color('#2b2f2e'), ASH = new Color('#5c615d'), puffCol = new Color();
  puffs.setColorAt(0, SOOT);
  const puff = Array.from({ length: PUFFS }, () => ({ age: 9, from: new Vector3(), dx: 0, dz: 0, tint: 0, ph: 0 }));
  puffs.frustumCulled = false; scene.add(puffs);
  let puffAcc = 0;
  // Ljudvågor runt aggregatet: två ringar som växer och tonar ut.
  const noise = [0, 0.5].map(ph => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfe8ea, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.position.copy(genAt).setY(LIFT + 0.3); m.visible = false; m.userData.ph = ph; scene.add(m); return m;
  });
  // Grannar: raka vägar fram till skolans dörr, valda så att de inte går genom hus, träd eller ån.
  const SK = LAYOUT.skola.pos, door = at('skola', -1, LIFT + 0.22, -4.75);
  const blocked = (x, z) => polyDist(river, x, z) < 3.5 || footprints.some(([fx, fz, fr]) => fr < 9 && Math.hypot(fx - x, fz - z) < fr + 0.25);
  const walkers = [];
  for (let k = 0; k < 600 && walkers.length < 14; k++) {
    const a = Math.atan2(-SK[1], -SK[0]) + (rnd() - 0.5) * 2.8, r = 11 + rnd() * 7;
    const from = new Vector3(SK[0] + Math.cos(a) * r, 0.02, SK[1] + Math.sin(a) * r);
    let ok = !blocked(from.x, from.z);
    for (let t = 0; t <= 1 && ok; t += 0.03) { const x = lerp(from.x, door.x, t), z = lerp(from.z, door.z, t); if (Math.hypot(x - SK[0], z - SK[1]) > 9.4 && blocked(x, z)) ok = false; }
    if (ok) walkers.push({ from, len: Math.hypot(door.x - from.x, door.z - from.z), v: 0.8 + rnd() * 0.5, d: -rnd() * 10, ph: rnd() * 6 });
  }
  // Grannarna: oupplysta jackor i ljusa, dämpade toner, så de syns mot den mörka marken och inte bara som ficklampor.
  const people = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.21, 0.5, 2, 8).translate(0, 0.46, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), walkers.length);
  const COATS = ['#e9e0d6', '#cfe1da', '#c7d7de', '#e6d4c1', '#d8dfe2'].map(c => new Color(c));
  walkers.forEach((_, i) => people.setColorAt(i, COATS[i % COATS.length]));
  people.castShadow = true; people.frustumCulled = false; people.visible = false; scene.add(people);
  const torches = halos(walkers.map(() => new Vector3()), 1.1, new Color('#fff1d6'));
  const beams = halos(walkers.map(() => new Vector3()), 2.6, new Color('#fff1d6')); // ficklampans ljus på marken framför
  let peopleK = 0;

  const momentOf = id => { const m = PLACES.find(q => q.id === id)?.moment; return m && { ...m, ...m[batt ? 'med' : 'utan'] }; };
  function renderMoment() {
    const id = current >= 0 ? zones[current].id : null, m = momentOf(id), el = $('moment');
    el.hidden = !m;
    if (!m) { mom.id = null; return; }
    if (mom.id !== id || mom.on !== blackout || mom.batt !== batt) Object.assign(mom, { id, on: blackout, batt, t0: 0, n: 0, shown: '' });
    el.classList.toggle('idle', !blackout);
    $('moment-title').textContent = m.title;
    $('moment-bar').hidden = !(blackout && id === 'sjukhus');
    const ctrl = $('moment-ctrl'); ctrl.textContent = '';
    const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; ctrl.append(b); return b; };
    if (!blackout) { $('moment-text').textContent = m.hint; btn('Starta strömavbrott', () => $('blackout').click()); return; }
    // Panelen är dold medan kortet är öppet, så kortet får samma växel.
    ['Utan batterier', 'Med batterier'].forEach((label, i) => btn(label, () => batt !== !!i && setBatt(!!i)).setAttribute('aria-pressed', batt === !!i));
    if (id === 'sjukhus') { const b = btn(m.again, () => { mom.t0 = performance.now(); mom.shown = ''; }); b.hidden = true; mom.again = b; }
    mom.shown = '';
  }
  function updateMoment(now, dt) {
    const id = blackout && current >= 0 ? zones[current].id : null, live = id && ready && (!batt || battK > 0.5), m = live && momentOf(id);
    if (live && !mom.t0) mom.t0 = now;
    const t = live ? (now - mom.t0) / 1000 : 0;
    let text = '';
    if (m && id === 'sjukhus') {
      const left = reduceMotion ? 0 : Math.max(0, GAP - t);
      text = left > 0 ? m.wait.replace('{s}', Math.ceil(left)) : m.run;
      $('moment-bar').style.setProperty('--k', 1 - left / GAP); mom.again.hidden = left > 0 || reduceMotion;
    }
    if (m && m.text) text = m.text;
    if (m && id === 'skola' && batt) text += ' ' + (mom.n ? m.count.replace('{n}', mom.n) : m.none);
    if (m && text !== mom.shown) { mom.shown = text; $('moment-text').textContent = text; }

    // Rök ur sjukhusets avgasrör när aggregatet gått igång, och ur basens aggregat i jämförelsen.
    const gen = id === 'militarbas' && !batt;
    const smoke = reduceMotion ? null : id === 'sjukhus' && live && t >= GAP ? stacks.sjukhus : gen && live ? stacks.militarbas : null;
    genSet.visible = gen;
    if ((!!smoke || gen) !== mom.hum) sound.hum(mom.hum = !!smoke || gen);
    if (smoke) for (puffAcc += dt * 11; puffAcc >= 1; puffAcc--) {
      const q = puff.find(q => q.age >= 5);
      if (q) Object.assign(q, { age: 0, dx: (Math.random() - 0.5) * 0.25, dz: (Math.random() - 0.5) * 0.25, tint: Math.random() * 0.25 - 0.1, ph: Math.random() * 6 }).from.copy(smoke);
    }
    puff.forEach((q, i) => {
      q.age += dt;
      const k = q.age / 5, s = k < 1 ? (0.14 + q.age * 0.36) * (1 - k * k * k) : 0, sway = Math.sin(q.age * 1.7 + q.ph) * 0.12 * q.age;
      dummy.position.set(q.from.x + q.dx + q.age * 0.75 + sway, q.from.y + q.age * (1.1 - q.age * 0.09), q.from.z + q.dz - q.age * 0.3 + sway * 0.5);
      dummy.rotation.set(q.age, q.age * 0.7, 0); dummy.scale.set(s, s * 0.8, s); dummy.updateMatrix(); puffs.setMatrixAt(i, dummy.matrix);
      puffs.setColorAt(i, puffCol.lerpColors(SOOT, ASH, Math.min(1, k * 1.6 + q.tint)));
    });
    puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
    noise.forEach(r => {
      const ph = (now / 1600 + r.userData.ph) % 1;
      r.visible = gen && live && !reduceMotion; r.scale.setScalar(1.2 + ph * 7); r.material.opacity = (1 - ph) ** 1.5 * 0.5;
    });

    // Grannarna går till skolan, försvinner in genom dörren och räknas.
    peopleK += ((id === 'skola' && live && batt ? 1 : 0) - peopleK) * (1 - Math.exp(-dt * 4));
    people.visible = torches.visible = beams.visible = peopleK > 0.01;
    torches.material.opacity = peopleK; beams.material.opacity = peopleK * 0.3;
    if (!people.visible) return;
    const tp = torches.geometry.attributes.position, bp = beams.geometry.attributes.position;
    walkers.forEach((w, i) => {
      if (reduceMotion) w.d = w.len * (0.3 + 0.6 * ((i * 0.37) % 1));
      else if ((w.d += dt * w.v) > w.len) { w.d = -2 - Math.random() * 6; mom.n++; }
      const k = Math.max(0, w.d) / w.len, x = lerp(w.from.x, door.x, k), z = lerp(w.from.z, door.z, k), on = w.d > 0;
      const rr = Math.hypot(x - SK[0], z - SK[1]), y = rr < 9.2 ? LIFT + 0.22 : rr < 9.95 ? 0.2 : 0.02, hx = door.x - w.from.x, hz = door.z - w.from.z, L = Math.hypot(hx, hz);
      const s = on ? peopleK * Math.min(1, (w.len - w.d) / 0.6) : 0, bob = reduceMotion ? 0 : Math.abs(Math.sin(w.d * 6 + w.ph)) * 0.05;
      dummy.position.set(x, y + bob, z); dummy.rotation.set(0, Math.atan2(hx, hz), 0); dummy.scale.setScalar(s); dummy.updateMatrix(); people.setMatrixAt(i, dummy.matrix);
      tp.setXYZ(i, x + hx / L * 0.36, s > 0.05 ? y + 0.6 : -99, z + hz / L * 0.36);
      bp.setXYZ(i, x + hx / L * 1.3, s > 0.05 ? y + 0.06 : -99, z + hz / L * 1.3);
    });
    people.instanceMatrix.needsUpdate = tp.needsUpdate = bp.needsUpdate = true;
  }

  // ---------- Vrid ----------
  const turn = $('turn');
  turn.oninput = () => {
    fly = null; lastTouch = performance.now();
    const off = camera.position.clone().sub(controls.target); sph.setFromVector3(off);
    sph.theta = MathUtils.degToRad(+turn.value);
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
  };

  // ---------- Loop ----------
  const pinW = []; // etiketternas bredd, mäts om när fönstret ändras
  addEventListener('resize', () => {
    pinW.length = 0;
    frame();
    measureRoom(); shownRoom = -1;
    if (current >= 0) { const v = placeView(zones[current]); flyTo(v.pos, v.target, 0); }
    else if (!fly) { camera.position.copy(overview.pos); controls.target.copy(overview.target); }
  });
  // Skärpedjup: den färdiga bilden kopieras och suddas efter avstånd. Fjärran är alltid en aning mjuk; framme vid en plats
  // är bara platsen skarp. Görs efter tonmappningen, så himmel, fönster och glorior behåller sina färger.
  // ponytail: avståndet räknas mot markplanet i stället för mot en djupbild, så det som sticker upp får markens oskärpa bakom sig.
  // Marginalen på 12 enheter räcker för husen på platsen; byt till djuptextur om högre modeller kommer.
  const dofSize = new THREE.Vector2();
  let noDof = params.has('nodof') || RENDER !== null, slow = 0; // ?nodof stänger av, för jämförelse
  let dofTex = null, dofK = 0;
  const dof = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tex: { value: null }, res: { value: dofSize }, pInv: { value: camera.projectionMatrixInverse }, camW: { value: camera.matrixWorld }, focus: { value: 0 }, zone: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tex; uniform vec2 res; uniform mat4 pInv, camW; uniform float focus, zone, k; varying vec2 vUv;
      void main(){
        vec4 v = pInv * vec4(vUv * 2. - 1., 1., 1.);
        vec3 d = normalize(v.xyz / v.w), w = mat3(camW) * d;
        float dz = (w.y < -.001 ? min(camW[3].y / -w.y * -d.z, 2000.) : 2000.) - focus; // där blicken träffar marken, mot skärpeplanet
        float c = max(k * max(smoothstep(zone, zone + 40., -dz), smoothstep(zone + 12., zone + 70., dz)), .3 * smoothstep(zone + 20., zone + 160., dz));
        float r = c * min(res.x, res.y) * .0075; // mot kortsidan, så att stående skärmar inte blir suddigare
        vec3 col = texture2D(tex, vUv).rgb;
        if (r > .5) {
          for (int i = 1; i < 16; i++) { float a = float(i) * 2.39996; col += texture2D(tex, vUv + vec2(cos(a), sin(a)) * sqrt(float(i) / 15.) * r / res).rgb; }
          col /= 16.;
        }
        gl_FragColor = vec4(col, 1.);
      }`,
  }));
  dof.frustumCulled = false;
  function blur() {
    const at = current >= 0 && !fly;
    dofK += ((at ? 1 : 0) - dofK) * (reduceMotion ? 1 : at ? 0.045 : 0.15);
    const u = dof.material.uniforms, { x, y } = renderer.getDrawingBufferSize(dofSize);
    if (!dofTex || dofTex.image.width !== x || dofTex.image.height !== y) {
      dofTex?.dispose(); u.tex.value = dofTex = new THREE.FramebufferTexture(x, y); dofTex.minFilter = dofTex.magFilter = THREE.LinearFilter;
    }
    u.focus.value = -tmp.copy(controls.target).applyMatrix4(camera.matrixWorldInverse).z;
    u.zone.value = lerp(45, 12, dofK); u.k.value = dofK; // översikten: hela staden skarp; platsen: dess radie + 2
    renderer.copyFramebufferToTexture(dofTex);
    renderer.render(dof, camera);
  }
  let last = performance.now(), idleK = 0, calm = 1, ct = 9, bobPrev = 0;
  const ringCol = new Color();
  function tick() {
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (fly) {
      const k = Math.min(1, (now - fly.t0) / fly.ms), e = k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
      const { a, b } = fly;
      controls.target.lerpVectors(fly.from, fly.to, e);
      sph.set(lerp(a.radius, b.radius, e), Math.max(Math.min(0.35, a.phi), lerp(a.phi, b.phi, e) - Math.sin(Math.PI * e) * 0.12), lerp(a.theta, b.theta, e));
      camera.position.copy(controls.target).add(tmp.setFromSpherical(sph));
      if (k === 1) { const done = fly.done; fly = null; done?.(); }
    }
    pulseRings(now);
    // Tomgång: långsam pendling runt målet och en andning upp och ner. Lugnar sig vid hover.
    const idle = !reduceMotion && !fly && now - lastTouch > 2500;
    idleK += ((idle ? 1 : 0) - idleK) * (idle ? 0.012 : 0.2);
    calm += ((hovered >= 0 ? 0 : 1) - calm) * 0.05;
    ct += dt * calm;
    controls.autoRotate = idleK > 0.001;
    controls.autoRotateSpeed = (current >= 0 ? 0.22 : 0.46) * Math.sin(ct * 0.09) * idleK * calm;
    const bob = reduceMotion ? 0 : Math.sin(ct * 0.32) * (current >= 0 ? 0.2 : 0.6) * idleK;
    if (!fly) camera.position.y += bob - bobPrev;
    bobPrev = bob;
    controls.update(dt);
    if (document.activeElement !== turn) {
      const deg = Math.round(MathUtils.radToDeg(controls.getAzimuthalAngle()));
      turn.value = deg; turn.setAttribute('aria-valuetext', `${deg} grader`);
    }
    if (!reduceMotion) { glowT.value += dt; waterT.value += dt; lifeT += dt; clouds.rotation.y = lifeT * 0.02; drive(dt * (1 - 0.4 * nightK)); if (nightK < 0.5) flap(lifeT); anims.forEach(a => a.fn(lifeT)); }
    updateMood(now, dt); updateMoment(now, dt);

    const rp = Math.min(1, (glowT.value % 7) / 4), hold = battK * 0.3;
    glows.forEach((g, i) => {
      g.amt += ((i === hovered ? 1 : i === current ? 0.3 : hold) - g.amt) * (1 - Math.exp(-dt * 5));
      g.curtain.visible = g.ripple.visible = g.amt > 0.002;
      g.curtain.material.uniforms.amt.value = g.amt;
      g.curtain.scale.y = reduceMotion ? 1 : 0.3 + 0.7 * g.amt;
      g.ripple.scale.setScalar(1 + 0.45 * rp);
      g.ripple.material.opacity = (1 - rp) * Math.max(0, g.amt - hold);
      ringMesh.setColorAt(i, ringCol.lerpColors(ORANGE, C.ring, Math.min(1, g.amt * 1.4 + flash)));
    });
    ringMesh.instanceColor.needsUpdate = true;

    zones.forEach((z, i) => {
      tmp.set(z.pos.x, LAYOUT[z.id].pinY, z.pos.z).project(camera);
      const off = tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1;
      pins[i].classList.toggle('off', off);
      const half = (pinW[i] ||= pins[i].offsetWidth) / 2 + 8; // etiketten hålls innanför skärmkanten
      const px = MathUtils.clamp((tmp.x * 0.5 + 0.5) * innerWidth, half, innerWidth - half);
      pins[i].style.transform = `translate(${px.toFixed(1)}px, ${((-tmp.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    });
    if (hubPin) { // över mittbatteriet; borta när batterierna är gömda
      tmp.set(0, 11, 0).project(camera);
      hubPin.classList.toggle('off', !battGroup.visible || tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1);
      hubPin.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-tmp.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    }
    renderer.render(scene, iso ?? camera);
    // Orkar inte datorn 25 bilder i sekunden under en dryg sekund stängs oskärpan av för gott: den är den enda delen som kan undvaras.
    if (!noDof) { slow += ((dt > 0.04 ? 1 : 0) - slow) * 0.02; if (slow > 0.7) noDof = true; else blur(); }
  }
  // Pausa när fliken är dold.
  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    renderer.setAnimationLoop(hidden ? null : tick);
    if (!hidden) last = performance.now();
    sound.suspend(hidden);
  });

  // ---------- Stillbild (?render=<plats>|hero|<modell>) ----------
  // En plats eller ett föremål isometriskt, eller hela staden som herobild, utan gränssnitt. Parametrarna står i README.md.
  let iso = null;
  if (RENDER !== null) {
    const lage = params.get('lage') ?? (RENDER === 'hero' ? 'natt' : 'dag'), bg = params.get('bg') ?? 'none', hex = /^#?[0-9a-f]{6}$/i.test(bg) ? '#' + bg.replace('#', '') : null;
    const W = +(params.get('w') ?? (RENDER === 'hero' ? 3840 : 2400)), bare = params.get('platta') === 'nej';
    day = lage === 'dag'; nightK = day ? 0 : 1;
    if (lage === 'avbrott') $('blackout').click();
    pulse.layers.set(1); glows.forEach(g => { g.curtain.layers.set(1); g.ripple.layers.set(1); }); // pulsringar och hovermarkering är gränssnitt
    renderer.setPixelRatio(1);
    let name;
    if (RENDER === 'hero') { // hela staden i natten: samlad till höger, lugn mörk yta till vänster. Stående (h > w): staden nertill, himmel upptill
      const H = +(params.get('h') ?? Math.round(W * 9 / 16));
      const tall = H > W, clear = tall ? -9 : -0.1; // vänster om clear (−1…1 i bild) är textytan
      const minimal = params.get('stil') === 'minimal';
      const FOV = minimal ? (tall ? 30 : 17) : tall ? 34 : 20, look = new Vector3(0, 4, 0);
      const AZ = (minimal ? (tall ? -45 : 120) : 108);
      iso = new THREE.PerspectiveCamera(FOV, W / H, 30, 1500);
      iso.position.setFromSphericalCoords(tall ? (minimal ? 232 : 256) : 230, minimal ? 1.27 : 1.38, MathUtils.degToRad(AZ)).add(look); iso.lookAt(look);
      iso.setViewOffset(W, H, -W * (tall ? 0 : (minimal ? 0.195 : 0.18)), -H * (tall ? (minimal ? 0.25 : 0.31) : (minimal ? 0.1 : 0.22)), W, H);
      iso.updateMatrixWorld();
      // &stil=minimal: bara platserna, mittbatteriet och plan mark.
      if (minimal) {
        const keepAt = (x, z) => Math.hypot(x, z) < 5.6 || zones.some(z0 => Math.hypot(x - z0.pos.x, z - z0.pos.z) < 9.3);
        const strips = [M.road, M.kerb, M.water, M.bank, mist], wp = new Vector3(), mi = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), ball = new THREE.Sphere();
        const drop = [P.trunk, P.cone, P.blob, P.stone, P.post, P.bulb].map(p => p.mesh);
        scene.updateMatrixWorld(true);
        world.children.filter(g => { let hit = false; g.traverse(o => { hit ||= o.material && o.material === M.grass; }); return hit; }).forEach(g => g.traverse(o => o.layers.set(1))); // rondellens buskar och refuger
        const tg = terrain.geometry.attributes; // marken blir helt plan och enfärgad
        for (let i = 0; i < tg.position.count; i++) { tg.position.setY(i, -0.02); tg.normal.setXYZ(i, 0, 1, 0); tg.color.setXYZ(i, 0.8, 0.76, 0.74); }
        for (const o of [rondell, boxes, lenses, heads, signalHalos, gridHalos, farmHalos, ...beaconHalos]) o.layers.set(1);
        scene.traverse(o => {
          if (o.isInstancedMesh) {
            for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); wp.setFromMatrixPosition(mi); if (!keepAt(wp.x, wp.z) || (drop.includes(o) && Math.hypot(wp.x, wp.z) < 5.6)) o.setMatrixAt(i, none); }
            o.instanceMatrix.needsUpdate = true;
          } else if (o.isMesh && o !== terrain && o !== sky) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
            if (strips.includes(o.material) || !keepAt(ball.center.x, ball.center.z)) o.layers.set(1);
          }
        });
        sky.material.fragmentShader = sky.material.fragmentShader.replace('step(.975, s)', '0.'); // inga stjärnor
        // Ljuslinjer på marken från mittbatteriet till varje plats: en tunn kärna och ett mjukt sken.
        for (const z0 of zones) {
          const L = z0.pos.length() - 4.6 - 9.2, dir = z0.pos.clone().normalize(), mid = dir.clone().multiplyScalar(4.6 + L / 2);
          for (const [w, a, y] of [[0.2, 1, 0.32], [3.2, 0.3, 0.3]]) {
            const line = new THREE.Mesh(new THREE.PlaneGeometry(L, w).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
              transparent: true, depthWrite: false,
              vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
              fragmentShader: `varying vec2 u; void main(){ float e = ${w < 1 ? '1.' : 'pow(1. - abs(u.y * 2. - 1.), 2.)'}; gl_FragColor = vec4(.992, .573, .082, e * ${a.toFixed(2)}); }`,
            }));
            line.position.copy(mid).setY(y); line.rotation.y = -Math.atan2(dir.z, dir.x); scene.add(line);
          }
        }
      }
      // Träd: borta mellan kameran och staden och över textytan. Varje kon och krona följer sin stam.
      const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), at = (p, i) => { p.mesh.getMatrixAt(i, m4); return new Vector3().setFromMatrixPosition(m4); };
      const eye = iso.position.clone().setY(0).sub(look.clone().setY(0)).normalize();
      const trunks = P.trunk.items.map((_, i) => at(P.trunk, i)), gone = trunks.map(t => {
        const n = t.clone().project(iso), near = t.x * eye.x + t.z * eye.z;
        return near > 40 || n.x < clear;
      });
      for (const p of [P.cone, P.blob, P.trunk]) {
        for (let i = 0; i < p.items.length; i++) {
          const t = at(p, i); let best = Infinity, k = 0;
          trunks.forEach((u, j) => { const d = (u.x - t.x) ** 2 + (u.z - t.z) ** 2; if (d < best) { best = d; k = j; } });
          if (gone[k]) p.mesh.setMatrixAt(i, zero);
        }
        p.mesh.instanceMatrix.needsUpdate = true;
      }
      // Gårdar och stenblock i textytan göms också (även snickerierna ur stadshus.glb, därför hela scenen).
      const keep = ['road', 'kerb', 'cloud', 'cone', 'blob', 'trunk'].map(k => P[k].mesh);
      scene.traverse(o => {
        if (!o.isInstancedMesh || keep.includes(o)) return;
        for (let i = 0; i < o.count; i++) {
          const t = at({ mesh: o }, i);
          if ((Math.hypot(t.x, t.z) > TOWN || o === P.stone.mesh) && t.project(iso).x < clear) o.setMatrixAt(i, zero);
        }
        o.instanceMatrix.needsUpdate = true;
      });
      farms.forEach((t, i) => { if (t.clone().project(iso).x < clear) farmHalos.geometry.attributes.position.setY(i, -999); });
      hub.rotation.y += MathUtils.degToRad(AZ - 46); // blixten på mittbatteriet mot kameran
      // Ett svagt varmt sken över marken under hela staden.
      const dome = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: !day, map: haloTex, color: '#ff9a45', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      dome.position.y = 0.16; scene.add(dome);
      // Skenet: en mjuk varm prick framför varje fönster som vetter mot kameran, flyttad mot kameran så att väggen inte skär av den.
      const panes = [], sites = [], toCam = new Vector3();
      const pane = (list, c, n) => { toCam.copy(iso.position).sub(c).normalize(); if (c.y > 0.1 && n.dot(toCam) > 0.05) list.push(c.addScaledVector(toCam, 1.4)); };
      if (lage === 'natt') P.winG.items.forEach((_, i) => { const t = at(P.winG, i); pane(panes, t, new Vector3(0, 0, 1).transformDirection(m4)); });
      scene.updateMatrixWorld(true);
      world.traverse(o => { // platsernas modeller: en prick per fönsterruta, som är två trianglar
        if (!o.isMesh || o.isInstancedMesh || o.layers.mask !== 1 || !(o.material === M.winB || (o.material === M.winG && lage === 'natt'))) return;
        const g = o.geometry, ix = g.index, pos = g.attributes.position, tri = new THREE.Triangle(), seen = [];
        for (let i = 0; i < (ix?.count ?? pos.count); i += 3) {
          [tri.a, tri.b, tri.c].forEach((u, k) => u.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld));
          const c = tri.getMidpoint(new Vector3());
          if (!seen.some(u => u.distanceTo(c) < 0.6)) { seen.push(c.clone()); pane(sites, c, tri.getNormal(new Vector3())); }
        }
      });
      for (const [list, size, k] of [[panes, 2.8, 0.26], [sites, 2.6, 0.15]]) { const h = halos(list, size, new Color('#ff8426')); h.visible = !day; h.material.opacity = k; }
      scene.traverse(o => { if (o.isPoints) o.material.size *= Math.tan(MathUtils.degToRad(16)) / Math.tan(MathUtils.degToRad(FOV / 2)); });
      // Skarpare skuggor: skuggkameran krymper till staden.
      Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(8192, 8192);
      if (!day) { M.ground.color.setScalar(minimal ? 0.4 : 0.27); M.bank.color.multiplyScalar(0.6); M.water.roughness = 0.55; }
      // Himlen: kameran ser bara den nedersta biten, så mörkret och stjärnorna börjar redan vid horisonten. Stjärnorna är fler och mindre.
      sky.material.fragmentShader = sky.material.fragmentShader.replace('smoothstep(.12, .6, y)', tall ? 'smoothstep(-.02, .5, y)' : 'smoothstep(-.012, .085, y)').replaceAll('dir * 120.', 'dir * 420.').replace('(s - .97)', '(s - .955)').replace('step(.975, s) * smoothstep(.02, .25, y)', `step(.96, s) * smoothstep(.0, ${tall ? '.3' : '.05'}, y) * ${tall ? '.9' : '1.5'}`)
        .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;'); // brus mot ränder i övergången
      M.ground.dithering = true;
      // updateMood sätter nattens värden varje bild; heron justerar dem strax innan bilden ritas.
      if (!day) scene.onBeforeRender = () => {
        rimK.value = minimal ? 0.1 : 0.26; hemi.intensity = 0.75; mist.uniforms.a.value = 0.2;
        ['#06171f', '#103a4c', '#103a4c', '#020b12'].forEach((c, i) => sky.material.uniforms['abcd'[i]].value.set(c));
        scene.fog.color.set('#103a4c'); scene.fog.near = 200; scene.fog.far = 620;
        M.glow.uniforms.k.value = 0.9; P.glow.mesh.visible = true;
        for (const [h, o] of [[battHalos, 0.9], [pools, 0.25], [hubHalo, 0.55], [stageHalos, 0.8]]) { h.visible = true; h.material.opacity = o; }
      };
      // Kanterna tonar mot startsidans bakgrund (#0F3E51), så att bilden smälter ihop med sidan och vit text går att läsa. &ton=nej: utan.
      const ton = !day && params.get('ton') !== 'nej';
      if (ton) {
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
          transparent: true, depthTest: false, depthWrite: false,
          vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader: `varying vec2 u; void main(){
            float k = smoothstep(0., ${minimal ? '.1' : tall ? '.12' : '.17'}, u.y) * ${tall ? 'smoothstep(1., .55, u.y)' : 'smoothstep(.04, .5, u.x) * smoothstep(1., .86, u.y)'};
            float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
            gl_FragColor = vec4(vec3(15., 62., 81.) / 255., clamp(1. - k + n * .012 * step(.001, k), 0., 1.)); }`,
        }));
        edge.frustumCulled = false; edge.renderOrder = 999; scene.add(edge);
      }
      renderer.setSize(W, H, false);
      name = `hero-${minimal ? 'minimal-' : ''}${lage}-${W}x${H}${day || ton ? '' : '-utan-toning'}`;
    } else {
      const z = ITEM ? null : zones.find(q => q.id === RENDER) ?? zones[0], c = z ? z.pos : new Vector3(400, 0, 400), R = z ? 10 : 3;
      renderer.setClearColor(hex ?? 0, hex ? 1 : 0);
      sky.layers.set(1); // himlen är gjord för perspektiv
      scene.traverse(o => o.isPoints && o.layers.set(1)); // ponytail: gloriorna är storleksatta för perspektiv och blir jättar i ortografisk vy; skala om dem om nattbilderna behöver dem
      if (ITEM || bg !== 'stad') { // bara motivet: allt längre än plattan från mitten göms
        const far = (x, zz) => Math.hypot(x - c.x, zz - c.z) > R, m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), s = new THREE.Sphere();
        // Militärbasen är plottrigast: stängsel, fordon och smådelar göms, kvar står hangarerna, ledningscentralen, radarn och träden.
        const CLUTTER = /\b(fence|gateposts|barrier|booth|sandbags|crates|tanks|trucks|apron_lines|road|path|antenna|dish|vents|flagpole)/;
        if (z?.id === 'militarbas') anims.forEach(a => { if (a.owner === z.id && a.obj.position.y < 7) a.obj.visible = false; }); // allt rörligt utom radarn
        scene.updateMatrixWorld(true);
        if (z?.id === 'militarbas') scene.traverse(o => { // vaktkurens bottenplatta sitter ihop med husens socklar: ta bort just de trianglarna
          if (!o.isMesh || o.isInstancedMesh || !/base_plinth/.test(`${o.name} ${o.parent?.name}`) || !o.geometry.index) return;
          const ix = [...o.geometry.index.array], pos = o.geometry.attributes.position, keep = [];
          for (let i = 0; i < ix.length; i += 3) {
            tmp.fromBufferAttribute(pos, ix[i]).applyMatrix4(o.matrixWorld);
            if (Math.hypot(tmp.x - c.x - 6.2, tmp.z - c.z - 2.85) > 0.7) keep.push(ix[i], ix[i + 1], ix[i + 2]);
          }
          o.geometry.setIndex(keep);
        });
        scene.traverse(o => {
          if (o.isInstancedMesh) {
            const ground = o === P.ao.mesh || o === P.glow.mesh; // skugg- och ljuskorten på marken runt sockeln blir ringar mot genomskinligt
            const stage = bare && [P.stage, P.stageEdge, P.ring].some(p => p.mesh === o);
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, m4); const [x, y, zz] = [12, 13, 14].map(k => m4.elements[k]), rim = Math.abs(Math.hypot(x - c.x, zz - c.z) - 8.75) < 0.05;
              if (far(x, zz) || (ground && y < LIFT) || (params.get('sken') === 'nej' && o === P.glow.mesh && Math.hypot(x - c.x, zz - c.z) < 0.01) || stage || o === P.siteBulb.mesh || (o === P.post.mesh && rim)) o.setMatrixAt(i, zero); // lyktringen: renare utan
            }
            o.instanceMatrix.needsUpdate = true;
          } else if (o.isMesh || o.isLine) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
            if (far(s.center.x, s.center.z) || s.radius > 30 || (z?.id === 'militarbas' && CLUTTER.test(`${o.name} ${o.parent?.name}`))) o.layers.set(1);
          }
        });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.14 }));
        floor.position.set(c.x, z && bare ? LIFT + 0.22 : 0.001, c.z); floor.receiveShadow = true; scene.add(floor); // skuggan som faller utanför plattan
      }
      // Solen följer med till motivet, högre än i staden så att skuggan ryms i bilden, och skuggkameran krymper så att skuggorna blir skarpa.
      const SUN = new Vector3(-30, 68, 14), S = z ? 20 : 4;
      sun.target.position.copy(c); scene.add(sun.target); sun.position.copy(c).add(SUN);
      Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S }); sun.shadow.camera.updateProjectionMatrix();
      if (ITEM) { sun.shadow.normalBias = 0.005; Object.assign(sun.shadow.camera, { near: 70, far: 82 }); sun.shadow.camera.updateProjectionMatrix(); } // bias räknas på djupet: kort djup, annars glipar skuggan vid marken
      const el = MathUtils.degToRad(+(params.get('vinkel') ?? 35.264)), az = MathUtils.degToRad(+(params.get('vrid') ?? 45));
      const look = new Vector3(c.x, z ? 6 : 1, c.z);
      iso = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
      iso.position.setFromSphericalCoords(60, Math.PI / 2 - el, az).add(look); iso.lookAt(look); iso.updateMatrixWorld();
      // Utsnittet. Platser: plattan och en smalare ring i höjd 18, lika för alla så att de blir en serie. Föremål: boxen och dess skugga, kvadratiskt.
      const edge = [];
      if (z) for (let a = 0; a < Math.PI * 2; a += Math.PI / 32) for (const [y, r] of [[0, 11.5], [18, 8]]) edge.push([c.x + Math.cos(a + Math.PI / 4 - az) * r, y, c.z + Math.sin(a + Math.PI / 4 - az) * r]); // ringen följer vrid, så att utsnittet står still i en bildserie
      else {
        const q = new THREE.Box3().setFromObject(item);
        for (const x of [q.min.x, q.max.x]) for (const zz of [q.min.z, q.max.z]) edge.push([x, 0, zz], [x, q.max.y, zz], [x - SUN.x / SUN.y * q.max.y, 0, zz - SUN.z / SUN.y * q.max.y]);
      }
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of edge) { tmp.set(...p).applyMatrix4(iso.matrixWorldInverse); x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); }
      if (ITEM) { const d = (x1 - x0 - y1 + y0) / 2; if (d > 0) { y0 -= d; y1 += d; } else { x0 += d; x1 -= d; } }
      const pad = +(params.get('luft') ?? (z ? 0.06 : 0.1)) * (x1 - x0);
      Object.assign(iso, { left: x0 - pad, right: x1 + pad, top: y1 + pad, bottom: y0 - pad }); iso.updateProjectionMatrix();
      renderer.setSize(W, Math.round(W * (y1 - y0 + 2 * pad) / (x1 - x0 + 2 * pad)), false);
      name = `${ITEM ? ITEM.split('/').pop() : z.id}${bare && z ? '-fri' : ''}-${lage}-${hex ? hex.slice(1) : bg}${params.has('vrid') ? `-v${params.get('vrid')}` : ''}`;
    }
    name += '.png';
    document.body.classList.add('render');
    document.head.insertAdjacentHTML('beforeend', `<style>
      body.render > :not(canvas, #save) { display: none !important; }
      body.render { display: grid; place-items: center; min-height: 100vh; margin: 0; background: #8a8a8a; }
      body.render canvas { position: static; width: auto !important; height: auto !important; max-width: 96vw; max-height: 96vh; cursor: default;
        background: repeating-conic-gradient(#e4e4e4 0 25%, #fff 0 50%) 0 0 / 24px 24px; } /* rutor = genomskinligt */
      #save { position: fixed; top: 12px; left: 12px; font: 600 14px system-ui; padding: 8px 14px; border-radius: 99px; border: 0; background: #fff; cursor: pointer; }
    </style>`);
    const save = Object.assign(document.createElement('button'), { id: 'save', type: 'button', textContent: 'Spara PNG' });
    save.onclick = () => { renderer.render(scene, iso); renderer.domElement.toBlob(b => Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name }).click()); };
    document.body.append(save);
    // &modell: samma motiv som en 3D-modell till korten i webb/ (render/kort.py, webb/snurra.js). Allt synligt slås ihop till en geometri.
    // Filen: längden på huvudet, huvudet (JSON), sedan läge (int16 × 3, SKALA steg per enhet), normal (int8 × 4), färg (uint16 × 4, linjär) och index (uint32).
    // Färgens fjärde tal är kantljuset från tweak('rim') delat med 1,5 × 0,5, och 1 = lyser av sig själv (fönster, batteriets ring).
    if (params.has('modell') && RENDER !== 'hero') setTimeout(() => { // efter några bilder, som &spara
      const z = zones.find(q => q.id === RENDER), c = new Vector3(z.pos.x, LIFT + 0.22, z.pos.z), SKALA = 1600, R = 10;
      const pos = [], nor = [], col = [], idx = [], seen = new Map(), cards = [], m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new Vector3(), n = new Vector3(), k = new Color(), ci = new Color();
      scene.updateMatrixWorld(true);
      scene.traverseVisible(o => {
        if (!o.isMesh || !o.layers.test(iso.layers) || o.material.isShadowMaterial) return;
        const kort = o.material === M.ao ? 'ao' : o.material === M.glow ? 'glow' : null, lyser = o.material.isMeshBasicMaterial || o.material === chargeMat;
        if (!kort && !lyser && !o.material.isMeshStandardMaterial) return;
        const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, ix = g.index?.array, rim = { [M.roofInk.uuid]: 1.5, [M.roof.uuid]: 1.2, [M.tree.uuid]: 0.5, [M.blob.uuid]: 0.5 }[o.material.uuid] ?? 0;
        for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
          m4.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); }
          if (Math.abs(m4.determinant()) < 1e-12 || (o.isInstancedMesh && Math.hypot(m4.elements[12] - c.x, m4.elements[14] - c.z) > R)) continue; // övriga långt bort ligger redan i ett annat lager
          o.instanceColor ? o.getColorAt(i, ci) : ci.set(1, 1, 1);
          if (kort) { m4.elements[12] -= c.x; m4.elements[13] -= c.y; m4.elements[14] -= c.z; cards.push({ kort, m: m4.elements.map(e => +e.toFixed(4)), i: ci.toArray().map(e => +e.toFixed(3)) }); continue; }
          n3.getNormalMatrix(m4); const flip = m4.determinant() < 0;
          const vert = j => {
            v.fromBufferAttribute(gp, j).applyMatrix4(m4).sub(c); n.fromBufferAttribute(gn, j).applyMatrix3(n3).normalize();
            k.copy(o.material === chargeMat ? ORANGE : o.material.color).multiply(ci); if (g.attributes.color && o.material.vertexColors) k.multiply(new Color().fromBufferAttribute(g.attributes.color, j));
            const row = [...v.toArray().map(e => Math.round(e * SKALA)), ...n.toArray().map(e => Math.round(e * 127)), ...k.toArray().map(e => Math.round(Math.min(1, e) * 65535)), lyser ? 65535 : Math.round(rim / 3 * 65535)], key = row.join();
            if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(...row.slice(0, 3)); nor.push(...row.slice(3, 6), 0); col.push(...row.slice(6)); }
            return seen.get(key);
          };
          for (let j = 0, N = ix?.length ?? gp.count; j < N; j += 3) {
            const t = [0, flip ? 2 : 1, flip ? 1 : 2].map(d => vert(ix ? ix[j + d] : j + d));
            if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) idx.push(...t);
          }
        }
      });
      if (pos.length / 3 % 2) { pos.push(0, 0, 0); nor.push(0, 0, 0, 0); col.push(0, 0, 0, 0); } // jämna fyra byte
      let head = JSON.stringify({ punkter: pos.length / 3, index: idx.length, skala: SKALA, cards }); head += ' '.repeat(-new TextEncoder().encode(head).length & 3);
      const b = new Blob([new Uint32Array([head.length]), head, new Int16Array(pos), new Int8Array(nor), new Uint16Array(col), new Uint32Array(idx)]);
      fetch('/spara', { method: 'POST', headers: { 'x-name': `${z.id}.modell` }, body: b });
    }, 1500);
    // &spara: skicka bilden till render/export.py efter några bilder, när skuggor och lägen har satt sig.
    if (params.has('spara') && !params.has('modell')) setTimeout(() => { renderer.render(scene, iso); renderer.domElement.toBlob(b => fetch('/spara', { method: 'POST', headers: { 'x-name': name }, body: b })); }, 1500);
  }

  // ---------- Intro ----------
  camera.position.copy(overview.pos); controls.target.copy(overview.target);
  renderer.compile(scene, camera);
  tick(); // en första bild, så att etiketterna står rätt innan något visas
  renderer.setAnimationLoop(tick);
  if (params.has('debug')) window.samhallet = { THREE, renderer, scene, camera, controls, MODELS, P, fleet, drive, tick, M };
  const loaderEl = $('loader');
  const finish = () => {
    onSkip = () => {};
    loaderEl.classList.add('done');
    document.body.classList.remove('intro');
    localStorage.setItem('samhallet-intro', '1');
    showHint();
    route();
  };
  if (skipIntro) return finish();
  // Mörk start, högt över staden i natten med släckta ljus. Raderna tonar fram en i taget medan kameran sjunker,
  // ljusen flimrar igång när den landar på översikten, och sedan blir det dag och gränssnittet kommer fram.
  introDark = true; nightK = 1; litAt = Infinity;
  controls.minPolarAngle = 0; controls.maxDistance = Infinity; // annars klipper kontrollerna starten uppifrån
  camera.position.setFromSphericalCoords(ovDist * 2.4, 0.08, Math.PI / 4 - 1.4).add(overview.target);
  loaderEl.classList.add('ready');
  const lines = [...$('intro-lines').children], timers = [], lastLine = lines.length - 1;
  const after = (s, fn) => timers.push(setTimeout(fn, s * 1000));
  const show = (i, on) => lines[i].classList.toggle('show', on);
  const end = () => {
    timers.forEach(clearTimeout);
    introDark = false; litAt = -Infinity;
    controls.minPolarAngle = 0.35; controls.maxDistance = ovDist * 1.5;
    finish();
  };
  flyTo(overview.pos, overview.target, 8000);
  for (let i = 0; i < lastLine; i++) { after(0.6 + i * 2.2, () => show(i, true)); after(2.4 + i * 2.2, () => show(i, false)); }
  after(6.8, () => (litAt = performance.now()));
  after(7.1, () => show(lastLine, true));
  after(8.6, () => { introDark = false; if (day) dawnAt = performance.now(); }); // valt dag: gryningen börjar när kameran har landat
  after(10.4, end); // gränssnittet tonar fram mitt i gryningen
  onSkip = () => { fly = null; camera.position.copy(overview.pos); controls.target.copy(overview.target); if (day) nightK = 0; dawnAt = Infinity; end(); };
}
