// player characters, built from a look and painted onto a 64x64 skin

const mouthOf = L => L.mouth ?? (L.girl ? 'small' : 'wide');
const browsOf = L => L.brows ?? (L.girl ? 'soft' : 'full');

const SKIN_TONES = [[247, 214, 186], [232, 190, 152], [214, 163, 124], [184, 128, 90], [140, 92, 60], [94, 62, 42]];
const HAIR_COLS = { black: [34, 29, 29], dark: [64, 42, 26], brown: [104, 70, 40], auburn: [124, 56, 34], ginger: [186, 94, 46], blonde: [212, 176, 104] };
const EYE_COLS = { blue: [45, 95, 168], brown: [92, 58, 34], green: [60, 124, 70], dark: [42, 36, 32] };

// hairstyles: how far the hair comes down each column
const HAIRSTYLES = {
  short: { front: [3, 2, 2, 2, 2, 2, 2, 3], side: [3, 3, 3, 3, 4, 5, 6, 6], back: [6, 7, 8, 8, 8, 8, 7, 6] },
  buzz:  { front: [2, 1, 1, 1, 1, 1, 1, 2], side: [2, 2, 2, 2, 3, 3, 3, 4], back: [4, 5, 5, 5, 5, 5, 5, 4], thin: true },
  side:  { front: [3, 3, 3, 3, 3, 2, 2, 3], side: [3, 3, 3, 4, 4, 4, 5, 5], back: [5, 6, 6, 6, 6, 6, 6, 5], part: 2 },
  curly: { front: [3, 2, 3, 2, 2, 3, 2, 3], side: [3, 3, 4, 4, 5, 5, 6, 6], back: [6, 7, 7, 7, 7, 7, 7, 6], curls: true },
  long:  { front: [8, 3, 2, 2, 2, 2, 3, 8], side: [8, 8, 8, 8, 8, 8, 8, 8], back: [8, 8, 8, 8, 8, 8, 8, 8], body: [5, 6, 6, 6, 6, 6, 6, 5] },
  bob:   { front: [7, 3, 3, 3, 3, 3, 3, 7], side: [7, 6, 6, 6, 7, 7, 7, 7], back: [7, 8, 8, 8, 8, 8, 8, 7] },
};
const seamHair = H => { H.front[0] = H.front[7] = H.side[0]; H.back[0] = H.back[7] = H.side[7]; };
Object.values(HAIRSTYLES).forEach(seamHair);

// starting looks
const PRESETS = [
  { name: 'STRIKER', look: { skin: 3, eyes: 'brown', hair: 'short', hairC: 'black', top: 'jacket', topC: 0x2fae5a, top2: 0xf2f2f2, bottom: 'pants', bottomC: 0x2a2a2a, shoes: 'sneakers', shoeC: 0xf2f2f2, extra: 'headband', bandC: 0xf2f2f2 } },
  { name: 'CLASSIC', look: { skin: 2, eyes: 'blue', hair: 'short', hairC: 'dark', top: 'tee', topC: 0x1c9e98, bottom: 'pants', bottomC: 0x2c3e80, shoes: 'plain', shoeC: 0x3a3a40, extra: 'badge' } },
  { name: 'HOODIE', look: { skin: 1, eyes: 'brown', hair: 'short', hairC: 'black', top: 'hoodie', topC: 0x33363d, top2: 0xdddddd, bottom: 'pants', bottomC: 0x3d5a8c, shoes: 'sneakers', shoeC: 0xb8342c } },
  { name: 'BOB', look: { skin: 0, girl: true, eyes: 'green', bigEyes: true, hair: 'bob', hairC: 'blonde', top: 'tee', topC: 0xd4577a, bottom: 'pants', bottomC: 0x3f5f99, shoes: 'sneakers', shoeC: 0xf0f0f0 } },
  { name: 'JACKET', look: { skin: 3, eyes: 'brown', hair: 'side', hairC: 'brown', top: 'jacket', topC: 0x5a3a24, top2: 0xe6e6e6, bottom: 'pants', bottomC: 0x2e2e34, shoes: 'boots', shoeC: 0x4a3020, extra: 'stubble' } },
  { name: 'LONG HAIR', look: { skin: 4, girl: true, eyes: 'dark', hair: 'long', hairC: 'black', top: 'long', topC: 0x6a4fb0, bottom: 'pants', bottomC: 0x2a2f3a, shoes: 'plain', shoeC: 0x26262a } },
  { name: 'CURLY', look: { skin: 5, eyes: 'dark', hair: 'curly', hairC: 'black', top: 'tank', topC: 0xe8c33a, bottom: 'shorts', bottomC: 0x3a4a5a, shoes: 'sneakers', shoeC: 0x2a2a2e } },
  { name: 'GLASSES', look: { skin: 1, girl: true, eyes: 'blue', hair: 'curly', hairC: 'auburn', top: 'hoodie', topC: 0x4f8a5a, top2: 0xf2f2f2, bottom: 'shorts', bottomC: 0x2f3440, shoes: 'sneakers', shoeC: 0xe8e8e8, extra: 'glasses' } },
  { name: 'BEARD', look: { skin: 2, eyes: 'green', hair: 'buzz', hairC: 'ginger', top: 'long', topC: 0x8a2e2e, bottom: 'pants', bottomC: 0x4b4033, shoes: 'boots', shoeC: 0x3a2618, extra: 'beard' } },
];
// secret skins, only from codes
const SECRET_OWNER = { evergreen: { id: 3, user: 'victor' } }; // a skin that belongs to one account
const SECRETS = {
  creature: { name: "VICTOR'S CREATURE", sk: [204, 192, 128], sleeve: 8, eye: 0xb4ecff, zap: 0xcdf3ff, paint: paintCreature,
    look: { skin: 2, eyes: 'blue', hair: 'long', hairC: 'black', top: 'jacket', topC: 0x3a3630, top2: 0xb3a88e, bottom: 'pants', bottomC: 0x2f2b27, shoes: 'boots', shoeC: 0x2a2119, secret: 'creature' } },
  evergreen: { name: 'EVERGREEN', sk: [178, 130, 106], eye: 0x3dff6a, halo: false, eyes: [[2, 4, 1], [5, 4, 1]], whites: [[1, 4], [6, 4]], glint: 0xffcc33, star: [0, 3.5, 2], sheen: 0xffd36a, paint: paintEvergreen,
    look: { skin: 2, eyes: 'green', brows: 'none', hair: 'side', hairC: 'dark', top: 'long', topC: 0x19a020, top2: 0xebebeb, bottom: 'pants', bottomC: 0x4d4d4d, shoes: 'plain', shoeC: 0x3d3d3d, secret: 'evergreen' } },
  // from the Christmas presents (season.js), not a code (event: its season): icing eyes that glow, gumdrops standing out from its chest, a glint of sugar now and then
  gingerbread: { name: 'GINGERBREAD', event: 'xmas26', sk: [178, 114, 62], sleeve: 0, eye: 0xfff3d6, halo: false, glint: 0xffffff, drops: [[3, 2, 0xd63438], [3, 5, 0x3caa5a], [3, 8, 0xd63438]], paint: paintGingerbread,
    look: { skin: 4, eyes: 'dark', brows: 'none', hair: 'buzz', hairC: 'brown', top: 'tee', topC: 0xb2723e, bottom: 'pants', bottomC: 0xb2723e, shoes: 'plain', shoeC: 0xb2723e, secret: 'gingerbread' } },
};

// seeded random so a look always paints the same
function charRng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const strSeed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const hexRGB = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const mixC = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const shadeC = (c, k) => c.map(v => v + k);

// where each face of a box sits on the skin
const regions = (u, v, w, h, d) => ({
  top: [u + d, v, w, d], bottom: [u + d + w, v, w, d],
  right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + d * 2 + w, v + d, w, h],
});
const PARTS = {
  head: [0, 0, 8, 8, 8], body: [16, 16, 8, 12, 4], neck: [32, 0, 4, 1, 4],
  legR: [0, 16, 4, 12, 4], legL: [16, 48, 4, 12, 4], armR: [40, 16, 4, 12, 4], armL: [32, 48, 4, 12, 4],
};

