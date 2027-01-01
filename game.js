// Rules, controls, opponent brain, camera and screens. The fight runs at a fixed 60 steps a second.
const ROSTER = [
  { id: 'ronin', iris: '#c98a30', name: 'Ronin', style: 'Masterless swordsman. One clean cut.', weapon: 'katana', wname: 'Katana', skin: '#a8755a', hair: '#17100c', glove: '#1a1a1c', m: 1.14, w: 1.06, waist: 1.06, cut: .95, neck: 1.12, paint: 0, scale: 1.0, spd: 1.03, pow: 1.038, hp: 101 },
  { id: 'voss', iris: '#6a8aa0', name: 'Kade Voss', style: 'Bounty hunter. Drags you in on a chain.', weapon: 'chain', wname: 'Hook and chain', hair: '#2a1a10', glove: '#1b1a19', m: 1.1, w: 1.04, cut: 1.2, neck: 1.02, paint: 0, scale: 1, spd: 1, pow: 1.18, hp: 106 },
  { id: 'okoro', iris: '#8a5422', name: 'Tunde Okoro', style: 'Spear guard of the old kings. Longest reach.', weapon: 'spear', wname: 'War spear', hair: '#0c0807', glove: '#3a2413', m: 1.08, w: 1.03, cut: 1.3, neck: 1.04, leg: 1.02, tattoo: 4, paint: 0, scale: 1.03, spd: 1.08, pow: 1.135, hp: 99 },
  { id: 'sol', name: 'Mara Sol', style: 'Assassin. Twin sickles, never where you look.', weapon: 'kama', wname: 'Twin kama', hair: '#1a0f0a', glove: '#241a19', fem: 1, m: .84, w: .87, waist: .88, arm: .8, leg: .97, cut: .9, neck: .8, cap: .8, paint: 0, iris: '#e08a24', scale: .955, spd: 1.2, pow: 1.275, hp: 104 },
  { id: 'dolan', iris: '#9aa8a4', name: 'Grim Dolan', style: 'Blacksmith. Slow, and hits like an anvil.', weapon: 'hammer', wname: 'Forge hammer', beardCol: '#c2622a', hair: '#5a2c15', glove: '#2b1c12', m: 1.24, w: 1.12, waist: 1.08, cut: 1, neck: 1.2, tattoo: 5, paint: 0, scale: 1.06, spd: .88, pow: .862, hp: 102 },
  { id: 'yrsa', name: 'Yrsa', style: 'Raider from the frozen north. Stops you cold.', weapon: 'axe', wname: 'Ice spear', skin: '#c08e76', hair: '#d9d3c4', glove: '#2a3038', fem: 1, m: 1.0, w: .95, cut: 1, neck: .9, cap: .5, paint: 0, iris: '#6cc4ff', top: '#1d2730', scale: 1.02, spd: .96, pow: 1.105, hp: 107 },
  { id: 'smelter', name: 'The Smelter', style: 'What the furnace gave back.', weapon: 'slag', wname: 'Slag blade', hidden: 1, hair: '#0a0706', glove: '#1b1613', m: 1.27, w: 1.14, waist: 1.04, cut: 1.25, neck: 1.2, paint: 0, eyeGlow: '#ff7a1a', scale: 1.1, spd: .94, pow: 0.825, hp: 109 },
  { id: 'knell', name: 'Tobias Knell', style: 'Bell-ringer. He counts for everybody.', weapon: 'hammer', wname: 'Bell hammer', cost: 2500, pitch: .7, hair: '#0a0706', glove: '#241a14', m: 1.2, w: 1.1, waist: 1.04, cut: 1, neck: 1.1, paint: 0, scale: 1.1, spd: .86, pow: .84, hp: 108 },
  { id: 'nine', name: 'Nine', style: 'Porcelain. The ninth try at somebody.', weapon: 'katana', wname: 'Mended sword', cost: 3500, pitch: 1.12, hair: '#b8602a', glove: '#efe9de', skin: '#e6ddd0', dye: .8, flesh: 'ash', fleshGlow: '#ffa82a', fleshPower: .7, top: '#25325a', fem: 1, m: .8, w: .86, waist: .86, arm: .78, leg: .95, cut: .7, neck: .78, cap: .8, paint: 0, eyeGlow: '#ffb040', scale: .94, spd: 1.16, pow: 1.1, hp: 100 },
  { id: 'foreman', name: 'The Foreman', style: 'Runs the floor. Never goes home.', weapon: 'chain', wname: 'Crane hook', cost: 6000, pitch: .82, beardCol: '#c2622a', hair: '#5a2c15', glove: '#3a2415', m: 1.16, w: 1.06, waist: 1.06, cut: .9, neck: 1.12, paint: 0, scale: 1.05, spd: .98, pow: 1.1, hp: 106 },
];
const isOpen = o => o.hidden ? !!store.get('boss', 0) : !o.cost || !!store.get('hired', {})[o.id]; // fighters you have to earn
const dressed = (o, look) => look ? { ...o, tattoo: 0, paint: 0, altCol: 0, eyeGlow: null, top: null, ...look.o, look } : o; // an outfit can change the wearer too, never how they fight
const headLoads = {}, script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error(src)); document.head.append(e); });
const loadHead = id => headLoads[id] ||= Promise.all([HEADS[SRC[id] || id] || script('heads/' + (SRC[id] || id) + '.js'), BODIES[SRC[id] || id] || script('bodies/' + (SRC[id] || id) + '.js'), !ARTWEAR[id] || ART[id] || script('art/' + id + '.js')]).then(() => { const o = ROSTER.find(o => o.id === id); if (SRC[id]) { HEADS[id] = HEADS[SRC[id]]; BODIES[id] = BODIES[SRC[id]]; } o.skin ||= HEADS[id].skin; const all = texOf(id); return Promise.all(all.map(t => new Promise(ok => { const w = () => t.image?.complete ? ok() : setTimeout(w, 20); w(); }).then(() => t.image.decode?.().catch(() => { })))); }).catch(e => { delete headLoads[id]; throw e; });
const texOf = id => [...Object.keys(HEADS[id].tex).map(k => rtex(id, k, k === 'map' || k === 'eye')), btex(id, 'nrm'), btex(id, 'mix'), ...(ARTWEAR[id] ? [...Object.keys(ART[id].tex).map(k => atex(id, k, k === 'C' || k === 'E')), ...Object.keys(ART[id].cl || {}).map(k => atex(id, k, 1))] : [])].filter(Boolean);
/* Fighters are made ready a little at a time while you look at the menu: files, then shape, then pictures to the graphics chip. Tapping onto one hurries it. */
const Prep = {
  job: {}, hot: null, line: [], seen: [], t0: 0,
  rest(id) { if (this.hot === id) { if (performance.now() - this.t0 < 22) return null; return new Promise(ok => setTimeout(() => { this.t0 = performance.now(); ok(); }, 0)); } return new Promise(ok => { const w = () => this.hot === id || G.mode === 'title' && !document.hidden ? ok() : setTimeout(w, 400); setTimeout(w, 16); }); },
  run(id, now) { if (now) { this.hot = id; this.t0 = performance.now(); this.seen = [id, ...this.seen.filter(x => x !== id)]; } return this.job[id] ||= this.make(id).catch(e => { delete this.job[id]; throw e; }); },
  async make(id) { await loadHead(id); for (const it = geoSteps(id); !it.next().done;) { const w = this.rest(id); if (w) await w; } for (const t of texOf(id)) { renderer.initTexture(t); const w = this.rest(id); if (w) await w; } },
  async queue(ids) { this.line = ids.slice(); if (this.busy) return; this.busy = 1; while (this.line.length) { const id = this.line.shift(); try { await this.run(id); } catch (e) { } } this.busy = 0; },
  trim(stay) { for (const id of Object.keys(this.job)) if (!stay.includes(id) && !this.seen.slice(0, 4).includes(id)) { for (const t of texOf(id)) t.dispose(); delete this.job[id]; } } // phones have little picture memory: those not seen lately go back on the shelf, still unpacked
};
const $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pit.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('pit.' + k, JSON.stringify(v)); } catch (e) { } } };
const G = { sore: {}, mode: 'title', pick: store.get('pick2', 0), level: store.get('level', 1), best: store.get('best', 0), streak: 0, slow: 1, stop: 0, shake: 0, zoom: 0, time: 60, ft: 0, round: 1, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
const NOPAD = () => ({ l: 0, r: 0, u: 0, d: 0, p: 0, k: 0, b: 0 });
const pad = NOPAD(), tapped = NOPAD(), seen1 = NOPAD(); // a tap quicker than one frame still counts
const hands = () => { for (const k in pad) { seen1[k] = pad[k] || tapped[k]; tapped[k] = 0; } return seen1; };

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 60); let quality = clampQ(+store.get('q', 0) || (matchMedia('(pointer:coarse)').matches ? 1.6 : 2)); function clampQ(q) { return Math.min(devicePixelRatio || 1, Math.max(.75, q)); } // sharpness: learned once, then remembered on this phone
const arena = buildArena(scene, renderer);
/* One place decides how big the screen is, and everything else asks VP. Phones often report the old size for a moment after a turn, so it is measured again until it settles. */
const VP = {
  w: 0, h: 0, q: 0, home: window.top === window && /iPhone|iPod/.test(navigator.userAgent) && (navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches), t: [],
  read() { // opened from an iPhone's Home Screen the game owns the whole screen, whose size is known even while the page's own numbers are stale
    const b = document.body.style; if (this.home) { const a = Math.min(screen.width, screen.height), z = Math.max(screen.width, screen.height), land = matchMedia('(orientation:landscape)').matches; b.width = (land ? z : a) + 'px'; b.height = (land ? a : z) + 'px'; }
    const v = $('view'); return [v.clientWidth || innerWidth, v.clientHeight || innerHeight];
  },
  check() { const [w, h] = VP.read(); if (scrollX || scrollY) scrollTo(0, 0); if (w === VP.w && h === VP.h) return; const turned = VP.w && (w > h) !== (VP.w > VP.h); size(); if (turned) VP.turned(); },
  turned() { G.cut = 1; dispatchEvent(new Event('blur')); }, // jump the camera to its new place, and let go of any held button
  watch() { VP.check(); VP.t.forEach(clearTimeout); VP.t = [50, 150, 350, 700, 1200, 2000].map(n => setTimeout(VP.check, n)); }
};
function size() { const [w, h] = VP.read(), same = w === VP.w && h === VP.h; if (same && VP.q === quality) return; VP.w = w; VP.h = h; VP.q = quality; renderer.setPixelRatio(quality); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!same) dispatchEvent(new Event('sized')); if (VP.on) render(); }
for (const n of ['resize', 'orientationchange', 'pageshow', 'fullscreenchange', 'webkitfullscreenchange']) addEventListener(n, VP.watch); window.visualViewport?.addEventListener('resize', VP.watch); window.screen.orientation?.addEventListener?.('change', VP.watch); document.addEventListener('visibilitychange', VP.watch); if (window.ResizeObserver) new ResizeObserver(() => VP.check()).observe($('view')); size();

/* ---------- fighter ---------- */
// frames to shift a swing so the blade crosses the body exactly when the blow counts (measured by tests/touch_test.js)
const CUE = { kat1: .5, kat3: 1, lunge: -1.4, spr1: -1, kam3: 2, ham1: -1, ham3: -1.3, slg1: 2, slg3: 1 }, LIFT = { ham2: .14, gax2: .15, runcut: .06, ham3: -.06 };
// how far to step in or give ground so the cutting part of the weapon, not the handle, is what arrives. e[6]: how far ahead the hand is at that moment, e[7]: how much the blade points forward
const bite = W => W.kind === 'hammer' ? [.62, .76] : [W.r0 + .08, W.len * .94], roomFor = (e, W, d) => { const [a, b] = bite(W), x = e[6] + e[7] * a - d, y = e[6] + e[7] * b - d; return clamp(clamp(0, Math.min(x, y), Math.max(x, y)), -.28, .3); };
class Fighter {
  constructor(o, side, look) {
    this.o = o; this.side = side; this.look = look || null; const b = buildBody(dressed(o, look)); this.b = b; this.B = b.bones; this.g = b.group; this.g.scale.setScalar(o.scale); scene.add(this.g); b.cloth.forEach(c => scene.add(c.mesh)); this.arms = new Arms(o.weapon, this.B, this.g, look || GEAR[o.id], o.id); this.alt = o.altCol || 0; this.arts = []; this.temper = null; this.wtw = 0; this.room = 0;
    this.p = POSES.stance.slice(); this.out = this.p.slice(); this.from = this.p.slice(); this.tmp = this.p.slice(); this.spr = Array.from({ length: 6 }, () => ({ x: 0, v: 0 })); this.wins = 0; this.meter = 0; this.hitP = this.p.slice(); this.tmp2 = this.p.slice(); this.sp = STAND[o.id]; this.reset(); this.mo = new Motion(this.sp, this.f); this.limp = new Limp();
  }
  dispose() { scene.remove(this.g); this.b.cloth.forEach(c => { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.map?.dispose(); c.mesh.material.emissiveMap?.dispose(); }); this.g.traverse(m => { m.skeleton?.dispose(); if (m.isMesh && !m.isSkinnedMesh) m.geometry.dispose(); }); this.arms.dispose(); }
  reset() { this.pin = null;
    this.thaw?.(); this.g.visible = true; this.g.scale.setScalar(this.o.scale); for (const c of this.b.cloth) c.mesh.visible = true; Object.assign(this, { hang: null, burn: 0, chill: 0, z: 0, named: [], lowSaid: 0, his: [], que: [], qi: -1, led: null, thr: 0, pause: 0, leap: 0, sink: 0, str: [], seq: [], ang: 0, tw: 0, flipV: 0, wall: 1, bounce: 0, then: 0, cmd: null, x: this.side ? 1.15 : -1.15, y: 0, z: 0, vx: 0, vy: 0, f: this.side ? -1 : 1, hp: this.o.hp, chip: this.o.hp, st: 'idle', t: 0, mv: null, walk: 0, wv: 0, combo: 0, comboDmg: 0, comboT: 0, juggle: 0, bufP: 99, bufK: 99, armT: 0, gone: 0, hookAt: null, bT: 99, bCool: 0, inv: 0, fury: -1, hitDone: false, blockT: 0, dash: 0, tapT: 99, tapD: 0, glow: 0, aimW: 0, wind: 100, rest: 0, gassed: 0, lag: 0, stale: [], big: {}, hold: 0, brk: 0, amp: 0, iced: 0, iceN: -1, grabbed: 0 });
    this.prev = NOPAD(); this.b.hurt.value = 0;
  }
  set(st, o = {}) { if (this.st === 'atk' && this.mv?.turn) { const w = this.f * this.whirl(this.mv, this.t); this.tw = (this.tw || 0) + Math.atan2(Math.sin(w), Math.cos(w)); this.twv = clamp(this.f * (this.whirl(this.mv, this.t) - this.whirl(this.mv, this.t - 1)) * 60, -14, 14); } this.mo?.settle(this.p, this.f, this.o.scale); this.st = st; this.t = 0; this.mv = null; this.show = null; this.leap = 0; this.rx = null; if (st !== 'down' && st !== 'rise') this.drop = this.slump = null; Object.assign(this, o); this.from = this.p.slice(); this.ev0 = this.ev ? this.ev.slice() : null; }
  attack(id, fury = -1, chain = false) {
    this.atkN = (this.atkN || 0) + 1; const m = MOVES[id]; this.hitWas = this.hitDone; this.set('atk', { mv: m, hitDone: false, fury, aimW: 0, mi: 0, arm: m.armor ? 1 : 0, then: 0 }); this.bufP = this.bufK = 99; this.his = []; this.que = this.qi >= 0 && m.rk < 4 && fury < 0 ? this.que.slice(this.qi + 1) : []; this.qi = -1; if (!chain) this.str = []; this.str.push(id); this.lag = 0; this.amp = 0; this.cold = m.rk < 4 ? Math.max(.42, 1 - .16 * this.stale.filter(x => x === id).length) : 1; if (fury < 0) { this.stale.push(id); if (this.stale.length > 9) this.stale.shift(); if (G.mode === 'fight') { this.wind -= this.gassed ? 0 : (7 + Math.min(m.rk, 4) * 3.2) * (m.w && this.temper?.wind || 1); this.rest = 34; if (this.wind <= 0) { this.wind = 0; this.gassed = 1; if (!this.cpu) tally('gassed'); call(this, 'Winded'); Sound.body(this, 'effort', .7, 1); } } } if (m.w) this.armT = 75; else this.armT = 0; if (m.w && this.temper?.quick && m.s > 5) this.t = 2;
    m.w || m.limb === 'w' ? Sound.swing(this.o.weapon, m.snd ?? 1, m.w && !m.chainy) : Sound.whoosh(m.snd ?? 1); if (m.name) { Sound.play('sp_' + id, .75); if (fury < 0 && G.mode === 'fight') Sound.voice(this, 's' + id, this.cpu ? .5 : .85, 0); } else if (m.heavy || m.rk > 2) Sound.body(this, 'effort', .4, .5); if (m.name && fury < 0) { call(this, m.name); if (!this.cpu && m.rk === 5) discover('secret', this.o.id + ':' + id, m.name); }
  }
  // remember button edges, even while the action is frozen on a hit
  sense(i) {
    const pv = this.prev, F = this.f > 0 ? 'r' : 'l', B = this.f > 0 ? 'l' : 'r', now = this.clk = (this.clk || 0) + 1; this.bufP = i.p && !pv.p ? 0 : this.bufP + 1; this.bufK = i.k && !pv.k ? 0 : this.bufK + 1; this.hP = i.p ? (this.hP || 0) + 1 : 0; this.hK = i.k ? (this.hK || 0) + 1 : 0;
    for (const [c, k] of [['d', 'd'], ['u', 'u'], ['f', F], ['b', B]]) if (i[k] && !pv[k]) { this.his.push({ c, t: now }); if (this.his.length > 6) this.his.shift(); }
    if (i.b && !pv.b && i[F]) this.brk = this.thr = 9; else { if (this.brk > 0) this.brk--; if (this.thr > 0) this.thr--; }
    // Jump + a strike is the weapon, one thumb each. A direction tapped just before the strike counts as well as one held down
    for (const [c, k] of [['w', 'u'], ['d', 'd'], ['f', F], ['b', B]]) if (i[k] && !pv[k]) this.led = { c, t: now };
    const on = i.b || i.u ? 'w' : i.d ? 'd' : i[F] ? 'f' : i[B] ? 'b' : '', mod = on || (this.led && now - this.led.t <= (this.st === 'atk' ? 16 : 6) ? this.led.c : '');
    for (const c of 'pk') if (i[c] && !pv[c]) { const e = { b: c, m: mod, t: now, sp: this.asks(c) }; if (this.cpu) this.que = [e]; else if (this.que.push(e) > 3) this.que.shift(); this.led = null; }
    const e = this.que[this.que.length - 1]; if (e && !e.m && on && now - e.t < 5) e.m = on; // the thumbs never land on exactly the same frame
    this.prev = { ...i };
  }
  motion(seq, win = 24, span = 16 * seq.length) { const h = this.his, n = seq.length; if (h.length < n) return false; for (let j = 0; j < n; j++) if (h[h.length - n + j].c !== seq[j]) return false; return this.clk - h[h.length - 1].t <= win && h[h.length - 1].t - h[h.length - n].t <= span; }
  special() {
    if (this.cmd) { const c = this.cmd; this.cmd = null; this.his = []; return c; }
    const b = this.bufP < 9 ? 'p' : this.bufK < 9 ? 'k' : null; if (!b) return null;
    const id = this.asks(b); if (id) this.his = []; return id;
  }
  asks(b) { for (const [seq, btn, id] of [...SPECIAL[this.o.id], ...this.arts].sort((a, b) => b[0].length - a[0].length)) if (btn === b && this.motion(seq)) return id; return null; }
  // the next strike asked for: up to three quick presses wait their turn in a combo. fresh: only the newest press, for the first blow
  // thumbs on glass are never frame perfect: a combo carried on in time holds together, and may be picked up a moment late
  keep(foe) { if (!this.cpu && foe.st === 'hit' && this.hitWas === 'hit') foe.stun = Math.max(foe.stun, foe.t + this.mv.s + 5); }
  token(fresh) { this.que = this.que.filter(e => this.clk - e.t < (this.cpu ? 14 : 26)); const n = fresh ? this.que.length - 1 : 0, e = this.que[n]; if (!e) return null; this.qi = n; this.btn = e.b; return e.m + e.b; }
  part(t = this.t) { const m = this.mv; if (!m?.hits) return m; m.parts ||= [m.s, ...m.multi].map((s, i) => ({ ...m, ...m.hits[i], s, a: 2, parts: 0, hits: 0 })); return m.parts.find(p => t <= p.s + 2) || m.parts[m.parts.length - 1]; } // flurries strike with a different limb each time
  // a blow that lands does not hold you in place: part way through the recovery you can guard, slip back or leap. A miss still costs the whole swing
  flow(m, r, i, pv) {
    if (this.hitDone !== 'hit' || m.air || m.rk >= 4 || this.fury >= 0 || this.y > 0 || G.mode !== 'fight' || this.gassed || this.then || r < m.s + m.a + (m.T - m.s - m.a) * .45) return false;
    const h = this.his, a = h[h.length - 1], b = h[h.length - 2], back = a && b && a.c === 'b' && b.c === 'b' && this.clk - a.t < 16 && a.t - b.t < 15, up = i.u && !pv.u && !i.p && !i.k, guard = i.b && !i.p && !i.k && !this.que.length; if (!back && !up && !guard) return false;
    this.pause = m.rk < 4 ? 10 : 0; this.lastRk = m.rk; this.set('idle'); if (back) { this.dash = 16; this.tapD = -1; this.tapT = 0; this.his = []; Sound.play('dash', .4) || Sound.whoosh(0); arena.dust(this.x, .1, 4); } else if (up) { this.leap = 6; this.way = 0; } return true;
  }
  get grounded() { return this.y <= 0; }
  free() { return this.st === 'idle' || this.st === 'crouch' || this.st === 'block'; }
  bone(i, v = V()) { return this.B[i].getWorldPosition(v); }
  toLocal(v) { const s = this.o.scale; if (this.mv?.turn?.[3] || Math.abs(this.tw || 0) > .01) { const y = this.f * (Math.PI / 2 + (this.mv?.turn ? this.whirl(this.mv, this.t) : 0)) + (this.tw || 0), c = Math.cos(y), n = Math.sin(y), dx = (v.x - this.x) / s, dz = (v.z - this.z) / s; return V(dx * c - dz * n, (v.y - this.y) / s, dx * n + dz * c); } return V(-this.f * (v.z - this.z) / s, (v.y - this.y) / s, (v.x - this.x) * this.f / s); }
  comboId() { return this.comboStart; }
  jolt(pitch, yaw, chest) { this.spr[0].v += pitch; this.spr[1].v += yaw; this.spr[2].v += chest; this.spr[3].v += yaw * .45; }

