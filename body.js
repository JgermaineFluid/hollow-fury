// Sculpts a human body from smooth-blended shapes, turns it into a mesh, and rigs it.
// Bind pose: arms 45 degrees down, facing +z, left side is +x. Units are metres.
THREE.ColorManagement.enabled = true; THREE.ColorManagement.legacyMode = false; // treat hex colours as sRGB
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const A45 = Math.SQRT1_2, HEADS = window.HEADS = window.HEADS || {}, BODIES = window.BODIES = window.BODIES || {};

let SHX = .185; // half the distance between this fighter's shoulder joints; set before each build
const JOINT = {
  pelvis: V(0, 1.0, 0), spine: V(0, 1.12, 0), chest: V(0, 1.30, -.01), neck: V(0, 1.53, -.015), head: V(0, 1.64, .005),
  shoulder: s => V(s * SHX, 1.465, -.015),
  elbow: s => V(s * (SHX + .29 * A45), 1.465 - .29 * A45, -.015),
  wrist: s => V(s * (SHX + .55 * A45), 1.465 - .55 * A45, -.015),
  hip: s => V(s * .095, .96, 0), knee: s => V(s * .115, .51, .01), ankle: s => V(s * .125, .085, -.015),
};
const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const bindNow = () => [JOINT.pelvis, JOINT.spine, JOINT.chest, JOINT.neck, JOINT.head,
  JOINT.shoulder(1), JOINT.elbow(1), JOINT.wrist(1), JOINT.shoulder(-1), JOINT.elbow(-1), JOINT.wrist(-1),
  JOINT.hip(1), JOINT.knee(1), JOINT.ankle(1), JOINT.hip(-1), JOINT.knee(-1), JOINT.ankle(-1)];
let boneBind = bindNow();
const SRC = {}; // fighters cast from another fighter's mould: id -> whose head and body they use
const fitTo = id => { id = SRC[id] || id; SHX = BODIES[id].sx; boneBind = bindNow(); SEG = makeSeg(); };

/* ---------- signed distance shapes ---------- */
function cap(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz, R = Math.max(r1, r2);
  return {
    lo: [0, 1, 2].map(i => Math.min(a[i], b[i]) - R), hi: [0, 1, 2].map(i => Math.max(a[i], b[i]) + R),
    f(x, y, z) {
      const px = x - a[0], py = y - a[1], pz = z - a[2];
      let h = (px * bx + py * by + pz * bz) / L; h = h < 0 ? 0 : h > 1 ? 1 : h;
      const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - r1 - (r2 - r1) * h;
    }
  };
}
// ellipsoid; r = [side, along, depth]; up = direction of the "along" axis in the xy plane
function ell(c, r, up = [0, 1, 0]) {
  const l = Math.hypot(...up), ux = up[0] / l, uy = up[1] / l, uz = up[2] / l;
  // side = up x z (falls back safely because up is never along z here)
  let sx = uy, sy = -ux, sz = 0; const sl = Math.hypot(sx, sy); sx /= sl; sy /= sl;
  const dx = sy * uz - sz * uy, dy = sz * ux - sx * uz, dz = sx * uy - sy * ux, R = Math.max(...r);
  const tilted = Math.abs(ux) > .01 || Math.abs(uz) > .01;
  const e = tilted ? [R, R, R] : r;
  return {
    lo: c.map((v, i) => v - e[i]), hi: c.map((v, i) => v + e[i]),
    f(x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2];
      const a = (x * sx + y * sy + z * sz) / r[0], b = (x * ux + y * uy + z * uz) / r[1], d = (x * dx + y * dy + z * dz) / r[2];
      const k0 = Math.sqrt(a * a + b * b + d * d);
      const k1 = Math.sqrt(a * a / (r[0] * r[0]) + b * b / (r[1] * r[1]) + d * d / (r[2] * r[2]));
      return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
    }
  };
}

class Field {
  constructor(lo, hi, h) {
    this.lo = lo; this.h = h; this.n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1);
    this.F = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(1);
  }
  each(p, m, fn) {
    const { lo, h, n, F } = this, a = [], b = [];
    for (let i = 0; i < 3; i++) {
      a[i] = Math.max(0, Math.floor((p.lo[i] - m - lo[i]) / h)); b[i] = Math.min(n[i] - 1, Math.ceil((p.hi[i] + m - lo[i]) / h));
    }
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) {
      let i = a[0] + n[0] * (y + n[1] * z);
      for (let x = a[0]; x <= b[0]; x++, i++) F[i] = fn(F[i], p.f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h));
    }
  }
  add(p, k = .02) { this.each(p, k + .035, (a, b) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k / 4; }); return this; }
  sub(p, k = .01) { this.each(p, k + .01, (a, b) => { b = -b; const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + q * q * k / 4; }); return this; }
  clip(fn) { // keep only where fn(x,y,z) < 0
    const { lo, h, n, F } = this; let i = 0;
    for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++)
      if (F[i] < .9) F[i] = Math.max(F[i], fn(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h));
    return this;
  }
  at(x, y, z) {
    const { lo, h, n, F } = this;
    x = Math.min(Math.max((x - lo[0]) / h, 0), n[0] - 1.001); y = Math.min(Math.max((y - lo[1]) / h, 0), n[1] - 1.001); z = Math.min(Math.max((z - lo[2]) / h, 0), n[2] - 1.001);
    const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, a = i + n[0] * (j + n[1] * k), Y = n[0], Z = n[0] * n[1];
    const L = (p, q, t) => p + (q - p) * t;
    return L(L(L(F[a], F[a + 1], u), L(F[a + Y], F[a + Y + 1], u), v), L(L(F[a + Z], F[a + Z + 1], u), L(F[a + Z + Y], F[a + Z + Y + 1], u), v), w);
  }
  // Surface nets: one vertex per crossing cell, one quad per crossing edge.
  mesh() {
    const { lo, h, n, F } = this, [nx, ny, nz] = n, X = 1, Y = nx, Z = nx * ny, id = new Int32Array(F.length).fill(-1), P = [], I = [];
    const off = [0, X, Y, X + Y, Z, X + Z, Y + Z, X + Y + Z], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const c = x + Y * y + Z * z; let m = 0;
      for (let i = 0; i < 8; i++) if (F[c + off[i]] < 0) m |= 1 << i;
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, k = 0;
      for (const [a, b] of E) {
        if (((m >> a) & 1) === ((m >> b) & 1)) continue;
        const fa = F[c + off[a]], fb = F[c + off[b]], t = fa / (fa - fb);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; k++;
      }
      id[c] = P.length / 3; P.push(lo[0] + (x + sx / k) * h, lo[1] + (y + sy / k) * h, lo[2] + (z + sz / k) * h);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const c = x + Y * y + Z * z, s = F[c] < 0;
      if (s !== F[c + X] < 0) quad(id[c], id[c - Y], id[c - Y - Z], id[c - Z], s);
      if (s !== F[c + Y] < 0) quad(id[c], id[c - Z], id[c - Z - X], id[c - X], s);
      if (s !== F[c + Z] < 0) quad(id[c], id[c - X], id[c - X - Y], id[c - Y], s);
    }
    const N = [], C = [], SI = [], SW = [], e = h * .9;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      let a = this.at(x + e, y, z) - this.at(x - e, y, z), b = this.at(x, y + e, z) - this.at(x, y - e, z), c = this.at(x, y, z + e) - this.at(x, y, z - e);
      const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N.push(a, b, c);
      const o1 = Math.min(Math.max(this.at(x + a * .024, y + b * .024, z + c * .024) / .024, 0), 1), o2 = Math.min(Math.max(this.at(x + a * .009, y + b * .009, z + c * .009) / .009, 0), 1);
      const ao = Math.pow(o1, .9) * (.45 + .55 * o2); C.push(ao, ao, ao);
      weights(x, y, z, SI, SW);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    g.setIndex(I); return g;
  }
}

