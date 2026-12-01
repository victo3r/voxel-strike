// the target range: a range house over the firing line, four lanes out to a grassed mound, a lookout to shoot down from, dummies to shoot (range.js runs them)
const RANGE_FL = 22; // the firing line; the lanes run off toward -z
startMap('range', {
  name: 'Target Range', size: 'small', half: 40, range: true,
  env: { sky: 0x8fd0f0, fog: 0x9fd6ee, fogNear: 45, fogFar: 150, hemiSky: 0xffffff, hemiGround: 0x5a6a3a, hemi: 1.1, sunColor: 0xfff4e0, sun: 1.3, sunDir: [-10, 20, 16] },
  pads: [],
  spawn: [0, RANGE_FL + 2.6],
  // [x, metres out, kind]: '' stands still, 'slide' runs side to side, 'armor' wears armor, 'fly' hangs under a drone (then: how high, how far it swings sideways and to and fro, seconds a lap)
  dummies: [[-10.5, 10], [-10.5, 25], [-10.5, 50], [-3.5, 15, 'slide'], [-3.5, 35, 'slide'], [3.5, 12, 'armor'], [3.5, 30], [10.5, 5], [9.3, 8], [11.7, 8],
    [-7, 18, 'fly', 3.4, 2.5, .8, 8], [4, 32, 'fly', 5.5, 6, 3, 11], [0, 46, 'fly', 7, 12, 2.5, 15]],
}, () => {
const G = 160, FL = RANGE_FL, X = 18, BACK = -36, LANES = [-10.5, -3.5, 3.5, 10.5]; // the distance boards stand inside ±X, the backstop at BACK
const GRASS = [92, 158, 62];
addGround(G, lam({ map: groundTex('grass', GRASS, G * 2) }));
addWall(0, -46.2, 80.3, .3); addWall(0, 40, 80.3, .3); addWall(-40, -3.1, .3, 86.5); addWall(40, -3.1, .3, 86.5); // room behind for the mound

// materials
const planks = (rgb, v, up) => tex(g => { noise(g, rgb, v); g.fillStyle = 'rgba(40,24,12,.4)'; for (const k of [0, 5, 10]) up ? g.fillRect(k, 0, 1, 16) : g.fillRect(0, k, 16, 1); });
const wood = surf(lam({ map: planks([172, 132, 88], 14, true) }), 'wood'), deck = surf(lam({ map: planks([150, 112, 74], 16) }), 'wood');
const beam = surf(lam({ map: tex(g => noise(g, [96, 66, 40], 18)) }), 'wood'), cream = surf(lam({ map: tex(g => noise(g, [226, 214, 190], 8)) }), 'wood');
const tin = surf(lam({ map: tex(g => { noise(g, [150, 58, 46], 14); g.fillStyle = 'rgba(0,0,0,.22)'; for (const x of [0, 8]) g.fillRect(x, 0, 1, 16); }) }), 'metal');
const turf = surf(lam({ map: groundTex('grass', GRASS, 4) }), 'grass');
const sleeper = surf(lam({ map: tex(g => { noise(g, [106, 78, 54], 16); g.fillStyle = 'rgba(30,18,8,.45)'; for (const y of [0, 8]) g.fillRect(0, y, 16, 1); for (const [x, y] of [[5, 1], [12, 9]]) g.fillRect(x, y, 1, 7); }) }), 'wood');
const bags = surf(lam({ map: tex(g => { noise(g, [176, 156, 112], 14); g.fillStyle = 'rgba(70,55,30,.4)'; for (const y of [0, 8]) g.fillRect(0, y, 16, 1); for (const [x, y] of [[0, 1], [8, 9]]) g.fillRect(x, y, 1, 7); }) }), 'dirt');
const iron = KIT_IRON, steel = surf(lam({ color: 0x9aa2ae }), 'metal'), red = surf(lam({ color: 0xc8322c }), 'wood'), olive = lam({ color: 0x4a5a3a }), glowMat = lam({ color: 0xffe2a4, emissive: 0xffb04a, emissiveIntensity: 1.2 });
const dirtD = kitDecal({ map: groundTex('dirt', [156, 128, 88], 4) }), floorD = kitDecal({ map: planks([162, 126, 88], 12) }, -3), chalk = kitDecal({ color: 0xf2efe6 }, -4);
const pathD = kitDecal({ map: tex(g => { noise(g, [172, 162, 142], 20); g.fillStyle = 'rgba(90,84,70,.35)'; for (let i = 0; i < 9; i++) g.fillRect(Math.random() * 16 | 0, Math.random() * 16 | 0, 1, 1); }) });
const K = mapKit({ beam, deck, roof: tin, T: .3, snow: cream, trim: cream }), { T, piece, onWall, slab, flat, wall, upper, gable, gableFrame, stairs, railing, stairRail, sign, barrel, crate } = K;
const rnd = seeded(2718);

// the lanes: bare earth with grass left between them, a chalk line at each distance
flat(-13.7, 13.7, FL - 2.6, FL - .9, dirtD, .02, 4);
for (const x of LANES) { flat(x - 3.1, x + 3.1, BACK, FL - 2.6, dirtD, .02, 4); for (const d of [10, 25, 50]) flat(x - 3.1, x + 3.1, FL - d - .05, FL - d + .05, chalk, .035, 1); }

// the range house: a tin roof on posts over the firing line, boarded along the back
const HX = 18.2, HZ0 = FL - .2, HZ1 = FL + 9.4, HH = 4, RIDGE = 6, HM = (HZ0 + HZ1) / 2;
flat(-HX, HX, FL - .9, HZ1, floorD, .03, 1).userData.clear = () => true; // snow never lies on the floor
const holes = [[0, 1.8, 0, 2.4], ...[-12, -5.4, 5.4, 12].map(x => [x, 2.4, 1.2, 2.6])];
wall('x', HZ1 - T, HZ1, -HX, HX, 0, HH, holes, wood); K.trim('x', HZ1, holes, 0, 1); K.trim('x', HZ1 - T, holes, 0, -1);
for (const x of [-HX + .15, -14, -7, 7, 14, HX - .15]) slab(x - .15, x + .15, HZ0, HZ0 + .3, 0, HH - .26, beam);
slab(-HX, HX, HZ0, HZ0 + .3, HH - .26, HH, beam);
for (const e of [-1, 1]) slab(e > 0 ? HX - .3 : -HX, e > 0 ? HX : -HX + .3, HZ0 + .3, HZ1 - T, HH - .26, HH, beam);
for (const x of [-14, -7, 0, 7, 14]) { // a tie across at each post, a king post up to the ridge and a lantern under it
  slab(x - .1, x + .1, HZ0 + .3, HZ1 - T, HH - .22, HH, beam); slab(x - .08, x + .08, HM - .08, HM + .08, HH, RIDGE - .3, beam);
  piece(.03, .4, .03, iron, x, HH - .42, HM); piece(.3, .05, .3, iron, x, HH - .645, HM); piece(.22, .3, .22, glowMat, x, HH - .82, HM); piece(.3, .05, .3, iron, x, HH - .995, HM);
}
for (const x of [-14, -7, 7, 14]) for (const e of [-1, 1]) piece(.9, .12, .12, beam, x + e * .42, HH - .6, HZ0 + .15).rotation.z = e * Math.PI / 4; // knee braces
{ const n = building.solids.length; gable('x', -HX, HX, HZ0, HZ1, HH, RIDGE, wood, { o: .7, o0: .5, o1: .5 }); for (const s of building.solids.slice(n)) s.shelter = true; } // open in front, but no snow drifts in
gableFrame('x', -HX, HX, HZ0, HZ1, HH, RIDGE);
for (const e of [-1, 1]) railing(e * (HX - .15), HZ0 + .3, e * (HX - .15), HZ0 + 4.5, 0, [false, true]);
sign('TARGET RANGE', 3, 0, 3.1, HZ1 + .04, 0);
// a bench for each lane with its letter hanging over it
LANES.forEach((x, i) => {
  slab(x - 1.7, x + 1.7, FL - .8, FL + .05, .86, .96, deck); slab(x - 1.6, x + 1.6, FL - .7, FL - .62, 0, .86, wood);
  for (const e of [-1, 1]) slab(x + e * 1.55 - .06, x + e * 1.55 + .06, FL - .62, FL - .05, 0, .86, beam);
  detail(piece(.5, .1, .34, olive, x + .9, 1.01, FL - .35)); detail(piece(.3, .18, .2, olive, x - 1.15, 1.05, FL - .4));
  sign('ABCD'[i], .34, x, HH - .54, HZ0 + .15, 0, '#1c1a16', '#e8c23a', true);
});
// inside along the back wall: benches, a board of old targets, crates and barrels
for (const x of [-8.7, 8.7]) { slab(x - 1.5, x + 1.5, HZ1 - T - .5, HZ1 - T - .04, .4, .48, deck); for (const e of [-1, 1]) slab(x + e * 1.3 - .06, x + e * 1.3 + .06, HZ1 - T - .45, HZ1 - T - .1, 0, .4, beam); }
const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7.6) continue; g.fillStyle = d < 1.8 ? '#d8282a' : Math.floor((7.6 - d) / 1.5) % 2 ? '#1c1c1c' : '#efe9da'; g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const paper = new THREE.MeshLambertMaterial({ map: ringTex, transparent: true, alphaTest: .5 });
const pin = (s, x, y, z, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), paper); p.position.set(x, y, z); p.rotation.y = ry; add(p); };
onWall(piece(1.7, 1.2, .05, beam, 2.7, 1.9, HZ1 - T - .025)); for (const [dx, dy] of [[-.5, .2], [.05, -.15], [.55, .22]]) pin(.46, 2.7 + dx, 1.9 + dy, HZ1 - T - .056, Math.PI);
crate(-2.6, HZ1 - T - .6, .9, 0, false); crate(-3.6, HZ1 - T - .5, .7, 0, false); crate(-16.3, HZ1 - T - .7, 1, 0, false); crate(-16.3, HZ1 - T - .7, .7, 1, false);
barrel(15.4, HZ1 - T - .6, 0, null); barrel(16.4, HZ1 - T - .75, 0, null);