  step(i, foe) {
    this.x0 = this.x; this.y0 = this.y; this.a0 = this.ang; if (this.iced > 0) { this.iced--; if (this.iced === 0) arena.frost(V(this.x, 1, 0), 40); else if (!['stagger', 'daze'].includes(this.st)) this.iced = 0; } const o = this.o, pv = this.prev; this.t++; this.sense(i); if (this.armT > 0) this.armT--; if (this.gone > 0) this.gone--; if (this.chill > 0) this.chill--; if (this.burn > 0 && --this.burn % 12 === 0 && G.mode === 'fight') { this.hp = Math.max(1, this.hp - .5); arena.embers(this.bone(2), 5); }
    if (i.b && !pv.b) { if (this.bCool <= 0) this.bT = 0; this.bCool = 22; } else this.bT++; if (!i.b) this.bCool--; this.tapT++;
    const fwd = this.f > 0 ? i.r : i.l, back = this.f > 0 ? i.l : i.r, pf = this.f > 0 ? pv.r : pv.l, pb = this.f > 0 ? pv.l : pv.r;
    if (this.inv > 0) this.inv--; if (this.hold > 0) this.hold--; if (this.rest > 0) this.rest--; else if (this.st !== 'atk') { this.wind = Math.min(100, this.wind + (this.gassed ? .85 : .75) * (this.perk?.wind || 1)); if (this.gassed && this.wind >= 45) this.gassed = 0; } if (this.comboT > 0 && --this.comboT === 0) endCombo(this); if (this.glow > 0) this.glow -= .03;
    if ((this.free() || this.st === 'charge') && this.grounded) { const nf = foe.x > this.x ? 1 : -1; if (nf !== this.f) { this.f = nf; this.pivot(); } }
    const FY = FURIES[o.id];
    if (G.mode === 'finish' && this === G.winner && this.free() && finisher(this, foe, i)) return;
    // Breaker: toward the attacker and block, in the middle of a beating
    if ((this.st === 'hit' || this.st === 'launch') && G.mode === 'fight' && this.meter >= 50 && this.brk && foe.fury < 0 && foe.combo >= 2 && this.hp > 0) { this.meter -= 50; this.brk = 0; breaker(this, foe); return; }
    // Fury: punch and kick together with a full meter
    if (this.bufP < 6 && this.bufK < 6 && this.meter >= 100 && this.grounded && (this.free() || this.st === 'charge' || (this.st === 'atk' && this.t < 7 && this.fury < 0))) { this.meter = 0; this.attack(FY[0], 0); this.inv = 24; this.glow = 1; G.stop = 9; G.zoom = 1; G.focus = this; Sound.play('st_fury', .9) || Sound.charge(); Sound.voice(this, 'fury', 1, 1); if (G.demo) banner('Fury', 700); else Drama.slash('Fury'); arena.ring(V(this.x, 1, 0), 0xffc040, 1.8); }
    // Throw: punch and kick together at any other time
    if (this.bufP < 6 && this.bufK < 6 && this.grounded && G.mode === 'fight' && this.y <= 0 && (this.free() || (this.st === 'atk' && this.t < 6 && this.fury < 0 && this.mv.id !== 'grab' && this.str.length === 1))) { this.attack('grab'); return; }
    // ...or walk into them and tap Block, which needs only one thumb a side. If they are mid-swing it stays a block
    if (this.thr && this.free() && this.grounded && G.mode === 'fight' && Math.abs(foe.x - this.x) < 1.12 && (['idle', 'block', 'crouch', 'stagger', 'taunt'].includes(foe.st) || foe.st === 'guard' && foe.stun - foe.t < 8)) { this.thr = 0; this.attack('grab'); return; }
    if (this.st === 'held') { this.vx = 0; if (this.t < 15 && (i.p && !pv.p || i.k && !pv.k) && !this.grabbed) { this.grabbed = 1; escape(this, foe); return; } if (this.t === 17) thrown(this, foe); return; }
    switch (this.st) {
      case 'idle': case 'crouch': case 'block': {
        const was = this.st; let st = i.b ? 'block' : i.d ? 'crouch' : 'idle'; if (st !== was) { this.st = st; this.t = 0; this.from = this.p.slice(); } this.low = !!i.d;
        const want = (d, on, was) => { if (on && !was) { if (this.tapD === d && this.tapT < 15 && this.dash <= 0) { this.dash = d > 0 ? 15 : 16; Sound.play('dash', .4) || Sound.whoosh(0); arena.dust(this.x, .1, 4); } this.tapD = d; this.tapT = 0; } };
        if (st === 'idle') { want(1, fwd, pf); want(-1, back, pb); }
        let v = st === 'idle' ? (fwd ? 1.95 : back ? -1.6 : 0) * o.spd : 0; if (this.dash > 0) { this.dash--; if (this.dash === 2) arena.dust(this.x + this.f * (this.tapD > 0 ? .3 : -.25), .05, 5); if (this.rush > 0 && this.dash % 2) arena.themed(this.bone(0), this.blow?.fx || this.look?.aura || 'fire', 5, -this.f); v = (this.tapD > 0 ? 5.2 : -4.8) * o.spd * Math.min(1, this.dash / 6 + .3); } if (this.chill > 0) v *= .55;
        this.wv = lerp(this.wv, v, .28); this.vx = this.wv * this.f; this.walk += this.wv / 60 * 5.6;
        if (this.bT < 12 && this.motion('dd', 14) && G.mode === 'fight') { this.his = []; this.set('taunt'); this.meter = Math.min(100, this.meter + 12); Sound.cheer(.25); Sound.voice(this, 'taunt', 1, 1); arena.hype = 1; call(this, 'Showing off'); break; }
        const sp = this.special(); if (sp) { this.attack(sp); break; }
        let tk = this.bufP < 8 || this.bufK < 8 ? this.token(1) : null; if (tk && this.dash > 0 && this.tapD > 0 && !(this.rush > 0) && /^f?[pk]$/.test(tk)) tk = 'ff' + this.btn; const late = tk && !this.cpu && this.pause > 0 && this.dash <= 0 && ['hit', 'launch'].includes(foe.st) && pickMove(KIT[o.id], tk, this.str, this.lastRk); if (late) { this.hitDone = 'hit'; this.attack(late, -1, true); this.keep(foe); break; } if (this.pause > 0) this.pause--; const mvd = tk && pickMove(KIT[o.id], tk, [], 0); if (mvd) { this.attack(mvd); break; }
        if (st !== 'idle') this.leap = 0; else if (i.u && !pv.u && !this.leap && G.mode !== 'finish') { this.leap = 6; this.way = 0; } if (this.leap > 0 && (fwd || back)) this.way = fwd ? 1 : -1; if (this.leap > 0 && --this.leap === 0 && G.mode !== 'finish') { this.set('jump', { vy: 5.3, vx: (this.way > 0 ? 2.5 : this.way < 0 ? -2.2 : 0) * this.f * o.spd, y: .01 }); arena.dust(this.x, 0, 6); Sound.play('jump', .45) || Sound.whoosh(0); }
        break;
      }
      case 'jump': if (this.t > 3 && (this.bufP < 8 || this.bufK < 8)) { const { vx, vy } = this; this.attack(i.b || i.d ? 'airW' : this.bufP < 8 ? 'airP' : 'airK', -1, !!this.chase); this.air = 1; this.vx = vx; this.vy = vy; } else if (this.y <= 0) this.chase = 0; break;
      case 'atk': {
        const m = this.mv, r = this.t; this.wv *= .82; if (r < 5 && i.u && !pv.u && this.str.length === 1 && !m.w && !m.air && m.rk < 3 && this.fury < 0 && this.btn) { const n = pickMove(KIT[o.id], 'w' + this.btn, [], 0); if (n) { this.attack(n); break; } } if (!m.air) { const g = (foe.x - this.x) * this.f, close = g > 0 && g < (m.limb === 'x' || m.reach < .95 ? .7 : .86) && Math.abs(foe.y - this.y) < 1; this.vx = r < m.s + m.a && !close ? (m.adv ?? .6) * this.f * (r > m.s * .4 ? 1.5 : .3) : 0; }
        if (this.fury >= 0) { const g = Math.abs(foe.x - this.x); if (r < m.s && g > .95) this.vx = 6 * this.f; }
        if (this.str.length > 1 && !m.air && !m.proj && r < m.s && m.rk < 4) { const g = (foe.x - this.x) * this.f; if (g > Math.min(m.reach * .8, .95) && g < 2.4) this.vx = Math.max(Math.abs(this.vx), 4.4) * this.f; }
        if (m.dive && r < m.s && r > m.vy[0]) this.vx = clamp((foe.x - this.x - this.f * .85) * 7, -6, 6);
        if (m.vy && r === m.vy[0]) { this.vy = m.vy[1]; this.y = Math.max(this.y, .01); arena.dust(this.x, 0, 8); }
        if (m.dive && r === m.dive) { this.vy = -8; Sound.blade(2); }
        if (m.inv && r >= m.inv[0] && r < m.inv[1]) this.inv = Math.max(this.inv, 2);
        if (r === m.tele || m.blink?.includes(r)) this.warp(foe);
        if (m.multi?.includes(r)) { this.hitDone = false; this.mi++; Sound.blade(1); }
        if (m.proj && (r === m.proj.at || m.proj.rep?.includes(r))) shoot(this, foe, m);
        if (m.quakeFx && r === m.s) slamFx(this.x + this.f * .85);
        if (m.orbit && r % 9 === 0) Sound.whoosh(1);
        if (m.dmg && r >= m.s && r < m.s + m.a && !this.hitDone) tryHit(this, foe);
        if (this.st !== 'atk' || this.mv !== m) break;
        if (m.rk === 4 && this.hitDone === 'hit' && !this.amp && this.fury < 0 && this.meter >= 30 && this.bT < 9 && foe.hp > 0 && G.mode === 'fight' && r < m.T - 2 && !m.proj && !m.pull && !m.grab) { this.amp = 1; amplify(this, foe); }
        if (this.surge(foe, m, r)) break;
        if (this.then && r >= m.s + m.a + 6) { this.attack(m.then); break; }
        if (m.launch && !m.air && this.hitDone === 'hit' && this.fury < 0 && i.u && !(this.que[0]?.m === 'w') && r >= m.s + 3 && this.y <= 0 && foe.st === 'launch' && foe.hp > 0 && G.mode === 'fight' && !this.gassed) { const g = foe.x - this.x; this.set('jump', { vy: 4.4, vx: clamp(g * 1.6, -3.4, 3.4), y: .01, air: 0, chase: 1 }); this.f = Math.sign(g) || this.f; foe.vy = clamp(foe.vy, 3.9, 4.2); foe.vx *= .35; foe.juggle = Math.min(foe.juggle, 2); arena.dust(this.x, 0, 14); Sound.play('jump', .8) || Sound.whoosh(1); G.focus = foe; call(this, 'Airborne'); break; }
        if (m.air && this.chase && this.hitDone === 'hit' && r >= m.s + 3 && this.air < 3 && (this.bufP < 12 || this.bufK < 12)) { const last = this.air === 2, id = last ? 'airW' : m.id === 'airP' ? 'airK' : 'airP', { vx } = this; this.attack(id, -1, true); this.air++; this.y = Math.max(this.y, .45); this.vy = last ? 1.9 : 2.1; this.vx = clamp((foe.x - this.x) * 3, -2, 2); if (foe.st === 'launch') { foe.vy = last ? 1.9 : 2.2; foe.y = clamp(foe.y, this.y - .1, this.y + .35); } if (last && !this.cpu) tally('air'); break; }
        if (this.fury >= 0) { if (this.hitDone === 'hit' && r >= m.s + 5 && this.fury + 1 < FY.length && foe.hp > 0) { this.attack(FY[this.fury + 1], this.fury + 1); break; } }
        else if (this.hitDone && !this.gassed && r >= m.s + 2 && !m.air && m.rk < 4 && this.y <= 0 && G.mode !== 'cine') {
          const sp = this.special() || (this.token(), this.que[0]?.sp); if (sp) { this.attack(sp, -1, true); this.keep(foe); break; }
          const tk = this.token(), n = tk && pickMove(KIT[o.id], tk, this.str, m.rk); if (n) { this.attack(n, -1, true); this.keep(foe); break; } if (tk && this.que.length > 1) this.que.shift();
        }
        if (!m.air && m.dmg && r === m.s + m.a && G.mode === 'fight' && this.fury < 0) this.lag = (this.gassed ? 9 : 0) + (!this.hitDone ? 4 + Math.min(m.rk, 4) * 1.5 : this.hitDone === 'block' ? 5 + Math.min(m.rk, 4) * 2.5 : 0) + (m.w && this.temper?.lag || 0) | 0;
        if (this.y <= 0 && r >= m.s + m.a + 4 && this.windUp(i)) break;
        if (this.flow(m, r, i, pv)) break;
        if (!m.air && r >= m.T + this.lag && this.y <= 0) { this.pause = this.hitDone === 'hit' && m.rk < 4 && this.fury < 0 && !this.gassed ? 10 : 0; this.lastRk = m.rk; this.set('idle'); } break;
      }
      case 'charge': this.charging(i, foe); break;
      case 'taunt': this.vx = 0; if (this.t > 52) this.set('idle'); break;
      case 'daze': this.vx = 0; break;
      case 'hit': case 'guard': this.vx *= .86; if (this.t >= this.stun) this.set('idle'); break;
      case 'stagger': this.vx *= .9; if (this.t >= this.stun) this.set('idle'); break;
      case 'launch': break;
      case 'down': this.vx *= .85; if ((this.hp > 0 || G.mode === 'finish') && this.t > 34) this.set('rise', { inv: 40 }); break;
      case 'rise': this.vx = 0; if (this.t >= 34) this.set(this.hp > 0 ? 'idle' : 'daze', { inv: this.hp > 0 ? 10 : 0 }); break;
      case 'crumple': this.vx *= .85; if (this.t === (this.slump || SLUMPS.fold).thud) { Sound.fall(); arena.dust(this.x + this.f * .4, 0, 14); G.shake = .5; } break;
      default: this.vx = 0;
    }
    // travel
    this.x += this.vx / 60;
    if (this.hang !== null) { this.y += (this.hang - this.y) * (this.hangK || .07); this.vy = 0; } // held up, or pulled under, by something in a finisher
    else if (this.y > 0 || this.vy > 0) {
      this.y += this.vy / 60; this.vy -= (this.st === 'launch' ? 13.5 : 15.5) * (G.rule?.grav || 1) / 60;
      if (this.y <= 0 && this.vy < 0) {
        this.y = 0; const v = -this.vy; this.vy = 0;
        if (this.st === 'launch' && this.bounce) { this.bounce = 0; this.vy = 3.7; this.y = .02; this.vx *= .4; this.flip(0); Sound.fall(); arena.dust(this.x, 0, 22); G.shake = Math.max(G.shake, .6); buzz(25); }
        else if (this.st === 'launch') { this.set('down', { juggle: 0, ang: 0, flipV: 0 }); this.vx *= .5; Sound.fall(); arena.dust(this.x - this.f * .4, 0, 18); G.shake = Math.max(G.shake, .5); buzz(25); if (this.hp <= 0 && G.mode !== 'finish') this.t = -999; }
        else if (this.st === 'atk' && !this.mv.air) { arena.dust(this.x, 0, 8); if (this.mv.quake) { slamFx(this.x + this.f * .4); G.shake = 1; } }
        else { this.chase = 0; arena.dust(this.x, 0, 6); Sound.play('step', .5); this.set(this.hp > 0 ? 'idle' : 'crumple'); this.vx = 0; }
      }
    }
    if (this.flipV) { this.ang += this.flipV; }
    if (this.st === 'launch' && Math.abs(this.x) > 4.5 && Math.abs(this.vx) > 2.4 && this.wall) { this.wall = 0; this.vx *= -.42; this.vy = 3.6; this.y = Math.max(this.y, .3); this.flip(0); Sound.play('wall', .9) || Sound.fall(); Sound.play('ooh', .5); Sound.hit(1); arena.dust(this.x, 0, 20); arena.impact(V(this.x, this.y + 1, 0), -Math.sign(this.x), .8, 'body'); G.shake = 1; G.stop = 8; buzz(35); }
    this.x = clamp(this.x, -4.6, 4.6);
  }
  flip(n, dir = 1) { const T = Math.max(8, 2 * Math.max(this.vy, 1) / 13.5 * 60 + this.y * 14), full = Math.PI * 2, cur = this.ang % full; this.ang = cur; this.flipV = n ? -dir * (full * n - Math.abs(cur)) / T : cur ? (Math.sign(cur) * full - cur) / T : 0; }
  warp(foe) { const s = Math.sign(foe.x - this.x) || this.f; arena.smoke(this.x, 1); let x = foe.x + s * .92; if (Math.abs(x) > 4.6) x = foe.x - s * .92; this.x = x; const nf = foe.x > x ? 1 : -1; if (nf !== this.f) { this.f = nf; this.from = mirror(this.from); this.p = mirror(this.p); this.ev = null; } arena.smoke(this.x, 1); Sound.warp(); this.arms.hist.length = 0; }