/* ---------- skin weights ---------- */
const makeSeg = () => {
  const o = [], add = (b, a, c, r, s = 0) => o.push({ b, s, r, c: cap(a, c, 0, 0) });
  add(0, [-.07, .97, 0], [.07, .97, 0], .1); add(1, [0, 1.1, 0], [0, 1.18, 0], .09);
  add(2, [-.1, 1.38, -.01], [.1, 1.38, -.01], .1); add(2, [0, 1.28, 0], [0, 1.46, 0], .1);
  add(3, [0, 1.53, -.01], [0, 1.6, 0], .055); add(4, [0, 1.69, 0], [0, 1.78, 0], .085);
  for (const s of [1, -1]) {
    const S = JOINT.shoulder(s), E = JOINT.elbow(s), W = JOINT.wrist(s), i = s > 0 ? 5 : 8, j = s > 0 ? 11 : 14;
    add(i, [S.x + s * .025, S.y - .025, S.z], E.toArray(), .05, s); add(i + 1, E.toArray(), W.toArray(), .038, s); add(i + 2, W.toArray(), [W.x + s * .08, W.y - .08, W.z], .038, s);
    const H = JOINT.hip(s), K = JOINT.knee(s), N = JOINT.ankle(s);
    add(j, [H.x, .9, 0], K.toArray(), .07, s); add(j + 1, K.toArray(), N.toArray(), .045, s); add(j + 2, [N.x, .05, -.02], [s * .135, .03, .12], .03, s);
  }
  return o;
};
let SEG = makeSeg(), SKIN = null; // SKIN: clothes copy the way the skin right under them moves
// cloth on a limb only ever moves with that limb: 1/2 the legs, 3/4 the arms, 0 anywhere else
let SLEEVE = false; const limbZone = (x, y) => y < .852 ? (x > 0 ? 1 : 2) : SLEEVE && (Math.abs(x) - SHX + 1.465 - y) * .7071 > .09 ? (x > 0 ? 3 : 4) : 0;
function weights(x, y, z, SI, SW) {
  if (SKIN) {
    const { near, lo, h, n, si, sw, p, lim } = SKIN, zone = limbZone(x, y), i = Math.floor((x - lo[0]) / h), j = Math.floor((y - lo[1]) / h), k = Math.floor((z - lo[2]) / h), W = new Map(); let t = 0;
    if (i >= 0 && j >= 0 && k >= 0 && i < n[0] - 1 && j < n[1] - 1 && k < n[2] - 1) { const u = (x - lo[0]) / h - i, v = (y - lo[1]) / h - j, w = (z - lo[2]) / h - k; for (let c = 0; c < 8; c++) { const e = near[i + (c & 1) + n[0] * (j + (c >> 1 & 1) + n[1] * (k + (c >> 2)))]; if (e < 0 || zone && lim[e] !== zone) continue; const g = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w) + .001; t += g; for (let q = 0; q < 4; q++) if (sw[e * 4 + q]) W.set(si[e * 4 + q], (W.get(si[e * 4 + q]) || 0) + g * sw[e * 4 + q]); } }
    if (zone && t < .02) { let b = -1, d = 9; for (const e of SKIN.of[zone]) { const a = p[e * 3] - x, c = p[e * 3 + 1] - y, g = p[e * 3 + 2] - z, m = a * a + c * c + g * g; if (m < d) { d = m; b = e; } } if (b >= 0) { t = 1; W.clear(); for (let q = 0; q < 4; q++) if (sw[b * 4 + q]) W.set(si[b * 4 + q], sw[b * 4 + q]); } }
    if (t > .02) { const a = [...W].sort((p, q) => q[1] - p[1]).slice(0, 4), m = a.reduce((p, q) => p + q[1], 0); for (let q = 0; q < 4; q++) { SI.push(a[q] ? a[q][0] : 0); SW.push(a[q] ? a[q][1] / m : 0); } return; }
  }
  const w = [];
  for (const g of SEG) {
    let d = g.c.f(x, y, z) - g.r; if (g.s) d += Math.max(0, .01 - g.s * x) * 1.5;
    const v = Math.exp(-d / .02), e = w.find(q => q[0] === g.b); if (e) e[1] = Math.max(e[1], v); else w.push([g.b, v]);
  }
  w.sort((a, b) => b[1] - a[1]); const t = w[0][1] + w[1][1] + w[2][1] + w[3][1];
  for (let i = 0; i < 4; i++) { SI.push(w[i][0]); SW.push(w[i][1] / t); }
}

