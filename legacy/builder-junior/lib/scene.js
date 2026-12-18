// The film page: window.setT(t) draws the whole frame as a pure function of t (SKILL.md 4).
// ?ep=<episode folder name>
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { build as buildBuilder, pose as poseBuilder } from './characters/builder.js';
import { build as buildAI, pose as poseAI } from './characters/ai.js';
import { build as buildSet } from './set/workspace.js';
import { clamp, smootherstep, slowSine } from './util.js';

const W = 1080, H = 1920;
const ep = new URLSearchParams(location.search).get('ep');
const film = await (await fetch(`/episodes/${ep}/out/film.json`)).json();

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e122b);
const camera = new THREE.PerspectiveCamera(28, W / H, 0.1, 60);

const set = buildSet();
const builder = buildBuilder();
const ai = buildAI();
scene.add(set.root, builder.root, ai.root);

const deskY = set.anchors.deskTop.position.y;
const seatY = set.anchors.seatTop.position.y;

// --- Staging (the library files are not edited) ---------------------------------------
// STAGING FIX, needs Isaac's OK before it moves into lib/characters: as built, the head
// sits inside the torso (mouth on the chest). Raise the head pivot so the chin clears it.
builder.parts.headPivot.position.y = 1.04;
builder.parts.mouth.position.set(0, -0.2, 0.43); // was floating below the chin
const S = 0.76; // uniform scale: puts the soles on the floor when seated on this chair
builder.root.scale.setScalar(S);
const BX = -0.26, BZ = -0.56;
builder.root.position.set(BX, seatY, BZ);
set.parts.chair.position.set(BX, 0, BZ); // Builder sits behind the desk, facing us
set.parts.laptop.position.set(-0.62, deskY, -0.06);
set.parts.laptop.rotation.y = Math.PI + 0.45; // screen toward the Builder
set.anchors.screenLight.intensity = 0.5;
ai.root.scale.setScalar(0.92);
const JX = 0.44, JY = deskY + 0.4, JZ = -0.2;
ai.root.position.set(JX, JY, JZ);
ai.root.rotation.y = -0.22;

// Desk figurine, modelled with Sculta (props/unicorn.sculta).
const glb = await new GLTFLoader().loadAsync(`/episodes/${ep}/props/unicorn.glb`);
const unicorn = glb.scene;
const ub = new THREE.Box3().setFromObject(unicorn);
const us = 0.3 / (ub.max.y - ub.min.y);
unicorn.scale.setScalar(us);
unicorn.rotation.y = -0.75;
unicorn.position.set(0.04, deskY - ub.min.y * us, 0.2);
const unicornMats = new Set();
unicorn.traverse((o) => { if (o.isMesh) unicornMats.add(o.material); });
unicornMats.forEach((m) => m.color.multiplyScalar(0.7)); // once per material: keeps it under the bloom threshold
scene.add(unicorn);

// Soft bokeh: swap the flat octagons for radial glows, lifted off the wall (no z-fight).
const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 128;
const g2 = glowCanvas.getContext('2d');
const grad = g2.createRadialGradient(64, 64, 4, 64, 64, 62);
grad.addColorStop(0, 'rgba(255,205,140,1)');
grad.addColorStop(0.45, 'rgba(219,153,76,.55)');
grad.addColorStop(1, 'rgba(219,153,76,0)');
g2.fillStyle = grad;
g2.fillRect(0, 0, 128, 128);
const glowTex = new THREE.CanvasTexture(glowCanvas);
glowTex.colorSpace = THREE.SRGBColorSpace;
set.parts.walls.children[0].scale.set(4, 4, 1); // back wall
set.parts.walls.children[1].scale.set(5, 5, 1); // floor
let bk = 0;
set.parts.walls.children.forEach((m) => {
  if (m.geometry.type !== 'CircleGeometry') return;
  m.geometry = new THREE.PlaneGeometry(0.34 + (bk % 3) * 0.1, 0.34 + (bk % 3) * 0.1);
  m.material = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.position.z = -1.45;
  bk++;
});

// Extra light so dark clothes separate from the dark wall.
const front = new THREE.DirectionalLight(0xffe2c4, 1.1);
front.position.set(-1.2, 1.6, 3);
const rimBlue = new THREE.DirectionalLight(0x6f9dff, 2.2);
rimBlue.position.set(2.5, 1.8, -1);
scene.add(front, rimBlue);

set.lights.key.castShadow = true;
set.lights.key.shadow.mapSize.set(2048, 2048);
Object.assign(set.lights.key.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1 });
set.lights.key.shadow.bias = -0.0005;
set.lights.key.shadow.normalBias = 0.02;
scene.traverse((o) => {
  if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; }
});

// --- Post -------------------------------------------------------------------------------
const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.45, 0.95));
composer.addPass(new OutputPass());

