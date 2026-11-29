// key bindings, two keys per action
const ACTIONS = [
  ['fwd', 'Move forward'], ['back', 'Move back'], ['left', 'Move left'], ['right', 'Move right'], ['jump', 'Jump'],
  ['shoot', 'Shoot'], ['aim', 'Aim / scope'], ['reload', 'Reload'], ['next', 'Next gun'], ['prev', 'Previous gun'],
  ['lookL', 'Look left'], ['lookR', 'Look right'], ['lookU', 'Look up'], ['lookD', 'Look down'],
  ['slot1', 'Primary slot'], ['slot2', 'Backup slot'], ['slot3', 'Melee slot'], ['slot4', 'Special slot'], ['slot5', 'Sniper slot'], ['slot6', 'Premium slot'],
  ['board', 'Leaderboard (hold)'], ['chat', 'Chat'], ['menu', 'Menu'],
];
const DEFAULT_BINDS = {
  fwd: ['KeyW', ''], back: ['KeyS', ''], left: ['KeyA', ''], right: ['KeyD', ''], jump: ['Space', ''],
  shoot: ['Mouse0', 'KeyF'], aim: ['Mouse2', 'ShiftLeft'], reload: ['KeyR', ''],
  next: ['WheelDown', 'KeyE'], prev: ['WheelUp', 'KeyQ'],
  lookL: ['ArrowLeft', ''], lookR: ['ArrowRight', ''], lookU: ['ArrowUp', ''], lookD: ['ArrowDown', ''],
  slot1: ['Digit1', ''], slot2: ['Digit2', ''], slot3: ['Digit3', ''], slot4: ['Digit4', ''], slot5: ['Digit5', ''], slot6: ['Digit6', ''],
  board: ['Tab', ''], chat: ['KeyT', 'Enter'], menu: ['KeyP', ''],
};
const copyBinds = b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, [...v]]));
let binds = copyBinds(DEFAULT_BINDS);
try { const saved = JSON.parse(localStorage.getItem('voxelstrike-binds')); if (saved) for (const k in binds) if (Array.isArray(saved[k])) binds[k] = [saved[k][0] ?? '', saved[k][1] ?? '']; } catch {}
if (Object.keys(binds).some(k => k !== 'menu' && binds[k].includes('KeyP'))) binds.menu = ['', '']; // P already used for something else
const saveBinds = () => { try { localStorage.setItem('voxelstrike-binds', JSON.stringify(binds)); } catch {} };
// look sensitivity
const DEFAULT_SENS = { mouse: 1, keys: 1 };
let sens = { ...DEFAULT_SENS };
try { const s = JSON.parse(localStorage.getItem('voxelstrike-sens')); if (s) for (const k in sens) if (s[k] > 0) sens[k] = s[k]; } catch {}
const saveSens = () => { try { localStorage.setItem('voxelstrike-sens', JSON.stringify(sens)); } catch {} };
// field of view
const FOV_DEF = 75, FOV_MIN = 60, FOV_MAX = 100;
let fovBase = FOV_DEF;
try { const f = +localStorage.getItem('voxelstrike-fov'); if (f >= FOV_MIN && f <= FOV_MAX) fovBase = f; } catch {}
function renderSens() {
  for (const k in sens) { $('sens_' + k).value = sens[k]; $('sensV_' + k).textContent = sens[k].toFixed(2) + '×'; }
  $('fovIn').value = fovBase; $('fovV').textContent = fovBase + '°';
  $('vol').value = volume; $('volV').textContent = Math.round(volume * 100) + '%';
  $('mvol').value = musicVol; $('mvolV').textContent = Math.round(musicVol * 100) + '%';
  // mute buttons
  document.querySelectorAll('.sliders .mute').forEach(b => { const m = mutes[b.dataset.m]; b.innerHTML = ico(m ? 'sndOff' : 'snd'); b.classList.toggle('on', m); });
  $('vol').classList.toggle('off', mutes.sfx); $('volV').classList.toggle('off', mutes.sfx);
  $('mvol').classList.toggle('off', mutes.music); $('mvolV').classList.toggle('off', mutes.music);
}
document.querySelectorAll('.sliders .mute').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const k = b.dataset.m; setMute(k, !mutes[k]); renderSens(); if (!mutes.sfx) sfx('ui'); }));
// other control options
const DEFAULT_OPTS = { aa: TOUCH ? 1 : 0, toggleAim: false, wheel: true, chat: true, auto: TOUCH }; // thumbs get aim help and auto fire
let opts = { ...DEFAULT_OPTS };
try { const o = JSON.parse(localStorage.getItem('voxelstrike-opts')); if (o) for (const k in opts) if (typeof o[k] === typeof opts[k]) opts[k] = o[k]; } catch {}
opts.aa = opts.aa > 0 ? 1 : 0; // it's off or on now (there was a medium)
const saveOpts = () => { try { localStorage.setItem('voxelstrike-opts', JSON.stringify(opts)); } catch {} };
const AA_DESC = ['Off', 'Slows your aim near enemies and nudges it onto them, but fast flicks get no help'];
function renderOpts() {
  document.querySelectorAll('#aaQ button').forEach(b => b.classList.toggle('sel', +b.dataset.v === opts.aa));
  $('aaDesc').textContent = AA_DESC[opts.aa];
  $('optToggleAim').checked = opts.toggleAim; $('optWheel').checked = opts.wheel; $('optAuto').checked = opts.auto;
  $('optChat').checked = opts.chat && !cgNoChat(); $('optChat').disabled = cgNoChat(); // follow CrazyGames' chat setting
}
$('aaQ').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || +b.dataset.v === opts.aa) return; opts.aa = +b.dataset.v; saveOpts(); renderOpts(); sfx('ui'); });
$('optToggleAim').addEventListener('change', e => { opts.toggleAim = e.target.checked; aimOn = false; saveOpts(); });
$('optWheel').addEventListener('change', e => { opts.wheel = e.target.checked; saveOpts(); });
$('optAuto').addEventListener('change', e => { opts.auto = e.target.checked; saveOpts(); });
$('optChat').addEventListener('change', e => { opts.chat = e.target.checked; saveOpts(); if (!opts.chat) $('chatLog').innerHTML = ''; });
let aimOn = false;
renderOpts();

