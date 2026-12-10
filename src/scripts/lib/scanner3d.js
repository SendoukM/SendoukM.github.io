// Scène 3D du scanner de compétences (chargée seulement quand la section est visible).
// Modèle : public/assets/3d/anatomie.glb, généré par tools/anatomy/build-anatomy.mjs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODEL_URL = '/assets/3d/anatomie.glb';
const CYAN = new THREE.Color('#22d3ee');
const AMBER = new THREE.Color('#fbbf24');

// Opacité de base de chaque système (hologramme additif)
const BASE = { skin: 0.32, skeleton: 0.5, hands: 0.5, brain: 0.55, eyes: 0.8, heart: 0.75, blood: 0.6, nerves: 1 };
// Cadrage quand un système est sélectionné : distance caméra et angle du corps
const FOCUS = {
  brain: { dist: 1.05, rot: 0.55 },
  eyes: { dist: 0.8, rot: 0.15 },
  heart: { dist: 1.25, rot: 0.35 },
  hands: { dist: 1.15, rot: -0.35 },
  nerves: { dist: 2.9, rot: Math.PI },
  skeleton: { dist: 3.7, rot: 0.45, full: true },
  blood: { dist: 3.7, rot: 0, full: true },
};

const vertexShader = /* glsl */ `
  varying vec3 vNormal; varying vec3 vView; varying float vY;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vY = wp.y;
    vec4 mv = viewMatrix * wp;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uGlow; uniform float uPulse;
  uniform float uTime; uniform float uScanY;
  varying vec3 vNormal; varying vec3 vView; varying float vY;
  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
    float lines = 0.82 + 0.18 * sin(vY * 420.0 - uTime * 3.0);
    float scan = smoothstep(0.035, 0.0, abs(vY - uScanY));
    float a = ((0.06 + fres * 0.85) * lines + scan * 0.7) * uOpacity * (1.0 + uPulse);
    vec3 col = uColor * (0.55 + fres * 1.2 + scan * 1.6) * uGlow;
    gl_FragColor = vec4(col, a);
  }`;

