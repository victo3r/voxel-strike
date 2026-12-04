// crosshairs: each gun has its own, made of [x, y, w, h] pixel rects
const CROSS_S = 80; // canvas size, 0, 0 is the middle
const xDot = (s = 2) => [[-s / 2, -s / 2, s, s]];
// lines out from the middle ('udlr' picks which)
function xLines(gap, len, t = 2, which = 'udlr') {
  const o = [];
  if (which.includes('r')) o.push([gap, -t / 2, len, t]);
  if (which.includes('l')) o.push([-gap - len, -t / 2, len, t]);
  if (which.includes('d')) o.push([-t / 2, gap, t, len]);
  if (which.includes('u')) o.push([-t / 2, -gap - len, t, len]);
  return o;
}
// pixel-art arcs of a circle
function xArcs(r, at, span, t = 2) {
  const R = Math.max(1, Math.round(r / t)), pts = new Set();
  for (let x = 0, y = R, d = 1 - R; x <= y; x++) { // midpoint circle
    for (const [a, b] of [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]]) pts.add(a + ',' + b);
    if (d < 0) d += 2 * x + 3; else { d += 2 * (x - y) + 5; y--; }
  }
  const o = [];
  for (const p of pts) {
    const [gx, gy] = p.split(',').map(Number), a = (Math.atan2(gy, gx) * 180 / Math.PI + 360) % 360;
    if (at.some(c => Math.abs(((a - c) % 360 + 540) % 360 - 180) <= span / 2)) o.push([gx * t - t / 2, gy * t - t / 2, t, t]);
  }
  return o;
}
const DIAG = [45, 135, 225, 315];
// two crescents facing the middle, ( and ): outside radius r, each bite's radius ri, o off to the side
function xMoons(r, ri, o, t = 2) {
  const out = [], n = Math.ceil(r / t);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * t, y = j * t; if (Math.hypot(x, y) <= r && Math.max(Math.hypot(x - o, y), Math.hypot(x + o, y)) >= ri) out.push([x - t / 2, y - t / 2, t, t]); }
  return out;
}
// square corners
function xCorners(h, arm, t = 2) {
  const o = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx < 0 ? -h : h - arm, y = sy < 0 ? -h : h - t, vx = sx < 0 ? -h : h - t, vy = sy < 0 ? -h : h - arm;
    o.push([x, y, arm, t], [vx, vy, t, arm]);
  }
  return o;
}
// diagonal ticks
function xTicks(r0, r1, t = 2) {
  const o = [];
  for (const a of DIAG) for (let d = r0; d <= r1; d++) {
    const k = d / Math.SQRT2, rad = a * Math.PI / 180;
    o.push([Math.round(Math.sign(Math.cos(rad)) * k - t / 2), Math.round(Math.sign(Math.sin(rad)) * k - t / 2), t, t]);
  }
  return o;
}
// rifles: dot, gap, lines (faster guns get a wider gap)
const CROSSES = {
  ar: () => [...xDot(), ...xLines(5, 8)],
  thrasher: () => [...xDot(), ...xLines(6, 8)],
  hornet: () => [...xDot(), ...xLines(5, 7), ...xTicks(9, 10)],
  eradicator: () => [...xDot(), ...xLines(9, 6), ...xTicks(10, 13)],
  voxel: () => [...xDot(), ...xLines(4, 6)],
  hitman: () => [...xDot(), ...xLines(4, 6)],
  daybreak: () => [...xDot(), ...xArcs(9, DIAG, 40)], highnoon: () => [...xDot(), ...xLines(6, 7), ...xArcs(11, DIAG, 30)], // a sun's rays
  knife: () => [...xDot(), ...xLines(4, 6)],
  cutlass: () => [...xDot(), ...xLines(5, 7)], harpoon: () => [...xDot(), ...xLines(7, 6), ...xCorners(11, 2)], conch: () => [...xDot(), ...xArcs(7, DIAG, 60), ...xArcs(12, DIAG, 30)], // ripples
  herosword: () => [...xDot(), ...xLines(5, 7)],
  executioner: () => [...xDot(), ...xLines(5, 6), ...xTicks(8, 10)],
  shotgun: () => [...xDot(), ...xArcs(15, DIAG, 50)],
  trex: () => [...xDot(), ...xArcs(14, DIAG, 54)],
  starsmasher: () => [...xDot(), ...xLines(5, 8), ...xTicks(9, 11)],
  crystal: () => [...xDot(), ...xLines(5, 7), ...xCorners(10, 2)], // a cut gem
  tishot: () => [...xDot(), ...xArcs(13, DIAG, 52)],
  tipistol: () => [...xDot(), ...xLines(5, 6), ...xTicks(9, 10)],
  tisword: () => [...xDot(), ...xLines(5, 7)],
  tisaw: () => [...xDot(), ...xArcs(8, [0, 90, 180, 270], 60)],
  tisniper: () => [...xDot(), ...xLines(10, 6, 2, 'lrd')],
  tirocket: () => [...xDot(), ...xCorners(14, 5)],
  flame: () => [...xDot(), ...xArcs(18, DIAG, 40)],
  wildfire: () => [...xDot(), ...xArcs(19, DIAG, 48), ...xArcs(25, DIAG, 18)], // a hotter ring round the flamethrower's
  heatray: () => [...xDot(), ...xLines(3, 3), ...xArcs(10, DIAG, 44)],
  shockbeam: () => [...xDot(), ...xLines(3, 4), ...xTicks(9, 12)],
  frostwand: () => [...xDot(), ...xLines(3, 3), ...xCorners(9, 3)],
  warhammer: () => [...xDot(), ...xLines(6, 7)],
  sniper: () => [...xDot(), ...xLines(10, 5, 2, 'lrd')],
  semisniper: () => [...xDot(), ...xLines(8, 5, 2, 'lrd')],
  tigerbite: () => [...xDot(), ...xLines(9, 6, 2, 'lrd')],
  flare: () => [...xDot(), ...xCorners(8, 4)], // explosives: corners, bigger blast = bigger square
  rocket: () => [...xDot(), ...xCorners(13, 5)],
  finale: () => [...xDot(), ...xCorners(13, 5), ...xTicks(17, 19)], // a launcher's corners and a burst around them
  grenade: () => [...xDot(), ...xCorners(11, 4)],
  aerial: () => [...xDot(), ...xCorners(13, 5)],
  salvo: () => [...xDot(), ...xCorners(14, 5)],
  apex: () => [...xDot(), ...xLines(10, 6, 2, 'lrd')],
  tracker: () => [...xDot(), ...xCorners(8, 3)],
  tempest: () => [...xDot(), ...xLines(3, 4), ...xCorners(11, 3)],
  wisp: () => [...xDot(), ...xArcs(9, [90, 210, 330], 50)], // three wisps
  voidlantern: () => [...xDot(), ...xCorners(13, 4), ...xArcs(6, DIAG, 40)],
  aurora: () => [...xDot(), ...xLines(10, 6, 2, 'lrd'), ...xTicks(12, 15)],
  rubypierce: () => [...xDot(), ...xLines(6, 6), ...xTicks(9, 11)],
  quasar: () => [...xDot(), ...xLines(5, 5, 2, 'ud'), ...xArcs(9, [0, 180], 60), ...xLines(11, 4, 2, 'lr')], // its jets and disc
  paragon: () => [...xDot(), ...xLines(10, 6, 2, 'lrd')],
  crossbow: () => [...xDot(), ...xLines(7, 4, 2, 'lrd')],
  moonbeam: () => [...xDot(), ...xMoons(11, 13.6, 5.6)], // two crescent moons
  bombard: () => [...xDot(), ...xCorners(15, 5), ...xLines(5, 5, 2, 'd')], // a wide blast, and down it comes
  peregrine: () => [...xDot(), ...xCorners(11, 4), ...xArcs(17, [0, 180], 44)], // spread wings
  firefly: () => [...xDot(), ...xLines(6, 5), ...xTicks(9, 10)],
  rhino: () => [...xDot(), ...xLines(5, 9), ...xTicks(11, 12)],
  juggernaut: () => [...xDot(), ...xLines(10, 6), ...xTicks(11, 14), ...xArcs(18, DIAG, 30)],
  longbow: () => [...xDot(), ...xLines(8, 5, 2, 'd'), ...xArcs(10, [0, 180], 50)], // a drawn bow either side
  boomerang: () => [...xDot(), ...xArcs(9, [0, 180], 70)],
  scythe: () => [...xDot(), ...xArcs(12, [90], 120)], // one wide sweep
  meteor: () => [...xDot(), ...xCorners(15, 5), ...xLines(5, 6, 2, 'u')], // a big blast, coming down from above
  candycane: () => [...xDot(), ...xArcs(10, [90], 80), ...xLines(8, 4, 2, 'd')], // the crook over the top
  sleighbells: () => [...xDot(), ...xLines(7, 4, 2, 'lr'), ...xArcs(11, [0, 180], 40)], // one either side
  nutcracker: () => [...xDot(), ...xArcs(15, DIAG, 50), ...xLines(18, 3, 2, 'lr')], // a wide spread, two barrels
  northstar: () => [...xDot(), ...xLines(9, 7, 2, 'lrd'), ...xTicks(6, 8)], // a star's points
  snowglobe: () => [...xDot(), ...xArcs(12, [90, 210, 330], 70), ...xLines(5, 5, 2, 'd')], // round, and down it comes
  delivery: () => [...xDot(), ...xCorners(9, 4), ...xLines(15, 7, 2, 'lr')], // a row of blasts
  // wands: rings for the spells
  flamewand: () => [...xDot(), ...xLines(4, 5), ...xArcs(11, DIAG, 34)],
  windwand: () => [...xDot(), ...xArcs(8, DIAG, 50)],
  stunwand: () => [...xDot(), ...xLines(5, 5), ...xTicks(8, 10)],
  soulwand: () => [...xDot(), ...xLines(8, 5, 2, 'lrd'), ...xArcs(5, [270], 70)],
  ancientwand: () => [...xDot(), ...xArcs(12, [0, 90, 180, 270], 30), ...xTicks(6, 8)],
};
const crossFor = w => (CROSSES[w.id] ?? (w.hold === 'pistol' || w.melee ? CROSSES.voxel : CROSSES.ar))();
// shooting kicks the crosshair out, then it settles back
let crossId = '', crossRects = [], crossOff = -1, crossK = 0, crossRed = false, crossRedWas = false;
// red when you're aiming at an enemy
const crossRay = new THREE.Raycaster(), crossNdc = new THREE.Vector2();
function crossOnEnemy(w) {
  if (respawnT > 0) return false;
  crossRay.setFromCamera(crossNdc, camera); crossRay.far = w.melee ? w.range : 150;
  const zz = crossRay.intersectObjects(shotTargets(crossRay), false)[0]?.object.userData.zombie;
  return !!zz && !zz.dead && !(zz.type === 'bot' && friendly(null, zz)) && (!zz.glowMs || zz.glowOn);
}
const CROSS_BACK = 26; // settle speed in pixels per second
function crossKick(px, max = 6) { if (crossK < max) crossK = Math.min(max, crossK + px); }
function kickFor(w) { return w.melee ? 2 : w.rocket || w.flare || w.grenade || w.scope || w.pellets > 1 ? 4 : 2.5; }
function tickCross(dt, w) { if (crossK > 0) crossK = Math.max(0, crossK - dt * CROSS_BACK); if (!subStep) crossRed = crossOnEnemy(w); drawCross(w); }
function drawCross(w) {
  const off = Math.round(crossK);
  if (w.id === crossId && off === crossOff && crossRed === crossRedWas) return;
  if (w.id !== crossId) { crossId = w.id; crossRects = crossFor(w); }
  crossOff = off; crossRedWas = crossRed;
  const cv = $('cross'), dpr = Math.max(1, Math.round(devicePixelRatio || 1)), g = cv.getContext('2d'), c = CROSS_S / 2;
  if (cv.width !== CROSS_S * dpr) { cv.width = cv.height = CROSS_S * dpr; cv.style.width = cv.style.height = CROSS_S + 'px'; }
  const diag = Math.round(off * .75);
  const rects = !off ? crossRects : crossRects.map(([x, y, rw, rh]) => {
    const mx = x + rw / 2, my = y + rh / 2, sx = Math.abs(mx) > 1.5 ? Math.sign(mx) : 0, sy = Math.abs(my) > 1.5 ? Math.sign(my) : 0, k = sx && sy ? diag : off;
    return [x + sx * k, y + sy * k, rw, rh];
  });
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, CROSS_S, CROSS_S);
  g.fillStyle = 'rgba(0,0,0,.55)'; for (const [x, y, rw, rh] of rects) g.fillRect(c + x - 1, c + y - 1, rw + 2, rh + 2);
  g.fillStyle = crossRed ? '#ff3b3b' : '#fff'; for (const [x, y, rw, rh] of rects) g.fillRect(c + x, c + y, rw, rh);
}