// aim assist: slows your aim near enemies, never moves it on its own
const AA = [null, TOUCH ? { zone: 4.5, slow: .35, pull: .45, follow: .35 } : { zone: 4, slow: .26, pull: .32, follow: .26 }]; // on: a light touch for a mouse, a bit more for thumbs
const AA_SLOW_V = 2, AA_FAST_V = 5.5, AA_RANGE = 80, AA_ACTIVE_MS = 150;
let aaT = null, aaLastT = 0, aaMoveAt = -1e9, aaFade = 0, aaPrev = null;
const aaV = new THREE.Vector3(), aaRay = new THREE.Raycaster();
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// how far the crosshair is from an enemy
function aaErr(t) {
  let ey = wrapA(t.yaw - P.yaw); ey = Math.sign(ey) * Math.max(0, Math.abs(ey) - t.w);
  const ep = P.pitch < t.bot ? t.bot - P.pitch : P.pitch > t.top ? t.top - P.pitch : 0;
  return [ey, ep];
}
// pick the closest visible enemy near the crosshair
function aaTarget() {
  aaPick();
  // follow a moving enemy a little while you're aiming
  const L = AA[opts.aa], t = aaT;
  if (!t) { aaPrev = null; return; }
  const mid = (t.bot + t.top) / 2;
  if (aaPrev && aaPrev.z === t.z && performance.now() - aaMoveAt < AA_ACTIVE_MS && aaFade > 0) {
    const dy = wrapA(t.yaw - aaPrev.yaw), dp = mid - aaPrev.mid;
    if (Math.abs(dy) < .15 && Math.abs(dp) < .15) { // skip respawns
      const close = 1 - Math.hypot(...aaErr(t)) / t.zone, k = L.follow * aaFade * Math.max(0, close);
      P.yaw += dy * k; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch + dp * k));
    }
  }
  aaPrev = { z: t.z, yaw: t.yaw, mid };
}
function aaPick() {
  aaT = null;
  const L = AA[opts.aa]; if (!L || !locked || respawnT > 0) return;
  const c = camera.position, zone = THREE.MathUtils.degToRad(L.zone) * camera.fov / fovBase, near = [];
  for (const z of zombies) {
    if (z.dead || !z.glowMs || !z.glowOn) continue;
    const p = z.g.position, s = z.scale || 1, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d > AA_RANGE || d < .3) continue;
    const t = { z, zone, yaw: Math.atan2(-dx, -dz), w: Math.atan(.3 * s / d), bot: Math.atan2(p.y + .2 * s - c.y, d), top: Math.atan2(p.y + 1.85 * s - c.y, d) };
    const e = Math.hypot(...aaErr(t)); if (e < zone) near.push([e, t]);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, t] of near.slice(0, 3)) {
    const p = t.z.g.position, to = aaV.set(p.x, p.y + 1.1 * (t.z.scale || 1), p.z).sub(c), d = to.length();
    aaRay.set(c, to.divideScalar(d)); aaRay.far = d;
    if (!aaRay.intersectObjects(coverAlong(c, to, d), false).length) { aaT = t; return; }
  }
}
// add aim assist to a mouse movement
function aaLook(dy, dp, dt) {
  const L = AA[opts.aa], a = Math.hypot(dy, dp);
  if (!L || !aaT || !a) return [dy, dp];
  const k = camera.fov / fovBase, v = a / Math.max(dt, .001);
  const fade = Math.max(0, Math.min(1, (AA_FAST_V * k - v) / ((AA_FAST_V - AA_SLOW_V) * k)));
  aaMoveAt = performance.now(); aaFade = fade;
  const [ey, ep] = aaErr(aaT), err = Math.hypot(ey, ep), close = 1 - err / aaT.zone;
  if (!fade || close <= 0) return [dy, dp];
  const slow = 1 - L.slow * fade * close; dy *= slow; dp *= slow;
  if (err > 0 && dy * ey + dp * ep > 0) { const amt = Math.min(err, L.pull * a * fade * close); dy += ey / err * amt; dp += ep / err * amt; }
  return [dy, dp];
}

