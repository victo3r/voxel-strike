# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Blockslingers (called Voxel Strike until Alpha 13.1, which is still the name of the repos, the save keys and the server) is a browser FPS (three.js 0.160, plain JavaScript, no build step) served from `main` by Cloudflare Pages at
https://blockslingers.com/ (project `blockslingers`, on the user's Cloudflare account). The old GitHub Pages copy at https://victo3r.github.io/voxel-strike/
builds from `main` too and shows the move popup (`js/moved.js`); it stays up while school filters still block the new domain as newly registered (look again in January 2027). Its server (accounts, cloud saves, friends, online rooms) is a separate repo at
`../voxel-strike-server` (Cloudflare Worker + Durable Objects + D1 at sync.gemforge.org); its README has the server commands.

## Running and testing

- Serve the folder and open it: `python -m http.server 8010 --bind 127.0.0.1`, then http://127.0.0.1:8010/?dev=1.
  **Never use port 8000** (another service on this PC owns it) and never kill processes by port; stop stray
  `http.server`/`wrangler`/`workerd` processes by command line.
- `?all=1` on 127.0.0.1/localhost uses a separate dev profile with everything owned (max level, coins, keys, every gun and its skins, armor,
  boots and hat, topped up each load); it never signs in or syncs. The tests don't use it.
- `?walk=<map>` on 127.0.0.1/localhost: PLAY drops you on that map alone (no bots, no clock) to look around; the only way to see a
  duel map without a rival.
- `?season=xmas26` (or `none`) on 127.0.0.1/localhost picks the season whatever the date, and `?day=6` the day of it for its presents;
  every test's URL carries `season=none` unless the season is what it tests.
- `?perf=1` (any address) keeps a line a second of where a match's frames went (fps, script, updates, draw, glow, a fixed sum that shows the
  processor slowing); COPY PERF LOG at the end of the pause menu copies it, for a player to send from a slow computer.
- `?dev=1` (or a localhost page) points online play at `ws://127.0.0.1:8787`; `?srv=http://host:port` points saves, friends and
  play at another server (the tests use `?srv=http://127.0.0.1:9` to force offline).
