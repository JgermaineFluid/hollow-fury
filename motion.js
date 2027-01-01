// What turns poses into movement: weight, follow-through, planted feet, and a way of standing for each fighter.

/* ---- how each fighter stands ---- */
const STAND = {
  ronin: pose({ py: .905, yaw: -.74, cpit: .09, lx: .05, ly: .07, lz: .4, le: .3, lt: .9, rx: -.16, ry: -.13, rz: .16, re: .6, rt: .5, az: .32, bz: -.32, bx: -.05 }),
  voss: pose({ py: .895, yaw: -.58, crol: .05, cpit: .17, hpit: .08, lx: .09, ly: .17, lz: .34, le: .25, rx: -.10, ry: .20, rz: .24, re: .25, az: .31, bz: -.33, bx: -.05 }),
  okoro: pose({ py: .93, yaw: -.55, pit: -.03, cpit: .0, hpit: .02, lx: .06, ly: .13, lz: .44, le: .4, lt: 1, rx: -.24, ry: -.10, rz: .16, re: .55, ax: .05, bx: -.07, az: .27, bz: -.28 }),
  sol: pose({ py: .80, yaw: -.98, pit: .13, cpit: .2, hyaw: -.12, lx: .10, ly: -.04, lz: .47, le: .6, lt: .8, rx: -.33, ry: .16, rz: -.02, re: .6, az: .43, bz: -.42, bp: .5, by: .12 }),
  yrsa: pose({ py: .885, yaw: -.70, cpit: .10, hpit: .05, lx: .12, ly: -.02, lz: .43, le: .45, lt: .7, rx: -.16, ry: .06, rz: .20, re: .6, ax: .10, bx: -.14, az: .34, bz: -.34 }),
  dolan: pose({ py: .885, yaw: -.42, cpit: .22, hpit: .16, lx: .24, ly: -.04, lz: .34, le: .5, rx: -.22, ry: .06, rz: .27, re: .45, ax: .14, bx: -.19, az: .27, bz: -.28 }),
  smelter: pose({ py: .925, yaw: -.45, cpit: .12, hpit: .26, lx: .30, ly: -.20, lz: .25, le: .55, rx: -.32, ry: -.18, rz: .20, re: .55, ax: .14, bx: -.18, az: .27, bz: -.29 }),
};

// tempo and size of each fighter's guard loop
const RHYTHM = { ronin: { sp: .8, k: .75 }, voss: { sp: 1.05, k: .62 }, okoro: { sp: 1, k: .5 }, sol: { sp: 1.1, k: .55 }, dolan: { sp: .75, k: .5 }, smelter: { sp: .65, k: .9 }, yrsa: { sp: .75, k: .42 } };
const NEGK = new Set(['px', 'yaw', 'rol', 'cyaw', 'crol', 'hyaw', 'hrol', 'lx', 'rx']), LSW = TAKES.lk.map(i => { const k = PK[i], m = /^[lr][xyz]$/.test(k) ? (k[0] === 'l' ? 'r' : 'l') + k[1] : k; return [KI[m], NEGK.has(k) ? -1 : 1]; });
const LGAIN = TAKES.lk.map(i => { const k = PK[i]; return k === 'yaw' ? .45 : k === 'cyaw' ? .8 : k === 'pz' || k === 'px' ? .5 : k === 'py' ? .5 : k[0] === 'h' ? .6 : 1; });

/* ---- recorded movement: real strikes replace drawn ones, and each fighter throws them the way a different person did ---- */
for (const id in TAKES.strikes) if (MOVES[id]) MOVES[id].takes = TAKES.strikes[id].map(k => [...k, [MOVES[id].T, null, 1]]);
const THROWS = { ronin: 0, voss: 1, okoro: 2, sol: 3, dolan: 1, smelter: 0, yrsa: 2 }, keysOf = (m, id) => m.takes ? m.takes[THROWS[id] % m.takes.length] : m.keys;
const _lp = new Float64Array(TAKES.lk.length);
function loopAt(id, t) { // where a real fighter's weight is at this moment of their guard
  const L = TAKES.loops[id === 'yrsa' ? 'frost' : id], n = L.n, u = ((t * L.hz) % 1 + 1) % 1 * n, i = u | 0, f = u - i, c = TAKES.lk.length, g = k => ((i + k + n) % n) * c, a = g(-1), b = g(0), d = g(1), e = g(2), D = L.d;
  for (let j = 0; j < c; j++) { const p = D[a + j], q = D[b + j], r = D[d + j], s = D[e + j]; _lp[j] = (q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))) / 500; } return _lp;
}