  shape(dt, foe) { // turn state into a body
    if (this.pin) { if (G.stop > 0 && this.pin.n > 0) { this.pin.n -= dt * 60; this.g.position.x = this.pin.x + (G.calm ? 0 : ((G.stop | 0) % 2 ? .011 : -.011)); this.g.updateMatrixWorld(true); this.cloth(Math.min(dt, .004)); return; } this.pin = null; } // struck: held on the fist while the blow bites, then thrown
    const T = this.tmp, t = this.t, idle = G.clock, o0 = this.o; if (this.frozen) { this.stand(dt); return; } { const u = this.b.ice; u.value += ((this.iced > 0 ? 1 : 0) - u.value) * Math.min(1, dt * (this.iced > 0 ? 22 : 9)); if (this.iced > 0) { this.px = this.x; for (const s of this.spr) s.v = s.x = 0; this.g.updateMatrixWorld(true); this.cloth(dt * .001); return; } } let tgt = this.armT > 0 ? POSES['arm_' + this.o.weapon] : this.sp, blend = .24, aim = null, dir = null; const S = POSES;
    const CH = this.st === 'crumple' && this.slump ? this.slump.C || !this.slump.fall && CHAIN.crumple : this.st === 'rise' && this.drop?.front ? UPFRONT : CHAIN[this.st]; if (this.st === 'atk') { const m = this.mv, ks = keysOf(m, o0.id); if (!ks.mk) { ks.mk = ks.map(([a, p, s]) => [a, p && mirror(p), s]); ks.straight = ks.mk.straight = !m.w; } const cue = CUE[m.id] ? CUE[m.id] * (t < m.s ? t / m.s : clamp((m.s + m.a + 10 - t) / 10, 0, 1)) : 0; sampleChain(this.f > 0 ? ks : ks.mk, t + cue, this.from, m.air ? this.ref(S.fall) : this.ref(tgt), T, this.ev0); dir = T; }
    else if (CH && t <= CH[CH.length - 1][0]) { const C = CH, k = this.f > 0 ? 'K1' : 'K2'; C[k] ||= C.map(([a, n, sh]) => [a, n && this.ref(S[n]), sh]); sampleChain(C[k], t, this.from, this.ref(this.sp), T, this.ev0); dir = T; }
    else if (this.st === 'crouch') tgt = S.crouch, blend = .3;
    else if (this.st === 'block') tgt = this.low ? S.crouchBlock : S.block, blend = .42;
    else if (this.st === 'guard') tgt = this.low ? S.crouchBlock : S.block, blend = .5;
    else if (this.st === 'charge') { const u = Math.min(1, t / 50), c = this.ck === 'p' ? S.coilP : S.coilK, h = this.hitP; mixP(this.sp, c, .55 + u * .5, h); h[KI.py] -= u * .03; h[KI.crol] += Math.sin(t * 1.9) * .012 * u; h[KI.cyaw] += Math.sin(t * 2.7) * .014 * u; h[KI.ry] += Math.sin(t * 2.3) * .01 * u; tgt = h; blend = .17; }
    else if (this.st === 'jump') tgt = this.vy > -1.5 ? S.jump : S.fall, blend = .22;
    else if (this.st === 'hit' && this.rx) tgt = reactPose(this.rx, this.rx.low ? S.crouch : this.sp, t, this.stun, this.hpw || 1, this.hitP), blend = t < 6 ? .65 : .38, tgt.m = null;
    else if (this.st === 'hit') tgt = t < this.stun * .5 ? softHit(this.sp, S[this.re], this.hpw || 1, this.hitP) : this.sp, blend = t < 6 ? .55 : .13, tgt.m = null;
    else if (this.st === 'stagger') tgt = mixP(S.stagger, S.stagger2, .5 - .5 * Math.cos(t / 8.5), this.hitP), blend = .2;
    else if (this.st === 'launch') { const D = this.drop || DROPS.back; tgt = this.flipV ? S.spinOut : this.vy > .5 ? S[D.up] : S[D.dn]; blend = .2; }
    else if (this.st === 'down') { mixP(S[(this.drop || DROPS.back).lie], S.lie, 0, this.hitP); const n = t < -900 ? t + 999 : t; if (n >= 0 && n < 13) { const u = Math.sin(n / 13 * Math.PI); this.hitP[KI.py] += .055 * u; this.hitP[KI.ay] += .1 * u; this.hitP[KI.by] += .07 * u; } tgt = this.hitP; tgt.m = null; blend = .34; }
    else if (this.st === 'rise') tgt = this.sp, blend = .2;
    else if (this.st === 'crumple') { const L = this.slump || SLUMPS.fold; if (L.fall) tgt = timber(t, S, this.hitP), tgt.m = null, blend = .1 + .5 * Math.min(1, t / 10); else tgt = S[L === SLUMPS.ribs ? 'heap' : 'prone'], blend = .14; }
    else if (this.st === 'win') this.show ||= this.armT > 0 ? WINARM : ((l => (l.some(e => e[3] === UP) && (this.armT = 60), l))(this.bowed ? (WINS[o0.id] || WINS.ronin).find(l => !l.some(e => e[0] === 'bow' || e[0] === 'curtsy')) || WINARM : (WINS[o0.id] || WINS.ronin)[(this.wins + (G.ft | 0)) % 2])), this.armT = this.armT > 0 ? 60 : 0, blend = this.easeIn(showAt(this.show, t / 60, this.hitP)), tgt = this.hitP;
    else if (this.st === 'held') tgt = mixP(S.stagger, S.stagger2, .5 + .5 * Math.sin(t / 2.2), this.hitP), blend = .3;
    else if (this.st === 'daze') tgt = mixP(S.daze, S.daze2, .5 - .5 * Math.cos(t / 19 + .35 * Math.sin(t / 31)), this.hitP), blend = .13;
    else if (this.st === 'bow') this.show ||= [['bow', .1, 2.6], ['rest1']], blend = this.easeIn(showAt(this.show, t / 60, this.hitP)), tgt = this.hitP;
    else if (this.st === 'taunt') this.show ||= [TAUNTS[o0.id] || TAUNTS.ronin], blend = Math.min(.5, .14 + showAt(this.show, t / 60 * 1.5, this.hitP) * .5), tgt = this.hitP;
    { const ev = this.ev ||= new Float64Array(NP + 2); if (dir) { speedOf(this.p, dir, dt, ev); this.p = dir.slice(); } else springTo(this.p, this.ref(tgt), ev, -Math.log(1 - Math.min(blend, .92)) * 120, dt); }
    const q = this.out; for (let i = 0; i < q.length; i++) q[i] = this.p[i];
    // breathing, weight shifting, footwork
    this.cw = lerp(this.cw ?? 1, ['idle', 'crouch', 'block', 'charge'].includes(this.st) ? 1 : 0, 1 - Math.exp(-dt * 15)); const cw = this.cw, calm = this.st === 'idle' || this.st === 'crouch' || this.st === 'block' || this.st === 'win' ? 1 : 0, a = idle * 5.2 + this.side * 2, tired = 1 + (1 - this.hp / this.o.hp) * 1.2, br = Math.sin(idle * 2.6 * tired + this.side);
    if (calm && this.st === 'win') { q[KI.cpit] += br * .03 * tired; q[KI.ly] += br * .012; q[KI.ry] += br * .012; q[KI.hpit] -= br * .015 * tired; } // out of breath
    else if (cw > .01 && !['launch', 'down', 'crumple', 'rise'].includes(this.st)) {
      this.still = lerp(this.still ?? 1, this.st === 'idle' ? this.armT > 0 ? .6 : 1 : .4, 1 - Math.exp(-dt * 12)); const R = RHYTHM[o0.id], k = R.k * this.still * cw, L = loopAt(o0.id, idle * R.sp * (1 + (tired - 1) * .12) + this.side * 1.7);
      for (let j = 0; j < L.length; j++) { const v = L[j] * k * LGAIN[j]; if (this.f > 0) q[TAKES.lk[j]] += v; else q[LSW[j][0]] += v * LSW[j][1]; }
      q[KI.cpit] += br * .018 * tired * cw; q[KI.ly] += br * .007 * cw; q[KI.ry] += br * .007 * cw;
      const sp = clamp(Math.abs(this.wv) / 1.6, 0, 1) * cw; if (sp > .03) {
        const w = this.walk; q[KI.py] += Math.abs(Math.sin(w)) * .02 * sp; q[KI.pit] += clamp(this.wv * .035, -.1, .16) * cw; q[KI.yaw] += Math.sin(w) * .07 * sp; q[KI.cyaw] -= Math.sin(w - .4) * .11 * sp; q[KI.lz] -= Math.sin(w - .8) * .028 * sp; q[KI.rz] += Math.sin(w - .8) * .034 * sp; q[KI.crol] += Math.cos(w) * .025 * sp;
      }
      const dg = this.dash > 0 && this.st === 'idle' ? Math.sin(Math.PI * Math.min(1, (17 - this.dash) / 16)) : 0; this.lunge = lerp(this.lunge || 0, dg, 1 - Math.exp(-dt * 26)); // a dash is a lunge: drop, drive off the back foot, catch it on the front one
      this.sink = lerp(this.sink || 0, this.leap > 0 ? 1 : 0, .3); if (this.sink > .02) { q[KI.py] -= .13 * this.sink; q[KI.cpit] += .16 * this.sink; q[KI.hpit] -= .1 * this.sink; q[KI.lz] -= .1 * this.sink; q[KI.rz] -= .1 * this.sink; }
      if (this.lunge > .01) { const u = this.lunge, F = this.tapD > 0, sg = this.f; if (F) { q[KI.py] -= .105 * u; q[KI.pit] += .2 * u; q[KI.cpit] += .16 * u; q[KI.hpit] -= .26 * u; q[KI.yaw] -= .16 * u * sg; q[KI.ly] -= .05 * u; q[KI.lz] += .05 * u; q[KI.ry] -= .06 * u; q[KI.rz] -= .1 * u; } else { q[KI.py] += .035 * u; q[KI.pit] -= .13 * u; q[KI.cpit] += .12 * u; q[KI.hpit] += .06 * u; q[KI.lz] -= .06 * u; q[KI.ly] += .04 * u; q[KI.rz] += .05 * u; } }
    }
    // weight: the body lags behind its own starts and stops, and sinks when it lands
    { const vx = (this.x - (this.px ?? this.x)) / Math.max(dt, 1e-3), av = dt > .004 && Math.abs(vx) < 9 ? vx : this.pv || 0; if (dt > .004) { this.px = this.x; const ac = clamp((av - (this.pv || 0)) * this.f, -3, 3); this.pv = lerp(this.pv || 0, av, .5); if (this.y <= .001 && this.st !== 'launch') { this.spr[5].v -= ac * .5; } if (this.py0 > .05 && this.y <= .001 && this.st !== 'down') this.spr[4].v -= 1.7; this.py0 = this.y; }
      const S4 = this.spr[4].x, S5 = clamp(this.spr[5].x, -.2, .2); if (this.y <= .1 && !['down', 'crumple', 'launch', 'rise'].includes(this.st)) { q[KI.py] += clamp(S4, -.16, .03); q[KI.cpit] -= S4 * 1.4; q[KI.hpit] -= S4 * .6; q[KI.ly] += S4 * .5; q[KI.ry] += S4 * .5; q[KI.pit] += S5 * .7; q[KI.cpit] += S5 * .8; q[KI.lz] += S5 * .35; q[KI.rz] += S5 * .35; } }
    // loose, springy reaction to being struck
    for (const s of this.spr) { s.v += (-s.x * 190 - s.v * 15) * dt; s.x += s.v * dt; } const mir = this.f, J = this.spr;
    const pvt = this.pvt; this.pvt = 0; this.mo.follow(q, this.f, dt, { hpit: J[0].x, hyaw: J[1].x * mir, cpit: J[2].x, cyaw: J[3].x * mir }, pvt); { const m = this.st === 'atk' ? this.mv : null, u = Math.abs(this.tw || 0); if (u > .2 && this.y <= .001) { const l = .06 * Math.sin(Math.min(u, Math.PI)), s = Math.sin(u * 2) * this.f; q[KI.ay] += l * (s > 0 ? 1 : .25); q[KI.by] += l * (s > 0 ? .25 : 1); q[KI.py] -= l * .35; } this.mo.plant(this, q, dt, u < .2 && this.y <= .001 && PLANTED.has(this.st) && !(m && (m.turn || m.flip || m.tele || m.blink || m.air))); }
    // reach for the real contact point so blows connect
    this.roomT = 0; let body = 0; q[KI.pz] -= this.room; q[KI.pit] -= this.room * .35; q[KI.px] += this.slip || 0; const rv = this.steerV ||= V(), rl = this.steerL; if (rl) { q[KI[rl + 'x']] += rv.x; q[KI[rl + 'y']] += rv.y; q[KI[rl + 'z']] += rv.z; } if (this.st === 'atk' && LIFT[this.mv.id]) { const m = this.mv, u = clamp(Math.min(t / m.s, (m.s + m.a + 10 - t) / 10), 0, 1); q[KI[this.f > 0 ? 'ry' : 'ly']] += LIFT[m.id] * u * u; } let cut = 0;
    let meet = null, sure = 0; if (this.st === 'atk' && this.mv.w && this.mv.limb === 'w' && !G.noMeet) { // ease the grip, the angle and the footing into the place where this blow lands
      const m = this.mv, h = this.f > 0 ? 'r' : 'l', P = m.multi && m.multi.length ? [m.s, ...m.multi] : [m.s], W = this.arms.w, near = (foe.x - this.x) * this.f < m.reach + .5 && (foe.x - this.x) * this.f > 0 && foe.y < 1.1 && foe.st !== 'down';
      for (let i = 0; i < P.length; i++) {
        const e = MEET[this.o.id + m.id + (i ? '.' + i : '')]; if (!e) continue; const s = P[i], n = P[i + 1], b = i ? Math.min(7, s - P[i - 1]) : 8, w = _ss((t - s + b) / (b - .5)) * (1 - _ss((t - s - 1) / (n ? Math.min(7, n - s - 1) : m.a + 9))); if (t >= s - b && t <= s + 3) sure = 1; if (w <= 0) continue;
        q[KI[h + 'x']] += e[0] * w * this.f; q[KI[h + 'y']] += e[1] * w; q[KI[h + 'z']] += e[2] * w; q[KI.wx] += e[3] * w * this.f; q[KI.wy] += e[4] * w; q[KI.wz] += e[5] * w; if (near) meet = (meet || 0) + w * roomFor(e, W, (foe.contact(this.part(s).aim, this.f).x - this.x) * this.f / this.o.scale); } }
    if (this.st === 'atk') {
      const m = this.part(t), gap = Math.abs(foe.x - this.x), on = t >= m.s - 4 && t <= m.s + (m.aim === 'chin' ? 1 : m.a), ok = gap < m.reach + .16 && foe.y < 1.1 && foe.st !== 'down' && (foe.x - this.x) * this.f > 0; this.aimW = on && ok ? Math.min(1, this.aimW + dt * 60 * .27) : Math.max(0, this.aimW - dt * 60 * (m.aim === 'chin' ? .4 : .16));
      const hand = m.limb === 'l' || m.limb === 'r', foot = m.limb === 'a' || m.limb === 'b', left = (m.limb === 'l' || m.limb === 'a') === this.f > 0;
      if (on && ok && (hand || foot) && (!this.hitDone || m.multi || foe.pin)) { const c = foe.contact(m.aim, this.f), fx = foe.face(m.aim, c.y, c.z, this.f); if (fx !== null) c.x = fx; c.x += this.f * ((foot ? .035 : .015) - this.tipOut(hand ? (left ? 7 : 10) : left ? 13 : 16)); const nv = this.toLocal(c); if (foot) nv.y -= m.aim === 'shin' ? 0 : .02; if (this.aimV && this.aimW > .3 && this.aimM === m.id && !m.flip && !m.vy) this.aimV.lerp(nv, .5); else this.aimV = nv; this.aimM = m.id; }
      if (this.aimV && this.aimW > 0 && hand && m.id !== 'elbow') { // make room: the body gives ground, or leans in, so the fist lands with the arm well used
        chestQ(q); const min2 = m.aim === 'chin' ? .115 : .25, c = left ? 'L' : 'R', sh = _h.copy(OFF.sh[c]).applyQuaternion(_hq), dy = this.aimV.y - (q[KI.py] + .49 + sh.y), dz = this.aimV.z - (q[KI.pz] + .05 + sh.z), want = Math.sqrt(Math.max(.05, min2 - dy * dy)), far = Math.sqrt(Math.max(.05, .3 - dy * dy)); this.roomT = dz > far ? Math.max(far - dz, -.3) : clamp(want - dz, 0, .24); }
      else if (this.aimV && this.aimW > 0 && foot && !m.vy) { const dy = this.aimV.y - q[KI.py], far = Math.sqrt(Math.max(.1, .7 - dy * dy)); this.roomT = m.turn?.[3] ? clamp(q[KI.pz] - this.aimV.z - far, 0, .22) : clamp(far - (this.aimV.z - q[KI.pz]), -.22, 0); }
      if (on && ok && m.pt && !m.vy && (!this.hitDone || foe.pin)) body = { elbow: this.f > 0 ? 9 : 6, knee: this.f > 0 ? 15 : 12, head: 4, sho: this.f > 0 ? 8 : 5 }[m.pt]; if (m.pt && !body && this.aimW > .9) this.roomT = this.room;
      cut = !G.noSteer && t >= m.s - (sure ? 2 : 8) && t <= m.s + m.a && ok && m.w && m.limb === 'w' && !m.chainy && !m.orbit && !m.vy && (!this.hitDone || m.multi || foe.pin);
      if (this.aimV && this.aimW > 0 && 'lrab'.includes(m.limb)) { const l = m.limb; aim = { limb: this.f > 0 ? l : { l: 'r', r: 'l', a: 'b', b: 'a' }[l], v: this.aimV, w: this.aimW * .98, over: m.aim === 'chin' ? -.3 : .55 }; }
    }
    let lead = 0; if (this.st === 'atk') { // elbows, knees, heads and shoulders: this strike's true reach is known, so the body steps in early and arrives on time
      const m = this.part(t), e = OUT[this.o.id + m.id]; if (e && m.pt && !m.vy && t >= m.s - 8 && t <= m.s + m.a && (!this.hitDone || foe.pin) && Math.abs(foe.x - this.x) < m.reach + .5 && foe.y < 1.1 && foe.st !== 'down') {
        const y = this.y + e[1] * this.o.scale, fx = foe.face(m.aim, y, this.z, this.f) ?? foe.contact(m.aim, this.f).x, R = clamp(e[0] - ((fx - this.x) * this.f + .02) / this.o.scale, -.3, .32) * _ss((t - m.s + 8) / 7.5); lead = 1; const r0 = this.room; this.room += (R - r0) * (1 - Math.exp(-dt * 45)); q[KI.pz] += r0 - this.room; this.roomT = this.room; } }
    if (meet !== null) { lead = 1; const r0 = this.room; this.room += (meet - r0) * (1 - Math.exp(-dt * 50)); q[KI.pz] += r0 - this.room; this.roomT = this.room; }
    if (!body && !lead) this.room += (this.roomT - this.room) * (1 - Math.exp(-dt * (this.roomT ? 34 : 18)));
    { const st = this.st, L = st === 'launch' ? [this.flipV ? .8 : .72, .09] : st === 'down' ? [.8, .05] : st === 'crumple' ? [clamp((t - 8) / 14, 0, .75), .1] : st === 'hit' && t < 12 ? [.4 * (this.hpw || 1), .14] : st === 'daze' || st === 'stagger' ? [.45, .12] : [0, .3]; this.spun(dt); this.seat(); this.limp.run(this, q, dt, L[0], L[1]); }
    const w = this.arms, armed = this.armed(), hand = this.f > 0 ? 'r' : 'l'; w.draw = clamp(w.draw + dt * (armed ? 11 : -5.5), 0, 1); const two = w.w.two && this.twoHand(); this.wtw = clamp(this.wtw + dt * (two && armed ? 9 : -9), 0, 1);
    if (w.draw > .3 && q[KI.ww] < .5 && this.st !== 'atk' && this.st !== 'win') { q[KI.ww] = .85 * w.draw; }
    applyPose(this.B, q, aim, this.y > .15, w.draw > .05 ? { hand, two: w.w.two, tw: this.wtw * w.draw } : null, this.mo.sw, dt); this.seat(); this.g.updateMatrixWorld(true);
    if (body || cut) { // elbows, knees, heads, shoulders and blades: move until that part meets the surface
      const m = this.part(t), c = foe.contact(m.aim, this.f), k = this.aimW, sc = this.o.scale, tw = w.draw > .05 ? { hand, two: w.w.two, tw: this.wtw * w.draw } : null; let ch = 0; const add = (l, x, y, z, lim) => { if (this.steerL !== l) { if (this.steerL) return; this.steerL = l; rv.set(0, 0, 0); } const a = rv.clone(); rv.add(V(x, y, z).multiplyScalar(k)).clampLength(0, lim); { const o = this.steerD ||= V(), n = V().subVectors(rv, a), g = n.clone().sub(o).clampLength(0, cut ? .045 : .035); n.copy(o).add(g).clampLength(0, cut ? .12 : .09); rv.copy(a).add(n); o.copy(n); } q[KI[l + 'x']] += rv.x - a.x; q[KI[l + 'y']] += rv.y - a.y; q[KI[l + 'z']] += rv.z - a.z; ch = 1; };
      if (cut && WPN.on) { // the nearest stretch of the weapon is steered onto the body
        const g = this.toLocal(c), d = V(0, 0, 1).applyQuaternion(WPN.q), u = clamp(V().subVectors(g, WPN.p).dot(d), w.w.r0, w.w.len * .96), e = g.sub(WPN.p).addScaledVector(d, -u), n = e.length(), ex = n - (m.aim === 'head' || m.aim === 'chin' ? .05 : m.aim === 'shin' ? .04 : .09); if (ex > .01 && ex < .5) { e.multiplyScalar(ex / n * clamp((t - m.s + 9) / 8, .15, 1) / Math.max(k, .01)); add(hand, e.x, e.y, e.z, sure ? .07 : .24); if (sure) ch = 1; else if (u > w.w.len * .95 && e.z > 0) { const r0 = this.room; this.room = clamp(r0 - e.z * k * .7, -.3, .3); q[KI.pz] += r0 - this.room; } } else if (!sure && w.kind === 'hammer' && u < .6 && t < m.s + 1) { const r0 = this.room; this.room = Math.min(.32, r0 + Math.min(.075, (.6 - u) * .4) * d.z); q[KI.pz] += r0 - this.room; ch = 1; } this.roomT = this.room; }
      if (body) { const p = this.bone(body), dz = clamp((c.z - p.z) * -this.f / sc, -.09, .09), dy = (c.y - p.y) / sc; if (m.pt === 'elbow' && Math.abs(dy) > .03) add(this.f > 0 ? 'r' : 'l', 0, dy * .8, 0, .3);
        const fx = foe.face(m.aim, p.y, c.z * .6 + p.z * .4, this.f) ?? foe.face(m.aim, c.y, c.z, this.f); if (fx !== null) { const out = this.tipOut(body), er = ((fx - p.x) * this.f - out + .02) / sc, r0 = this.room, s0 = this.slip || 0, lim = (t >= m.s - 1 ? .1 : lead ? .02 : .06) * Math.min(1, dt * 60); this.room = clamp(r0 - clamp(er * k, -lim, lim), -.3, .32); this.slip = clamp(s0 + clamp(dz * k * .6, -.035, .035), -.12, .12); if (t >= m.s && !G.noLearn) OUT[this.o.id + m.id] ||= [((p.x - this.x) * this.f + out) / sc + r0, (p.y - this.y) / sc]; q[KI.pz] += r0 - this.room; q[KI.px] += this.slip - s0; ch = 1; } }
      if (ch) { applyPose(this.B, q, aim, this.y > .15, tw, this.mo.sw, 1e-5); this.seat(); this.g.updateMatrixWorld(true); } }
    if (!body && this.slip) this.slip *= Math.exp(-dt * 14); if (!cut && !body && this.steerL) { this.steerD?.set(0, 0, 0); rv.multiplyScalar(Math.exp(-dt * 14)); if (rv.length() < .003) this.steerL = null; }
    this.b.hurt.value += (clamp(1 - this.hp / this.o.hp, 0, 1) - this.b.hurt.value) * .1;
    w.gone = this.gone || 0; const m = this.st === 'atk' ? this.mv : null; let hook = null, ext = 0;
    if (m && m.chainy) { const s = m.s, up = clamp((t - s + 6) / 6, 0, 1), gap = Math.abs(foe.x - this.x), L = Math.min(m.reach * this.o.scale, this.hitDone ? gap : 9) * (t < s + m.a ? up : Math.max(.25, 1 - (t - s - m.a) / 14)); ext = up;
      if (m.orbit) { const a = t * .42; hook = V(this.x + Math.cos(a) * 1.25 * up, (m.low ? .3 : 1.95) + (m.low ? .04 : .12) * Math.sin(a), Math.sin(a) * 1.25 * up); }
      else if (t > s - 7) { const c = foe.contact(m.aim, this.f); hook = V(this.x + this.f * Math.max(L, .35), lerp(1.35, m.pull && this.hitDone ? c.y : { head: 1.6, shin: .18 }[m.aim] ?? 1.2, up), 0); } }
    w.place(this.f > 0 ? 'R' : 'L', dt, ext, hook);
    if (this.st === 'atk' && dt > .004) { const e = this.strike(); if (this.sk && this.skM === this.mv) (this.strikeV ||= V()).multiplyScalar(.4).add(e.clone().sub(this.sk).divideScalar(dt).multiplyScalar(.6)); else this.strikeV = null; this.sk = e.clone(); this.skM = this.mv; }
    // glowing arc on fast strikes
    const act = m && t >= m.s * (m.w ? .66 : .7) && t <= m.s + Math.min(m.a, m.multi ? 99 : m.a) + 3; let A0, A1; if (act && m.w && !m.chainy && m.limb === 'w') { A0 = w.tip(w.w.r0 + (w.w.len - w.w.r0) * .35); A1 = w.tip(); } else if (act && (m.heavy || m.rk >= 4) && !m.w && m.dmg) { const e = this.strike(); A1 = e; A0 = e.clone().lerp(this.bone(2), .22); }
    w.streak(!!A1, A0, A1, m && m.w && this.temper ? this.temper.col : this.blow && m && (m.w || m.rk >= 4) ? AURA[this.blow.fx][1].map(v => v * 1.2) : m && m.fire ? [1, .42, .08] : this.look && m && (m.w || m.rk >= 4) ? AURA[this.look.aura][1].map(v => v * 1.15) : m && m.w ? [.95, .98, 1] : [.5, .42, .3]);
    this.cloth(dt);
  }
  easeIn(on) { return Math.min(1, .09 + on * on * 1.6); } // slide into a recording, then follow it exactly
  whirl(m, t) { const [p, q, n, r, z] = m.turn, e = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; return n * 6.28319 * (Math.abs(n) > 1 ? clamp((t - p) / (q - p), 0, 1) : e((t - p) / (q - p)) - (r ? e((t - r) / (z - r)) : 0)); } // r, z: turns back the way it came
  spun(dt) { // whatever turn is left over unwinds like a real body: it gathers speed, then settles
    const D = (this.st === 'launch' || this.st === 'down') && this.drop, to = D && D.turn ? D.d * Math.PI : 0, w = this.st === 'atk' ? 30 : this.st === 'launch' || this.st === 'down' || this.st === 'rise' ? 13 : 17, h = Math.min(dt, 1 / 20), d = (this.tw || 0) - to, v = this.twv || 0, e = Math.exp(-w * h), k = (v + w * d) * h; this.twv = (v - w * k) * e; this.tw = to + (d + k) * e; if (!to && Math.abs(this.tw) < .004 && Math.abs(this.twv) < .05) this.tw = this.twv = 0;
  }
  // changing sides is a turn on the feet, past the camera, not a flip in one frame
  pivot() { this.tw = clamp((this.tw || 0) - this.f * Math.PI, -3.3, 3.3); this.twv = 0; this.pv = -(this.pv || 0); this.pvt = 1; this.from = this.p.slice(); }
  // the body speeds up and slows down instead of jumping to full pace. Only what is drawn: reach and distance are untouched
  glide(dt) {
    const x = this.x; if (dt < .004) return x + (this.gd || 0); const h = Math.min(dt, 1 / 24); if (this.gx === undefined || Math.abs(x - this.gx) > .4) { this.gx = x; this.gu = this.gd = 0; return x; }
    const cap = ['hit', 'launch', 'stagger', 'guard', 'crumple', 'held'].includes(this.st) ? 240 : 62, d = this.gd, back = -Math.sign(d) * Math.min(Math.abs(d) * .3 / h, .75 * Math.sqrt(2 * cap * Math.abs(d))); this.gu += clamp((x - this.gx) / h + back - this.gu, -cap * h, cap * h); this.gd = clamp(this.gx + d + this.gu * h - x, -.13, .13); this.gx = x; return x + this.gd;
  }
  pose(dt, foe) { const x = this.x, fx = foe.x; this.x = this.glide(dt); foe.x += foe.gd || 0; this.shape(dt, foe); this.x = x; foe.x = fx; }
  seat() { // place the body, including whole-body spins and flips
    const m = this.st === 'atk' ? this.mv : null, t = this.t, e = u => u * u * (3 - 2 * u); let yaw = this.f * Math.PI / 2, a = this.st === 'launch' ? this.ang : 0; if (this.tw) yaw += this.tw;
    if (m && m.turn) yaw += this.f * this.whirl(m, t);
    if (m && m.flip) { const [p, q, n] = m.flip, u = clamp((t - p) / (q - p), 0, 1); a = -this.f * n * 6.28319 * e(u); }
    const h = .92 * this.o.scale; this.g.position.set(this.x + Math.sin(a) * h, this.y + h - Math.cos(a) * h, this.z); this.g.quaternion.setFromAxisAngle(_.n.set(0, 0, 1), a).multiply(_.q2.setFromAxisAngle(_.n.set(0, 1, 0), yaw + (Closet.live ? G.spin || 0 : 0)));
  }
  cast(mat) { // turn to iron, or to anything else
    const m = mat || new THREE.MeshStandardMaterial({ color: 0xb98a45, metalness: 1, roughness: .32, envMapIntensity: 1.7 }); if (this.frozen) this.thaw(); this.frozen = 1; this.fall = 0; this.cx = this.x; this.cy = this.y; this.old = []; this.g.traverse(e => { if (e.isMesh) { this.old.push([e, e.material]); e.material = m; } }); for (const c of this.b.cloth) { this.old.push([c.mesh, c.mesh.material]); c.mesh.material = m; } this.arms.trail.visible = false;
    this.thaw = () => { for (const [e, x] of this.old) e.material = x; this.frozen = 0; this.thaw = null; for (const c of this.b.cloth) { c.mesh.position.set(0, 0, 0); c.mesh.rotation.set(0, 0, 0); } };
  }
  stand() { const a = this.fall; if (!a) { this.seat(); for (const c of this.b.cloth) c.mesh.position.set(this.x - this.cx, this.y - this.cy, 0); this.g.updateMatrixWorld(true); return; } const w = -G.winner.f * a; this.seat(); const q = _.q.setFromAxisAngle(_.n.set(0, 0, 1), w); this.g.position.set(this.x, 0, this.z); this.g.quaternion.premultiply(q); for (const c of this.b.cloth) { const p = V(this.x, 0, 0); c.mesh.quaternion.copy(q); c.mesh.position.copy(p).sub(p.clone().applyQuaternion(q)); } this.g.updateMatrixWorld(true); }
  armed() { return this.st === 'atk' ? !!this.mv.w : this.armT > 0; }
  twoHand() { return this.st === 'atk' ? this.mv.w !== 1 : this.armT > 0 && this.free(); }
  cloth(dt) {
    { const l = this.b.lag.value, k = 1 - Math.pow(.002, dt), vx = clamp((this.x - (this.lx ?? this.x)) / Math.max(dt, .004), -7, 7), vy = clamp((this.y - (this.ly ?? this.y)) / Math.max(dt, .004), -6, 6); this.lx = this.x; this.ly = this.y; l.z += (-vx * this.f * .045 - l.z) * k; l.y += (-vy * .035 - l.y) * k; } // wings, tails and crests drag behind the body
    if (this.look && dt > .001 && !G.lite) arena.aura(this, this.look.aura, dt);
    const s = this.o.scale, W = this.o.w, k = this.caps ||= Array.from({ length: 7 }, () => new Float32Array(8)), P = [0, 2, 3, 4, 11, 12, 13, 14, 15, 16].reduce((m, i) => (m[i] = this.bone(i), m), {}), hd = V(0, .1, 0).applyMatrix4(this.B[4].matrixWorld);
    [[P[11], P[12], .098], [P[12], P[13], .07], [P[14], P[15], .098], [P[15], P[16], .07], [P[0], P[2], .142 * W], [P[2], P[3], .125 * W], [P[4], hd, .095]].forEach(([a, b, r], i) => { const c = k[i]; c[0] = a.x; c[1] = a.y; c[2] = a.z; c[3] = b.x; c[4] = b.y; c[5] = b.z; c[6] = r * s; c[7] = a.distanceToSquared(b) || 1e-6; });
    let kc = k; if (this.b.cloth.some(c => c.d.cape)) { // capes also have to clear the shoulder blades, the seat and whatever armour is on them
      kc = this.capsC ||= [...k.map(() => new Float32Array(8)), new Float32Array(8), new Float32Array(8)]; const pad = .022 * s; k.forEach((c, i) => { kc[i].set(c); kc[i][6] += pad; });
      [[2, .11, -.03, -.045, .118], [0, .085, -.05, -.05, .125]].forEach(([b, x, y, z, r], i) => { const M = this.B[b].matrixWorld, a = V(x * W, y, z).applyMatrix4(M), e = V(-x * W, y, z).applyMatrix4(M), c = kc[7 + i]; c[0] = a.x; c[1] = a.y; c[2] = a.z; c[3] = e.x; c[4] = e.y; c[5] = e.z; c[6] = r * W * s + pad; c[7] = a.distanceToSquared(e) || 1e-6; });
    }
    for (const c of this.b.cloth) c.step(dt, c.d.cape ? kc : k);
  }
  ref(p) { if (this.f > 0) return p; if (p === this.hitP) return mirror(p); p.m ||= mirror(p); return p.m; }
  // a light map of the real outer surface (skin, armour, gloves, boots), so blows meet what you see and not the joint inside it
  hull() {
    if (this.b.hull) return this.b.hull; const H = this.b.hull = {}, L = {}, v = V(), GR = { h: [4, 3], c: [2, 5, 8, 1, 0], g: [1, 0, 2], s: [11, 12, 13, 14, 15, 16] }; for (let i = 0; i < 17; i++) L[i] = [];
    this.g.traverse(m => { const g = m.isSkinnedMesh && m.geometry, a = g && g.attributes; if (!g || !a.skinIndex || !m.visible) return; const n = a.position.count, seen = new Uint8Array(n), I = g.index ? g.index.array : null; if (I) for (let i = 0; i < I.length; i++) seen[I[i]] = 1; for (let i = 0; i < n; i += 2) { if (I && !seen[i] || a.aSway && a.aSway.array[i] > .02) continue; let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = a.skinWeight.array[i * 4 + k]; if (q > w) { w = q; b = a.skinIndex.array[i * 4 + k]; } } if (L[b]) L[b].push([m, i]); } });
    const pick = (bs, max) => { const all = bs.flatMap(b => L[b].map(p => [b, ...p])), st = Math.max(1, all.length / max), o = []; for (let i = 0; i < all.length; i += st) { const [b, m, k] = all[i | 0]; v.fromBufferAttribute(m.geometry.attributes.position, k).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[b]); o.push([b, v.x, v.y, v.z]); } return o; };
    for (const k in GR) H[k] = pick(GR[k], k === 'c' ? 640 : 420); for (const b of [4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16]) H[b] = pick([b], 90); return H;
  }
  face(aim, y, z, dir) { // how far out the surface in front of this height reaches, towards the attacker
    let best = null; const R = aim === 'shin' ? .0049 : .0036; for (const [b, x0, y0, z0] of this.hull()[{ head: 'h', chin: 'h', chest: 'c', gut: 'g', ribs: 'g', shin: 's' }[aim] || 'c']) { const e = this.B[b].matrixWorld.elements, dy = e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13] - y, dz = e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14] - z; if (dy * dy + dz * dz > R) continue; const x = -dir * (e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12]); if (best === null || x > best) best = x; } return best === null ? null : -dir * best;
  }
  tipOut(b) { let o = 0; const e = this.B[b].matrixWorld.elements; for (const [, x, y, z] of this.hull()[b] || []) o = Math.max(o, (e[0] * x + e[4] * y + e[8] * z) * this.f); return o; } // how far fist, boot, elbow or knee sticks out past its joint
  contact(aim, dir) { // a surface point on this body facing the attacker
    const bn = { head: 4, chin: 4, chest: 2, gut: 1, ribs: 2, shin: this.f > 0 ? 12 : 15 }[aim], v = this.bone(bn), s = this.o.scale; const o = { head: [.09, .06], chin: [.07, -.02], chest: [.12, .04], gut: [.11, .03], ribs: [.13, -.1], shin: [.05, -.3] }[aim]; v.x -= dir * o[0] * s; v.y += o[1] * s; if (aim === 'shin') v.y = Math.max(v.y, .1); return v;
  }
  strike() { const mv = this.part(), l = mv.limb, R = this.f > 0; if (l === 'w') return this.arms.tip(this.arms.w.len * .85); if (l === 'x') return this.bone({ elbow: R ? 9 : 6, head: 4, knee: R ? 15 : 12, sho: R ? 8 : 5 }[mv.pt] ?? 2); const L = (l === 'l' || l === 'a') === this.f > 0; return this.bone(l === 'l' || l === 'r' ? (L ? 7 : 10) : (L ? 13 : 16)); }
}

