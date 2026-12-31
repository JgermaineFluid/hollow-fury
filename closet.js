// Coins, outfits, bounty fights and pit rules. Coins only come from fighting; there is nothing here to pay for.
const PRICE = [300, 600, 1000, 1500, 2200, 5000, 8000], NEEDWIN = [1, 3, 6, 10, 15, 20, 25], late = id => !!SRC[id], cost = (id, i) => late(id) ? [1200, 5000][i] : PRICE[i], needs = (id, i) => late(id) ? [3, 12][i] : NEEDWIN[i], coinText = n => n.toLocaleString() + (n === 1 ? ' coin' : ' coins');
const RULES = [ // every third fight in a run is played by an odd rule, for extra coins
  { id: 'meter', n: 'Hot iron', d: 'Both Fury meters fill on their own.', meter: .11 },
  { id: 'blood', n: 'Glass bones', d: 'Every hit hurts half as much again.', hit: 1.5 },
  { id: 'sudden', n: 'Sudden death', d: 'One round. Win it or go home.', one: 1 },
  { id: 'grav', n: 'Thin air', d: 'Everything floats. Long air combos.', grav: .68 },
  { id: 'dark', n: 'Lights out', d: 'The power is off.', dark: 1 }
];
const Closet = {
  coins: store.get('coins', null), own: store.get('own', {}), worn: store.get('worn', {}), won: store.get('won', {}), all: store.get('allfits', 0), sel: 0, live: false,
  init() { if (this.coins !== null) return; const xp = store.get('career', {}); let sum = 0; for (const id in xp) { sum += xp[id]; this.won[id] = Math.min(5, xp[id] / 260 | 0); } this.coins = 150 + Math.min(1500, sum / 4 | 0); this.save(); }, // older players start with something for what they have done
  save() { store.set('coins', this.coins); store.set('own', this.own); store.set('worn', this.worn); store.set('won', this.won); },
  has(id, i) { return !!this.all || (this.own[id] || []).includes(SKINS[id][i].id); },
  look(id) { const k = this.worn[id], i = k ? SKINS[id].findIndex(s => s.id === k) : -1; return i >= 0 && this.has(id, i) ? SKINS[id][i] : null; },
  next(id) { const i = SKINS[id].findIndex((s, i) => !this.has(id, i)); return i < 0 ? null : { i, s: SKINS[id][i], coins: Math.max(0, cost(id, i) - this.coins), wins: Math.max(0, needs(id, i) - (this.won[id] || 0)) }; },
  /* ---- before a fight ---- */
  plan(o) { // what the other corner wears, and by which rule
    const b = G.bounty; G.bounty = null; const L = SKINS[o.id]; G.paid = b ? 2 : 1; G.rule = null; if (G.train) { G.paid = 0; return null; }
    if (!b && G.streak % 3 === 2) { const R = RULES.filter(r => r.id !== this.lastR); G.rule = R[Math.random() * R.length | 0]; this.lastR = G.rule.id; G.paid = 1.5; }
    return b ? L[b.i] : G.streak && Math.random() < .5 ? L[Math.random() * L.length | 0] : null;
  },
  begin() { const B = G.bout; if (B?.as) $('nD').textContent = B.as; if (G.rule?.one || B?.one) { A.wins = D.wins = 1; G.round = 3; } this.dark = !!G.rule?.dark; arena.night(!!G.night || this.dark); const r = G.rule; if (r) setTimeout(() => { if (G.rule === r) toast(r.n, r.d); }, 900); for (const [f, ms] of [[A, 350], [D, 700]]) if (f.look) setTimeout(() => { if (f.look && (f === A || f === D)) arena.themed(f.bone(2), f.look.aura, 46, f.f); }, ms); }, // a dressed fighter arrives with a flourish
  title() { const B = G.bout; return B ? [B.as || D.look?.name || D.o.name, G.rule?.n, D.temper?.name + ' weapon'].filter(x => x && !x.startsWith('undefined')).join(', ') : G.rule ? G.rule.n : D.look ? D.look.name + (G.paid === 2 ? ', bounty' : '') : D.o.name; },
  rules() { const r = G.rule; if (r?.meter) for (const f of [A, D]) if (f.fury < 0) f.meter = Math.min(100, f.meter + r.meter); },
  /* ---- after a fight ---- */
  pay(win, grade, tasks) {
    const id = A.o.id, day = new Date().toDateString(), first = win && store.get('day', '') !== day, parts = [[win ? 'Win' : 'Fight', (win ? G.bout?.base || [100, 140, 190][G.level] : 35)]]; if (win) { this.won[id] = (this.won[id] || 0) + 1; const g = { S: 60, A: 40, B: 25, C: 10, D: 0 }[grade]; if (g) parts.push(['Grade ' + grade, g]); if (G.streak > 1) parts.push(['Streak', Math.min(6, G.streak - 1) * 12]); } if (tasks) parts.push(['Challenges', tasks * 60]); if (win && G.bout?.prize) parts.push([G.bout.what, G.bout.prize]); if (G.shaken) parts.push(['Shaken loose', G.shaken * 2]);
    let sum = parts.reduce((a, p) => a + p[1], 0); if (win && G.paid > 1) { const x = Math.round(sum * (G.paid - 1)); parts.push([G.rule ? G.rule.n : 'Bounty', x]); sum += x; } if (first) { store.set('day', day); parts.push(['First win today', 100]); sum += 100; }
    const was = this.next(id), had = this.coins; this.coins += sum; this.save(); $('rparts').textContent = parts.map(p => p[0] + ' ' + p[1]).join('   '); this.count($('rcoin'), 0, sum, n => '+' + coinText(n));
    const n = this.next(id), b = $('rnext'), ready = n && !n.coins && !n.wins; b.classList.toggle('hot', !!ready); b.textContent = !n ? 'Outfits' : ready ? n.s.name + ' is ready. Get it' : n.s.name + ': ' + [n.coins && coinText(n.coins), n.wins && n.wins + (n.wins > 1 ? ' wins' : ' win')].filter(Boolean).join(' and ') + ' to go'; b.dataset.i = n ? n.i : 0;
    if (ready && was && (was.coins || was.wins)) { Sound.play('st_secret', .7); toast('Outfit ready', n.s.name); }
    this.offer(win); this.show();
  },
  offer(win) { const l = foes(), o = l[G.streak % l.length], b = $('bounty'); G.offer = null; b.hidden = !win || !!G.bout; if (b.hidden) return; const i = Math.random() * SKINS[o.id].length | 0; G.offer = { i }; b.textContent = 'Bounty: ' + SKINS[o.id][i].name + ', double coins'; },
  count(e, a, b, f) { cancelAnimationFrame(this.raf); const t0 = performance.now(), go = t => { const u = clamp((t - t0) / 900, 0, 1); e.textContent = f(Math.round(a + (b - a) * (1 - (1 - u) ** 3))); if (u < 1) this.raf = requestAnimationFrame(go); }; e.textContent = f(b); if (!G.calm) this.raf = requestAnimationFrame(go); },
  show() { $('purse').textContent = coinText(this.coins); $('cpurse').textContent = coinText(this.coins); const o = ROSTER[G.pick], n = o && this.next(o.id), g = Market.ready(); $('near').textContent = g ? 'Goal reached: ' + g.n + '' : n ? n.s.name + ': ' + ([n.coins && coinText(n.coins), n.wins && n.wins + (n.wins > 1 ? ' wins' : ' win')].filter(Boolean).join(' and ') || 'ready to buy') + (n.coins || n.wins ? ' to go' : '') : ''; $('near').className = g || (n && !n.coins && !n.wins) ? 'hot' : ''; },
  /* ---- one screen for the shop, the ladder and the story: a list on the left, whoever it is about on the right ---- */
  async open(kind = 'shop', tab, sel) {
    this.kind = kind; this.B = Boards[kind]; this.tab = tab ?? this.B.first?.() ?? 0; this.sel = sel ?? -1; this.live = true; G.spin = kind === 'shop' ? -.55 : 0; this.o0 = this.o = ROSTER[G.pick]; if (D) { D.dispose(); D = null; } FX.clear(); G.mode = 'title'; document.body.dataset.mode = 'title'; document.body.classList.add('dressing'); $('closet').hidden = false; $('hud').classList.remove('dim'); arena.night(!!G.night); this.fill(); this.wear();
  },
  close() {
    this.live = false; this.job++; this.play = null; Edges.unshow(); if (A) Edges.veil(A, false); $('closet').hidden = true; document.body.classList.remove('dressing'); cam.clearViewOffset(); G.spin = 0; const o = ROSTER[G.pick];
    if (this.ret === 1 && this.o0 === o) { this.ret = 0; show('result'); const n = this.next(o.id); $('rnext').className = 'txt' + (n && !n.coins && !n.wins ? ' hot' : ''); $('rnext').textContent = 'Shop'; loadHead(o.id).then(() => { A?.dispose(); A = make(o, 0, this.look(o.id)); Market.equip(A); A.x = 0; $('load').hidden = true; }); return; }
    this.ret = 0; G.streak = 0; G.lost = 0; G.bout = null; show('title'); showPick();
  },
  leave() { this.live = false; this.job++; this.play = null; Edges.unshow(); if (A) Edges.veil(A, false); $('closet').hidden = true; document.body.classList.remove('dressing'); cam.clearViewOffset(); G.spin = 0; }, // straight into a fight or a scene
  view() { const W = VP.w, H = VP.h; if (W < H) cam.setViewOffset(W, H, 0, H * .2, W, H); else cam.setViewOffset(W, H, -W * .2, H * .075, W, H); },
  fill() {
    const B = this.B, L = this.list = B.items(this.o, this.tab), tabs = B.tabs || []; $('cname').textContent = B.name || this.o.name; $('cprev').hidden = $('cnext').hidden = !!B.name; $('cpurse').hidden = false;
    $('ctabs').hidden = !tabs.length; $('ctabs').replaceChildren(...tabs.map((t, i) => { const b = document.createElement('button'); b.textContent = typeof t === 'function' ? t() : t; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === this.tab); if (B.dot?.(i)) b.className = 'dot'; b.onclick = () => { if (this.tab === i) return; this.tab = i; this.sel = -1; this.fill(); this.wear(); }; return b; }));
    if (!L[this.sel]) this.sel = Math.max(0, L.findIndex(m => m.on)); const ul = $('clist'), top = this.shownTab === this.kind + this.tab + this.o.id ? ul.scrollTop : 0; this.shownTab = this.kind + this.tab + this.o.id;
    ul.replaceChildren(...L.map((m, i) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'); n.textContent = m.n; t.textContent = m.r || ''; b.className = m.c || ''; b.append(n, t); if (m.rare) { const q = document.createElement('i'); q.textContent = m.rare; n.append(q); b.classList.add('rare', m.rare.toLowerCase()); } if (m.legend) b.classList.add('legend'); b.setAttribute('aria-pressed', i === this.sel); b.onclick = () => { if (this.sel === i) return; this.sel = i; this.fill(); this.wear(); }; li.append(b); return li; })); ul.scrollTop = top; if (!top) ul.children[this.sel]?.scrollIntoView({ block: 'nearest' });
    const m = L[this.sel], b = $('cbuy'); $('cfit').textContent = m.t || m.n; $('cline').textContent = m.d || ''; $('cneed').replaceChildren(); if (m.keys) $('cneed').append(Guide.glyphs({ keys: m.keys }, 0)); if (m.need) $('cneed').append(m.need); b.textContent = m.b || ''; b.hidden = !m.b; b.disabled = !m.f; this.show();
  },
  async wear(fx) { // bring the right person on, dressed the right way
    const m = this.list[this.sel], [o, s] = m.show || [this.o, this.look(this.o.id)], my = this.job = (this.job || 0) + 1; this.view(); this.play = null; this.dt = 0; Edges.unshow(); if (A) Edges.veil(A, false); if (m.stage) arena.stage.set(m.stage);
    if (!(A && A.o === o && A.look === (s || null) && A.alt === (o.altCol || 0))) { const slow = setTimeout(() => { if (my === this.job) $('load').hidden = false; }, 140); await Prep.run(o.id, 1); clearTimeout(slow); if (my !== this.job || !this.live) return; A?.dispose(); A = make(o, 0, s); $('load').hidden = true; G.ready = true; warm(); } A.reset(); A.x = 0; A.temper = m.temper || null; A.arms.trail.visible = true;
    if (s && !m.play) { A.pose(.016, A); arena.themed(A.bone(2), s.aura, fx ? 60 : 14, 1); } if (m.play) { this.play = m.play; this.pt = 0; this.pi = 0; }
  },
  show1() { // the fighter shows off whatever is selected
    if (!A || !this.play || !$('load').hidden) return; const tm = this.list[this.sel]?.temper;
    if (tm && this.dt < 230) { this.dt++; Edges.veil(A, true); A.armT = 0; A.arms.draw = 0; Edges.show(A, tm.id, this.dt); return; } if (Edges.on) { Edges.unshow(); Edges.veil(A, false); this.pt = 0; } if (tm && this.pi >= this.play.length && this.pt > 30) { this.dt = 0; this.pi = 0; this.pt = 0; A.reset(); A.x = 0; return; } if (G.stop > 0) G.stop--; stepShots(); this.pt++; if (A.st === 'idle' && this.pt > 34) { this.pt = 0; if (this.pi >= this.play.length) { this.pi = 0; this.pt = -26; A.x = 0; A.arms.hist.length = 0; } else A.attack(this.play[this.pi++]); } A.f = 1; A.armT = Math.max(A.armT, 5); A.step(NONE, DUMMY); A.y = Math.max(0, A.y); if (tm) A.x = clamp(A.x, -.25, .15); if (this.pt === 1) A.x = lerp(A.x, 0, .5); G.shake = Math.min(G.shake, .2);
  },
  buy() { const m = this.list[this.sel]; if (!m?.f || performance.now() - (this.tap || 0) < 450) return; this.tap = performance.now(); const t = this.tab, was = this.o; m.f(); if (this.live) { this.save(); if (this.tab === t && this.o === was && this.sel >= 0) { const i = this.B.items(this.o, t).findIndex(x => x.n === m.n); if (i >= 0) this.sel = i; } this.fill(); } }, // what you just bought stays selected, so a second tap never buys the next thing
  spend(n) { if (this.coins < n) return false; this.coins -= n; tally('spend'); return true; },
  party(k = 'coin') { Sound.play('st_secret', .8); arena.coins(A.bone(2), 40); arena.themed(A.bone(2), k, 60, 1); },
  turn(d) { do G.pick = (G.pick + d + ROSTER.length) % ROSTER.length; while (!isOpen(ROSTER[G.pick])); store.set('pick2', G.pick); this.o = ROSTER[G.pick]; this.sel = -1; G.spin = -.55; this.fill(); arena.stage.set(place(this.o)); Sound.vox(this.o.id); this.wear(); }
};
const DUMMY = { x: 1.3, y: 9, z: 0, f: -1, st: 'idle', dummy: 1, hp: 100, meter: 0, combo: 0, fury: -1, o: { hp: 100, scale: 1 }, grounded: false, free: () => true, bone: () => V(1.3, 1, 0) };
const Boards = {};
Closet.init();
$('fits').onclick = () => { if (G.ready) Closet.open('shop', Market.ready() ? 4 : 0); }; $('cclose').onclick = () => Closet.close(); $('cprev').onclick = () => Closet.turn(-1); $('cnext').onclick = () => Closet.turn(1); $('cbuy').onclick = () => Closet.buy();
$('rnext').onclick = () => { if (G.bout) return; Closet.ret = 1; Closet.open('shop', 0, +$('rnext').dataset.i + 1); }; // a run survives a visit to the shop
$('bounty').onclick = () => { G.bounty = G.offer; startMatch(); };
{ let x0 = null; const s = $('cspin'); s.onpointerdown = e => { x0 = e.clientX - (G.spin || 0) * 130; try { s.setPointerCapture(e.pointerId); } catch (_) { } }; s.onpointermove = e => { if (x0 !== null) G.spin = (e.clientX - x0) / 130; }; s.onpointerup = s.onpointercancel = () => x0 = null; } // drag to turn them round
addEventListener('sized', () => { if (Closet.live) Closet.view(); });
