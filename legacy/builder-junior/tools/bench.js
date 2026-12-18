// GPU render benchmark page. Builds the real character/set library once (full scene
// complexity, no caching tricks) and exposes window.setT(t) exactly like the real
// film.html contract (SKILL.md section 4) will, so this number means something once
// the real pipeline exists. No DOF/bloom/composite chain yet (not built) — this is a
// LOWER BOUND on real per-frame cost, not the final number.

import * as THREE from 'three';
import { build as buildBuilder, pose as poseBuilder, EXPRESSIONS } from '../lib/characters/builder.js';
import { build as buildAI, pose as poseAI, STATES } from '../lib/characters/ai.js';
import { build as buildSet } from '../lib/set/workspace.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070f);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);

const { root: setRoot, anchors: setAnchors } = buildSet();
scene.add(setRoot);

const { root: builderRoot, parts: builderParts } = buildBuilder();
builderRoot.position.set(0, setAnchors.seatTop.position.y, 0.55);
scene.add(builderRoot);

const { root: aiRoot, parts: aiParts } = buildAI();
aiRoot.position.set(0.42, setAnchors.deskTop.position.y + 0.32, -0.1);
scene.add(aiRoot);

const exprNames = Object.keys(EXPRESSIONS);
const stateNames = Object.keys(STATES);

// A pure function of t, matching the real page contract so this benchmark is honest
// about what a real render frame costs: pose both characters (varying expression/state
// over time so nothing trivially caches) and a slow camera drift.
window.setT = function setT(t) {
  const expression = exprNames[Math.floor(t * 2.2) % exprNames.length];
  const state = stateNames[Math.floor(t * 1.7) % stateNames.length];
  poseBuilder(builderParts, t, { expression });
  poseAI(aiParts, t, { state });

  const angle = 0.15 * Math.sin(t * 0.3);
  camera.position.set(1.3 + angle, 1.95, 7.2 - t * 0.02);
  camera.lookAt(0.15, 1.05, -0.2);

  renderer.render(scene, camera);
};

window.__gpuInfo = (() => {
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
})();

window.setT(0);
window.__ready = true;