/* ---------- hits ---------- */
const buzz = ms => { try { !G.novib && navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(ms); } catch (e) { } };
function tryHit(a, d) {
  let m = a.part(); if (m.multi && a.t >= m.multi[m.multi.length - 1] && m.last) m = { ...m, ...m.last };
  const gap = (d.x - a.x) * a.f, dy = d.y - a.y; if (a.chase && m.air) { if (Math.abs(d.x - a.x) > 1.7 || Math.abs(dy) > 1.5) return; land(a, d, m, a.strike()); return; } if (gap < (m.turn || m.orbit ? -m.reach : -.1) || gap > m.reach * a.o.scale + .04) return; if (dy > 1.1 || dy < -1.5) return;
  if (d.dummy) return; if (G.mode === 'cine' || G.mode === 'scene') { a.hitDone = 'hit'; const at = a.strike().lerp(d.contact(m.aim, a.f), .5); arena.impact(at, a.f, .9, 'head'); Sound.hit(2); G.stop = 5; G.shake = .5; d.jolt(-10, 9, 5); if (m.launch) fling(d, a, m.launch, 1.2, 1); else if (m.pull) d.set('hit', { stun: 99, vx: -a.f * (gap - .92) / .119, re: 'hitBody' }); else if (m.blast) fling(d, a, 3.6, m.push * 1.4, 1); else if (d.st !== 'launch') d.set('hit', { stun: 99, vx: a.f * .6, re: m.re || 'hitHigh' }); return; }
  // two blades meeting
  if (m.w && d.st === 'atk' && d.mv.w && m.rk < 5 && d.mv.rk < 5 && !d.hitDone && d.mv.dmg && d.t >= d.mv.s - 4 && d.t <= d.mv.s + d.mv.a && d.f !== a.f && gap > .5) { a.hitDone = d.hitDone = 'clash'; const at = a.strike().lerp(d.strike(), .5); at.y = clamp(at.y, .8, 1.7); arena.sparks(at, 40); Sound.parry(); Sound.blade(2); G.stop = 9; G.shake = .5; buzz(25); for (const f of [a, d]) f.set('guard', { stun: 16, vx: -f.f * 4 }); call(a, 'Clash'); if (!a.cpu || !d.cpu) G.score += 100; return; }
  land(a, d, m, a.strike());
}
function fling(d, a, vy, vx, flips) { d.set('launch', { vy, vx: a.f * vx, y: Math.max(d.y, .02) }); d.flip(flips, a.f); }
const burst = (x, y, c, k = 1) => arena.ring(V(x, y, .1), c, k);
function breaker(d, a) { // knock the attacker away and take back the fight
  const up = d.y > .12; d.set(up ? 'jump' : 'idle', { y: d.y, vy: up ? 1.6 : 0, vx: up ? -d.f * .9 : 0, ang: 0, flipV: 0, juggle: 0, chase: 0, air: 0, inv: 34 }); endCombo(a); a.set('stagger', { stun: 34, vx: -a.f * 6.5, y: 0, vy: 0 }); d.glow = 1; G.stop = 10; G.slow = .5; G.slowT = 18; G.zoom = 1; G.focus = d; G.shake = 1; burst(d.x, 1.1, 0x7fd8ff, 1.3); arena.sparks(V(d.x + d.f * .4, 1.2, 0), 40); Sound.play('st_perfect', .9) || Sound.parry(); Sound.hit(3); buzz([20, 30, 60]); banner('Breaker', 650); if (!d.cpu) { G.score += 300; tally('breaker'); }
}
function amplify(a, d) { // spend a slice of Fury to turn a special into a launcher
  a.meter -= 30; const big = 7 * a.o.pow * (a.cpu ? a.cpu.dmg : 1) * Math.max(.4, Math.pow(.93, a.combo)); d.hp = Math.max(1, d.hp - big); a.comboDmg += big; a.combo++; a.comboT = 80; a.t = Math.max(a.t, a.mv.T - 14); a.lag = 0; const c = a.mv.fire || a.o.id === 'smelter' ? 0xff8a2a : 0xffd98a;
  d.set('launch', { vy: 5.1, vx: a.f * .8, y: Math.max(d.y, .02), juggle: Math.min(d.juggle, 2), bounce: 0 }); d.flip(1, a.f); G.stop = 11; G.slow = .45; G.slowT = 22; G.zoom = 1; G.focus = d; G.shake = 1; burst(d.x, 1, c, 1.5); arena.impact(V(d.x - a.f * .1, 1.15, 0), a.f, 1.2, 'body'); arena.embers(V(d.x, 1, 0), 30, 3); slamFx(d.x); Sound.play('st_combo', .8); Sound.hit(3); call(a, 'Amplified'); if (!a.cpu) { G.score += 300; tally('amplify'); }
}
function escape(d, a) { for (const f of [a, d]) { f.set('guard', { stun: 18, vx: -f.f * 4.2 }); f.hold = 0; } Sound.parry(); arena.sparks(V((a.x + d.x) / 2, 1.3, 0), 16); G.stop = 6; call(d, 'Escaped'); buzz(20); if (!d.cpu) tally('escape'); }
function thrown(d, a) { // over the hip and into the floor
  const dmg = 12 * a.o.pow * (a.cpu ? a.cpu.dmg : 1) * (a.gassed ? .6 : 1); a.combo = 1; a.comboDmg = dmg; a.comboT = 40; a.seq = ['grab']; d.hp -= dmg; d.meter = Math.min(100, d.meter + 9); a.meter = Math.min(100, a.meter + 10); G.stop = 5; Sound.hit(2); Sound.whoosh(2); Sound.grunt(d, 1); buzz(40); G.shake = .5; a.hold = 34; if (!a.cpu) { G.score += 200; tally('throw'); } else if (!d.cpu) G.sore.throw = (G.sore.throw || 0) + 1;
  if (d.hp <= 0) { ko(a, d, MOVES.grab); return; } const w = a.x * -a.f > 3.4 ? 1 : -1; fling(d, a, 3.9, w * 2.7, 1); d.juggle = 9; d.wall = 0;
}
const blow = (a, d, m) => { const v = a.strikeV, n = v && !m.shot ? Math.hypot(v.x, v.y, v.z) : 0, side = m.limb === 'l' || m.limb === 'a' ? 1 : -1; return reactTo(m, d, n > .4 ? -v.z / n : -side * .4, n > .4 ? v.y / n : 0); };
function land(a, d, m, from) {
  const shot = m.shot; if (d.inv > 0 || d.st === 'down' || d.st === 'rise' || d.st === 'crumple' || d.st === 'win' || d.frozen) return false;
  if (m.grab) { if (d.y > 0 || !['idle', 'block', 'crouch', 'atk', 'taunt', 'stagger', 'charge'].includes(d.st) || (d.st === 'atk' && d.arm > 0 && d.mv.armor)) return false; a.hitDone = 'hit'; d.set('held', { x: clamp(a.x + a.f * .74, -4.6, 4.6), vx: 0, grabbed: 0 }); a.hold = 60; Sound.play('step', .5); Sound.hit(0); G.stop = 3; call(a, 'Throw'); return true; }
  if (d.st === 'held' || a.hold > 0 && m.id === 'grab') return false; if (d.y > .55 && m.lv === 'low') return false; if ((m.id === 'jab' || m.lv === 'high') && d.st === 'crouch') return false; if (d.st === 'launch' && d.juggle >= (a.chase && m.air ? 9 : 6) && a.fury < 0) return false;
  const at = from.clone().lerp(d.contact(m.aim, a.f), .6), done = v => { if (!shot) { a.hitDone = v; if (!m.grab && !d.pin && G.mode === 'fight') d.pin = { n: 9, x: d.g.position.x }; } return v; };
  if (G.mode === 'finish') { done('hit'); arena.impact(at, a.f, 1, 'head'); G.finish = 0; ko(a, d, m); return true; }
  if (d.st === 'atk' && d.mv.counter && d.t >= d.mv.counter[0] && d.t <= d.mv.counter[1] && a.fury < 0) { done('block'); arena.sparks(at, 24); Sound.parry(); G.stop = 8; G.slow = .5; G.slowT = 20; G.zoom = 1; G.focus = d; if (!shot) a.set('stagger', { stun: 46, vx: 0 }); d.attack(d.mv.counter[2]); call(d, 'Read'); return true; }
  const tp = a.fury < 0 && (m.w || shot) ? a.temper : null; if (tp?.crush && m.w && !m.crush) m = { ...m, crush: 1 }; const blocking = (d.st === 'block' || d.st === 'guard') && d.grounded && !(m.lv === 'low' && !d.low) && !(m.lv === 'over' && d.low);
  if (blocking) {
    done('block');
    if (d.bT <= 9 && a.fury < 0) { d.meter = Math.min(100, d.meter + 18); if (!shot) a.set('stagger', { stun: 50, vx: -a.f * 1.6 }); d.set('idle'); Sound.parry(); arena.impact(at, a.f, .5, 'block'); arena.sparks(at, 14); G.stop = 7; G.slow = .55; G.slowT = 14; buzz(20); call(d, 'Perfect block'); d.wind = Math.min(100, d.wind + 35); d.gassed = 0; if (!d.cpu) tally('perfect'); if (d.temper?.storm && a.hp > 0) { a.hp = Math.max(1, a.hp - 3); arena.themed(a.bone(2), 'volt', 30, d.f); arena.ring(V(a.x, 1.1, .1), 0x5fe8ff, .9); Sound.play('sp_heat', .5); } return true; }
    if (m.gb) { d.openUp(a, m, at); return true; }
    d.set('guard', { stun: m.crush ? 26 : 13 + (m.heavy ? 5 : 0), vx: a.f * m.push * 1.1 }); d.hp = Math.max(1, d.hp - m.dmg * (m.crush ? .3 : .1)); d.meter = Math.min(100, d.meter + 4); a.meter = Math.min(100, a.meter + 2); d.wind = Math.max(8, d.wind - 2); d.jolt(1.5, 0, 1.2); m.w || shot ? arena.sparks(at, 12) : arena.impact(at, a.f, .2, 'block'); m.w ? Sound.clang() : Sound.block(); G.stop = 3; buzz(8); return true;
  }
  const armored = d.st === 'atk' && d.arm > 0 && d.t >= d.mv.armor[0] && d.t <= d.mv.armor[1] && a.fury < 0 && m.rk < 5;
  done('hit'); const counter = (d.st === 'charge' || d.st === 'atk' && d.t < d.mv.s + 2) && !armored, dizzy = d.st === 'stagger', punish = d.st === 'atk' && !counter && !armored && d.t >= d.mv.s + 2 && a.fury < 0, going = a.comboT > 0 && ['hit', 'launch', 'stagger'].includes(d.st); a.combo = going ? a.combo + 1 : 1; if (a.combo === 1) { a.comboStart = G.clock; a.comboDmg = 0; a.seq = []; d.wall = 1; d.slams = 0; } if (a.fury < 0 && !(m.multi && a.seq[a.seq.length - 1] === m.id)) a.seq.push(m.id);
  let bonus = 0; const nm = a.fury < 0 && !shot && a.combo >= a.str.length && COMBO[a.o.id][a.str.join('>')]; if (nm) { const old = a.named?.includes(nm); a.named = [...(a.named || []), nm].slice(-3); bonus = old ? 0 : 3 + a.str.length; call(a, nm); a.meter = Math.min(100, a.meter + (old ? 2 : 12)); G.slow = .6; G.slowT = 12; if (a.str.length > 3 && !old) { burst(at.x, at.y, a.o.id === 'voss' ? 0x38d8ff : a.o.id === 'sol' ? 0xff3a50 : 0xffb648, 1.25); arena.embers(at, 22, 2.6); G.shake = 1; G.slow = .4; G.slowT = 20; G.zoom = 1; G.focus = d; buzz([20, 20, 50]); } if (!a.cpu) { G.score += 500; tally('named'); discover('named', a.o.id + ':' + nm, nm); } }
  const str5 = a.str.length >= 5 && m.rk === 3, crush = !shot && !m.multi && a.fury < 0 && !armored && (m.heavy || m.id === 'upper') && (counter || punish || str5) && !a.big[m.id] && G.mode === 'fight'; if (crush) a.big[m.id] = 1;
  const scale = Math.max(.3, Math.pow(.9, a.combo - 1)) * (counter ? 1.3 : punish ? 1.2 : 1) * (crush ? 1.4 : 1) * (a.cold || 1) * (G.rule?.hit || 1) * (a.gassed ? .5 : 1) * (dizzy ? 1.15 : 1) * a.o.pow * (a.cpu ? a.cpu.dmg : 1) * (a.fury >= 0 ? .85 : 1) * (a.perk ? a.perk.mul(a, d, counter || punish) : 1), dmg = (m.dmg * .69 + bonus * .85) * scale * (armored ? .6 : 1) * (tp?.dmg || 1); d.hp -= dmg; a.perk?.hit(a, dmg); if (a.cpu && !d.cpu && a.combo === 1) { const k = punish ? 'swing' : counter ? 'counter' : m.lv === 'low' && d.st === 'block' ? 'low' : ''; if (k) G.sore[k] = (G.sore[k] || 0) + 1; } if (tp) { if (tp.burn) d.burn = 120; if (tp.chill) d.chill = 100; if (tp.leech && a.hp > 0) a.hp = Math.min(a.o.hp, a.hp + dmg * .22); if (tp.coin && !a.cpu && (a.shaken = (a.shaken || 0) + 1) <= 25) { G.shaken = a.shaken; arena.coins(at, 2); } arena.themed(at, tp.fx, 6, a.f); } a.comboDmg += dmg; a.comboT = 62;
  if (!a.cpu && a.fury < 0 && !shot && a.cutOf !== a.atkN) { a.cutOf = a.atkN; if (m.w && m.rk < 4 && !m.air) { tally('blade'); if (m.rk === 3 && a.str.length > 3) tally('armed'); } if (KIT[a.o.id].ffp?.includes(m.id) || KIT[a.o.id].ffk?.includes(m.id)) tally('rush'); }
  if (!a.cpu) { if (m.rk === 4 && !m.grab && a.fury < 0 && a.spOf !== a.atkN) { a.spOf = a.atkN; tally('special'); } if (a.fury === 2 && a.furyOf !== a.atkN) { a.furyOf = a.atkN; tally('fury'); } }
  if (a.fury < 0) a.meter = Math.min(100, a.meter + 3 + m.dmg * .5); d.meter = Math.min(100, d.meter + dmg * .75);
  const hd = m.aim === 'head' || m.aim === 'chin', pw = clamp(m.dmg / 12, .3, 1), side = m.limb === 'l' || m.limb === 'a' ? 1 : -1; arena.impact(at, a.f, pw, hd || m.blade ? 'head' : 'body'); if (m.fire || m.hot) arena.embers(at, 16); if (a.look && !a.blow) arena.themed(at, a.look.aura, 5 + pw * 16 | 0, a.f); Glory.hit(a, at, pw, crush); const wh = m.limb === 'w' && Sound.play('ht_' + a.o.weapon, .85); if (m.blade && !wh) Sound.slice(); Sound.hit((m.snd ?? 1) + (counter ? .4 : 0)); if (m.launch || pw > .95) Sound.play('ooh', .35); if (a.combo === 5) Sound.voice(a, 'combo', .5); if (d.hp > 0 && d.hp < d.o.hp * .25 && !d.lowSaid && !d.mv) { d.lowSaid = 1; Sound.voice(d, 'low'); } buzz(12 + pw * 30);
  G.stop = Math.round((m.multi ? 2 : 2.5 + pw * 4) + (counter ? 2 : 0)); G.hurt = d; Sound.grunt(d, pw); d.hpw = .62 + pw * .5 + (counter ? .1 : 0); d.next = blow(a, d, m); G.shake = Math.max(G.shake, pw * .5); if (hd) d.jolt(m.launch ? -16 : -11 * pw - 3, d.next.d * 11 * pw, -3 * pw); else d.jolt(5 * pw, d.next.d * 4 * pw, 9 * pw);
  if (!a.cpu) G.score += Math.round(dmg * 10 * (1 + a.combo * .15)); if (counter && !crush) call(a, 'Counter hit'); else if (punish && !crush && a.combo === 1) call(a, 'Punish'); if (!a.cpu) { if (counter) tally('counter'); if (punish) tally('punish'); }
  if (crush) { call(a, 'Crushing hit'); G.stop = 13; G.slow = .32; G.slowT = 26; G.zoom = 1; G.focus = d; G.shake = 1; burst(at.x, at.y, 0xff5a3c, 1.4); arena.impact(at, a.f, 1.4, 'head'); arena.sparks(at, 26); Sound.play('st_counter', .9); Sound.hit(3); Sound.play('ooh', .5); buzz([30, 20, 70]); if (!a.cpu) { G.score += 400; tally('crush'); } }
  if (d.hp <= 0) { ko(a, d, m); return true; }
  if (armored) { d.arm = 0; call(d, 'Armour'); return true; }
  if (m.then) a.then = 1;
  if (m.launch && !a.cpu && m.id === 'upper') foreman();
  if (m.freeze && !(d.y > 0) && d.st !== 'launch' && a.iceN !== a.comboId()) { a.iceN = a.comboId(); d.set('stagger', { stun: 74, vx: 0 }); d.iced = 74; arena.frost(V(d.x, 1.1, 0), 50); arena.ring(V(d.x, 1.1, .1), 0x9fe8ff, .9); Sound.play('iron', .7) || Sound.parry(); call(a, 'Frozen'); return true; }
  d.iced = 0;
  if (m.pull) { d.set('hit', { stun: m.hs, vx: -a.f * Math.max(0, Math.abs(d.x - a.x) - .92) / .119, re: 'hitBody', y: 0, vy: 0, ang: 0, flipV: 0 }); return true; }
  const air = d.y > 0 || d.st === 'launch';
  if (m.launch || m.trip || air || (m.blast && (m.heavy || m.rk > 3)) || a.combo >= 16) {
    const j = d.st === 'launch' ? d.juggle + 1 : 1; let vy = m.launch ? (j > 1 ? Math.min(m.launch, 4.2 - j * .22) : m.launch) : m.trip ? 2.5 : m.blast ? 3.2 : 3.3 - j * .15, vx = a.f * (m.trip ? .4 : m.blast ? 2.2 + m.push * .8 : .9 + m.push * .18), bounce = 0;
    if (G.mode === 'fight') vy = Math.min(vy, Math.sqrt(27 * Math.max(.3, 1.0 - d.y))); if (m.slam && air && d.slams < 1) { vy = -7; vx *= .5; bounce = 1; d.slams++; } if (a.combo >= 16) j < 9 && (d.juggle = 9);
    d.set('launch', { vy, vx, juggle: a.combo >= 16 ? 9 : j, y: Math.max(d.y, .02), bounce, drop: air && d.drop?.turn && !m.slam ? d.drop : dropFor(d.next, m) }); d.flip((m.blast || m.launch > 4.45) && vy > 0 && !d.drop.turn && d.drop.k !== 'fold' ? 1 : 0, a.f);
  } else if (m.stag) d.set('stagger', { stun: 62, vx: a.f * m.push });
  else d.set('hit', { stun: m.hs + (!a.cpu && a.fury < 0 && m.rk < 2 && a.str.length < 4 ? 7 : 0) + (counter ? 8 : 0) + (a.fury >= 0 ? 16 : 0), vx: a.f * m.push * (a.fury >= 0 ? .5 : m.rk < 3 ? .8 : 1.25), re: d.low && d.st === 'crouch' ? 'hitLow' : m.re || 'hitHigh', rx: d.next });
  return true;
}
let onKo = null; function ko(a, d, m) {
  if (onKo?.(a, d, m)) return;
  d.hp = 0; d.thaw?.(); const match = a.wins === 1 && G.finish !== 0 && !G.bout?.nofin; G.stop = 10; G.zoom = 1; G.focus = d; G.shake = 1; G.slow = match ? .45 : .3; G.slowT = match ? 26 : 56; Sound.hit(3); Sound.cheer(.3); buzz([40, 40, 90]); G.winner = a;
  Sound.hush(d); Sound.body(d, 'die', .7); if (match) { Sound.play('st_finish', .7); setTimeout(() => { if (G.mode === 'finish') Sound.voice(a, 'finish', 1, 1); }, 2100); G.mode = 'finish'; G.finT = 0; if (d.y > 0) fling(d, a, 2.6, 1.4, 0); else d.set('daze'); banner('Finish it', 1500); setTimeout(() => Sound.say('Finish it'), 350); return; }
  G.mode = 'ko'; G.koT = 0; G.finish = 1;
  const rx = d.next = blow(a, d, m), soft = d.y <= 0 && !m.launch && !m.trip && !m.blast, sl = !soft ? 0 : SLUMPS[rx.k] ? (m.heavy && rx.k === 'fold' && m.push > 4 ? 0 : rx.k) : !m.heavy && m.rk < 3 && (rx.k === 'snap' || rx.k === 'turn') ? 'timber' : 0, dr = dropFor(rx, { ...m, heavy: 1 }); if (sl) d.set('crumple', { vx: a.f * (sl === 'timber' ? 1.5 : sl === 'crush' ? 3 : 7), slump: SLUMPS[sl] }); else { d.set('launch', { vy: m.launch ? 5.4 : 3.6, vx: a.f * (1.6 + m.push * .35), y: Math.max(.02, d.y), juggle: 9, bounce: 0, drop: dr }); d.flip(m.heavy && dr.k === 'back' ? 1 : 0, a.f); }
  if (!a.cpu && !G.train) arena.coins(d.bone(2), 14); Sound.play('st_ko', .9); banner('K.O.', 1700); setTimeout(() => Sound.say('K O'), 250);
}
function slamFx(x) { G.shake = Math.max(G.shake, .85); arena.dust(x, 0, 26); arena.crack(x); Sound.fall(); Sound.hit(1); buzz(30); }