/* ---- being hit: the head goes first, the guard comes apart, the body gives ---- */
Object.assign(POSES, {
  hitHigh: pose({ py: .9, pz: -.13, pit: -.1, cpit: -.3, cyaw: .5, crol: .1, hpit: -.58, hyaw: .5, hrol: .24, lx: .26, ly: -.04, lz: .28, le: .5, rx: -.3, ry: -.02, rz: .16, re: .6, az: .22, bz: -.36 }),
  hitHigh2: pose({ py: .89, pz: -.1, pit: .02, cpit: -.06, cyaw: -.78, crol: -.16, hpit: -.12, hyaw: -1.2, hrol: -.36, lx: .2, ly: -.08, lz: .24, le: .5, rx: -.32, ry: -.02, rz: .04, re: .6, az: .22, bz: -.36 }),
  hitBody: pose({ py: .83, pz: -.2, pit: .14, cpit: .72, hpit: .66, lx: .04, ly: -.2, lz: .24, le: .3, rx: -.08, ry: -.22, rz: .22, re: .3, az: .2, bz: -.38 }),
  hitLow: cr({ py: .6, cpit: .3, crol: .2, hpit: .1, hrol: .2, lx: .24, ly: -.02, lz: .24, rx: -.26, ry: -.02, rz: .18, le: .5, re: .5 }),
});
POSES.fold = pose({ py: .72, pz: -.08, pit: .3, cpit: .85, hpit: .95, hrol: .2, lx: .06, ly: -.24, lz: .22, le: .2, rx: -.06, ry: -.26, rz: .2, re: .2, az: .12, bz: -.3, bp: .5, by: .12 });
/* What a blow does depends on where it lands, what it was, and which way it was going. d is the side the victim is knocked toward: 1 the lead side, -1 the rear side.
   Every reaction has two shapes: the instant the blow bites, and what the body does about it. L and R are where the hands go, measured from the chest. */