// drawn skins (look.px, base64): 32 colours, then 6 bits for each pixel the model uses (0 empty, 1-32 a colour)
const DRAW_MAX = 10, PX_MAX = 3800, DRAW_PRICE = 20;
let pxMask = null, pxList = null; // which of the 64x64 pixels are on the model
function pxCells() {
  if (pxList) return pxList;
  pxMask = new Uint8Array(4096);
  for (const [u, v, w, h, d] of Object.values(PARTS)) for (const [fx, fy, fw, fh] of Object.values(regions(u, v, w, h, d))) for (let y = fy; y < fy + fh; y++) for (let x = fx; x < fx + fw; x++) pxMask[y * 64 + x] = 1;
  pxList = []; pxMask.forEach((m, i) => { if (m) pxList.push(i); });
  return pxList;
}
function encodePx(pal, idx) { // pal: 32 colours, idx: 4096 values
  const cells = pxCells(), b = [33]; for (const c of pal) b.push(c >> 16 & 255, c >> 8 & 255, c & 255);
  let acc = 0, n = 0;
  for (const i of cells) { acc = acc << 6 | Math.min(32, idx[i]); n += 6; while (n >= 8) { n -= 8; b.push(acc >> n & 255); } acc &= (1 << n) - 1; }
  if (n) b.push(acc << (8 - n) & 255);
  let bin = ''; for (const v of b) bin += String.fromCharCode(v); return btoa(bin);
}
function decodePx(px) {
  try {
    const bin = atob(px), cells = pxCells(), pal = [], idx = new Uint8Array(4096);
    if (bin.charCodeAt(0) !== 33 || bin.length < 97 + Math.ceil(cells.length * 6 / 8)) return null;
    for (let k = 0; k < 32; k++) pal.push(bin.charCodeAt(1 + k * 3) << 16 | bin.charCodeAt(2 + k * 3) << 8 | bin.charCodeAt(3 + k * 3));
    let j = 97, acc = 0, n = 0;
    for (const i of cells) { while (n < 6) { acc = acc << 8 | bin.charCodeAt(j++); n += 8; } n -= 6; const v = acc >> n & 63; acc &= (1 << n) - 1; if (v > 32) return null; idx[i] = v; }
    return { pal, idx };
  } catch { return null; }
}
function drawPx(g, d) {
  const im = g.createImageData(64, 64);
  d.idx.forEach((v, i) => { if (!v) return; const c = d.pal[v - 1]; im.data.set([c >> 16 & 255, c >> 8 & 255, c & 255, 255], i * 4); });
  g.putImageData(im, 0, 0);
}
// on CrazyGames you only ever see your own drawn skin; everyone else shows their normal look there
const pxShown = L => typeof L.px === 'string' && (!CG_ON || L.px === prof.look?.px);
function makeSkin(look) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const d = pxShown(look) && decodePx(look.px);
  if (d) drawPx(c.getContext('2d'), d); else paintSkin(c.getContext('2d'), look, charRng(strSeed(JSON.stringify(look))));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const skinCache = new Map();
function skinTexture(look) {
  const key = (pxShown(look) ? 'd' : '') + JSON.stringify(look);
  if (!skinCache.has(key)) skinCache.set(key, makeSkin(look));
  return skinCache.get(key);
}
// big eyes need room under the hair and no glasses
const bigEyesFit = L => L.extra !== 'glasses' && [1, 2, 5, 6].every(x => (HAIRSTYLES[L.hair] ?? HAIRSTYLES.short).front[x] <= 3);