/* ---------- things that fly ---------- */
const shots = [];
function shoot(a, d, m) {
  const p = m.proj, s = { p, a, d, x: a.x + a.f * .7, y: p.y, f: a.f, n: 0, hits: 0, done: 0, start: a.x, m: { hs: 24, push: 2, rk: 4, snd: 2, limb: 'x', lv: p.low ? 'low' : 'mid', shot: 1, blade: p.k !== 'quake' && p.k !== 'slag' ? 1 : 0, heavy: 1, id: m.id + 'P', ...p } };
  if (p.gone) a.gone = p.gone; const g = p.k === 'spear' ? WEAPON.spear().g : p.k === 'kama' ? WEAPON.kama().g : p.k === 'gale' ? new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 4, 28, 2.2), new THREE.MeshBasicMaterial({ color: 0xdfeef2, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })) : p.k === 'frost' ? (() => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x2a8fc8, emissiveIntensity: .9, roughness: .12, metalness: .1, transparent: true, opacity: .88 }); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.045 + .02 * (i % 3), .34 + .1 * (i % 2), 5), m); c.position.set(-.08 * (i % 4), Math.sin(i * 2.4) * .11, Math.cos(i * 2.4) * .11); c.rotation.z = -Math.PI / 2 + Math.sin(i * 2.4) * .3; g.add(c); } g.scale.x = a.f; return g; })() : p.k === 'slag' ? new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 1), MT.hot()) : p.k === 'wave' ? (() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.3 + i * .13, .022, 6, 36), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .75 - i * .2, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.y = Math.PI / 2; r.position.x = -a.f * i * .13; g.add(r); } return g; })() : p.k === 'shard' ? (() => { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: .2, emissive: 0x6a3a08, emissiveIntensity: .5, side: THREE.DoubleSide }); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.TetrahedronGeometry(.075 + .02 * (i % 2)), w); c.scale.set(2.1, .5, 1); c.position.set(-.09 * i, Math.sin(i * 2.4) * .1, Math.cos(i * 2.4) * .1); c.rotation.x = i; g.add(c); } g.scale.x = a.f; return g; })() : null;
  if (g) { g.traverse(e => { if (e.isMesh) e.castShadow = p.k !== 'gale'; }); scene.add(g); s.g = g; if (p.k === 'spear') g.rotation.y = a.f * Math.PI / 2; } if (p.k === 'gale') g.rotation.z = a.f > 0 ? -1.1 : 2.04; Sound.blade(2); shots.push(s);
}
function clearShots() { for (const s of shots) if (s.g) scene.remove(s.g); shots.length = 0; }
function stepShots() {
  for (let i = shots.length; i--;) {
    const s = shots[i], { p, a, d } = s; s.n++; const back = p.back && s.n > 26; if (back) { const g = a.x - s.x; s.f = Math.sign(g); if (Math.abs(g) < .4) { a.gone = 0; s.dead = 1; } if (s.n === 27) s.done = 0; } s.x += s.f * p.v / 60 * (p.back ? Math.abs(Math.cos(Math.min(s.n, 52) / 52 * Math.PI)) + .15 : 1);
    if (s.g) { s.g.position.set(s.x, s.y, 0); if (p.k === 'kama') s.g.rotation.set(0, Math.PI / 2, 0), s.g.rotateX(s.n * -.7); if (p.k === 'slag') { s.g.rotation.x += .2; if (s.n % 2) arena.embers(V(s.x, s.y, 0), 2); } if (p.k === 'frost') { s.g.rotation.x += .25; if (s.n % 2) arena.frost(V(s.x, s.y, 0), 3); } if (p.k === 'gale') s.g.scale.setScalar(.8 + s.n * .012); if (p.k === 'wave') s.g.scale.setScalar(.7 + s.n * .016 + .08 * Math.sin(s.n * .8)); if (p.k === 'shard') s.g.rotation.x += .4; }
    if (p.k === 'quake' && s.n % 3 === 0) { p.ice ? arena.frost(V(s.x, .5, 0), 12) : p.hot ? arena.embers(V(s.x, .05, 0), 7, 2.4) : arena.dust(s.x, 0, 5); if (s.n % 9 === 0) arena.crack(s.x); G.shake = Math.max(G.shake, .25); }
    const over = p.y > .5 && (d.st === 'crouch' || (d.st === 'block' && d.low)) && p.y > 1.15, near = Math.abs(d.x - s.x) < .42 && d.y < (p.y < .5 ? .3 : p.y + .4);
    if (!s.done && near && (G.mode === 'cine' || G.mode === 'scene')) { s.done = 1; s.dead = !p.back && p.k !== 'quake'; arena.impact(V(s.x, Math.max(.6, s.y), .1), s.f, .8, 'gut'); d.jolt(8, s.f * 6, 4); Sound.hit(1); } else if (!s.done && near && !over) { const f = a.f; a.f = s.f; if (land(a, d, s.m, V(s.x, s.y, 0))) { s.done = 1; if (!p.back && p.k !== 'quake') s.dead = 1; } a.f = f; }
    if (s.dead || Math.abs(s.x) > 6 || s.n > 150 || (p.range && Math.abs(s.x - s.start) > p.range)) { if (s.g) scene.remove(s.g); shots.splice(i, 1); }
  }
}