// distance boards down both sides
for (const d of [10, 25, 50]) for (const s of [-1, 1]) {
  const x = s * (X - 2), z = FL - d;
  for (const o of [-.4, .4]) slab(x + o - .06, x + o + .06, z - .12, z, 0, 2.25, beam);
  sign(d + 'M', 1.1, x, 1.85, z + .03, 0, '#1c1a16', '#e8c23a');
}
// the banks: grass all over, sloping at 45 degrees. One down each side, joined round the back, and the backstop mound standing on that behind a wall of sleepers
const BH = 2, BI = 17.2, B0 = 19.2, B1 = 20.4, BO = 22.4, ZF = FL - 2, ZT = ZF - BH, WB = BACK - .3; // the bank: its feet and its top across, where an arm ends
const MH = 5, MX = B1 - (MH - BH), MZ0 = WB - (MH - BH), MZ1 = MZ0 - 1.5, ZB = MZ1 - (MH - BH), ZO = ZB - BH; // the mound on it, and the bank's back edge and foot
{
  const pos = [], nor = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const face = (...pts) => { // a flat face looking up, its grass laid at the ground's size
    const P = pts.map(q => new THREE.Vector3(...q)); n.crossVectors(a.subVectors(P[1], P[0]), b.subVectors(P[2], P[0])).normalize(); if (n.y < 0) { P.reverse(); n.negate(); }
    if (n.y > .999) e1.set(1, 0, 0); else e1.crossVectors(up, n).normalize(); e2.crossVectors(n, e1);
    for (let i = 1; i < P.length - 1; i++) for (const q of [P[0], P[i], P[i + 1]]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(q.dot(e1) / 4, q.dot(e2) / 4); }
  };
  const ramp = (x0, x1, z0, z1, bot, top, ax, a, b) => K.solid(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), bot, top, 'grass', { ramp: { ax, a, b } });
  const corner = (x0, x1, z0, z1, bot, top) => K.solid(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), bot, top, 'grass', { peak: { x: x0, z: z0, rx: Math.abs(x1 - x0), rz: Math.abs(z1 - z0), edge: bot } }); // a hip: highest at (x0, z0)
  for (const s of [-1, 1]) {
    face([s * BI, 0, ZF], [s * BI, 0, BACK], [s * B0, BH, BACK], [s * B0, BH, ZT]); ramp(s * BI, s * B0, BACK, ZT, 0, BH, 'x', s * BI, s * B0); // an arm: its inner slope,
    face([s * B0, BH, ZT], [s * B0, BH, WB], [s * B1, BH, WB], [s * B1, BH, ZT]); K.solid(Math.min(s * B0, s * B1), Math.max(s * B0, s * B1), ZB, ZT, 0, BH, 'grass'); // its top,
    face([s * BO, 0, ZF], [s * BO, 0, ZO], [s * B1, BH, ZB], [s * B1, BH, ZT]); ramp(s * B1, s * BO, ZB, ZT, 0, BH, 'x', s * BO, s * B1); // its outer slope
    face([s * BI, 0, ZF], [s * BO, 0, ZF], [s * B1, BH, ZT], [s * B0, BH, ZT]); ramp(s * B0, s * B1, ZT, ZF, 0, BH, 'z', ZF, ZT); // and its end by the house
    corner(s * B0, s * BI, ZT, ZF, 0, BH); corner(s * B1, s * BO, ZT, ZF, 0, BH); corner(s * B1, s * BO, ZB, ZO, 0, BH);
    face([s * B1, BH, WB], [s * B1, BH, ZB], [s * MX, MH, MZ1], [s * MX, MH, MZ0]); ramp(s * MX, s * B1, MZ1, MZ0, BH, MH, 'x', s * B1, s * MX); // the mound's ends
    corner(s * MX, s * B1, MZ0, WB, BH, MH); corner(s * MX, s * B1, MZ1, ZB, BH, MH);
  }
  face([-BO, 0, ZO], [BO, 0, ZO], [B1, BH, ZB], [-B1, BH, ZB]); ramp(-B1, B1, ZO, ZB, 0, BH, 'z', ZO, ZB); K.solid(-B1, B1, ZB, WB, 0, BH, 'grass'); // round the back
  face([-B1, BH, WB], [B1, BH, WB], [MX, MH, MZ0], [-MX, MH, MZ0]); ramp(-MX, MX, MZ0, WB, BH, MH, 'z', WB, MZ0); // the mound's face,
  face([-MX, MH, MZ0], [MX, MH, MZ0], [MX, MH, MZ1], [-MX, MH, MZ1]); K.solid(-MX, MX, MZ1, MZ0, BH, MH, 'grass'); // its top
  face([-B1, BH, ZB], [B1, BH, ZB], [MX, MH, MZ1], [-MX, MH, MZ1]); ramp(-MX, MX, ZB, MZ1, BH, MH, 'z', ZB, MZ1); // and its back
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, turf); add(m); building.cover.push(m);
}
slab(-B0, B0, WB, BACK, 0, 2.6, sleeper); for (const x of [-B0 + .1, -16, -12, -8, -4, 0, 4, 8, 12, 16, B0 - .1]) slab(x - .1, x + .1, BACK, BACK + .18, 0, 2.8, beam);
for (let x = -16.2; x < 16.5; x += 1.2) addSlab(x, BACK + .55, 1.1, .6, 0, .5 + (Math.round(x * 3) % 2 ? .45 : 0), bags);
for (const x of LANES) { pin(1.4, x, 1.78, BACK + .02); for (const [w, h, dx, dy] of [[1.6, .08, 0, .74], [1.6, .08, 0, -.74], [.08, 1.4, .76, 0], [.08, 1.4, -.76, 0]]) onWall(piece(w, h, .04, cream, x + dx, 1.78 + dy, BACK + .02)); } // paper targets framed on the sleepers
for (const x of [-7, 0, 7]) { // steel plates hung on frames between the lanes
  const z = BACK + 3.2;
  for (const e of [-1, 1]) { slab(x + e * .7 - .05, x + e * .7 + .05, z - .05, z + .05, 0, 1.9, beam); piece(.03, .35, .03, iron, x + e * .22, 1.725, z); }
  slab(x - .8, x + .8, z - .05, z + .05, 1.9, 2, beam); piece(.6, .6, .05, steel, x, 1.25, z); onWall(piece(.2, .2, .02, red, x, 1.25, z + .035));
}
for (const s of [-1, 1]) { slab(s * 16 - .05, s * 16 + .05, MZ0 - .45, MZ0 - .35, MH, MH + 3.2, beam); piece(.9, .55, .04, red, s * 16 + .5, MH + 2.9, MZ0 - .4); } // a red flag at each end of the mound
// where the dummies stand: a post to lean on, or a rail to run along (the flying ones need neither)
for (const [x, d, kind] of MAPS.range.dummies) {
  const z = FL - d;
  if (kind === 'slide') {
    for (const o of [-.22, .22]) slab(x - 3.2, x + 3.2, z + o - .05, z + o + .05, 0, .08, steel);
    for (const e of [-3.2, 3.2]) slab(x + e - .1, x + e + .1, z - .3, z + .3, 0, .3, beam);
  } else if (kind !== 'fly') { slab(x - .08, x + .08, z - .4, z - .24, 0, 2.5, beam); slab(x - .5, x + .5, z - .5, z + .5, 0, .08, beam); }
}

