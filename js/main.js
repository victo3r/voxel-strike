let stepT = 0, stepAlt = false; // footsteps
let jumpWas = false; // double jump needs a fresh press
const RL_C = 2 * Math.PI * 34; // reload ring length
const runMul = w => (mobMul(w) + youFx().spd + perk.spd * .1) * slowMul(P) * (1 - WIND_SLOW * windK); // run speed: gun, boots and perks, slowed by shocks and a spinning Juggernaut

// scope and holo sight overlay
const RPX = () => Math.max(2, Math.round(scr.h / 240));
let scopeKind = '';
// zoom in and out sounds
let zoomedGun = null, zoomSeen = 0;
function zoomSound(w) {
  const now = performance.now(), want = w.zoom && aiming && reloading <= 0 ? w.id : null;
  if (now - zoomSeen > 300) zoomedGun = want;
  zoomSeen = now;
  if (want === zoomedGun) return;
  if (zoomedGun && zoomedGun === w.id) sfx('zout_' + zoomedGun);
  if (want) sfx('zin_' + want);
  zoomedGun = want;
}
function drawScope(kind) {
  scopeKind = kind;
  const c = $('scope'), px = RPX(), W = Math.ceil(scr.w / px) | 1, H = Math.ceil(scr.h / px) | 1;
  c.width = W; c.height = H; c.style.setProperty('width', W * px + 'px', 'important'); c.style.setProperty('height', H * px + 'px', 'important');
  const holo = kind === 'holo', R = Math.round(H * (holo ? .45 : .4)); // holo windows are bigger
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, cx = (W - 1) / 2, cy = (H - 1) / 2;
  const put = (x, y, r, gr, b, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4; d[k] = r; d[k + 1] = gr; d[k + 2] = b; d[k + 3] = a; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = R - Math.max(Math.abs(x - cx), Math.abs(y - cy));
    if (holo) {
      if (e < -3) put(x, y, 26, 26, 30, 255); // housing
      else if (e < -1) put(x, y, 58, 58, 66, 255); // lip
      else if (e < 0) put(x, y, 0, 0, 0, 255); // glass edge
      else if (e < 3) put(x, y, 0, 0, 0, 70);
      else put(x, y, 40, 90, 120, 14); // glass tint
    } else {
      if (e < 0) put(x, y, 0, 0, 0, 255); // tube
      else if (e < 1.5) put(x, y, 22, 24, 26, 255); // rim
      else if (e < 4) put(x, y, 0, 0, 0, 110); // lens shadow
      else if (e < 7) put(x, y, 0, 8, 20, 45);
    }
  }
  if (holo) { g.putImageData(img, 0, 0); return; }
  const ink = (x, y) => put(cx + x, cy + y, 0, 0, 0, 255), post = Math.round(R * .45), step = Math.max(3, Math.round(R / 14));
  for (let k = -R; k <= R; k++) {
    if (Math.abs(k) < 2) continue; // open middle
    ink(k, 0); ink(0, k);
    if (Math.abs(k) > post) for (const o of [-1, 1]) { ink(k, o); if (k > 0) ink(o, k); } // thick posts
  }
  ink(0, 0);
  for (let n = 1; n * step < post; n++) for (const s of [-1, 1]) { // tick marks
    const t = n * step * s, L = n % 2 ? 1 : 2;
    for (let o = 1; o <= L; o++) { ink(t, o); ink(t, -o); ink(o, t); ink(-o, t); }
  }
  g.putImageData(img, 0, 0);
}
// holo reticle
let holoZoom = 0, holoCol = '';
function drawHolo(zoom, col = '255,60,60') {
  holoZoom = zoom; holoCol = col; $('holo').style.filter = `drop-shadow(0 0 3px rgba(${col},.75))`;
  const c = $('holo'), px = RPX(), N = 41, m = 20;
  c.width = c.height = N; c.style.setProperty('width', N * px + 'px', 'important'); c.style.setProperty('height', N * px + 'px', 'important');
  const g = c.getContext('2d'); g.clearRect(0, 0, N, N);
  const dot = (x, y, a = .9) => { g.fillStyle = `rgba(${col},${a})`; g.fillRect(m + x, m + y, 1, 1); };
  const far = zoom >= 3 ? 15 : 12;
  const arm = (fx, fy) => { // one arm of the cross
    for (let r = 7; r <= far; r++) dot(fx * r, fy * r);
    for (const r of zoom >= 3 ? [10, 13] : [10]) { dot(fx * r + fy, fy * r + fx, .7); dot(fx * r - fy, fy * r - fx, .7); }
  };
  arm(1, 0); arm(-1, 0); arm(0, 1); arm(0, -1);
  dot(0, 0, 1);
}
drawScope('scope'); drawHolo(2);
addEventListener('resize', () => { drawScope(scopeKind); drawHolo(holoZoom, holoCol); });
const zTop = () => topRow(`WAVE ${wave}`, `${toSpawn + zombies.filter(z => !z.dead && z.type !== 'bot').length} LEFT`, `KILLS ${kills}`, `<span class="pc">${COIN}${coins}</span>`); // zombie waves' top line
function update(dt) {
  if (P.slowT > 0) P.slowT -= dt;
  if (net.coop) coopTick(dt);
  const down = pvp() ? dmDown(dt) : net.coop && coopDown(dt); // co-op: joining, waiting for the next wave, or down
  const w = WEAPONS[cur];
  if (down) aimOn = false;
  if (!down) {
  aaTarget(); // aim assist target
  const stunned = stunTick(P, dt, P.onGround); // stunned: you can look and shoot but not move
  const mx = stunned ? 0 : held('right') - held('left') + tStick.x, mz = stunned ? 0 : held('back') - held('fwd') + tStick.y;
  const lx = held('lookR') - held('lookL'), ly = held('lookU') - held('lookD');
  if (lx || ly) {
    const ls = 2.4 * sens.keys * dt * camera.fov / fovBase;
    const [ay, ap] = aaLook(-lx * ls, ly * ls, dt);
    P.yaw += ay; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch + ap));
  }
  let tx = 0, tz = 0; // the speed you want, which your actual speed eases to (quick, but not an instant flip)
  if (mx || mz) {
    const len = Math.hypot(mx, mz), c = Math.cos(P.yaw), s = Math.sin(P.yaw), sp = 6 * runMul(w) * (P.swim ? SWIM_MUL : 1) * Math.min(1, len) / len; // a half-pushed stick walks
    tx = (mx * c + mz * s) * sp; tz = (-mx * s + mz * c) * sp;
  }
  const ease = 1 - Math.exp(-(P.onGround && MAP.ice?.(P.pos.x, P.pos.z, P.pos.y) ? ICE_EASE : MOVE_EASE) * dt); // you slide on ice
  P.mvx += (tx - P.mvx) * ease; P.mvz += (tz - P.mvz) * ease;
  if (Math.abs(P.mvx) + Math.abs(P.mvz) > .02) {
    if (!walkTo(P.pos, P.pos.x + P.mvx * dt, P.pos.z, .35, P.onGround)) P.mvx = 0; // a wall stops you
    if (!walkTo(P.pos, P.pos.x, P.pos.z + P.mvz * dt, .35, P.onGround)) P.mvz = 0;
  } else P.mvx = P.mvz = 0;
  if (P.kx || P.kz) { // boss knockback
    const kx = P.kx * dt, kz = P.kz * dt;
    walkTo(P.pos, P.pos.x + kx, P.pos.z, .35, false);
    walkTo(P.pos, P.pos.x, P.pos.z + kz, .35, false);
    const f = Math.exp(-5 * dt); P.kx *= f; P.kz *= f;
    if (Math.abs(P.kx) + Math.abs(P.kz) < .2) P.kx = P.kz = 0;
  }
  launchMove(P, P.pos, .35, P.onGround, dt); // rocket blast push
  const jumpKey = !stunned && held('jump'), fx = youFx();
  const jumpV = 9 * Math.sqrt(Math.max(.2, 1 + jumpOf(cur) + fx.jump)); // height grows with v squared
  if (jumpKey && P.onGround) { P.vy = jumpV; P.onGround = false; net.ev('jump'); }
  else if (jumpKey && !jumpWas && !P.onGround && (P.dj | 0) < fx.air) { // Raider Boots jump again in the air, twice with the full set
    P.dj = (P.dj | 0) + 1; P.vy = Math.max(P.vy, jumpV); sfx('djump'); burst(tmp.set(P.pos.x, P.pos.y + .1, P.pos.z), 0xe8eef2, 6); net.ev('djump');
  } else if (jumpKey && !jumpWas && !P.onGround && !P.dashed && canDash(fx, cur)) dashYou();
  jumpWas = jumpKey;
  dashMove(P, P.pos, .35, dt);
  const prevY = P.pos.y, wasAir = !P.onGround; P.vy -= 25 * dt;
  const glide = fx.glide && jumpKey && wasAir && P.vy < -GLIDE_FALL && !P.swim; // Skyrunner: hold jump to float down
  if (glide) { P.vy = -GLIDE_FALL; if (!P.gliding) sfx('glide'); }
  P.gliding = glide;
  if (swimAt(P.pos.x, P.pos.z, P.pos.y)) P.vy = Math.max(P.vy, jumpKey ? -SINK_KICK : -SINK); // sinking in the sea
  P.pos.y += P.vy * dt;
  if (P.vy > 0) { const c = ceilingAt(P.pos.x, P.pos.z, .35, prevY, P.pos.y - prevY); if (P.pos.y + BODY > c) { P.pos.y = c - BODY; P.vy = 0; } }
  const gy = groundAt(P.pos.x, P.pos.z, .35, prevY);
  if (!wasAir && P.vy <= 0 && sticks(prevY - gy, P.onRamp)) P.pos.y = gy; // stick to stairs going down
  if (P.pos.y <= gy) { if (P.swim && gy - P.pos.y > .3) P.pos.lag = Math.min(1.5, (P.pos.lag || 0) + gy - P.pos.y); // swam onto a shallower step
    if (wasAir && P.vy < -6) { sfx('land_' + FOOT_OK(surfaceAt(P.pos.x, P.pos.z, .35, gy))); stepT = .25; } P.pos.y = gy; P.vy = 0; P.onGround = true; P.onRamp = groundRamp; P.dj = 0; P.dashed = false; } else P.onGround = false;
  if (!net.pvp && P.hp > 0) growBars(regrow(P, fx, dt, P.max)); // Thornwood grows back
  P.swim = !P.onGround && swimAt(P.pos.x, P.pos.z, P.pos.y);
  if (inWater(P.pos.x, P.pos.z, P.pos.y)) drownYou();
  wetCheck(P, P.pos);
  easeLag(P.pos, dt);
  camera.position.set(P.pos.x, P.pos.y + 1.6 - (P.pos.lag || 0), P.pos.z);
  recoilTick(dt, w);
  camera.rotation.set(P.pitch + rec.p * THREE.MathUtils.DEG2RAD, P.yaw + rec.y * THREE.MathUtils.DEG2RAD, 0); // recoil moves the camera, not your aim
  if ((mx || mz) && P.onGround) { if ((stepT -= dt) <= 0) { stepT = .33 / runMul(w); stepAlt = !stepAlt; sfx('step_' + FOOT_OK(surfaceAt(P.pos.x, P.pos.z, .35, P.pos.y)) + (stepAlt ? '' : '2'), { v: .75 }); } }
  else stepT = .08;

  // keep the real fire rate at any frame rate
  cd -= dt; autoTick(dt, w);
  if (w.windup) { windK = held('shoot') && reloading <= 0 && gunShown === cur && !dead && respawnT <= 0 ? Math.min(1, windK + dt / w.windup) : Math.max(0, windK - dt * 1.4 / w.windup); if (gunSpin) gunSpinV = Math.max(gunSpinV, 30 * windK); } else windK = 0;
  if (w.charge) chargeTick(dt, w); // the Aurora Rail fires when you let go
  else if (myBurst.bn > 0 || (autoFire(w) || keys['T:shoot'] || autoShot) && held('shoot')) for (let n = 0; n < 3 && cd <= 0; n++) { // a held fire button keeps shooting any gun, and a burst finishes
    const c0 = cd; shoot(); if (cd === c0) break;
    if (c0 > -dt) cd += c0;
  }
  aiming = opts.toggleAim || TOUCH ? aimOn : held('aim');
  if (reloading > 0) { reloading -= dt; if (reloading <= 0) { const take = Math.min(w.mag - ammo[cur], reserve[cur]); ammo[cur] += take; reserve[cur] -= take; reloadSnd = null; } }
  kick = Math.max(0, kick - dt * kickFall(WEAPONS[gunShown] ?? w)); boomCatchK = Math.max(0, boomCatchK - dt / CATCH_T); // gun settles after a shot
  if (inspT >= 0) { const t0 = inspT; inspT += dt; if (!w.melee || kick > 0 || swapOff > 0 || respawnT > 0 || gunShown !== cur || inspT >= inspLen(w)) inspT = -1; else inspSnd(w, t0, inspT); }
  wandOn -= dt; wandK = Math.max(0, Math.min(1, wandK + dt * (wandOn > 0 && gunShown === cur ? 14 : -4)));
  tickCross(dt, BASE[cur]); lobAim(w);
  if (gunSpin) { spinTurn(gunSpin, gunSpinV + spinIdle(gunShown), dt); gunSpinV = Math.max(0, gunSpinV - dt * 25); } // barrels wind down
  if ((flashT -= dt) <= 0) { flashMesh.visible = false; flashLight.intensity = 0; }
  if (gunPulse) pulseShow(gunPulse, flashT > 0);
  if (gunMag && w.flare && gunShown === cur) gunMag.visible = ammo[cur] > 0 || (reloading > 0 && reloading / reloadFull < .6); // flare leaves the muzzle when fired
  if (gunG && WEAPONS[gunShown]?.boomer) gunG.visible = !boomerOut(null); // your Boomerang is out
  else if (gunG && WEAPONS[gunShown]?.thrown) gunG.visible = kick < .45 && (ammo[gunShown] > 0 || reloading > 0); // thrown: your hand's empty till the next one's out
  if (gunRound) { // rocket leaves the tube when fired
    const k = reloading > 0 ? reloading / reloadFull : 0;
    gunRound.visible = ammo[cur] > 0 || (reloading > 0 && k < .4);
    if (reloading > 0 || !gunCharges?.bow) gunRound.position.z = reloading > 0 ? k / .4 * 10 * GPX : 0; // the Longbow's arrow: its string says
  }
  if (gunRounds && gunShown === cur) roundsShow(gunRounds, ammo[cur], reloading > 0 ? 1 - reloading / reloadFull : -1);
  const hold = holdOf(w);
  zoomSound(w);
  adsT += ((aiming && reloading <= 0 && !w.melee ? 1 : 0) - adsT) * Math.min(1, dt * 14); // no aiming with the knife
  // zoom
  const zoomFov = w.zoom ? 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(fovBase / 2)) / w.zoom)) : 0;
  const fov = fovBase - adsT * (w.zoom ? fovBase - zoomFov : 20);
  if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // aimed in: show the sight
  const holo = !!(w.zoom && gunHolo) && adsT > .8, scoped = holo || w.scope && adsT > .8;
  if (scoped && scopeKind !== (holo ? 'holo' : 'scope')) drawScope(holo ? 'holo' : 'scope');
  $('scope').style.display = scoped ? 'block' : 'none';
  if (holo && (w.zoom !== holoZoom || (w.reticle || '255,60,60') !== holoCol)) drawHolo(w.zoom, w.reticle);
  $('holo').style.display = holo ? 'block' : 'none';
  $('cross').style.display = scoped ? 'none' : '';
  $('hotbar').classList.toggle('aimed', !!scoped); // it would cover the bottom of the sight
  vm.visible = !scoped;
  const bob = (mx || mz) && P.onGround ? Math.sin(performance.now() * .012) * .015 * (1 - adsT * .8) : 0;
  const sw = swapTick(dt); // first, so a gun built this frame gets its own pose
  const vw = WEAPONS[gunShown] ?? w, vhold = holdOf(vw); // pose the gun on screen: the old one while it lowers
  vm.scale.setScalar(1); // only the bow's shrinks
  if (vhold === 'pole') { vm.rotation.set(0, 0, 0); vm.position.set(POLE_FP.vm[0], POLE_FP.vm[1] + bob, POLE_FP.vm[2]); } // the scythe: its own turn is in its hand (POLE_FP)
  else if (vw.melee) { // swords stand up, lower in the hand and out to the right
    const up = meleeUp(vw), lo = vw.tilt ? .12 : 0, out = vw.tilt ? .23 : 0;
    vm.rotation.set(up, 0, 0); vm.position.set(.3 + lo * .3 + out, -.22 - lo + bob, -.5 - lo);
  } else if (vhold === 'heavy') { // low at the hip
    vm.position.set(.34 - adsT * .12, -.38 + adsT * .06 + bob, -.6);
    vm.rotation.set(.04, 0, 0);
  } else if (vhold === 'shoulder') { // on the shoulder
    vm.position.set(.42 - adsT * .12, -.17 + adsT * .04 + bob, -.62);
    vm.rotation.set(0, 0, 0);
  } else if (vhold === 'bow') { // upright right of the middle; aimed, it comes in a little and the zoom leaves it its size
    const k = Math.tan(THREE.MathUtils.degToRad(fovBase / 2)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    vm.position.set((BOW_VM[0] - adsT * .04) / k, (BOW_VM[1] + adsT * .03 + bob) / k, BOW_VM[2]); vm.scale.set(1 / k, 1 / k, 1); bowFpQ.setFromAxisAngle(UP_V, BOW_YAW[0] + (BOW_YAW[1] - BOW_YAW[0]) * adsT);
    vm.rotation.set(0, 0, 0);
  } else if (vhold === 'orb') { // held out low on the right; aimed, it comes in toward the middle under the crosshair
    vm.position.set(ORB_VM[0] - adsT * .13, ORB_VM[1] + adsT * .05 + bob, ORB_VM[2]); // up a little, so your hands stay in the narrower view
    vm.rotation.set(0, 0, 0);
  } else if (vhold === 'lantern') { // carried by its handle on the right of your view; it swings back when it's thrust out to fire, and with your steps
    lanV.x += ((-kick * .45 - lanA.x) * 90 - lanV.x * 7) * dt; lanA.x += lanV.x * dt;
    lanV.z += ((-mx * .12 - lanA.z) * 60 - lanV.z * 6) * dt; lanA.z += lanV.z * dt;
    if (gunBody) lanternPose(bob, kick * .09);
    if (gunSwing) gunSwing.rotation.set(lanA.x, 0, lanA.z + bob * 1.5);
  } else if (vhold === 'dual') { // one either side of the middle
    vm.position.set(DUAL_VM[0], DUAL_VM[1] + adsT * .03 + bob, DUAL_VM[2]); vm.rotation.set(0, 0, 0);
  } else {
    vm.position.set(.32 * (1 - adsT), -.3 + adsT * .08 + bob, -.55);
    vm.rotation.set(0, 0, 0);
    if (vhold === 'pistol') vm.position.y += .09 * (1 - adsT); // pistols sit higher
    if (vw.thrown) vm.position.set(.2, -.24 + bob, -.7); // a globe held up where you can see it (vmRest)
    if (vw.zoom && gunHolo) vm.position.y += (-gunHolo[0] - vm.position.y) * adsT; // holo sight to the middle
  }
  // kicks, swings, wand flicks and reloads: the same moves every view shows (held.js)
  const rk = reloading > 0 && gunShown === cur ? 1 - reloading / reloadFull : -1;
  fpHeld(heldAnim(vw, { kick: vhold === 'lantern' ? 0 : kick, swing: vw.melee && kick > 0 ? 1 - kick : -1, sv: swingV, rl: rk, level: wandK, two: !!gunArmL, ads: adsT, insp: vw === w ? inspT : -1, draw: vw === w && w.charge ? chargeT / w.charge : 0, ct: vw.boomer ? boomCatchK : 0 }), vw, adsT);
  bladeTrail(gunG, vw, vw.melee && kick > 0 ? 1 - kick : -1, camera, altBy(null, gunShown)); // a swing's trail stays in your view
  reloadSwap(vmRl, w.id, rk, gunMag, scene); // mag swap
  if (rk >= 0 && w.id === 'eradicator' && reloading / reloadFull < .12) gunSpinV = Math.max(gunSpinV, 16);
  // weapon swap
  if (sw > 0) { const e = sw * sw * (3 - 2 * sw); if (vhold === 'pole') poleDown(e); else { vm.position.y -= e * swapDrop(); vm.rotation.x -= e * SWAP_FP.tip; } }
  // reload ring
  const rl = $('rl');
  const chg = w.charge && chargeT > 0 ? chargeT / w.charge : 0; // the Aurora Rail's charge fills the same ring
  if (reloading > 0 || chg) { rl.style.display = 'block'; rl.classList.toggle('chg', !!chg); rl.classList.toggle('full', chg >= 1); $('rlFg').style.strokeDashoffset = RL_C * (chg ? 1 - chg : reloading / reloadFull); } else if (rl.style.display !== 'none') rl.style.display = 'none';
  }

  if (pvp()) { updateDM(dt); if (matchOver) return; }

  const solo = mode === 'zombies' && !net.coop && !dead; // co-op waves are the host's (coop.js)
  if (solo && toSpawn > 0 && (spawnT -= dt) <= 0) { spawnZombie(); toSpawn--; spawnT = spawnGap(wave); }
  if (solo && toSpawn === 0 && zombies.length === 0) {
    if (wave > 0 && shopWave < wave) { wavePay(); openShop(); return; }
    if ((waveWait -= dt) <= 0) {
      // hordes and boss waves
      wave++; horde = isHorde(wave); toSpawn = waveSize(wave); spawnT = 0; waveWait = 3; countShown = 0;
      waveStartFx();
      if (wave % 5 === 0) { spawnZombie(wave % 10 === 0 ? 'hive' : 'boss'); sfx('bossRoar', { v: .7 }); }
      if (wave === 1) zRunStart(); else zRunWave(); // the zombie board's clock, then the run so far
      missionWave(wave);
    } else if (wave > 0) { // countdown between waves
      const n = Math.ceil(waveWait);
      if (n !== countShown && n <= 3) { countShown = n; banner(`WAVE ${wave + 1} IN ${n}`); sfx('tick', { v: .5 }); }
    }
  }

  worldTick(dt, down);
  const boss = zombies.find(z => z.boss && !z.dead);
  $('bossbar').style.display = boss ? 'block' : 'none';
  if (boss) $('bossfill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';

  vitBar('hp', P.hp, P.max, 'heart'); vitBar('arm', P.armor, P.maxArmor, 'shield');
  $('arm').classList.toggle('grow', (P.growA = (P.growA || 0) - dt) > 0); $('hp').classList.toggle('grow', (P.growH = (P.growH || 0) - dt) > 0);
  const spare = reserve[cur] === Infinity ? ico('inf') : reserve[cur];
  setHTML($('ammo'), `${w.name} <span class="st">${stars(cur)}</span><br>${w.melee ? 'MELEE' : reloading > 0 ? 'RELOADING' : !ammo[cur] && !reserve[cur] ? 'NO AMMO' : w.pool ? ammo[cur] : ammo[cur] + ' / ' + spare}`);
  if (!pvp()) setHTML($('top'), net.coop && coopTop() || zTop());
}