for (const k in sens) $('sens_' + k).addEventListener('input', e => { sens[k] = +e.target.value; saveSens(); renderSens(); });
$('fovIn').addEventListener('input', e => { fovBase = Math.max(FOV_MIN, Math.min(FOV_MAX, +e.target.value || FOV_DEF)); try { localStorage.setItem('voxelstrike-fov', fovBase); } catch {} renderSens(); });
$('vol').addEventListener('input', e => { setVolume(+e.target.value); renderSens(); });
$('mvol').addEventListener('input', e => { setMusicVolume(+e.target.value); renderSens(); });
$('vol').addEventListener('change', () => sfx('ui'));
renderSens();
// graphics settings
const GFX_DESC = {
  high: 'Full resolution, smooth edges and shadows, best on a gaming PC',
  medium: 'No shadows or edge smoothing and standard resolution, good for laptops and Chromebooks',
  low: 'Medium without the grass, fireflies and light shafts, and a shorter view',
};
const saveGfx = () => { try { localStorage.setItem('voxelstrike-gfx', JSON.stringify(gfx)); } catch {} };
function renderGfx() {
  document.querySelectorAll('#gfxQ button').forEach(b => b.classList.toggle('sel', b.dataset.q === gfx.q));
  $('gfxDesc').textContent = GFX_DESC[gfx.q];
  document.body.classList.toggle('lowfx', gfx.q === 'low');
  $('gfxRes').value = gfx.res; $('gfxResV').textContent = Math.round(gfx.res * 100) + '%';
  $('gfxFps').checked = gfx.fps; $('fps').style.display = gfx.fps ? '' : 'none';
  $('gfxNote').textContent = gfxQ().aa !== gfxAA ? 'Edge smoothing turns ' + (gfxQ().aa ? 'on' : 'off') + ' the next time you reload the page.' : gfx.auto ? 'Turns itself down if the game runs slow, until you pick one' : '';
}
$('gfxQ').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.q === gfx.q) return;
  gfx.q = b.dataset.q; gfx.auto = false; saveGfx(); applyGfx(); renderGfx(); sfx('ui');
});
$('gfxRes').addEventListener('input', e => { gfx.res = +e.target.value; gfx.auto = false; saveGfx(); applyGfx(); renderGfx(); });
$('gfxFps').addEventListener('change', e => { gfx.fps = e.target.checked; saveGfx(); renderGfx(); });
renderGfx();
// touch buttons press 'T:<action>'
const held = a => keys['T:' + a] || a === 'shoot' && autoShot || binds[a].some(c => c && keys[c]);
const isBind = (a, code) => !!code && (code === 'T:' + a || binds[a].includes(code)); // '' is an empty slot
// letter keys are named by what the player's keyboard says on them (Z Q S D on a French one)
const keyAs = {}, AZERTY = { KeyA: 'Q', KeyQ: 'A', KeyW: 'Z', KeyZ: 'W' };
let keyLv = 0;
function keyIs(code, key) { // learned from a key press
  const L = /^Key[A-Z]$/.test(code) && /^[a-z]$/i.test(key) && key.toUpperCase(), was = keyAs[code] || code.slice(3);
  if (!L || L === was) return false;
  if (AZERTY[code]) for (const c in AZERTY) keyAs[c] = AZERTY[code] === L ? AZERTY[c] : c.slice(3); // A/Q and W/Z swap together
  for (let i = 65; i < 91; i++) { const c = 'Key' + String.fromCharCode(i); if (c !== code && (keyAs[c] || c.slice(3)) === L) keyAs[c] = was; }
  keyAs[code] = L;
  return true;
}
function relabel() { keyLv++; renderHelp(); if ($('binds').style.display === 'flex') renderBinds(); }
addEventListener('keydown', e => { if (keyIs(e.code, e.key)) relabel(); }, true);
// the whole layout up front where the browser shares it
if ((document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('keyboard-map') !== false)
  navigator.keyboard?.getLayoutMap?.().then(m => {
    let n = 0;
    m.forEach((k, c) => { if (/^Key[A-Z]$/.test(c) && /^[a-z]$/.test(k) && k.toUpperCase() !== c.slice(3)) { keyAs[c] = k.toUpperCase(); n++; } });
    if (n) relabel();
  }).catch(() => {});
// key names: mouse buttons as pictures, punctuation as itself
const MOUSE_IC = { Mouse0: 'mL', Mouse1: 'mM', Mouse2: 'mR', Mouse3: 'm4', Mouse4: 'm5', WheelUp: 'mUp', WheelDown: 'mDown' };
const KEY_SYM = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  ArrowUp: ico('up'), ArrowDown: ico('down'), ArrowLeft: ico('left'), ArrowRight: ico('right') };
function nice(code) {
  if (!code) return '-';
  const named = { Mouse0: 'Left Click', Mouse1: 'Middle Click', Mouse2: 'Right Click', WheelUp: 'Scroll Up', WheelDown: 'Scroll Down',
    ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt', CapsLock: 'Caps Lock', ...KEY_SYM };
  const m = /^Mouse(\d+)$/.exec(code), pic = MOUSE_IC[code] || (m ? 'mouse' : '');
  return (pic ? ico(pic) + ' ' : '') + (named[code] ?? keyAs[code] ?? (m ? 'Mouse ' + (+m[1] + 1) : code.replace(/^Key|^Digit|^Numpad/, '')));
}
// short label for a hotbar key cap
function keyCap(code) {
  if (!code) return '';
  const m = /^Mouse(\d+)$/.exec(code);
  if (MOUSE_IC[code] || m) return ico(MOUSE_IC[code] || 'mouse') + (m && +m[1] > 2 ? '<small>' + (+m[1] + 1) + '</small>' : '');
  const short = { ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', Space: 'SPACE', CapsLock: 'CAPS',
    Backspace: 'BKSP', Escape: 'ESC', Enter: 'ENTER', Tab: 'TAB', ...KEY_SYM };
  return short[code] ?? keyAs[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'N').toUpperCase().slice(0, 6);
}
const renderHelp = () => renderHotbar();
let rebinding = null;
function renderBinds() {
  $('bindList').innerHTML = ACTIONS.map(([a, label]) => `<span>${label}</span>` + [0, 1].map(s =>
    `<button data-a="${a}" data-s="${s}" class="${rebinding && rebinding.a === a && rebinding.s === s ? 'wait' : ''}">${rebinding && rebinding.a === a && rebinding.s === s ? 'press…' : nice(binds[a][s])}</button>`).join('')).join('');
}
function assign(code) {
  const { a, s } = rebinding; rebinding = null;
  if (code !== null) {
    if (code) for (const k in binds) binds[k] = binds[k].map(c => c === code ? '' : c);
    binds[a][s] = code; saveBinds(); renderHelp(); sfx('ui');
  }
  renderBinds();
}
// rebinding a key (on mousedown so the click itself isn't bound)
$('bindList').addEventListener('mousedown', e => {
  const b = e.target.closest('button'); if (!b || rebinding) return;
  e.stopPropagation(); e.preventDefault();
  rebinding = { a: b.dataset.a, s: +b.dataset.s }; renderBinds(); sfx('ui');
});
// settings tabs
let setTab = 'controls';
function showSetTab(t) {
  setTab = t; rebinding = null; renderBinds(); if (t === 'players') renderPlayers();
  document.querySelectorAll('#setTabs button').forEach(b => b.classList.toggle('sel', b.dataset.t === t));
  document.querySelectorAll('#setBody section').forEach(s => s.style.display = s.dataset.t === t ? '' : 'none');
  $('setBody').scrollTop = 0;
}
$('setTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== setTab) { showSetTab(b.dataset.t); sfx('ui'); } });
function openSettings() { $('acctErr').textContent = ''; showSetTab(setTab); $('binds').style.display = 'flex'; }
$('ctrlBtn').addEventListener('click', e => { e.stopPropagation(); openSettings(); });
$('bindReset').addEventListener('click', () => { rebinding = null; binds = copyBinds(DEFAULT_BINDS); saveBinds(); sens = { ...DEFAULT_SENS }; saveSens(); fovBase = FOV_DEF; try { localStorage.removeItem('voxelstrike-fov'); } catch {} renderSens(); opts = { ...DEFAULT_OPTS }; aimOn = false; saveOpts(); renderOpts(); renderHelp(); renderBinds(); });
renderHelp();
const closeBinds = () => { rebinding = null; $('binds').style.display = 'none'; $('acctPass').value = ''; };
$('bindX').addEventListener('click', closeBinds);
addEventListener('keydown', e => { if (e.code === 'Escape' && !rebinding && $('binds').style.display === 'flex') closeBinds(); });

function press(code) {
  if (!locked || chatting) return;
  if (isBind('menu', code)) { unlockMouse(); return; } // like Esc, but stays fullscreen
  if (isBind('chat', code)) { openChat(); if (chatting) return; }
  if (isBind('shoot', code)) shoot();
  if (isBind('reload', code)) reload();
  if (isBind('aim', code)) { if (WEAPONS[cur].melee) { aimOn = false; inspect(); } else if (opts.toggleAim || code === 'T:aim') aimOn = !aimOn; } // a blade can't aim: it gets played with
  const sw = opts.wheel || !code.startsWith('Wheel');
  const before = cur;
  if (sw && isBind('next', code)) cycle(1);
  if (sw && isBind('prev', code)) cycle(-1);
  for (let s = 0; s < CATS.length; s++) if (sw && isBind('slot' + (s + 1), code)) selectSlot(s);
  if (cur !== before) aimOn = false;
}
// typing tools like Unikey swap keys for letters with no key code (W comes in as ư)
let typedAt = -1e9;
function typedHint(key) {
  if (key?.length !== 1 || key < '\x80' || performance.now() - typedAt < 15000) return;
  typedAt = performance.now();
  netToast('Your typing tool is changing your keys, switch it to English to play\nBộ gõ tiếng Việt đang bật, hãy chuyển sang E để chơi', 6000);
}
addEventListener('keydown', e => {
  if (rebinding) {
    e.preventDefault();
    if (!e.code) { typedHint(e.key); return; }
    assign(e.code === 'Escape' ? null : (e.code === 'Backspace' || e.code === 'Delete') ? '' : e.code);
    return;
  }
  if (chatting) return;
  if (locked && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab' || isBind('chat', e.code))) e.preventDefault();
  if (e.target.tagName === 'INPUT') return;
  if (!e.code) { if (locked) typedHint(e.key); return; }
  if (e.repeat) return;
  keys[e.code] = true;
  press(e.code);
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousedown', e => {
  gestureAt = performance.now();
  if (TOUCH) return; // taps make fake mouse clicks
  const code = 'Mouse' + e.button;
  if (rebinding) { if (!e.target.closest('#bindReset,#bindX,#setTabs,.sliders,.seg,.tick')) { e.preventDefault(); assign(code); } return; }
  if (chatting) { e.preventDefault(); return; }
  // clicks on menus don't shoot
  if (!locked) return;
  keys[code] = true; press(code);
});
addEventListener('mouseup', e => keys['Mouse' + e.button] = false);
addEventListener('contextmenu', e => e.preventDefault());
// lock the mouse, asking for raw input to avoid camera snaps
function lockMouse() {
  if (TOUCH) { touchFull(true); turnWait = scr.h > scr.w; if (!turnWait) setTouchLock(true); return; } // held upright: wait for it to turn
  const el = renderer.domElement;
  clearTimeout(relockT); relockT = 0;
  let p;
  try { p = el.requestPointerLock({ unadjustedMovement: true }); } catch { p = null; }
  if (p?.catch) p.catch(() => el.requestPointerLock()?.catch?.(() => {}));
  else if (!p && document.pointerLockElement !== el) el.requestPointerLock()?.catch?.(() => {});
}
function unlockMouse() { if (TOUCH) setTouchLock(false); else document.exitPointerLock(); }
function setTouchLock(on) { if (touchLock === on) return; touchLock = on; document.dispatchEvent(new Event('pointerlockchange')); }
// phones: fullscreen from a tap, and turned sideways to play (CrazyGames does its own)
let fullP = null, turnWait = false;
function touchFull(turn) {
  if (cg.on || !document.documentElement.requestFullscreen) return;
  if (!document.fullscreenElement && !fullP) fullP = document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}).then(() => { fullP = null; });
  if (turn) Promise.resolve(fullP).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden && TOUCH) unlockMouse(); });