const REACT = {
  snap: d => [{ hpit: -.62, cpit: -.2, pz: -.05, hyaw: .16 * d, L: [.24, -.1, .32], R: [-.28, -.08, .22], hw: .6 }, { hpit: .12, cpit: .1, pz: -.05, L: [.14, .08, .34], R: [-.12, .1, .24], hw: .5 }],
  turn: d => [{ hyaw: 1.05 * d, hrol: -.34 * d, hpit: -.12, cyaw: .5 * d, crol: -.16 * d, yaw: .16 * d, px: .03 * d, py: -.02, L: d > 0 ? [.48, -.04, .1] : [.14, -.18, .34], R: d > 0 ? [-.12, -.18, .34] : [-.5, -.04, .04], hw: .85 }, { hyaw: .55 * d, hpit: .36, hrol: -.12 * d, cpit: .26, cyaw: .22 * d, py: -.05, pz: -.04, L: [.2, -.14, .28], R: [-.2, -.12, .22], hw: .7 }],
  reel: d => [{ hyaw: 1.2 * d, hrol: -.42 * d, hpit: -.2, cyaw: .72 * d, crol: -.26 * d, yaw: .42 * d, px: .05 * d, py: -.04, pit: -.06, L: d > 0 ? [.48, .12, -.02] : [.06, .02, .42], R: d > 0 ? [-.04, .02, .42] : [-.48, .12, -.04], hw: .95 }, { hyaw: .4 * d, hpit: .55, cpit: .5, cyaw: .35 * d, crol: .12 * d, yaw: .2 * d, py: -.12, pz: -.08, pit: .1, L: [.26, -.3, .2], R: [-.26, -.32, .16], hw: .9 }],
  lift: d => [{ hpit: -1.0, cpit: -.38, pit: -.14, py: .045, pz: -.04, hyaw: .15 * d, L: [.34, -.2, .1], R: [-.36, -.22, .04], hw: .9, ap: .35, bp: .45, ay: .04, by: .05 }, { hpit: .3, cpit: .22, py: -.09, pz: -.08, L: [.24, -.18, .24], R: [-.24, -.16, .2], hw: .75 }],
  fold: d => [{ cpit: .42, pit: .28, yaw: .2, cyaw: .1, pz: -.17, py: -.07, hpit: -.12, L: [.1, -.24, .2], R: [-.08, -.27, .2], hw: 1, ap: .3, bp: .35 }, { cpit: .5, pit: .3, yaw: .26, cyaw: .14, pz: -.14, py: -.15, hpit: .72, L: [.05, -.27, .17], R: [-.07, -.3, .17], hw: 1 }],
  ribs: d => [{ crol: -.42 * d, cyaw: .28 * d, px: .06 * d, hrol: .08 * d, cpit: .2, py: -.04, pz: -.05, L: d < 0 ? [.2, -.24, .1] : [.36, .06, .2], R: d > 0 ? [-.2, -.24, .1] : [-.38, .06, .16], hw: .9 }, { crol: .14 * d, cpit: .32, pit: .12, yaw: .14, hpit: .4, hrol: .1 * d, py: -.1, L: d < 0 ? [.13, -.28, .14] : [.14, .02, .3], R: d > 0 ? [-.13, -.28, .14] : [-.12, .02, .26], hw: .95 }],
  buckle: d => [{ py: -.15, pz: -.06, pit: .1, cpit: .12, hpit: .2, crol: -.16 * d, rol: -.1 * d, L: [.34, -.06, .3], R: [-.34, -.02, .16], hw: .8, az: -.12, ap: .5, ay: .05 }, { py: -.09, pit: .1, cpit: .26, hpit: .1, L: [.22, -.12, .32], R: [-.2, -.06, .24], hw: .6, az: -.05 }],
  crush: d => [{ py: -.21, hpit: .85, cpit: .42, pit: .1, hrol: -.12 * d, L: [.24, -.26, .22], R: [-.24, -.28, .18], hw: .9 }, { py: -.13, hpit: .5, cpit: .4, L: [.18, .1, .24], R: [-.16, .12, .2], hw: .7 }],
  shove: d => [{ pz: -.24, cpit: .34, pit: -.04, hpit: .42, py: -.03, L: [.17, .06, .5], R: [-.17, .02, .46], hw: 1, ap: -.2 }, { pit: -.16, cpit: -.2, hpit: -.2, pz: -.1, py: -.05, L: [.42, .1, .16], R: [-.44, .12, .08], hw: .8 }],
  cut: d => [{ pz: -.13, cpit: -.24, cyaw: .42 * d, crol: -.22 * d, hpit: -.26, hyaw: .55 * d, hrol: -.15 * d, L: d > 0 ? [.42, .16, .06] : [.24, .12, .34], R: d > 0 ? [-.2, .1, .34] : [-.44, .16, .02], hw: .9 }, { cpit: .36, hpit: .4, cyaw: .1 * d, py: -.08, pz: -.06, L: [-.02, -.08, .2], R: [-.14, -.16, .22], hw: .85 }],
};
{ const bake = o => { const v = new Float64Array(PK.length); for (const k in o) if (k !== 'L' && k !== 'R' && k !== 'hw') v[KI[k]] = o[k]; return { v, L: o.L, R: o.R, hw: o.hw }; }; for (const k in REACT) { const f = REACT[k]; REACT[k] = { 1: f(1).map(bake), '-1': f(-1).map(bake) }; } }
function reactTo(m, d, dx, dy) { // which of them this blow causes. dx, dy: which way the fist, foot or blade was moving, sideways and up
  const a = m.aim, big = m.heavy || m.rk >= 3, side = dx >= 0 ? 1 : -1; let k;
  if (a === 'chin') k = 'lift'; else if (a === 'shin') k = 'buckle'; else if (m.lv === 'over' && a === 'head' && (m.slam || dy < -.45)) k = 'crush'; else if (m.blade && m.limb === 'w') k = a === 'gut' && Math.abs(dx) < .3 ? 'fold' : 'cut';
  else if (a === 'gut') k = 'fold'; else if (a === 'ribs') k = 'ribs'; else if (a === 'chest') k = 'shove'; else k = m.launch ? 'lift' : big && (Math.abs(dx) > .3 || m.dmg >= 11) ? 'reel' : m.dmg >= 6 ? 'turn' : 'snap';
  return { k, d: side, low: d.low && d.st === 'crouch' };
}
/* ---- going down: the last blow decides how they fall, how they land and how they get up. turn: spun half round, so they land on their front ---- */
const DROPS = {
  back: { up: 'launch', dn: 'tuck', lie: 'lie' }, spin: { up: 'spinA', dn: 'spinB', lie: 'prone', front: 1, turn: 1 }, face: { up: 'spinA', dn: 'spinB', lie: 'prone', front: 1 },
  fold: { up: 'foldA', dn: 'foldB', lie: 'lie' }, trip: { up: 'tripA', dn: 'tripB', lie: 'lie' },
};
const dropFor = (rx, m) => { const big = m.heavy || m.rk >= 3, k = m.trip || rx.k === 'buckle' ? 'trip' : rx.k === 'crush' || m.slam ? 'face' : big && (rx.k === 'reel' || rx.k === 'turn' || rx.k === 'cut') ? 'spin' : rx.k === 'fold' || rx.k === 'ribs' ? 'fold' : 'back'; return { ...DROPS[k], k, d: rx.d }; };
// beaten on their feet. C: frame, pose, sharpness; thud: the frame the floor arrives
const SLUMPS = { fold: { thud: 42 }, ribs: { thud: 31, C: [[7, 'fold', 1], [19, 'kneel', 1], [33, 'heap', 2]] }, buckle: { thud: 43, C: [[11, 'oneKnee', 1.6], [27, 'oneKnee', 1], [44, 'prone', 2]] }, crush: { thud: 17, C: [[7, 'kneel', 1.6], [18, 'prone', 2.1]] }, timber: { thud: 32, fall: 1 } };
function timber(t, S, out) { // out cold before they fall: stiff, straight back, turning about the heels
  const u = Math.min(1, t / 33), a = 1.5 * Math.pow(u, 2.3), w = clamp((a - 1.0) / .5, 0, 1), L = S.lie, B = S.stance; for (let i = 0; i < out.length; i++) out[i] = B[i] + (L[i] - B[i]) * Math.max(w, 0);
  const r = .9; out[KI.pit] = -a; out[KI.cpit] = out[KI.cyaw] = 0; out[KI.yaw] = -.2 * u; out[KI.py] = Math.max(.125, r * Math.cos(a)); out[KI.pz] = -r * Math.sin(a); out[KI.hpit] = -a * .95 + .35 * (1 - w) * Math.min(1, t / 6);
  out[KI.lx] = .26 + .14 * w; out[KI.ly] = -.42 + .36 * w; out[KI.lz] = .06; out[KI.rx] = -.28 - .14 * w; out[KI.ry] = -.42 + .36 * w; out[KI.rz] = .02; out[KI.ax] = .12; out[KI.bx] = -.13; out[KI.az] = .02; out[KI.bz] = -.06; out[KI.ay] = .08 + .02 * w; out[KI.by] = .08; out[KI.ap] = -.9 * u * u; out[KI.bp] = -.8 * u * u; return out;
}
const _ss = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function reactPose(rx, c, t, stun, pw, out) { // c: the stance it starts from and comes back to
  const [a, b] = REACT[rx.k][rx.d], w1 = _ss((t + 1) / 3.5) * (1 - _ss((t - 6) / clamp(stun * .36, 6, 12))), w2 = _ss((t - 5) / 7) * (1 - _ss((t - stun * .58) / Math.max(6, stun * .42))), low = rx.low ? .6 : 1;
  for (let i = 0; i < out.length; i++) out[i] = c[i] + (a.v[i] * w1 * pw * 1.45 + b.v[i] * w2 * Math.min(pw, 1) * 1.35) * low;
  for (const [i, h] of [[KI.lx, 'L'], [KI.rx, 'R']]) { const u1 = Math.min(1, a.hw * w1 * pw * 1.35), u2 = Math.min(1, b.hw * w2 * pw * 1.3); for (let j = 0; j < 3; j++) out[i + j] += (a[h][j] - c[i + j]) * u1 * (1 - u2) + (b[h][j] - c[i + j]) * u2; }
  return out;
}
const softHit = (stance, hit, k, out) => { for (let i = 0; i < out.length; i++) out[i] = stance[i] + (hit[i] - stance[i]) * k; return out; };