// hit markers: white = body, gold = headshot, red = kill
const HM_COL = { body: '#ffffff', head: '#ffd23f', kill: '#ff3b3b' }, HM_RANK = { body: 0, head: 1, kill: 2 }, HM_GAP = 70;
let hmT = -1e9, hmRank = -1;
function hitMarker(kind) {
  const now = performance.now();
  if (now - hmT < HM_GAP && HM_RANK[kind] <= hmRank) return;
  hmT = now; hmRank = HM_RANK[kind];
  const kill = kind === 'kill', far = kill ? 18 : 14, dur = kill ? 320 : 220;
  [...$('hm').children].forEach((el, i) => {
    const a = 45 + 90 * i;
    el.style.background = HM_COL[kind]; el.style.height = (kill ? 10 : 8) + 'px';
    el.getAnimations().forEach(x => x.cancel());
    const at = r => `rotate(${a}deg) translateY(${r}px)`;
    el.animate([{ transform: at(5), opacity: 1, easing: 'ease-out' }, { transform: at(5 + (far - 5) * .7), opacity: 1, offset: .45, easing: 'ease-out' },
      { transform: at(far), opacity: 0 }], { duration: dur });
  });
}
// kill notice under the crosshair: a word for what did it (a streak's badge and name instead), the gun, who it was and what it paid, then what was special about it
const STREAK_ICON = { 2: 'k2', 3: 'k3', 4: 'k4', 5: 'ace', 10: 'fury', 20: 'rampage', 50: 'violence' };
const STREAK_SND = { 5: 'streak_ace', 10: 'streak_fury', 20: 'streak_rampage', 50: 'streak_violence' };
let killNoteT;
const killWord = (w = {}) => w.frost ? 'FROZEN' : w.shock || w.chain || w.stun ? 'ZAPPED' : w.melee ? w.knock ? 'SMASHED' : 'SLICED' : w.rocket || w.grenade ? 'BLOWN UP' : w.flame || w.burn ? 'BURNED' : w.cat === 'sniper' ? 'SNIPED' : 'ELIMINATED'; // one plain word for what did it
function killNoteShow(html, cls, ms) {
  const el = $('killNote'); el.innerHTML = html; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls;
  clearTimeout(killNoteT); killNoteT = setTimeout(() => el.className = el.className.replace('show', 'gone'), ms);
}
function killNotice({ pts, streak = 0, head = false, ev = 0, victim = null, tags = [] }) {
  const st = STREAKS[streak], k = st && STREAK_ICON[streak], g = killGunNow();
  const more = [st && head && 'HEADSHOT', ...tags, !st && streak > 5 && 'STREAK ' + streak].filter(Boolean).slice(0, 2).map(t => `<span>${t}</span>`).join('') + (ev ? `<span class="kev">+${ev} EVENT</span>` : '');
  killNoteShow(`<div class="ki">${ico(k ? 's_' + k : head ? 'head' : 'skull')}<u></u></div><div class="kbody"><div class="kn">${st ? st[1] : head ? 'HEADSHOT' : killWord(BASE[g])}</div>` +
    `<div class="kt">${BASE[g] ? `<img class="kg" src="${gunPic(g, gunSkin(g))}">` : ''}${victim ? nameTag(victim) : ''}<span class="kp">+${pts}</span></div>${more && `<div class="km">${more}</div>`}</div>`, k ? 'k-' + k : head ? 'k-head' : 'k-kill', streak >= 10 && st ? 2600 : more ? 1900 : 1500);
  const big = st && STREAK_SND[streak];
  if (big) { sfx(big, { v: 1.5 }); musicDuck(BUF[big]?.buf.duration ?? 1.5); } // over the music, which is loud by then
  else sfx(head || st ? 'killSpecial' : 'kill');
}
// an assist: its own small notice, or a line on your kill's if that's still up
function assistNotice(victim) {
  const el = $('killNote'), tag = `<span class="kas">+${ASSIST_PTS} ASSIST</span>`;
  if (el.classList.contains('show') && !el.classList.contains('k-assist')) { const m = el.querySelector('.km') || el.querySelector('.kbody').appendChild(Object.assign(document.createElement('div'), { className: 'km' })); m.insertAdjacentHTML('beforeend', tag); return; }
  killNoteShow(`<div class="ki">${ico('friends')}</div><div class="kbody"><div class="kn">ASSIST</div><div class="kt">${victim ? nameTag(victim) : ''}<span class="kp">+${ASSIST_PTS}</span></div></div>`, 'k-assist', 1300);
}

