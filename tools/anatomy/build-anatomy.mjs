// Prépare le modèle 3D du « scanner de compétences » à partir de BodyParts3D.
//
// Source : BodyParts3D, © The Database Center for Life Science, licence CC BY 4.0
// https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
//   - partof_BP3D_4.0_obj_99.zip  (maillages OBJ, un fichier par structure)
//   - partof_element_parts.txt    (quelles structures composent chaque organe)
//
// Usage :
//   node tools/anatomy/build-anatomy.mjs <dossier des .obj> <partof_element_parts.txt> [sortie.glb]
//
// Résultat : un fichier GLB avec un nœud par groupe (skin, brain, eyes, heart, blood,
// nerves, hands, skeleton), allégé et compressé (meshopt) pour le web.

import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplifyPrimitive, quantize, reorder, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const [objDir, partsFile, out = 'public/assets/3d/anatomie.glb'] = process.argv.slice(2);
if (!objDir || !partsFile) {
  console.error('Usage : node tools/anatomy/build-anatomy.mjs <dossier .obj> <partof_element_parts.txt> [sortie.glb]');
  process.exit(1);
}

// --- 1. Quels fichiers composent chaque organe (concept FMA -> fichiers FJ) ---
const byConcept = new Map();
for (const line of fs.readFileSync(partsFile, 'utf8').split('\n').slice(1)) {
  const [concept, , file] = line.trim().split('\t');
  if (!file) continue;
  if (!byConcept.has(concept)) byConcept.set(concept, new Set());
  byConcept.get(concept).add(file);
}
const files = (...ids) => new Set(ids.flatMap((id) => [...(byConcept.get(id) ?? [])]));
const minus = (a, ...bs) => new Set([...a].filter((x) => !bs.some((b) => b.has(x))));

// Noms anglais lus dans l'en-tête des .obj (pour repérer les os des mains)
const nameOf = new Map();
for (const f of fs.readdirSync(objDir)) {
  if (!f.endsWith('.obj')) continue;
  const head = fs.readFileSync(path.join(objDir, f), 'utf8').slice(0, 1200);
  const m = head.match(/#\s*English name\s*:\s*(.+)/);
  if (m) nameOf.set(f.slice(0, -4), m[1].trim());
}
const HAND_BONE = /(phalanx of (left|right) (thumb|index|middle|ring|little) finger|phalanx of (left|right) thumb|metacarpal|scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate)/i;

const skeletonAll = files('FMA23881'); // système squelettique
// Les os des mains ne sont pas tous rattachés au « système squelettique » : on les repère par leur nom
const hands = new Set([...nameOf.keys()].filter((f) => HAND_BONE.test(nameOf.get(f))));
// Les os des membres (fémur, humérus, tibia, pieds…) ne sont pas non plus rattachés au squelette du tronc
const BONE = /\b(bone|vertebra|rib|femur|tibia|fibula|humerus|radius|ulna|scapula|clavicle|sternum|sacrum|coccyx|patella|mandible|hip bone|talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|phalanx|ilium|ischium|pubis|maxilla|hyoid|atlas|axis)\b/i;
const NOT_BONE = /(artery|arteries|vein|nerve|branch|tributary|ligament|muscle|tendon|plexus)/i;
const limbBones = new Set([...nameOf.keys()].filter((f) => BONE.test(nameOf.get(f)) && !NOT_BONE.test(nameOf.get(f))));
const brain = files('FMA50801');
const eyes = files('FMA12514', 'FMA12515');
const heart = files('FMA7088');

// ratio = part des triangles conservés après simplification
const GROUPS = [
  { name: 'skin', ids: files('FMA7163'), ratio: 0.2 },
  { name: 'skeleton', ids: minus(new Set([...skeletonAll, ...limbBones]), hands), ratio: 0.15 },
  { name: 'hands', ids: hands, ratio: 0.5 },
  { name: 'brain', ids: brain, ratio: 0.12 },
  { name: 'eyes', ids: eyes, ratio: 0.03 },
  { name: 'heart', ids: heart, ratio: 0.2 },
  { name: 'blood', ids: minus(files('FMA45623', 'FMA45626'), heart), ratio: 0.15 },
  // BodyParts3D ne modélise pas les nerfs périphériques : seule la moelle épinière (canal central) est disponible
  { name: 'nerves', ids: minus(files('FMA7157'), brain, eyes), ratio: 1 },
];

// --- 2. Lecture des OBJ et fusion par groupe (mm, Z vertical -> mètres, Y vertical) ---
function readObj(file, positions, indices) {
  const base = positions.length / 3;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('v ')) {
      const [, x, y, z] = line.trim().split(/\s+/).map(Number);
      positions.push(x / 1000, z / 1000, -y / 1000);
    } else if (line.startsWith('f ')) {
      const v = line.trim().split(/\s+/).slice(1).map((t) => parseInt(t, 10) - 1 + base);
      for (let i = 1; i < v.length - 1; i++) indices.push(v[0], v[i], v[i + 1]);
    }
  }
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('anatomie');
const raw = {};
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];