function paintSkin(g, L, rnd) {
  const S = SECRETS[L.secret], SK = S?.sk ?? SKIN_TONES[L.skin ?? 2], HC = HAIR_COLS[L.hairC] ?? HAIR_COLS.dark, EYE = EYE_COLS[L.eyes] ?? EYE_COLS.blue;
  const TOP = hexRGB(L.topC ?? 0x1c9e98), TOP2 = hexRGB(L.top2 ?? 0xe6e6e6), BOT = hexRGB(L.bottomC ?? 0x2c3e80), SHOE = hexRGB(L.shoeC ?? 0x3a3a40);
  const H = HAIRSTYLES[L.hair] ?? HAIRSTYLES.short;
  const px = (x, y, col, v = 0) => { const k = (rnd() - .5) * v; g.fillStyle = `rgb(${col[0] + k | 0},${col[1] + k | 0},${col[2] + k | 0})`; g.fillRect(x, y, 1, 1); };
  const fill = ([x0, y0, w, h], col, v) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x0 + x, y0 + y, col, v); };
  const at = (r, x, y, col, v) => { if (x >= 0 && y >= 0 && x < r[2] && y < r[3]) px(r[0] + x, r[1] + y, col, v); };
  const hairPx = (r, x, y, edge) => {
    let col = H.thin ? mixC(HC, SK, .4) : HC;
    if (H.curls && rnd() < .35) col = shadeC(col, 12);
    else if (!H.curls && x % 3 === 1) col = shadeC(col, -8);
    if (edge) col = shadeC(col, -10);
    at(r, x, y, col, 16);
  };

  // ---- head ----
  const head = regions(...PARTS.head.slice(0, 2), 8, 8, 8);
  for (const f of ['front', 'back', 'left', 'right']) fill(head[f], SK, 10);
  // under the chin
  const HB = head.bottom;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const neck = x >= 2 && x <= 5 && y >= 2 && y <= 6;
    at(HB, x, y, shadeC(SK, neck ? -8 : 6), 8);
  }
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) hairPx(head.top, x, y, false);
  if (H.part !== undefined) for (let y = 0; y < 8; y++) at(head.top, H.part, y, shadeC(HC, -22), 6); // hair parting
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < H.front[x]; y++) hairPx(head.front, x, y, y === H.front[x] - 1);
    for (let y = 0; y < H.back[x]; y++) hairPx(head.back, x, y, y === H.back[x] - 1);
  }
  for (let c = 0; c < 8; c++) { // sides
    for (let y = 0; y < H.side[c]; y++) { hairPx(head.right, 7 - c, y, y === H.side[c] - 1); hairPx(head.left, c, y, y === H.side[c] - 1); }
    if (c === 3 && H.side[3] <= 4) { at(head.right, 4, 4, shadeC(SK, -26), 6); at(head.right, 4, 5, shadeC(SK, -26), 6); at(head.left, 3, 4, shadeC(SK, -26), 6); at(head.left, 3, 5, shadeC(SK, -26), 6); } // ears
  }

  for (let i = 0; i < 8; i++) {
    if (H.back[7 - i] >= 8) hairPx(HB, i, 7, false);
    if (H.side[i] >= 8) { hairPx(HB, 0, i, false); hairPx(HB, 7, i, false); }
    if (H.front[i] >= 8) hairPx(HB, i, 0, false);
  }

  // face
  const F = head.front, open = (x, y) => H.front[x] <= y;
  const tall = L.bigEyes && bigEyesFit(L), brows = browsOf(L), small = mouthOf(L) === 'small';
  const br = tall ? 2 : 3; // brow row
  if (tall) { at(F, 1, 3, [240, 240, 240]); at(F, 2, 3, shadeC(EYE, -22)); at(F, 5, 3, shadeC(EYE, -22)); at(F, 6, 3, [240, 240, 240]); }
  if (brows !== 'none') {
    const brow = brows === 'soft' ? mixC(shadeC(HC, -20), SK, .4) : shadeC(HC, -6);
    for (const x of [1, 2, 5, 6]) if (open(x, br)) at(F, x, br, brow, brows === 'soft' ? 4 : 6);
  }
  at(F, 1, 4, [250, 250, 250]); at(F, 2, 4, EYE); at(F, 5, 4, EYE); at(F, 6, 4, [250, 250, 250]);
  at(F, 3, 5, shadeC(SK, small ? -14 : -24)); at(F, 4, 5, shadeC(SK, small ? -14 : -24)); // nose
  if (small) { at(F, 3, 6, mixC(SK, [196, 72, 92], .55)); at(F, 4, 6, mixC(SK, [196, 72, 92], .55)); }
  else for (let x = 2; x < 6; x++) at(F, x, 6, mixC(SK, [120, 48, 42], .5));

  // ---- body ----
  const body = regions(...PARTS.body.slice(0, 2), 8, 12, 4), longTop = L.top === 'hoodie' || L.top === 'jacket';
  const topRows = longTop ? 11 : 10;
  for (const f of ['front', 'back', 'left', 'right']) {
    const r = body[f];
    for (let y = 0; y < 12; y++) for (let x = 0; x < r[2]; x++) {
      if (y < topRows) at(r, x, y, y === topRows - 1 ? shadeC(TOP, -26) : TOP, 20);
      else at(r, x, y, y === 10 && !longTop ? shadeC(BOT, -30) : BOT, 14);
    }
  }
  // shoulders
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
    const neck = x >= 2 && x <= 5 && y >= 1 && y <= 2, collar = x >= 2 && x <= 5 && !neck;
    const tankSkin = L.top === 'tank' && x >= 2 && x <= 5;
    at(body.top, x, y, neck ? shadeC(SK, -24) : tankSkin ? SK : collar ? shadeC(TOP, -18) : x === 0 || x === 7 ? shadeC(TOP, 10) : TOP, 12);
  }
  // seat of the pants
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++)
    at(body.bottom, x, y, x === 3 || x === 4 ? shadeC(BOT, -26) : x === 0 || x === 7 || y === 0 || y === 3 ? shadeC(BOT, -12) : BOT, 12);
  const BF = body.front, BB = body.back;
  if (L.top === 'tee' || L.top === 'long') { at(BF, 3, 0, SK, 8); at(BF, 4, 0, SK, 8); }
  if (L.top === 'tank') {
    for (let x = 2; x < 6; x++) { at(BF, x, 0, SK, 8); at(BB, x, 0, SK, 8); }
    at(BF, 3, 1, SK, 8); at(BF, 4, 1, SK, 8);
    for (const f of ['left', 'right']) for (let x = 0; x < 4; x++) { at(body[f], x, 0, SK, 8); at(body[f], x, 1, SK, 8); }
  }
  if (L.top === 'hoodie') {
    for (let x = 1; x < 7; x++) for (let y = 7; y < 10; y++) at(BF, x, y, shadeC(TOP, y === 7 ? -30 : -14), 14); // front pocket
    for (let y = 1; y < 4; y++) { at(BF, 2, y, y === 3 ? shadeC(TOP2, -30) : TOP2, 8); at(BF, 5, y, y === 3 ? shadeC(TOP2, -30) : TOP2, 8); } // strings
    at(BF, 3, 0, SK, 8); at(BF, 4, 0, SK, 8);
    const hood = [shadeC(TOP, 18), shadeC(TOP, 14), shadeC(TOP, -20)]; // hood folded down
    hood.forEach((col, y) => { for (let x = 0; x < 8; x++) at(BB, x, y, col, 12); at(body.right, 0, y, col, 12); at(body.left, 3, y, col, 12); });
  }
  if (L.top === 'jacket') {
    for (let y = 0; y < 10; y++) for (let x = 2; x < 6; x++) at(BF, x, y, TOP2, 12); // shirt underneath
    for (let y = 0; y < 11; y++) { at(BF, 2, y, shadeC(TOP, -22), 10); at(BF, 5, y, shadeC(TOP, -22), 10); } // open edges
    at(BF, 1, 0, shadeC(TOP, 22)); at(BF, 6, 0, shadeC(TOP, 22)); at(BF, 1, 1, shadeC(TOP, 22)); at(BF, 6, 1, shadeC(TOP, 22)); // collar
  }
  if (L.extra === 'badge') { at(BF, 5, 3, [255, 210, 63]); at(BF, 6, 3, [255, 210, 63]); at(BF, 5, 4, [255, 210, 63]); at(BF, 6, 4, [184, 144, 31]); }
  if (H.body) {
    for (let x = 0; x < 8; x++) for (let y = 0; y < H.body[x]; y++) hairPx(BB, x, y, y === H.body[x] - 1);
    for (let y = 0; y < H.body[0]; y++) hairPx(body.left, 3, y, y === H.body[0] - 1);
    for (let y = 0; y < H.body[7]; y++) hairPx(body.right, 0, y, y === H.body[7] - 1);
  }

  // ---- neck ----
  const neck = regions(...PARTS.neck.slice(0, 2), 4, 1, 4), nk = shadeC(SK, -18);
  for (const f of ['front', 'left', 'right', 'top', 'bottom']) fill(neck[f], nk, 8);
  fill(neck.back, shadeC(SK, -24), 8);
  if (H.body) { for (let x = 0; x < 4; x++) hairPx(neck.back, x, 0, false); hairPx(neck.left, 3, 0, false); hairPx(neck.right, 0, 0, false); }
  else if (L.top === 'hoodie') { for (let x = 0; x < 4; x++) at(neck.back, x, 0, shadeC(TOP, 18), 12); at(neck.left, 3, 0, shadeC(TOP, 18), 12); at(neck.right, 0, 0, shadeC(TOP, 18), 12); }

  // ---- arms ----
  const sleeve = S?.sleeve ?? { tee: 4, long: 11, tank: 0, hoodie: 11, jacket: 11 }[L.top] ?? 4;
  for (const p of ['armR', 'armL']) {
    const r = regions(PARTS[p][0], PARTS[p][1], 4, 12, 4);
    for (const f of ['front', 'back', 'left', 'right']) for (let y = 0; y < 12; y++) for (let x = 0; x < r[f][2]; x++) {
      if (y < sleeve) at(r[f], x, y, y === sleeve - 1 && sleeve > 0 ? shadeC(TOP, -26) : TOP, 20);
      else at(r[f], x, y, SK, 10);
    }
    const sh = sleeve ? TOP : SK;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) at(r.top, x, y, x % 3 && y % 3 ? shadeC(sh, 10) : shadeC(sh, -10), 10);
    // fist
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++)
      at(r.bottom, x, y, y === 0 ? shadeC(SK, -6) : y === 1 ? shadeC(SK, x % 2 ? -26 : -16) : shadeC(SK, -20), 6);
  }

  // ---- legs ----
  const legTo = L.bottom === 'shorts' ? 5 : 10, shoeFrom = L.shoes === 'boots' ? 8 : 10;
  for (const p of ['legR', 'legL']) {
    const r = regions(PARTS[p][0], PARTS[p][1], 4, 12, 4);
    for (const f of ['front', 'back', 'left', 'right']) for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) {
      if (y >= shoeFrom) at(r[f], x, y, L.shoes === 'sneakers' && y === 11 ? [232, 232, 232] : L.shoes === 'boots' && y === shoeFrom ? shadeC(SHOE, 16) : SHOE, 12);
      else if (y < legTo) at(r[f], x, y, y === legTo - 1 && L.bottom === 'shorts' ? shadeC(BOT, -24) : BOT, 14);
      else at(r[f], x, y, SK, 10);
    }
    if (L.shoes === 'sneakers') { at(r.front, 1, 10, [235, 235, 235]); at(r.front, 2, 10, [235, 235, 235]); } // laces
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) at(r.top, x, y, x === 0 || x === 3 ? shadeC(BOT, -10) : BOT, 12);
    // soles
    const sole = L.shoes === 'sneakers' ? [226, 226, 226] : shadeC(SHOE, -14);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const rim = x === 0 || x === 3 || y === 0;
      at(r.bottom, x, y, rim ? shadeC(sole, 10) : y === 3 ? shadeC(sole, -22) : y === 1 ? shadeC(sole, -14) : sole, 6);
    }
  }

  // ---- extras painted on top ----
  const sideFront = (c, y, col, v) => { at(head.right, 7 - c, y, col, v); at(head.left, c, y, col, v); };
  if (L.extra === 'glasses') {
    const fr = [30, 30, 34];
    for (const x of [1, 2, 5, 6]) at(F, x, 3, fr);
    for (const x of [0, 3, 4, 7]) at(F, x, 4, fr);
    for (let c = 0; c < 3; c++) sideFront(c, 4, fr);
  }
  if (L.extra === 'stubble' || L.extra === 'beard') {
    const beard = L.extra === 'beard', col = beard ? mixC(HC, SK, .15) : mixC(SK, HC, .3), fade = mixC(col, SK, .5);
    const bpx = (put, col) => { const r = rnd(); put(r < .2 ? shadeC(col, -10) : r > .85 ? shadeC(col, 8) : col); };
    for (const x of [0, 1, 6, 7]) bpx(c => at(F, x, 6, c, 8), col);
    for (let x = 0; x < 8; x++) bpx(c => at(F, x, 7, c, 8), col);
    if (beard) for (const x of [0, 7]) at(F, x, 5, fade, 6);
    // thinner toward the ears
    const jaw = beard ? [[5, 6, 7], [6, 7], [6, 7], [7]] : [[6, 7], [7], [7]];
    jaw.forEach((rows, c) => rows.forEach((y, i) => {
      const last = c === jaw.length - 1 || (i === 0 && rows.length > 1 && y === 5);
      bpx(k => sideFront(c, y, k, 8), last ? fade : col);
    }));
    // under the chin
    const under = beard ? [8, 8, 6] : [8, 4];
    under.forEach((w, y) => { for (let x = (8 - w) / 2; x < (8 + w) / 2; x++) bpx(k => at(HB, x, y, k, 8), y === under.length - 1 ? fade : col); });
    for (let y = 0; y < jaw.length; y++) { bpx(k => at(HB, 0, y, k, 8), y === jaw.length - 1 ? fade : col); bpx(k => at(HB, 7, y, k, 8), y === jaw.length - 1 ? fade : col); }
  }
  if (L.extra === 'freckles') for (const [x, y] of [[1, 5], [2, 6], [5, 5], [6, 6], [0, 5], [7, 5]]) at(F, x, y, shadeC(SK, -32), 6);
  if (L.extra === 'headband') {
    const band = hexRGB(L.bandC ?? L.top2 ?? 0xd23a3a);
    for (let x = 0; x < 8; x++) { at(F, x, 2, band, 10); at(head.back, x, 2, band, 10); }
    for (let c = 0; c < 8; c++) sideFront(c, 2, band, 10);
  }
  S?.paint({ at, px, F, head, body, neck, limb: p => regions(PARTS[p][0], PARTS[p][1], 4, 12, 4), SK, TOP, BOT, SHOE, rnd });
}