/* ---------- the body: a real human shape per fighter, sculpted and baked by tools/body1-3.py ---------- */
const finish = it => { let e; while (!(e = it.next()).done); return e.value; }; // run a build that knows how to pause straight through
function* bodySteps(id) { // yields now and then, so a fighter can be prepared a little at a time behind the menu
  const e = BODIES[id], p = Float32Array.from(unpack(e.p, Int16Array), v => v / 16000), nr = Float32Array.from(unpack(e.nr, Int8Array), v => v / 127), uv = Float32Array.from(unpack(e.u, Uint16Array), v => v / 65535), si = Uint16Array.from(unpack(e.si, Uint8Array)), sw = Float32Array.from(unpack(e.sw, Uint8Array), v => v / 255), I = unpack(e.i, Uint16Array), n = p.length / 3;
  const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(nr, 3), uv: new THREE.BufferAttribute(uv, 2), color: new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4) };
  const part = L => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(L); return g; }, body = [], hand = []; for (let i = 0; i < I.length; i += 3) { if (Math.min(p[I[i] * 3 + 1], p[I[i + 1] * 3 + 1], p[I[i + 2] * 3 + 1]) > 1.512) continue; (i < e.nb ? body : hand).push(I[i], I[i + 1], I[i + 2]); }
  // distance to the skin on a grid, so clothes and armour can be grown off it
  const f = new Field([-.76, -.03, -.24], [.76, 1.66, .27], .0112), R = .05, { lo, h, F } = f, [nx, ny, nz] = f.n, best = new Float32Array(F.length).fill(9), near = new Int32Array(F.length).fill(-1);
  yield; for (let v = 0; v < n; v++) { if (!(v % 700)) yield; const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], i0 = Math.max(0, Math.ceil((x - R - lo[0]) / h)), i1 = Math.min(nx - 1, Math.floor((x + R - lo[0]) / h)), j0 = Math.max(0, Math.ceil((y - R - lo[1]) / h)), j1 = Math.min(ny - 1, Math.floor((y + R - lo[1]) / h)), k0 = Math.max(0, Math.ceil((z - R - lo[2]) / h)), k1 = Math.min(nz - 1, Math.floor((z + R - lo[2]) / h));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const dy = lo[1] + j * h - y, dz = lo[2] + k * h - z, r2 = dy * dy + dz * dz; if (r2 > R * R) continue; let q = i0 + nx * (j + ny * k); for (let i = i0; i <= i1; i++, q++) { const dx = lo[0] + i * h - x, d = dx * dx + r2; if (d < best[q]) { best[q] = d; near[q] = v; } } } }
  // then the true distance to the triangles round that nearest point; points sharing a place (texture seams) count as one
  yield; const same = new Int32Array(n), key = new Map(); for (let v = 0; v < n; v++) { const k = Math.round(p[v * 3] * 8000) + ',' + Math.round(p[v * 3 + 1] * 8000) + ',' + Math.round(p[v * 3 + 2] * 8000); if (!key.has(k)) key.set(k, v); same[v] = key.get(k); }
  yield; const ring = Array.from({ length: n }, () => []); for (let t = 0; t < I.length; t += 3) for (let c = 0; c < 3; c++) ring[same[I[t + c]]].push(t);
  for (let q = 0, w = 0; q < F.length; q++) { const v = near[q]; if (v < 0) continue; if (!(++w % 9000)) yield; const x = lo[0] + (q % nx) * h, y = lo[1] + ((q / nx | 0) % ny) * h, z = lo[2] + (q / (nx * ny) | 0) * h; let m = 9, s = 1;
    for (const t of ring[same[v]]) { const A = I[t] * 3, B = I[t + 1] * 3, C = I[t + 2] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2], wx = x - p[A], wy = y - p[A + 1], wz = z - p[A + 2];
      const d1 = ux * wx + uy * wy + uz * wz, d2 = vx * wx + vy * wy + vz * wz, d00 = ux * ux + uy * uy + uz * uz, d01 = ux * vx + uy * vy + uz * vz, d11 = vx * vx + vy * vy + vz * vz, den = d00 * d11 - d01 * d01; let b1 = den > 1e-14 ? (d11 * d1 - d01 * d2) / den : 0, b2 = den > 1e-14 ? (d00 * d2 - d01 * d1) / den : 0;
      if (b1 < 0 || b2 < 0 || b1 + b2 > 1) { let bd = 9, r1 = 0, r2 = 0; const tr = (g1, g2) => { const ex = wx - g1 * ux - g2 * vx, ey = wy - g1 * uy - g2 * vy, ez = wz - g1 * uz - g2 * vz, d = ex * ex + ey * ey + ez * ez; if (d < bd) { bd = d; r1 = g1; r2 = g2; } }, cl = k => k < 0 ? 0 : k > 1 ? 1 : k; tr(cl(d1 / (d00 || 1)), 0); tr(0, cl(d2 / (d11 || 1))); const e2 = cl((d2 - d1 + d00 - d01) / ((d00 - 2 * d01 + d11) || 1)); tr(1 - e2, e2); b1 = r1; b2 = r2; }
      const ex = wx - b1 * ux - b2 * vx, ey = wy - b1 * uy - b2 * vy, ez = wz - b1 * uz - b2 * vz, d = ex * ex + ey * ey + ez * ez; if (d < m) { m = d; const b0 = 1 - b1 - b2; s = ex * (nr[A] * b0 + nr[B] * b1 + nr[C] * b2) + ey * (nr[A + 1] * b0 + nr[B + 1] * b1 + nr[C + 1] * b2) + ez * (nr[A + 2] * b0 + nr[B + 2] * b1 + nr[C + 2] * b2); } }
    best[q] = m; F[q] = (s < 0 ? -1 : 1) * Math.sqrt(m); }
  yield; const far = .0004, open = new Uint8Array(F.length), st = new Int32Array(F.length); let top = 0; const go = q => { if (!open[q] && best[q] > far) { open[q] = 1; st[top++] = q; } }; const J = Math.ceil((1.5 - lo[1]) / h); go(0); for (let j = J; j < ny; j++) go(j * nx); // flood in from outside. The neck is open at the top, so up there each layer floods flat and nothing leaks down inside
  while (top) { const q = st[--top], x = q % nx, y = (q / nx | 0) % ny, z = q / (nx * ny) | 0; if (x) go(q - 1); if (x < nx - 1) go(q + 1); if (y && y < J) go(q - nx); if (y < J - 1) go(q + nx); if (z) go(q - nx * ny); if (z < nz - 1) go(q + nx * ny); }
  for (let q = 0; q < F.length; q++) if (near[q] < 0) F[q] = open[q] ? .08 : -.05; else if (open[q]) F[q] = Math.abs(F[q]);
  yield; const soft = (A, N) => { let S = A; for (let r = 0; r < N; r++) for (const e of [1, nx, nx * ny]) { const T = new Float32Array(S); for (let q = e; q < S.length - e; q++) if (S[q] < .07) T[q] = (S[q - e] + 2 * S[q] + S[q + e]) / 4; S = T; } return S; };
  f.F = soft(F, 1); yield; f.S = soft(f.F, 2); yield; f.S = soft(f.S, 3); yield; // cloth lies on the muscle; plate only follows the big shapes
  f.near = near; f.p = p; f.crotch = .852; f.si = si; f.sw = sw;
  f.lim = new Uint8Array(n); f.of = [[], [], [], [], []]; for (let v = 0; v < n; v++) { const w = [0, 0, 0]; let side = 0; for (let q = 0; q < 4; q++) { const b = si[v * 4 + q], k = sw[v * 4 + q]; w[b >= 11 ? 1 : b >= 5 ? 2 : 0] += k; if (b >= 5) side += (b < 8 || b > 10 && b < 14 ? 1 : -1) * k; } const s = side > 0 ? 0 : 1; f.lim[v] = w[2] > .5 ? 3 + s : p[v * 3 + 1] < .87 ? 1 + s : 0; f.of[f.lim[v]].push(v); }
  return { body: part(body), hand: part(hand), field: f };
}

