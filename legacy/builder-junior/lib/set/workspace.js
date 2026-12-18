// The main set — CHARACTER_BIBLE.md section 6: a developer workspace with a desk, a
// laptop/monitor, a keyboard, a chair, dark navy walls, warm bokeh lights, soft blue fill.
// Built once and reused unchanged by every episode (SKILL.md rule 8) — an episode stages
// the Builder and Junior on top of this, it never edits this file.
//
// API:
//   build()          -> { root, parts, anchors, lights }
// There's no pose()/state table here: the set itself doesn't move. Anchors (desk
// surface height, screen position, seat height) are what characters and cameras key off.

import * as THREE from 'three';

export const COLOR = {
  wallDark: 0x121c35,
  wallDarker: 0x0e122b,
  bokeh: 0xdb994c,
  deskWood: 0x3a2f28,
  deskWoodHighlight: 0x4a3c30,
  chair: 0x1b1b22,
  laptopBody: 0x2a2a33,
  laptopScreen: 0x9fd0ff,
  keyboard: 0x20202a,
};

const FLAT = { flatShading: true, roughness: 0.9, metalness: 0.0 };
const mat = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, ...FLAT, ...extra });

function box(w, h, d, hex, extra) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex, extra));
}

// Desk surface height above the floor. Characters and cameras should read this from
// `anchors.deskTop.position.y`, never hardcode it, so a future set change doesn't
// silently un-ground every episode.
const DESK_HEIGHT = 0.75;
const DESK_TOP_THICK = 0.05;

function buildDesk() {
  const desk = new THREE.Group();
  desk.name = 'desk';

  const top = box(1.5, DESK_TOP_THICK, 0.7, COLOR.deskWood);
  top.position.y = DESK_HEIGHT;
  desk.add(top);

  for (const [x, z] of [[-0.68, -0.28], [0.68, -0.28], [-0.68, 0.28], [0.68, 0.28]]) {
    const leg = box(0.06, DESK_HEIGHT, 0.06, COLOR.deskWood);
    leg.position.set(x, DESK_HEIGHT / 2, z);
    desk.add(leg);
  }

  // A thin anchor plane right at the usable desk surface (top of the desk top).
  const deskTop = new THREE.Object3D();
  deskTop.name = 'ANCH_deskTop';
  deskTop.position.y = DESK_HEIGHT + DESK_TOP_THICK / 2;
  desk.add(deskTop);

  return { desk, deskTop };
}

function buildLaptop(deskSurfaceY) {
  const laptop = new THREE.Group();
  laptop.name = 'laptop';
  laptop.position.set(-0.15, deskSurfaceY, -0.08);

  const base = box(0.42, 0.02, 0.3, COLOR.laptopBody);
  base.position.y = 0.01;
  laptop.add(base);

  const keyboard = box(0.36, 0.01, 0.24, COLOR.keyboard);
  keyboard.position.set(0, 0.025, 0.0);
  laptop.add(keyboard);

  const screenPivot = new THREE.Group();
  screenPivot.name = 'laptopScreenPivot';
  screenPivot.position.set(0, 0.01, -0.14);
  laptop.add(screenPivot);

  const screen = box(0.4, 0.26, 0.012, 0x15151c);
  screen.position.set(0, 0.13, 0);
  screen.rotation.x = -0.25; // tilted open toward the Builder
  screenPivot.add(screen);

  const glow = box(0.34, 0.2, 0.004, COLOR.laptopScreen, { emissive: new THREE.Color(COLOR.laptopScreen), emissiveIntensity: 0.6 });
  glow.position.set(0, 0.13, 0.008);
  glow.rotation.x = -0.25;
  screenPivot.add(glow);

  // Screen glow light — parented to the prop, moderate per SKILL.md 8.1.9 ("the glow on
  // a face must be dimmer than the screen"). Off by default; the timeline ramps
  // intensity by how much a character is "looking" at it.
  const screenLight = new THREE.PointLight(COLOR.laptopScreen, 0, 0.6, 2);
  screenLight.name = 'screenLight';
  screenLight.position.set(0, 0.13, 0.1);
  screenPivot.add(screenLight);

  const anchors = {
    laptopScreen: glow,
    screenLight,
  };
  return { laptop, anchors };
}