const built = GROUPS.map((g) => {
  const positions = [], indices = [];
  for (const id of g.ids) {
    const f = path.join(objDir, id + '.obj');
    if (fs.existsSync(f)) readObj(f, positions, indices);
  }
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  raw[g.name] = indices.length / 3;
  return { ...g, positions, indices };
});

// Centre le corps : pieds à y = 0, centré en x et z
const off = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];

for (const g of built) {
  if (!g.indices.length) { console.warn(`groupe vide : ${g.name}`); continue; }
  const pos = new Float32Array(g.positions.length);
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = g.positions[i + k] - off[k];
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.indices)).setBuffer(buffer));
  const mesh = doc.createMesh(g.name).addPrimitive(prim);
  scene.addChild(doc.createNode(g.name).setMesh(mesh));
  g.prim = prim;
}

// Tracé de la moelle épinière : BodyParts3D n'en contient qu'un court segment, on la fait donc passer
// par le centre de chaque vertèbre, de l'atlas à la 2e lombaire (où la moelle se termine).
const SPINE = /^(Atlas|Axis|(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) (cervical|thoracic) vertebra|(First|Second) lumbar vertebra)$/i;
const spinePts = [];
for (const [id, name] of nameOf) {
  if (!SPINE.test(name)) continue;
  const pos = [];
  readObj(path.join(objDir, id + '.obj'), pos, []);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[i + k]); hi[k] = Math.max(hi[k], pos[i + k]); }
  spinePts.push([0, 1, 2].map((k) => (lo[k] + hi[k]) / 2 - off[k]));
}
spinePts.sort((a, b) => b[1] - a[1]);
const spineAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(spinePts.flat())).setBuffer(buffer);
const spinePrim = doc.createPrimitive().setMode(0).setAttribute('POSITION', spineAcc); // mode 0 = points
scene.addChild(doc.createNode('spinePath').setMesh(doc.createMesh('spinePath').addPrimitive(spinePrim)));
console.log(`moelle épinière : ${spinePts.length} vertèbres`);

// --- 3. Allègement et compression ---
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await doc.transform(dedup(), weld());
for (const g of built) {
  if (g.prim && g.ratio < 1) simplifyPrimitive(g.prim, { simplifier: MeshoptSimplifier, ratio: g.ratio, error: 0.01 });
}
await doc.transform(
  prune(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);

fs.mkdirSync(path.dirname(out), { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(out, doc);

console.log('groupe     triangles bruts -> web');
for (const g of built) {
  if (!g.prim) continue;
  const tris = g.prim.getIndices().getCount() / 3;
  console.log(`${g.name.padEnd(9)} ${String(raw[g.name]).padStart(9)} -> ${String(tris).padStart(7)}`);
}
console.log(`taille corps : ${(max[1] - min[1]).toFixed(2)} m de haut`);
console.log(`fichier : ${out} (${(fs.statSync(out).size / 1048576).toFixed(2)} Mo)`);
