// online play: the server runs rooms and checks hits, you own your movement
const NET_V = 1;
const GEN_MSG = "That room's on a different version of the game";
const NET_GEN = 11; // content version: rooms hold one, bump it when new guns or maps ship
const NET_DEV = /[?&]dev=1\b/.test(location.search) || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
const NET_HTTP = /[?&]srv=(https?:\/\/[\w.:-]+)/.exec(location.search)?.[1] || (NET_DEV ? 'http://127.0.0.1:8787' : CLOUD); // ?srv= points at another server
const NET_WS = NET_HTTP.replace(/^http/, 'ws');
const NET_BUILD = (m => m ? 1000 + m[1] * 10 + (m[2] | 0) : 0)(document.currentScript?.src.match(/[?&]v=alpha-(\d+)(?:\.(\d+))?/)); // 1111 for alpha-11.1: lets the server spot old cached clients
// a hit that moves its victim: a harpoon hauls them toward where it came from, anything else throws them away from it
function netLaunch(o, c, m) { const W = BASE[gi(m.gun)], from = new THREE.Vector3(m.launch[1], m.launch[2], m.launch[3]); if (W?.reel) reelIn(o, from, m.launch[0]); else launch(o, c, from, m.launch[0], false, W?.launch); }
const NET_RATE = 50; // ms between packets (20 a second)
const NET_HIST = 600; // ms of position history for smoothing
const REJOIN_FOR = 25000; // keep trying to get back in this long (the server holds your place 30 s)
// guest id that stays the same on this device
let guestId = localStorage.getItem('voxelstrike-guest');
if (!/^[0-9a-f]{16}$/.test(guestId || '')) {
  guestId = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem('voxelstrike-guest', guestId); } catch {}
}
const netToastEl = $('netToast');
let netToastT = 0;
function netToast(text, ms = 3200) { // message that shows over anything
  netToastEl.textContent = text; netToastEl.classList.add('show');
  clearTimeout(netToastT); netToastT = setTimeout(() => netToastEl.classList.remove('show'), ms);
}
const safeCss = c => /^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : '#e8e8e8';
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
// bodies face the opposite way from the camera yaw
const bodyYaw = y => y + Math.PI;