/* ---------- endings ---------- */
const still = d => d.set('daze', { y: 0, vy: 0, vx: 0, ang: 0, flipV: 0 });
const FIN = {
  yrsa: ['Left For The Wolves', { 1: a => a.attack('gax1'), 40: a => a.attack('gax2'), 78: (a, d) => { still(d); d.iced = 400; Sound.play('iron', .8); arena.frost(V(d.x, 1, 0), 60); G.shake = .4; }, 104: a => a.attack('avalanche'), 131: (a, d) => { d.iced = 0; arena.frost(V(d.x, 1, 0), 160); arena.ring(V(d.x, 1, .1), 0x9fe8ff, 1.8); Sound.clang(); Sound.slice(); G.stop = 14; G.shake = 1; d.set('crumple'); }, 176: a => { a.set('win'); a.armT = 60; } }],
  ronin: ['Sheathed', { 1: a => a.attack('kat1'), 34: a => a.attack('kat2'), 68: (a, d) => { a.attack('iai'); }, 82: (a, d) => { still(d); a.x = d.x + a.f * 1.5; arena.dust(a.x, 0, 14); G.zoom = 0; }, 100: a => { a.set('bow'); a.armT = 0; }, 168: (a, d) => { Sound.slice(); Sound.blade(2); arena.slash(d.bone(2)); G.stop = 14; G.shake = .8; }, 184: (a, d) => d.set('crumple') }],
  voss: ['Collected', { 1: a => a.attack('hook2'), 46: a => a.attack('body'), 72: a => a.attack('headbutt'), 108: a => a.attack('bounty') }],
  okoro: ['Coronation', { 1: a => a.attack('flurry'), 58: (a, d) => { still(d); a.attack('spr3'); }, 82: a => a.attack('decree') }],
  sol: ['Curtain Call', { 1: (a) => a.attack('petals'), 84: (a, d) => { still(d); G.zoom = 0; a.warp(d); a.f = Math.sign(a.x - d.x) || 1; a.set('bow'); a.armT = 0; }, 150: (a, d) => { arena.slash(d.bone(2)); Sound.slice(); Sound.slice(); G.stop = 12; d.set('crumple'); } }],
  dolan: ['Sent To Heaven', { 1: a => a.attack('ham1'), 40: a => a.attack('skull'), 84: a => a.attack('bellows'), 102: (a, d) => { d.vy = 13; d.vx = 0; d.flip(6, a.f); G.shake = 1; }, 126: a => { G.focus = a; }, 150: a => a.set('bow') }],
  smelter: ['Returned To The Pot', { 1: a => a.attack('slg1'), 40: a => a.attack('slg2'), 80: a => a.attack('eruption'), 130: (a, d) => { for (let i = -3; i < 4; i++) arena.embers(V(d.x + i * .2, .1, 0), 14, 4); Sound.charge(); G.shake = 1; } }],
};
const CAST = ['Cast In Iron', { 1: (a, d) => { d.set('daze'); a.attack('overhand'); }, 14: (a, d) => { arena.embers(d.bone(2), 60, 3); Sound.charge(); G.stop = 14; d.pose(1 / 60, a); d.cast(); Sound.play('iron', .9); }, 90: a => a.attack('jab'), 97: (a, d) => { Sound.clang(); d.falling = 1; G.zoom = 0; }, 128: (a, d) => { Sound.clang(); Sound.fall(); slamFx(d.x + a.f); arena.sparks(V(d.x + a.f * .9, .2, 0), 40); } }];
function finisher(a, d, i) {
  if (a.cpu) { if (G.finT > 70 && !a.asked) { a.asked = 1; if (Math.random() < .35 + G.level * .25) { cine(a, d, finOf(a)); return true; } } return false; }
  if (d.st !== 'daze') return false; a.held = i.b ? (a.held || 0) + 1 : 0; if (a.held > 75) { mercy(a, d); return true; }
  if (Math.abs(a.x - d.x) > 2.6) return false; if (a.bufK < 10 && a.motion('bfd', 40)) { cine(a, d, CAST); discover('secret', 'cast', 'Cast In Iron'); return true; } if (a.bufP < 10 && a.motion('dd', 40)) { cine(a, d, finOf(a)); return true; } return false;
}
function cine(a, d, [name, sc]) { FX.clear(); const seen = !!store.get('fins', {})[name]; G.mode = 'cine'; if (!a.cpu && !G.demo) { tally('fin'); store.set('fins', { ...store.get('fins', {}), [name]: 1 }); } G.cine = { t: 0, a, d, sc, name, seen, end: Math.max(...Object.keys(sc)) + 105 }; G.slow = .85; G.zoom = 1; G.focus = d; a.meter = 0; if (Math.abs(a.x - d.x) > 1.1) a.x = d.x - a.f * 1.05; if (!a.cpu) G.score += 5000; Sound.charge(); $('hud').classList.add('dim'); }
function mercy(a, d) { G.mode = 'cine'; G.cine = { t: 0, a, d, name: 'Respect', end: 150, sc: { 1: (a, d) => { a.set('bow'); a.armT = 0; }, 40: (a, d) => { d.set('bow'); Sound.cheer(.5); arena.hype = 1; } } }; G.zoom = 0; if (!a.cpu) { G.score += 7500; discover('secret', 'respect', 'Respect'); } $('hud').classList.add('dim'); }
function stepCine() {
  const c = G.cine; c.t++; c.sc[c.t]?.(c.a, c.d); FX.step(); const d = c.d; if (d.falling && d.fall < 1.5) { d.fallV = (d.fallV || .004) * 1.13; d.fall = Math.min(1.5, d.fall + d.fallV); }
  if (c.t === c.end - 88) { if (!Drama.on) banner(c.name, 1900, c.a.o.name + ' wins'); Sound.say(c.name); Sound.cheer(.4); G.focus = c.a; } if (c.t >= c.end - 62 && c.name !== 'Respect' && !d.frozen && d.hang === null && d.y <= 0 && ['idle', 'hit', 'daze', 'stagger', 'guard', 'block', 'crouch', 'rise'].includes(d.st) && c.a.st !== 'atk') { still(d); d.set('crumple'); } if (c.t >= c.end) { d.falling = 0; d.fallV = 0; G.zoom = 0; G.finish = 1; G.mode = 'after'; G.afterT = 100; c.a.wins++; G.over = 1; $('hud').classList.remove('dim'); if (!['bow', 'atk', 'win'].includes(c.a.st)) c.a.set('win'); Sound.voice(c.a, 'win', 1, 1); bars(); }
}

/* ---------- discoveries and oddities ---------- */
const FOUND = store.get('found', { combo: {}, named: {}, secret: {} }), count = (k, id) => Object.keys(FOUND[k]).filter(x => !id || x.startsWith(id + ':')).length;
let toT; function toast(a, b) { const e = $('toast'); e.innerHTML = ''; const x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; e.append(x, y); e.className = 'on'; clearTimeout(toT); toT = setTimeout(() => e.className = '', 2100); }
function discover(kind, key, label) { if (G.demo || FOUND[kind][key]) return false; FOUND[kind][key] = 1; store.set('found', FOUND); if (kind !== 'combo') { toast(kind === 'named' ? 'Signature combo' : 'Secret found', label); if (kind === 'secret') { Sound.play('st_secret', .6); Sound.announce('Secret found', 1); } } return true; }
function endCombo(f) { const q = f.seq, n = f.combo; if (G.mode === 'fight' && n > 3) { Sound.announce(n > 6 ? 'Savage' : n > 4 ? 'Brutal' : 'Great', 1); if (n > 6) Sound.play('ooh', .5); } f.combo = 0; f.seq = []; if (f.cpu || f.auto || q.length < 3) return; if (n > 5) tally('six'); if (n >= 3 && discover('combo', f.o.id + ':' + q.join('>'))) { G.score += 150 * q.length; toast(q.length + '-move combo', count('combo', f.o.id) + ' found with ' + f.o.name); } }
const TALLY = {}; function tally(k) { if (G.demo) return; TALLY[k] = (TALLY[k] || 0) + 1; onTally?.(k); } let onTally = null;
function foreman() { if (G.demo || Math.random() > .12 || G.fore > 0) return; G.fore = 85; $('fore').className = 'on'; Sound.say('Well done!'); setTimeout(() => $('fore').className = '', 1400); }