// Chrome refuses to relock right after Esc, so keep retrying for a bit
let gestureAt = -1e9, relockT = 0;
const RELOCK_FOR = 3000, RELOCK_EVERY = 150;
const canRelock = () => !locked && !shopOpen && !inLobby && !matchOver && !armOpen && $('binds').style.display !== 'flex' && $('away').style.display !== 'flex';
let lastMove = 0, lastMoveT = 0, moveHeld = null;
addEventListener('mousemove', e => {
  if (!locked || TOUCH) return;
  let dx = e.movementX, dy = e.movementY;
  const m = Math.hypot(dx, dy), since = e.timeStamp - lastMoveT;
  lastMoveT = e.timeStamp;
  // a lone huge jump is a browser glitch: hold it one move and keep it if the mouse is still going fast
  if (moveHeld) { if (since < 100 && m * 8 + 60 > moveHeld[2]) { dx += moveHeld[0]; dy += moveHeld[1]; } moveHeld = null; }
  else if (m > 250 && m > lastMove * 8 + 60 && since < 40) { moveHeld = [dx, dy, m]; lastMove = m; return; }
  lastMove = m;
  const s = .0022 * sens.mouse * camera.fov / fovBase;
  const gap = e.timeStamp - aaLastT; aaLastT = e.timeStamp;
  const [ay, ap] = aaLook(-dx * s, -dy * s, gap > 0 && gap < 100 ? gap / 1000 : 1 / 60);
  P.yaw += ay;
  P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch + ap));
});
let wheelT = 0;
addEventListener('wheel', e => {
  if (!e.deltaY) return;
  const code = e.deltaY > 0 ? 'WheelDown' : 'WheelUp';
  if (rebinding) { assign(code); return; }
  const now = performance.now(); if (now - wheelT < 120) return;
  wheelT = now; press(code);
}, { passive: true });
$('menu').addEventListener('click', () => {
  if (dead) restart();
  lockMouse();
});
// switching windows mid-match shows a small CLICK TO PLAY bar instead of the menu
const TAP = TOUCH ? 'Tap' : 'Click';
if (TOUCH) $('awayBar').firstChild.textContent = 'TAP TO PLAY';
let blurAt = -1e9, unlockAt = -1e9;
const AWAY_MS = 300;
const runsBehindMenu = () => (pvp() || net.coop) && !dead && !shopOpen && !inLobby && !matchOver && !standoff; // a duel's standoff keeps its own buttons
function showAway(on) { $('away').style.display = on ? 'flex' : 'none'; if (on) $('menu').style.display = 'none'; }
addEventListener('blur', () => {
  blurAt = performance.now();
  if (!locked && blurAt - unlockAt < AWAY_MS && runsBehindMenu() && $('menu').style.display !== 'none') showAway(true);
});
$('away').addEventListener('click', () => lockMouse());
const awayMenu = () => { showAway(false); $('menu').style.display = 'flex'; };
$('awayMenu').addEventListener('click', e => { e.stopPropagation(); awayMenu(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !rebinding && !locked && $('away').style.display === 'flex') awayMenu(); });
document.addEventListener('pointerlockchange', () => {
  locked = TOUCH ? touchLock : document.pointerLockElement === renderer.domElement;
  net.onLock?.(locked);
  if (!locked) unlockAt = performance.now();
  const away = !locked && runsBehindMenu() && (!document.hasFocus() || unlockAt - blurAt < AWAY_MS);
  showAway(away);
  $('menu').style.display = locked || away || shopOpen || inLobby || matchOver || standoff ? 'none' : 'flex';
  $('menuTip').innerHTML = cg.on && binds.menu[0] ? `Tip: press ${nice(binds.menu[0])} for this menu to stay in fullscreen` : '';
  showShop(shopOpen && !locked);
  if (locked) closeArmory();
  if (!locked) {
    for (const k in keys) keys[k] = false;
    aimOn = false;
    const goes = pvp() || net.coop; // matches and co-op carry on without you
    $('menuTitle').textContent = dead ? 'YOU DIED' : goes ? 'MENU' : 'PAUSED';
    $('menuPlay').textContent = dead ? 'TRY AGAIN' : goes ? 'BACK TO GAME' : 'RESUME';
    $('msg').textContent = dead ? `${newBest ? 'NEW BEST! ' : ''}Wave ${wave} · ${kills} kills. ${TAP} to try again` : goes ? '' : TAP + ' to resume';
    $('armBtn').style.display = pvp() && mode !== 'range' ? '' : 'none'; $('menuFriends').style.display = goes && mode !== 'range' ? '' : 'none';
    if (mode === 'range') { $('menuTitle').textContent = 'PICK A GUN'; $('menuPlay').textContent = 'BACK TO THE RANGE'; $('msg').textContent = ''; }
    renderRack();
    $('menuPlayers').style.display = net.on ? '' : 'none';
    renderHelp();
  }
});
// mouse lock refused: retry for a bit, then show the menu
document.addEventListener('pointerlockerror', () => {
  if (shopOpen || inLobby || matchOver) return;
  if (performance.now() - gestureAt < RELOCK_FOR) { if (!relockT) relockT = setTimeout(() => { relockT = 0; if (canRelock()) lockMouse(); }, RELOCK_EVERY); return; }
  if (standoff) return; // the standoff has its own READY
  showAway(false); $('menuTitle').textContent = 'MENU'; $('msg').textContent = TAP + ' to continue'; $('menu').style.display = 'flex';
});

