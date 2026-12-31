'use strict';
// Survival: one life, one round a fight, your wounds come with you. Pick one thing to take along after every win.
const BOONS = [
  { id: 'heal', n: 'Patch up', d: 'Get back 45 health now.', now: 1 },
  { id: 'hp', n: 'Thick hide', d: '15 more health for the rest of the run.', max: 4 },
  { id: 'dmg', n: 'Heavy hands', d: 'All your hits hurt 10% more.', max: 4 },
  { id: 'fury', n: 'Hot start', d: 'Begin every fight with half your Fury ready.', max: 2 },
  { id: 'lung', n: 'Deep lungs', d: 'Your wind comes back much faster.', max: 2 },
  { id: 'edge', n: 'Last stand', d: 'Hit 35% harder while below a third of your health.', max: 2 },
  { id: 'count', n: 'Good eye', d: 'Counters and punishes hurt 30% more.', max: 2 },
  { id: 'drain', n: 'Thirst', d: 'Get back a little health from every hit you land.', max: 2 },
  { id: 'feet', n: 'Quick feet', d: 'Move 8% faster.', max: 2 },
  { id: 'fin', n: 'Showman', d: 'Finishers give back 20 more health.', max: 2 },
  { id: 'coin', n: 'Deep pockets', d: 'Earn 30% more coins from every win.', max: 2 },
  { id: 'life', n: 'One more breath', d: 'The next knockout does not finish you.', max: 1 }
];
const Survive = {
  run: store.get('surv', null), pick(n) { return Math.random() * n | 0; },
  has(k) { return this.run?.b[k] || 0; }, save() { store.set('surv', this.run); }, best() { return store.get('survBest', 0); },
  max() { return ROSTER.find(o => o.id === this.run.who).hp + this.has('hp') * 15; },
  /* ---- who is next ---- */
  plan() {
    const r = this.run, n = r.n, boss = n % 5 === 0 ? ['knell', 'nine', 'foreman'][(n / 5 - 1) % 3] : null; if (!boss && !r.bag.length) { r.bag = ['ronin', 'voss', 'okoro', 'sol', 'dolan', 'yrsa', 'smelter'].filter(x => x !== r.who || Math.random() < .4).sort(() => Math.random() - .5); if (r.bag[r.bag.length - 1] === r.f?.foe) r.bag.reverse(); }
    const foe = boss || r.bag.pop(), L = SKINS[foe], ok = RULES.filter(x => !x.one); r.f = { foe, boss: boss ? 1 : 0, look: !boss && n > 1 && Math.random() < .75 ? L[this.pick(L.length)].id : null, rule: !boss && n % 4 === 0 ? ok[this.pick(ok.length)].id : null, temper: !boss && n > 5 && Math.random() < .6 ? TEMPERS[this.pick(TEMPERS.length)].id : null, arts: n > 7 ? 1 : 0, stage: Object.keys(STAGES)[this.pick(Object.keys(STAGES).length)] };
  },
  offer() { const r = this.run, own = r.b, L = BOONS.filter(b => b.now ? r.hp < this.max() - 12 : (own[b.id] || 0) < b.max), T = TEMPERS.filter(t => t.id !== r.temper && t.id !== 'coinstrike').map(t => ({ id: 't:' + t.id, n: t.name + ' weapon', d: t.d + ' ' + t.no })), out = []; if (r.hp < this.max() * .45) out.push(BOONS[0]); while (out.length < 3) { const s = out.length === 2 && Math.random() < .45 ? T : L, b = s[this.pick(s.length)]; if (!out.includes(b)) out.push(b); } r.offer = out.sort(() => Math.random() - .5).map(b => b.id); },
  boon(id) { if (id.startsWith('t:')) { const t = TEMPERS.find(t => 't:' + t.id === id); return { id, n: t.name + ' weapon', d: t.d + ' ' + t.no }; } return BOONS.find(b => b.id === id); },
  take(id) { const r = this.run; if (id === 'heal') r.hp += 45; else if (id.startsWith('t:')) r.temper = id.slice(2); else { r.b[id] = (r.b[id] || 0) + 1; if (id === 'hp') r.hp += 15; } r.hp = Math.min(this.max(), r.hp); r.offer = null; r.n++; this.plan(); this.save(); },
  /* ---- the fight ---- */
  begin() { const who = ROSTER[G.pick].id; this.run = { who, n: 1, hp: ROSTER[G.pick].hp, b: {}, bag: [], temper: null }; this.plan(); this.save(); this.go(); },
  go() {
    const r = this.run, f = r.f, n = r.n, o = ROSTER.find(o => o.id === r.who); this.hide(); r.live = 1; this.save();
    Bout.go({
      mode: 'surv', ...f, me: r.who, meO: { hp: this.max(), spd: o.spd * (1 + .08 * this.has('feet')) }, one: 1, n, d: Math.min(.86, .22 + n * .04), dmg: Math.min(1.3, .84 + n * .025), hp: Math.min(1.1, .6 + n * .045), what: 'Fight ' + n, base: Math.round((40 + Math.min(110, n * 10)) * (1 + .3 * this.has('coin'))), prize: 0, straight: 1,
      enter: () => { A.perk = this.perk(); A.temper = TEMPERS.find(t => t.id === r.temper) || A.temper; A.hp = A.chip = Math.min(A.o.hp, r.hp); A.meter = Math.min(100, 50 * this.has('fury')); },
      won: () => { const c = G.cine, fin = c?.a === A ? (c.name === 'Respect' ? 28 : 20 + 20 * this.has('fin')) : 8; r.hp = Math.min(A.o.hp, Math.max(1, A.hp) + fin); r.fin = fin; r.live = 0; this.c0 = Closet.coins; if (n > this.best()) store.set('survBest', n); this.offer(); this.save(); },
      next: () => { show('result'); this.show(); },
      ls: ` stops you at fight ${n}. Best run: ${Math.max(this.best(), n - 1)} won.`, lost: () => { this.run = null; this.save(); }, retry: () => { this.run || (G.pick = ROSTER.indexOf(o)); this.begin(); }, nt: 'New run', leave: () => { G.bout = null; show('title'); showPick(); }
    });
  },
  perk() { const me = this; return { wind: 1 + .7 * this.has('lung'), mul(a, d, big) { return (1 + .1 * me.has('dmg')) * (a.hp < a.o.hp / 3 ? 1 + .35 * me.has('edge') : 1) * (big ? 1 + .3 * me.has('count') : 1); }, hit(a, n) { const k = me.has('drain'); if (k && a.hp > 0) a.hp = Math.min(a.o.hp, a.hp + n * .09 * k); } }; },
  rise(a, d) { if (G.bout?.mode !== 'surv' || d !== A || !this.has('life') || G.mode !== 'fight') return false; const r = this.run; r.b.life = 0; this.save(); d.hp = d.o.hp * .3; d.set('launch', { vy: 3.4, vx: a.f * 2.2, y: .02, juggle: 9, bounce: 0 }); G.stop = 12; G.shake = 1; Sound.play('st_fury', .8); setTimeout(() => banner('One more breath', 1200), 400); return true; },
  /* ---- the screen between fights ---- */
  hide() { $('surv').hidden = true; document.body.classList.remove('surv'); },
  open() { // from the title: carry on, or start fresh. Walking out of a fight costs a little health, never the run.
    let r = this.run; if (r && r.live) { r.live = 0; r.hp = Math.max(8, r.hp - 10); this.save(); } this.show();
  },
  show() {
    const r = this.run, e = $('surv'), cards = $('svcards'), row = $('svrow'); document.body.classList.add('surv'); e.hidden = false; cards.replaceChildren(); row.replaceChildren(); const btn = (t, c, f) => { const b = document.createElement('button'); b.className = c; b.textContent = t; b.onclick = f; row.append(b); return b; }, out = () => { this.hide(); G.bout = null; if (G.mode !== 'title') { FX.clear(); show('title'); showPick(); } };
    $('svhp').hidden = !r; if (r) { const k = r.hp / this.max(); $('svfill').style.transform = `scaleX(${k})`; $('svfill').className = k < .3 ? 'low' : ''; $('svnum').textContent = Math.round(r.hp) + ' of ' + this.max() + ' health'; }
    if (!r) { $('svt').textContent = 'Survival'; $('svd').textContent = 'One life, and your wounds come with you. Choose something to keep after every win. A boss waits at every fifth fight.' + (this.best() ? ' Best run: ' + this.best() + ' won.' : ''); btn('Start as ' + ROSTER[G.pick].name.replace(/^The /, ''), 'big', () => this.begin()); btn('Back', 'txt', out); return; }
    if (r.offer) {
      const got = G.mode === 'result' ? Closet.coins - (this.c0 || Closet.coins) : 0; $('svt').textContent = 'Fight ' + r.n + ' won'; $('svd').textContent = [got && '+' + coinText(got), r.fin && G.mode === 'result' && '+' + r.fin + (r.fin > 8 ? ' health for the finish' : ' health'), 'Take one with you'].filter(Boolean).join('.  ') + '.'; const t0 = performance.now();
      for (const id of r.offer) { const b = this.boon(id), c = document.createElement('button'), x = document.createElement('b'), y = document.createElement('span'), k = this.has(id); x.textContent = b.n; y.textContent = b.d + (k ? ` You have ${k}.` : ''); c.append(x, y); c.onclick = () => { if (performance.now() - t0 < 500 || !r.offer) return; Sound.play('st_secret', .6); this.take(id); this.show(); }; cards.append(c); }
      btn('Stop for now', 'txt', out); return;
    }
    const f = r.f, look = f.look && lookOf(f.foe, f.look); $('svt').textContent = 'Fight ' + r.n; $('svd').textContent = (f.boss ? 'Boss: ' : 'Next: ') + (look?.name || nameOf(f.foe)) + '. ' + extras({ ...f, arts: 0 }) + (G.mode === 'title' ? ' You are ' + nameOf(r.who) + '.' : ''); btn('Fight', 'big', () => this.go()); btn('Stop for now', 'txt', out);
    if (G.mode === 'title') { let sure = 0; const b = btn('New run', 'txt', () => { if (!sure) { sure = 1; b.textContent = 'Tap again to drop this run'; return; } this.run = null; this.save(); this.show(); }); }
  }
};
{ const k0 = onKo; onKo = (a, d, m) => k0?.(a, d, m) || Survive.rise(a, d); }
$('survive').onclick = () => { if (G.ready) Survive.open(); };