function buildChair() {
  const chair = new THREE.Group();
  chair.name = 'chair';

  const seatHeight = 0.46;
  const seat = box(0.5, 0.06, 0.5, COLOR.chair);
  seat.position.y = seatHeight;
  chair.add(seat);

  const back = box(0.46, 0.6, 0.06, COLOR.chair);
  back.position.set(0, seatHeight + 0.33, -0.22);
  chair.add(back);

  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    const leg = box(0.05, seatHeight, 0.05, COLOR.chair);
    leg.position.set(x, seatHeight / 2, z);
    chair.add(leg);
  }

  const seatTop = new THREE.Object3D();
  seatTop.name = 'ANCH_seatTop';
  seatTop.position.y = seatHeight + 0.03;
  chair.add(seatTop);

  return { chair, seatTop, seatHeight };
}

function buildWalls() {
  const walls = new THREE.Group();
  walls.name = 'walls';

  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 4),
    mat(COLOR.wallDark, { flatShading: false }),
  );
  back.position.set(0, 1.4, -1.6);
  walls.add(back);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    mat(COLOR.wallDarker, { flatShading: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  walls.add(floor);

  // "warm orange and yellow bokeh lights in the background" — small emissive discs at
  // varied depth, out of focus by construction (the render's DOF pass does the rest).
  const bokehGeo = new THREE.CircleGeometry(0.09, 10);
  const positions = [
    [-1.6, 1.8, -1.5], [1.9, 2.1, -1.55], [-0.6, 2.4, -1.58], [1.2, 1.3, -1.52],
    [-2.0, 1.1, -1.5], [0.3, 2.6, -1.6], [2.3, 1.6, -1.55],
  ];
  for (const [x, y, z] of positions) {
    const dot = new THREE.Mesh(
      bokehGeo,
      new THREE.MeshBasicMaterial({ color: COLOR.bokeh, transparent: true, opacity: 0.85 }),
    );
    dot.position.set(x, y, z);
    walls.add(dot);
  }

  return { walls };
}

function buildLights() {
  const group = new THREE.Group();
  group.name = 'lights';

  // Soft key light (warm, from camera-ish side) + a cool blue ambient fill, per bible 6.
  // Intensities are tuned for three.js's physically-based light units (current since
  // r155ish: a DirectionalLight of "1" reads as near-dark, unlike the old 0-1 scale) —
  // these are a working starting point, not a locked look; Phase D tunes it against
  // the concept art through stills.
  const key = new THREE.DirectionalLight(0xfff1dd, 4.5);
  key.position.set(1.5, 2.5, 2);
  group.add(key);

  const fill = new THREE.AmbientLight(0x3a5a8c, 1.3);
  group.add(fill);

  // A faint warm rim from behind so faces never go flat/black (SKILL.md 8: "faces lit").
  const rim = new THREE.DirectionalLight(COLOR.bokeh, 1.8);
  rim.position.set(-1, 1.2, -2);
  group.add(rim);

  return { group, key, fill, rim };
}

export function build() {
  const root = new THREE.Group();
  root.name = 'Set';

  const { walls } = buildWalls();
  root.add(walls);

  const { desk, deskTop } = buildDesk();
  root.add(desk);

  const { laptop, anchors: laptopAnchors } = buildLaptop(deskTop.position.y);
  root.add(laptop);

  const { chair, seatTop, seatHeight } = buildChair();
  chair.position.set(0, 0, 0.55); // chair sits in front of the desk, facing it
  root.add(chair);

  const { group: lights, key, fill, rim } = buildLights();
  root.add(lights);

  const anchors = {
    deskTop,
    seatTop,
    laptopScreen: laptopAnchors.laptopScreen,
    screenLight: laptopAnchors.screenLight,
  };

  const parts = { root, walls, desk, laptop, chair, lights };
  return { root, parts, anchors, lights: { key, fill, rim }, deskHeight: DESK_HEIGHT, seatHeight };
}

// TODO (Phase D, Isaac approves through stills before this is "locked"):
// - Exact desk/chair/laptop proportions relative to the characters — right now this is
//   Junior's best guess at a believable desk scene, not measured against a seated
//   Builder render. Check clearances (SKILL.md 8.1.6) once both characters are in frame.
// - Junior's hover position/anchor over the desk isn't wired up here yet; the episode's
//   timeline is expected to place Junior relative to `anchors.deskTop`.