function showLobby(on) {
  inLobby = on; document.body.classList.toggle('inGame', !on); lobbySeen(on);
  $('lobby').style.display = on ? 'flex' : 'none';
  $('hud').style.display = on ? 'none' : '';
  vm.visible = !on;
  if (on) { $('menu').style.display = 'none'; showAway(false); camera.fov = fovBase; camera.updateProjectionMatrix(); musicLobby(); armIcon(); if (typeof renderMissions === 'function') renderMissions(); if (typeof renderEvent === 'function') renderEvent(); } // missions.js and events.js load later
}
$('lobbyBtn').addEventListener('click', e => { e.stopPropagation(); net.leave(); rangeLeave(); restart(); showLobby(true); });

// the play button brings up mode select, then map select
const BASE_MAPS = ['roofs', 'forest', 'cove', 'resort', 'sky'], ALL_MAPS = BASE_MAPS.map(seasonMap); // the rotation: a season swaps some out (season.js)
const rotMaps = () => { ALL_MAPS.splice(0, ALL_MAPS.length, ...BASE_MAPS.map(seasonMap)); }; // again whenever the picker opens, in case the month turned
const V_MAPS = 16; // bump when the map pictures change
const Z_MAPS = ['yard', 'graveyard', 'farm']; // zombie-only maps (tables.js COOP_MAPS too)
const DUEL_MAPS = ['ghosttown', 'temple']; // tables.js DUEL_MAPS too
// ?walk=ghosttown on this PC: PLAY puts you on that map alone, no bots or clock, to look around (duel maps have no offline game)
const walkMap = (w => /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && MAPS[w] ? w : null)(new URLSearchParams(location.search).get('walk'));
const MODES = [
  { id: 'dm', name: 'DEATHMATCH', desc: 'A 4 minute free-for-all, top score wins', maps: ALL_MAPS },
  { id: 'team', name: 'TEAM FIGHT', desc: '4 minutes of blue vs red, most kills wins', maps: ALL_MAPS },
  { id: 'blitzMenu', name: 'BLITZ', desc: '90 seconds to rack up all the kills you can', sub: [
    { id: 'blitz', name: 'FREE FOR ALL', title: 'BLITZ · FREE FOR ALL', desc: 'Everyone for themselves, most kills wins', maps: ALL_MAPS },
    { id: 'blitzTeam', name: 'TEAM', title: 'BLITZ · TEAM', desc: 'Blue vs red, most kills wins', maps: ALL_MAPS },
  ] },
  { id: 'duel', name: 'DUEL', desc: 'Just you and one rival, most kills wins', maps: DUEL_MAPS },
  { id: 'zombies', name: 'SOLO', title: 'ZOMBIE WAVES · SOLO', desc: 'Test your loadout and strategy against endless zombie waves', maps: Z_MAPS },
  { id: 'coop', name: 'CO-OP', title: 'ZOMBIE WAVES · CO-OP', desc: `Up to ${COOP_CAP} of you against the waves, so watch each other's backs`, maps: Z_MAPS },
  { id: 'range', name: 'TARGET RANGE', desc: 'Try out any gun on dummies that show every hit', maps: ['range'] },
];
// the first page: MAIN and ZOMBIES, each a page of its modes with the picked one's maps under them
const PICK_GROUPS = [
  { id: 'main', name: 'MAIN', desc: 'Deathmatch, Team\u00a0Fight, Blitz and Duel', modes: ['dm', 'team', 'blitzMenu', 'duel'] },
  { id: 'zombies', name: 'ZOMBIES', desc: 'Solo or co-op against endless waves', modes: ['zombies', 'coop'] },
];
const PLAY_MODES = MODES.flatMap(m => m.sub ? m.sub.map(s => ({ ...s, parent: m.id })) : [m]);
const tabOf = id => PLAY_MODES.find(m => m.id === id)?.parent || id; // both Blitzes sit under BLITZ
const noPill = id => id === 'zombies' || id === 'coop' || id === 'duel'; // co-op and duels are always online
if (!MAPS[mapId]) mapId = 'yard';
const savedMode = localStorage.getItem('voxelstrike-mode');
if (PLAY_MODES.some(m => m.id === savedMode && m.id !== 'range')) mode = savedMode === 'coop' ? 'zombies' : savedMode;
// where the picker is: the first page, a group's page (one mode picked, maybe as a private room) or the code page
let pickGrp = null, pickMode = null, pickPriv = false, pickJoin = false;
// ONLINE / VS BOTS switch
const onlinePref = () => { if (net.wsOk === false) return false; const s = localStorage.getItem('voxelstrike-online'); return s === null ? true : s === '1'; };
function renderPill() {
  const on = onlinePref(), blocked = net.wsOk === false;
  document.querySelectorAll('#pickPill button').forEach(b => { b.classList.toggle('sel', (b.dataset.on === '1') === on); b.disabled = blocked && b.dataset.on === '1'; });
  $('pillNote').textContent = blocked ? 'Online play is not available on this network' : on ? 'Play against other people' : 'A match against bots on this device';
}
$('pickPill').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  localStorage.setItem('voxelstrike-online', b.dataset.on); renderPill(); sfx('ui');
});
const modeIcon = id => `<span class="mi"><img src="${MODE_ICONS[id].src}" data-w="${MODE_ICONS[id].w}" data-h="${MODE_ICONS[id].h}"></span>`;
function renderPick() {
  const g = PICK_GROUPS.find(g => g.id === pickGrp), m = g && PLAY_MODES.find(m => m.id === pickMode);
  const page = !g ? 'top' : pickJoin ? 'code' : 'grp';
  $('pick').dataset.page = page;
  $('pickTitle').textContent = page === 'top' ? 'SELECT MODE' : page === 'code' ? 'JOIN WITH A CODE' : pickPriv ? 'PRIVATE MATCH' : g.name;
  $('pickBack').innerHTML = ico('left') + ' ' + (page === 'top' ? 'BACK' : page === 'code' ? g.name : 'MODES');
  if (page === 'top') {
    $('pickList').className = 'top';
    $('pickList').innerHTML = PICK_GROUPS.map(g => `<button data-grp="${g.id}">${modeIcon(g.id)}<b>${g.name}</b><small>${g.desc}</small></button>`).join('')
      + `<div class="rngRow"><button data-go="range" title="${MODES.find(x => x.id === 'range').desc}">${modeIcon('range')}<b>TARGET RANGE</b></button></div>`;
    fitModeIcons(); return;
  }
  if (page === 'code') {
    $('pickList').className = 'code';
    $('pickList').innerHTML = `<div class="codeBox"><p>Ask a friend for their room code</p><input id="codeIn" maxlength="6" placeholder="CODE" autocomplete="off" spellcheck="false" autocapitalize="characters"><button id="codeGo">JOIN</button><p id="codeErr"></p></div>`;
    $('codeIn').focus(); return;
  }
  // the group's modes in a row
  if ($('pickTabs').dataset.g !== g.id) {
    $('pickTabs').dataset.g = g.id;
    $('pickTabs').innerHTML = g.modes.map(id => `<button data-mode="${id}">${modeIcon(id)}<b>${MODES.find(x => x.id === id).name}</b></button>`).join('');
  }
  const tab = MODES.find(x => x.id === tabOf(pickMode));
  document.querySelectorAll('#pickTabs button').forEach(b => b.classList.toggle('sel', b.dataset.mode === tab.id));
  $('pickDesc').textContent = pickPriv ? 'Pick a map for your room, then share its code with friends' : tab.desc;
  // Blitz comes as a free-for-all or in teams
  $('pickSub').innerHTML = tab.sub ? tab.sub.map(s => `<button data-sub="${s.id}"${s.id === pickMode ? ' class="sel"' : ''}>${s.name}</button>`).join('') : '';
  $('pickSub').style.display = tab.sub ? '' : 'none';
  const bare = !tab.sub && noPill(pickMode); // DUEL and ZOMBIES have no switches
  $('pickSegs').style.display = bare ? 'none' : '';
  $('pick').classList.toggle('bare', bare && !g.modes.every(noPill)); // DUEL's maps come up, the modes stay put
  $('pick').classList.toggle('many', PLAY_MODES.some(x => g.modes.includes(tabOf(x.id)) && x.maps.length > 3)); // a phone held upright keeps two rows of maps
  const pill = !noPill(pickMode) && !pickPriv;
  $('pickPill').style.display = pill ? '' : 'none'; $('pillNote').style.visibility = pill ? '' : 'hidden'; if (pill) renderPill();
  if (!$('privBtn').innerHTML) { $('privBtn').innerHTML = `<img src="${MODE_ICONS.private.src}"> PRIVATE MATCH`; $('codeBtn').innerHTML = `<img src="${MODE_ICONS.code.src}"> JOIN WITH CODE`; }
  $('privBtn').classList.toggle('sel', pickPriv);
  $('pickList').className = 'maps';
  $('pickList').innerHTML = m.maps.map(id => { const d = MAPS[id], size = d.size[0].toUpperCase() + d.size.slice(1), r = RULES[m.id];
    return `<button data-map="${id}" style="background-image:linear-gradient(transparent 45%,rgba(0,0,0,.72)),url('img/maps/${id}.jpg?v=${V_MAPS}')"><b>${d.name.toUpperCase()}</b><small>${size}${r ? ` · ${r.players[d.size]} players` : m.id === 'coop' ? ` · ${COOP_CAP} players` : ''}</small></button>`; }).join('');
  fitModeIcons();
}
// mode icons at a whole number of screen pixels per art pixel, so every line is as thick as the rest
function fitModeIcons() {
  if (!pickOpen()) return;
  const dpr = devicePixelRatio || 1;
  for (const im of document.querySelectorAll('#pick .mi img')) {
    const r = zRect(im.parentNode), aw = +im.dataset.w, ah = +im.dataset.h, k = Math.max(1, Math.round(Math.min(r.width * dpr / aw, r.height * dpr / ah)));
    let z = 1; for (let a = im; a; a = a.parentElement) z *= parseFloat(getComputedStyle(a).zoom) || 1; // a zoomed menu
    im.style.width = aw * k / dpr / z + 'px'; im.style.height = ah * k / dpr / z + 'px';
  }
}
addEventListener('resize', () => { if (pickOpen()) fitModeIcons(); });
const replay = el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); };
// open MAIN or ZOMBIES on the mode you played last there
function pickGroup(id) {
  const g = PICK_GROUPS.find(g => g.id === id), saved = localStorage.getItem('voxelstrike-mode');
  pickGrp = id; pickPriv = false; pickJoin = false; pickMode = null;
  pickTo(g.modes.includes(tabOf(saved)) ? saved : g.modes[0]);
}
// one click on a mode shows its maps
function pickTo(id) {
  const tab = MODES.find(x => x.id === id);
  if (tab?.sub) id = tab.sub.some(s => s.id === pickMode) ? pickMode : tab.sub.find(s => s.id === localStorage.getItem('voxelstrike-mode'))?.id || tab.sub[0].id;
  if (id === 'zombies') pickPriv = false; // solo has no rooms
  pickMode = id; mode = id === 'coop' ? 'zombies' : id; localStorage.setItem('voxelstrike-mode', id); // co-op plays zombie waves
  const m = PLAY_MODES.find(m => m.id === id); if (!m.maps.includes(mapId)) mapId = m.maps[0];
  renderPick(); replay($('pickDesc')); replay($('pickList'));
}
const pickOpen = () => $('pick').style.display === 'flex';
function showPick(on) {
  $('pick').style.display = on ? 'flex' : 'none';
  $('lobbyUI').style.display = on ? 'none' : '';
  if (on) { rotMaps(); pickGrp = null; pickPriv = false; pickJoin = false; renderPick(); }
}
$('playBtn').addEventListener('click', () => { sfx('ui'); if (TOUCH) touchFull(true); if (walkMap) return startWalk(); if (needStarter()) return startStarter(); showPick(true); net.probe?.(); }); // your first game skips the picker
// ?walk: alone on the map, a duel map from one end looking down it
function startWalk() {
  mode = 'dm'; mapId = walkMap; restart(); showLobby(false);
  const e = MAP.duel?.ends?.[0]; if (e) respawnYou(e[0], e[1]);
  lockMouse();
}
$('pickBack').addEventListener('click', () => {
  if (pickJoin) pickJoin = false;
  else if (pickGrp) { pickGrp = null; pickPriv = false; }
  else { showPick(false); sfx('ui'); return; }
  renderPick(); sfx('ui');
});
function joinWithCode() {
  const code = ($('codeIn')?.value || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
  if (code.length !== 6) { $('codeErr').textContent = 'A code is 6 letters and numbers'; return; }
  $('codeErr').textContent = ''; sfx('ui'); net.start({ code });
}
$('pickTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b || tabOf(pickMode) === b.dataset.mode) return;
  pickTo(b.dataset.mode); sfx('ui');
});
$('pickSub').addEventListener('click', e => {
  const b = e.target.closest('[data-sub]'); if (!b || b.dataset.sub === pickMode) return;
  pickTo(b.dataset.sub); sfx('ui');
});
// a private room of the mode you've picked (a private zombie room is co-op)
$('privBtn').addEventListener('click', () => { pickPriv = !pickPriv; if (pickPriv && pickMode === 'zombies') pickTo('coop'); else { renderPick(); replay($('pickDesc')); } sfx('ui'); });
$('codeBtn').addEventListener('click', () => { pickJoin = true; renderPick(); sfx('ui'); });
$('pickList').addEventListener('click', e => {
  if (e.target.closest('#codeGo')) return joinWithCode();
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.grp) { pickGroup(b.dataset.grp); sfx('ui'); return; }
  if (b.dataset.go === 'range') { showPick(false); startRange(); return; } // one map: straight in
  if (!b.dataset.map) return;
  mapId = b.dataset.map; localStorage.setItem('voxelstrike-map', mapId);
  // online: net.js finds a room
  if (pickMode === 'coop') { net.start({ mode: 'coop', map: mapId, create: pickPriv }); return; }
  if (mode !== 'zombies' && (pickPriv || onlinePref() || mode === 'duel')) { net.start({ mode, map: mapId, create: pickPriv }); return; }
  showPick(false); restart(); showLobby(false); lockMouse();
});
$('pickList').addEventListener('keydown', e => { if (e.target.id === 'codeIn' && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); joinWithCode(); } });
addEventListener('keydown', e => { if (e.code === 'Escape' && inLobby && pickOpen()) $('pickBack').click(); });
// your name
$('nameIn').value = myName;
const saveName = () => { $('nameIn').value = setMyName($('nameIn').value); };
$('nameIn').addEventListener('change', saveName);
$('nameIn').addEventListener('blur', saveName);
$('nameIn').addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'NumpadEnter') $('nameIn').blur(); });
$('nameDice').addEventListener('click', () => { $('nameIn').value = setMyName(newMyName(myName)); sfx('ui'); });
document.addEventListener('pointerlockchange', () => { if (document.activeElement === $('nameIn')) $('nameIn').blur(); });
$('lobbySet').addEventListener('click', () => { openSettings(); sfx('ui'); });