// the lookout: a deck on four posts beside the house, stairs up its back, a roof of its own
const TX0 = 20.8, TX1 = 25.6, TZ0 = FL + .4, TZ1 = FL + 5.6, DY = 4.8, TR = 7.2, TM = (TX0 + TX1) / 2;
for (const x of [TX0 + .15, TX1 - .15]) for (const z of [TZ0 + .15, TZ1 - .15]) slab(x - .15, x + .15, z - .15, z + .15, 0, TR, beam);
upper(TX0, TX1, TZ0, TZ1, DY);
for (const e of [-1, 1]) { // cross braces under it, toward the range and away from the house
  piece(Math.hypot(4.2, 3.6), .12, .1, beam, TM, 2.4, TZ0 + .15).rotation.z = e * Math.atan2(3.6, 4.2);
  piece(.1, .12, Math.hypot(4.6, 3.6), beam, TX1 - .15, 2.4, (TZ0 + TZ1) / 2).rotation.x = e * Math.atan2(3.6, 4.6);
}
stairs('z', TZ1 + 6.4, TZ1, TX0 + .3, TX0 + 1.7, 0, DY); stairRail('z', TZ1 + 6.4, TZ1, TX0 + 1.7, 0, DY); stairRail('z', TZ1 + 6.4, TZ1, TX0 + .3, 0, DY);
railing(TX0 + .3, TZ0 + .1, TX1 - .3, TZ0 + .1, DY, [false, false]); railing(TX1 - .1, TZ0 + .3, TX1 - .1, TZ1 - .3, DY, [false, false]);
railing(TX0 + .1, TZ0 + .3, TX0 + .1, TZ1 - .3, DY, [false, false]); railing(TX0 + 1.7, TZ1 - .1, TX1 - .3, TZ1 - .1, DY, [true, false]);
for (const z of [TZ0, TZ1 - .3]) slab(TX0 + .3, TX1 - .3, z, z + .3, TR - .2, TR, beam); for (const x of [TX0, TX1 - .3]) slab(x, x + .3, TZ0 + .3, TZ1 - .3, TR - .2, TR, beam);
gable('x', TX0, TX1, TZ0, TZ1, TR, TR + 1.1, wood, { o: .45 });
sign('LOOKOUT', 2.2, TM, DY - .58, TZ0 - .04, Math.PI);