/* ---- the chain of a strike: hips start it, chest carries it, hands arrive, head follows ---- */
const LEADS = [1.7, .8, -1.2, 0], LEADOF = PK.map(k => /^(px|py|pz|yaw|pit|rol)$/.test(k) ? 0 : k[0] === 'c' ? 1 : k[0] === 'h' ? 2 : 3);

/* ---- hands belong to the chest: they are stored as a direction and a distance from the shoulder, so they swing in arcs and the body carries them ---- */
const NP = PK.length, HANDS = [[KI.lx, 'L', NP], [KI.rx, 'R', NP + 1]], _h = V(), _hq = new THREE.Quaternion();
const chestQ = p => eul(p[KI.pit] + p[KI.cpit], p[KI.yaw] + p[KI.cyaw], p[KI.rol] + p[KI.crol], _hq);
function enc(p, out = new Float64Array(NP + 2)) { for (let i = 0; i < NP; i++) out[i] = p[i]; chestQ(p).invert(); for (const [i, c, r] of HANDS) { _h.set(p[i], p[i + 1], p[i + 2]).applyQuaternion(_hq).sub(OFF.sh[c]); out[i] = _h.x; out[i + 1] = _h.y; out[i + 2] = _h.z; out[r] = _h.length(); } return out; }
function dec(e, out) { for (let i = 0; i < NP; i++) out[i] = e[i]; chestQ(e); for (const [i, c, r] of HANDS) { _h.set(e[i], e[i + 1], e[i + 2]); const l = _h.length(); if (l > .06) _h.multiplyScalar(e[r] / l); _h.add(OFF.sh[c]).applyQuaternion(_hq); out[i] = _h.x; out[i + 1] = _h.y; out[i + 2] = _h.z; } return out; }
const _ea = enc(POSES.stance), _eb = enc(POSES.stance), _ec = enc(POSES.stance), _ed = enc(POSES.stance);
function easeTo(p, tgt, k) { enc(p, _ea); enc(tgt, _eb); for (let i = 0; i < _ea.length; i++) _ea[i] += (_eb[i] - _ea[i]) * k; return dec(_ea, p); }
const _sa = enc(POSES.stance), _sb = enc(POSES.stance);
// how fast each part of a pose is moving, and a way of reaching a new one that starts from that speed and settles without a stop
function speedOf(a, b, dt, v) { if (dt < .004) return; enc(a, _sa); enc(b, _sb); for (let i = 0; i < v.length; i++) v[i] = clamp((_sb[i] - _sa[i]) / dt, -24, 24); }
function springTo(p, tgt, v, w, dt) { enc(p, _sa); enc(tgt, _sb); const e = Math.exp(-w * dt); for (let i = 0; i < v.length; i++) { const d = _sa[i] - _sb[i], k = (v[i] + w * d) * dt; v[i] = clamp((v[i] - w * k) * e, -24, 24); _sa[i] = _sb[i] + (d + k) * e; } return dec(_sa, p); }
// Poses are passed through, not stopped at: speed carries across each key, builds into the blow and runs out in the follow-through.
function flow(K, t, out, g, v0) {
  let j = 0; while (j < K.length - 2 && t > K[j + 1].t) j++; const a = K[j], b = K[j + 1], h = Math.max(b.t - a.t, 1e-3), u = clamp((t - a.t) / h, 0, 1), pr = K[j - 1], nx = K[j + 2], hit = b.sh > 1.5, was = a.sh > 1.5, uu = u * u, u3 = uu * u, h10 = u3 - 2 * uu + u, h01 = 3 * uu - 2 * u3, h11 = u3 - uu;
  for (let i = 0; i < out.length; i++) { if (GROUP[i] !== g) continue; const d = (b.e[i] - a.e[i]) / h, dp = pr ? (a.e[i] - pr.e[i]) / Math.max(a.t - pr.t, 1e-3) : 0, dn = nx ? (nx.e[i] - b.e[i]) / Math.max(nx.t - b.t, 1e-3) : 0;
    const m0 = !j && v0 ? clamp(v0[i] / 60 * .85, -Math.abs(d) * 2 - .22 / h, Math.abs(d) * 2 + .22 / h) : dp * d <= 0 ? 0 : was ? Math.sign(d) * Math.min(Math.abs(dp) * 1.5, Math.abs(d) * 2.8) : 2 * dp * d / (dp + d), m1 = hit ? d * 1.9 : dn * d <= 0 ? 0 : 2 * dn * d / (dn + d);
    out[i] = a.e[i] + (b.e[i] - a.e[i]) * h01 + (m0 * h10 + m1 * h11) * h; }
  if (g === 3 && !nx && u > 0) for (const [, , r] of HANDS) out[r] -= Math.sin(u * Math.PI) * .07 * Math.min(1, Math.abs(b.e[r] - a.e[r]) * 5); // hands come home folded, not back down the same line
  return out;
}
const GROUP = [...LEADOF, 3, 3];
/* hands go to a strike and home again by the short way: a wind-up keeps its pull back but loses most of its detour, so no arm draws a circle to throw one punch */
const _p0 = V(), _p1 = V(), _p2 = V(), handAt = (e, i, r, o) => { o.set(e[i], e[i + 1], e[i + 2]); const l = o.length(); return l > .06 ? o.multiplyScalar(e[r] / l) : o; };
function direct(K) {
  let a = 1, z = K.length - 1; while (a < z && K[a].sh <= 1.5) a++; if (a >= z) return; while (z > a && K[z].sh <= 1.5) z--; const N = K.length - 1;
  for (let j = 1; j < N; j++) { if (j >= a && j <= z) continue; const k = K[j], A = j < a ? K[0] : K[z], B = j < a ? K[a] : K[N], src = k.e; k.eo ||= j === 1 && k.e0 ? k.e0 : src; const e = k.ep ||= src.slice(); for (let i = 0; i < e.length; i++) e[i] = src[i];
    for (const [i, , r] of HANDS) { handAt(A.e, i, r, _p0); handAt(B.e, i, r, _p1).sub(_p0); handAt(src, i, r, _p2).sub(_p0); const d = _p1.lengthSq(), t = d > 1e-5 ? clamp(_p2.dot(_p1) / d, -1.2, 1.4) : 0; _p1.multiplyScalar(t); _p2.sub(_p1).multiplyScalar(j < a ? .4 : .5).add(_p1).add(_p0); if (_p2.length() < .13) _p2.setLength(.13); e[i] = _p2.x; e[i + 1] = _p2.y; e[i + 2] = _p2.z; e[r] = _p2.length(); }
    k.e = e; }
}
function sampleChain(keys, t, start, end, out, v0) {
  const K = keys.K ||= [{ t: 0, e: enc(start), sh: 1 }, ...keys.map(([kt, p, sh]) => ({ t: kt, e: p ? enc(p) : enc(end), sh, end: !p }))]; enc(start, K[0].e); for (const k of K) { if (k.eo) k.e = k.eo; if (k.end) enc(end, k.e); }
  { const a = K[0].e, k1 = K[1], o = k1.e0 ||= k1.e; if (!k1.end && K[2] && k1.sh <= 1.5 && k1.t < 12) { // mid-combination there is no time to wind right back up: the shorter the time and the longer the way, the smaller the wind-up
      let d = Math.abs(o[KI.yaw] + o[KI.cyaw] - a[KI.yaw] - a[KI.cyaw]) * .45; d += Math.max(...HANDS.map(([i]) => Math.hypot(o[i] - a[i], o[i + 1] - a[i + 1], o[i + 2] - a[i + 2]))); const k = clamp(.125 * k1.t / Math.max(d, .01), .5, 1);
      if (k >= 1) k1.e = o; else { const e = k1.es ||= o.slice(); for (let i = 0; i < e.length; i++) e[i] = GROUP[i] === 3 || GROUP[i] < 2 ? a[i] + (o[i] - a[i]) * k : o[i]; for (const i of [KI.ax, KI.bx]) for (let j = 0; j < 5; j++) e[i + j] = o[i + j]; k1.e = e; } } }
  if (keys.straight) direct(K);
  for (let g = 0; g < 4; g++) flow(K, Math.max(0, t + LEADS[g] * Math.min(1, t / 4)), _ec, g, v0); return dec(_ec, out);
}

