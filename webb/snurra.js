// Byggnaden i ett av korten som 3D. Hämtas av index.html först när musen eller tangentbordet är i heron; stillbilden ligger under och är gjord med samma scen (render/kort.py).
// Modellen, färgerna och ljuset kommer från 3D-samhället (main.js, ?modell).
import * as THREE from 'three';

const KANT = { left: -11.27, right: 11.27, top: 6.35, bottom: -10.18 }, HOJD = 5.33, LUTNING = THREE.MathUtils.degToRad(35.264);

async function hamta(url) {
  const svar = await fetch(url);
  if (!svar.ok) throw new Error(url);
  const b = await new Response(svar.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  let o = 4 + n;
  const del = (Typ, antal) => { const d = new Typ(b, o, antal); o += d.byteLength; return d; };
  const g = new THREE.BufferGeometry(), p = h.punkter;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(del(Int16Array, p * 3), v => v / h.skala), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(del(Int8Array, p * 4), 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(del(Uint16Array, p * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(del(Uint32Array, h.index), 1));
  return { g, cards: h.cards };
}

// Mjuka kort på marken: skugga under husen och sken runt batterierna. Samma shader som i main.js.
function mjuka(cards, farg, styrka, blending) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending, uniforms: { c: { value: new THREE.Color(farg) }, k: { value: styrka } },
    vertexShader: `varying vec2 vP, vH; varying vec3 vI;
      void main(){ vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        vP = position.xy * s; vH = s * .5; vI = instanceColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 c; uniform float k; varying vec2 vP, vH; varying vec3 vI;
      void main(){ vec2 q = abs(vP) - (vH - vI.z - vI.x);
        float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - vI.x;
        float a = 1. - clamp(d / vI.z, 0., 1.);
        gl_FragColor = vec4(c, a * a * vI.y * k);
        #include <colorspace_fragment>
      }`,
  });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, cards.length);
  cards.forEach((k, i) => { im.setMatrixAt(i, new THREE.Matrix4().fromArray(k.m)); im.setColorAt(i, new THREE.Color(...k.i)); });
  im.frustumCulled = false;
  return im;
}

// Ger en funktion som ritar byggnaden: varv i grader från stillbildens läge, andning 0–1 för skenet runt batterierna
export async function bygg(duk, url) {
  const { g, cards } = await hamta(url);
  const r = new THREE.WebGLRenderer({ canvas: duk, antialias: true });
  r.setClearColor('#0B3242');
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.1;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; // ljuset följer huset: skuggan räknas en gång

  const scen = new THREE.Scene(), sol = new THREE.DirectionalLight('#8dbcf2', 0.5);
  sol.position.set(-30, 68, 14); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
  Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 40, far: 110 });

  const lera = new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true });
  lera.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <emissivemap_fragment>', 'if (vColor.a < .9) totalEmissiveRadiance += vec3(.13, .3, .4) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * vColor.a * 3.;') // månljus längs takkanterna
      .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\nif (vColor.a > .9) gl_FragColor.rgb = vColor.rgb;'); // fönster och batterier lyser av sig själva
  };
  const hus = new THREE.Mesh(g, lera); hus.castShadow = hus.receiveShadow = true;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.14 })); mark.receiveShadow = true;
  const sken = mjuka(cards.filter(k => k.kort === 'glow'), '#F2600C', 1, THREE.AdditiveBlending);
  scen.add(sol, new THREE.AmbientLight('#e6f4ee', 0.12), new THREE.HemisphereLight('#2b6a8c', '#081c26', 0.36), hus, mark, mjuka(cards.filter(k => k.kort === 'ao'), '#01080c', 0.7, THREE.NormalBlending), sken);

  const kamera = new THREE.OrthographicCamera(KANT.left, KANT.right, KANT.top, KANT.bottom, -100, 200), mitt = new THREE.Vector3(0, HOJD, 0);
  return (varv, andning = 0) => {
    const w = Math.round(duk.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(duk.clientHeight * Math.min(devicePixelRatio, 2));
    if (w && (duk.width !== w || duk.height !== h)) r.setSize(w, h, false);
    sken.material.uniforms.k.value = 1 + andning * 0.6;
    kamera.position.setFromSphericalCoords(60, Math.PI / 2 - LUTNING, THREE.MathUtils.degToRad(45 + varv)).add(mitt); kamera.lookAt(mitt);
    r.render(scen, kamera);
  };
}