// the Creature: patched yellow skin, stitches, black lips, a ragged coat
function paintCreature({ at, F, head, body, neck, limb, SK, TOP, BOT, SHOE, rnd }) {
  const ST = [50, 34, 32], SC = [150, 98, 84], seam = (r, x, y) => at(r, x, y, (x + y) % 2 ? SC : ST, 6);
  for (let x = 2; x < 6; x++) seam(F, x, 2); // forehead
  for (const x of [1, 6]) at(F, x, 4, [208, 198, 162], 4); // dun sockets
  for (const x of [2, 5]) at(F, x, 4, [180, 236, 255]);
  for (const x of [1, 2, 5, 6]) at(F, x, 5, [158, 140, 100], 6); // sunken
  for (let x = 2; x < 6; x++) at(F, x, 6, x === 2 || x === 5 ? [96, 74, 62] : [32, 24, 26]); // black lips
  seam(F, 6, 6); seam(F, 6, 7);
  // lustrous hair
  for (const r of [head.top, head.back, head.left, head.right]) for (let k = 0; k < 4; k++) at(r, rnd() * 8 | 0, rnd() * 8 | 0, [54, 56, 72], 8);
  for (const f of ['front', 'left', 'right']) for (let x = 0; x < 4; x++) seam(neck[f], x, 0);
  // open collar and a rope belt
  const B = body;
  for (let y = 0; y < 3; y++) for (const x of [3, 4]) at(B.front, x, y, y === 1 ? (x === 3 ? ST : SC) : SK, 8);
  for (let x = 2; x < 6; x++) at(B.front, x, 8, x % 2 ? [150, 120, 74] : [118, 92, 56], 6);
  // ragged hem, tears and a patch
  for (const f of ['front', 'back', 'left', 'right']) for (let x = 0; x < B[f][2]; x++) {
    if (rnd() < .45) at(B[f], x, 10, shadeC(BOT, -8), 8);
    if (rnd() < .15) at(B[f], x, 6 + (rnd() * 3 | 0), shadeC(TOP, -30), 6);
  }
  for (let y = 3; y < 6; y++) for (let x = 1; x < 4; x++) at(B.back, x, y, y === 3 || x === 1 ? [60, 48, 34] : [96, 78, 54], 8);
  // sleeves torn short, stitched wrists, a grafted hand
  for (const p of ['armR', 'armL']) {
    const r = limb(p);
    for (const f of ['front', 'back', 'left', 'right']) for (let x = 0; x < 4; x++) {
      if ((x + (p === 'armL')) % 2) at(r[f], x, 7, SK, 8);
      seam(r[f], x, 9);
      if (p === 'armL') for (const y of [10, 11]) at(r[f], x, y, mixC(SK, [168, 150, 118], .45), 8);
    }
  }
  // patched trousers, scuffed boots
  for (const p of ['legR', 'legL']) {
    const r = limb(p);
    if (p === 'legR') for (const [x, y] of [[1, 4], [2, 4], [1, 5], [2, 5]]) at(r.front, x, y, [78, 64, 48], 6);
    for (const f of ['front', 'back', 'left', 'right']) for (let x = 0; x < 4; x++) {
      if (rnd() < .3) at(r[f], x, 7, shadeC(BOT, -16), 6);
      if (rnd() < .3) at(r[f], x, 9 + (rnd() * 3 | 0), shadeC(SHOE, 18), 6);
    }
  }
}

// Gingerbread: baked brown all over, icing piped round the wrists, ankles and hem, gumdrop buttons, an icing smile
function paintGingerbread({ at, F, head, body, neck, limb }) {
  const G = [178, 114, 62], GD = [156, 96, 50], IC = [250, 246, 238], RED = [214, 52, 56], GRN = [60, 170, 90];
  const fill = (r, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) at(r, x, y, (x * 5 + y * 3) % 7 ? G : GD, 8); };
  for (const r of [F, head.top, head.back, head.left, head.right]) fill(r, 8, 8);
  for (const f of ['front', 'back', 'left', 'right']) { fill(body[f], body[f][2], 12); fill(neck[f], neck[f][2], neck[f][3]); }
  for (const x of [2, 5]) at(F, x, 4, IC); // icing eyes
  for (const [x, y] of [[1, 5], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5]]) at(F, x, y, IC); // and a smile
  for (const x of [0, 7]) for (const y of [0, 1]) at(F, x, y, IC); // piped corners
  [[2, RED], [5, GRN], [8, RED]].forEach(([y, c]) => { at(body.front, 3, y, c); at(body.front, 4, y, c); }); // gumdrop buttons
  for (const f of ['front', 'back', 'left', 'right']) for (let x = 0; x < body[f][2]; x++) at(body[f], x, 10 + x % 2, IC); // a wavy hem
  for (const p of ['armR', 'armL', 'legR', 'legL']) { const r = limb(p); for (const f of ['front', 'back', 'left', 'right']) { fill(r[f], 4, 12); for (let x = 0; x < 4; x++) at(r[f], x, 9 + x % 2, IC); } }
}