/* ---------- opponent brain: it learns what you repeat ---------- */
const TOK = { f: '>', b: '<', d: 'd', w: 'b' };
class Brain {
  constructor(level, rung) { this.lvl = level; this.d = clamp([.24, .56, .8][level] + rung * [.05, .05, .04][level], 0, .98); this.dmg = [.74, .92, 1][level] + rung * .025; this.i = NOPAD(); this.wait = 20; this.q = []; this.mem = {}; this.memN = 0; this.guardT = 0; }
  see(id) { for (const k in this.mem) this.mem[k] *= .86; this.mem[id] = (this.mem[id] || 0) + 1; }
  think(me, foe) {
    const i = this.i, d = this.d, gap = Math.abs(me.x - foe.x), F = me.f > 0 ? 'r' : 'l', K = me.f > 0 ? 'l' : 'r', clr = () => { for (const k in i) i[k] = 0; }, go = (...s) => { this.q = s.filter(x => x[1] > 0); return i; }, chance = p => Math.random() < p;
    this.guardT = foe.st === 'block' || foe.st === 'guard' ? this.guardT + 1 : Math.max(0, this.guardT - .5);
    // being thrown, or being beaten up: get out of it if quick enough
    if (me.st === 'held') { clr(); if (me.t === 1) this.tech = chance(d * .62); if (this.tech && me.t > 9 && me.t < 14) i.p = me.t % 2; return i; }
    if (me.st === 'hit' || me.st === 'launch') { this.q = []; clr(); if (foe.combo >= 3 && this.brkN !== G.ft + foe.seq.length && me.meter >= 50) { this.brkN = G.ft + foe.seq.length; if (chance(d * .3 * (me.hp < me.o.hp * .5 ? 1.6 : .7))) { i.b = 1; i[F] = 1; } } return i; }
    if (me.st === 'atk' && me.hitDone === 'hit' && me.mv.rk === 4 && !me.mv.grab && !me.amp && me.meter >= 30 && this.ampOf !== me.mv) { this.ampOf = me.mv; if (chance(d * .55)) return go(['', 1], ['b', 2]); } else if (me.st !== 'atk') this.ampOf = null;
    if (me.st === 'atk' && me.mv.launch && !me.mv.air && me.hitDone === 'hit' && this.airOf !== me.mv) { this.airOf = me.mv; if (chance(d * .5)) return go(['u', 8], ['', 5], ['p', 3], ['', 9], ['k', 3], ['', 9], ['p', 3]); } else if (me.st === 'idle') this.airOf = null;
    // see an attack coming and decide once: the more often you use a move, the better it is read
    const swing = foe.st === 'atk' && !foe.mv.air ? foe.mv : null;
    const up = me.st === 'guard' || (this.q.length > 0 && this.q[0][0].includes('b')), hab = swing ? Math.min(1, Math.max(0, (this.mem[swing.id] || 0) - 1) * .42) : 0; if (swing && this.new !== swing) { this.new = swing; this.read = chance(hab * (.2 + d * .5)); this.see(swing.id); } // nobody sees a punch the instant it starts: it takes a person's reaction time, unless you have thrown the same one too often
    if (swing && this.now !== swing && foe.t >= (up || this.read ? 3 : 15 - d * 4)) {
      this.now = swing; const known = Math.min(1, Math.max(0, (this.mem[swing.id] || 0) - 1) * .42), lv = swing.lv, held = up;
      if (gap < swing.reach + 1 && (me.free() || me.st === 'guard')) {
        const p = .1 + d * .6 + known * (.12 + d * .5); if (chance(p) || (held && chance(.45 + d * .5))) {
          const left = swing.s + swing.a - foe.t + 4 | 0, high = lv === 'high' || swing.id === 'jab'; this.punish = 1;
          if (swing.gb) return chance(.2 + d * .5) ? go(['<', 2], ['', 1], ['<', 5]) : go(['b', Math.max(4, left)]); if (swing.grab) return chance(d * .7) ? go(['p', 2], ['', 8]) : go(['<', 10]);
          if (high && known > .3 && chance(d * .55) && swing.s - foe.t < 9) return go(['d', Math.max(4, swing.s - foe.t + 2 | 0)], ['dp', 3], ['', 8]);
          if (known > .5 && chance(d * .34) && swing.s - foe.t > 1) return go(['', Math.max(0, swing.s - foe.t - 4 | 0)], ['b', 14]);
          return go([lv === 'low' ? 'bd' : 'b', Math.max(4, left) + rnd(4) | 0]);
        }
      }
    }
    if (!swing) this.now = this.new = null;
    // the moment a blocked or missed string ends, hit back
    if (this.punish && foe.st === 'atk' && foe.t >= foe.mv.s + foe.mv.a + 3 + (1 - d) * 5 && me.free() && gap < 1.35 && foe.t < foe.mv.T + foe.lag - 5) { this.punish = 0; if (chance(.12 + d * .8)) return this.string(me, foe, go, 1); }
    // a charge is slow and plain to see: step in and stop it, or get out of the way
    if (me.st === 'charge' && me.t > 24 && (gap < 1.15 || foe.st === 'stagger')) { this.q = []; clr(); return i; }
    if (foe.st === 'charge' && me.free()) { if (this.chg !== foe.atkN) { this.chg = foe.atkN; this.chgSee = chance(.2 + d * .7); this.chgAt = 20 - d * 5 + rnd(8); } if (this.chgSee && foe.t > this.chgAt && !this.q.length) { if (gap < 1.35) return go(['p', 2], ['', 6], ['p', 2], ['', 6], ['k', 2], ['', 14]); if (foe.t > 32) return go(['<', 2], ['', 2], ['<', 6], ['', 10]); return go(['>', 2], ['', 2], ['>', 3], ['', 9], ['p', 2], ['', 8]); } }
    if (this.q.length) { const [b, n] = this.q[0]; clr(); for (const c of b) i[c === '>' ? F : c === '<' ? K : c] = 1; if (--this.q[0][1] <= 0) this.q.shift(); return i; }
    if (--this.wait > 0) return i; clr(); if (foe.st !== 'atk') this.punish = 0; const r = Math.random(), rest = Math.round(6 + (1 - d) * 46 + rnd(16));
    if (foe.st === 'down' || foe.st === 'crumple') { if (gap < 1.4) i[K] = 1; this.wait = 14; return i; }
    if (foe.st === 'rise') { this.wait = 8; if (gap > 1.3) i[F] = 1; return i; }
    if (foe.st === 'daze') { i[gap > 1 ? F : 'b'] = 0; return i; }
    if (me.gassed || me.wind < 18 + d * 14) { if (chance(.35 + d * .55)) { if (gap < 1.7) return go([chance(.6) ? '<' : 'b', 14 + rnd(12) | 0]); this.wait = 12; return i; } }
    if (me.meter >= 100 && gap < 1.35 && foe.grounded && r < .15 + d * .4 && !['block', 'guard'].includes(foe.st)) return go(['pk', 3]);
    if (foe.y > .35 && gap < 1.4 && r < d) return go(['d', 2], ['dp', 3]);
    if (foe.st === 'stagger' && gap < 1.4) return this.string(me, foe, go, 1);
    // a turtle gets thrown, swept or split open from above
    if (this.guardT > 14 - d * 7 && gap < 1.3 && foe.grounded && chance(.15 + d * .6)) { this.guardT = 0; if (gap > .95) return go(['>', 5]); return r < .5 ? go(['pk', 3], ['', 20]) : r < .75 ? go(['d', 4], ['dk', 3], ['', rest]) : go(['b', 3], ['bk', 3], ['', rest]); }
    if (foe.gassed && gap > 1 && chance(.3 + d * .5)) { i[F] = 1; this.wait = 6; return i; }
    // weapon arts: long ones from range, close ones up close
    if (this.cool > 0) this.cool -= 1; else if (me.free() && me.grounded && foe.grounded && me.wind > 35 && chance(.08 + d * .28)) { const far = m => m.proj || m.pull || m.tele || m.adv > 3 || m.reach > 2, L = [...SPECIAL[me.o.id].slice(0, 5), ...me.arts].map(x => x[2]).filter(id => { const m = MOVES[id]; return gap > 1.35 ? far(m) && gap < 3.6 : !m.proj && !m.counter; }); if (L.length) { me.cmd = L[Math.random() * L.length | 0]; this.cool = 5 + (1 - d) * 9; this.wait = 30 + (1 - d) * 30; return i; } }
    if (gap < 1.3 && me.wind > 30 && chance(.1 + d * .4)) return this.string(me, foe, go, 0);
    if (gap > 1.5 && gap < 2.9 && d > .25 && me.wind > 55 && chance(.04 + d * .07)) return go([chance(.5) ? 'p' : 'k', 42 + rnd(48) | 0], ['', 18]);
    if (gap > 1.25) { if (r < .08 && gap < 2.4 && d > .3) go(['>u', 4], ['>', 12], ['k', 3], ['', 20]); else if (r < .2) go(['>', 2], ['', 3], ['>', 4]); else if (r < .78) { i[F] = 1; this.wait = 7 + rnd(12); } else { if (r > .9) i[K] = 1; this.wait = 10 + (1 - d) * 26; } return i; }
    if (r < .2) go(['p', 3], ['', 6], ['p', 3], ['', chance(d) ? 6 : 24], [chance(d) ? 'p' : '', 3], ['', rest]);
    else if (r < .34) go(['k', 3], ['', 10], [chance(d) ? 'k' : '', 3], ['', rest]);
    else if (r < .45) go(['d', 5], ['dk', 3], ['', rest]); else if (r < .52) go(['d', 4], ['dp', 3], ['', rest]);
    else if (r < .61) go(['>', 7], ['>p', 3], ['', rest]); else if (r < .69) go(['>', 6], ['>k', 3], ['', rest]);
    else if (r < .79) go(['pk', 3], ['', rest]); else if (r < .9 - d * .06) go(['<', 14 + rnd(12) | 0]); else go(['b', 16 + rnd(20) | 0]);
    return i;
  }
  string(me, foe, go, sure) { // a signature string or one of its own, as long as its skill allows
    const d = this.d, own = NAMED[me.o.id], T = Math.random() < .55 ? own[Math.random() * own.length | 0][0].split(' ') : Array.from({ length: 2 + rnd(4) | 0 }, () => ['p', 'k', 'fp', 'bk', 'wp', 'wk', 'fk', 'bp', 'dp'][Math.random() * 9 | 0]), n = clamp(Math.round(T.length * (.35 + d * .75)), sure ? 2 : 1, 7), q = [];
    if (sure && T[0].length < 3) T[0] = 'p'; for (const t of T.slice(0, n)) if (t.length > 2) { for (const c of t.slice(0, -1)) q.push([TOK[c], 2], ['', 2]); q.push([t[2], 2], ['', 6]); } else q.push([(TOK[t.length > 1 ? t[0] : ''] || '') + t[t.length - 1], 2], ['', 6]); q.push(['', 8 + (1 - d) * 34 | 0]); return go(...q);
  }
}

/* ---------- match flow ---------- */
let A, D; const foes = () => { const o = ROSTER.filter((o, i) => i !== G.pick && !o.hidden && !o.cost); o.sort((a, b) => (a.id === 'dolan') - (b.id === 'dolan')); return [...o, ROSTER.find(o => o.id === 'smelter')]; };
const cache = {}; function make(o, side, look) { return new Fighter(o, side, look); }
// a rematch keeps the fighters already standing there
function cornerOf(f, o, side, look) { if (f && f.o.id === o.id && f.look === (look || null) && f.side === side && f.alt === (o.altCol || 0)) { f.o = o; return f; } f?.dispose(); return make(o, side, look); }
let bT; function banner(s, ms = 900, small = '') { const b = $('banner'); b.firstElementChild.textContent = s; b.lastElementChild.textContent = small; b.className = ''; void b.offsetWidth; b.className = 'on'; clearTimeout(bT); bT = setTimeout(() => b.className = 'off', ms); }
function call(f, s) { const e = $(f === A ? 'callA' : 'callD'); e.textContent = s; e.className = 'call'; void e.offsetWidth; e.className = 'call on'; const st = CALLS[s]; if (st) Sound.play(st, .6); else if (NAMES.has(s)) Sound.play('st_combo', .6); if (st || NAMES.has(s)) Sound.announce(s, st ? 1 : 2); }
const CALLS = { Airborne: 'st_combo', 'Counter hit': 'st_counter', 'Crushing hit': 'st_counter', Amplified: 'st_combo', Punish: 'st_counter', 'Perfect block': 'st_perfect', Read: 'st_perfect', Clash: 'st_counter' }, NAMES = new Set(Object.values(NAMED).flat().map(x => x[1]));
const place = o => G.stage !== 'auto' && STAGES[G.stage] ? G.stage : Object.keys(STAGES).find(k => STAGES[k].home.split(' ').includes(o.id)) || 'foundry'; // Auto: you fight at your opponent's home
G.stage = store.get('stage', 'auto'); const stageName = () => $('stg').textContent = STAGES[G.stage]?.name || 'Auto stage'; $('stg').onclick = () => { const l = ['auto', ...Object.keys(STAGES)]; G.stage = l[(l.indexOf(G.stage) + 1) % l.length]; store.set('stage', G.stage); stageName(); Sound.play('ui_move', .6); arena.stage.set(place(ROSTER[G.pick])); }; stageName();
const tick = () => new Promise(r => setTimeout(r, 30));
async function showPick() { const o = ROSTER[G.pick], my = ++G.pickN || (G.pickN = 1); $('pname').textContent = o.name; $('pstyle').textContent = (Closet.look(o.id)?.name || o.style.replace(/\.$/, Career.xp[o.id] ? '' : '.')) + (Career.xp[o.id] ? ', ' + TITLES[Career.level(o.id)] : ''); G.rule = null; Closet.show(); const slow = setTimeout(() => { if (my === G.pickN) $('load').hidden = false; }, 140); setTimeout(() => { if (my === G.pickN) arena.stage.set(place(o)); }, G.ready === undefined ? 0 : 120); await Prep.run(o.id, 1); clearTimeout(slow); if (my !== G.pickN) return; if (A) A.dispose(); if (D) { D.dispose(); D = null; } A = make(o, 0, Closet.look(o.id)); A.temper = TEMPERS.find(t => t.id === Market.fit[o.id] && Market.hasT(t.id)) || null; A.x = 0; $('load').hidden = true; G.ready = true; bars(); const n = foes(), foe = n[G.streak % n.length].id, L = ROSTER.length, by = d => { let i = G.pick; do i = (i + d + L) % L; while (!isOpen(ROSTER[i])); return ROSTER[i].id; }, near = [by(1), by(-1), foe].filter((x, i, a) => x !== o.id && a.indexOf(x) === i); Prep.trim([o.id, ...near]); setTimeout(() => { if (my === G.pickN) { Prep.queue(near); near.forEach(id => arena.stage.peek(place(ROSTER.find(o => o.id === id)))); } }, 250); }
function show(m) { G.mode = m; document.body.dataset.mode = ['title', 'result', 'scene'].includes(m) ? m : 'fight'; }
async function startMatch() {
  Sound.start(); goFull(); const B = G.bout, list = foes(), who = id => ROSTER.find(o => o.id === id); let o = B ? who(B.foe) : list[G.streak % list.length], me = B?.me ? who(B.me) : ROSTER[G.pick]; if (B?.meO) me = { ...me, ...B.meO }; G.sore = {}; if (G.challenge) { if (!B) o = list[list.length - 1]; G.challenge = 0; } $('load').hidden = false; if (!G.train) Versus.open(me, o, B); await Promise.all([arena.stage.set(B?.stage || place(o)), loadHead(o.id), loadHead(me.id), Promise.race([Promise.all([Sound.vox(o.id), Sound.vox(me.id)]), new Promise(r => setTimeout(r, 2500))])]); await tick(); FX.clear(); { const look = B ? Bout.plan(B) : Closet.plan(o); if (B?.hp) o = { ...o, hp: o.hp * B.hp }; A = cornerOf(A, me, 0, B?.meLook !== undefined ? B.meLook : Closet.look(me.id)); D = cornerOf(D, o, 1, look); } D.cpu = G.train ? new Coach() : B ? Bout.brain(B) : new Brain(G.level, G.streak + (G.paid === 2 ? 2 : 0)); A.cpu = null; A.auto = null; A.perk = null; Market.equip(A); Bout.arm(D); G.shaken = 0; A.shaken = 0; Career.start(); A.arms.trail.visible = D.arms.trail.visible = true; warm(); $('load').hidden = true; if (!G.train) await Versus.close();
  A.wins = D.wins = 0; G.round = 1; if (!G.streak) G.score = 0; $('nA').textContent = A.o.name; $('nD').textContent = D.look && A.o.id === D.o.id ? D.look.name : D.o.name; Closet.begin(); startRound();
}
function startRound() { clearShots(); A.bowed = D.bowed = 0; G.finish = 1; G.fore = 0; A.asked = D.asked = 0; $('hud').classList.remove('dim'); FX.clear(); A.reset(); D.reset(); G.time = 60; G.bout?.enter?.(); for (const k in pad) pad[k] = tapped[k] = 0; G.ft = 0; G.introT = 0; G.zoom = 0; G.slow = 1; G.slowT = 0; show('intro'); bars(true); G.cine = null; G.cue = 0; G.talk = 0; if (G.train) { show('fight'); return; } if (G.round === 1) { Glory.arrive(A); const a = Sound.voice(A, 'intro', 1, 1); if (a) { G.talk = 1; G.cue = a * 60 + 12 | 0; } } if (!G.talk) roundCall(); }
function roundCall() { G.talk = 0; G.introT = 0; const s = G.bout?.one ? 'One round' : G.round === 3 ? 'Final round' : 'Round ' + G.round; banner(s, 1100, Closet.title()); Sound.play('st_round', .7); Sound.say(G.bout?.one ? 'Final round' : s); Bout.round(); }
function endRound(w) {
  endCombo(A); if (w) w.wins++; bars(); const l = w === A ? D : A; if (w && w.hp > 0 && w.grounded) w.set('win'); G.mode = 'after'; G.afterT = 0;
  if (w && w.hp >= w.o.hp) banner('Flawless', 1300); G.over = A.wins > 1 || D.wins > 1; const flaw = w && w.hp >= w.o.hp; if (flaw) Sound.say('Flawless'); if (flaw && w === A) tally('flawless'); if (w && !(G.over && G.cine)) setTimeout(() => { if (G.mode === 'after') Sound.voice(w, 'win', 1, 1); }, flaw ? 1300 : 350);
}
function result() {
  const win = A.wins > D.wins; if (win) store.set('beat', { ...store.get('beat', {}), [D.o.id]: 1 }); if (G.bout) return Bout.result(win); if (win) { tally('win'); G.streak++; if (D.o.hidden && !store.get('boss', 0)) { store.set('boss', 1); toast('The Smelter', 'is now yours to play'); } } if (G.streak > G.best) store.set('best', G.best = G.streak); $('rt').textContent = win ? 'You win' : 'You lose'; $('rs').textContent = win ? (G.streak % foes().length === 0 ? 'Pit cleared. The next round hits harder.' : 'Next up: ' + foes()[G.streak % foes().length].name) : D.o.name + ' takes the pit.'; $('rk').textContent = G.streak; $('rb').textContent = G.best; $('rp').textContent = (G.score || 0).toLocaleString(); $('rc').textContent = count('combo', A.o.id); $('hint').textContent = Career.end(win) || HINTS[Math.random() * HINTS.length | 0]; if (G.challenge) $('rs').textContent = 'Something is climbing out of the furnace.'; $('again').textContent = win ? 'Next fight' : 'Rematch'; if (!win) { G.lost = 1; if (G.streak > 1 && !G.second) { $('rs').textContent = D.o.name + ' stops you. Win the rematch and your run of ' + G.streak + ' goes on.'; $('again').textContent = 'Save the run'; } } show('result'); Sound.play(win ? 'st_win' : 'st_lose', .7); Sound.say(win ? 'You win' : 'You lose');
}
$('again').onclick = () => { if (G.bout) return G.bout.again(); if (G.lost) { if (G.streak > 1 && !G.second) G.second = 1; else G.streak = G.second = 0; G.lost = 0; } else if (!G.streak) G.second = 0; startMatch(); };
$('menu').onclick = $('quit').onclick = () => { const back = G.bout?.leave; G.bout = null; FX.clear(); G.goal = null; G.streak = 0; G.lost = 0; $('pause').hidden = true; G.paused = 0; show('title'); A.wins = 0; G.train = 0; $('lesson').hidden = true; if (back) back(); else showPick(); best(); };
$('go').onclick = () => { G.second = 0; G.bout = null; G.goal = null; G.streak = 0; G.train = 0; if (G.ready) startMatch(); };
const HINTS = ['Jump and Punch at the same moment is a weapon cut. Jump and Kick is the heavy one.', 'Tap toward them twice, then strike while you are still running.', 'Hold toward them and tap Block to throw someone who will not stop guarding.', 'Two heavy cuts in a row finish with something special.', 'Land a hit, then tap toward them twice: Surge. The combo carries on.', 'New entrances and blow effects are in the shop, under Effects.', 'Keep Punch or Kick held down to charge it. A full charge goes straight through a guard.', 'Someone charging up? Hit them first. It counts as a counter hit.', 'You can tap the name of a finisher instead of entering it.', 'Tap a fighter\'s name to change their colours.', 'When someone says well done, get down.', 'Some blows can be answered while standing in still water.', 'Down, down, block. Confidence fills the meter.', 'Mercy is a button you hold.', 'Repeating a move makes it weaker. Mix them up.', 'Swinging at nothing costs you. Let them miss, then punish.', 'Being thrown? Tap punch or kick right away.', 'Duck and punch to launch, hold jump, then punch three times.', 'Tap Block as a special lands to amplify it.', 'The foreman works nights. Come see him after twelve.', 'Three times down, and the hammer runs hot.', 'Back, forward, back. Count the petals.', 'Iron remembers: back, forward, down, then kick to finish.', 'On the title screen, the arrows know a dance: two left, two right, left, right.'];
let taps = ''; const code = c => { taps = (taps + c).slice(-8); const on = (k, a, b) => { G[k] = !G[k]; toast(a, G[k] ? b : 'Back to normal'); discover('secret', k, a); taps = ''; }; if (taps.endsWith('llrrlr')) on('big', 'Swollen heads', 'Everyone got an ego'); else if (taps.endsWith('rrrlll')) { on('night', 'Night shift', 'Lights down, furnace up'); arena.night(G.night); } else if (taps.endsWith('lllrrr')) { Closet.all = Closet.all ? 0 : 1; store.set('allfits', Closet.all); toast(Closet.all ? 'Every outfit is open' : 'Outfits locked again', 'Tester code'); taps = ''; } else if (taps.endsWith('lrlrll')) { store.set('boss', 1); toast('The Smelter', 'is now yours to play'); taps = ''; } };
const turn = d => { Sound.start(); Sound.play('ui_move', .6); code(d < 0 ? 'l' : 'r'); if (G.mode !== 'title') return; G.ready = false; do G.pick = (G.pick + d + ROSTER.length) % ROSTER.length; while (!isOpen(ROSTER[G.pick])); store.set('pick2', G.pick); showPick(); const at = G.pick; setTimeout(() => { if (at !== G.pick) return; Sound.vox(ROSTER[at].id); Sound.announce(ROSTER[at].name, 5); }, 220); }; $('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
const lv = () => [...$('lv').children].forEach((b, i) => b.setAttribute('aria-pressed', i === G.level)); [...$('lv').children].forEach((b, i) => b.onclick = () => { G.level = i; store.set('level', i); lv(); }); lv();
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !['prev', 'next'].includes(b.id)) { Sound.start(); Sound.play('ui_pick', .55); } }, true);
const best = () => $('best').textContent = G.best ? `Best streak ${G.best}` : ''; best();
$('pname').onclick = () => { if (!G.ready || G.mode !== 'title') return; const o = ROSTER[G.pick]; if (Closet.look(o.id)) return Closet.open(); const n = Career.colours(o.id); o.altCol = ((o.altCol || 0) + 1) % n; store.set('alt.' + o.id, o.altCol); const nx = COLOURS[n]; toast(COLOURS[o.altCol][0] + ' colours', nx ? nx[0] + ' opens at ' + TITLES[nx[1]] : 'You have them all'); showPick(); };
for (const o of ROSTER) o.altCol = store.get('alt.' + o.id, 0);
$('pbtn').onclick = () => { G.paused = 1; $('pause').hidden = false; }; $('resume').onclick = () => { G.paused = 0; $('pause').hidden = true; last = 0; };
$('snd').onclick = () => { Sound.mute(Sound.on); Settings.mark(); };
function goFull() { try { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f || document.fullscreenElement || document.webkitFullscreenElement || store.get('nofull', 0)) return; const p = f.call(e, { navigationUI: 'hide' }); p && p.catch && p.catch(() => { }); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.hidden && ['fight', 'intro'].includes(G.mode)) $('pbtn').onclick(); });