// the yard behind: a fence with a gate, a path to the door and the stairs, a flag, a few crates
const FX = 27, FZ = 38.2;
railing(-FX, FZ, -1.7, FZ, 0, [true, false], 1.1); railing(1.7, FZ, FX, FZ, 0, [false, true], 1.1);
for (const s of [-1, 1]) { railing(s * FX, FZ, s * FX, FL - 2, 0, [false, true], 1.1); railing(s * FX, FL - 2, s * (BO + .1), FL - 2, 0, [false, true], 1.1); slab(s * 1.7 - .12, s * 1.7 + .12, FZ - .12, FZ + .12, 0, 3.3, beam); }
slab(-1.82, 1.82, FZ - .1, FZ + .1, 3.05, 3.3, beam); sign('TARGET RANGE', 3, 0, 3.63, FZ, 0, '#f2e4c2', '#4a2c1a', true);
flat(-1.2, 1.2, HZ1, 41, pathD, .02, 1); flat(1.2, TX0 + 2, TZ1 + 6.3, TZ1 + 8, pathD, .02, 1);
slab(-23.3, -22.7, FL + 3.7, FL + 4.3, 0, .3, sleeper); slab(-23.06, -22.94, FL + 3.94, FL + 4.06, .3, 7, beam); piece(1.2, .7, .04, red, -22.34, 6.55, FL + 4);
crate(-22, FL + 8, 1.1, 0, false); crate(-23.2, FL + 8.3, .9, 0, false); crate(-22.1, FL + 8.1, .8, 1.1, false); barrel(-24.4, FL + 7.5, 0, null); barrel(-24.2, FL + 8.6, 0, null);
K.finish(m => m.material === glowMat);

