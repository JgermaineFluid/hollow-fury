// The controls menu: every move a fighter has, shown by the fighter, with the buttons lighting up in time. "Try it" turns any row into a practice goal.
const STRIKE = { jab: 'Jab', cross: 'Cross', palm: 'Palm strike', hook: 'Hook', club: 'Club', backfist: 'Backfist', elbow: 'Elbow', power: 'Power punch', overhand: 'Overhand', headbutt: 'Headbutt', body: 'Body blow', calf: 'Calf kick', round: 'Roundhouse', high: 'High kick', knee: 'Knee', side: 'Side kick', spin: 'Spinning kick', teep: 'Push kick', dropkick: 'Dropkick', flyknee: 'Flying knee', axe: 'Axe kick', shoulder: 'Shoulder charge', flipkick: 'Flip kick', upper: 'Uppercut', sweep: 'Sweep' };
const ABOUT = { rime: 'Freezes them solid. Walk up and take a free combo.', storm: 'Spins through them and throws them up.', floe: 'Slides under high attacks and takes the legs.', still: 'Wait for a hit, then freeze whoever threw it.', avalanche: 'Leaps in and brings the axe down. Breaks a guard.', winter: 'Four cuts, then the axe comes down.', iai: 'Draw and cut in one breath. Covers ground fast.', moon: 'Rising cut that beats jumps.', gale: 'Throws a cutting wind across the pit.', reed: 'A waiting stance. Let them hit it, and pay for it.', leaf: 'Vanishes and drops from above.', thousand: 'Too fast to count.', hook2: 'The hook drags them in to you.', whip: 'Long chain sweep to keep them out.', rush: 'Charges through and tackles.', halo: 'Chain spins all round you.', bounty: 'Reel in, then finish the job.', flurry: 'A storm of spear points.', tail: 'Wide spin that clears space.', toss: 'Throws the spear.', vault: 'Pole vault into a kick.', wheel: 'Rolling spear wheel.', fang: 'Lunging double cut.', cyc: 'Spins with both blades out.', slide: 'Slides under high attacks.', smoke: 'Gone. Then behind them.', moonfall: 'Drops on them from overhead.', toll: 'A bell note runs along the floor. Jump it or block low.', peal: 'Three swings of the hammer, all the way round.', echo: 'A ring of sound that leaves them reeling.', hush: 'Wait for a swing. Silence it.', clapper: 'A headbutt from a man with a bell for a head.', lasttoll: 'Three tolls. Ask not.', splinter: 'Two handfuls of broken porcelain.', waltz: 'Spins like the thing on top of a music box.', dollstep: 'Gone. Then behind them, blade first.', mirror: 'A waiting stance. Whatever they swing, she returns.', pirou: 'Vanishes and folds down from above.', ninth: 'Five cuts. She has had practice.', crane: 'The longest hook in the pit. Reels them in.', slagline: 'Pours a line of slag along the floor. Block low.', overtime: 'The chain goes round and round.', audit: 'Wait for their mistake. Then correct it.', pinkslip: 'Drags them in and lets them go.', welldone: 'Up, then down. Well done.', quake: 'Hits the floor. Jump or be tripped.', bellows: 'Big forward hammer blast.', ram: 'Runs straight through a guard.', wreck: 'Swings the hammer like a wrecking ball.', skull: 'Grabs hold and headbutts.', spit: 'Spits molten slag.', eruption: 'The ground opens up.', charge2: 'Unstoppable run.', melt: 'Spinning slag blade.', pour: 'Pours fire across the floor.', heat: 'Three times down, and the hammer runs hot.' };
const Guide = {
  tabs: ['Basics', 'Specials', 'Combos', 'Defence', 'Finishers'], tab: 0, sel: 0, live: false,
  /* ---- what is in the book ---- */
  tok: t => t.length > 1 ? ({ w: 'b', b: '<' }[t[0]] || t[0]) + t[1] : t, // f d u: directions, <: back, b: the Block button
  book(o) {
    const id = o.id, K = KIT[id], T = this.tok, chain = (n, t, d) => ({ n, d: d || K[t].map(m => STRIKE[m]).join(', then ').replace(/, then (.*), then/, ', $1, then'), s: K[t].map(() => T(t)), str: K[t].join('>'), min: K[t].length }), sp = ([q, b, m]) => ({ n: MOVES[m].name, d: ABOUT[m] || '', s: [...q, b], motion: 1, mv: m, foe: MOVES[m].counter ? 'swing' : 'stand', gap: MOVES[m].proj || MOVES[m].pull || MOVES[m].adv > 3 ? 1.9 : 1.05 });
    const amp = SPECIAL[id].slice(0, 5).find(([, , m]) => { const v = MOVES[m]; return !v.proj && !v.pull && !v.grab && !v.counter; }) || SPECIAL[id][0], secret = SPECIAL[id][5], found = FOUND.secret[id + ':' + secret[2]];
    return [
      [{ h: 'Punches and kicks' }, chain('Punches', 'p'), chain('Kicks', 'k'), chain('Forward punches', 'fp'), chain('Forward kicks', 'fk'), chain('Back punches', 'bp'), chain('Back kicks', 'bk'),
      { h: 'Charge it up' }, { n: 'Charged punch', d: 'Tap and keep holding. A full charge breaks a guard. Block or step back to cancel.', s: ['p'], hold: 1, holdN: 78, chg: 'p', gap: 1.7 }, { n: 'Charged kick', d: 'Slow, but it hits like a truck. Being hit while charging hurts more.', s: ['k'], hold: 1, holdN: 78, chg: 'k', gap: 1.7 },
      { h: 'High and low' }, { n: 'Uppercut', d: 'Launches them. Keep hitting while they are in the air.', s: ['dp'], str: 'upper' }, { n: 'Sweep', d: 'Takes the legs. Beats a standing guard.', s: ['dk'], str: 'sweep' }, { n: 'Jump attack', d: 'Must be blocked standing up.', s: ['uf', 'k'], wait: [15], air: 'airK', gap: 1.9 },
      { h: 'Moving' }, { n: 'Dash', d: 'Tap the same way twice. Works backward too.', s: ['f', 'f'], motion: 1, gap: 2.6, act: 'dash' }],
      [{ h: o.wname }, chain('Quick cuts', 'wp', 'Fast weapon hits. Hold Block, then punch.'), { n: 'Heavy cut', d: 'Slow and strong. Good at the end of a combo.', s: ['bk'], str: K.wk[0] }, { n: 'Diving cut', d: 'Weapon strike from the air.', s: ['uf', 'bp'], wait: [15], air: 'airW', gap: 1.8 },
      { h: 'Special moves' }, ...SPECIAL[id].slice(0, 5).map(sp), found ? { ...sp(secret), sec: 1 } : { n: 'Secret technique', d: 'Nobody will tell you. Try things in a fight.', lock: 1 }, { h: 'From the shop' }, ...ARTS[id].map(a => Market.owns(a[2]) ? { ...sp(a), d: ARTTEXT[a[2]], art: a[2] } : { n: MOVES[a[2]].name, d: 'Buy it in the shop for ' + coinText(a[3]) + '.', lock: 1 }),
      { h: 'With meter' }, { n: 'Amplify', d: `Tap Block as a special lands, like ${MOVES[amp[2]].name}. Costs some meter.`, s: [...amp[0], amp[1], 'b'], motion: 1, amp: 1, meter: 60, key: 'amplify' }, { n: 'Surge', d: 'Land a hit, then tap toward them twice. You rush in and the combo carries on. Once a combo, for a third of the meter.', s: ['p', 'f', 'f', 'p', 'k'], surge: 1, meter: 60, key: 'surge' }, { n: 'Fury', d: 'Full meter only. Tap the Fury button that appears above Punch. Seven hits, no escape.', s: ['pk'], meter: 100, key: 'fury', long: 1 }],
      [{ h: 'Signature combos' }, ...NAMED[id].map(([s, n]) => ({ n, s: s.split(' ').map(T), named: n, got: FOUND.named[id + ':' + n] })),
      { h: 'Launch and juggle' }, { n: 'Air combo', d: 'Uppercut, hold Jump to follow them up, then tap Punch three times.', s: ['dp', 'u', 'p', 'p', 'p'], airc: 1, key: 'air' }],
      [{ h: 'Guarding' }, { n: 'Block', d: 'Hold it. Stops high and middle attacks.', s: ['b'], hold: 1, foe: 'swing', key: 'guard' }, { n: 'Low block', d: 'Stops sweeps. Jump attacks go over it.', s: ['db'], hold: 1, foe: 'low', key: 'guard' }, { n: 'Perfect block', d: 'Tap Block at the very last moment. They stagger.', s: ['b'], just: 1, foe: 'swing', key: 'perfect' }, { n: 'Punish', d: 'Block the big swing, then hit back before they recover.', s: ['b', 'p', 'p', 'k'], punish: 1, foe: 'swing', key: 'punish' },
      { h: 'Grabs' }, { n: 'Throw', d: 'Up close. Goes straight through a guard.', s: ['pk'], foe: 'guard', gap: .9, key: 'throw' }, { n: 'Escape a throw', d: 'Tap Punch or Kick the moment they grab you.', s: ['p'], foe: 'grab', esc: 1, key: 'escape' },
      { h: 'Getting out' }, { n: 'Breaker', d: 'While being hit, press toward them and Block. Costs half your meter.', s: ['fb'], foe: 'combo', brk: 1, meter: 60, key: 'breaker' }],
      [{ h: 'When told to finish it' }, ...finsOf(id, Closet.look(id)).map((F, i) => ({ n: F[0], d: (i ? 'Stand close. ' : 'Stand close, or tap its name on screen. ') + FINKEYS[i][3] + (i ? '' : Closet.look(id) ? ' This one comes with the outfit.' : ' Every outfit has its own.'), s: FINKEYS[i][2], motion: 1, fin: F, key: 'fin' })), FOUND.secret.cast ? { n: 'Cast In Iron', d: 'Back, forward, down, Kick.', s: ['b', 'f', 'd', 'k'], motion: 1, fin: CAST, back: 1, key: 'fin', sec: 1 } : { n: 'Another way', d: 'There is a fourth finisher. The iron remembers it.', lock: 1 }]
    ];
  },
  /* ---- drawing buttons: the same pictures as the ones under your thumbs ---- */
  key(c) { const e = document.createElement('i'); e.className = 'gk ' + (c === 'p' || c === 'k' ? 'act' : c === 'b' ? 'act blk' : 'dir'); e.append(document.querySelector(`.ctl [data-k="${{ f: 'r' }[c] || (c === '<' ? 'l' : c)}"] svg`).cloneNode(true)); return e; },
  steps(m) { return m.s.map((s, i) => [...s].map(c => c === 'b' && m.motion && !(m.amp && i === m.s.length - 1) ? '<' : c)); }, // in a motion, b means back
  glyphs(m, big) { const w = document.createElement('span'); w.className = 'gl' + (big ? ' lg' : ''); if (m.lock) { w.textContent = '? ? ?'; return w; } m.keys.forEach((ks, i) => { const g = document.createElement('span'); g.className = 'gs'; g.dataset.i = i; ks.forEach((c, j) => { if (j) g.append('+'); g.append(this.key(c)); }); if (m.hold && big) g.append('hold'); w.append(g); }); return w; },
  /* ---- opening and closing ---- */
  open(live) {
    this.live = live; this.o = ROSTER[G.pick]; $('guide').hidden = false; document.body.classList.toggle('demo', live); $('gprev').hidden = $('gnext').hidden = !live; $('gtry').hidden = !live && !G.train; this.fill(); if (live) this.stage();
  },
  async stage() { // bring in a sparring partner for the demonstrations
    const my = this.job = (this.job || 0) + 1; G.demo = null; $('load').hidden = false; const o = this.o, foe = ROSTER.find(x => x.id === (o.id === 'voss' ? 'ronin' : 'voss')); await Promise.all([loadHead(o.id), loadHead(foe.id)]); await tick(); if (my !== this.job || !this.live) return;
    const lk = Closet.look(o.id); if (A?.o !== o || A.look !== lk) { A?.dispose(); A = make(o, 0, lk); } if (!D || D.o !== foe) { D?.dispose(); D = make(foe, 1); } A.arms.trail.visible = D.arms.trail.visible = true; $('load').hidden = true; Market.equip(A);
    this.mute ||= ['voice', 'say', 'announce'].map(k => [k, Object.getOwnPropertyDescriptor(Sound, k), Sound[k] = () => 0]); G.train = 1; G.demo = new Demo(); G.demo.start(this.cur()); this.view();
  },
  view() { const W = VP.w, H = VP.h, port = W < H; if (port) { cam.setViewOffset(W, H, 0, H * .235, W, H); this.zoom = 1.1; } else { cam.setViewOffset(W, H, -W * .235, H * .15, W, H); this.zoom = 1.3; } },
  leave() { this.live = false; this.job++; G.demo = null; FX.clear(); cam.clearViewOffset(); document.body.classList.remove('demo'); for (const [k, d] of this.mute || []) d ? Object.defineProperty(Sound, k, d) : delete Sound[k]; this.mute = null; clearShots(); G.stop = G.slowT = G.shake = G.zoom = 0; G.slow = 1; G.cine = null; $('hud').classList.remove('dim'); $('banner').className = ''; if (A) { A.auto = null; } },
  close() { const live = this.live; $('guide').hidden = true; if (live) { this.leave(); G.train = 0; show('title'); showPick(); } },
  cur() { return this.list[this.sel]; },
  fill() {
    const o = this.o, B = this.book(o); $('gname').textContent = o.name; $('gtabs').innerHTML = ''; this.tabs.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === this.tab); b.onclick = () => { this.tab = i; this.sel = -1; this.fill(); if (G.demo) G.demo.start(this.cur()); }; $('gtabs').append(b); });
    const ul = $('glist'); ul.innerHTML = ''; ul.scrollTop = 0; this.list = B[this.tab]; this.list.forEach((m, i) => { const li = document.createElement('li'); if (m.h) { li.className = 'gh'; li.textContent = m.h; ul.append(li); return; } if (!m.lock) m.keys = this.steps(m); const b = document.createElement('button'), n = document.createElement('b'); n.textContent = m.n; if (m.got) n.className = 'got'; if (m.sec) n.className = 'sec'; b.append(n, this.glyphs(m)); b.dataset.i = i; b.onclick = () => this.pick(i); li.append(b); ul.append(li); });
    if (!this.list[this.sel] || this.list[this.sel].h) this.sel = this.list.findIndex(m => !m.h); this.mark();
  },
  pick(i) { this.sel = i; this.mark(); if (G.demo) G.demo.start(this.cur()); },
  mark() { document.querySelectorAll('#glist button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === this.sel)); const m = this.cur(); $('gmove').textContent = m.n; $('gdesc').textContent = m.d || (m.named ? m.s.length + ' moves. Press each as the last one lands.' : ''); $('gkeys').replaceChildren(this.glyphs(m, 1)); $('gdmg').textContent = ''; $('gtry').disabled = !!m.lock || !!m.fin; $('gtry').textContent = m.fin ? 'Win a fight first' : 'Try it'; },
  light(i, done) { document.querySelectorAll('#gkeys .gs').forEach((e, n) => { e.classList.toggle('on', n === i); e.classList.toggle('done', n < i || !!done); }); },
  turn(d) { do G.pick = (G.pick + d + ROSTER.length) % ROSTER.length; while (!isOpen(ROSTER[G.pick])); store.set('pick2', G.pick); this.o = ROSTER[G.pick]; this.sel = -1; this.fill(); arena.stage.set(place(this.o)); Sound.vox(this.o.id); this.stage(); },
  /* ---- practice ---- */
  async practise() { const m = this.cur(); if (m.lock || m.fin) return; G.goal = { tab: this.tab, sel: this.sel }; $('guide').hidden = true; if (this.live) { this.leave(); G.train = 1; G.streak = 0; await startMatch(); } else { $('pause').hidden = true; G.paused = 0; last = 0; Coach.now?.aim(); } },
  goal() { const g = G.goal; if (!g) return null; const B = this.book(ROSTER[G.pick])[g.tab], m = B[g.sel]; if (m && !m.keys && !m.lock && !m.h) m.keys = this.steps(m); return m; },
  after() { const g = G.goal, B = this.book(ROSTER[G.pick]); do { g.sel++; if (g.sel >= B[g.tab].length) { g.sel = 0; g.tab = (g.tab + 1) % 4; } } while (B[g.tab][g.sel].h || B[g.tab][g.sel].lock); }
};
// has the player just done what this row describes?
function landed(m, a) {
  if (m.chg) return a.st === 'atk' && !!a.mv.chg && a.mv.id[1] === m.chg && a.hitDone === 'hit';
  if (m.named) return a.hitDone === 'hit' && a.combo >= a.str.length && COMBO[a.o.id][a.str.join('>')] === m.named; const cn = m.mv && MOVES[m.mv].counter; if (cn) return a.st === 'atk' && a.mv.id === cn[2] && a.hitDone === 'hit'; if (m.mv) return a.st === 'atk' && a.mv.id === m.mv && (a.hitDone === 'hit' || (a.mv.proj || a.mv.counter) && a.t > a.mv.s + 6);
  if (m.str) return a.combo >= (m.min || 1) && a.str.join('>') === m.str && a.hitDone === 'hit'; if (m.air) return a.st === 'atk' && a.mv.id === m.air && a.hitDone === 'hit'; if (m.act === 'dash') return a.dash > 6 && a.tapD > 0; return false;
}
/* ---- a demonstration: plays the inputs, resets, plays them again ---- */
class Demo {
  start(m) { this.m = m; this.t = 0; this.i = NOPAD(); this.f = NOPAD(); this.best = [0, 0]; this.reset(); }
  reset() {
    const m = this.m; clearShots(); FX.clear(); G.cine = null; G.stop = G.slowT = 0; G.slow = 1; G.zoom = 0; G.finish = 0; G.over = 0; G.winner = null; $('hud').classList.remove('dim'); A.reset(); D.reset(); A.wins = D.wins = 0; A.named = []; const g = m.lock ? 1.8 : m.gap || 1.05; A.x = -g / 2; D.x = g / 2; A.meter = m.meter || 0; G.mode = 'fight'; this.t = 0; this.k = 0; this.wait = 34; this.hold = 0; this.done = 0; this.q = []; this.hit = 0; Guide.light(-1);
    A.auto = () => this.me(); D.cpu = { dmg: .35, d: 0, mem: {}, see() { }, think: () => this.them() };
    if (m.fin) { G.winner = A; D.hp = 0; D.set('daze'); G.mode = 'finish'; G.finT = 0; if (m.back) this.wait = 60; }
  }
  tick() { // before every step of the fight
    const m = this.m; this.t++; for (const f of [A, D]) { f.wind = 100; f.gassed = 0; if (G.mode === 'fight') f.hp = Math.max(f.hp, f.o.hp * .6); } if (G.mode === 'finish') G.finT = 1; D.meter = 0; if (m.meter && this.k < 1) A.meter = m.meter;
    if (A.combo > this.best[0] || A.comboDmg > this.best[1]) { this.best = [Math.max(A.combo, this.best[0]), Math.max(A.comboDmg, this.best[1])]; $('gdmg').textContent = this.best[0] > 1 ? this.best[0] + ' hits, ' + Math.round(this.best[1]) + ' damage' : this.best[1] >= 1 ? Math.round(this.best[1]) + ' damage' : ''; }
    if (this.done && G.mode === 'fight' && A.free() && D.free()) this.done++; if (this.done > 46 || (G.mode === 'after' && G.afterT > 105) || this.t > (m.fin ? 900 : 560)) this.reset();
  }
  press(ks) { const i = this.i, F = A.f > 0 ? 'r' : 'l', K = A.f > 0 ? 'l' : 'r'; for (const c of ks) i[c === 'f' ? F : c === '<' ? K : c] = 1; }
  me() {
    const m = this.m, i = this.i; for (const k in i) i[k] = 0; if (m.lock) return i; if (this.wait > 0) { this.wait--; return i; } const S = m.keys, n = this.k;
    if (this.held) { this.press(this.held); if (m.punish && n === 1 && D.st === 'atk' && D.t > D.mv.s + D.mv.a) this.hold = 1; if (--this.hold > 0) return i; this.held = null; this.wait = this.next; return i; }
    if (n >= S.length) { if (!this.done) { this.done = 1; Guide.light(99, 1); } return i; }
    const go = (h, w) => { this.held = S[n]; this.hold = h; this.next = w; this.k++; Guide.light(n); this.press(S[n]); }, D0 = D.st === 'atk' ? D.mv : null;
    if (m.just) { if (D0 && D.t >= D0.s - 5) go(8, 30); return i; } if (m.hold) { go(m.holdN || 76, 20); return i; } if (m.esc) { if (A.st === 'held' && A.t > 5) go(3, 40); return i; } if (m.brk) { if (A.st === 'hit' && D.combo >= 2) go(4, 40); return i; }
    if (m.punish) { if (n === 0) { go(140, 0); return i; } if (n === 1 && !(D.st === 'atk' && D.t > D.mv.s + D.mv.a + 1 && A.free())) return i; go(2, 7); return i; }
    if (m.mv && MOVES[m.mv].counter && !this.ok) { if (n === 0 && !(D0 && D.t < 4)) return i; }
    if (m.airc) { if (n === 1) { if (A.hitDone === 'hit') go(8, 5); return i; } if (n > 1) { go(3, 9); return i; } go(3, 0); return i; }
    if (m.amp && n === S.length - 1) { if (A.hitDone === 'hit') go(3, 60); else if (A.free() && this.t > 200) this.k++; return i; }
    if (m.surge) { if (n === 0 ? A.free() : n === 1 ? A.hitDone === 'hit' : n === 2 ? 1 : n === 3 ? A.surged && A.free() && Math.abs(A.x - D.x) < 1.1 : A.hitDone === 'hit') go(3, n === 1 ? 2 : 0); else if (n > 2 && A.free() && this.t > 200) this.k++; return i; }
    if (m.motion) { const same = S[n + 1] && S[n + 1].join() === S[n].join(); go(m.fin ? 4 : 3, same ? 3 : 0); return i; }
    go(m.wait ? 4 : 3, m.wait?.[n] ?? 6); return i;
  }
  them() { // the partner sets the scene
    const i = this.f, foe = this.m.foe; for (const k in i) i[k] = 0; const near = Math.abs(A.x - D.x) < 1.12, F = D.f > 0 ? 'r' : 'l', K = D.f > 0 ? 'l' : 'r'; if (this.q.length) { const [b, n] = this.q[0]; for (const c of b) i[c === 'w' ? 'b' : c === '<' ? K : c] = 1; if (--this.q[0][1] <= 0) this.q.shift(); return i; }
    if (foe === 'guard') i.b = 1; else if (foe && foe !== 'stand' && this.t > 40 && !this.hit) { if (!near) { i[F] = 1; return i; } this.hit = 1; this.q = { swing: [['<', 3], ['<k', 3]], low: [['d', 4], ['dk', 3]], grab: [['pk', 3]], combo: [['p', 2], ['', 6], ['p', 2], ['', 6], ['k', 2], ['', 6], ['wp', 2]] }[foe]; } return i;
  }
}
$('moves').onclick = () => { if (G.ready) Guide.open(true); }; $('moves2').onclick = () => Guide.open(false); $('gclose').onclick = () => Guide.close(); $('gprev').onclick = () => Guide.turn(-1); $('gnext').onclick = () => Guide.turn(1); $('gtry').onclick = () => Guide.practise();
addEventListener('sized', () => { if (Guide.live) Guide.view(); });