// --- Acting -----------------------------------------------------------------------------
const snapshot = (root) => {
  const res = [];
  root.traverse((o) => { if (o !== root) res.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  return res;
};
// Ease from the previous pose into the new one (SKILL.md 8.1.1: no snapping).
function blendPose(root, poseFrom, poseTo, u) {
  poseFrom();
  const a = snapshot(root);
  poseTo();
  if (u >= 1) return;
  a.forEach(([o, p, q, s]) => {
    o.position.lerp(p, 1 - u);
    o.quaternion.slerp(q, 1 - u);
    o.scale.lerp(s, 1 - u);
  });
}

// STAGING FIX (needs Isaac's OK): 'excited' says "both hands up", but the arms cross over the face.
function act(t, expression, mouthEnv, headTurn) {
  poseBuilder(builder.parts, t, { expression, mouthEnv, headTurn });
  if (expression === 'excited') {
    builder.parts.armL.shoulder.rotation.z = -0.75;
    builder.parts.armR.shoulder.rotation.z = 0.75;
  }
}

// Acting states over time, from the cue sheet plus the silent beat.
const states = [];
for (const l of film.lines) {
  states.push({ t: l.t0 - 0.08, b: l.b, a: l.a, shot: l.shot });
  if (l.a2) states.push({ t: l.t0 + (l.t1 - l.t0) * 0.45, b: l.b, a: l.a2, shot: l.shot });
  if (l.t1 < film.beat.t0 && l.t1 + 0.3 > film.beat.t0) states.push({ t: film.beat.t0, b: film.beat.b, a: film.beat.a, shot: film.beat.shot });
}
states.sort((x, y) => x.t - y.t);
states[0].t = 0;
const stateIndex = (t) => { let i = 0; while (i + 1 < states.length && states[i + 1].t <= t) i++; return i; };

function envAvg(who, t, w) {
  let sum = 0, n = 0;
  for (let x = t - w / 2; x <= t + w / 2; x += 1 / 60) {
    const l = film.lines.find((c) => c.who === who && x >= c.t0 && x < c.t1);
    sum += l ? l.env[Math.floor((x - l.t0) * 60)] || 0 : 0;
    n++;
  }
  return sum / n;
}

// --- Cameras ----------------------------------------------------------------------------
// h = visible height in world units, at = where the subject sits (fraction from the top),
// yaw = camera angle, push = end height / start height.
const headB = new THREE.Vector3(BX, seatY + (0.3 + 1.04 + 0.02) * S, BZ + 0.2);
const headA = new THREE.Vector3(JX, JY, JZ);
const pair = new THREE.Vector3(0.08, 1.28, -0.3);
const SHOTS = {
  hook: { p: pair, h: 2.75, at: 0.44, yaw: 0.14, push: 0.91 },
  twoShot: { p: pair, h: 2.6, at: 0.43, yaw: -0.16, push: 0.93 },
  juniorSingle: { p: headA, h: 1.75, at: 0.46, yaw: -0.3, push: 0.93 },
  juniorClose: { p: headA, h: 1.3, at: 0.46, yaw: -0.14, push: 0.91 },
  builderSingle: { p: headB, h: 1.95, at: 0.4, yaw: 0.28, push: 0.93 },
  builderClose: { p: headB, h: 1.45, at: 0.42, yaw: 0.12, push: 0.91 },
  far: { p: pair, h: 5.2, at: 0.52, yaw: 0, push: 0.995 },
  pullback: { p: pair, h: 2.3, at: 0.43, yaw: 0.1, push: 1.32 },
};
// shot spans: consecutive states with the same shot are one shot
const spans = [];
states.forEach((s) => {
  const last = spans[spans.length - 1];
  if (!last || last.shot !== s.shot) spans.push({ shot: s.shot, t0: s.t });
});
spans.forEach((s, i) => { s.t1 = i + 1 < spans.length ? spans[i + 1].t0 : film.total; });

function placeCamera(t) {
  let sp = spans[0];
  for (const s of spans) if (t >= s.t0) sp = s;
  const c = SHOTS[sp.shot];
  const u = smootherstep(clamp((t - sp.t0) / (sp.t1 - sp.t0), 0, 1));
  const h = c.h * (1 + (c.push - 1) * u);
  camera.fov = 28;
  const d = h / (2 * Math.tan(THREE.MathUtils.degToRad(14)));
  const look = new THREE.Vector3(c.p.x, c.p.y - (0.5 - c.at) * h, c.p.z);
  camera.position.set(
    look.x + Math.sin(c.yaw) * d + slowSine(t, 0.31, 0.008, 1),
    look.y + d * 0.09 + slowSine(t, 0.23, 0.006, 2),
    look.z + Math.cos(c.yaw) * d,
  );
  camera.lookAt(look);
  camera.updateProjectionMatrix();
}

const sub = document.getElementById('sub');

window.setT = (t) => {
  const i = stateIndex(t);
  const cur = states[i], prev = states[Math.max(0, i - 1)];
  const u = i === 0 ? 1 : smootherstep(clamp((t - cur.t) / 0.28, 0, 1));
  const inBeat = t >= film.beat.t0 && t < film.beat.t1 - 0.08;
  const bt = inBeat ? film.beat.t0 : t; // the Builder freezes during the beat
  const mouth = envAvg('B', t, 0.07);
  const talkA = envAvg('A', t, 0.25);
  const headTurn = 0.45;

  blendPose(builder.root,
    () => act(bt, prev.b, mouth, headTurn),
    () => act(bt, cur.b, mouth, headTurn), u);
  blendPose(ai.root,
    () => poseAI(ai.parts, t, { state: prev.a, mouthEnv: talkA }),
    () => poseAI(ai.parts, t, { state: cur.a, mouthEnv: talkA }), u);
  // tiny squash and stretch whenever Junior talks, whatever the state
  ai.parts.body.scale.set(1 - talkA * 0.03, 1 + talkA * 0.04, 1);

  placeCamera(t);
  const s = film.subs.find((x) => t >= x.t0 && t <= x.t1);
  sub.textContent = s ? s.text : '';
  sub.className = s ? s.who : '';
  composer.render();
};

window.TOTAL = film.total;
window.setT(0);
window.__ready = true;