// Evergreen: a knitted jumper with a gold-starred tree; its green follows the shirt colour so teams still read
const EVERGREEN_PX = 'IU1NTRmgICK6K93e3uvr666vsB+4KD09PWtraz8/P7m6upZfQSgoKKp9ZpZvWykpKWpAMNLS0lExJczOz4dVO8jHx9maHP/POgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQQQTTTTVBxxxxx1AQQQQQQQUhEhEU0UwQQQTTTTRgggggghgQQQQQQQREhEkU0UwQQQTTTTVAggggglAQQQQQQQUhEhE0U0QQQQTTTTRhxxxxxxgQQQQQQQREhEk0U0QQUAQQQQQSAQQQQSFhlhhRBRBBRBRlhllBRBRRBVBixixBRBRixixBRBQUEAQQQQQSAQQQQQRwhwgwgwgwgwhwhwgwgwgwgwgwgwgwgwgwgwgwgwgUAQQQQQQSAQQQQQQhwhwgwmFwwgwhwhwgwgwgwgwgwgwgwhwgwgwgwgwUAQQQQQQSAQQQQQRwhwgwgxRAgwhwhwgwgwgwgwixixhRBRCxixhBRBQUAQQQQQQQSASCCCAhwhwgxRRRAgwhwhwgwgwgwgxixixBRBRixixRBRAUAQQSCAQSCASCCCBwhwgwgxRAgwhwhwgwgwgwgwixixhRBRCxixhBRBQUAQQQQQQSAQQQQQQhwhwgxRRRAgwhwhwgwgwgwgwgwgwgwgwgwgwwgwgQQQQQQQQSAQQQQQRwhwgxRRRRRAhwhwgwgwgwgwgwgwgwgwgwgwggwgwQQQQQQQQQQQQQQQQhwhwgwkUQwgwhwhwgwgwgwgxixixBRBRixixRBRCigQQQQQQQSiiSSSRwhwgwgwgwgwhwhwgwgwgwgwjDFTDjjjjDDDDjzjyiiiiSSSSiiiiSSSVhlhhVBRBBVBRlhllBRBRRBVDDFTDjjzlTFTDjzjyiiiiSSSSiiiiSSSQUAQQQQQQQSEAUAQQQQSEAQQTDDDDzjz1TDDDjzjwQQQTTTTREhEk0U0QQQQTTTTUhEhE0U0QQQQTTTTREhEkU0UwQQQTTTTUhEhEU0UwQSAQQQQQUAQSAQQSxixhRBRCxixhRBRAQSAQQQQQUEAQQQQQgwgwgwgwgwgwgwgwQSAQQQQQQUAQQQQQwgwgwgwgwgwgwgwgQSAQQQQQQUAQQQQRixixBRBRixixRBRASAQQQQQQQUASCCCCxixhRBRCxixhBRBQSCAQSCAQQUASCCCBixixBRBRixixRBRAQSAQQQQQQUAQQQQQwgwgwgwgwggggwgwQSAQQQQQQQQQQQQQgwgwgwgwgwgwwgwgQQQQQQQQQQQQQQQSxixhRBRCxixhBRBSigQQQQQQQSiiSSSTDDDDjjjjFTDDzjziiiiiSSSSiiiiSSSTFTFTjzjjFTDDzjziiiiiSSSSiiiiSSSTDDFTzzjzDDDDzjzg==';
const KNIT = [0x19a020, 0x22ba2b, 0x1fb828];
function paintEvergreen({ px, TOP }) {
  const d = decodePx(EVERGREEN_PX), k0 = hexRGB(KNIT[0]);
  const pal = d.pal.map(c => { const k = hexRGB(c); return KNIT.includes(c) ? TOP.map((v, i) => v + k[i] - k0[i]) : k; });
  d.idx.forEach((v, i) => { if (v) px(i % 64, i >> 6, pal[v - 1]); });
}

// a box textured with parts of the skin
const EPS = .02; // stops neighbouring pixels bleeding in
function skinBox(w, h, d, U, faces) {
  const geo = new THREE.BoxGeometry(w * U, h * U, d * U), uv = geo.attributes.uv;
  faces.forEach(([x, y, rw, rh], f) => {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k, a = uv.getX(i), b = uv.getY(i);
      uv.setXY(i, (x + EPS + a * (rw - 2 * EPS)) / 64, 1 - (y + EPS + (1 - b) * (rh - 2 * EPS)) / 64);
    }
  });
  return geo;
}
const partBox = (w, h, d, u, v, U) => { const R = regions(u, v, w, h, d); return skinBox(w, h, d, U, [R.left, R.right, R.top, R.bottom, R.front, R.back]); };

const LEG_SPREAD = .11; // legs tilt apart a little so boots don't touch
// build a character (U = one skin pixel in world units)
function buildChar(look, U = 1 / 16, own = false) {
  const mat = lam({ map: own ? makeSkin(look) : skinTexture(look) });
  const g = new THREE.Group();
  const mesh = (geo, parent, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * U, y * U, z * U); parent.add(m); return m; };
  const body = mesh(partBox(8, 12, 4, 16, 16, U), g, 0, 18, 0);
  const neck = mesh(partBox(4, 1, 4, 32, 0, U), g, 0, 24.5, 0);
  const headPiv = new THREE.Group(); headPiv.position.y = 25 * U; g.add(headPiv);
  const head = mesh(partBox(8, 8, 8, 0, 0, U), headPiv, 0, 4, 0); head.userData.head = true;
  const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x * U, y * U, 0); g.add(p); return p; };
  const armR = pivot(-6, 22), armL = pivot(6, 22), legR = pivot(-2, 12), legL = pivot(2, 12);
  legR.rotation.z = -LEG_SPREAD; legL.rotation.z = LEG_SPREAD;
  const armRM = mesh(partBox(4, 12, 4, 40, 16, U), armR, 0, -4, 0), armLM = mesh(partBox(4, 12, 4, 32, 48, U), armL, 0, -4, 0);
  const legRM = mesh(partBox(4, 12, 4, 0, 16, U), legR, 0, -6, 0), legLM = mesh(partBox(4, 12, 4, 16, 48, U), legL, 0, -6, 0);
  const parts = [head, neck, body, armRM, armLM, legRM, legLM];
  const ch = { g, head, headPiv, body, armR, armL, legR, legL, parts, mats: [mat], U, armor: null, boots: null, hat: null };
  const S = !pxShown(look) && SECRETS[look.secret];
  if (S && !S.plain) secretFx(ch, S);
  ch.dispose = () => { parts.forEach(m => m.geometry.dispose()); if (own) mat.map.dispose(); mat.dispose(); ch.armor?.mat.dispose(); ch.boots?.mat.dispose(); ch.hat?.mat.dispose(); ch.shine?.dispose(); ch.hat?.fx?.own?.dispose(); };
  return ch;
}