- All tests live in `../voxel-strike-server/test/` and drive this game through headless Playwright (`playwright-core`, Chromium
  under `%LOCALAPPDATA%/ms-playwright`), drawing on the graphics card (`test/gl.mjs`; `GL=soft` draws in software). They share the
  user's PC: run one at a time, at below-normal priority. Offline checks need only the 8010 server: `node test/zombies.mjs`, `recoil.mjs`,
  `maps.mjs`, `gear.mjs`, `sets.mjs`, `bots.mjs`, `picker.mjs`, `anim.mjs`, `armory.mjs`, `lowfps.mjs`, `daily.mjs`, `chests.mjs`, `trial.mjs` (the weapon of the week), `trio.mjs` (the Moonbeam's bounces, the Bombard's lob, the Peregrine's homing), `seven.mjs` (Alpha 17's seven: the Longbow's draw, the Juggernaut's spin-up, the scythe's sweep, the Boomerang's way out and back, the Meteor Caller's strike), `xmas.mjs` (the Christmas six: a pistol in each hand, the Snow Globe's blizzard, the Special Delivery's row, and the server's rules for them), `season.mjs` (seasons: no season, then December's map rotation, challenges, presents, chests, the Elf set, snow on the other maps and the save check's rules), `killfx.mjs` (kill effects: the KILL FX tab, chests, whose effect shows), `cards.mjs` (player cards and avatars: the card in your lobby, its kit, the avatar picker, prizes and chests bringing avatars), `gunskins.mjs` (gun skins: what each rarity earns, counting, wearing, others' guns, the server passing them on), `killgun.mjs` (a kill counts for the gun that made it, not the one you've swapped to since, in the skins, missions, event and season, and in the server's per-gun count), `range.mjs` (the target range: dummies, flying ones, the target size control, the gun rack, nothing paid), `lobbies.mjs` (the lobbies: the showcase's maps and bots behind you, its camera upright with you at one speed with nothing in front of you, on a desktop or an upright phone, the forest, the picker, looking at and buying the ones you buy, winning the golden chest ones, every world 16 pixels to the metre with two lamps, nothing leaked or paid), `sky.mjs`, `grass.mjs` (no tall grass hangs over a drop on any map), `draws.mjs` (a frame stays cheap to draw: draw calls for a full match on every map, how many lamps are lit, the glow's share of the screen), `roofs.mjs`, `cove.mjs`, `graveyard.mjs`, `farm.mjs`, `mobile.mjs`, `clicks.mjs`, `lance.mjs`, `wands.mjs`, `knockoff.mjs`, `outlines.mjs`, `first.mjs`, `missions.mjs`, `wildsets.mjs`, `secrets.mjs`, `events.mjs`, `keyboards.mjs`, `mouse.mjs` (every bit the mouse moves turns you; only lone glitch jumps are dropped), `arsenal.mjs`, `skins.mjs`, `sides.mjs`, `mythics.mjs`, `crystal.mjs`, `titanium.mjs`, `welcome.mjs`, `treasure.mjs`, `achievements.mjs`, `levelup.mjs`, `views.mjs` (first and third person show the same moves), `hits.mjs` (what flies off a hit, by gun), `weaponfx.mjs` (swing trails and lit cores), `flying.mjs` (the server's flying check against the real movement on every map), `crazy.mjs` and `boost.mjs` (both use the CrazyGames SDK in its local mode, so they need the internet); `node test/rejoin.mjs` checks that coming back to an online match
  keeps your score, `node test/band.mjs` checks the level bands for matchmaking and `node test/audit.mjs` checks the save check's rules, `node test/duelrules.mjs` a duel's rules and pay and `node test/cheats.mjs` probes the anti-cheat from an attacker's side (forged saves and movement through audit.js/fly.js: the protections must stay PASS, the open holes it knows about print as NOTE) (all run the server's code directly, no servers or browser); `node test/measure-bots.mjs ladder` measures bot hit rates per
  skill level. Online checks (`test/sim.mjs`, `test/e2e.mjs`, `test/cgauth.mjs` for CrazyGames sign-in and rooms, `test/stats.mjs` for the stats rows, `test/boards.mjs` for the boards and player cards, `test/zboard.mjs` for the zombie board, `test/prizes.mjs` for the weekly prizes, `test/coop.mjs` for co-op zombie waves, `test/coopback.mjs` for coming back to a co-op run after a reload, `test/duel.mjs` for duels, `test/saves.mjs` for the save check, `test/hostback.mjs` for a host coming back to its bots) also need the local dev server described in the server README; run
  them one after the other (they share rooms). Zombie waves pauses without pointer lock, so headless tests set `locked = true`.