/* ---- every channel is on a spring, so nothing starts or stops dead ---- */
const SPRING = PK.map(k => { const [hz, z] = /^(px|py|pz)$/.test(k) ? [8.5, .8] : /^(yaw|pit|rol)$/.test(k) ? [9, .72] : k[0] === 'c' ? [9, .62] : k[0] === 'h' ? [6.5, .5] : /^[lr]/.test(k) ? [12, .7] : /^w/.test(k) ? [13, .75] : [15, 1]; return [hz * 6.28319, z]; });
/* ---- momentum: when a hand or foot is suddenly wanted somewhere else, it keeps the speed it had and the difference fades out ---- */
class Carry {
  constructor() { this.x = V(); this.v = V(); this.y = V(); this.u = V(); this.w = V(); this.n = 0; }
  // p: where the limb is wanted. Returns where a limb with mass would be: it matches exactly until the change asked of it is too sudden, then it curves in. snap: the most its speed can change each second
  run(p, dt, snap = 430) {
    if (dt < .004) return this.n > 1 ? p.add(this.y).sub(this.x) : p; const h = Math.min(dt, 1 / 24), { x, v, y, u, w } = this;
    if (this.n < 2 || x.distanceTo(p) > 1.5) { v.copy(p).sub(x).divideScalar(h); if (this.n < 1 || v.length() > 30) v.set(0, 0, 0); this.n = Math.min(2, this.n + 1); x.copy(p); y.copy(p); u.copy(v); return p; }
    const off = x.distanceTo(y), g = off < .008 ? 1 : .42; v.copy(p).sub(x).divideScalar(h); w.copy(x).sub(y).multiplyScalar(g / h).add(v).sub(u).clampLength(0, snap * h); u.add(w); y.addScaledVector(u, h); x.copy(p); w.copy(y).sub(p); if (w.length() > .45) y.copy(p).add(w.setLength(.45)); return p.copy(y);
  }
  flip() { this.n = 0; }
}
const _cw = V();
class Motion {
  constructor(p, f) { this.x = [...enc(p)]; this.v = this.x.map(() => 0); this.last = this.x.slice(); this.sw = {}; this.f = f; this.feet = [{ on: 0 }, { on: 0 }]; this.carry = [new Carry(), new Carry()]; this.wt = 0; }
  turn(a) { const m = mirror(a.slice(0, NP)); m.push(a[NP + 1], a[NP]); return m; }
  follow(q, f, dt, jolt, kept) {
    if (f !== this.f && kept) { this.f = f; this.feet[0].on = this.feet[1].on = 0; for (const c of this.carry) c.flip(); } // turning on the spot: the same body, carried round
    if (f !== this.f) { this.x = this.turn(this.x); this.v = this.turn(this.v); this.last = this.turn(this.last); this.f = f; this.feet[0].on = this.feet[1].on = 0; const o = this.sw; this.sw = { 5: o[8], 8: o[5], ct: -(o.ct || 0), c0: -(o.ct || 0) }; for (const i of [5, 8]) this.sw[i]?.c?.flip(); for (const c of this.carry) c.flip(); for (const i of [5, 8]) { const w = this.sw[i]; if (w?.n) { w.n.y *= -1; w.n.z *= -1; w.h && (w.h.x *= -1); } } }
    const { x, v, last } = this, e = enc(q, _ed);
    for (let i = 0; i < e.length; i++) { const [w, z] = SPRING[i] || SPRING[KI.lx], tv = (e[i] - last[i]) / dt; last[i] = e[i]; const goal = e[i] + tv * 1.5 * z / w; v[i] = (v[i] + dt * w * w * (goal - x[i])) / (1 + 2 * z * w * dt + w * w * dt * dt); x[i] += v[i] * dt; e[i] = x[i]; }
    if (jolt) for (const k in jolt) e[KI[k]] += jolt[k]; dec(e, q);
  }
  // the next move starts from where a steered hand or foot really is, not from where the last move would have taken it
  settle(p, f, s) {
    const S = this.sw.R; if (!S) return; for (const k in S) {
      const R = S[k], d = R.a; if (R.w < .05 || d.lengthSq() < 1e-6) { R.w = 0; R.a.set(0, 0, 0); continue; } const X = KI[k + 'x'], arm = k === 'l' || k === 'r', put = e => { if (!arm) { e[X] += d.x; e[X + 1] += d.y; e[X + 2] += d.z; return; } const q = dec(e, new Float64Array(NP)); q[X] += d.x; q[X + 1] += d.y; q[X + 2] += d.z; const n = enc(q, _ed), r = k === 'l' ? NP : NP + 1; for (const i of [X, X + 1, X + 2, r]) e[i] = n[i]; };
      p[X] += d.x; p[X + 1] += d.y; p[X + 2] += d.z; put(this.x); put(this.last); for (const i of arm ? [X, X + 1, X + 2, k === 'l' ? NP : NP + 1] : [X, X + 1, X + 2]) this.v[i] *= .2;
      if (!arm) { const c = this.carry[k === 'a' ? 0 : 1]; _cw.set(f * d.z * s, d.y * s, -f * d.x * s); c.x.add(_cw); c.y.add(_cw); c.u.multiplyScalar(.2); c.v.multiplyScalar(.2); }
      R.a.set(0, 0, 0); R.v.set(0, 0, 0); R.w = 0;
    }
  }
  // feet stay where they were put; when the body has moved too far from one, that foot takes a step
  plant(F, q, dt, ok) {
    const s = F.o.scale, f = F.f, mv = Math.abs(F.vx) > .25, M = F.st === 'atk' ? F.mv : null, L = M && F.t < M.s + M.a + 4 && (M.limb === 'a' || M.limb === 'b' || M.pt === 'knee') ? (M.limb === 'a') === f > 0 ? 0 : 1 : -1; // the kicking foot leaves the floor as soon as the kick starts
    for (const n of F.vx * f < -.2 ? [1, 0] : [0, 1]) { // going forward the front foot leads, going back the rear foot does
      const k = n ? 'b' : 'a', X = KI[k + 'x'], Y = KI[k + 'y'], Z = KI[k + 'z'], P = KI[k + 'p'], t = this.feet[n], o = this.feet[1 - n];
      if (!ok || q[Y] > .17 || n === L) { t.on = 0; continue; }
      const wx = F.x + f * q[Z] * s, wz = -f * q[X] * s; if (!t.on) { t.on = 1; t.u = 1; t.x = wx; t.z = wz; continue; }
      const d = Math.hypot(wx - t.x, wz - t.z); if (d > .75) { t.x = wx; t.z = wz; t.u = 1; }
      if (t.u >= 1 && d > (mv ? .15 : .055) && (o.u >= 1 || !o.on || d > .33)) { t.u = 0; t.fx = t.x; t.fz = t.z; t.h = Math.min(.085, .03 + d * .22); }
      let lift = 0; if (t.u < 1) { t.u = Math.min(1, t.u + dt / (mv ? .125 : .15)); const e = t.u * t.u * (3 - 2 * t.u); t.x = t.fx + (wx + clamp(F.vx, -3, 3) * .07 - t.fx) * e; t.z = t.fz + (wz - t.fz) * e; lift = Math.sin(t.u * Math.PI) * t.h; }
      q[Z] = f * (t.x - F.x) / s; q[X] = -f * t.z / s; q[Y] += lift; q[P] += lift * 3.2;
    }
    // weight rolls onto the foot that stays down
    { const [a, b] = this.feet, w = ok ? (a.on && a.u < 1 ? Math.sin(a.u * Math.PI) : 0) - (b.on && b.u < 1 ? Math.sin(b.u * Math.PI) : 0) : 0; this.wt += (w - this.wt) * (1 - Math.exp(-dt * 16)); q[KI.rol] -= f * this.wt * .045; q[KI.px] -= f * this.wt * .018; q[KI.crol] += f * this.wt * .03; q[KI.py] -= Math.abs(this.wt) * .012; }
    this.carry.forEach((c, n) => { const X = KI[n ? 'bx' : 'ax']; _cw.set(F.x + f * q[X + 2] * s, F.y + q[X + 1] * s, -f * q[X] * s); if (F.ang || F.st === 'launch') { c.flip(); return; } c.run(_cw, dt, M ? 620 : 420); q[X + 2] = f * (_cw.x - F.x) / s; q[X + 1] = Math.max((_cw.y - F.y) / s, .06); q[X] = -f * _cw.z / s; });
  }
}
const PLANTED = new Set(['idle', 'crouch', 'block', 'guard', 'hit', 'stagger', 'atk', 'daze', 'taunt', 'win', 'bow', 'charge']);