// secret skin effects: glowing eyes and sparks off the stitches
const EYE_GEO = new THREE.PlaneGeometry(1, 1), ZAP_BOX = new THREE.BoxGeometry(1, 1, 1), ZUP = new THREE.Vector3(0, 0, 1);
let haloTex = null;
// a soft round glow for sprites
function haloMap() {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); haloTex = new THREE.CanvasTexture(c);
  }
  return haloTex;
}
const secretGlow = (color, opacity) => new THREE.SpriteMaterial({ map: haloTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
function secretMats(S) {
  if (S.mats) return S.mats;
  haloMap();
  return S.mats = { eye: new THREE.MeshBasicMaterial({ color: S.eye }), halo: secretGlow(S.halo ?? S.eye, .55), white: S.whites && new THREE.MeshBasicMaterial({ color: 0xffffff }),
    zap: S.zap && new THREE.MeshBasicMaterial({ color: S.zap }),
    glint: S.glint && new THREE.MeshBasicMaterial({ color: S.glint }), core: S.glint && new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), glow: S.glint && secretGlow(S.glint, .8) };
}
function secretFx(ch, S) {
  const M = secretMats(S), U = ch.U, eyes = new THREE.Group();
  for (const [x, y, w] of S.eyes ?? [[2, 4, 1], [5, 4, 1]]) { // face pixels
    const cx = (x + w / 2 - 4) * U, cy = (3.5 - y) * U;
    const e = new THREE.Mesh(EYE_GEO, M.eye); e.position.set(cx, cy, 4.02 * U); e.scale.set(w * U, U, 1); eyes.add(e);
    if (S.halo === false) continue; // lit, with no glow round it
    const h = new THREE.Sprite(M.halo); h.position.set(cx, cy, 4.3 * U); h.scale.set((w + 2) * U, (w + 2) * U, 1); eyes.add(h);
  }
  for (const [x, y] of S.whites ?? []) { const e = new THREE.Mesh(EYE_GEO, M.white); e.position.set((x - 3.5) * U, (3.5 - y) * U, 4.02 * U); e.scale.set(U, U, 1); eyes.add(e); } // lit whites
  ch.head.add(eyes);
  for (const [x, y, c] of S.drops ?? []) { // sweets stuck on its front, two pixels wide, standing a pixel proud
    const d = new THREE.Mesh(ZAP_BOX, (M.drops ??= {})[c] ??= new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .5 })), body = ch.parts[2], { height: H, depth: D } = body.geometry.parameters;
    d.scale.set(2 * U, 1.5 * U, U); d.position.set((x - 3) * U, H / 2 - (y + .5) * U, D / 2 + .5 * U); body.add(d);
  }
  ch.zap = S.glint ? { parts: ch.parts, eyes, U, mats: M, star: S.star, gl: null, t: .3 + Math.random(), root: ch.g, sheen: S.sheen ? sheenOn(ch, S.sheen) : null, tick: glintTick, off: glintOff }
    : { parts: ch.parts, eyes, U, mat: M.zap, segs: null, t: .4 + Math.random() * 2, on: 0, k: 0, site: [], tick: zapTick, off: zapOff };
}
// part, height and ring size in skin pixels (0: along the forehead seam)
const ZAP_SITES = [[1, 0, 2.6], [3, -3.5, 2.6], [4, -3.5, 2.6], [0, 1.5, 0]], ZAP_N = 6;
const zapPts = Array.from({ length: ZAP_N + 1 }, () => new THREE.Vector3()), _zd = new THREE.Vector3();
function zapArc(z, site, from) {
  const [pi, y, r] = site, part = z.parts[pi], U = z.U, a0 = Math.random() * 6.3, da = 1 + Math.random() * 1.6;
  zapPts.forEach((p, i) => {
    if (!r) { p.set(-2.5 + 5 * i / ZAP_N, y + (Math.random() - .5) * 1.2, 4.2 + Math.random() * .6); return; }
    const a = a0 + da * i / ZAP_N, rr = r + Math.random() * .9;
    p.set(Math.cos(a) * rr, y + (Math.random() - .5) * 1.4, Math.sin(a) * rr);
  });
  for (let i = 0; i < ZAP_N; i++) {
    const s = z.segs[from + i], a = zapPts[i], b = zapPts[i + 1];
    if (s.parent !== part) part.add(s);
    _zd.subVectors(b, a); const len = _zd.length();
    s.position.addVectors(a, b).multiplyScalar(U / 2);
    s.quaternion.setFromUnitVectors(ZUP, _zd.divideScalar(len));
    s.scale.set(.5 * U, .5 * U, (len + .4) * U);
    s.visible = true;
  }
}
const zapOff = z => z.segs?.forEach(s => s.visible = false);
function zapTick(z, dt) {
  if (z.on > 0) {
    if ((z.on -= dt) <= 0) { zapOff(z); return; }
    if ((z.k -= dt) > 0) return;
    z.k = .045; zapOff(z);
    z.site.forEach((s, i) => zapArc(z, s, i * ZAP_N));
    return;
  }
  if ((z.t -= dt) > 0) return;
  z.segs ??= Array.from({ length: ZAP_N * 2 }, () => { const m = new THREE.Mesh(ZAP_BOX, z.mat); m.visible = false; return m; });
  const pick = () => ZAP_SITES[Math.random() * ZAP_SITES.length | 0];
  z.t = .7 + Math.random() * 2.8; z.on = .1 + Math.random() * .14; z.k = 0;
  z.site = Math.random() < .35 ? [pick(), pick()] : [pick()];
}
// gold glints: a little star twinkles somewhere on the body now and then
const GLINT_N = 5, GLINT_PARTS = [0, 0, 0, 2, 2, 2, 3, 4, 5, 6]; // head, body, arms, legs
const GLINT_FACES = ['fbrlt', '', 'fb', 'fbrt', 'fblt', 'fbr', 'fbl']; // the faces that show on each part
function glintMake(z) {
  const g = new THREE.Group(), M = z.mats;
  for (let a = 0; a < 3; a++) g.add(new THREE.Mesh(ZAP_BOX, M.glint));
  g.add(new THREE.Mesh(ZAP_BOX, M.core), new THREE.Sprite(M.glow));
  g.visible = false; g.userData = { life: 0, L: 1, y: 0 };
  return g;
}
const glintOff = z => { z.gl?.forEach(g => { g.visible = false; g.userData.life = 0; }); if (z.sheen) z.sheen.uSheenOn.value = 0; };
function glintAt(z) {
  const g = z.gl.find(g => g.userData.life <= 0); if (!g) return;
  const U = z.U, st = z.star && Math.random() < .25, pi = st ? 2 : GLINT_PARTS[Math.random() * GLINT_PARTS.length | 0], part = z.parts[pi];
  const { width: W, height: H, depth: D } = part.geometry.parameters, o = .3 * U, a = Math.random() - .5, b = Math.random() - .5;
  const F = GLINT_FACES[pi], f = F[Math.random() * F.length | 0];
  if (st) g.position.set(z.star[0] * U, z.star[1] * U, z.star[2] * U + o);
  else if (f === 'f' || f === 'b') g.position.set(a * W * .8, b * H * .8, (f === 'f' ? 1 : -1) * (D / 2 + o));
  else if (f === 'r' || f === 'l') g.position.set((f === 'r' ? -1 : 1) * (W / 2 + o), b * H * .8, a * D * .8);
  else g.position.set(a * W * .8, H / 2 + o, b * D * .8);
  if (g.parent !== part) part.add(g);
  g.userData.y = g.position.y; g.userData.L = g.userData.life = .5 + Math.random() * .25; g.visible = true;
}
function glintTick(z, dt) {
  z.gl ??= Array.from({ length: GLINT_N }, () => glintMake(z));
  if ((z.t -= dt) <= 0) { z.t = .12 + Math.random() * .45; glintAt(z); }
  const U = z.U;
  for (const g of z.gl) {
    const d = g.userData; if (d.life <= 0) continue;
    if ((d.life -= dt) <= 0) { g.visible = false; continue; }
    const k = 1 - d.life / d.L, s = Math.sin(Math.PI * k), r = 4.4 * s * U, t = .45 * U, [a, b, c, core, glow] = g.children;
    a.scale.set(r, t, t); b.scale.set(t, r, t); c.scale.set(t, t, r);
    core.scale.setScalar(1.2 * s * U); glow.scale.setScalar(6 * s * U);
    g.rotation.y += dt * 2.5; g.position.y = d.y + k * U;
  }
  if (z.sheen) sheenTick(z, dt);
}
// a glint that sweeps over the whole skin now and then, like polished titanium, a little different every time
function sheenOn(ch, color) {
  const u = { uSheenOn: { value: 0 }, uSheenC: { value: new THREE.Color(color) }, uSheenDir: { value: new THREE.Vector3(0, 1, 0) }, uSheenAt: { value: 0 },
    uSheenW: { value: 2 }, uSheen2: { value: new THREE.Vector2() }, uRootInv: { value: new THREE.Matrix4() }, uPx: { value: 1 / ch.U }, base: new THREE.Color(color) };
  ch.mats[0].onBeforeCompile = s => {
    const { base, ...uni } = u; Object.assign(s.uniforms, uni);
    s.vertexShader = 'uniform mat4 uRootInv;\nuniform float uPx;\nvarying vec3 vSheenP;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  vSheenP = (uRootInv * modelMatrix * vec4(transformed, 1.)).xyz * uPx;'); // where on the body, in skin pixels
    s.fragmentShader = 'uniform float uSheenOn, uSheenAt, uSheenW;\nuniform vec3 uSheenC, uSheenDir;\nuniform vec2 uSheen2;\nvarying vec3 vSheenP;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  float shD = dot(vSheenP, uSheenDir) - uSheenAt;\n'
      + '  totalEmissiveRadiance += uSheenC * uSheenOn * (smoothstep(uSheenW, 0., abs(shD)) + uSheen2.y * smoothstep(uSheenW * .4, 0., abs(shD - uSheen2.x)));');
  };
  return u;
}
const SHEEN_WHITE = new THREE.Color(0xfff6e0);
// a new pass: its own slant, way, speed, width, strength and tint, and sometimes a thin second line behind it
function sheenPass(z) {
  const s = z.sheen, p = z.sp, d = s.uSheenDir.value.set((Math.random() - .5) * 1.6, 1, (Math.random() - .5) * .8).normalize();
  const down = Math.random() < .75, w = 1.4 + Math.random() * 1.4, off = Math.random() < .55 ? 3 + Math.random() * 3 : 0;
  const mid = 17 * d.y, half = 17 * d.y + 8 * Math.abs(d.x) + 4 * Math.abs(d.z) + w + off + 1; // the body's reach along the line's way
  [p.from, p.to] = down ? [mid + half, mid - half] : [mid - half, mid + half];
  p.t = 0; p.dur = .55 + Math.random() * .6; p.amp = .38 + Math.random() * .27;
  s.uSheenW.value = w; s.uSheen2.value.set(off * (down ? 1 : -1), off ? .4 + Math.random() * .25 : 0);
  s.uSheenC.value.copy(s.base).lerp(SHEEN_WHITE, Math.random() * .5);
}
function sheenTick(z, dt) {
  const s = z.sheen, p = z.sp ??= { wait: .3 + Math.random() * 1.5 };
  s.uRootInv.value.copy(z.root.matrixWorld).invert();
  if (p.wait > 0) { s.uSheenOn.value = 0; if ((p.wait -= dt) <= 0) sheenPass(z); return; }
  const k = (p.t += dt) / p.dur;
  if (k >= 1) { p.wait = 1.2 + Math.random() * 2.6; s.uSheenOn.value = 0; return; }
  s.uSheenAt.value = p.from + (p.to - p.from) * k; s.uSheenOn.value = p.amp * Math.min(1, Math.sin(Math.PI * k) * 3); // eases in and out at the edges
}
// yours in the lobby, and everyone else's in a match
function secretTick(dt) {
  if (heroCh?.zap) heroCh.zap.tick(heroCh.zap, dt);
  heroCh?.hat?.fx?.tick(dt); // hat skins move too
  if (inLobby && !SHOW.on) return; // the lobby's showcase has people in it
  for (const z of zombies) {
    if (z.hatFx && !z.dead) z.hatFx.tick(dt);
    if (!z.zap) continue;
    const on = !z.dead; z.zap.eyes.visible = on;
    if (on) z.zap.tick(z.zap, dt); else z.zap.off(z.zap);
  }
}