// everything in the world but you: zombies, bots and other players, the map, pickups, shots and effects (down: you can't pick things up)
function worldTick(dt, down) {
  zTs = zTargets();
  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    easeLag(z.g.position, dt);
    if (z.dead) {
      z.dead += dt;
      if (z.angel) angelTick(z, z.dead); // bots float up
      else if (z.kfx) kfxTick(z, z.dead); // or the kill effect they got
      else z.g.rotation.x = -Math.min(z.dead * 4, Math.PI / 2); // zombies fall over
      if (z.drowned) { const p = z.g.position; p.y = Math.max(MAP.floor?.(p.x, p.z) ?? 0, p.y - (MAP.sink ?? 1.8) * dt); }
      if (z.leap || z.rock) { const p = z.g.position; p.y = Math.max(groundAt(p.x, p.z, z.r, p.y), p.y - 12 * dt); if (z.rock) { scene.remove(z.rock); z.rock = null; } } // shot down mid-jump
      if (z.dead > 1.5) { if (z.angel) angelGone(z); if (z.kfx) kfxGone(z); scene.remove(z.g); z.free?.(); zombies.splice(i, 1); }
      continue;
    }
    if (z.remote) { net.applyRemote(z, dt); continue; } // online players move from server updates
    if (z.mirror) { if (mirrorTick(z, dt)) { zMap.delete(z.zid); scene.remove(z.g); zombies.splice(i, 1); } continue; } // co-op: the host's zombie
    if (!(z.hp > 0)) { // broken health, finish it off
      z.hp = 0; hurtZombie(z, 1, z.g.position.clone().setY(z.g.position.y + 1), false, true, z.hitBy && z.hitBy !== YOU_T ? z.hitBy : null);
      continue;
    }
    launchMove(z, z.g.position, z.r, !z.vy, dt); // rocket blast push
    dashMove(z, z.g.position, z.r, dt); // a Skyrunner bot's dash
    if (z.burn > 0) { // burning
      z.burn -= dt;
      if ((z.burnT = (z.burnT ?? 0) - dt) <= 0) { z.burnT = .25; zFrom = z.burnPid | 0; withGun(z.burnGun, () => hurtZombie(z, z.burnDmg, z.g.position.clone().setY(z.g.position.y + z.scale * 1.2), false, true, z.burnBy ?? null)); zFrom = 0; } // co-op: a teammate's fire pays them
      if (z.dead) continue;
    }
    if (z.dummy) continue; // the range runs its dummies
    if (z.type === 'bot') { updateBot(z, dt); continue; }
    ZT = net.coop && zTarget(z) || YOU_Z; // co-op: the nearest of you
    if (z.rise > 0) { riseTick(z, dt); continue; } // still climbing out of a grave
    if (z.leap) { leapTick(z, dt); continue; } // a boss jumping up to you
    settle(z, dt);
    if (inSea(z.g.position.x, z.g.position.z, z.g.position.y)) { drownZombie(z); continue; } // zombies drown in the sea
    const T = ZT.pos, dx = T.x - z.g.position.x, dz = T.z - z.g.position.z, dist = Math.hypot(dx, dz), dy = T.y - z.g.position.y;
    let way = MAP.nav?.(z.g.position, T); // head for the stairs
    if (z.boss) way = bossWay(z, dt, way, dist); // too big for stairs: it jumps or throws
    const wx = way ? way.x - z.g.position.x : dx, wz = way ? way.z - z.g.position.z : dz, wd = Math.hypot(wx, wz) || .001;
    const zapped = stunTick(z, dt, !z.vy); // a stun wand froze it
    if (!zapped) z.g.rotation.y = Math.atan2(wx, wz);
    // exploders swell and blink, then blow up
    if (z.type === 'exploder' && !zapped && z.fuse <= 0 && dist < 1.8 && Math.abs(dy) < 2.5) { z.fuse = FUSE; z.beepT = 0; }
    if (z.fuse > 0) {
      z.fuse -= dt;
      z.g.scale.setScalar(z.scale * (1 + (FUSE - z.fuse) * .6));
      const blink = Math.sin(z.fuse * 40) > 0 ? 0xffffff : 0;
      z.mats.forEach(m => m.emissive.setHex(blink));
      if ((z.beepT -= dt) <= 0) { z.beepT = .12; sfx('fuse', { at: z.g.position, far: 35 }); }
      if (z.fuse <= 0) explode(z);
      continue;
    }
    // boss charge, dazed if it hits a wall
    if (z.slowT > 0) z.slowT -= dt;
    let spd = z.speed * slowMul(z), hold = false;
    z.glow = 0;
    if (zapped) { hold = true; z.glow = Math.sin(performance.now() * .04) > 0 ? 0x5a5000 : 0x1a1800; }
    else if (z.boss && bossBusy(z, dt)) hold = true;
    else if (z.type === 'boss') {
      if (z.stun > 0) {
        z.stun -= dt; hold = true;
        z.glow = Math.sin(z.stun * 25) > 0 ? 0x555500 : 0;
        z.g.rotation.z = z.stun > 0 ? Math.sin(z.stun * 18) * .12 : 0;
      } else if (z.wind > 0) {
        z.wind -= dt; hold = true;
        z.glow = Math.sin(z.wind * 30) > 0 ? 0xaa0000 : 0x330000;
        z.g.scale.setScalar(z.scale * (1 + (WIND - z.wind) * .1));
        if (z.wind <= 0) {
          z.charging = CHARGE_T; z.cdx = dx / (dist || 1); z.cdz = dz / (dist || 1); z.hitP = false;
          z.g.scale.setScalar(z.scale); sfx('bossCharge', { at: z.g.position, far: 70 });
        }
      } else if (z.charging > 0) {
        z.charging -= dt; z.glow = 0x660000;
        z.g.rotation.y = Math.atan2(z.cdx, z.cdz);
        const s = CHARGE_SPD * dt, nx = z.g.position.x + z.cdx * s, nz = z.g.position.z + z.cdz * s;
        if (!walkTo(z.g.position, nx, nz, z.r, true)) {
          z.charging = 0; z.stun = 1.8; sfx('bonk', { at: z.g.position, far: 60 }); burst(z.g.position.clone().setY(z.g.position.y + 1.5), 0xaa8855, 10);
        } else {
          z.t += dt * CHARGE_SPD * 1.5;
          z.pivL.rotation.x = Math.sin(z.t) * .8; z.pivR.rotation.x = -Math.sin(z.t) * .8;
        }
        const pd = Math.hypot(T.x - z.g.position.x, T.z - z.g.position.z);
        if (!z.hitP && pd < z.reach && dy > -1 && dy < 3.5) {
          z.hitP = true; zHurtT(z, Math.round(z.dmg * 1.5), [z.cdx * 16, z.cdz * 16, 6]);
          if (ZT.me) sfx('smash');
        }
        hold = true;
        if (z.charging <= 0) z.atk = .6;
      } else if ((z.chargeT -= dt) <= 0 && dist > 4 && dist < 22 && !way && !z.out) {
        z.wind = WIND; z.chargeT = Math.max(2.5, 5 - wave * .1) + Math.random() * 1.5;
        sfx('bossRoar', { at: z.g.position, far: 80 });
      }
    }
    // spitters keep away and lob acid
    if (z.spit && !zapped) {
      if (z.windS > 0) { // winding up a spit
        z.windS -= dt; hold = true; z.glow = Math.sin(z.windS * 40) > 0 ? 0x335500 : 0x112200;
        if (z.windS <= 0) { spit(z); z.spitT = z.hive ? 2.4 : 2.8 + Math.random(); }
      } else if (dist > 4 && dist < (z.hive ? 18 : 13) && Math.abs(dy) < 3 && !way && clearLine(spitFrom.set(z.g.position.x, z.g.position.y + 1.45 * z.scale, z.g.position.z), spitTo.set(T.x, T.y + 1, T.z))) {
        hold = true;
        if ((z.spitT -= dt) <= 0) { z.windS = .5; sfx('fuse', { at: z.g.position, far: 40, rate: .5 }); }
      }
      if (z.hive && (z.sumT -= dt) <= 0) {
        z.sumT = 7;
        if (zombies.filter(o => !o.dead).length < 40) for (let k = 0; k < 2; k++) for (let tries = 0; tries < 6; tries++) {
          const a = Math.random() * Math.PI * 2, sx = z.g.position.x + Math.cos(a) * 2.2, sz = z.g.position.z + Math.sin(a) * 2.2;
          if (blocked(sx, sz, .3, 0) || overWater(sx, sz, 0) || poolAt(sx, sz)) continue;
          const zz = makeZombie(sx, sz, 'runner'); burst(zz.g.position.clone().setY(.6), 0x9a60d0, 10); break;
        }
        sfx('bossRoar', { at: z.g.position, far: 80, rate: 1.3 });
      }
    }
    if (hold) { /* busy */ }
    else if (way || dist > z.reach) {
      let vx = wx / wd, vz = wz / wd;
      for (const o of zombies) { // don't stack up
        if (o === z || o.dead || o.type === 'bot') continue;
        const ox = z.g.position.x - o.g.position.x, oz = z.g.position.z - o.g.position.z, od = Math.hypot(ox, oz);
        if (od < (z.r + o.r) * 1.15 && od > 0) { vx += ox / od; vz += oz / od; }
      }
      const s = spd * dt, nx = z.g.position.x + vx * s, nz = z.g.position.z + vz * s;
      const into = !!MAP.trapped?.(T);
      const step = z.up ? .3 : STEP; // a boss after you up high doesn't climb, it jumps
      walkDry(z.g.position, nx, z.g.position.z, z.r, !z.vy, into, step);
      walkDry(z.g.position, z.g.position.x, nz, z.r, !z.vy, into, step);
      z.walkT = (z.walkT || 0) + dt;
      z.t += dt * spd * 3;
      z.pivL.rotation.x = Math.sin(z.t) * .6; z.pivR.rotation.x = -Math.sin(z.t) * .6;
    } else if ((z.atk -= dt) <= 0 && dy > -1 && dy < (z.boss || z.type === 'brute' ? 3.5 : 2.2)) { // bosses and brutes reach higher
      z.atk = z.atkRate; sfx('zAttack', { at: z.g.position, far: 30, rate: z.type === 'brute' || z.type === 'boss' ? .7 : 1 }); zHurtT(z, z.dmg);
    }
    z.flash -= dt;
    const e = z.flash > 0 ? 0x880000 : z.burn > 0 ? (Math.sin(performance.now() * .03 + i) > 0 ? 0x993300 : 0x441100) : z.glow;
    z.mats.forEach(m => m.emissive.setHex(e));
    if (z.tankMat && z.flash <= 0) z.tankMat.emissive.setHex(Math.sin(performance.now() * .008) > 0 ? 0x771100 : 0);
  }

  MAP.tick?.(dt);

  const now = performance.now();
  for (const p of pads) {
    if (!p.item) { if ((p.t -= dt) <= 0) spawnPickup(p); continue; }
    p.item.rotation.y += dt * 2; p.item.position.y = p.y + .6 + Math.sin(now * .003 + p.x) * .1;
    if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1 && P.pos.y < p.y + 1.5 && !down) {
      if (net.pvp) net.pick(p); // online the server decides
      else if (usePickup(p.type)) { clearPad(p); p.t = RESPAWN + Math.random() * 10; }
    }
  }

  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i]; b.t += dt;
    b.m.scale.setScalar(.5 + b.t * 12 * b.R / BLAST); b.m.material.opacity = Math.max(0, .9 * (1 - b.t / .3));
    if (b.t > .3) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); booms.splice(i, 1); }
  }

  // rockets
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.life -= dt; rocketFly(r, dt);
    const step = r.spd * dt;
    ray2.set(r.m.position, r.dir); ray2.far = step;
    const hit = ray2.intersectObjects(targetsFor(r.by, ray2), false)[0];
    const onYou = !r.ghost && r.by && rayHitsYou(ray2.ray, step) < (hit ? hit.distance : Infinity);
    if (hit || onYou || r.life <= 0) {
      scene.remove(r.m); rockets.splice(i, 1);
      if (r.ghost) continue; // the server places other players' blasts
      const at = onYou ? youHitP.clone() : hit ? hit.point.clone() : r.m.position.clone();
      if (r.meteor) { net.boom(r.id, at, r.by); callMeteor(at, r.by, r.dmg, r.g, r.id, false, r.dir); continue; } // the beacon: the meteor comes later
      if (r.sleigh) { net.boom(r.id, at, r.by); callSleigh(at, r.by, r.dmg, r.g, r.id, false, r.dir); continue; } // or the sleigh
      const fn = r.cluster && (hit?.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : r.dir.clone().negate()).toArray().map(v => Math.round(v * 100) / 100), seed = Math.random() * 65536 | 0; // a cluster shell's bomblets fly out from what it hit
      net.boom(r.id, at, r.by, fn && { s: seed, n: fn });
      // rocket self damage
      blast(at, boomR(r), r.dmg, r.by ? r.dmg : ROCKET_SELF, null, r.by, r.g, r.id);
      if (r.globe) snowCloud(at, r.by, r.dmg, r.g, r.id, false); // its blizzard stays a while
      if (fn) clusterBurst(at, new THREE.Vector3(...fn).normalize(), seed, r.by, false, r.id, r.g, r.dmg);
      continue;
    }
    r.m.position.addScaledVector(r.dir, step);
    if (r.gust) r.m.rotateZ(dt * 18);
    if (r.lob) r.m.rotateX(dt * 6); else if (r.seek) r.m.lookAt(tmp.copy(r.m.position).add(r.dir));
    if ((r.smoke -= dt) <= 0) { r.smoke = .03; if (r.cluster) fxBit(CLUSTER_BITS[Math.random() * CLUSTER_N | 0], scene, r.m.position, .08, new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5), .4, 3); else burst(r.m.position, r.gust ? 0xe8f7ff : r.globe ? 0xeaf6ff : r.lob ? 0x6a6a6a : r.seek ? 0xd8dde4 : r.meteor ? 0xff8a3a : 0x888888, 1); } // a firework sparkles
  }

  updateFlares(dt); updateGrenades(dt); mythTick(dt); updateBoomers(dt); beamTick(dt); arcTick(dt); tracerTick(dt); lanceTick(dt); globTick(dt); patchTick(dt); seasonGunTick(dt); bombletTick(dt); meteorTick(dt);

  for (let i = flames.length - 1; i >= 0; i--) {
    const f = flames[i]; f.life -= dt;
    f.m.position.addScaledVector(f.v, dt); f.v.y += 2 * dt;
    f.m.scale.setScalar(f.rise ? f.rise * Math.min(1, 1.6 * f.life / f.life0) : 1 + ((f.life0 ?? .45) - f.life) * 7); if (f.mats) f.m.material = flameAge(f); // rise: a little flame off a burning floor, dying as it goes up
    if (f.life <= 0) { scene.remove(f.m); flames.splice(i, 1); }
  }

  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt; p.v.y -= 15 * dt; p.p.addScaledVector(p.v, dt);
    if (p.life <= 0 || p.p.y < 0) { parts[i] = parts[parts.length - 1]; parts.pop(); }
  }
  partsDraw();
}