$('setIcon').src = pixPic(ICON_PIX.gear, 8).toDataURL();
// play button triangle
$('playIcon').src = (() => {
  const N = 22, S = 10, SS = 6, c = document.createElement('canvas'); c.width = c.height = N * S;
  const g = c.getContext('2d'), P = [[4.5, 2], [20.5, 11], [4.5, 20]], W = 1.35;
  const edges = P.map((a, k) => { const b = P[(k + 1) % 3], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l, a]; });
  const out = (x, y) => Math.max(...edges.map(([nx, ny, a]) => (x - a[0]) * nx + (y - a[1]) * ny)) * (edges[0][0] * (P[2][0] - P[0][0]) + edges[0][1] * (P[2][1] - P[0][1]) > 0 ? -1 : 1);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), LINE = [13, 74, 40];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let fill = 0, line = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const d = out(x + (i + .5) / SS, y + (j + .5) / SS); if (d < 0) fill++; else if (d < W) line++; }
    const cov = (fill + line) / (SS * SS); if (!cov) continue;
    const top = mix([255, 255, 255], [212, 242, 221], y / N), col = mix(LINE, top, fill / (fill + line));
    g.fillStyle = `rgba(${col.map(Math.round)},${Math.min(1, cov * 1.15)})`; g.fillRect(x * S, y * S, S, S);
  }
  return c.toDataURL();
})();
// mode icons
function artIcon(rows, pal, scale = 8) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let col = pal[rows[y][x]]; if (!col) continue;
    if (typeof col === 'function') col = col(x, y, w, h);
    g.fillStyle = col; g.fillRect(x * scale, y * scale, scale, scale);
    if (col !== '#000' && y >= h / 2) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x * scale, y * scale, scale, scale); }
  }
  return { src: c.toDataURL(), w, h };
}
const BOLT_ICON = [
  '....KKKKKK.', '...KyyyyyK.', '...KyyyyK..', '..KyyyyK...', '..KyyyKKKKK', '.KyyyyyyyyK',
  '.KKKKKyyyK.', '.....KyyK..', '....KyyK...', '....KyK....', '...KyK.....', '...KK......',
];
const LOCK_ICON = [
  '....KKKK....', '...KbbbbK...', '..KbbKKbbK..', '..KbK..KbK..', '..KbK..KbK..', '.KKKKKKKKKK.',
  '.KyyyyyyyyK.', '.KyyyKKyyyK.', '.KyyyKKyyyK.', '.KyyyyKyyyK.', '.KyyyyyyyyK.', '.KKKKKKKKKK.',
];
const KEY_ICON = [
  '..KKKK..........', '.KyyyyK.........', 'KyyyyyyKKKKKKKKK', 'KyyKKyyyyyyyyyyK', 'KyyKKyyKKKKyKyKK',
  'KyyyyyyK..KyKyK.', '.KyyyyK...KKKKK.', '..KKKK..........',
];
// stopwatch
const CLOCK_ICON = (() => {
  const N = 13, c = 6, rows = ['.....KKK.....', '.....KwK.....'];
  for (let y = 0; y < N; y++) {
    let r = '';
    for (let x = 0; x < N; x++) { const d = Math.hypot(x - c, y - c); r += d > 6.4 ? '.' : d > 5.4 || (x === c && y >= 2 && y <= c) || (y === c && x >= c && x <= c + 3) ? 'K' : 'w'; }
    rows.push(r);
  }
  return rows;
})();
const iconFigure = c => ['KKKKKKK', 'KhhhhhK', 'KsssssK', 'KsKsKsK', 'KsssssK', 'KKKKKKK', `K${c.repeat(5)}K`, `K${c.repeat(5)}K`, `K${c.repeat(5)}K`, `K${c.repeat(5)}K`, 'KKKKKKK'];
const TEAM_ICON = iconFigure('b').map((r, k) => r + '..' + iconFigure('r')[k]);
const Z_ICON = artIcon([
  'KKKKKKKKKKKK', 'KddddddddddK', 'KdgggddgggdK', 'KggggggggggK', 'KgKKggggKKgK', 'KgKKggggKKgK',
  'KggggggggggK', 'KggggggggggK', 'KggKKKKKKggK', 'KggggggggggK', 'KggggggggggK', 'KKKKKKKKKKKK',
], { K: '#000', g: '#5aa844', d: '#3d7d2e' }, 11);
const MODE_ICONS = {
  zombies: Z_ICON,
  range: artIcon(Array.from({ length: 18 }, (_, y) => Array.from({ length: 18 }, (_, x) => { // a target with two holes in it
    const d = Math.hypot(x - 8.5, y - 8.5);
    return (x === 5 && y === 11) || (x === 12 && y === 5) ? 'K' : d > 8.9 ? '.' : d > 8 ? 'K' : d < 1.9 ? 'R' : 'RW'[Math.floor((8 - d) / 1.55) % 2];
  }).join('')), { K: '#000', R: '#e0302a', W: '#f2efe6' }),
  coop: artIcon(TEAM_ICON, { K: '#000', h: '#5a3a1e', s: '#e8b48a', b: '#5aa844', r: '#8ff0b6' }),
  dm: artIcon([
    '....KKKKKKKK....', '..KKWWWWWWWWKK..', '.KWWWWWWWWWWWWK.', 'KWWWWWWWWWWWWWGK', 'KWWWWWWWWWWWWWGK', 'KWWKKKKWWKKKKWGK',
    'KWWKRRKWWKRRKWGK', 'KWWKKKKWWKKKKWGK', 'KWWWWWWKKWWWWWGK', '.KWWWWKKKKWWWGK.', '..KWWWWWWWWWGK..', '..KWKWKWKWKWGK..',
    '..KWKWKWKWKWGK..', '...KKKKKKKKKK...',
  ], { K: '#000', W: '#f0f0ea', G: '#b9bcc2', R: '#e0302a' }),
  team: artIcon(TEAM_ICON, { K: '#000', h: '#5a3a1e', s: '#e8b48a', b: '#3d7ce6', r: '#e0453a' }),
  blitzMenu: artIcon(CLOCK_ICON, { K: '#000', w: '#fff3c4' }),
  blitz: artIcon(BOLT_ICON, { K: '#000', y: '#ffd23a' }),
  blitzTeam: artIcon(BOLT_ICON, { K: '#000', y: (x, y) => x + y < 11 ? '#3d7ce6' : '#e0453a' }),
  private: artIcon(LOCK_ICON, { K: '#000', y: '#e0b84a', b: '#aab2bc' }),
  code: artIcon(KEY_ICON, { K: '#000', y: '#e0b84a' }),
  main: artIcon([ // a pistol
    '...KK.............K...', '..KddKKKKKKKKKKKKKdK..', '.KwwwwwwwwwwwwwwwwwwK.', '.KsssdsdsdssssssssssK.', '.KsssdsdsdssssssssssK.', '..KddddddddddddddKKK..', '..KHhhhhKdKsKdKKK.....',
    '..KHhhhhKdKKKdK.......', '.KHhhhhK.KdddK........', '.KHhhhhK..KKK.........', '.KHhhhhK..............', 'KHhhhhK...............', 'KHhhhhK...............', '.KKKKK................',
  ], { K: '#000', w: '#f2f5f8', s: '#b9c0c9', d: '#5d6672', h: '#8a5a2e', H: '#b07a42' }),
  duel: artIcon([ // two swords crossed
    '.K.................K.', 'KwKK.............KKwK', '.KwsK...........KswK.', '..KwsK.........KswK..', '...KwsK.......KswK...', '....KwsK.....KswK....', '.....KwsK...KswK.....',
    '......KwsK.KswK......', '.......KwsKswK.......', '........KwsKK........', '........KKwsK........', '.......KswKwsK.......', '....KKKswK.KwsKKK....', '...KyyswK...KwsyyK...',
    '....KyyK.....KyyK....', '...KhhyyK...KyyhhK...', '..KhhKKK.....KKKhhK..', '.KyyK...........KyyK.', '..KK.............KK..',
  ], { K: '#000', w: '#f2f5f8', s: '#b9c0c9', y: '#e0b84a', h: '#7a4f2a' }),
};
showLobby(true);