/* ---------- materials: detail is painted per pixel in bind-pose space ---------- */
const GLSL_NOISE = `
varying vec3 vB;
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.));}
`;
let ICE = { value: 0 }; // shared by everything one fighter wears: 1 is frozen solid
const ICED = `{float ic=uIce*smoothstep(.25,.75,uIce*1.3-.35*n3(vB*14.)+.1);float lum=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.4));float fr2=pow(1.-clamp(dot(normal,geometry.viewDir),0.,1.),2.);vec3 icc=vec3(.32,.62,.85)*(lum*1.6+.05)+vec3(.35,.75,1.)*fr2*.55+vec3(.7,.9,1.)*smoothstep(.06,.0,abs(n3(vB*19.)-.5))*.12;reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,icc,ic);reflectedLight.indirectDiffuse*=1.-.8*ic;}`;
function paint(mat, uni, head, color, rough, bump) {
  uni.uIce = ICE; head = 'uniform float uIce;' + head;
  mat.userData.u = uni;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_NOISE + head + '\nfloat gR=0.;float gB=1.;')
      .replace('#include <color_fragment>', 'float ao=vColor.r;\n' + color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;\n' + rough)
      .replace('#include <normal_fragment_maps>', bump).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float so=mix(.12,1.,smoothstep(.25,.8,ao));reflectedLight.directSpecular*=so;reflectedLight.indirectSpecular*=so;reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.6,ao));}\n' + ICED);
  };
  mat.customProgramCacheKey = () => head + color + rough + bump;
  return mat;
}
const col = c => ({ value: new THREE.Color(c) });
const BUMPUP = `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec3 R1=cross(py,normal),R2=cross(normal,px);float dt=dot(px,R1);vec3 gr=sign(dt)*(dFdx(gH)*R1+dFdy(gH)*R2);normal=normalize(abs(dt)*normal-gr);}`;
function skinMaterial(o, part, hurt) {
  const u = { uGlove: col(o.glove), uHair: col(o.hair), uTop: col(o.top || '#000'), uHurt: hurt, uFem: { value: o.fem ? 1 : 0 }, uBuzz: { value: o.buzz }, uBeard: { value: o.beard }, uTat: { value: o.tattoo || 0 }, uMix: { value: btex(o.id, 'mix') }, uSX: { value: SHX }, uTm: TIME, uG: { value: new THREE.Color(o.fleshGlow || '#000').multiplyScalar(o.fleshPower || 1.6) } };
  const head = 'uniform vec3 uGlove,uHair,uTop;uniform float uHurt,uFem,uBuzz,uBeard,uTat;uniform float uSX;uniform sampler2D uMix;vec3 gGl=vec3(0.);float gH=0.;' + fleshFn(o);
  const base = `
 float lo=n3(vB*9.),mid=n3(vB*46.);vec4 mx=texture2D(uMix,vUv);gH=mx.r;ao=smoothstep(.0,.92,mx.g);vec3 sk=diffuseColor.rgb*(.86+.2*lo+.08*mid);
 sk=mix(sk,sk*vec3(1.12,.8,.74),smoothstep(.5,.8,n3(vB*17.+4.))*.35);
 float cloth=0.;`;
  const body = base + `
 vec3 q=vec3(abs(vB.x),vB.yz);
 sk=mix(sk,sk*vec3(1.08,.72,.66),.4*(1.-smoothstep(.02,.05,length(q-vec3(.115,.515,.045)))));
 if(uFem<.5&&vB.z>.04){float nd=length(vec2(q.x-.092,q.y-1.362));sk=mix(sk,sk*vec3(.62,.42,.4),1.-smoothstep(.009,.0125,nd));}
 if(uFem>.5){float e=.004*n3(vB*300.);float t=step(1.2,vB.y+e)*step(vB.y,1.425+smoothstep(.055,.1,q.x)*step(q.x,.125)*.12)*step(q.x,.165);if(vB.z<0.)t=step(1.2,vB.y)*step(vB.y,1.36+step(q.x,.04)*.1)*step(q.x,.18);
  cloth=t;float hem=step(vB.y,1.222)*t;sk=mix(sk,uTop*(.8+.3*mid),t);sk=mix(sk,uTop*1.5,hem*.8);}
 float al=(abs(vB.x)-uSX)*.7071+(1.465-vB.y)*.7071;float an=(abs(vB.x)-uSX)*.7071-(1.465-vB.y)*.7071;
 ${o.flesh ? 'if(cloth<.5)flesh(sk,vB,gGl);' : ''}sk*=1.+clamp((gH-.5)*1.15,-.45,.2);sk=mix(sk,sk*vec3(1.1,.78,.72),clamp((.5-gH)*2.4,0.,.65));
 if(uTat>.5&&vB.x*uTat>.0&&uTat<2.5){float arm=smoothstep(.0,.02,al)*step(al,.33)*step(.2,abs(vB.x));
  float w=sin(al*95.+sin((vB.z*42.+an*22.))*2.2+n3(vB*30.)*1.4);float ink=smoothstep(.15,.4,w)*arm;ink=max(ink,smoothstep(.004,.002,abs(abs(al-.31)-.012)));sk=mix(sk,vec3(.035,.045,.05),ink*.82);}
 if(uTat>3.5&&uTat<4.5){float z1=abs(fract(al*13.+abs(fract(atan(vB.z,an)*1.6)-.5)*.9)-.5);float m=smoothstep(.1,.05,z1)*smoothstep(.0,.03,al)*step(al,.36)*step(.2,q.x)*step(.35,fract(al*4.3+.2));float r=length((q.xy-vec2(.082,1.378))*vec2(1.,1.2));m=max(m,step(q.x,.19)*step(.02,vB.z)*max(smoothstep(.004,.002,abs(r-.05)),smoothstep(.004,.002,abs(r-.064))*step(.4,fract(atan(q.y-1.378,q.x-.082)*2.55))));m=max(m,step(.03,vB.z)*step(q.x,.1)*smoothstep(.0035,.0015,abs(abs(fract((q.y-q.x*.6)*13.)-.5)-.2)/13.)*smoothstep(1.27,1.25,q.y));sk=mix(sk,vec3(.9,.5,.08),m*.85);gGl=vec3(1.05,.42,.04)*m;}
 if(uTat>4.5){float cr=abs(n3(vB*21.)-.5)*2.;float m=step(0.,vB.x)*max(step(.19,q.x)*smoothstep(-.03,.06,al),smoothstep(.02,.17,q.x)*smoothstep(1.22,1.4,q.y)*.9);float h=smoothstep(.13,.0,cr)*m;sk=mix(sk,vec3(.035,.022,.018),smoothstep(.45,.0,cr)*m*.8);gGl=vec3(1.9,.27,.02)*h*(.55+.7*n3(vB*9.));}
 if(uTat>1.5&&uTat<3.5){float r=length(vec2(q.x-.085,vB.y-1.39)*vec2(1.,1.15));float w=sin(r*170.+atan(vB.y-1.39,q.x-.085)*3.);float ink=smoothstep(.1,.45,w)*step(r,.082)*step(.03,vB.z);sk=mix(sk,vec3(.04,.045,.05),ink*.75);}
 float wrap=step(vB.y,.17)*step(.062,vB.y)*step(vB.z,.05);if(wrap>.5){cloth=1.;float ln=abs(fract((vB.y+vB.z*.22)*62.)-.5);sk=uGlove*(.55+.7*smoothstep(.02,.2,ln));}
 float br=smoothstep(.48,.75,n3(vB*20.+9.))*smoothstep(.13,.0,length(q-vec3(.1,1.2,.07)))+.8*smoothstep(.5,.8,n3(vB*26.))*smoothstep(.12,.02,length(q-vec3(.12,.66,.05)));
 sk=mix(sk,sk*vec3(.92,.42,.42),clamp(br*uHurt*1.5,0.,.85)*(1.-cloth));`;
  const hand = base + `
 ao=.42+.58*ao;
 float a=((abs(vB.x)-uSX-.3889)*.7071+(1.0761-vB.y)*.7071);float nn=-((abs(vB.x)-uSX-.3889)*.7071)+(1.0761-vB.y)*.7071;
 float g=step(a,.074+.02*step(nn,-.004)*step(a,.082));cloth=g;float seam=smoothstep(.0022,.0008,abs(a-.02))+smoothstep(.002,.0008,abs(a+.028));
 sk=mix(mix(sk,sk*vec3(1.1,.7,.65),.35),uGlove*(.75+.35*mid),g);sk=mix(sk,sk*.35,clamp(seam,0.,1.)*g);sk=mix(sk,vec3(.34,.31,.27),g*step(a,-.0)*step(-.026,a)*.9);${o.flesh ? 'if(g<.5)flesh(sk,vB,gGl);' : ''}`;
  const color = (part === 'hand' ? hand : body) + `
 diffuseColor.rgb=sk*mix(vec3(ao*ao*.75+.25,ao*.9+.1,ao*.92+.08)*mix(vec3(.62,.36,.3),vec3(1.),ao),vec3(.35+.65*ao),cloth);gR=cloth;`;
  const rough = `float sw=n3(vB*70.);roughnessFactor=mix(.43-.17*smoothstep(.42,.8,sw)+.14*(1.-ao),.72,gR);`;
  const bump = `#include <normal_fragment_maps>
{float fd=1.-smoothstep(.0015,.006,fwidth(vB.x)+fwidth(vB.y)+fwidth(vB.z));vec3 bq=vB*310.;normal=normalize(normal+(vec3(n3(bq),n3(bq+31.),n3(bq+57.))-.5)*mix(.16,.34,gR)*fd);}`;
  const m = paint(new THREE.MeshStandardMaterial({ color: o.skin, roughness: .5, vertexColors: true, envMapIntensity: .95, normalMap: btex(o.id, 'nrm'), normalScale: new THREE.Vector2(1.15, 1.15) }), u, head, color, rough, bump);
  // warm light bleeding through skin at the shadow edge
  const obc = m.onBeforeCompile; m.onBeforeCompile = s => {
    obc(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGl;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 {float fr=pow(1.-clamp(dot(normal,geometry.viewDir),0.,1.),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.16,.08)*(.12+.5*fr)*(1.-gR);}`);
  };
  return m;
}
function clothMaterial(o) {
  const u = { uA: col(o.trim) };
  return paint(new THREE.MeshStandardMaterial({ color: o.shorts, roughness: .62, vertexColors: true, side: THREE.DoubleSide }), u, 'uniform vec3 uA;', `
 vec3 c=diffuseColor.rgb*(.84+.25*n3(vB*vec3(30.,9.,30.)));float x=abs(vB.x);
 float band=step(1.012,vB.y);c=mix(c,uA,band);float st=step(.14,x)*smoothstep(.019,.016,abs(vB.z));c=mix(c,uA,st*(1.-band));
 c=mix(c,uA,step(vB.y,.672));diffuseColor.rgb=c*(.3+.7*ao);gR=band;`, 'roughnessFactor=mix(.6,.42,gR);',
    `{float e=.004;vec3 w=vB*vec3(24.,7.,24.);float a=n3(w);normal=normalize(normal+vec3(n3(w+vec3(.6,0.,0.))-a,(n3(w+vec3(0.,.5,0.))-a)*.5,n3(w+vec3(0.,0.,.6))-a)*1.1*(1.-gR)+(vec3(n3(vB*420.),n3(vB*420.+9.),.5)-.5)*.12);}`);
}
function hairMaterial(o) {
  return paint(new THREE.MeshStandardMaterial({ color: o.hair, roughness: .5, vertexColors: true }), {}, '', `
 float st=n3(vec3(vB.x*330.,vB.y*50.,vB.z*70.));diffuseColor.rgb*=(.45+1.1*st)*(.35+.65*ao);gB=st;`, 'roughnessFactor=.42+.3*gB;',
    `normal=normalize(normal+vec3(gB-.5,0.,(n3(vec3(vB.x*330.,vB.y*50.,vB.z*70.)+7.)-.5)*.6)*.9);`);
}

const bodyTex = {}; function btex(id, k) { id = SRC[id] || id; const n = id + k; if (bodyTex[n]) return bodyTex[n]; const t = new THREE.TextureLoader().load(BODIES[id][k]); t.flipY = true; t.anisotropy = 4; return bodyTex[n] = t; }

/* ---------- a real scanned-quality head on the sculpted body ---------- */
const unpack = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
const HEAD_AT = [0, .036, -.01]; // moves the imported head onto this skeleton
function realPart(id, name, field) {
  const e = HEADS[id].geo[name]; if (!e) return null; const p = Float32Array.from(unpack(e.p, Int16Array), v => v / 16000), u = Float32Array.from(unpack(e.u, Uint16Array), v => v / 65535), n = new Float32Array(p.length); let I = Array.from(unpack(e.i, Uint16Array));
  if (e.n) unpack(e.n, Int8Array).forEach((v, i) => n[i] = v / 127);
  const SI = [], SW = [], C = new Float32Array(p.length).fill(1), h = .012;
  for (let i = 0; i < p.length; i += 3) {
    for (let j = 0; j < 3; j++) p[i + j] = p[i + j] * (j ? .985 : .95) + HEAD_AT[j] + (j === 1 ? .025 : 0);
    if (field) { // mould the neck onto the body so the two surfaces meet
      let w = Math.min(Math.max((1.59 - p[i + 1]) / .05, 0), 1); w = w * w * (3 - 2 * w);
      for (let k = 0; k < 4 && w > 0; k++) {
        const x = p[i], y = p[i + 1], z = p[i + 2]; let a = field.at(x + h, y, z) - field.at(x - h, y, z), b = field.at(x, y + h, z) - field.at(x, y - h, z), c = field.at(x, y, z + h) - field.at(x, y, z - h); const l = Math.hypot(a, b, c) || 1, d = Math.min(field.at(x, y, z) - .0012 * Math.min(Math.max((y - 1.503) / .03, -.4), 1), .02) * w * .8; a /= l; b /= l; c /= l;
        p[i] -= a * d; p[i + 1] -= b * d; p[i + 2] -= c * d; if (k === 3) { n[i] += (a - n[i]) * w; n[i + 1] += (b - n[i + 1]) * w; n[i + 2] += (c - n[i + 2]) * w; const [x, y, z] = [p[i], p[i + 1], p[i + 2]], o1 = Math.min(Math.max(field.at(x + a * .024, y + b * .024, z + c * .024) / .024, 0), 1), o2 = Math.min(Math.max(field.at(x + a * .009, y + b * .009, z + c * .009) / .009, 0), 1); C[i] = C[i + 1] = C[i + 2] = 1 + (Math.pow(o1, .9) * (.45 + .55 * o2) - 1) * w; }
      }
      weights(p[i], p[i + 1], p[i + 2], SI, SW);
    } else { if (!e.n) { let a = p[i], b = p[i + 1] - 1.72, c = p[i + 2] + .01; const l = Math.hypot(a, b, c); n[i] = a / l; n[i + 1] = b / l; n[i + 2] = c / l; } SI.push(4, 0, 0, 0); SW.push(1, 0, 0, 0); }
  }
  if (field) { const J = []; for (let i = 0; i < I.length; i += 3) if (Math.min(p[I[i] * 3 + 1], p[I[i + 1] * 3 + 1], p[I[i + 2] * 3 + 1]) > 1.497) J.push(I[i], I[i + 1], I[i + 2]); I = J; }
  const g = new THREE.BufferGeometry(), at = (k, a, s, T = THREE.Float32BufferAttribute) => g.setAttribute(k, new T(a, s)); at('position', p, 3); at('normal', n, 3); at('uv', u, 2); at('color', C, 3); at('skinIndex', SI, 4, THREE.Uint16BufferAttribute); at('skinWeight', SW, 4); g.setIndex(I); return g;
}
const realTex = {}; function rtex(id, k, srgb) { id = SRC[id] || id; const n = id + k; if (realTex[n]) return realTex[n]; const t = new THREE.TextureLoader().load(HEADS[id].tex[k]); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return realTex[n] = t; }
function realHeadMaterial(o, hurt) {
  const m = new THREE.MeshStandardMaterial({ map: rtex(o.id, 'map', 1), normalMap: rtex(o.id, 'nrm'), roughnessMap: rtex(o.id, 'rgh'), roughness: 1, vertexColors: true, normalScale: new THREE.Vector2(1.1, -1.1), envMapIntensity: .85 }), key = 'real4' + (o.flesh || ''); const u = { uTm: TIME, uG: { value: new THREE.Color(o.fleshGlow || '#000').multiplyScalar(o.fleshPower || 1.6) }, uDye: { value: o.dye || (o.flesh ? .75 : 0) }, uHurt: hurt, uSkin: col(o.skin), uHair: col(o.hair), uCap: { value: o.cap ?? .88 }, uBrow: { value: HEADS[SRC[o.id] || o.id].brow ? 0 : 1 }, uPaint: { value: o.paint || 0 }, uIce: ICE };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_NOISE + 'uniform float uIce;uniform float uHurt,uCap,uPaint,uBrow;uniform vec3 uSkin,uHair;uniform float uDye;float hcap=0.,hot=0.;vec3 gGl=vec3(0.);' + fleshFn(o)).replace('#include <map_fragment>', `#include <map_fragment>
 float lo=n3(vB*9.),y=vB.y,z=vB.z,fine=n3(vB*380.);vec3 sk=diffuseColor.rgb;float nk=smoothstep(1.575,1.52,y);
sk=mix(sk,uSkin*clamp(dot(sk,vec3(.9,1.5,1.2)),.12,1.7),uDye);${o.flesh ? 'flesh(sk,vB,gGl);' : ''}
 vec3 bs=uSkin*(.86+.2*lo+.08*n3(vB*46.));bs=mix(bs,bs*vec3(1.12,.8,.74),smoothstep(.5,.8,n3(vB*17.+4.))*.35);${o.flesh ? 'flesh(bs,vB,gGl);' : ''}sk=mix(sk,bs,nk);if(y<1.503+.022*n3(vB*160.))discard;
 float x=abs(vB.x),hl=mix(1.69,1.806,smoothstep(-.04,.075,z));hl=mix(hl,1.735,smoothstep(.055,.066,x)*step(z,.05));hcap=smoothstep(hl-.012,hl+.014,y+.008*fine);hcap*=uCap;sk=mix(sk,uHair*(.6+.7*fine),hcap);
 float th=n3(vec3(vB.x*900.+y*500.,y*260.,1.));float bw=min(sg(vec2(x,y),vec2(.0145,1.7395),vec2(.037,1.7475)),sg(vec2(x,y),vec2(.037,1.7475),vec2(.059,1.7405)));float bt=mix(.0062,.0024,smoothstep(.02,.06,x));sk=mix(sk,uHair*.8,.8*uBrow*step(.06,z)*smoothstep(bt,bt*.35,bw+.0028*th));
 if(uPaint>.5){float wp=0.;vec3 pc=vec3(.75,.7,.6);float gr=n3(vB*150.);if(uPaint>5.5){wp=smoothstep(.0,.004,.0115-abs(y-1.7335-.004*sin(vB.x*90.)))*step(x,.08)+(1.-smoothstep(.0025,.0045,abs(vB.x+.036)))*step(1.655,y)*step(y,1.785)+(1.-smoothstep(.002,.004,abs(vB.x+.047)))*step(1.665,y)*step(y,1.77);pc=vec3(.03,.16,.3);}else if(uPaint>4.5){wp=smoothstep(.02,.011,length(vec2((x-.034)*.6,y-1.731)));pc=vec3(.025,.012,.012);}else if(uPaint<1.5){wp=smoothstep(.0125,.009,abs(y-1.7345))*step(x,.075);pc=vec3(.2,.012,.01);}else if(uPaint<2.5){wp=(1.-smoothstep(.0028,.004,abs(x-.047+(y-1.7)*.25)))*step(y,1.71)*step(1.665,y)+(1.-smoothstep(.0028,.004,abs(x-.058+(y-1.7)*.25)))*step(y,1.708)*step(1.675,y)+(1.-smoothstep(.004,.005,x))*step(1.752,y)*step(y,1.795);pc=vec3(.82,.55,.12);}else if(uPaint<3.5){wp=step(1.7345-.0,y+.006*sin(vB.x*160.))*step(y,1.7485)*step(x,.07)*.0+smoothstep(.018,.012,length(vec2((x-.033)*.62,y-1.733)));wp+=(1.-smoothstep(.003,.0045,abs(vB.x-.036)))*step(1.665,y)*step(y,1.73);pc=vec3(.02);}else{wp=0.;pc=vec3(.03,.02,.015);float cr=abs(n3(vB*38.)-.5)*2.;hot=smoothstep(.1,.0,cr)*smoothstep(.45,.7,n3(vB*13.+3.));}sk=mix(sk,pc,clamp(wp,0.,1.)*step(.03,z)*(.62+.35*step(.35,gr)));}
 float br=smoothstep(.03,.008,length(vec2(vB.x-.04,y-1.69)))*1.1+smoothstep(.028,.006,length(vec2(vB.x+.045,y-1.675)))*.8+smoothstep(.02,.004,length(vec2(vB.x+.02,y-1.635)))*.7;br*=step(.04,z);
 sk=mix(sk,sk*vec3(.78,.34,.4),clamp(br*uHurt*(.6+.7*lo),0.,.85));
 float ct=smoothstep(.0035,.0012,sg(vB.xy,vec2(.032,1.745),vec2(.05,1.738))+.001*fine)*step(.05,z);float rn=smoothstep(.0035,.001,abs(vB.x-.052-.004*sin(y*190.)))*step(1.65,y)*step(y,1.741)*step(.03,z);float nb=smoothstep(.0035,.001,abs(vB.x-.008))*step(1.648,y)*step(y,1.664)*step(.09,z);
 sk=mix(sk,vec3(.24,.008,.01),.9*clamp(ct*smoothstep(.35,.45,uHurt)+rn*smoothstep(.55,.7,uHurt)+nb*smoothstep(.45,.6,uHurt),0.,1.));float ao=vColor.r;diffuseColor.rgb=sk*vec3(ao*ao*.75+.25,ao*.9+.1,ao*.92+.08)*mix(vec3(.62,.36,.3),vec3(1.),ao);`).replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(2.4,.5,.06)*hot+gGl;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor,.3,.8)-.1*smoothstep(.45,.8,n3(vB*70.)),.46,nk);roughnessFactor=mix(roughnessFactor,.95,hcap);')
      .replace('#include <normal_fragment_maps>', 'vec3 n0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,n0,nk));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 reflectedLight.directSpecular*=1.-.8*hcap;reflectedLight.indirectSpecular*=1.-.7*hcap;
 {float fr=pow(1.-clamp(dot(normal,geometry.viewDir),0.,1.),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.16,.08)*(.12+.5*fr);}
` + ICED);
  }; m.customProgramCacheKey = () => key; return m;
}