/* ---- a body with no guard: arms and legs become weights on strings. They trail a launch, swing through a flip and slap the floor ---- */
class Limp {
  constructor() { this.w = 0; this.n = [5, 8, 11, 14].map(i => ({ i, p: V(), o: V(), fresh: 1 })); }
  // want: how loose (0 to 1); hold: how hard the pose still pulls
  run(F, q, dt, want, hold) {
    this.w += clamp(want - this.w, -dt * 5, dt * 9); if (this.w < .01) { for (const e of this.n) e.fresh = 1; return; }
    const g = F.g, s = F.o.scale, B = F.B, h = Math.min(dt, 1 / 30), pad = [.045, .045, .075, .075], keys = ['l', 'r', 'a', 'b'], c = B[2].position; g.updateMatrixWorld(true); _lm.copy(g.matrixWorld).invert();
    this.n.forEach((e, k) => {
      const X = KI[keys[k] + 'x'], arm = k < 2, L = (arm ? .535 : .86) * s, A = B[e.i].getWorldPosition(_l1), T = _l2.set(q[X], q[X + 1], q[X + 2]); if (arm) T.add(c); T.applyMatrix4(g.matrixWorld);
      if (e.fresh || e.p.distanceTo(A) > L * 2.2) { e.p.copy(T); e.o.copy(T); e.fresh = 0; }
      if (h > 0) { const dmp = Math.pow(.985, h * 60); _l3.copy(e.p).sub(e.o).multiplyScalar(dmp).clampLength(0, .16); e.o.copy(e.p); e.p.add(_l3); e.p.y -= 9.5 * h * h; e.p.lerp(T, 1 - Math.pow(1 - hold, h * 60)); }
      for (let n = 0; n < 2; n++) { _l3.copy(e.p).sub(A); const d = _l3.length(), m = arm ? .2 * s : .42 * s; if (d > L) e.p.copy(A).addScaledVector(_l3, L / d); else if (d < m && d > 1e-4) e.p.copy(A).addScaledVector(_l3, m / d); if (e.p.y < pad[k] * s) { e.p.y = pad[k] * s; e.o.x += (e.p.x - e.o.x) * .35; e.o.z += (e.p.z - e.o.z) * .35; e.o.y = e.p.y; } }
      _l3.copy(e.p).applyMatrix4(_lm); if (arm) _l3.sub(c); q[X] = lerp(q[X], _l3.x, this.w); q[X + 1] = lerp(q[X + 1], _l3.y, this.w); q[X + 2] = lerp(q[X + 2], _l3.z, this.w);
    });
  }
}
const _lm = new THREE.Matrix4(), _l1 = V(), _l2 = V(), _l3 = V();
// falls and get-ups are one movement passing through these shapes
const CHAIN = { rise: [[9, 'sit', 1], [21, 'rise', 1], [34, null, 1]], crumple: [[9, 'fold', 1], [24, 'kneel', 1], [43, 'prone', 2.1]] };

