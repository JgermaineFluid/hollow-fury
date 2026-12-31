'use strict';
/* ---------- career: grades, mastery, challenges and training. No waiting, no paying: everything here is earned by fighting well. ---------- */
const NEED = [0, 150, 400, 750, 1200, 1800, 2600, 3600, 4800, 6200], TITLES = ['Nobody', 'Scrapper', 'Contender', 'Bruiser', 'Enforcer', 'Pit veteran', 'Headliner', 'Nightmare', 'Champion', 'Legend'];
const COLOURS = [['Original', 0], ['Shifted', 0], ['Ashen', 0], ['Gilded', 0], ['Blood', 2], ['Frost', 4], ['Venom', 6], ['Void', 8]]; // name, mastery level it opens at
const Career = {
  xp: store.get('career', {}), m: {}, chal: store.get('chal', []),
  POOL: [['counter', 'Land # counter hits', 4], ['punish', 'Punish # missed or blocked attacks', 5], ['throw', 'Throw someone # times', 4], ['escape', 'Escape # throws', 2], ['perfect', 'Make # perfect blocks', 4], ['crush', 'Land # crushing hits', 3], ['breaker', 'Break out of # combos', 2], ['amplify', 'Amplify # specials', 3], ['air', 'Finish # air combos', 2], ['special', 'Land # specials', 8], ['named', 'Land # signature combos', 4], ['six', 'Land a combo of 6 hits, # times', 2], ['win', 'Win # fights', 3], ['flawless', 'Win # rounds without being hurt', 1], ['fury', 'Land Fury # times', 2], ['charge', 'Throw # fully charged attacks', 4]],
  level(id) { const x = this.xp[id] || 0; let l = 0; while (l < 9 && x >= NEED[l + 1]) l++; return l; },
  deal() { this.chal = this.chal.filter(c => c.have < c.n); while (this.chal.length < 3) { const p = this.POOL[Math.random() * this.POOL.length | 0]; if (!this.chal.some(c => c.k === p[0]) && p[0] !== this.lastK) this.chal.push({ k: p[0], n: p[2], have: 0 }); } store.set('chal', this.chal); },
  text(c) { let s = this.POOL.find(p => p[0] === c.k)[1].replace('#', c.n); return c.n === 1 ? s.replace('rounds', 'round').replace(', 1 times', '') : s; },
  start() { this.m = {}; this.gain = 0; this.tasks = 0; this.deal(); },
  tally(k) {
    if (G.train) return Coach.now?.tally(k); this.m[k] = (this.m[k] || 0) + 1;
    for (const c of this.chal) if (c.k === k && c.have < c.n && ++c.have === c.n) { this.gain += 120; this.tasks++; this.lastK = k; toast('Challenge done', this.text(c)); Sound.play('st_secret', .5); } store.set('chal', this.chal);
  },
  end(win) {
    const id = A.o.id, m = this.m, kinds = Object.keys(m).filter(k => !['win', 'gassed', 'flawless'].includes(k)).length, was = this.level(id);
    const pts = (win ? 45 : 12) + (win ? A.hp / A.o.hp * 22 : 0) - D.wins * 8 + Math.min(28, kinds * 4) + (m.six ? 8 : 0) + (m.flawless ? 10 : 0) - (m.gassed || 0) * 2, grade = pts >= 88 ? 'S' : pts >= 72 ? 'A' : pts >= 54 ? 'B' : pts >= 34 ? 'C' : 'D';
    this.gain += (win ? 90 : 35) + { S: 80, A: 50, B: 30, C: 10, D: 0 }[grade] + kinds * 8 + G.level * 15; this.xp[id] = (this.xp[id] || 0) + this.gain; store.set('career', this.xp); const now = this.level(id);
    $('grade').textContent = grade; $('grade').dataset.g = grade; this.bar(id); $('mgain').textContent = '+' + this.gain + ' mastery';
    if (now > was) { const c = COLOURS.find(c => c[1] === now); toast(TITLES[now], c ? c[0] + ' colours unlocked for ' + A.o.name : A.o.name + ' reached mastery ' + (now + 1)); Sound.play('st_secret', .8); }
    $('chal').replaceChildren(...this.chal.map(c => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = this.text(c); b.textContent = c.have >= c.n ? 'Done' : c.have + '/' + c.n; if (c.have >= c.n) li.className = 'got'; li.append(a, b); return li; }));
    Closet.pay(win, grade, this.tasks); this.why(win); return win ? null : m.gassed > 1 ? 'You ran out of wind. Three or four hits, then guard while it refills.' : !m.punish && !m.counter ? 'Block first, then swing while they are still recovering.' : !m.throw ? 'If they keep blocking, hold toward them and tap Block to throw them.' : null;
  },
  why(win) { // say what went wrong in this fight, and where to practise it
    const s = G.sore || {}, g = this.m.gassed || 0, L = win ? [] : [['throw', 1.5, n => `They threw you ${n} times. Tap Punch the moment they grab you.`, 5], ['swing', 1, n => `${n} of your swings missed or were blocked, and they hit back. Stop after a blocked hit and guard.`, 2], ['counter', 1, n => `You swung into ${n} of their attacks. Guard first, then hit back.`, 2], ['low', 1.2, n => `${n} low hits got under your guard. Hold Down and Block for those.`, 1]].map(([k, w, t, l]) => [(s[k] || 0) * w, t(s[k] || 0), l, s[k] || 0]).filter(x => x[3] > 1); if (!win && g > 1) L.push([g * 1.6, 'You ran out of wind ' + g + ' times. Three or four hits, then guard while the blue bar refills.', 0]);
    const x = L.sort((a, b) => b[0] - a[0])[0] || (win ? null : [0, 'Block first, then hit back while they are still recovering.', 2]); $('why').hidden = !x; $('chal').hidden = !!x; if (x) { $('whyt').textContent = x[1]; $('whyb').onclick = () => { store.set('les', x[2]); G.bout = null; G.goal = null; G.train = 1; G.streak = G.lost = G.second = 0; startMatch(); }; }
  },
  bar(id) { const x = this.xp[id] || 0, l = this.level(id); $('mname').textContent = ROSTER.find(o => o.id === id).name + ': ' + TITLES[l]; $('mfill').style.transform = `scaleX(${l > 8 ? 1 : clamp((x - NEED[l]) / (NEED[l + 1] - NEED[l]), 0, 1)})`; },
  colours(id) { const l = this.level(id); return COLOURS.filter(c => c[1] <= l).length; }
};
onTally = k => Career.tally(k);

