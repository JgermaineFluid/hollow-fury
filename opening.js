// The way in: a black room, a voice, two fighters, one hit, the name on the wall. And the card before every match.
const nap = n => new Promise(r => setTimeout(r, n));
const Opening = {
  on: false,
  ready() { const b = $('boot'); if (!b || b.classList.contains('go')) return; b.classList.add('go'); $('bootmsg').textContent = 'Tap to start'; },
  async start() {
    const b = $('boot'); if (!b || !G.ready || this.gone) return; this.gone = 1; Sound.start(); goFull(); document.body.classList.remove('boot'); Sound.play('st_ko', .9); b.classList.add('out'); Tune.load('title'); setTimeout(() => b.remove(), 700); this.play();
  },
  wait(n) { return this.dead ? Promise.resolve() : new Promise(r => { const t = setTimeout(done, n), me = this; function done() { clearTimeout(t); me.wake = null; r(); } this.wake = done; }); },
  name(o) { Drama.slash(o.name, 1); },
  async play() {
    this.on = true; this.dead = false; const o = foes()[0], me = ROSTER[G.pick]; const line = $('oline'), op = $('opening'); op.hidden = false; op.className = 'black'; $('title').hidden = true; await Promise.race([Promise.all([Tune.load('title'), Sound.vox('tale'), Sound.vox(o.id), Sound.vox(me.id)]), nap(2600)]);
    const say = 'Under the city there is a furnace nobody lit.'; line.textContent = say; line.className = 'on'; Sound.line(say);
    const cast = (async () => { await loadHead(o.id); await tick(); if (!this.dead) { D = cornerOf(D, o, 1, null); D.cpu = null; warm(); } })(); await this.wait(3500); line.className = ''; if (!this.dead) await cast;
    if (!this.dead && A && D) {
      G.mode = 'scene'; document.body.dataset.mode = 'scene'; $('scene').hidden = true; Scene.holdA = Scene.holdD = null; Scene.walkA = Scene.walkD = 0; FX.clear(); A.reset(); D.reset(); A.x = -.8; D.x = .8; FX.tint('#ff7a20', .08); Scene.shot('a'); op.className = 'bars'; Sound.play('st_round', .9); this.name(me); FX.run(400, (u, t) => { if (t % 5 === 0) arena.embers(V(rnd(1.8, -1.8), .05, rnd(.8, -1.2)), 3, 3.2); }, 0, u => u);
      await this.wait(1300); if (!this.dead) { Scene.shot('d'); Sound.play('st_round', .9); this.name(o); D.set('taunt'); } await this.wait(1300);
      if (!this.dead) { A.reset(); D.reset(); A.x = -1.9; D.x = 1.9; Scene.shot('low'); Scene.walkA = Scene.walkD = 44; } await this.wait(760); if (!this.dead) { const K = KIT[A.o.id]; A.x = -.62; D.x = .62; A.attack(K.wk[0]); D.attack(KIT[D.o.id].wk[0]); } await this.wait(300);
      if (!this.dead) { G.stop = 12; G.shake = .8; Sound.clang(); arena.sparks(V(0, 1.25, .1), 60); arena.ring(V(0, 1.25, .1), 0xffc070, 1.6); FX.flash('#fff0d8', .55); Scene.shot('high'); } await this.wait(620);
      if (!this.dead) { A.attack(SPECIAL[A.o.id][0][2]); Scene.shot('orbit'); } await this.wait(620); if (!this.dead) { D.set('launch', { vy: 4.2, vx: A.f * 3.2, juggle: 9, bounce: 0 }); Sound.hit(3); G.stop = 14; G.shake = 1; arena.impact(V(D.x, 1.2, .1), A.f, 1, 'head'); arena.ring(V(D.x, 1.2, .1), 0xffffff, 2.2); FX.flash('#ffffff', .8); } await this.wait(560);
    }
    this.land();
  },
  skip() { if (!this.on || this.dead) return; this.dead = true; this.wake?.(); },
  land() { // the name hits the wall and the menu falls in behind it
    this.on = false; Sound.line(); const op = $('opening'); $('oline').className = ''; FX.clear(); arena.night(!!G.night); if (D) { D.dispose(); D = null; } if (A) { A.reset(); A.x = 0; } $('title').hidden = false; show('title'); G.cut = 1; op.className = 'white'; Sound.play('st_ko', 1); Sound.play('sp_quake', .8); G.shake = 1; $('title').classList.add('slam'); setTimeout(() => { op.hidden = true; }, 520); setTimeout(() => $('title').classList.remove('slam'), 1500); 
  }
};
$('boot').onclick = () => Opening.start(); $('opening').onpointerdown = () => Opening.skip(); addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { if (!Opening.gone) Opening.start(); else if (Opening.on) Opening.skip(); } });
{ const wait = () => G.ready ? Opening.ready() : setTimeout(wait, 120); wait(); }

/* ---- who is fighting whom ---- */
const Versus = {
  open(me, o, B) { const e = $('vs'), L = B?.look ? lookOf(B.foe, B.look) : null, my = B?.meLook !== undefined ? B.meLook : Closet.look(me.id); $('vsa').textContent = me.name; $('vsas').textContent = my?.name || me.wname; $('vsd').textContent = B?.as || (L && B?.mode !== 'story' ? L.name : o.name); $('vsds').textContent = B?.what && B.mode !== 'story' ? B.what : L ? o.name : o.wname; e.hidden = false; e.className = ''; void e.offsetWidth; e.className = 'on'; this.t0 = performance.now(); setTimeout(() => { if (!e.hidden) { Sound.clang(); Sound.play('st_round', .8); buzz(20); } }, 330); },
  async close() { const e = $('vs'); if (e.hidden) return; const w = (G.quickVs ? 0 : 1500) - (performance.now() - this.t0); if (w > 0) await nap(w); e.className = 'on off'; setTimeout(() => { if (e.className === 'on off') e.hidden = true; }, 340); }
};

/* ---- buttons that feel like something ---- */
const Feel = {
  spark(x, y, n = 9, hot = 0) { if (G.calm || !document.body.animate) return; const h = $('sparks'); for (let i = 0; i < n; i++) { const s = document.createElement('i'), a = Math.random() * 6.283, r = 26 + Math.random() * (hot ? 90 : 46); s.style.cssText = `left:${x}px;top:${y}px`; h.append(s); s.animate([{ transform: `translate(-50%,-50%) rotate(${a}rad) scaleX(1.6)`, opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r + 14}px)) rotate(${a}rad) scaleX(.2)`, opacity: 0 }], { duration: 320 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => s.remove(); } },
  wipe() { const w = $('wipe'); w.className = ''; void w.offsetWidth; w.className = 'on'; }
};
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('.ctl')) Feel.spark(e.clientX, e.clientY, b.classList.contains('big') ? 18 : 8, b.id === 'go'); }, true);
{ let was = 'title'; const s0 = show; show = m => { s0(m); const k = ['title', 'result', 'scene'].includes(m) ? m : 'fight'; if (k !== was) { was = k; if (!Opening.on) Feel.wipe(); } }; const o0 = Closet.open; Closet.open = function (...a) { Feel.wipe(); return o0.apply(this, a); }; const c0 = Closet.close; Closet.close = function () { Feel.wipe(); return c0.call(this); }; const s1 = showPick; showPick = function () { const e = $('pname').parentNode; if (e.animate && !G.calm) e.animate([{ transform: 'translateX(46px) skewX(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' }); return s1(); }; }
G.calm ??= matchMedia('(prefers-reduced-motion:reduce)').matches;