- `node ../voxel-strike-server/scripts/check-tables.mjs` must pass after changing any number the server also uses (weapon stats,
  match rules, rewards, armor, gear, jumps and launches, map sizes/pads, zombie wave sizes and timing): the server keeps its own copy in `tables.js`.
  After changing a price, an unlock level or a reward (level-ups, achievements, daily gifts, event prizes, chest loot), run
  `node ../voxel-strike-server/scripts/make-prices.mjs` too (the save check's `prices.js`); after changing a map or the collision code,
  `node ../voxel-strike-server/scripts/make-heights.mjs` (the flying check's `heights.js`, where you can stand) and
  `node ../voxel-strike-server/scripts/make-cover.mjs` (the line-of-sight check's `cover.js`, what stops bullets); both need the 8010 server.

## Shipping

- Updates are named Alpha N: a new whole number for one that adds real content, N.1, N.2 for small ones (fixes, a visual
  change). Alpha 10 was v208, the last of the old numbers. The name is also the cache key: set `const GAME_V = 'alpha-N'` and the
  `style.css?v=alpha-N` query in `index.html` on every update. Commit messages end with "Alpha N". Pushing `main` deploys the game (both sites).
- Server changes need `npx wrangler deploy` in the server repo (Node 26 here; `npx wrangler` runs the repo's own wrangler 4); the user
  runs production deploys themselves.

## Architecture

- **One global scope.** `index.html` loads every file in `js/` as a classic script in a fixed order (the `FILES` list). Files share
  top-level `const`/`let`/`function` declarations directly, so order matters and there are no imports. three.js (r160, kept in `lib/`) is
  loaded as a module and exposed as `window.THREE`.
- **Everything that fights is in `zombies`** (`js/modes/zombies.js`): zombies, offline bots (`type: 'bot'`) and other online
  players (`remote: true`, `pid`). Your bullets, knife, fire and rockets hit them through the same paths (`hurtZombie`,
  `hurtPlayer`, `blast`, `applyBurn`). A zombie's numbers are in `ZTYPES` there; its body is a pixel model in `js/zmodels.js` (`ZMODELS`: joints and boxes at 16 pixels to the metre, faces drawn as rows of letters), a shape of its own for each kind.
- **Modes.** `mode` is `'zombies'` or a bot/PvP mode; `pvp()` tells them apart. `js/modes/deathmatch.js` runs every non-zombie
  match offline (rules in `RULES`, the bot AI in `updateBot`, bot skill levels in `SKILLS`, rewards) and `setupMode()` sets up
  whichever mode was picked; the target range (`'range'`, `js/range.js`) is an offline sandbox with dummies (standing, running, flying under drones, at a size you set) and every gun; `restart()` (input.js) resets the world. The frame loop is in `js/main.js`.
- **Online** (`js/net.js`): the client owns its movement and detects hits locally, then claims them; the server validates and
  owns health, scores, clock, respawns and pickup pads. One player's client (the host) runs the room's bots with the offline AI
  and streams them. Protocol and server rules are in the server repo's `docs/` (spec-v2.md, spec-b.md, spec-c.md, spec-friends.md).
- **Co-op zombie waves** (`js/coop.js`, spec-coop.md): `mode` stays `'zombies'`; `net.coop` / `net.pvp` say which kind of room you're
  in (`net.on` is just "in a room"). The host's client runs the zombies, everyone else draws mirrors (`z.mirror`) and sends hits to it;
  zombies chase `ZT` (the nearest player who's up), never `P.pos` directly.
- **Duels** (`js/duel.js`, spec-duel.md): `mode` `'duel'`, always online, two real people on the duel maps (`DUEL_MAPS`, the ghost town
  first). The server runs the standoff (`wait`, `count`, `play`), the win (10 kills two ahead, or the most at 4 minutes, and a tie plays
  on to the next kill) and the pay; the client draws the standoff (`standoff`, both of them on the map's marks, the camera over your shoulder)
  and then plays an ordinary match. A duel never falls back to bots. The mode's own words and look stay plain (FIGHT!, crossed swords);
  a map brings its theme (`MAP.duel.go` start sound, `onGo`, `puff` colour), as the ghost town does with its bell and dust and the temple courtyard with its gong. Matchmaking keeps you on your map; after 20 s alone in the standoff, the one who has waited longer is moved (with a toast) to someone waiting on another duel map (`duelElse`).
- **Stats** are counted by the server only (room.js `saveStats`): signed-in players in public online rooms, into D1 `stats`,
  `stats_week` and `stats_guns`; `GET /stats/<id>` (a player card) and `GET /boards`
  (weekly / all-time top 50 by XP, wins or kills) read them; `js/boards.js` shows them (TOP in the lobby, clickable names). A card opened in the lobby shows the player standing in their own lobby beside it (`cardLive`, `heroGuest`), with their loadout and wear; avatars (`js/avatars.js`: a head in a frame on a background, earned by level, weekly places or season chests) show on cards and board rows. The daily reward (`js/daily.js`; a new player's first seven are the welcome week, each after a game that day), daily missions (`js/missions.js`), weekly events (`js/events.js`) and achievements (`js/achievements.js`: one-time goals claimed in the lobby for XP and more) are client-side, in `prof.daily`, `prof.missions`, `prof.event` and `prof.ach`.
- **Account** (`js/profile.js`, synced by `js/cloud.js`): level, coins, owned guns and stars, loadout, armor, boots and hats in
  `prof`, saved to localStorage and to the server when signed in. The server checks each save against its last copy (`audit.js`
  there: XP and worth may only grow by what the server saw earned, written to its ledger as matches, waves and prizes pay, plus
  rewards it can price and a daily allowance for offline play) and the game goes back to the server's copy when one is refused.
  So anything new that pays XP or coins online has to pay the ledger too, before the save that holds it. At the top level XP makes titanium bars instead (`prof.bars`, one per `BAR_XP`),
  which craft the pieces that have `bars`. Zombie-wave shop coins are separate from account coins.
- **Screen sums.** Anything placed on screen uses `scr` (core.js: the 3D view's own size), never `innerWidth`/`innerHeight`, and a zoomed menu's rect comes from `zRect(el)` (phone menus are zoomed, and Safari before 26 measured them unzoomed); iPhone browsers disagree with both.
- **Seasons** (`js/season.js`, the page and presents in `js/seasonpage.js`, what the month's guns do in `js/seasonguns.js`): a season is a
  UTC month in `SEASONS` (the server's copy in `tables.js`), read live through `seasonNow()`. It can swap maps in the rotation (`seasonMap`),
  bring guns that are earned on the season page with three challenges each and never sold (`season` on their `BASE` row; their `unlock` only
  says how strong they are and is never needed), a present a day, its own chest loot (`seasonLoot` in chests.js) and snow and lights on every
  map that isn't a winter one (`winterMap` in `js/maps/kit.js`, a look only: it must never add a solid). The server refuses a season thing
  newly owned outside its month; `wrangler dev --var TEST_SEASON:all` (or an id, or `none`) picks the month for the local server.
- **Maps** (`js/maps/*.js`) register with `startMap`, build meshes plus collision `solids` (`addBlock`/`addSlab`/`addSolid` in
  `world.js`) and `cover` (what stops bullets). Decorative detail goes through `detail()` so the low graphics setting can hide it. The first time a map is shown `bakeMap` welds everything still into one piece for each material, so anything that moves has to be marked `live()`; lower graphics light only the nearest of a map's point lights (`lampTick`). A texture's speckle comes from `noise` (core.js); a big ground's picture from `groundTex` (grass, earth or sand, 64 pixels to four metres); anything tiled by the world is given sixteen takes of its tile (`texVar`, through `alignUV`), so a texture whose offset is animated opts out; a crate's picture fits each of its faces (`fit` on its material). Tall grass goes through `grassTufts`; `trimGrass` then shrinks or drops any tuft that would hang over a drop.
- **Nothing round is smooth.** Tubes, balls, cones, rings and discs come from core.js's pixel builders (`pxCyl`, `pxSphere`, `pxCone`, `pxTorus`, `pxDisc`, `pxFlatRing`, `pxBand`), which take three's own arguments; never use three's round geometries for anything you can see the edge of (sky domes aside).
- **Sky and shadows.** Suns, moons and the Earth are turning blocks (`skyCube`), and every sky piece goes through `skyBack` (core.js), which draws it
  before everything so nothing in the sky pokes in front of scenery. On high graphics the map's sun casts shadows from one still box round the map
  (`fitShadow` in world.js) and the lobby's key light round your platform; they're drawn once a frame by `shadowTick` / `lobbyShadow`
  (`renderer.shadowMap.autoUpdate` is off), so anything else that renders with shadows has to ask for them.
- **Voxel models.** Guns (`GUN_MODELS` in weapons.js), armor, boots and hats are pixel boxes turned into geometry by `voxelGeos`,
  which also draws the black outline (a part 1 or 2 pixels across is all outline: paint small trim flush into a bigger face, or make it `glow` or `bare`). A colour made with `glass()` is see-through and shows what stands inside it (the Snow Globe). A model's moving parts are `sub()` groups (`spin`, `round`, `mag`). Pictures of guns, armor, boots,
  hats and skins in the UI are 3D renders of the same models (`modelPic` in core.js).
- **Guns that grow.** A gun with `grow` (the Crystal Companion, from golden chests only) takes its numbers (`statsAt(i, stars, lv)`) and its model's
  crystals (`growStage`, the fourth argument of `makeGun`) from its owner's level: yours by default, a bot's or another player's from their
  record (`rec.lv`, sent in the gear online). The server does the same sums in `tables.js`.
- **One set of moves for every view.** Kicks, melee swings, blade inspects (the aim key on a melee weapon), wand flicks and reloads come from `heldAnim` in `js/held.js`, which first person,
  bots/other players and the lobby character all apply; a new animation goes there, never into one view (`test/views.mjs` checks).
- **Baked hold poses (gotcha).** How bots and the armory character hold each gun is solved once and baked into `HOLD_BAKED` in
  `js/hold.js`, keyed by each `GUN_MODELS` entry's source length. Editing a gun model invalidates its pose and every player's
  browser re-solves it (seconds of stutter). Re-bake with `node ../voxel-strike-server/scripts/bake-holds.mjs` (8010 server
  running); `test/anim.mjs` fails while any pose is stale.
- **Lobbies** (`js/lobbies.js`, the bought and won ones' worlds in `js/lobbyscenes.js`): `LOBBIES` lists them, `prof.lobby` is your pick and each
  has its own world in `lobbyScene` (`LOBBY_MAKE`, made the first time it's shown). Some are bought (`price`, `unlock`) and some only come from golden chests
  (`chest`), owned in `prof.lobbies` (the server's save check prices them, so make-prices.mjs runs after changing one); any is shown behind you while you look at it. The showcase
  (the default) draws a real map behind you with offline bots fighting on it, a map per lobby song (`showGo`, `showTick`); anything that
  touches the world runs in `showCtx`, which makes it a silent dm you're out of, so nothing there pays or counts. It's seen through the
  lobby camera's own lens and tilt, turned and carried round the map at one speed (`showRig`, `showCamTick`), drawn to the screen as a
  match is and copied (never a render target: see-through effects blend differently there), and the lobby's lights take the map's.
  Lobby models are pixel boxes at 16 pixels to the metre (`pxBoxes`); a lantern is `lobLantern`, a fire `lobFlame` on `lobCamp`.
- **Gun skins** (`js/gunskins.js`): every gun that isn't common earns skins with itself (kills, headshots or doubles, streaks, wins: `prof.gs`), worn for everyone to see (`prof.gskin`, sent in the gear): its own themed one (a `GUN_ALT` row, which every new non-common gun needs), then shiny for epics up, silver and gold for legendaries up, crystal for mythics. A skin repaints the model's colours as it's built (`skinPaint`), so models need no art for them. In its own skin a gun's beams, bolts and sparks take the skin's colours too (`shotCol`, `altBy`). Materials built by one `onBeforeCompile` function each need their own `customProgramCacheKey`, or three gives them all the first one's shader.
- **Projectiles** look the same everywhere: `shotMesh(w)` (combat.js) builds what a gun throws for a match and for the armory character alike.
- **Weapon effects** (`js/weaponfx.js`): every melee weapon has a swing trail in `TRAILS` (medium and high graphics only; each view
  calls `bladeTrail`, `trailTick` draws them once a frame), and glowing parts listed in `CORE_FX` (weapons.js) light up when a gun fires.

- **CrazyGames** (`js/crazy.js`, loaded before everything else): their SDK loads only on their domains or with `?cg=1`, and every
  `cg*` call is a no-op elsewhere. It reports loading and gameplay start/stop, follows their mute and chat settings, asks for a
  midgame ad on results screens, mirrors progress keys (`CG_KEYS`) into their Data module, and replaces our own sign-in: a CrazyGames player is signed in to our server
  with their account (`cgSignIn` in cloud.js, `POST /auth/cg`), named by their CrazyGames username, and online rooms are reported to their
  site so friends can join and invite links work (`cgRoom` / `fromInvite` in net.js).

## Conventions

- Comments are short and human: a one-line label like "weapon stats" or a brief why, never multi-line explanations or
  field legends (the code is public and CrazyGames reviewers may read it). Skip comments that restate the code. Details that
  are easy to break go in `../voxel-strike-server/docs/game-notes.md` (private); read it before changing a system and keep it
  up to date.
- Browser-default UI (scroll bars and the like) should be styled to match the game's UI.
- Text is in Blocky, the game's own pixel font (`font/blocky.ttf`): write `Blocky,monospace`, never plain `monospace`, in CSS and canvas fonts alike. Its letters
  are drawings in `../voxel-strike-server/scripts/make-font.mjs`, which writes the file; change the `?v=` on the font's two addresses (style.css, index.html) when it changes.
