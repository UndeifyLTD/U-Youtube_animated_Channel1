// DEV PREVIEW ONLY — not the render pipeline's film.html/scene.js (that's SKILL.md
// section 4 and is Phase C/render-pipeline work, not built yet). This is a quick,
// no-post-processing sanity check so a human can see the characters and set this
// library builds, while they're being built. Flat lighting, no DOF/bloom, one camera.
//
// Query params: ?expr=<name> (Builder expression), ?state=<name> (Junior state), ?t=<seconds>

import * as THREE from 'three';
import { build as buildBuilder, pose as poseBuilder } from './characters/builder.js';
import { build as buildAI, pose as poseAI } from './characters/ai.js';
import { build as buildSet } from './set/workspace.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070f);

const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);

const params = new URLSearchParams(location.search);
const expr = params.get('expr') || 'neutral';
const state = params.get('state') || 'listening';
const t = parseFloat(params.get('t') || '0');

const { root: setRoot, anchors: setAnchors } = buildSet();
scene.add(setRoot);

const { root: builderRoot, parts: builderParts } = buildBuilder();
// Seat the Builder: pelvis sits on the chair seat anchor.
builderRoot.position.set(0, setAnchors.seatTop.position.y, 0.55);
scene.add(builderRoot);

const { root: aiRoot, parts: aiParts } = buildAI();
// Float Junior just above the desk, beside the laptop (bible 6: "the AI floats above
// the desk beside his laptop").
aiRoot.position.set(0.42, setAnchors.deskTop.position.y + 0.32, -0.1);
scene.add(aiRoot);

poseBuilder(builderParts, t, { expression: expr });
poseAI(aiParts, t, { state });

// A wide establishing view: whole set, both characters, to sanity-check proportions.
camera.position.set(1.3, 1.95, 7.2);
camera.lookAt(0.15, 1.05, -0.2);

const infoDiv = document.createElement('div');
infoDiv.id = 'sceneInfo';
infoDiv.style.cssText = 'position:fixed;top:0;left:0;color:#0f0;background:#000;font:12px monospace;padding:4px;z-index:9;white-space:pre';
document.body.appendChild(infoDiv);

renderer.render(scene, camera);

window.__ready = true;
window.__sceneInfo = {
  builderHeadY: builderParts.anchors.head.getWorldPosition(new THREE.Vector3()).y,
  aiBodyY: aiParts.anchors.body.getWorldPosition(new THREE.Vector3()).y,
  deskTopY: setAnchors.deskTop.getWorldPosition(new THREE.Vector3()).y,
  seatTopY: setAnchors.seatTop.getWorldPosition(new THREE.Vector3()).y,
};
infoDiv.textContent = JSON.stringify(window.__sceneInfo, null, 1);