// reset the world for a new game (spot = where the server put you)
// nothing left in the world: zombies, bots and other players, shots and effects
function worldClear() {
  zombies.forEach(z => { scene.remove(z.g); if (z.rock) scene.remove(z.rock); if (z.kfx) kfxGone(z); if (z.angel) angelGone(z); z.free?.(); }); zombies.length = 0;
  booms.forEach(b => { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); }); booms.length = 0;
  rockets.forEach(r => scene.remove(r.m)); rockets.length = 0; bomblets.forEach(b => scene.remove(b.m)); bomblets.length = 0; clearMeteors(); clearSeasonFx();
  flames.forEach(f => scene.remove(f.m)); flames.length = 0; clearPatches();
  flares.forEach(f => scene.remove(f.m)); flares.length = 0; grenades.forEach(g => scene.remove(g.m)); grenades.length = 0; clearBeams(); clearTracers(); clearLances(); clearBolts(scene); clearMyths();
  parts.length = 0; partsDraw(); clearDrops(scene); kfxClear(scene); rangeClear(); heard.length = 0;
}
function restart(spot) {
  if (zLive || mode === 'zombies' && wave && !dead) saveBest(); // left a zombie run: it still counts
  boostStart(); worldClear(); recoilReset();
  useMap(mapId); setupPads();
  Object.assign(P, { downed: false, waiting: false, drowned: false, swim: false, hitBy: null, burn: 0, slowT: 0, stunT: 0, stunCD: 0, vy: 0, mvx: 0, mvz: 0, yaw: 0, pitch: 0, hp: 100, max: 100, armor: 0, maxArmor: 0, dr: 0, kx: 0, kz: 0, lx: 0, lz: 0, onRamp: false }); P.pos.set(0, groundAt(0, 0, .35, floorY(0, 0)), 0); P.pos.lag = 0;
  if (spot) { P.pos.set(spot.x, spot.y ?? 0, spot.z); P.yaw = spot.yaw ?? 0; }
  wave = 0; toSpawn = 0; waveWait = 1.5; kills = 0; coins = 0; dead = false; shopWave = 0; shopOpen = false; armorBought = 0; waveReward = null; resetRun(); zRunNew(); if (typeof coopReset === 'function') coopReset();
  WEAPONS.forEach((w, i) => { lvl[i] = 0; applyLvl(i); ammo[i] = w.mag; owned[i] = !!w.free; reserve[i] = w.inf ? Infinity : w.free ? resMax(i) : 0; }); cancelReload(); soundsOff(); newBest = false;
  emptyPads();
  cur = gi('voxel'); aimOn = false; resetSlots(); buildGun(); renderHotbar();
  setupMode();
}