const lanA = { x: 0, z: 0 }, lanV = { x: 0, z: 0 }; // the Void Lantern's swing
const SWAP_FP = { drop: .5, tip: .9 }; // a gun put away tips forward and sinks, this far at least
// how far the gun on screen has to sink to be out of sight once it's tipped right forward, as it is this frame on this view: one gun must never turn into the next where you can see it
const _sdM = new THREE.Matrix4(), _sdV = new THREE.Vector3();
function swapDrop() {
  const rx = vm.rotation.x, t = Math.tan(fovBase * Math.PI / 360); let d = SWAP_FP.drop;
  vm.rotation.x = rx - SWAP_FP.tip; vm.updateMatrixWorld(true); _sdM.copy(camera.matrixWorld).invert();
  vm.traverse(o => {
    if (!o.isMesh || !o.geometry) return; for (let v = o; v && v !== vm; v = v.parent) if (!v.visible) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
    for (let k = 0; k < 8; k++) { _sdV.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(_sdM); if (_sdV.z < 0) d = Math.max(d, _sdV.y - _sdV.z * t + .04); } // each corner below the bottom edge at its own depth
  });
  vm.rotation.x = rx; vm.updateMatrixWorld(true); return d;
}
const clock = new THREE.Clock();
// the lobby fades up once it's drawn, its map with it, and its buttons slide in
let bootFrames = 0;
function bootDone() {
  if (bootFrames < 0 || ++bootFrames < 3 || showWait()) return;
  bootFrames = -1; cgLoaded(); funnelBoot(); // loaded: tell CrazyGames
  document.body.classList.replace('boot', 'booting');
  setTimeout(() => { document.body.classList.remove('booting'); soundsLater(); }, 1000); // the rest of the sounds once the buttons are in
}
// FPS counter
let fpsN = 0, fpsT = 0;
function fpsTick(raw) {
  if (!gfx.fps) return;
  fpsN++; fpsT += raw;
  if (fpsT >= .5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = fpsT = 0; }
}
// graphics turn themselves down while the game runs slow: a quality step, then resolution; a step that doesn't help is undone and it stops
const autoG = { wait: 6, t: 0, n: 0, prev: 0, undo: null };
function autoGfx(raw, playing) {
  if (!gfx.auto || !playing || document.hidden || raw > .25) return;
  if ((autoG.wait -= raw) > 0) return;
  autoG.t += raw; autoG.n++;
  if (autoG.t < 5) return;
  const fps = autoG.n / autoG.t; autoG.t = autoG.n = 0;
  if (autoG.undo) {
    const was = autoG.undo; autoG.undo = null;
    if (fps < autoG.prev * 1.1) { Object.assign(gfx, was, { auto: false }); saveGfx(); applyGfx(); renderGfx(); return; } // not the graphics
  }
  if (fps >= 45) return;
  const was = { q: gfx.q, res: gfx.res };
  if (gfx.q !== 'low') gfx.q = gfx.q === 'high' ? 'medium' : 'low';
  else if (gfx.res > .8) gfx.res = .8;
  else if (gfx.res > .65) gfx.res = .65;
  else { gfx.auto = false; saveGfx(); return; }
  autoG.undo = was; autoG.prev = fps; autoG.wait = 2;
  saveGfx(); applyGfx(); renderGfx();
  netToast(gfx.q !== was.q ? `Graphics turned down to ${gfx.q.toUpperCase()} to keep things smooth` : 'Resolution turned down to keep things smooth');
}
// ?perf=1 keeps a line a second of where the frames went, to copy out of the pause menu
const perfLog = /[?&]perf=1\b/.test(location.search) ? { rows: [], key: '', at: performance.now(), n: 0, t: 0, worst: 0, js: 0, up: 0, steps: 0, draw: 0, glow: 0, x: 0 } : null;
function perfSpin() { let x = 0; const a = performance.now(); for (let i = 0; i < 3e5; i++) x += Math.sqrt(i); perfLog.x = x; return performance.now() - a; } // the same sum each time: how fast the processor is going
function perfTick(raw, steps, t0, tU, tR, calls) {
  const L = perfLog, now = performance.now(), key = `${mode} ${mapId} ${gfx.q} ${gfx.res} ${net.on ? net.host ? 'host' : 'online' : 'offline'}`;
  if (key !== L.key) L.rows.push('# ' + (L.key = key));
  L.n++; L.t += raw; L.worst = Math.max(L.worst, raw); L.js += now - t0; L.up += tU - t0; L.steps += steps; L.draw += tR - tU; L.glow += now - tR;
  if (L.t < 1) return;
  const f = v => (v / L.n).toFixed(1), up = zombies.filter(z => !z.dead);
  L.rows.push([Math.round((now - L.at) / 1000), Math.round(L.n / L.t), Math.round(L.worst * 1000), f(L.js), f(L.up), (L.steps / L.n).toFixed(2), f(L.draw), f(L.glow), perfSpin().toFixed(1), calls, up.length, up.filter(z => z.g.position.distanceTo(P.pos) < 15).length, renderer.info.programs.length, Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576)].join(' '));
  if (L.rows.length > 1500) L.rows.splice(0, 300);
  L.n = L.t = L.worst = L.js = L.up = L.steps = L.draw = L.glow = 0;
}
function perfText() {
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), sz = renderer.getDrawingBufferSize(new THREE.Vector2());
  return [`Blockslingers ${GAME_V} | ${navigator.userAgent}`, `${navigator.hardwareConcurrency} cores | ${navigator.deviceMemory || '?'} GB | ${gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)} | drawn ${sz.x}x${sz.y} on a ${screen.width}x${screen.height} screen at ${devicePixelRatio}`,
    'second fps worst-frame-ms | ms a frame: all-js update steps draw glow | cpu-test-ms draw-calls fighters near shaders heap-MB', ...perfLog.rows].join('\n');
}
if (perfLog) {
  const b = document.createElement('button'); b.textContent = 'COPY PERF LOG'; $('menuBtns').appendChild(b);
  b.addEventListener('click', e => {
    e.stopPropagation(); const text = perfText();
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).catch(() => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }).then(() => netToast('Perf log copied'));
  });
}
let subStep = 0; // which step of a slow frame this is: what's worked out once a frame is kept for the rest
(function loop() {
  requestAnimationFrame(loop);
  const pT = perfLog && performance.now();
  // split slow frames into steps
  const raw = clock.getDelta(), dt = Math.min(raw, .05), steps = Math.min(3, Math.ceil(Math.min(raw, .15) / .05 - .001)) || 1;
  const sdt = Math.min(raw, .15) / steps;
  fpsTick(raw);
  drownTick(dt); musicTick();
  dropTick(dt); // dropped mags
  starTick(dt); boltTick(dt); kfxFrame(dt); secretTick(dt); SHINE_T.value = performance.now() / 1000;
  if (inLobby) { $('rl').style.display = 'none'; cgPlay(false); soundTick(dt, false); updateLobby(dt); trailTick(dt); lobbyDraw(dt); bootDone(); return; }
  bootDone();
  // zombie waves pause in the menu, matches and co-op don't
  const isLive = () => !dead && !matchOver && (net.coop || !shopOpen && (pvp() || locked));
  const live = isLive();
  cgPlay(live && locked && !inLobby); // tell CrazyGames you're playing
  if (live && locked && !inLobby) funnelPlay(raw);
  autoGfx(raw, live && locked);
  if (live) for (let k = 0; k < steps && (k === 0 || isLive()); k++) { subStep = k; update(sdt); }
  subStep = 0;
  const pU = perfLog && performance.now();
  const sitOut = net.coop && (!net.alive || P.downed || P.waiting); // co-op: joining, down or waiting, so the gun isn't updating
  if ((dead || respawnT > 0 || matchOver || inLobby || sitOut) && $('rl').style.display !== 'none') $('rl').style.display = 'none'; // reload ring only while playing
  else if (mode === 'zombies' && dead && !matchOver && (deadT += dt) >= DEAD_T) zombiesOver(); // zombie waves game over
  soundTick(dt, live && respawnT <= 0 && !sitOut); // nothing keeps whirring while you're down
  // smooth ledge climbing
  const lagged = zombies.filter(z => z.g.position.lag), realY = lagged.map(z => z.g.position.y);
  for (const z of lagged) z.g.position.y -= z.g.position.lag;
  trailTick(dt); // where the blades are drawn
  shadowTick(dt, camera); renderer.render(scene, camera);
  const pR = perfLog && performance.now(), pC = perfLog && renderer.info.render.calls;
  outlineRender(camera); // red enemy outline
  lagged.forEach((z, k) => z.g.position.y = realY[k]);
  if (perfLog && live) perfTick(raw, steps, pT, pU, pR, pC);
})();