// health and armor bars, top left; the armor bar takes the colour of the armor you wear
const armorCss = () => { const T = armorOf(matchArmor()); return !T ? '#c9ced6' : T.champ ? '#c8a2ff' : `rgb(${(T.bar?.[0] ?? T.hi).join()})`; };
const armorFill = () => { const T = armorOf(matchArmor()); if (!T) return '#c9ced6'; if (T.champ) return `linear-gradient(90deg,${Object.values(GEMS).map(c => `rgb(${c.join()})`).join()})`; const [hi, c, dk] = T.bar ?? [T.hi, T.c, T.dk]; return `linear-gradient(180deg,rgb(${hi.join()}),rgb(${c.join()}) 60%,rgb(${dk.join()}))`; };
function vitBar(id, v, max, icon) {
  const el = $(id), k = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0, key = `${Math.ceil(v)}/${max}/${id === 'arm' ? matchArmor() : ''}`;
  if (el._k === key) return; el._k = key;
  el.style.display = max > 0 ? '' : 'none'; if (!(max > 0)) return;
  const [ic, bar] = el.children, [lag, fill, num] = bar.children;
  if (!ic.innerHTML) ic.innerHTML = ico(icon);
  lag.style.width = fill.style.width = k * 100 + '%';
  num.textContent = Math.ceil(Math.max(0, v));
  if (id === 'arm') { fill.style.background = armorFill(); ic.style.color = armorCss(); }
}
// a top line from its parts: one row, or two on a phone so it fits in the middle between the health bars and the buttons
const topRow = (...p) => TOUCH ? `<div>${p.slice(0, p.length >> 1).join('   ·   ')}</div><div>${p.slice(p.length >> 1).join('   ·   ')}</div>` : p.join('   ·   ');