/* ---------- assemble ---------- */
const geoCache = {};
const baseCache = {}; // the bare fighter is built once; every outfit is cut from it
function* baseSteps(id) {
  id = SRC[id] || id; if (baseCache[id]) return baseCache[id]; const g = {}, bp = yield* bodySteps(id), f = bp.field; g.field = f; g.body = bp.body; g.hand = bp.hand;
  for (const [k, n, w] of [['realHead', 'head', f], ['eyes', 'eyes'], ['cards', 'hair'], ['beard', 'beard']]) { yield; fitTo(id); SKIN = f; g[k] = realPart(id, n, w); SKIN = null; } return baseCache[id] ||= g;
}
const artPre = {}, base = id => { const g = finish(baseSteps(id)); return g; };
function* geoSteps(id) { yield* baseSteps(id); yield; if (ARTWEAR[id] && !geoCache[id] && !artPre[id]) artPre[id] = artGeo(ART[id].wear); }
const cutFrom = g => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); return n; }, wearOf = o => o.look ? kitted(o, o.look.wear(o)) : OUTFIT[o.id](o);
// an unlockable outfit wears the boots, gauntlets and belt modelled in Blender for its fighter, dyed to match, in place of the plain ones
const KITMAT = { leather: 1, metal: 1, iron: 1, gold: 1, lacquer: 1, cloth: 1, chrome: 1 };
function kitted(o, w) {
  const cats = ART[o.id]?.wear.cats; if (!cats || w.art) return w; const kits = [], fit = w.fit.filter(g => {
    if (!g.kit || !cats[g.kit] || ARTWEAR[o.id].own?.includes(g.kit) || !KITMAT[g.mat] || g.glow || g.keep) return true; const metal = g.mat !== 'leather' && g.mat !== 'cloth', c = new THREE.Color(g.col), dark = c.clone().multiplyScalar(.45);
    if (!kits.some(k => k.cat === g.kit)) kits.push({ cat: g.kit, tint: { lo: metal ? '#' + dark.getHexString() : g.col, me: metal ? g.col : g.trim || '#9a948a', dull: 0 } }); return false; });
  if (w.hair && cats.hair) kits.push({ cat: 'hair', tint: w.hair === 1 ? null : { lo: w.hair, me: w.hair, mix: .9 } }); return { ...w, fit, kits };
}
function buildGeos(o) {
  const key = o.id + (o.look ? ':' + o.look.id : ''); if (geoCache[key]) { const g = geoCache[key]; delete geoCache[key]; return geoCache[key] = g; }
  const b = base(o.id); fitTo(o.id); const f = b.field, g = { ...b, body: cutFrom(b.body) }; delete g.field; SKIN = f;
  { const old = Object.keys(geoCache); if (old.length > 11) { const q = geoCache[old[0]]; q.wear.forEach(w => w.dispose()); q.art?.dispose(); q.kits?.forEach(k => k.dispose()); delete geoCache[old[0]]; } } // keep the last few outfits ready, let the rest go
  FACE = g.realHead; const wear = wearOf(o); if (wear.art) { g.art = !o.look && artPre[wear.art] || artGeo(ART[wear.art].wear); if (!o.look) delete artPre[wear.art]; artCut(wear.art, g); } g.wear = wear.fit.map(w => w.rig ? rigGeo(w) : w.face ? faceGeo(g.realHead, w) : w.make ? shapeGeo(w, f) : shellGeo(f, w)); hideUnder(g.body, wear.fit.filter(w => !w.face && !w.rig)); bury(g.wear, wear.fit);
  if (wear.kits?.length) g.kits = wear.kits.map(k => artGeo(ART[o.id].wear, [k.cat]));
  if (wear.band) g.band = bandGeo([g.realHead, g.cards], wear.band);
  SKIN = null;
  return geoCache[key] = g;
}
function bandGeo(src, b) { // a cloth strip wrapped round the widest point of the head and hair
  const N = 48, R = new Float32Array(N).fill(.06); for (const g of src) if (g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (Math.abs(y - b.y) > .02) continue; const x = p.getX(i), z = p.getZ(i) - .01, k = Math.round(Math.atan2(x, z) / 6.2832 * N + N) % N; R[k] = Math.max(R[k], Math.min(Math.hypot(x, z), .125)); } }
  let Q = R; for (let k = 0; k < 3; k++) Q = Q.map((_, i) => Math.max(R[i] * .985, (Q[(i + N - 1) % N] + Q[i] * 2 + Q[(i + 1) % N]) / 4));
  const P = [], I = [], prof = [[-.5, .0], [-.42, .0045], [0, .006], [.42, .0045], [.5, .0]]; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, r = Q[i % N] + .001; for (const [v, t] of prof) P.push(Math.sin(a) * (r + t), b.y + v * b.h - .012 * Math.cos(a) * -1, Math.cos(a) * (r + t) + .01); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.translate(-JOINT.head.x, -JOINT.head.y, -JOINT.head.z); g.computeVertexNormals(); return g;
}
function shiftCol(c, a) { if (!a) return c; const k = new THREE.Color(c), h = {}; k.getHSL(h, THREE.SRGBColorSpace); if (a === 1) k.setHSL((h.h + .55) % 1, h.s * .9, h.l, THREE.SRGBColorSpace); else if (a === 2) k.setHSL(h.h, h.s * .12, Math.min(.9, h.l * (h.l < .3 ? .5 : 1.35)), THREE.SRGBColorSpace); else if (a === 3) k.setHSL(.12, .72, Math.min(.62, h.l * .7 + .16), THREE.SRGBColorSpace); else { const [H, S, L, P] = [[.995, .82, .72, .02], [.56, .5, 1.15, .14], [.31, .75, .8, .05], [.76, .62, .62, .03]][a - 4]; k.setHSL(H, h.s < .08 && h.l > .55 ? .12 : S, Math.min(.82, h.l * L + P), THREE.SRGBColorSpace); } return '#' + k.getHexString(THREE.SRGBColorSpace); }
function buildBody(o) {
  fitTo(o.id); ICE = { value: 0 }; LAG = { value: V(0, 0, 0) };
  const g = buildGeos(o), group = new THREE.Group(), hurt = { value: 0 }, alt = o.look ? 0 : o.altCol || 0, wear = wearOf(o);
  const bones = BONES.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(boneBind[i]); group.add(b); return b; });
  const skel = new THREE.Skeleton(bones, boneBind.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  const add = (geo, mat, sh = true) => { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = sh; m.receiveShadow = true; group.add(m); m.bind(skel, new THREE.Matrix4()); return m; };
  add(g.body, skinMaterial(o, 'body', hurt)); if (!wear.headless) add(g.realHead, realHeadMaterial(o, hurt));
  const eye = new THREE.MeshStandardMaterial({ map: rtex(o.id, 'eye', 1), roughness: .1, envMapIntensity: 1.1 }); if (o.eyeGlow) { eye.emissive.set(o.eyeGlow); eye.emissiveIntensity = 1.6; } else if (o.iris) { eye.onBeforeCompile = s => { s.uniforms.uIris = { value: new THREE.Color(o.iris) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uIris;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float m=max(c.r,max(c.g,c.b)),q=smoothstep(.35,.7,(m-min(c.r,min(c.g,c.b)))/(m+.001));diffuseColor.rgb=mix(c,uIris*clamp(m*2.6,.1,1.5),q);gIr=q;}').replace('void main() {', 'float gIr=0.;\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*gIr*.55;'); }; eye.customProgramCacheKey = () => 'iris'; } if (!wear.headless && !wear.blind) add(g.eyes, eye, false);
  const bald = wear.bald;
  const strands = (geo, k) => {
    const m = new THREE.MeshStandardMaterial({ color: k === 'beard' && o.beardCol || o.hair, alphaMap: rtex(o.id, k), alphaTest: .03, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .62, envMapIntensity: .3 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat gS=0.;' + GLSL_NOISE).replace('#include <color_fragment>', 'gS=n3(vec3(vUv*vec2(620.,14.),1.))*.6+n3(vec3(vUv*vec2(190.,9.),4.))*.4;float sd=texture2D(alphaMap,vUv).g;float hL=smoothstep(.12,.55,dot(diffuse,vec3(.333)));diffuseColor.rgb*=mix((.12+1.5*gS*gS)*(.45+.6*sd)*(.6+.4*smoothstep(1.62,1.8,vB.y)),(.62+.95*gS*gS)*(.7+.45*sd)*(.78+.25*smoothstep(1.55,1.8,vB.y)),hL);').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3(gS-.5,(n3(vec3(vUv*vec2(620.,14.),7.))-.5)*.4,0.)*1.5);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.8+.2*(1.-gS);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=.22;reflectedLight.indirectSpecular*=.3;reflectedLight.directDiffuse*=mix(.75,1.1,smoothstep(.12,.55,dot(diffuse,vec3(.333))));').replace('#include <output_fragment>', '#include <output_fragment>\n{float al=texture2D(alphaMap,vUv).g,w=max(fwidth(al),.02);gl_FragColor.a=clamp((al-'+(k==='beard'?'.16':'.09')+'+(gS-.5)*.16)/w+.5,0.,1.);}'); }; m.customProgramCacheKey = () => 'strand2' + k; m.defines = { ...m.defines };
    return add(geo, m, k === 'hair');
  }; if (g.cards && !bald) strands(g.cards, 'hair'); if (g.beard && !wear.shaved) strands(g.beard, 'beard');
  const hm = skinMaterial(o, 'hand', hurt); add(g.hand, hm);
  wear.fit.forEach((w, i) => add(g.wear[i], fabric({ ...w, col: shiftCol(w.col, alt), trim: w.trim && shiftCol(w.trim, alt) }), !w.noShadow && (w.rig || g.wear[i].index.count > 12000)));
  if (g.art) add(g.art, artMat(wear.art, alt, wear.artTint)); g.kits?.forEach((k, i) => add(k, artMat(o.id, alt, wear.kits[i].tint)));
  if (g.band) { const m = new THREE.Mesh(g.band, new THREE.MeshStandardMaterial({ color: shiftCol(wear.band.col, alt), roughness: .85, side: THREE.DoubleSide })); m.castShadow = true; bones[4].add(m); }
  const cloth = (wear.cloth || []).map(d => new Cloth({ ...d, skin: !!o.look, col: shiftCol(d.col, alt), trim: d.trim && shiftCol(d.trim, alt) }, bones));
  bones.sh = { L: JOINT.shoulder(1).sub(JOINT.chest), R: JOINT.shoulder(-1).sub(JOINT.chest) }; bones.wide = Math.max(1, SHX / .185);
  let hot = null; group.traverse(m => hot ||= wear.artTint && m.material?.userData.hot); return { group, bones, hurt, cloth, ice: ICE, lag: LAG, hot };
}