net = (() => {
  // server clock estimate from pings (slides, never jumps)
  const clock = { off: 0, target: 0, rtt: 0, jitter: 0, samples: [] };
  const localNow = () => performance.now();
  const now = () => localNow() + clock.off;
  let lastTc = 0;
  function pong(c, s) {
    const t = localNow(), rtt = t - c;
    clock.samples.push({ t, rtt, off: s + rtt / 2 - t });
    clock.samples = clock.samples.filter(x => t - x.t < 10000);
    const best = clock.samples.reduce((a, b) => b.rtt < a.rtt ? b : a);
    clock.target = best.off; clock.rtt = best.rtt;
    clock.jitter = clock.samples.reduce((s, x) => s + (x.rtt - best.rtt), 0) / clock.samples.length;
  }
  const interpDelay = () => Math.max(100, Math.min(300, 100 + 2 * clock.jitter)); // how far in the past other players are drawn

  // state
  let ws = null, welcomed = false, pid = 0, key = '', room = '', code = null, myTeamRaw = 0;
  let hostPid = 0; // whose client runs the room's bots
  let phase = 'wait', matchEnd = 0, rulesCap = 0;
  let sudden = false, firstSpawn = true, lastRival = null; // duels: a tie played on, the first spawn goes to your end of the map, who you faced
  let alive = false, respawnAt = 0, readySent = false, readyT = 0;
  let seq = 0, fired = 0, hits = [], evFlags = 0, pjSeq = 0, renderT = 0, shotN = 0; // shotN counts every shot, yours and your bots'
  let last = null; // for PLAY AGAIN
  let roomMode = ''; // the room's mode: 'coop' plays zombie waves
  let zhits = [], zev = [], zhurts = [], zPk = 0, mateList = []; // co-op: hits for the host, the host's events and who its zombies hurt
  let starting = null;
  let rejoinInfo = null; // to get back in after a dropped connection
  const remotes = new Map();
  let roster = { recs: [], youRec: null };
  let lastTop = '', lastBoard = '', lastSec = 0;
  const api = { on: false, banner: '', wsOk: null, code: null, serverPads: false, lvBase: 0 }; // serverPads: the server stocks the pads; lvBase: the room's level band

  function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }

  // can this network reach the game server? (school filters often can't)
  function probe() {
    if (api.wsOk !== null) return;
    const saved = sessionStorage.getItem('voxelstrike-ws');
    if (saved) { api.wsOk = saved === 'yes'; return; }
    let done = false;
    const finish = ok => { if (done) return; done = true; api.wsOk = ok; try { sessionStorage.setItem('voxelstrike-ws', ok ? 'yes' : 'no'); } catch {} try { s.close(); } catch {} if (typeof renderPill === 'function' && pickOpen()) renderPill(); };
    let s;
    try { s = new WebSocket(NET_WS + '/play/ws/probe'); } catch { finish(false); return; }
    s.onmessage = () => finish(true); s.onopen = () => finish(true);
    s.onerror = () => finish(false); s.onclose = () => finish(false);
    setTimeout(() => finish(false), 3000);
  }

  // your name, look and gear for the server
  function myGear() { // every gun you own, since you can swap mid-match
    const load = CATS.map(([c]) => BASE[loadoutGun(c)].id), stars = {};
    BASE.forEach((w, i) => { if (hasGun(i)) stars[w.id] = Math.max(0, Math.min(2, gunUse(i) - 1)); });
    if (trialOn()) stars[BASE[trialNow()].id] = 0;
    return { armor: wornArmor(), boots: wornBoots(), hat: wornHat(), kfx: wornKfx(), stars, load, lv: prof.lv, skins: Object.fromEntries(load.map(id => [id, gunSkin(gi(id))]).filter(([, s]) => s)) }; // lv: how grown a gun that grows is; skins: what your guns wear
  }
  function hello(rejoin = null) {
    const m = { t: 'hello', v: NET_V, gen: NET_GEN, build: NET_BUILD, name: myName, look: lookSent(), gear: myGear(), lv: prof.lv, boost: boostSet() > 0 }; // a drawn skin follows in its own message
    if (auth?.token) m.token = auth.token; else m.guest = guestId;
    if (rejoin) m.rejoin = rejoin;
    send(m);
  }

  // starting a match; if it fails we fall back to a bot match
  const findingEl = $('finding'), findingMsg = $('findingMsg');
  function showFinding(text) { findingMsg.textContent = text; findingEl.style.display = 'flex'; }
  function hideFinding() { findingEl.style.display = 'none'; }
  const errText = e => e instanceof TypeError ? 'Could not reach the servers' : e?.message; // fetch's own words are no use to a player
  async function fetchJson(path, opts) {
    const r = await fetch(NET_HTTP + path, { ...opts, headers: { 'Content-Type': 'application/json' } });
    let j = {}; try { j = await r.json(); } catch {}
    return { status: r.status, ...j };
  }
  // the public match you were last in (this tab), so a drop or a reload can take you back to it
  const BACK = 'voxelstrike-back';
  function markBack() { if (api.on && room && !code && phase !== 'over' && roomMode !== 'duel') try { sessionStorage.setItem(BACK, JSON.stringify({ room, mode: roomMode, map: mapId, gen: NET_GEN, t: Date.now() })); } catch {} }
  function forgetBack() { try { sessionStorage.removeItem(BACK); } catch {} }
  function backRoom(o) {
    let b = null; try { b = JSON.parse(sessionStorage.getItem(BACK)); } catch {}
    return b && !o.code && !o.create && !o.room && b.mode === o.mode && b.map === o.map && b.gen === NET_GEN && Date.now() - b.t < 300e3 ? b.room : null;
  }
  addEventListener('pagehide', markBack);
  function start(o) {
    if (starting) return;
    if (api.on) leave();
    o.room ||= backRoom(o); // back to the match you dropped out of
    last = o; // kept for PLAY AGAIN
    const job = starting = { o, not: [], tries: 0, dead: false, timer: 0 };
    showFinding(o.move ? `OFF TO THE ${MAPS[o.map].name.toUpperCase()}…` : o.friend ? `JOINING ${o.friend.toUpperCase()}…` : o.code ? `JOINING ROOM ${o.code}…` : o.create ? 'MAKING YOUR ROOM…' : 'FINDING MATCH…');
    job.timer = setTimeout(() => fail(job, 'Took too long to reach the servers'), 8000);
    findRoom(job).catch(e => fail(job, errText(e) || 'Could not reach the servers'));
  }
  async function findRoom(job) {
    const { o } = job;
    let r;
    if (o.code) {
      r = await fetchJson('/play/code/' + o.code);
      if (r.status === 404 || r.status === 422) throw new Error('No room with that code');
      if (!r.room) throw new Error('Could not look up that code');
      if ((r.gen || 1) !== NET_GEN) throw new Error(GEN_MSG);
      o.mode = r.mode; o.map = r.map;
    } else if (o.create) {
      r = await fetchJson('/play/private', { method: 'POST', body: JSON.stringify({ mode: o.mode, map: o.map, gen: NET_GEN }) });
      if (!r.room) throw new Error(r.error || 'Could not make a room');
      o.code = r.code;
    } else if (o.room) { // a public room by name (a friend's, or PLAY AGAIN)
      r = { room: o.room };
    } else {
      r = await fetchJson(`/play/find?mode=${encodeURIComponent(o.mode)}&map=${encodeURIComponent(o.map)}&not=${job.not.join(',')}&gen=${NET_GEN}&lv=${prof.lv}`);
      if (!r.room) throw new Error(r.error || 'No room found');
    }
    if (job.dead) return;
    connect(r.room, job, null);
  }
  function connect(roomName, job, rejoin) {
    try { ws = new WebSocket(NET_WS + '/play/ws/' + roomName); } catch { if (job) fail(job, 'Could not open a connection'); return; }
    const sock = ws;
    room = roomName; welcomed = false;
    sock.onopen = () => hello(rejoin);
    sock.onmessage = e => { if (sock !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m, job); };
    sock.onclose = e => { if (sock !== ws) return; onClose(e.code, e.reason, job); };
    sock.onerror = () => {};
  }
  function fail(job, why) {
    if (job.dead) return;
    job.dead = true; clearTimeout(job.timer); starting = null;
    if (ws && !welcomed) { try { ws.close(1000); } catch {} ws = null; }
    hideFinding();
    const o = job.o;
    if (o.code && !o.mode) { // bad code: stay on the code page
      const err = $('codeErr'); if (err) err.textContent = why; else netToast(why);
      return;
    }
    if (o.mode === 'duel') { netToast(why, 4000); return; } // a duel needs someone real
    netToast(`${why}, ${o.mode === 'coop' ? 'playing solo' : 'playing against bots'}`, 4000);
    mode = o.mode === 'coop' ? 'zombies' : o.mode; mapId = o.map;
    showPick(false); restart(); showLobby(false); lockMouse();
  }
  function cancelStart() {
    if (!starting) return;
    starting.dead = true; clearTimeout(starting.timer); starting = null;
    if (ws) { try { ws.close(1000); } catch {} ws = null; }
    hideFinding();
  }
  $('findingX').addEventListener('click', () => { cancelStart(); sfx('ui'); });

  // connection lost or ended
  function onClose(codeNum, reason, job) {
    const wasOn = api.on;
    if (job && !job.dead && !welcomed) { // never got in
      if (codeNum === 4001 && job.tries++ < 3 && !job.o.code) { // room full: try another
        if (job.o.room) { job.o.room = null; netToast('That room is full, finding another', 3000); } else job.not.push(room);
        findRoom(job).catch(e => fail(job, errText(e) || 'No room found')); return;
      }
      const why = { 4000: 'The game was updated, reload the page to play online', 4001: 'That room is full', 4002: 'The server did not like that request', 4003: 'You were removed from that room', 4005: 'You joined from another tab', 4006: GEN_MSG }[codeNum];
      fail(job, why || 'Could not connect');
      return;
    }
    ws = null;
    if (!wasOn) return;
    if (codeNum === 4010) { if (!matchOver) { matchOver = true; again(); } return; } // match ended normally (or you got in as it ended: the room starts over, so in again)
    if (codeNum === 1012 || codeNum === 1006 || codeNum === 1001 || codeNum === 1011) { // dropped: keep trying to get back in while your place is held
      if (rejoinInfo && !matchOver && localNow() < (rejoinInfo.until ||= localNow() + REJOIN_FOR)) { netToast('Reconnecting…', 2500); setTimeout(() => { if (!api.on || !rejoinInfo) return; connect(rejoinInfo.room, null, { pid: rejoinInfo.pid, key: rejoinInfo.key }); }, 2000); return; }
    }
    const why = { 4000: 'The game was updated, reload the page', 4003: 'You were removed from the match', 4004: 'Disconnected for being away', 4005: 'You joined from another tab' }[codeNum] || 'Connection lost';
    netToast(why, 4000);
    if (codeNum === 4003) forgetBack(); else markBack();
    endOnline();
    restart(); showLobby(true);
  }
  function endOnline() {
    if (standoff) duelExit();
    api.on = false; api.banner = ''; api.code = null; api.serverPads = false; rejoinInfo = null; alive = false; respawnAt = 0; readySent = false; hostPid = 0; sudden = false;
    for (const r of remotes.values()) dropBody(r);
    remotes.clear(); hits = []; fired = 0; evFlags = 0; roomMode = ''; zhits = []; zev = []; zhurts = []; mateList = [];
    $('roomRow').style.display = 'none';
    cgRoom();
  }
  function leave() {
    forgetBack();
    cancelStart();
    if (ws) { try { ws.close(1000); } catch {} ws = null; }
    endOnline();
  }
  function again() { if (!last) return; endOnline(); start(last.code ? { code: last.code } : { mode: last.mode, map: last.map, room: last.room }); }
  // a duel nobody's joining: after a while alone, ask now and then whether someone waits on another duel map (worker.js duelElse)
  const DUEL_ELSE_MS = 20e3; // worker.js too
  let elseAt = 0, elseBusy = false;
  function duelElse() {
    if (!api.on || roomMode !== 'duel' || !room.startsWith('pub-duel-') || phase !== 'wait' || remotes.size || starting) { elseAt = 0; return; }
    const t = localNow();
    if (!elseAt) elseAt = t + DUEL_ELSE_MS;
    if (t < elseAt || elseBusy) return;
    elseAt = t + 5000; elseBusy = true;
    const was = room;
    fetchJson(`/play/duelelse?room=${was}&gen=${NET_GEN}&lv=${prof.lv}`).then(r => {
      if (!r.room || !MAPS[r.map] || room !== was || !api.on || remotes.size || phase !== 'wait') return;
      netToast(`Nobody's joining the ${MAPS[mapId].name}, but someone's waiting on the ${MAPS[r.map].name}`, 6000);
      start({ mode: 'duel', map: r.map, room: r.room, move: true });
    }).catch(() => {}).finally(() => { elseBusy = false; });
  }

  // messages from the server
  function onMsg(m, job) {
    const t = Array.isArray(m) ? m[0] : m.t;
    switch (t) {
      case 'welcome': return welcome(m, job);
      case 'snap': return snap(m);
      case 'pong': return pong(m.c, m.s);
      case 'join': return join(m.p);
      case 'leave': return left(m.pid, m.reason);
      case 'spawn': return spawn(m);
      case 'dmg': return damage(m);
      case 'die': return died(m);
      case 'score': return score(m.rows);
      case 'phase': phase = m.phase; if (m.matchEnd) matchEnd = m.matchEnd; lastTop = ''; if (m.solo) netToast('Everyone else left, so the match ends in 30 seconds unless someone joins', 5000); if (roomMode === 'duel') duelMsg(m); return;
      case 'rdy': { const r = m.pid === pid ? roster.youRec : remotes.get(m.pid)?.rec; if (r) r.rdy = true; if (standoff) duelRdy(m.pid); return; }
      case 'fire': return remoteFire(m);
      case 'boom': return remoteBoom(m);
      case 'patch': if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(Number.isFinite)) addPatch(new THREE.Vector3(...m.p), bodyOf(m.pid), false, m.pid * 100000 + (m.id | 0)); return; // someone's Wildfire set the floor alight
      case 'gear': return gearMsg(m);
      case 'look': return lookMsg(m);
      case 'pad': return padMsg(m);
      case 'picked': return m.by ? botPicked(m) : usePickup(m.type, { hp: m.hp, armor: m.armor });
      case 'warp': return warped(m);
      case 'host': return setHost(m.pid);
      case 'fill': return fill(m.n | 0);
      case 'chat': if (chatHidden(cleanName(m.name))) return; return chatSay({ name: cleanName(m.name) || '?', css: safeCss(m.css) }, String(m.text ?? '').slice(0, 80));
      case 'heal': return healed(m);
      case 'grow': return grew(m);
      case 'shrug': if (m.pid === pid && alive) { toast('SHOOK IT OFF', '#c8b0ff'); sfx('shrug'); } return; // the Arcane Hat shook off a burn
      case 'over': return over(m);
      case 'zm': return coopZm(m); // co-op: the host's zombies
      case 'zh': if (hostPid === pid) coopHits(m[1], m[2]); return; // a teammate's hits on them
      case 'zx': return coopHurt(m); // one got me
      case 'zr': return coopReadyMsg(m);
      case 'zup': return coopUpMsg(m);
      case 'kick': return;
      case 'probe': return;
    }
  }
  function welcome(w, job) {
    const rejoining = api.on;
    if (job) { job.dead = true; clearTimeout(job.timer); starting = null; }
    welcomed = true; pid = w.pid; key = w.key; room = w.room; code = w.code || null; myTeamRaw = w.me?.team ?? 0; hostPid = w.host | 0; skillPool = null;
    phase = w.phase; matchEnd = w.matchEnd || 0; rulesCap = w.rules?.cap || 8; api.lvBase = w.lv | 0; sudden = !!w.duel?.sudden; lastRival = null;
    rejoinInfo = { room, pid, key, until: 0 };
    clock.off = clock.target = (w.now ?? now()) - localNow(); clock.samples = []; lastTc = 0;
    roomMode = w.mode; mode = w.mode === 'coop' ? 'zombies' : w.mode; mapId = w.map;
    api.on = true; api.code = code; api.room = room; api.serverPads = Array.isArray(w.pads) && roomMode !== 'coop';
    if (prof.look.px) send({ t: 'skin', px: prof.look.px }); // older servers just ignore it
    if (last && !code && !rejoining) last.room = room; // PLAY AGAIN keeps a group together
    // the roster, as bot-shaped records
    for (const r of remotes.values()) dropBody(r);
    remotes.clear();
    roster.youRec = { name: myName, you: true, team: 0, css: '#8ff0b6', score: 0, kills: 0, deaths: 0, assists: 0, streak: 0, pid };
    roster.recs = [roster.youRec];
    let me = null;
    for (const p of w.players || []) {
      if (p.pid === pid) { me = p; Object.assign(roster.youRec, { score: p.score | 0, kills: p.kills | 0, deaths: p.deaths | 0, assists: p.assists | 0, streak: p.streak | 0, rdy: !!p.rdy }); continue; }
      addRemote(p, false);
    }
    if (!rejoining) {
      hideFinding(); showPick(false);
      restart();
      showLobby(false);
    } else restart();
    if (api.serverPads) w.pads.forEach((type, i) => { const p = pads[i]; if (p) { clearPad(p); if (type) spawnPickup(p, type); } }); // what the pads hold right now
    for (const r of remotes.values()) if (r.rec.alive && r.pos) spawnBody(r, ...r.pos);
    if (me?.alive && me.pos) { alive = true; readySent = false; firstSpawn = false; respawnYou(me.pos[0], me.pos[2], me.pos[3]); P.pos.y = me.pos[1]; }
    else { alive = false; respawnT = .01; api.banner = 'JOINING…'; firstSpawn = !(me?.deaths | 0); }
    const rr = $('roomRow'); rr.style.display = code ? '' : 'none'; if (code) $('roomCode').textContent = 'ROOM CODE ' + code;
    lastTop = lastBoard = ''; lastSec = 0;
    if (roomMode === 'duel' && (phase === 'wait' || phase === 'count')) { api.banner = ''; duelStand(w.duel || {}); } // the standoff, till the draw
    else if (!rejoining) lockMouse(); else if (locked) tryReady();
    markBack();
    send({ t: 'ping', c: localNow() });
    cgRoom();
  }
  // CrazyGames: report our room so friends can join and invite links work
  let cgInRoom = false;
  const roomParams = () => code ? { join: code } : { room, mode: roomMode, map: mapId };
  const humansIn = () => 1 + [...remotes.values()].filter(r => !r.rec.bot).length; // bots make room for people
  function cgRoom() {
    if (!cg.on) return;
    if (api.on) { cgInRoom = true; cgCall(s => s.game.updateRoom({ roomId: room, isJoinable: humansIn() < (rulesCap || 8), inviteParams: roomParams() })); }
    else if (cgInRoom) { cgInRoom = false; cgCall(s => s.game.leftRoom()); }
  }
  // an invite's params as a start()
  function fromInvite(p) {
    const c = String(p?.join || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
    if (c.length === 6) return { code: c };
    if (/^pub-[\w-]{1,60}$/.test(p?.room || '') && PLAY_MODES.some(m => m.id === p.mode) && MAPS[p.map]) return { room: p.room, mode: p.mode, map: p.map };
    return null;
  }
  // another player's record, shaped like a bot's
  // their gear as the fields the bot code reads
  function gearFields(gear) {
    gear = gear || {};
    const stars = {}, W = {}, lv = Math.max(1, Math.min(LV_MAX, gear.lv | 0));
    BASE.forEach((w, i) => { stars[i] = Math.max(0, Math.min(2, gear.stars?.[w.id] | 0)); W[i] = statsAt(i, stars[i], lv); });
    const load = CATS.map(([c], k) => { const i = gi(gear.load?.[k]); return i !== undefined && BASE[i].cat === c ? i : BASE.findIndex(w => w.cat === c && w.start); });
    const boots = gear.boots && bootOf(gear.boots.id) ? { id: gear.boots.id, st: Math.max(1, Math.min(3, gear.boots.st | 0)) } : null;
    const hat = gear.hat && hatOf(gear.hat.id) ? { id: gear.hat.id, st: Math.max(1, Math.min(3, gear.hat.st | 0)), ...(hatSkinOf(gear.hat.skin) ? { skin: gear.hat.skin } : {}) } : null;
    const armor = Math.max(0, Math.min(ARMOR_ALL, gear.armor | 0));
    const skins = {}; BASE.forEach((w, i) => { const s = gsFor(i, gear.skins?.[w.id]); if (s) skins[i] = s; });
    return { stars, load, W, lv, boots, hat, armor, skins, kfx: kfxOf(gear.kfx) ? gear.kfx : '', fx: armorFx(gearFx(boots, hat), armor, boots, hat) };
  }
  function gearMsg(m) { // someone changed gear mid-match
    if (m.pid === undefined) { if (roomMode !== 'coop') { P.maxArmor = m.maxArmor; P.armor = m.armor; } return; } // the server's answer to your own change (co-op: your armor's yours, shop plates and all)
    const r = remotes.get(m.pid); if (r) Object.assign(r.rec, gearFields(m.gear));
  }
  function lookMsg(m) { // someone's drawn skin arrived
    const r = remotes.get(m.pid); if (!r || r.rec.team !== undefined && roomMode !== 'coop' || (typeof m.px !== 'string' && m.px !== null)) return; // teams keep their shirts
    const L = { ...r.rec.look }; if (m.px) L.px = m.px; else delete L.px;
    r.rec.look = L;
    if (r.body?.mats?.[0]) { r.body.mats[0].map = skinTexture(L); r.body.mats[0].needsUpdate = true; }
    if (standoff) duelRoster(true);
  }
  function makeRemoteRec(p) {
    const name = cleanName(p.name) || 'Player';
    const co = roomMode === 'coop', team = co ? 0 : teamMode() ? (p.team === myTeamRaw ? 0 : 1) : undefined; // co-op: one team, in their own clothes
    const css = team !== undefined && !co ? TEAMS[team].css : safeCss(p.css);
    let look = p.look && typeof p.look === 'object' ? { ...p.look } : null;
    if (!look || typeof look.hair !== 'string' || typeof look.top !== 'string') look = randomLook(name, 0x6a6a72);
    if (team !== undefined && !co) delete look.px;
    if (team !== undefined && !co) look.topC = ((TEAMS[team].shirts[0][0] << 16) | (TEAMS[team].shirts[0][1] << 8) | TEAMS[team].shirts[0][2]); // team shirt colour
    const tag = tagMat(name, css);
    if (team === 0) { tag.mat.depthTest = false; tag.mat.opacity = .85; } // teammates' tags show through walls
    return { pid: p.pid, fid: Number.isInteger(p.fid) ? p.fid : 0, bot: !!p.bot, name, lang: 'en', quiet: true, team, css, look, tag: tag.mat, tagW: tag.w, ...gearFields(p.gear), taste: {}, rdy: !!p.rdy,
      score: p.score | 0, kills: p.kills | 0, deaths: p.deaths | 0, assists: p.assists | 0, streak: p.streak | 0, alive: !!p.alive, b: null, wait: Infinity, remote: true };
  }
  function addRemote(p, announce) {
    if (remotes.has(p.pid)) left(p.pid, 'replaced');
    const rec = makeRemoteRec(p), r = { rec, body: null, buf: [], fired: 0, burn: 0, reloadWas: false, q: 0, pos: p.pos || null, hits: [], respawnAt: 0, readyAt: 0 };
    if (rec.bot && hostPid === pid) hostRec(rec); // a bot I host
    remotes.set(p.pid, r); roster.recs.push(rec);
    if (recs !== roster.recs) recs.push(rec);
    if (announce && !standoff) { feed(`${nameTag(rec)} joined`); sfx('join'); } // a duel's rival turns up in the standoff instead
    return r;
  }
  function join(p) {
    if (!p || p.pid === pid) return;
    const r = addRemote(p, true);
    if (p.alive && p.pos) spawnBody(r, ...p.pos);
    if (!p.bot) cgRoom();
    if (standoff) duelRoster();
  }
  function left(who, reason) {
    const r = remotes.get(who); if (!r) return;
    dropBody(r); remotes.delete(who);
    if (r.rec.hostBot && skillPool && r.rec.skill !== undefined) skillPool.push(r.rec.skill); // its level goes to the next bot I make
    const i = recs.indexOf(r.rec); if (i >= 0) recs.splice(i, 1);
    const j = roster.recs.indexOf(r.rec); if (j >= 0) roster.recs.splice(j, 1);
    if (reason !== 'replaced') feed(`${nameTag(r.rec)} left`);
    if (r.rec.tag?.map) { r.rec.tag.map.dispose(); r.rec.tag.dispose(); }
    if (!r.rec.bot) cgRoom();
    if (roomMode === 'duel' && !r.rec.bot && reason !== 'replaced') { lastRival = r.rec; if (phase !== 'play') roster.youRec.rdy = false; if (standoff) duelRoster(); } // a standoff starts over for the next one
  }
  // bodies: built like a bot's, driven by the network
  function spawnBody(r, x, y, z, yaw = 0) {
    yaw = bodyYaw(yaw);
    dropBody(r);
    const b = makeBot(r.rec, { x, y, z, yaw });
    b.remote = !r.rec.hostBot; b.pid = r.rec.pid; b.aimYaw = yaw; b.aimPitch = 0; // bots I host run the offline AI
    b.g.position.set(x, y, z); b.g.position.lag = 0; b.g.rotation.y = yaw - b.holdTurn;
    r.rec.b = b; r.body = b; r.rec.alive = true;
    r.buf = [{ ts: now(), x, y, z, yaw, pitch: 0, gun: BASE[b.gun].id, flags: 8 }];
    r.lastX = x; r.lastZ = z;
    return b;
  }
  function dropBody(r) {
    const b = r.body; r.body = null; r.rec.b = null; r.rec.alive = false;
    if (!b || b.dead) return; // dead ones fade out as angels
    scene.remove(b.g); const i = zombies.indexOf(b); if (i >= 0) zombies.splice(i, 1);
  }
  function spawn(m) {
    if (m.pid === pid) {
      alive = true; readySent = false; respawnAt = 0; api.banner = ''; firstSpawn = false;
      respawnYou(m.x, m.z, m.yaw ?? 0); respawnT = 0; P.pos.y = m.y ?? P.pos.y;
      P.hp = m.hp ?? P.max; P.armor = m.armor ?? P.armor;
      return;
    }
    const r = remotes.get(m.pid); if (!r) return;
    spawnBody(r, m.x, m.y ?? 0, m.z, m.yaw ?? 0);
  }
  const bodyOf = who => who === pid ? null : remotes.get(who)?.body ?? null;
  const recOf = who => who === pid ? youRec : remotes.get(who)?.rec ?? null;
  const centre = new THREE.Vector3(), youHit = new Map(); // youHit: the gun behind your last hit on each of them
  function damage(m) {
    const pt = m.p ? centre.set(m.p[0], m.p[1], m.p[2]) : null;
    if (m.v === pid) {
      const armorOnly = m.armor < P.armor && m.hp >= P.hp - 1e-6 && m.d > 0;
      P.hp = m.hp; P.armor = m.armor;
      if (m.by && m.by !== pid && gi(m.gun) !== undefined) killGuns.set(m.by, gi(m.gun)); // for the killer card (burns carry no gun)
      if (!alive) return;
      youHitFx(!!m.head, armorOnly); if (m.kind === 'thorns') sfx('thorns');
      wandFx(P, m);
      if (m.launch && !m.launch[4]) netLaunch(P, new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), m); // someone else's blast throws you
      return;
    }
    if (m.by === pid && gi(m.gun) !== undefined) youHit.set(m.v, gi(m.gun)); // a burn carries no gun, so it keeps the one that lit it
    const r = remotes.get(m.v); if (!r) return;
    r.rec.alive = true;
    const b = r.body; if (!b) return;
    b.hp = Math.max(m.hp, b.dead ? 0 : .01); b.armor = m.armor;
    wandFx(b, m); // host bots run slower, stars show on anyone stunned
    if (m.launch && !m.launch[4] && r.rec.hostBot && !b.dead) netLaunch(b, b.g.position.clone().setY(b.g.position.y + 1), m); // a blast or a hammer throws my bot
    if (r.rec.hostBot && m.by && m.by !== m.v) { // my bot remembers who's hurting it
      const who = m.by === pid ? YOU_T : bodyOf(m.by);
      if (who) { if (b.hitBy !== who || b.hitByT <= 0) b.hitDmg = 0; b.hitBy = who; b.hitByT = 2; b.hitDmg += m.d; }
    }
    if (m.kind === 'thorns') stingFx(b.g.position);
    if (m.by === pid) return; // your own hits already showed
    hitFx(b, pt ? pt.clone() : b.g.position.clone().setY(b.g.position.y + 1.1), !!m.head, m.kind === 'burn', BASE[gi(m.gun)]);
  }
  // slows, the Ancient Wand's ice and the Stun Wand's stun land on whoever the server says got hit (long: the Arcane set)
  function wandFx(o, m) {
    const W = BASE[gi(m.gun)], k = 1 + (+m.long || 0);
    if (slows(W) || m.el === 1) shockHit(o, m.el === 1 ? FROST : W, k);
    if (m.stun > 0) stunHit(o, Math.min(3, m.stun * k));
    if (W?.track && o === P) youTracked(W.track);
  }
  // Thornwood grew someone's armor (or health) back
  function grew(m) {
    if (m.pid === pid) { if (alive) { growBars((m.armor > P.armor) + 2 * (m.hp > P.hp)); P.growA *= 2.5; P.growH *= 2.5; P.hp = m.hp; P.armor = m.armor; } return; }
    const b = remotes.get(m.pid)?.body; if (!b || b.dead) return;
    b.hp = Math.max(m.hp, .01); b.armor = m.armor; growFx(b.g.position);
  }
  // the Soul Wand: a kill gave someone health back
  function healed(m) {
    const from = Array.isArray(m.p) ? new THREE.Vector3(...m.p) : null;
    if (m.pid === pid) {
      if (!alive) return;
      const gain = Math.round(m.hp - P.hp); P.hp = m.hp;
      if (gain > 0) { toast('+' + gain + ' HP', '#6fffd8'); sfx('soulHeal'); if (from) soulFly(from, null); }
      return;
    }
    const b = remotes.get(m.pid)?.body; if (!b || b.dead) return;
    b.hp = m.hp; if (from) soulFly(from, b.g.position.clone().setY(b.g.position.y + 1.2));
  }
  function died(m) {
    const mine = youHit.get(m.v); youHit.delete(m.v);
    const killer = m.by && m.by !== m.v ? recOf(m.by) : null, victim = recOf(m.v);
    if (victim) {
      feed(killer ? `${nameTag(killer)} ${m.head ? ico('head') : ico('skull')} ${nameTag(victim)}` : `${nameTag(victim)} ${ico('skull')}`);
      const st = killer && STREAKS[m.streak]; if (st) feed(`${nameTag(killer)} <b style="color:#8ff0b6">${st[1]}!</b>`);
    }
    if (m.by === pid && m.v !== pid) {
      killGun = mine ?? -1; // counted for the gun that did it, whatever you hold by now
      killNotice({ pts: killPts(m.streak, m.head), streak: m.streak, head: m.head, ev: eventKill(m.head), victim, tags: killTags(victim) }); hitMarker('kill'); missionKill(m.head, m.streak); seasonKill(m.head, victim?.b?.g.position, m.streak); gsKill(m.head, m.streak); killGun = -1;
    } else if ((m.assists || []).includes(pid)) assistNotice(victim);
    if (killer) matchKills++;
    if (m.v === pid) {
      alive = false; readySent = false; respawnAt = m.respawnAt || now() + 3000;
      if (!m.drowned || respawnT <= 0) { P.hp = 0; youDownFx(bodyOf(m.by)); } // drowned too: whoever knocked you in shows
      killerCard(killer, killGuns.get(m.by) ?? bodyOf(m.by)?.gun);
      return;
    }
    const r = remotes.get(m.v); if (!r) return;
    r.respawnAt = m.respawnAt || now() + 3000; r.readyAt = 0;
    const b = r.body; if (!b) { r.rec.alive = false; return; }
    b.hp = 0; b.dead = .0001; b.drowned = !!m.drowned;
    botDownFx(b, !!m.drowned, killer === youRec ? wornKfx() : killer?.kfx);
    r.body = null; r.rec.b = null; r.rec.alive = false;
  }
  function score(rows) {
    for (const [who, sc, k, d, a, st] of rows || []) { const rec = recOf(who); if (rec) { rec.score = sc; rec.kills = k; rec.deaths = d; rec.assists = a; rec.streak = st; } }
    lastBoard = ''; lastTop = '';
  }
  function over(m) {
    score(m.rows);
    const ranks = m.ranks || [], place = Math.max(1, ranks.indexOf(pid) + 1);
    const lead = m.teams ? Math.sign((m.teams[myTeamRaw] | 0) - (m.teams[1 - myTeamRaw] | 0)) : 0;
    const won = m.duel ? m.duel.win === pid : MR.team ? lead > 0 : place === 1, [xp, gold] = m.rewards?.[pid] || [0, 0];
    phase = 'over'; alive = false; api.banner = ''; forgetBack();
    if (standoff) duelExit();
    const riv = rivalRec() || lastRival;
    endMatch({ place, won, xp, gold, lead, priv: !!m.priv, duel: m.duel ? { draw: !m.duel.win, forfeit: !!m.duel.forfeit, rival: riv ? nameTag(riv) : '' } : null });
    if (typeof frPostButtons === 'function') frPostButtons(); // + ADD buttons
  }
  // pickup pads: the server stocks them and says who got what
  const padPos = new THREE.Vector3();
  function padMsg(m) {
    const p = pads[m.i]; if (!p) return;
    clearPad(p); p.claimAt = 0;
    if (m.type) spawnPickup(p, m.type);
    else if (m.by !== pid) sfx(m.was === 'health' ? 'pickHealth' : m.was === 'armor' ? 'pickArmor' : 'pickAmmo', { at: padPos.set(p.x, .6, p.z), far: 18, v: .6 }); // someone else grabbed it
  }
  // by = one of my bots, otherwise me
  function pick(p, by) {
    if (!api.on || !p.item) return;
    let byPid = 0;
    if (by) { if (!hostedOf(by)) return; byPid = by.pid; }
    else if (!alive || !canPickup(p.type)) return;
    const t = localNow(); if (p.claimAt && t - p.claimAt < 1200) return; // already asked
    p.claimAt = t;
    const m = { t: 'pick', i: pads.indexOf(p) }; if (byPid) m.by = byPid;
    send(m);
  }
  function botPicked(m) { // the server gave a pickup to one of my bots
    const b = remotes.get(m.by)?.body; if (!b || b.dead) return;
    b.hp = m.hp; b.armor = m.armor;
    sfx(m.type === 'health' ? 'pickHealth' : m.type === 'armor' ? 'pickArmor' : 'pickAmmo', { at: b.g.position, far: 25, v: .7 });
  }
  // the server rejected our position: snap back
  function warped(m) {
    if (m.by) { const b = remotes.get(m.by)?.body; if (b && !b.dead) { b.g.position.set(m.x, m.y, m.z); b.g.position.lag = 0; b.vy = 0; b.lx = b.lz = 0; } return; }
    if (!alive) return;
    P.pos.set(m.x, m.y, m.z); P.pos.lag = 0; P.vy = 0; P.kx = P.kz = P.lx = P.lz = P.mvx = P.mvz = P.dx = P.dz = 0;
  }
  // room bots: one player hosts their AI, the server owns their health
  const hostedOf = by => { const r = by && by.pid ? remotes.get(by.pid) : null; return r && r.rec.hostBot && r.body ? r : null; };
  // bot levels rolled once per room
  let skillPool = null;
  function hostRec(rec) { rec.hostBot = true; rec.remote = false; rec.taste = tasteFor(rec.load); rec.wait = Infinity; skillPool ??= rollSkills(7); rec.skill = skillPool.length ? skillPool.pop() : SKILL_MID; }
  function setHost(h) {
    const was = hostPid === pid;
    hostPid = h | 0;
    const mine = hostPid === pid;
    if (mine) skillPool = null;
    if (roomMode === 'coop' && mine !== was) coopHost(mine); // the zombies change hands
    for (const r of remotes.values()) {
      if (!r.rec.bot || mine === !!r.rec.hostBot) continue;
      const b = r.body, live = !!b && !b.dead;
      const pos = live ? b.g.position.clone() : null, yaw = live ? b.aimYaw : 0, hp = live ? b.hp : 0, armor = live ? b.armor : 0;
      if (mine) { hostRec(r.rec); r.seenT = 0; } else { r.rec.hostBot = false; r.rec.remote = true; }
      if (!live) continue;
      dropBody(r); // the bot carries on from where it stands
      const nb = spawnBody(r, pos.x, pos.y, pos.z, wrapAng(yaw - Math.PI));
      nb.hp = hp; nb.armor = armor;
    }
  }
  function fill(n) { // make bots for empty slots
    if (hostPid !== pid || !api.on || n <= 0) return;
    const next = nameMaker(recs.map(r => r.name)), bots = [];
    for (let i = 0; i < Math.min(n, 7); i++) {
      const name = next().name, [sr, sg, sb] = BOT_LOOKS[(recs.length + i) % BOT_LOOKS.length].shirt;
      bots.push({ name, look: randomLook(name, sr << 16 | sg << 8 | sb), gear: botGearNet() });
    }
    send({ t: 'bot+', bots });
  }
  function hostTick() { // ask the server to spawn my bots that need a body
    const t = now(), lt = localNow();
    for (const r of remotes.values()) {
      if (!r.rec.hostBot || r.body) continue;
      if (r.respawnAt && t < r.respawnAt - 150 || r.readyAt && lt - r.readyAt < 3000) continue;
      r.readyAt = lt;
      const spots = spawnSpots(r.rec, 5).map(([x, z]) => [r2(x), r2(z), r3(Math.atan2(x, z)), r2(groundAt(x, z, .35, floorY(x, z)))]);
      send({ t: 'ready', by: r.rec.pid, spots });
    }
  }
  const botEye = new THREE.Vector3();
  function remoteFire(m) {
    const i = gi(m.g); if (i === undefined || !m.o || !m.d) return;
    const w = WEAPONS[i], by = bodyOf(m.pid), from = new THREE.Vector3(...m.o), dir = new THREE.Vector3(...m.d).normalize(), id = m.pid * 100000 + m.id;
    if (w.spell) { // their spell flies until the server says where it went off
      const el = [0, 1, 2].includes(m.el) ? m.el : 0, tip = by?.flashM ? by.flashM.getWorldPosition(new THREE.Vector3()) : from;
      const b = wandBolt('spell' + el, tip, from.clone().addScaledVector(dir, SPELL_FAR)); b.ghost = id; b.el = el;
      return;
    }
    (w.rocket ? fireRocket : w.flare ? fireFlare : w.grenade ? fireGrenade : w.wisp ? fireWisp : w.vortex ? fireVoid : w.saw ? fireSaw : w.boomer ? fireBoomer : null)?.(w, from, dir, by, { ghost: true, id });
  }
  function remoteBoom(m) {
    if (m.of !== undefined) return remoteBomblet(m);
    const id = m.pid * 100000 + m.id, p = new THREE.Vector3(...m.p);
    const sb = bolts.findIndex(b => b.ghost === id);
    if (sb >= 0) { const b = bolts[sb]; b.ms.forEach(x => b.sc.remove(x)); bolts.splice(sb, 1); spellFx(p, b.el); return; }
    if (mythBoom(id, p, m.g, bodyOf(m.pid))) return; // a wisp, or a void opening
    if (BASE[gi(m.g)]?.meteor) { const k = rockets.findIndex(x => x.ghost && x.id === id), r = rockets[k]; if (r) { scene.remove(r.m); rockets.splice(k, 1); } callMeteor(p, bodyOf(m.pid), 0, m.g, id, true, r?.dir); return; } // a beacon: the meteor's on its way
    if (BASE[gi(m.g)]?.sleigh) { const k = rockets.findIndex(x => x.ghost && x.id === id), r = rockets[k]; if (r) { scene.remove(r.m); rockets.splice(k, 1); } callSleigh(p, bodyOf(m.pid), 0, m.g, id, true, r?.dir); return; } // the sleigh's on its way
    if (BASE[gi(m.g)]?.globe) snowCloud(p, bodyOf(m.pid), 0, m.g, id, true); // a Snow Globe's blizzard
    let kind = 'rocket', gust = false;
    for (const list of [rockets, flares, grenades]) {
      const k = list.findIndex(x => x.ghost && x.id === id);
      if (k >= 0) { kind = list === flares ? 'flare' : 'rocket'; gust = !!list[k].gust; scene.remove(list[k].m); list.splice(k, 1); break; }
    }
    const cl = !!BASE[gi(m.g)]?.cluster; // a cluster shell: a gold burst, then its bomblets
    if (kind === 'rocket') blastFx(p, boomR(BASE[gi(m.g)]), gust, cl, m.g);
    else flareFx(p);
    if (cl && Number.isFinite(m.s) && Array.isArray(m.n) && m.n.length === 3 && m.n.every(Number.isFinite)) { // its bomblets, thrown just as the shooter's were
      const n = new THREE.Vector3(...m.n); clusterBurst(p, n.lengthSq() > .01 ? n.normalize() : n.set(0, 1, 0), m.s, bodyOf(m.pid), true, m.id, m.g, 0, m.pid);
    }
  }
  function remoteBomblet(m) { // one of a cluster shell's bomblets going off where its shooter says
    const k = -m.id - 1 - m.of * 8; if (!(k >= 0 && k < CLUSTER_N)) return;
    const j = bomblets.findIndex(b => b.key === m.pid + ':' + m.id); if (j >= 0) { scene.remove(bomblets[j].m); bomblets.splice(j, 1); }
    popFx(new THREE.Vector3(...m.p), k);
  }

  // positions coming in, drawn a little in the past
  function snap(m) {
    const st = m[1];
    for (let i = 2; i < m.length; i++) {
      const [who, ts, x, y, z, yaw, pitch, gun, flags, fd, burn] = m[i];
      if (who === pid) continue;
      const r = remotes.get(who); if (!r || r.rec.hostBot) continue; // my own bots don't come back to me
      r.rec.alive = true; r.seen = localNow();
      if (!r.body) spawnBody(r, x, y, z, yaw); // joined before their spawn reached us
      const buf = r.buf;
      if (buf.length && ts <= buf[buf.length - 1].ts) continue; // out of order
      buf.push({ ts, x, y, z, yaw: bodyYaw(yaw), pitch, gun, flags });
      while (buf.length > 2 && buf[1].ts < st - NET_HIST) buf.shift();
      r.fired += fd | 0; r.burn = burn | 0; if (fd) r.sv = flags >> 13 & 3; // which swing, for a blade with several
      const rl = !!(flags & 2); if (rl && !r.reloadWas) r.q |= 2; r.reloadWas = rl;
      if (flags & 64) r.q |= 64; if (flags & 256) r.q |= 256; if (flags & 4096) r.q |= 4096;
      r.charging = !!(flags & 2048); // the Aurora Rail
      if (roomMode === 'coop') { // down, or waiting for the next wave
        const dn = !!(flags & 512); if (dn && !r.down) { feed(`${nameTag(r.rec)} is down`); sfx('die', { at: r.body?.g.position, far: 40, v: .6 }); }
        r.down = dn; r.wait = !!(flags & 1024);
      }
    }
  }
  const dirV = new THREE.Vector3(), fv = new THREE.Vector3(), eyeV = new THREE.Vector3(), beamRay = new THREE.Raycaster();
  function applyRemote(z, dt) {
    const r = remotes.get(z.pid); if (!r || r.body !== z) return;
    const buf = r.buf, t = renderT;
    let x, y, zz, yaw, pitch, cur = buf[buf.length - 1];
    let a = null, b = null;
    for (let i = buf.length - 1; i >= 0; i--) if (buf[i].ts <= t) { a = buf[i]; b = buf[i + 1] || null; break; }
    // seenT: when it's drawn, for checking hits
    if (a && b) {
      const k = Math.min(1, (t - a.ts) / Math.max(1, b.ts - a.ts)); r.seenT = a.ts + (b.ts - a.ts) * k;
      x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k; zz = a.z + (b.z - a.z) * k;
      yaw = a.yaw + wrapAng(b.yaw - a.yaw) * k; pitch = a.pitch + (b.pitch - a.pitch) * k; cur = a;
    } else if (a) { // past the newest position: coast, then stop
      const prev = buf[buf.length - 2], over = Math.min(50, t - a.ts) / 1000;
      const vx = prev && a.ts > prev.ts ? (a.x - prev.x) / ((a.ts - prev.ts) / 1000) : 0, vz = prev && a.ts > prev.ts ? (a.z - prev.z) / ((a.ts - prev.ts) / 1000) : 0;
      x = a.x + vx * over; y = a.y; zz = a.z + vz * over; yaw = a.yaw; pitch = a.pitch; cur = a; r.seenT = a.ts + over * 1000;
    } else { r.seenT = cur.ts; x = cur.x; y = cur.y; zz = cur.z; yaw = cur.yaw; pitch = cur.pitch; }
    const pos = z.g.position, sp = Math.hypot(x - r.lastX, zz - r.lastZ) / Math.max(dt, 1e-3);
    r.lastX = x; r.lastZ = zz;
    pos.set(x, y, zz); pos.lag = 0;
    z.aimYaw = yaw; z.aimPitch = pitch;
    r.lie = (r.lie || 0) + ((r.down ? 1 : 0) - (r.lie || 0)) * Math.min(1, dt * 8); z.g.rotation.x = -1.45 * r.lie; z.g.visible = !r.wait; // co-op: down on the ground
    z.g.rotation.y = yaw - z.holdTurn; z.headPiv.rotation.y = z.holdTurn; z.headPiv.rotation.x = z.aim.rotation.x = -pitch;
    const grounded = !!(cur.flags & 8);
    if (sp > .4) { // legs and footsteps
      z.t += dt * 6 * 2.2 * Math.min(1.3, sp / 6);
      z.pivL.rotation.x = Math.sin(z.t) * .6; z.pivR.rotation.x = -Math.sin(z.t) * .6;
      const ph = Math.sin(z.t) > 0;
      if (ph !== z.stepPh) { z.stepPh = ph; if (grounded) sfx('step_' + FOOT_OK(surfaceAt(pos.x, pos.z, z.r, pos.y)) + (ph ? '' : '2'), { at: pos, far: 22, v: .8 }); }
    } else { z.pivL.rotation.x *= .8; z.pivR.rotation.x *= .8; }
    if (cur.gun !== BASE[z.gun].id) { const i = gi(cur.gun); if (i !== undefined) { z.gun = i; z.ammo = BASE[i].mag; holdGun(z); sfx('equip', { at: pos, far: 15, v: .7 }); } }
    const W = BASE[z.gun];
    // their reload animation and sound
    const rlT = rlOf(z.rec.W?.[z.gun] ?? W, z.rec.fx);
    if (r.q & 2) { if (!W.inf) sfx('r_' + W.id, { at: pos, far: 25, v: .8 }); z.rlLeft = W.inf || W.melee ? 0 : rlT; }
    if (!r.reloadWas) z.rlLeft = 0;
    if (z.rlLeft > 0 && (z.rlLeft = Math.max(0, z.rlLeft - dt)) === 0) z.ammo = (z.rec.W?.[z.gun] ?? W).mag;
    z.wandT = (z.wandT || 0) - dt;
    stunTick(z, dt, grounded); // just for the stars, they move themselves
    if (r.q & 64) { sfx('djump', { at: pos, far: 20, v: .7 }); burst(fv.set(pos.x, pos.y + .1, pos.z), 0xe8eef2, 5); }
    if (r.q & 256) { sfx('dash', { at: pos, far: 25, v: .8 }); burst(fv.set(pos.x, pos.y + .8, pos.z), 0xbff6fa, 6); }
    wingTick(z, !!(cur.flags & 16), dt); // Skyrunner wings while they glide
    if (W.charge) { // their coils light up while they charge
      z.chargeK = r.charging ? Math.min(1, (z.chargeK || 0) + dt / W.charge) : 0; chargeShow(z.charges, z.chargeK);
      if (z.chargeK >= 1 && !z.chargeFull) sfx(W.bow ? 'bowFull' : 'chargeReady', { at: pos, far: 30, v: .6 }); z.chargeFull = z.chargeK >= 1;
    }
    const full = !!(r.q & 4096); r.q = 0;
    if (r.fired) {
      const n = Math.min(r.fired, 3); r.fired = 0; z.ammo = Math.max(0, z.ammo - n); z.fireT = 0; // just for the rockets in a Salvo's tubes
      if (!W.melee) coreFire(z.core);
      if (W.melee) {
        z.sv = r.sv | 0; sfx(W.swing || 'swing', { at: pos, far: 20, rate: swingRate(W, z.sv) }); z.stab = swingT(W); z.insp = -1;
        if (W.wand && z.flashM) { eyeV.set(pos.x, pos.y + 1.6, pos.z); aimDir(yaw, pitch, dirV); stunZap(z.flashM.getWorldPosition(fv).clone(), zapEnd(W, eyeV, dirV, z)); } // their stun blast, just for show
      }
      else if (!W.flame && !W.beam) { z.muzzle = flashTime(W); z.kick = kickOf(W); dualFlip(z.flashM, z.dual); for (let k = 0; k < n; k++) { const f = () => sfx(W.charge ? full ? 'auroraFull' : 'aurora' : W.id, { at: pos, far: W.quiet ? 35 : 100 }); if (k && W.burst) setTimeout(f, k * BURST_GAP * 1000); else f(); } if (z.flashM) muzzleBits(W, z.flashM); } // a burst's shots a moment apart
      if ((W.wand || W.bolt) && !W.melee && !W.beam) { // a wand flicks and throws a bolt, a dart just flies (a spell comes in its own message)
        if (W.wand) z.wandT = .15;
        if (!W.spell && z.flashM) { // where it lands, just for show: the first wall or body, you included
          eyeV.set(pos.x, pos.y + 1.6, pos.z); aimDir(yaw, pitch, dirV);
          const L = lanceLine(eyeV, dirV, W, targetsFor(z)), yd = rayHitsYou(lanceRay.ray, eyeV.distanceTo(L.end));
          wandBolt(W.wand || W.bolt, z.flashM.getWorldPosition(fv).clone(), yd < Infinity ? youHitP.clone() : L.end, scene, null, 1, altBy(z, z.gun));
        }
      }
      if (W.lance) { // their beam, just for show
        eyeV.set(pos.x, pos.y + 1.6, pos.z); aimDir(yaw, pitch, dirV); const g = z.gun, L = lanceLine(eyeV, dirV, W.charge ? { ...W, wallBreak: full } : W, [ground, ...crateMeshes]), held = () => z.gun === g && !z.dead;
        if (W.charge) auroraBeam(z.flashM.getWorldPosition(fv).clone(), L, full ? 1 : .4, 1, z.flashM, held, scene, altBy(z, g)); else showLance(z.flashM.getWorldPosition(fv).clone(), L, shotCol(g, skinBy(z, g), W.lance), 1, scene, z.flashM, held);
      }
    }
    z.muzzle -= dt; z.flashM.visible = z.muzzle > 0; if (z.pulse) pulseShow(z.pulse, z.muzzle > 0);
    const ins = W.melee && !!(cur.flags & 1); // playing with a blade: from when the flag comes on
    if (!ins) z.inspOn = false; else if (!z.inspOn) { z.inspOn = true; z.insp = z.stab > 0 ? -1 : 0; }
    if (z.insp >= 0) { const t0 = z.insp; z.insp += dt; if (!ins || z.stab > 0 || z.insp >= inspLen(W)) z.insp = -1; else inspSnd(W, t0, z.insp, pos); }
    z.stab = Math.max(0, z.stab - dt); heldTick(z, dt, z.rlLeft, rlT); // swings, kicks, wand flicks and reloads
    if (W.windup) { z.fireT = (z.fireT ?? 9) + dt; z.wk = z.fireT < .25 ? Math.min(1, (z.wk || 0) + dt / W.windup) : Math.max(0, (z.wk || 0) - dt * 1.4 / W.windup); } // their Juggernaut winds up as they keep firing
    if (z.spin) { if (z.muzzle > 0) z.spinV = shotSpin(W, z.gun, z.spinV, z.wk || 0); if (W.windup) z.spinV = Math.max(z.spinV, 30 * (z.wk || 0)); spinTurn(z.spin, z.spinV + spinIdle(z.gun), dt); z.spinV = Math.max(0, z.spinV - dt * 25); }
    if (z.round) z.round.visible = true;
    // flame and heat ray stay on while they hold fire
    const firing = !!(cur.flags & 4) && (W.flame || W.beam);
    if (firing) {
      eyeV.set(pos.x, pos.y + 1.6, pos.z); aimDir(yaw, pitch, dirV); z.flashM.getWorldPosition(fv);
      if (W.flame) {
        if (!(z.fireOn > 0)) sfx(W.patch ? 'wildStart' : 'flameStart', { at: pos, far: 50 });
        z.fireOn = .2; z.fireEnd = 'flameEnd'; z.kick = Math.max(z.kick || 0, kickOf(W));
        flameBits(fv, dirV, W);
      } else {
        if (!(z.fireOn > 0)) sfx(beamSnd(W) + 'Start', { at: pos, far: 50 });
        z.fireOn = .2; z.fireEnd = beamSnd(W) + 'End';
        beamRay.set(eyeV, dirV); beamRay.far = W.range || 30;
        const hit = beamRay.intersectObjects(targetsFor(z, beamRay), false)[0];
        const end = hit ? hit.point : eyeV.clone().addScaledVector(dirV, beamRay.far);
        if (!W.chain) showBeam(z, fv.clone(), end, beamKind(W), altBy(z, z.gun));
        else if ((z.arcT = (z.arcT || 0) - dt) <= 0) { // their lightning and where it jumps, just for show
          z.arcT = 1 / 15; arc(z, fv, end, .1, scene, a => z.flashM.getWorldPosition(a));
          const hz = hit?.object.userData.zombie; if (hz && !hz.dead) chainJumps(hz, W, z, z.rec.stars?.[z.gun] | 0, false);
        }
      }
    }
    if (z.fireOn > 0 && (z.fireOn -= dt) <= 0) sfx(z.fireEnd, { at: pos, far: 50 });
    z.flash -= dt;
    const e = z.flash > 0 ? 0x880000 : r.burn ? (Math.sin(performance.now() * .03) > 0 ? 0x993300 : 0x441100) : z.stunT > 0 ? (Math.sin(performance.now() * .04) > 0 ? 0x5a5000 : 0x1a1800) : 0;
    z.mats.forEach(m => m.emissive.setHex(e));
  }

  // send your position 20 times a second, with shots and hits
  function sendState() {
    if (!api.on || !ws || ws.readyState !== 1 || !welcomed || inLobby || document.hidden) return; // hidden tab sends nothing, the server marks you afk
    if (ws.bufferedAmount > (roomMode === 'coop' && hostPid === pid ? 32768 : 8192)) return; // the connection is stuck: don't pile up moves behind it
    let flags = evFlags; evFlags = 0;
    if (WEAPONS[cur].melee ? inspT >= 0 : aiming) flags |= 1; if (reloading > 0) flags |= 2; if (locked && held('shoot')) flags |= 4; if (P.onGround) flags |= 8; if (P.gliding) flags |= 16; // 1: aiming, or playing with a blade
    if (P.drownFlag) { flags |= 128; P.drownFlag = false; }
    if (P.downed) flags |= 512; if (P.waiting) flags |= 1024; if (chargeT > 0) flags |= 2048; // 2048 charging, 4096 (an event) a full charge went off
    if (WEAPONS[cur].swings) flags |= (swingV & 3) << 13; // 8192, 16384: which of a blade's swings
    const h = hits; hits = [];
    const f = fired; fired = 0;
    clock.off += Math.max(-3, Math.min(3, clock.target - clock.off)); // slide, don't jump
    const tc = lastTc = Math.max(lastTc + 1, Math.round(now()));
    // my bots ride along in my packets
    const botRows = [];
    if (hostPid === pid) for (const r of remotes.values()) {
      if (!r.rec.hostBot) continue;
      const b = r.body;
      if (!b || b.dead) { r.fired = 0; r.hits = []; continue; }
      let bf = 0; if (!b.vy) bf |= 8; if (b.fireOn > 0) bf |= 4; if (b.reload > 0) bf |= 2; if (BASE[b.gun].melee ? b.insp >= 0 : b.aimT > 0) bf |= 1; if (b.gliding) bf |= 16;
      if (b.dashFlag) { bf |= 256; b.dashFlag = false; }
      if (b.chargeK > 0) bf |= 2048; if (b.fullFlag) { bf |= 4096; b.fullFlag = false; }
      if (BASE[b.gun].swings) bf |= (b.sv & 3) << 13;
      if (b.drownFlag) { bf |= 128; b.drownFlag = false; }
      const q = b.g.position;
      botRows.push([r.rec.pid, r3(q.x), r3(q.y), r3(q.z), r3(wrapAng(b.aimYaw - Math.PI)), r3(b.aimPitch), BASE[b.gun].id, bf, r.fired, r.hits]);
      r.fired = 0; r.hits = [];
    }
    const out = ['s', ++seq, tc, r3(P.pos.x), r3(P.pos.y), r3(P.pos.z), r3(P.yaw), r3(P.pitch), BASE[cur].id, flags, f, h, botRows];
    if (roomMode === 'coop') { // my hits for the host; the host's zombies (every other packet), what happened to them and who they hurt
      const zs = hostPid === pid ? coopRows(++zPk % 2 === 0) : 0;
      out.push(zhits.length ? zhits : 0, zs || 0, zev.length ? zev : 0, zhurts.length ? zhurts : 0);
      zhits = []; zev = []; zhurts = [];
    }
    send(out);
  }
  setInterval(sendState, NET_RATE);
  // armory changes mid-match get sent to the server
  let gearT = 0;
  function gearChanged() { if (!api.on || !welcomed) return; clearTimeout(gearT); gearT = setTimeout(() => send({ t: 'gear', gear: myGear() }), 150); }
  const onSave0 = onSave; onSave = () => { onSave0(); gearChanged(); };
  setInterval(() => { if (api.on) send({ t: 'ping', c: localNow() }); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && api.on) send({ t: 'afk' }); });
  // o.by = the bot of mine that did it
  function claim(victim, o = {}) {
    if (!api.on) return;
    const vp = victim === P ? pid : victim?.pid; if (!vp) return;
    const h = hostedOf(o.by); if (o.by && !h) return;
    const list = h ? h.hits : hits;
    const pt = o.point || (victim === P ? centre.set(P.pos.x, P.pos.y + 1, P.pos.z) : victim.g.position), kind = o.kind | 0, gun = o.gun || BASE[cur].id;
    const eye = h ? botEye.set(h.body.g.position.x, h.body.g.position.y + 1.6, h.body.g.position.z) : camera.position;
    if (kind === 0) { // one claim per shot and victim (pellets add up)
      const same = list.find(c => c.s === shotN && c[0] === vp && c[6] === 0 && c[7] === gun && c[2] === (o.head ? 1 : 0) && c[12] === (o.pj | 0));
      if (same) { same[1] += o.pellets ?? 1; return; }
    }
    // where the victim was when you saw it
    const r = remotes.get(vp), seen = r && r.body === victim && !r.rec.hostBot && r.seenT ? r.seenT : now(); // a bot I run is where I see it, now
    const c = [vp, o.pellets ?? 1, o.head ? 1 : 0, r2(pt.x), r2(pt.y), r2(pt.z), kind, gun, r2(eye.x), r2(eye.y), r2(eye.z), Math.round(seen), o.pj | 0, o.thru | 0]; // thru: how a lance got there
    if (BASE[gi(gun)]?.charge) c.push(Math.round(shotCharge * 100)); // how charged the shot was
    c.s = shotN; list.push(c);
  }
  const burn = (victim, gunId, by, pj) => claim(victim, { kind: 7, gun: gunId, pellets: 1, by, pj });
  function launchP(gunId, from, dir, by, el) {
    if (!api.on) return 0;
    const h = hostedOf(by); if (by && !h) return 0;
    const id = ++pjSeq, m = { t: 'fire', id, g: gunId, o: [r2(from.x), r2(from.y), r2(from.z)], d: [r3(dir.x), r3(dir.y), r3(dir.z)] };
    if (el !== undefined) m.el = el; // the Ancient Wand's spell
    if (h) m.by = by.pid;
    send(m);
    return id;
  }
  const patch = (id, p, by) => { if (!api.on) return; const m = { t: 'patch', id, p: [r2(p.x), r2(p.y), r2(p.z)] }; if (by && by.pid) m.by = by.pid; send(m); }; // where the Wildfire's flames came down
  const boom = (id, p, by, x) => { if (!api.on || !id) return; const m = { t: 'boom', id, p: [r2(p.x), r2(p.y), r2(p.z)] }; if (by && by.pid) m.by = by.pid; if (x) Object.assign(m, x); send(m); }; // x: a Grand Finale shell's seed and way out, or which shell a bomblet came from

  // spawning: once your mouse is locked
  function tryReady() {
    if (!api.on || alive || readySent && localNow() - readyT < 3000 || !welcomed || standoff || roomMode === 'duel' && phase !== 'play') return;
    if (respawnAt && now() < respawnAt - 150) return;
    // a few free spots, the server picks the farthest from enemies (a duel starts at either end of the map, yours first)
    const ends = roomMode === 'duel' && firstSpawn && MAP.duel?.ends, k = duelSlot();
    const spots = (ends ? [ends[k], ends[1 - k]] : roomMode === 'coop' ? coopSpots() : spawnSpots(YOU_T, 5)).map(([x, z, y]) => [r2(x), r2(z), r3(Math.atan2(x, z)), r2(y ?? groundAt(x, z, .35, floorY(x, z)))]);
    send({ t: 'ready', spots, x: spots[0][0], z: spots[0][1], yaw: spots[0][2], y: spots[0][3] });
    readySent = true; readyT = localNow(); api.banner = 'SPAWNING…';
  }
  function onLock(isLocked) { if (!api.on) return; if (isLocked) tryReady(); }

  // match HUD from the server
  function matchTick(dt) {
    if (!api.on) return;
    renderT = now() - interpDelay();
    if (hostPid === pid) hostTick();
    matchT = phase === 'play' ? Math.max(0, (matchEnd - now()) / 1000) : MR.t;
    if (!alive) {
      if (respawnAt) {
        const left = (respawnAt - now()) / 1000;
        respawnT = Math.max(left, .01);
        if (left <= .15) { api.banner = locked ? 'RESPAWNING…' : TAP.toUpperCase() + ' TO RESPAWN'; if (locked) tryReady(); }
        else api.banner = '';
      } else if (!readySent) api.banner = standoff ? '' : locked ? 'JOINING…' : TAP.toUpperCase() + ' TO PLAY';
      if (respawnT <= 0) respawnT = .01;
    }
    const sec = Math.max(0, Math.ceil(matchT));
    if (phase === 'play' && sec <= 10 && sec !== lastSec && sec > 0) sfx('tick');
    lastSec = sec;
    if (roomMode === 'duel') { duelTop(sec); return; }
    const place = ranked().indexOf(youRec) + 1, others = remotes.size;
    const clockHtml = (phase !== 'play' ? `<div class="clock">${others ? 'STARTING SOON' : 'WAITING FOR PLAYERS'}</div>` : `<div class="clock${sec <= 10 ? ' low' : ''}">${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}</div>`)
      + (phase === 'play' && !others ? '<div class="place">WAITING FOR PLAYERS</div>' : ''); // alone: the server ends the match in 30 s unless someone joins
    const top = clockHtml + (MR.team
      ? `<div class="teams"><b style="color:${TEAMS[0].css}">${TEAMS[0].name} ${teamKills(0)}</b>–<b style="color:${TEAMS[1].css}">${teamKills(1)} ${TEAMS[1].name}</b></div><div class="place">YOU: ${youRec.kills} KILLS</div>`
      : `<div class="place">${ord(place)} OF ${recs.length}  ·  ${MR.kills ? '' : youRec.score + ' PTS  ·  '}${youRec.kills} KILLS</div>`)
      + (code && (phase !== 'play' || !others) ? `<div class="place">ROOM CODE ${code}</div>` : '');
    if (top !== lastTop) { $('top').innerHTML = lastTop = top; }
    const show = held('board');
    $('board').style.display = show ? 'grid' : 'none';
    if (show) { const h = boardHTML(); if (h !== lastBoard) $('board').innerHTML = lastBoard = h; }
  }

  // duels: who you're up against, which end is yours (the lower pid takes the first), the top line
  const rivalRec = () => { for (const r of remotes.values()) if (!r.rec.bot) return r.rec; return null; };
  const duelSlot = () => { const r = rivalRec(); return r && r.pid < pid ? 1 : 0; };
  function duelTop(sec) {
    const riv = rivalRec(), yk = youRec.kills | 0, rk = riv?.kills | 0;
    const clock = phase !== 'play' ? '' : `<div class="clock${sec <= 10 || sudden ? ' low' : ''}">${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}</div>`;
    const top = clock + `<div class="teams"><b style="color:${youRec.css}">YOU ${yk}</b>–<b style="color:${riv ? riv.css : '#e8e8e8'}">${rk} ${riv ? riv.name : '???'}</b></div>`
      + `<div class="place">${sudden ? 'SUDDEN DEATH  ·  NEXT KILL WINS' : Math.max(yk, rk) >= MR.win ? `WIN BY ${MR.by}` : `FIRST TO ${MR.win}`}</div>`;
    if (top !== lastTop) { $('top').innerHTML = lastTop = top; }
    const show = held('board');
    $('board').style.display = show ? 'grid' : 'none';
    if (show) { const h = boardHTML(); if (h !== lastBoard) $('board').innerHTML = lastBoard = h; }
  }
  // the server's duel phases: the standoff's clock, then the fight, and a tie at the whistle plays on
  function duelMsg(m) {
    if (m.phase === 'play') {
      if (m.sudden) { sudden = true; duelFlash('SUDDEN DEATH', true); sfx('waveStart'); return; }
      if (standoff) duelGo();
      if (locked) tryReady();
      return;
    }
    if (standoff) duelPhase(m);
  }

  // lobby: join links and the room code
  const joinParam = (new URLSearchParams(location.search).get('join') || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
  if (cg.on) { // CrazyGames invite links and instant multiplayer
    const inv = fromInvite(cgCall(s => s.game.inviteParams)), instant = !inv && cgCall(s => s.game.isInstantMultiplayer);
    const go = () => {
      if (document.body.classList.contains('boot')) return setTimeout(go, 300);
      if (inv) return start(inv);
      const m = PLAY_MODES.find(m => m.id === (mode === 'zombies' ? 'coop' : mode)) || PLAY_MODES.find(m => m.id === 'dm'); // instant multiplayer: a private room of your usual mode (zombies: co-op)
      start({ mode: m.id, map: m.maps?.includes(mapId) ? mapId : m.maps?.[0] || mapId, create: true });
    };
    if (inv || instant) setTimeout(go, 300);
    // joining a friend while the game's already open
    cgCall(s => s.game.addJoinRoomListener(p => { const o = fromInvite(p); if (!o || (api.on && (o.code ? o.code === code : o.room === room))) return; if (api.on) leave(); start(o); }));
  } else if (joinParam.length === 6) {
    $('joinCode').textContent = joinParam; $('joinBtn').style.display = '';
    $('joinBtn').addEventListener('click', () => { $('joinBtn').style.display = 'none'; sfx('ui'); start({ code: joinParam }); });
  }
  $('inviteBtn').addEventListener('click', e => {
    e.stopPropagation();
    if (!code) return;
    const url = cg.on ? cgCall(s => s.game.inviteLink({ join: code })) : location.origin + location.pathname + '?join=' + code;
    navigator.clipboard?.writeText(url).then(() => netToast('Invite link copied'), () => netToast(url, 6000));
    sfx('ui');
  });
  $('roomRow').addEventListener('click', e => e.stopPropagation());
  setTimeout(probe, 300);

  // co-op: the teammates (persistent, so a zombie can stick with one), refreshed each frame
  function coopTick() {
    renderT = now() - interpDelay();
    mateList = [];
    for (const r of remotes.values()) {
      if (r.rec.bot) continue;
      const m = r.mate ??= { pid: r.rec.pid, rec: r.rec, pos: null, body: null, here: false, down: false, wait: false, up: false, rv: 0 };
      m.body = r.body && !r.body.dead ? r.body : null; m.pos = m.body ? m.body.g.position : null;
      m.here = !!m.body && localNow() - (r.seen || 0) < 2500; // dropped out (their place is held a while) or tabbed away: not playing
      m.down = !!r.down; m.wait = !!r.wait; m.up = m.here && !m.down && !m.wait;
      mateList.push(m);
    }
    if (!alive) { if (!readySent) api.banner = locked ? 'JOINING…' : TAP.toUpperCase() + ' TO PLAY'; if (respawnT <= 0) respawnT = .01; if (locked) tryReady(); }
  }
  function zHit(z, o) { // a hit on the host's zombie, added up per zombie until the next packet
    const id = z.zid; if (!id || !api.on) return;
    const same = o.d && zhits.find(h => h.i === id && h.d !== undefined && !h.b && !h.sl && !h.st && !h.ln);
    if (same) { same.d = r2(same.d + o.d); if (o.h) same.h = 1; if (!o.q) same.q = 0; return; }
    if (zhits.length < 40) zhits.push({ i: id, ...o, ...(o.d ? { d: r2(o.d) } : {}) });
  }

  Object.assign(api, {
    selfRec: () => makeRemoteRec({ pid, name: myName, css: '#8ff0b6', look: prof.look.px ? { ...lookSent(), px: prof.look.px } : lookSent(), gear: myGear() }), rival: rivalRec, rdy: () => send({ t: 'rdy' }),
    coopTick, mates: () => mateList, recOf, zHit, zEvent: e => { if (zev.length < 60) zev.push(e); }, zHurt: h => { if (zhurts.length < 20) zhurts.push(h); }, zSend: send,
    now, start, again, leave, onLock, claim, burn, flush: () => { if (fired || hits.length) sendState(); }, shot: (w, by) => { if (!api.on) return; shotN++; if (by) { const h = hostedOf(by); if (h) h.fired++; } else fired++; }, launch: launchP, boom, patch, ev: k => { if (api.on) evFlags |= k === 'djump' ? 64 : k === 'dash' ? 256 : k === 'full' ? 4096 : 32; },
    matchTick, duelElse, applyRemote, roster: () => { recs = roster.recs; youRec = roster.youRec; }, chat: text => send({ t: 'chat', text }), report: (pid, why) => send({ t: 'report', pid, why }), probe, pick,
  });
  Object.defineProperties(api, { // read live
    pvp: { get: () => api.on && roomMode !== 'coop' }, coop: { get: () => api.on && roomMode === 'coop' }, renderT: { get: () => renderT },
    pid: { get: () => pid }, phase: { get: () => phase }, slot: { get: duelSlot }, sudden: { get: () => sudden }, alive: { get: () => alive }, players: { get: () => remotes.size + 1 }, rtt: { get: () => clock.rtt }, room: { get: () => api.on ? room : '' }, host: { get: () => api.on && hostPid === pid },
  });
  return api;
})();