export async function createScanner({ stage, canvasHost, hotspotHost, labels, onProgress, onSelect }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Rendu ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 640 ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  canvasHost.appendChild(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const shared = { uTime: { value: 0 }, uScanY: { value: -10 } };

  // --- Modèle ---
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(MODEL_URL, (e) => { if (e.total) onProgress?.(e.loaded / e.total); });
  const body = new THREE.Group();
  body.add(gltf.scene);
  scene.add(body);
  body.updateMatrixWorld(true);

  const meshes = {};
  let spinePath = null;
  gltf.scene.traverse((o) => {
    if (o.isPoints && (o.name || o.parent?.name) === 'spinePath') { spinePath = o; o.visible = false; return; }
    if (!o.isMesh) return;
    const name = o.name || o.parent?.name;
    o.geometry.computeVertexNormals();
    o.material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: CYAN.clone() },
        uOpacity: { value: BASE[name] ?? 0.5 },
        uGlow: { value: 1 },
        uPulse: { value: 0 },
        ...shared,
      },
      vertexShader, fragmentShader,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    o.userData.group = name;
    meshes[name] = o;
  });
  const height = new THREE.Box3().setFromObject(body).max.y;

  // --- Points d'intérêt (repère du corps, corps de face) ---
  const center = (name) => new THREE.Box3().setFromObject(meshes[name], true).getCenter(new THREE.Vector3());
  const handPoint = (() => { // moyenne des sommets d'une seule main (x > 0)
    const m = meshes.hands, pos = m.geometry.attributes.position, v = new THREE.Vector3(), sum = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      if (v.x > 0) { sum.add(v); n++; }
    }
    return sum.divideScalar(Math.max(n, 1));
  })();
  const anchors = {
    brain: center('brain').add(new THREE.Vector3(0, 0.03, 0)),
    eyes: center('eyes').add(new THREE.Vector3(0, 0, 0.02)),
    heart: center('heart').add(new THREE.Vector3(0, 0, 0.04)),
    nerves: null, // défini après le calcul du tracé de la moelle
    hands: handPoint,
    skeleton: new THREE.Vector3(-0.1, height * 0.29, 0.04), // genou
    blood: new THREE.Vector3(0.09, height * 0.45, 0.07), // artère fémorale
  };
  const DEFAULT_TARGET = new THREE.Vector3(0, height * 0.5, 0);


  // --- Signaux le long de la moelle épinière (système nerveux) ---
  const spine = (() => {
    // centres des vertèbres (préparés par tools/anatomy), précédés du tronc cérébral
    const pos = spinePath.geometry.attributes.position, pts = [];
    for (let i = 0; i < pos.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(spinePath.matrixWorld));
    pts.sort((a, b) => b.y - a.y);
    const brainBox = new THREE.Box3().setFromObject(meshes.brain, true);
    pts.unshift(new THREE.Vector3(pts[0].x, (brainBox.min.y + brainBox.max.y) / 2 - 0.02, pts[0].z + 0.01));
    return new THREE.CatmullRomCurve3(pts);
  })();
  // le court segment de moelle du modèle d'origine est remplacé par le tube ci-dessous
  meshes.nerves.visible = false;

  // La moelle épinière du modèle n'est qu'un fin canal : on la matérialise par un tube lumineux
  const spineTube = new THREE.Mesh(
    new THREE.TubeGeometry(spine, 160, 0.008, 8, false),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: CYAN.clone() }, uOpacity: { value: 0.7 }, uGlow: { value: 1 }, uPulse: { value: 0 }, ...shared },
      vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  spineTube.userData.group = 'nerves';
  body.add(spineTube);

  anchors.nerves = spine.getPointAt(0.3);
  const NERVES_TARGET = spine.getPointAt(0.5).setX(0);

  const PULSES = 14;
  const pulseGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(PULSES * 3), 3));
  const pulseMat = new THREE.PointsMaterial({ color: '#a5f3fc', size: 0.05, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  body.add(new THREE.Points(pulseGeo, pulseMat));

  // --- Points cliquables (HTML, suivent le modèle) ---
  const hotspots = {};
  for (const [group, label] of Object.entries(labels)) {
    if (!anchors[group]) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'scanner-hotspot';
    b.tabIndex = -1; // les onglets du panneau servent déjà au clavier
    b.innerHTML = `<span>${label}</span>`;
    b.addEventListener('click', (e) => { e.stopPropagation(); setSelection(selected === group ? null : group, true); });
    hotspotHost.appendChild(b);
    hotspots[group] = b;
  }

  // --- Sélection ---
  let selected = null;
  const view = { target: DEFAULT_TARGET.clone(), dist: 3.7, rot: 0 };
  const goal = { target: DEFAULT_TARGET.clone(), dist: 3.7 };
  let rotGoal = 0, autoRotate = !reduceMotion, idleUntil = 0;

  function setSelection(group, notify = false) {
    selected = group;
    for (const [name, m] of Object.entries(meshes)) {
      const u = m.material.uniforms;
      const on = name === group || (group === 'nerves' && name === 'brain');
      u.uColor.value.copy(on ? AMBER : CYAN);
      u.uGlow.value = on ? 1.6 : 1;
      u.uOpacity.value = group ? (on ? Math.max(BASE[name], 0.75) : BASE[name] * (name === 'skin' ? 0.6 : 0.25)) : BASE[name];
    }
    const tu = spineTube.material.uniforms, nerveOn = group === 'nerves';
    tu.uColor.value.copy(nerveOn ? AMBER : CYAN);
    tu.uGlow.value = nerveOn ? 1.8 : 1;
    tu.uOpacity.value = group ? (nerveOn ? 1 : 0.2) : 0.7;
    pulseMat.opacity = group === 'nerves' ? 1 : 0.35;
    pulseMat.color.set(group === 'nerves' ? '#fde68a' : '#a5f3fc');
    Object.entries(hotspots).forEach(([g, b]) => b.classList.toggle('is-active', g === group));

    const f = group && FOCUS[group];
    if (f) {
      goal.target.copy(f.full ? DEFAULT_TARGET : group === 'nerves' ? NERVES_TARGET : anchors[group]);
      goal.dist = f.dist;
      // ramène le corps vers l'angle voulu par le chemin le plus court
      const turns = Math.round((body.rotation.y - f.rot) / (Math.PI * 2));
      rotGoal = f.rot + turns * Math.PI * 2;
      autoRotate = false;
    } else {
      goal.target.copy(DEFAULT_TARGET);
      goal.dist = 3.7;
      rotGoal = body.rotation.y;
      autoRotate = !reduceMotion;
    }
    if (notify) onSelect?.(group);
  }

  // --- Interaction : glisser pour pivoter, cliquer sur un organe ---
  const pickables = [...Object.entries(meshes).filter(([n]) => n !== 'skin' && n !== 'nerves').map(([, m]) => m), spineTube];
  const raycaster = new THREE.Raycaster();
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.scanner-hotspot')) return;
    drag = { x: e.clientX, y: e.clientY, rot: rotGoal, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    if (drag.moved) { rotGoal = drag.rot + dx * 0.012; autoRotate = false; idleUntil = performance.now() + 6000; }
  });
  window.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const wasClick = !drag.moved && Math.abs(e.clientY - drag.y) < 6;
    drag = null;
    if (!wasClick || !stage.contains(e.target)) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (hit) setSelection(hit.object.userData.group === selected ? null : hit.object.userData.group, true);
  });

  // --- Taille ---
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // sur écran étroit, on rapproche un peu la caméra (le corps reste entier)
    camera.userData.distScale = w / h < 0.9 ? 0.92 : 1;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // --- Boucle de rendu (en pause quand la section n'est pas visible) ---
  let running = true;
  new IntersectionObserver((en) => { running = en.some((x) => x.isIntersecting); if (running) loop(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && running) loop(); });

  const clock = new THREE.Clock();
  const p = new THREE.Vector3();
  let rafId = 0;
  function loop() {
    cancelAnimationFrame(rafId);
    if (!running || document.hidden) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = (shared.uTime.value += dt);

    if (!autoRotate && !selected && !drag && performance.now() > idleUntil && !reduceMotion) autoRotate = true;
    if (autoRotate) rotGoal += dt * 0.25;
    body.rotation.y += (rotGoal - body.rotation.y) * Math.min(1, dt * 4);

    view.target.lerp(goal.target, Math.min(1, dt * 3));
    view.dist += (goal.dist - view.dist) * Math.min(1, dt * 3);
    const d = view.dist * (camera.userData.distScale ?? 1);
    camera.position.set(view.target.x, view.target.y + d * 0.04, view.target.z + d);
    camera.lookAt(view.target);

    // balayage du scanner, battement du cœur, signaux nerveux
    shared.uScanY.value = reduceMotion ? -10 : ((t * 0.45) % 1) * (height + 0.2) - 0.1;
    const beat = Math.pow(Math.max(0, Math.sin(t * 7.5)), 12);
    meshes.heart.material.uniforms.uPulse.value = beat * (selected === 'heart' ? 1.4 : 0.6);
    const arr = pulseGeo.attributes.position.array;
    for (let i = 0; i < PULSES; i++) {
      spine.getPointAt(((reduceMotion ? 0 : t * 0.35) + i / PULSES) % 1, p);
      arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
    }
    pulseGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);

    // positionne les points cliquables
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const [g, b] of Object.entries(hotspots)) {
      p.copy(anchors[g]).applyMatrix4(body.matrixWorld).project(camera);
      const visible = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      b.style.display = visible ? '' : 'none';
      b.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px)`;
    }
  }
  loop();

  return { select: (g) => setSelection(g, false) };
}