// random look from a name, so a bot always looks the same
const GIRL_NAMES = new Set(['mia', 'ava', 'emma', 'lily', 'zoe', 'chloe', 'ella', 'maya', 'ruby', 'nora', 'grace', 'hannah', 'sophie', 'sofi',
  'lea', 'giulia', 'jisoo', 'hikari', 'sakura', 'サクラ', '지수']);
// split a gamer tag into words
const nameWords = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z぀-ヿ가-힯]+/).map(w => w.replace(/^x+|x+$/g, ''));
function randomLook(seedStr, topC) {
  const r = charRng(strSeed(seedStr)), pick = a => a[r() * a.length | 0];
  const girl = nameWords(seedStr).some(w => GIRL_NAMES.has(w)) || r() < .3;
  const dark = n => { const c = hexRGB(n); return (c[0] + c[1] + c[2]) / 3 < 70; };
  const top = pick(['tee', 'tee', 'long', 'hoodie', 'jacket', 'tank']), bottomC = pick([0x2c3e80, 0x3d5a8c, 0x2e2e34, 0x4b4033, 0x3a4a5a, 0x55606a]);
  return {
    skin: r() * 6 | 0, girl, eyes: pick(Object.keys(EYE_COLS)),
    hair: girl ? pick(['long', 'long', 'bob', 'bob', 'curly', 'side']) : pick(['short', 'short', 'buzz', 'side', 'side', 'curly']),
    hairC: pick(['black', 'black', 'dark', 'dark', 'brown', 'brown', 'auburn', 'ginger', 'blonde']),
    top, topC, top2: top === 'jacket' ? (dark(topC) ? 0xe6e6e6 : 0x2a2a30) : 0xeeeeee,
    bottom: r() < .3 ? 'shorts' : 'pants', bottomC,
    shoes: pick(['sneakers', 'sneakers', 'boots', 'plain']), shoeC: pick([0x2a2a2e, 0xe8e8e8, 0x4a3020, 0xb8342c, 0x3a3a40]),
    extra: r() < .35 ? pick(girl ? ['glasses', 'freckles', 'headband'] : ['glasses', 'stubble', 'beard', 'freckles']) : null,
    bigEyes: r() < (girl ? .4 : .2),
  };
}