/* ---- whole recorded performances: celebrations, getting up, standing easy ---- */
const _cl = POSES.stance.slice();
function clipAt(C, s, out = _cl) { // s seconds in; the four nearest pictures are joined by a smooth curve
  const N = C.d.length / C.n, n = C.n, u = C.loop ? ((s * C.hz) % n + n) % n : Math.max(0, Math.min(s * C.hz, n - 1)), i = u | 0, f = u - i, D = C.d, w = k => (C.loop ? ((i + k) % n + n) % n : Math.max(0, Math.min(i + k, n - 1))) * N, a = w(-1), b = w(0), c = w(1), d = w(2);
  for (let j = 0; j < N; j++) { const p = D[a + j], q = D[b + j], r = D[c + j], t = D[d + j]; out[j] = (q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - t + f * (3 * (q - r) + t - p)))) / 400; } return out;
}

// how each fighter wins: [recording, start second, end second, weapon direction]. The last one runs on until the scene ends
const UP = [.12, .95, .12], LOW = [.25, -.75, .55];
const WINS = {
  ronin: [[['rest4', 0, .7], ['bow', 0, 2.6], ['cross']], [['rest4', 0, .8], ['raise', 0, 2.5, UP], ['rest1']]],
  voss: [[['neck', 0, 1.9], ['enough', 0, 2.2], ['rest1']], [['rest1', 0, .8], ['laugh', 0, 2.8], ['cross']]],
  okoro: [[['rest1', 0, .6], ['raise', 0, 2.6, UP], ['strong']], [['strong', 0, 2.4], ['flex', 0, 4], ['rest1']]],
  sol: [[['joy', 0, 3.6], ['curtsy', 0, 2.2], ['rest3']], [['wave', 0, 2], ['laugh2', 0, 2.2], ['hips']]],
  dolan: [[['rest1', 0, .5], ['flex', 0, 4.2], ['laugh', 0, 2.8], ['rest1']], [['arms', 0, 4.2], ['strong']]],
  smelter: [[['neck', 0, 1.9], ['strong', 0, 3.4], ['cross']], [['rest1', 0, .7], ['flex', 1.4, 4.3], ['strong']]],
  yrsa: [[['rest4', 0, .6], ['raise', 0, 2.7, UP], ['hips', .8, 3.8], ['rest3']], [['arms', .4, 4], ['cross']]],
  knell: [[['rest4', 0, .8], ['fly', .2, 4], ['bow', 0, 2.6], ['rest4']], [['clap', 0, 3.4], ['cross']]],
  nine: [[['neck', 0, 1.8], ['wave', 0, 2], ['rest3']], [['curtsy', 0, 2.2], ['hips', .8, 3.8], ['rest3']]],
  foreman: [[['rest1', 0, .5], ['clap', 0, 3.5], ['cross']], [['enough', 0, 2.2], ['laugh', 0, 2.8], ['strong']]]
}, WINARM = [['rest1', 0, .35, LOW], ['raise', .1, 2.7, UP], ['rest1', 0, 0, LOW]], TAUNTS = { ronin: ['enough', .3], voss: ['laugh', .3], okoro: ['flex', .3], sol: ['joy', .25], dolan: ['flex', 1.5], smelter: ['arms', .5], yrsa: ['hips', 0], knell: ['clap', .3], nine: ['wave', 0], foreman: ['clap', .4] };
const _ck = POSES.stance.slice(), mixP = (a, b, u, out) => { for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * u; return out; };
// the recording that should be on screen s seconds into a list, and how long it has been on
function showAt(list, s, out = _ck) {
  let i = 0, at = 0; while (i < list.length - 1 && s >= at + list[i][2] - list[i][1]) { at += list[i][2] - list[i][1]; i++; } let [n, from = 0, , w] = list[i], C = CLIPS[n], on = s - at, u = from + on;
  const L = C.n / C.hz; if (!C.loop && u > L - .1 && i === list.length - 1) { C = CLIPS.rest1; on = u - L + .1; u = on; w = null; } // whatever the last one is, it ends standing easy, still breathing
  clipAt(C, u, out); if (w) { out[KI.wx] = w[0]; out[KI.wy] = w[1]; out[KI.wz] = w[2]; out[KI.ww] = 1; } else out[KI.ww] = 0; return on;
}
// getting up goes through the shapes a real person makes
{ const at = (n, s) => clipAt(CLIPS[n], s, POSES.stance.slice()); POSES.up1 = at('up1', 1.7); POSES.up2 = at('up1', 2.65); POSES.up3 = at('up1', 3.2); }
CHAIN.rise = [[8, 'up1', 1], [17, 'up2', 1], [25, 'up3', 1], [34, null, 1]];
const UPFRONT = [[10, 'push', 1], [22, 'rise', 1], [34, null, 1]]; // off the hands, a knee through, and up