// trees and bushes round it all, clear of the range, the yard and the way in
const clear = (x, z, r) => !(Math.abs(x) < FX + 2 + r && z > BACK - 12 - r && z < FZ + 2 + r) && !(Math.abs(x) < 2.5 + r && z >= FZ);
function scatter(n, r, R) { const out = []; while (out.length < n) { const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R; if (clear(x, z, r)) out.push([x, z]); } return out; }
const trunks = [], leaves = [], near = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 44; // near ones sit square with hitboxes, far ones turn
for (const [x, z] of [...scatter(50, 1.6, 45), ...scatter(70, 1.6, 120)]) {
  const s = .8 + rnd() * .7, h = 2.6 * s, turn = rnd() * Math.PI, ry = near(x, z) ? 0 : turn, c = LEAF_TINTS[rnd() * LEAF_TINTS.length | 0];
  const t = [x, h / 2, z, .6 * s, h, .6 * s, ry, 0xffffff], l = [[x, h + 1 * s, z, 2.8 * s, 2.4 * s, 2.8 * s, ry, c], [x, h + 2.6 * s, z, 1.7 * s, 1.2 * s, 1.7 * s, ry, c]];
  trunks.push(t); leaves.push(...l);
  if (near(x, z)) { boxSolids([t], 'wood'); boxSolids(l, 'grass'); }
}
instanced(unit, barkMat, trunks); instanced(unit, leafMat, leaves);
const bushes = scatter(40, 1.2, 60).map(([x, z]) => { const w = 1.2 + rnd(), h = .8 + rnd() * .5, d = w * (.8 + rnd() * .4), turn = rnd() * Math.PI; return [x, h / 2, z, w, h, d, near(x, z) ? 0 : turn, LEAF_TINTS[rnd() * LEAF_TINTS.length | 0]]; });
instanced(unit, leafMat, bushes); boxSolids(bushes.filter(([x, , z]) => near(x, z)), 'grass');
const tuft = (x, y, z, k = 1) => { const s = (.8 + rnd() * .6) * k; return [x, y, z, 1.1 * s, 1 * s, 1, rnd() * Math.PI, LEAF_TINTS[rnd() * LEAF_TINTS.length | 0]]; };
grassTufts([...scatter(500, .3, 60).map(([x, z]) => tuft(x, 0, z)),
  ...Array.from({ length: 70 }, () => tuft((rnd() < .5 ? -1 : 1) * (B0 + .35 + rnd() * .5), BH, WB + rnd() * (ZT - .6 - WB), .7)), // along the tops of the banks
  ...Array.from({ length: 36 }, () => tuft((rnd() * 2 - 1) * (MX - .6), MH, MZ1 + .45 + rnd() * .6, .7)), // and the mound
  ...[-14, -7, 0, 7, 14].flatMap(x => Array.from({ length: 26 }, () => tuft(x + (rnd() - .5) * .5, 0, BACK + 5 + rnd() * (FL - 9 - BACK), .4))), // short grass between the lanes
  ...Array.from({ length: 60 }, () => tuft((rnd() * 2 - 1) * (FX - .6), 0, FZ - .5 - rnd() * .5, .6))]); // and along the fence
addSky(seeded(909), [-14, 18, 30], 14, 45, 140, 38, 52);
{ // far off: low hills all round, and a snowy range rising behind the targets
  const fr = seeded(1909), F = MAPS.range.env.fog;
  farRange(114, fr, { lo: 3, hi: 10, mat: farMat(0x5f8a4a, F, .58) });
  farRange(130, fr, { lo: 9, hi: 20, peaks: 3, peak: 14, mat: farMat(0x6f86a6, F, .46), snow: farMat(0xffffff, F, .22), snowAt: 21, where: a => .5 + .5 * Math.max(0, -Math.sin(a)) });
}
});