// ---- red glow around enemies
const GLOW_LAYER = 2, OCC_LAYER = 3, TRACK_LAYER = 4, OCCI_LAYER = 5; // OCC: what can hide an enemy's glow (OCCI: the instanced ones, drawn with a material of their own), TRACK: enemies your Tracker hit (seen through walls)
const GLOW_C = new THREE.Vector3(1, .16, .12), TRACK_C = new THREE.Vector3(1, .82, .2), GLOW_A = .65;
let outlineTracked = 0;
// call before adding the gun, so the gun doesn't glow
function addOutline(z) {
  z.glowMs = []; z.g.traverse(o => { if (o.isMesh) { o.layers.enable(GLOW_LAYER); z.glowMs.push(o); } });
  z.glowOn = true;
}
// no glow on dead enemies or hooded ones out of range; returns how many glow on screen
const _glFr = new THREE.Frustum(), _glFm = new THREE.Matrix4(), _glFs = new THREE.Sphere(), occOn = o => o.layers.enable(OCC_LAYER);
const _glB = [0, 0, 0, 0], _glV = new THREE.Vector3(); // the part of the screen they're on
function outlineTick(cam) {
  let n = 0; outlineTracked = 0; const now = performance.now(), py = cam.projectionMatrix.elements[5], px = cam.projectionMatrix.elements[0];
  _glB[0] = _glB[1] = 1; _glB[2] = _glB[3] = -1;
  _glFr.setFromProjectionMatrix(_glFm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const z of zombies) {
    if (!z.glowMs) continue;
    let on = !z.dead;
    const far = z.rec?.fx.stealth;
    if (on && far) { const d = cam.position.distanceTo(z.g.position); on = z.glowOn ? d <= far + .5 : d < far - .5; }
    const tr = !z.dead && z.trackAt > now; if (tr) on = false; // tracked: yellow and through walls, stealth or not
    if (on !== z.glowOn) { z.glowOn = on; for (const m of z.glowMs) on ? m.layers.enable(GLOW_LAYER) : m.layers.disable(GLOW_LAYER); }
    if (tr !== !!z.trackOn) { z.trackOn = tr; for (const m of z.glowMs) tr ? m.layers.enable(TRACK_LAYER) : m.layers.disable(TRACK_LAYER); }
    if ((on || tr) && z.g.visible) { _glFs.center.copy(z.g.position); _glFs.radius = 2.2 * z.g.scale.y; _glFs.center.y += _glFs.radius / 2; if (_glFr.intersectsSphere(_glFs)) { n++; if (tr) outlineTracked++; glowBox(cam, px, py); } }
  }
  return n;
}
function glowBox(cam, px, py) { // this one's ball on the screen
  _glV.copy(_glFs.center).applyMatrix4(cam.matrixWorldInverse); const r = _glFs.radius, dn = -_glV.z - r, df = -_glV.z + r;
  if (dn < .3) { _glB[0] = _glB[1] = -1; _glB[2] = _glB[3] = 1; return; } // right on you: all of it
  const lo = v => v < 0 ? v / dn : v / df, hi = v => v > 0 ? v / dn : v / df; // the box round it, each side at the depth that puts it furthest out
  _glB[0] = Math.min(_glB[0], lo(_glV.x - r) * px); _glB[1] = Math.min(_glB[1], lo(_glV.y - r) * py); _glB[2] = Math.max(_glB[2], hi(_glV.x + r) * px); _glB[3] = Math.max(_glB[3], hi(_glV.y + r) * py);
}
const GLOW_PAD = 20; // twice the blur's reach and a little, in its own pixels
const glowRT = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true }));
const maskBlack = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }), maskBlackI = maskBlack.clone();
const maskWhite = new THREE.MeshBasicMaterial({ color: 0xff0000, fog: false, depthFunc: THREE.LessEqualDepth }); // red: the glow, green: tracked
const maskTrack = new THREE.MeshBasicMaterial({ color: 0x00ff00, fog: false, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
const glowQuadVS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// blur
const blurMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } },
  vertexShader: glowQuadVS, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
    void main() {
      vec2 s = texture2D(tex, vUv).rg * .227;
      s += (texture2D(tex, vUv + dir * 1.385).rg + texture2D(tex, vUv - dir * 1.385).rg) * .316;
      s += (texture2D(tex, vUv + dir * 3.231).rg + texture2D(tex, vUv - dir * 3.231).rg) * .070;
      gl_FragColor = vec4(s, 0., 1.);
    }`,
});
const glowMat = new THREE.ShaderMaterial({
  uniforms: { blur: { value: null }, mask: { value: null }, col: { value: GLOW_C }, col2: { value: TRACK_C }, a: { value: GLOW_A } },
  vertexShader: glowQuadVS, transparent: true, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D blur, mask; uniform vec3 col, col2; uniform float a; varying vec2 vUv;
    void main() {
      vec2 m = texture2D(mask, vUv).rg, g = smoothstep(0., .55, texture2D(blur, vUv).rg) * (1. - max(m.r, m.g)); // fades out away from the body, nothing on the body itself
      float t = max(g.r, g.g);
      gl_FragColor = vec4(t > 0. ? (col * g.r + col2 * g.g) / (g.r + g.g) : col, t * a);
    }`,
});
const glowQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat); glowQuad.frustumCulled = false;
const glowScene = new THREE.Scene(); glowScene.add(glowQuad);
const glowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const _gsz = new THREE.Vector2(), _gcc = new THREE.Color(), _gsc = new THREE.Vector4();
function glowPass(src, dst, mat) { glowQuad.material = mat; renderer.setRenderTarget(dst); renderer.render(glowScene, glowCam); }
// draw the glow, right after the scene
function outlineRender(cam) {
  if (!outlineTick(cam)) return;
  renderer.getDrawingBufferSize(_gsz);
  const k = gfx.q === 'low' ? .35 : .5, w = Math.max(1, Math.round(_gsz.x * k)), h = Math.max(1, Math.round(_gsz.y * k));
  if (glowRT[0].width !== w || glowRT[0].height !== h) glowRT.forEach(t => t.setSize(w, h));
  const x0 = Math.max(0, Math.floor((_glB[0] + 1) / 2 * w) - GLOW_PAD), y0 = Math.max(0, Math.floor((_glB[1] + 1) / 2 * h) - GLOW_PAD), x1 = Math.min(w, Math.ceil((_glB[2] + 1) / 2 * w) + GLOW_PAD), y1 = Math.min(h, Math.ceil((_glB[3] + 1) / 2 * h) + GLOW_PAD);
  if (x1 <= x0 || y1 <= y0) return;
  for (const t of glowRT) { t.scissor.set(x0, y0, x1 - x0, y1 - y0); t.scissorTest = true; }
  const bg = scene.background, auto = renderer.autoClear, cl = renderer.getClearAlpha(), layers = cam.layers.mask, mwa = scene.matrixWorldAutoUpdate;
  scene.matrixWorldAutoUpdate = false; // the view just drawn placed everything
  renderer.getClearColor(_gcc);
  scene.background = null; renderer.setClearColor(0x000000, 1);
  // mask: what can hide an enemy in black (the map as a few chunks, trees, anyone not glowing, your gun), then visible enemies white
  renderer.setRenderTarget(glowRT[0]); renderer.clear();
  for (const z of zombies) if (z.g.visible && !(z.glowOn && !z.dead)) z.g.traverse(occOn);
  vm.traverse(occOn); cam.layers.set(OCC_LAYER);
  scene.overrideMaterial = maskBlack; renderer.render(scene, cam);
  renderer.autoClear = false;
  if (MAP?.occI) { cam.layers.set(OCCI_LAYER); scene.overrideMaterial = maskBlackI; renderer.render(scene, cam); }
  cam.layers.set(GLOW_LAYER);
  scene.overrideMaterial = maskWhite; renderer.render(scene, cam);
  if (outlineTracked) { cam.layers.set(TRACK_LAYER); scene.overrideMaterial = maskTrack; renderer.render(scene, cam); }
  scene.overrideMaterial = null; cam.layers.mask = layers; scene.background = bg; scene.matrixWorldAutoUpdate = mwa;
  // blur it
  blurMat.uniforms.dir.value.set(1 / w, 0); blurMat.uniforms.tex.value = glowRT[0].texture; glowPass(0, glowRT[1], blurMat);
  blurMat.uniforms.dir.value.set(0, 1 / h); blurMat.uniforms.tex.value = glowRT[1].texture; glowPass(0, glowRT[2], blurMat);
  blurMat.uniforms.dir.value.set(1.6 / w, 0); blurMat.uniforms.tex.value = glowRT[2].texture; glowPass(0, glowRT[1], blurMat);
  blurMat.uniforms.dir.value.set(0, 1.6 / h); blurMat.uniforms.tex.value = glowRT[1].texture; glowPass(0, glowRT[2], blurMat);
  // draw it on screen
  glowMat.uniforms.blur.value = glowRT[2].texture; glowMat.uniforms.mask.value = glowRT[0].texture;
  glowMat.uniforms.a.value = GLOW_A * (.88 + .12 * Math.sin(performance.now() * .004));
  const pr = renderer.getPixelRatio(), sx = _gsz.x / w / pr, sy = _gsz.y / h / pr, hp = GLOW_PAD / 2; // on the screen: half the pad in, where the blur is whole (but right up to an edge of the screen)
  const a0 = x0 ? x0 + hp : 0, b0 = y0 ? y0 + hp : 0, a1 = x1 < w ? x1 - hp : w, b1 = y1 < h ? y1 - hp : h;
  renderer.getScissor(_gsc); const st = renderer.getScissorTest();
  renderer.setRenderTarget(null); renderer.setScissor(a0 * sx, b0 * sy, (a1 - a0) * sx, (b1 - b0) * sy); renderer.setScissorTest(true);
  glowPass(0, null, glowMat);
  renderer.setScissor(_gsc); renderer.setScissorTest(st);
  renderer.autoClear = auto; renderer.setClearColor(_gcc, cl);
}