/* ---------- training: a partner that sets up each lesson ---------- */
const far = (me, foe, n) => Math.abs(me.x - foe.x) > n;
const LESSONS = [
  ['Mix your hits', 'Tap punch, punch, kick. Repeating the same move gets weaker every time.', 2, 'three', c => c.stand()],
  ['Guard', 'Hold Block while they swing.', 3, 'guard', c => c.swing(['k', 3], 80)],
  ['Punish', 'Block the big swing, then hit them before they recover.', 2, 'punish', c => c.swing(['bk', 3], 100)],
  ['Perfect block', 'Tap Block at the very last moment. It staggers them.', 1, 'perfect', c => c.swing(['bk', 3], 100)],
  ['Throw', 'They are only blocking. Get close, hold toward them and tap Block.', 2, 'throw', c => c.guard()],
  ['Escape a throw', 'The moment they grab you, tap Punch or Kick.', 1, 'escape', c => c.grab()],
  ['Air combo', 'Duck + Punch to launch. Hold Jump, then tap Punch three times.', 1, 'air', c => c.stand()],
  ['Special move', '', 2, 'special', c => c.stand()],
  ['Amplify', 'Land a special, then tap Block as it connects. Costs some meter.', 1, 'amplify', c => { c.foe.meter = 60; c.stand(); }],
  ['Breaker', 'While you are being hit, press toward them and Block. Costs half your meter.', 1, 'breaker', c => { c.foe.meter = 60; c.combo(); }],
  ['Fury', 'Your meter is full. Tap the Fury button above Punch and Kick.', 1, 'fury', c => { if (c.foe.fury < 0 && c.foe.st !== 'atk') c.foe.meter = 100; c.stand(); }],
  ['Surge', 'Land a hit, then tap toward them twice, fast. You rush in and the combo keeps going.', 2, 'surge', c => { c.foe.meter = Math.max(c.foe.meter, 60); c.stand(); }],
  ['Weapon cuts', 'Press Jump and Punch at the same moment, one thumb each. Jump and Kick is the heavy cut.', 3, 'blade', c => c.stand()],
  ['Running start', 'Tap toward them twice, then Punch or Kick while you are still running.', 2, 'rush', c => { if (!far(c.me, c.foe, 1.5)) c.i[c.me.f > 0 ? 'l' : 'r'] = 1; }],
  ['Weapon combo', 'Punch, Punch, then Jump + Punch, then Jump + Kick. A quick tap of Jump just before the strike works too.', 2, 'armed', c => c.stand()]
];
class Coach {
  constructor() { Coach.now = this; this.i = NOPAD(); this.q = []; this.t = 0; this.rest = 0; this.k = store.get('les', 0) % LESSONS.length; this.dmg = .5; this.show(); }
  aim() { this.rest = 0; this.q = []; this.show(); }
  // a move picked from the controls menu becomes the thing to practise
  goalShow() { const m = Guide.goal(); this.have = 0; this.hot = 0; this.m = m; $('lesson').hidden = false; $('lskip').hidden = false; $('lskip').textContent = 'Next move'; $('lt').textContent = m.n; $('ln').textContent = '0/3'; $('ld').replaceChildren(Guide.glyphs(m, 1)); }
  score() { if (this.rest) return; this.have++; $('ln').textContent = this.have + '/3'; Sound.play('st_perfect', .6); if (this.have >= 3) { this.rest = 80; $('lt').textContent = 'Got it'; } }
  show() { if (G.goal) return this.goalShow(); this.m = null; $('lskip').textContent = 'Skip'; const l = LESSONS[this.k]; this.have = 0; $('lesson').hidden = false; if (!l) { $('lt').textContent = 'Training complete'; $('ld').textContent = 'Practise anything you like, or pause and quit to fight for real.'; $('lskip').hidden = true; return; } $('lskip').hidden = false; $('lt').textContent = `${this.k + 1}/${LESSONS.length} ${l[0]}`; let d = l[1]; if (!d) { const s = SPECIAL[A.o.id][0]; d = `Tap ${[...s[0]].map(c => ARROW[c]).join(' ')} then ${BUTTON[s[1]]} for ${MOVES[s[2]].name}. More are in Controls.`; } $('ld').textContent = d; this.count(); }
  count() { const l = LESSONS[this.k]; $('ln').textContent = l && l[2] > 1 ? this.have + '/' + l[2] : ''; }
  tally(k) { if (this.m) { if (this.m.key === k) this.score(); return; } const l = LESSONS[this.k]; if (!l || this.rest || k !== l[3]) return; this.have++; this.count(); Sound.play('st_perfect', .6); if (this.have >= l[2]) { this.rest = 80; $('lt').textContent = 'Got it'; } }
  next() { if (this.m) { Guide.after(); return this.aim(); } this.rest = 0; this.q = []; this.k++; if (this.k === LESSONS.length && !store.get('trained', 0)) { store.set('trained', 1); Career.xp[A.o.id] = (Career.xp[A.o.id] || 0) + 300; store.set('career', Career.xp); toast('Training complete', '+300 mastery for ' + A.o.name); } store.set('les', this.k % LESSONS.length); this.show(); }
  go(...s) { this.q = s; }
  near(n) { if (far(this.me, this.foe, n)) { this.i[this.me.f > 0 ? 'r' : 'l'] = 1; return false; } return true; }
  stand() { } guard() { if (far(this.me, this.foe, 1.6)) this.near(1.6); else this.i.b = 1; }
  swing(a, gap) { if (this.t % gap === 0) this.ready = 1; if (this.ready && this.near(1.05) && this.foe.free()) { this.ready = 0; this.go(['', 12], a); } }
  grab() { if (this.t % 90 === 0) this.ready = 1; if (this.ready && this.near(.92) && this.foe.free()) { this.ready = 0; this.go(['pk', 3], ['', 50]); } }
  combo() { if (this.t % 130 === 0) this.ready = 1; if (this.ready && this.near(1) && this.foe.free()) { this.ready = 0; this.go(['p', 2], ['', 6], ['p', 2], ['', 6], ['k', 2], ['', 6], ['wp', 2], ['', 6], ['wk', 2]); } }
  think(me, foe) {
    this.me = me; this.foe = foe; const i = this.i; for (const k in i) i[k] = 0; this.t++; me.wind = 100; me.gassed = 0; me.meter = 0; foe.gassed = 0; foe.wind = Math.max(foe.wind, 45); for (const f of [me, foe]) f.hp = f.free() && f.t > 20 ? Math.min(f.o.hp, f.hp + 1.5) : Math.max(f.hp, 55);
    if (foe.combo >= 3 && !this.c3) { this.c3 = 1; this.tally('three'); } if (foe.combo < 2) this.c3 = 0; if (foe.st === 'guard' && this.was !== 'guard') this.tally('guard'); this.was = foe.st;
    if (this.m) { const on = landed(this.m, foe); if (on && !this.hot) this.score(); this.hot = on; if (this.m.meter) foe.meter = Math.max(foe.meter, this.m.meter); }
    if (this.rest && --this.rest === 0) this.next(); if (this.rest) return i;
    if (!['idle', 'atk', 'block', 'crouch'].includes(me.st)) { this.q = []; return i; }
    if (this.q.length) { const [b, n] = this.q[0]; for (const c of b) i[c === 'w' ? 'b' : c] = 1; if (--this.q[0][1] <= 0) this.q.shift(); return i; }
    if (this.m) { const f = this.m.foe; if (f === 'swing') this.swing(['bk', 3], 100); else if (f === 'low') { if (this.t % 100 === 0) this.ready = 1; if (this.ready && this.near(1.05) && this.foe.free()) { this.ready = 0; this.go(['d', 6], ['dk', 3]); } } else if (this[f]) this[f](); return i; }
    LESSONS[this.k]?.[4](this); return i;
  }
}
$('lskip').onclick = () => { const c = Coach.now; if (c && !c.rest && (c.m || c.k < LESSONS.length)) c.next(); };
$('train').onclick = () => { if (!G.ready) return; G.train = 1; G.goal = null; G.streak = 0; if (store.get('trained', 0)) store.set('les', 0); startMatch(); };
show('title'); showPick().then(() => requestAnimationFrame(frame));