let shown = {}; const hud1 = (k, v, fn) => { if (shown[k] !== v) { shown[k] = v; fn(v); } };
function bars() {
  if (!A || !D) return; for (const [f, s] of [[A, 'A'], [D, 'D']]) {
    f.chip = f.st === 'hit' || f.st === 'launch' ? Math.max(f.chip, f.hp) : Math.max(f.hp, f.chip - .55); if (f.chip < f.hp) f.chip = f.hp; const h = clamp(f.hp / f.o.hp, 0, 1);
    hud1('h' + s, h.toFixed(3), v => $('h' + s).style.transform = `scaleX(${v})`); hud1('c' + s, clamp(f.chip / f.o.hp, 0, 1).toFixed(3), v => $('c' + s).style.transform = `scaleX(${v})`); hud1('m' + s, (f.meter / 100).toFixed(2), v => { $('m' + s).style.transform = `scaleX(${v})`; $('m' + s).parentNode.classList.toggle('full', +v >= 1); }); hud1('s' + s, (f.wind / 100).toFixed(2) + (f.gassed ? 'x' : ''), v => { const e = $('s' + s); e.style.transform = `scaleX(${parseFloat(v)})`; e.parentNode.classList.toggle('out', v.endsWith('x')); }); hud1('w' + s, f.wins, v => [...$('w' + s).children].forEach((e, i) => e.className = i < v ? 'won' : '')); hud1('l' + s, h < .25, v => $('h' + s).classList.toggle('low', v));
    const c = f.combo > 1 && f.comboT > 0 ? f.combo : 0; hud1('k' + s, c, v => { const e = $('k' + s); e.className = 'combo' + (v ? ' on' : ''); if (v) { e.firstElementChild.textContent = v; e.animate?.([{ transform: 'scale(1.35) rotate(-4deg)' }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,1.6,.4,1)' }); e.lastElementChild.textContent = (v > 6 ? 'Savage' : v > 4 ? 'Brutal' : v > 2 ? 'Great' : 'hits') + ', ' + Math.round(f.comboDmg) + ' damage'; } });
  } hud1('t', G.bout?.mode === 'surv' ? 'n' + G.bout.n : Math.ceil(G.time), v => { const s = v[0] === 'n'; $('time').textContent = s ? v.slice(1) : v; $('time').classList.toggle('count', s); $('time').classList.toggle('hot', v <= 10); });
  hud1('chg', A.st === 'charge' ? A.ck + Math.min(100, A.t * 2) : '', v => { for (const c of 'pk') { const b = $('acts').querySelector(`[data-k=${c}]`), n = v[0] === c ? +v.slice(1) : 0; b.style.setProperty('--c', n); b.classList.toggle('chg', n > 0); b.classList.toggle('full', n > 99); } });
  hud1('fury', A.meter >= 100, v => document.body.classList.toggle('fury', v));
}

/* ---------- simulation step ---------- */
const NONE = NOPAD();
function step() {
  if (G.mode === 'scene') return Scene.step(); if (G.mode === 'title') return Closet.live && Closet.show1?.(); if (!D) return; G.demo?.tick(); if (G.fore > 0) { G.fore--; if (pad.d && !G.challenge) { G.challenge = 1; discover('secret', 'fore', 'Something heard you'); } }
  if (G.mode === 'intro') { FX.step(); if (G.talk) { G.introT = Math.min(76, G.introT + 1); if (Object.values(pad).some(Boolean)) { Sound.hush(A); Sound.hush(D); roundCall(); } else if (--G.cue <= 0) { const b = G.talk++ === 1 ? Sound.voice(D, 'intro', 1, 1) : 0; if (b) G.cue = b * 60 + 12 | 0; else roundCall(); } A.step(NONE, D); D.step(NONE, A); return; } G.introT++; if (G.introT === 78) { banner('Fight', 650); Sound.bell(); Sound.say('Fight'); Sound.cheer(.2); G.mode = 'fight'; } A.step(NONE, D); D.step(NONE, A); return; }
  if (FX.runs.length && G.mode !== 'cine') FX.step();
  if (G.stop > 0) { G.stop--; if (G.mode !== 'cine') { const p = A.bufP, k = A.bufK; A.sense(A.auto ? A.last || NONE : hands()); if (A.bufP) A.bufP = p; if (A.bufK) A.bufK = k; A.clk--; } return; }
  if (G.slowT > 0 && --G.slowT === 0) { G.slow = 1; if (G.mode !== 'ko') G.zoom = 0; } if ((G.mode === 'fight' || G.mode === 'finish') && G.zoom && !(G.slowT > 0) && A.fury < 0 && D.fury < 0) G.zoom = 0;
  if (G.fq > 0) { G.fq--; if (A.meter < 100 || G.mode !== 'fight') G.fq = 0; else if (A.grounded && (A.free() || A.st === 'charge' || (A.st === 'atk' && A.t < 7 && A.fury < 0))) { A.bufP = A.bufK = 0; G.fq = 0; } } // the Fury button waits for the first moment you can move
  const fight = G.mode === 'fight', fin = G.mode === 'finish', ia = (fight || (fin && G.winner === A)) ? (A.auto ? A.last = A.auto() : hands()) : NONE, id = fight || (fin && G.winner === D) ? D.cpu.think(D, A) : NONE; if (G.mode === 'cine') stepCine(); if (fight) { Closet.rules(); Bout.rules(); } stepShots(); const first = Math.random() < .5; if (first) { A.step(ia, D); D.step(id, A); } else { D.step(id, A); A.step(ia, D); }
  // bodies cannot share the same space
  const g = D.x - A.x, sh = f => f.st === 'atk' && f.y <= 0 && (f.mv.limb === 'x' || f.mv.reach < .95), need = G.need = lerp(G.need || .8, sh(A) || sh(D) ? .62 : .82, .2); if (Math.abs(g) < need && !A.hold && !D.hold && G.mode !== 'cine' && Math.abs(A.y - D.y) < 1.1 && ![A.st, D.st].some(s => s === 'down' || s === 'crumple' || s === 'rise')) { const p = (need - Math.abs(g)) / 2 * (g < 0 ? -1 : 1); A.x -= p; D.x += p; if (Math.abs(D.x) > 4.6) { const e = D.x - Math.sign(D.x) * 4.6; D.x -= e; A.x -= e; } if (Math.abs(A.x) > 4.6) { const e = A.x - Math.sign(A.x) * 4.6; A.x -= e; D.x -= e; } }
  if (fight) for (const [a, b] of [[A, D], [D, A]]) if ((b.st === 'down' || b.st === 'rise') && a.free() && a.grounded) { const q = a.x - b.x, L = 1.12; if (Math.abs(q) < L) { a.vx = Math.sign(q || -a.f) * Math.min(1.8, (L - Math.abs(q)) * 9); a.x = clamp(a.x + a.vx / 60, -4.6, 4.6); } }
  const mx = cam.aspect < .8 ? 2.7 : 4.3, sp = D.x - A.x; if (Math.abs(sp) > mx) { const e = (Math.abs(sp) - mx) / 2 * Math.sign(sp); A.x += e; D.x -= e; }
  if (fight && !G.train && G.bout?.mode !== 'surv') { G.time -= 1 / 60; if (G.time <= 0) { G.time = 0; Sound.bell(3); const a = A.hp / A.o.hp, d = D.hp / D.o.hp; banner('Time', 1200); Sound.say('Time'); endRound(a === d ? null : a > d ? A : D); } }
  if (fin && ++G.finT > 330) { G.finish = 0; D === G.winner ? A.set('crumple') : D.set('crumple'); G.mode = 'ko'; G.koT = 40; G.finish = 1; }
  if (G.mode === 'ko' && ++G.koT > 80) { if (G.koT === 81) { Sound.bell(3); G.zoom = 0; } if (G.koT > 105) endRound(G.winner); }
  if ((G.mode === 'after' || (G.mode === 'cine' && G.cine?.name !== 'Respect')) && G.winner?.st === 'bow' && G.winner.t > 150) { const w = G.winner; w.bowed = 1; w.set('win'); } // the bow is over: now enjoy it
  if (G.mode === 'after' && G.afterT < 45) for (const k in tapped) tapped[k] = 0;
  if (G.mode === 'after' && (++G.afterT > (G.over ? 230 : 190) || (G.afterT > 70 && !G.demo && Object.values(tapped).some(Boolean)))) { for (const k in tapped) tapped[k] = 0; G.zoom = 0; if (G.over) result(); else { G.round++; startRound(); } }
}

/* ---------- camera and frame loop ---------- */
const cp = V(0, 1.6, 7), cl = V(0, 1, 0), tp = V(), tl = V();
function camera(dt, t) {
  const asp = cam.aspect, tan = Math.tan(cam.fov * Math.PI / 360);
  if (G.mode === 'scene') Scene.camera(t);
  else if (G.mode === 'cine' && Drama.camera());
  else if (G.mode === 'title' || !D) { const port = asp < .9, d = port ? 5.6 : 3.5; tl.set(port ? 0 : -.55, port ? .78 : 1.12, 0); if (Closet.live) { const e = d * (port ? 1.05 : 1.34); tl.set(0, 1.08, 0); tp.set(.5 + Math.sin(t * .22) * .2, 1.35, e); } else { const go = G.showing = lerp(G.showing || 0, A && A.st === 'atk' ? 1 : 0, .06), x = A ? A.x : 0; tl.x += x + go * .22; tp.set(tl.x + Math.sin(t * .22) * .35 + (port ? .3 : .5), port ? 1.35 : 1.42, d + go * .55); } } // step back a little and stay with whoever is showing off
  else {
    const mid = (A.x + D.x) / 2, sep = Math.abs(A.x - D.x), up = clamp(Math.max(A.y, D.y), 0, 1.9), z = G.zoom, port = asp < .8; let d = Math.max((port ? 3.1 : 2.68) / (2 * tan), (sep + (port ? 1.5 : 2.1)) / (2 * tan * asp)); if (G.mode === 'intro') d *= 1 + .35 * Math.max(0, 1 - G.introT / 70); if (G.mode === 'after' && G.winner && !port) d *= .92; const pick = G.mode === 'finish' && G.winner === A && !port; if (pick) d *= 1.2;
    const cy = port ? .1 * 2 * tan * d : 1.14; tl.set(mid, cy + up * .28 + (pick ? .3 : 0), 0); tp.set(mid + (G.mode === 'intro' ? (1 - Math.min(1, G.introT / 75)) * 2.4 : 0), (port ? cy + .42 : 1.32) + up * .2, d);
    if (G.demo) { d = Math.max(d, 4.4) * Guide.zoom; tl.set(mid, 1.02 + up * .3, 0); tp.set(mid, 1.25 + up * .2, d); }
    if (G.mode === 'after' && ['win', 'bow'].includes(G.winner?.st) && !G.demo) { const w = G.winner, s = w.o.scale; tl.set(w.x + (port ? 0 : w.f * .25), 1.02 * s, 0); tp.set(w.x + w.f * .8, 1.05, port ? 4.3 : 3.5); } // stay with the winner
    else if (z && G.focus && !G.demo) { const f = G.focus; tl.set(lerp(mid, f.x, .5), (port ? .1 * 2 * tan * d * .86 + .12 : 1.2) + clamp(f.y, 0, 1.8) * .5, 0); tp.set(tl.x + f.f * (G.calm ? 0 : 1.1), 1.0, d * (port ? .86 : .68)); }
  }
  const k = G.cut ? 1 : 1 - Math.pow(G.mode === 'scene' ? .2 : G.zoom ? .0009 : .004, dt); G.cut = 0; cp.lerp(tp, k); cl.lerp(tl, k); G.shake *= Math.pow(.004, dt); const s = G.calm ? 0 : G.shake * .055; cam.position.set(cp.x + rnd(s, -s), cp.y + rnd(s, -s), cp.z); cam.lookAt(cl.x, cl.y, cl.z);
  { const o = arena.stage.off; arena.key.position.set(cl.x + o[0], o[1], o[2]); } arena.key.target.position.set(cl.x, .6, 0);
}
let last = 0, acc = 0, slowN = 0, frames = 0; G.clock = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = last ? (now - last) / 1000 : 0; last = now; const dt = Math.min(raw, .05); if (G.paused || document.hidden) return render();
  if (raw > .021 && raw < .2) slowN++; if (++frames >= 45) { if (slowN > 24) { if (quality <= 1.1) G.lite = 1; if (quality > .75) { quality = Math.max(.75, quality * .82); size(); store.set('q', Math.max(1, quality)); } } frames = slowN = 0; }
  if (G.lite) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = frames % 2 === 0; } // slow phones redraw shadows every other frame
  const hurry = G.mode === 'cine' && G.cine?.seen && G.cine.t > 12 && Object.values(pad).some(Boolean), sd = hurry ? dt * 3 : dt * (G.stop > 0 ? 1 : G.slow); acc += sd; let n = 0; while (acc >= 1 / 60 && n++ < 4) { step(); acc -= 1 / 60; } if (n >= 4) acc = 0; advance(dt, G.stop > 0 ? sd * .04 : sd, G.stop > 0 ? 1 : clamp(acc * 60, 0, 1));
}
// the fight thinks 60 times a second; the picture is drawn at the exact moment between two of those thoughts
function between(f, al) {
  const o = [f.x, f.y, f.ang, f.t]; if (al < 1 && f.x0 !== undefined && Math.abs(f.x - f.x0) < .4) { f.x = lerp(f.x0, f.x, al); f.y = lerp(f.y0, f.y, al); if (Math.abs(f.ang - f.a0) < 1.2) f.ang = lerp(f.a0, f.ang, al); f.t = Math.max(0, f.t - 1 + al); }
  if (G.stop > 0 && G.hurt === f && !G.calm) f.x += ((G.stop | 0) % 2 ? .011 : -.011); return o;
}
function advance(dt, sd, al = 1) { G.clock += sd; TIME.value = G.clock % 600; const keep = [A, D].map(f => f && between(f, al)); if (A) A.B[4].scale.setScalar(G.big ? 1.55 : 1); if (D) D.B[4].scale.setScalar(G.big ? 1.55 : 1); if (A) A.pose(Math.max(sd, 1e-5), D || A); if (D) D.pose(Math.max(sd, 1e-5), A); arena.update(sd, G.clock, renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360))); camera(dt, G.clock); [A, D].forEach((f, n) => { if (f) [f.x, f.y, f.ang, f.t] = keep[n]; }); if (D && G.mode !== 'scene') bars(); const low = A && D ? 1 - Math.min(A.hp / A.o.hp, D.hp / D.o.hp) : 0; Sound.music(G.mode === 'fight' || G.mode === 'ko' ? low : G.mode === 'title' ? -1 : 0); render(); }
const render = () => { renderer.render(scene, cam); if (!G.lite && !G.noGlow) Shine.draw(); }; VP.on = 1;
// build every shader and send every picture to the graphics chip behind the loading sign, hidden things too, so nothing stutters mid-fight
function warm() {
  const hid = []; scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); renderer.compile(scene, cam);
  scene.traverse(o => { for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture && m[k].image) renderer.initTexture(m[k]); for (const k in m.uniforms || {}) { const t = m.uniforms[k].value; if (t && t.isTexture && t.image) renderer.initTexture(t); } } });
  for (const o of hid) o.visible = false;
}

/* ---------- controls: left thumb steers, right thumb strikes ---------- */
const touches = new Map(), L = $('pad'), KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', j: 'p', k: 'k', l: 'b' }, held = {};
const goFury = () => { if (A && A.meter >= 100) { G.fq = 30; $('fury').classList.add('hit'); setTimeout(() => $('fury').classList.remove('hit'), 300); } }, ACTS = [...document.querySelectorAll('#acts button[data-k]')], near = (b, t) => { const r = b.getBoundingClientRect(), x = Math.max(r.left - t.x, 0, t.x - r.right), y = Math.max(r.top - t.y, 0, t.y - r.bottom); return Math.hypot(x, y); };
function read() {
  const was = { ...pad };
  for (const k in pad) pad[k] = held[k] ? 1 : 0;
  for (const t of touches.values()) {
    if (t.zone === 'pad') { const r = L.getBoundingClientRect(), x = (t.x - r.left - r.width / 2) / (r.width / 2), y = (t.y - r.top - r.height / 2) / (r.height / 2), m = Math.hypot(x, y); if (m < .14) continue; const X = Math.abs(x) / m, Y = Math.abs(y) / m; if (X > .42) pad[x > 0 ? 'r' : 'l'] = 1; if (Y > (y > 0 ? .5 : .62)) pad[y > 0 ? 'd' : 'u'] = 1; }
    else {
      const d = ACTS.map(b => [near(b, t), b.dataset.k]).sort((a, b) => a[0] - b[0]); if (d[0][0] < 60 && d[0][1] !== 'f') pad[d[0][1]] = 1; // one thumb is one button, always the nearest: nothing ever needs two of these at once
    }
  }
  for (const k in pad) if (pad[k] && !was[k]) tapped[k] = 1;
  document.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', !!pad[b.dataset.k]));
}
{ const e = $('touch');
  e.addEventListener('pointerdown', v => { v.preventDefault(); if (A && A.meter >= 100 && near($('fury'), { x: v.clientX, y: v.clientY }) < 10) { goFury(); return; } try { e.setPointerCapture(v.pointerId); } catch (_) { } touches.set(v.pointerId, { zone: near(L, { x: v.clientX, y: v.clientY }) <= near($('acts'), { x: v.clientX, y: v.clientY }) ? 'pad' : 'acts', x: v.clientX, y: v.clientY }); read(); });
  e.addEventListener('pointermove', v => { const t = touches.get(v.pointerId); if (t) { t.x = v.clientX; t.y = v.clientY; read(); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, v => { if (touches.delete(v.pointerId)) read(); });
  for (const n of ['touchstart', 'touchend']) e.addEventListener(n, v => v.preventDefault(), { passive: false }); } // stops the iPhone magnifier
addEventListener('keydown', e => { if (e.target.closest?.('textarea')) return; if ((e.key === 'i' || e.key === 'f') && document.body.dataset.mode === 'fight') return goFury(); const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k && document.body.dataset.mode === 'fight') { e.preventDefault(); if (!e.repeat) { held[k] = 1; read(); } } });
addEventListener('keyup', e => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k) { held[k] = 0; read(); } }); addEventListener('blur', () => { for (const k in held) held[k] = 0; touches.clear(); read(); });
for (const n of ['contextmenu', 'selectstart', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest?.('textarea') && !e.target.parentElement?.closest('#code')) e.preventDefault(); }); document.addEventListener('touchmove', e => { if (!e.target.closest('#glist,#clist,.scroll,textarea')) e.preventDefault(); }, { passive: false });

if (!ROSTER[G.pick] || !isOpen(ROSTER[G.pick])) G.pick = 0; { const h = new Date().getHours(); if (h < 4) { G.night = true; arena.night(true); } }
