// Hold Punch or Kick to charge it. The first tap still comes out at once; keep holding and the fighter winds up for something much bigger.
const CHARGE = { L1: 22, L2: 50, MAX: 92, ronin: ['cross', 'high'], voss: ['hook', 'side'], okoro: ['cross', 'round'], sol: ['body', 'high'], dolan: ['hook', 'teep'], smelter: ['power', 'side'], yrsa: ['power', 'round'], knell: ['body', 'side'], nine: ['cross', 'high'], foreman: ['power', 'teep'],
  id: (f, k, lv) => 'c' + k + lv + '_' + f.o.id, level: t => t >= 50 ? 2 : t >= 22 ? 1 : 0,
  coil: { p: pose({ py: .8, pz: -.12, yaw: -1.2, cyaw: -.62, pit: .04, cpit: .16, hyaw: .3, lx: .1, ly: .14, lz: .44, le: .4, rx: -.36, ry: .02, rz: -.12, re: .85, az: .34, bz: -.34, bw: -.5, ap: .1, by: .085 }), k: pose({ py: .78, pz: -.02, yaw: -1.15, cyaw: -.35, pit: .06, cpit: .2, hyaw: .25, lx: .16, ly: .2, lz: .36, le: .5, rx: -.3, ry: .1, rz: .14, re: .7, az: .26, bx: -.1, bz: -.36, bp: .85, by: .15 }) },
  names: { p: 'Charged punch', k: 'Charged kick' }
};
for (const id in CHARGE) if (Array.isArray(CHARGE[id])) CHARGE[id].forEach((base, n) => {
  const B = MOVES[base], src = B.takes ? B.takes[THROWS[id] % B.takes.length] : B.keys, S = 9, keys = src.filter(k => k[1] && k[0] > B.s - 5).map(([t, p, sh]) => [Math.max(2, t - B.s + S), p, sh]);
  for (const lv of [1, 2]) add('c' + 'pk'[n] + lv + '_' + id, { s: S, a: 4, r: lv > 1 ? 27 : 22, dmg: lv > 1 ? 20 : 12, reach: lv > 1 ? 1.3 : 1.18, limb: B.limb, aim: B.aim === 'chin' ? 'head' : B.aim, adv: lv > 1 ? 5.2 : 3.6, hs: lv > 1 ? 40 : 28, push: lv > 1 ? 4.4 : 2.8, rk: 4.5, heavy: 1, snd: 3, re: B.re, blast: lv > 1 ? 1 : 0, gb: lv > 1 ? 1 : 0, chg: lv }, keys);
});
POSES.coilP = CHARGE.coil.p; POSES.coilK = CHARGE.coil.k;
Object.assign(Fighter.prototype, {
  // after a tap has done its work, is the button still down?
  windUp(i) { const m = this.mv, k = m.chg || m.w || m.air || m.rk > 3 || m.grab || this.fury >= 0 || this.gassed || G.mode !== 'fight' || i.b ? '' : this.hP > 15 && !this.hK && this.hP >= this.t - 4 ? 'p' : this.hK > 15 && !this.hP && this.hK >= this.t - 4 ? 'k' : ''; if (!k || this.wind < 12) return false; this.set('charge', { ck: k, clv: 0, vx: 0 }); return true; },
  charging(i, foe) {
    this.vx *= .8; const k = this.ck, held = k === 'p' ? i.p : i.k, lv = CHARGE.level(this.t), hand = this.bone(k === 'p' ? (this.f > 0 ? 10 : 7) : (this.f > 0 ? 16 : 13)), col = this.look?.aura; this.wind = Math.max(0, this.wind - .32); this.rest = 20;
    if (lv !== this.clv) { this.clv = lv; arena.ring(hand, lv > 1 ? 0xffe9a0 : 0xff9a3a, lv > 1 ? 1.3 : .6); arena.embers(hand, lv > 1 ? 40 : 16, 3); Sound.play('charge', lv > 1 ? .9 : .5, 0, lv > 1 ? 1.25 : .9) || Sound.charge(); if (lv > 1) { G.shake = Math.max(G.shake, .4); Sound.body(this, 'effort', .8, 1); if (!this.cpu) buzz(35); } else if (!this.cpu) buzz(12); }
    if (this.t % (lv > 1 ? 2 : 4) === 0) col ? arena.themed(hand, col, lv > 1 ? 4 : 2, 0) : arena.embers(hand, lv > 1 ? 5 : 2, 1.6);
    if (i.b) { this.set('block'); return; } if (this.t > 5 && (i[this.f > 0 ? 'l' : 'r']) && !this.prevBack) { this.set('idle'); this.dash = 16; this.tapD = -1; Sound.play('dash', .4); return; } this.prevBack = i[this.f > 0 ? 'l' : 'r'];
    if (held && this.t < CHARGE.MAX && this.wind > 0) return; if (!lv) { this.set('idle'); return; } this.attack(CHARGE.id(this, k, lv), -1); this.glow = 1; if (lv > 1) { Sound.whoosh(3); if (!this.cpu) tally('charge'); }
  },
  openUp(a, m, at) { // a full charge goes through a guard
    this.hp = Math.max(1, this.hp - m.dmg * .35 * a.o.pow * (a.cpu ? a.cpu.dmg : 1)); this.wind = Math.max(8, this.wind - 45); this.set('stagger', { stun: 50, vx: a.f * 4 }); this.jolt(-8, 7, 5); a.meter = Math.min(100, a.meter + 8); G.stop = 11; G.slow = .5; G.slowT = 16; G.shake = 1; G.zoom = 1; G.focus = this; arena.impact(at, a.f, 1.2, 'block'); arena.sparks(at, 40); burst(at.x, at.y, 0xffd070, 1.4); Sound.clang(); Sound.hit(3); buzz([30, 20, 60]); call(a, 'Guard broken'); if (!a.cpu) G.score += 300;
  }
});
CALLS['Guard broken'] = 'st_counter';
