// The outfit workshop: crisp parts (wings, tails, hats, crystals, chains), living materials and weapon finishes.
// Parts are drawn in bind-pose space and ride on one bone each. Fighters are seen from the side, so crests, tails and wings sweep back and up.
const TIME = { value: 0 }; let LAG = { value: V(0, 0, 0) }; // LAG: how hard this fighter is moving, so loose parts trail behind
const PI = Math.PI, M4 = () => new THREE.Matrix4(), EUL = (x = 0, y = 0, z = 0) => new THREE.Euler(x, y, z);
const put = (g, at = [0, 0, 0], r = [0, 0, 0], s = 1) => { g.applyMatrix4(M4().compose(V(...at), new THREE.Quaternion().setFromEuler(EUL(...r)), Array.isArray(s) ? V(...s) : V(s, s, s))); return g; };
const tint = (g, e) => { const p = g.attributes.position, c = new Float32Array(p.count * 3).fill(1); for (let i = 0; i < p.count; i++) { c[i * 3 + 1] = typeof e === 'function' ? e(p.getX(i), p.getY(i), p.getZ(i)) : e; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; // green below about .2 turns to the trim colour
const spline = (pts, u) => { const k = mn(pts.length - 2, Math.max(0, u * (pts.length - 1) | 0)), t = u * (pts.length - 1) - k, a = pts[mx(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[mn(pts.length - 1, k + 2)]; return [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); };
// a tapering tube through points. rad: number pair or function of 0..1; e: trim mask along its length; flat squashes it
function tube(pts, rad, { n = 9, seg = 16, e = 1, flat = 1, sway = 0 } = {}) {
  const R = typeof rad === 'function' ? rad : u => rad[0] + (rad[1] - rad[0]) * u, P = [], C = [], I = []; let N = null;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, c = V(...spline(pts, u)), T = V(...spline(pts, mn(1, u + .01))).sub(V(...spline(pts, mx(0, u - .01)))).normalize(); if (!N) N = V(abs(T.x) < .9 ? 1 : 0, abs(T.x) < .9 ? 0 : 1, 0); N.addScaledVector(T, -N.dot(T)).normalize(); const B = V().crossVectors(T, N), r = R(u);
    for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, x = Math.cos(a) * r, y = sin(a) * r * flat; P.push(c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y); C.push(1, typeof e === 'function' ? e(u) : e, sway * u); if (i < seg) { const p = i * n + k, q = i * n + (k + 1) % n; I.push(p, q, p + n, q, q + n, p + n); } }
  }
  const a = P.length / 3, s = spline(pts, 0), f = spline(pts, 1); P.push(...s, ...f); C.push(1, 1, 0, 1, typeof e === 'function' ? e(1) : e, sway); for (let k = 0; k < n; k++) { I.push(a, (k + 1) % n, k); const q = seg * n; I.push(a + 1, q + k, q + (k + 1) % n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const spike = (a, b, r, n = 7, tip = .04) => { const A = V(...a), d = V(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r * tip, r, l, n, 1); g.translate(0, l / 2, 0); g.applyMatrix4(M4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g; };
const gem = (a, b, r, n = 6) => { const A = V(...a), d = V(...b).sub(A), l = d.length(), g = new THREE.LatheGeometry([[.0, 0], [r * .7, 0], [r, l * .3], [r * .8, l * .72], [0, l]].map(p => new THREE.Vector2(...p)), n); g.applyMatrix4(M4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g; };
const lathe = (pr, at, r = [0, 0, 0], s = 1, n = 30) => put(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(mx(p[0], 1e-4), p[1])), n), at, r, s);
const ring = (R, t, at, r = [PI / 2, 0, 0], s = 1, arc = 2 * PI) => put(new THREE.TorusGeometry(R, t, 8, 36, arc), at, r, s);
const ball = (at, r, n = 14) => put(new THREE.SphereGeometry(1, n, n * .7 | 0), at, [0, 0, 0], Array.isArray(r) ? r : [r, r, r]);
const box = (at, s, r = [0, 0, 0]) => put(new THREE.BoxGeometry(...s), at, r);
const drum = (at, R, h, r = [0, 0, 0], n = 18, R2 = R) => put(new THREE.CylinderGeometry(R2, R, h, n), at, r);
const plate = (o, th, at, r = [0, 0, 0], s = 1, bev = .004) => { const S = new THREE.Shape(); o.forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(S, { depth: th, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -th / 2); return put(g, at, r, s); };
// one feather or leaf from a to b, broad side facing nrm, curved by bow
function leaf(a, b, w, nrm = [1, 0, 0], bow = .06, { seg = 7, tipE = .1, shape = u => Math.pow(sin(PI * mn(1, u * .86 + .13)), .7), sway = 0 } = {}) {
  const A = V(...a), d = V(...b).sub(A), L = d.length(), T = d.clone().normalize(), N = V(...nrm); N.addScaledVector(T, -N.dot(T)).normalize(); const S = V().crossVectors(T, N), P = [], C = [], I = [];
  for (let i = 0; i <= seg; i++) { const u = i / seg, c = A.clone().addScaledVector(d, u).addScaledVector(N, sin(u * PI) * bow * L), ww = w * (i === seg ? .04 : shape(u)); for (const k of [-1, 0, 1]) { const p = c.clone().addScaledVector(S, k * ww).addScaledVector(N, k ? -ww * .25 : 0); P.push(p.x, p.y, p.z); C.push(k ? .62 : 1, u > .8 ? tipE : 1, sway * u); } if (i < seg) for (const k of [0, 1]) { const q = i * 3 + k; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// a pair of folded wings: three rows of feathers off a curved arm
function wings({ len = .62, up = .55, back = .75, out = .32, w = .036, n = 11, root = [.07, 1.42, -.13], sway = .5 } = {}) {
  const L = []; both(s => { const arm = [[s * root[0], root[1], root[2]], [s * (root[0] + out * .35), root[1] + up * .42, root[2] - back * .16], [s * (root[0] + out * .75), root[1] + up * .62, root[2] - back * .36], [s * (root[0] + out), root[1] + up * .5, root[2] - back * .56]];
    L.push(tube(arm, [.026, .008], { sway: sway * .3 })); for (const [row, k, off, cnt] of [[0, 1, 0, n], [1, .62, .014, n], [2, .36, .026, n + 1]]) for (let i = 0; i < cnt; i++) { const u = (i + .5) / cnt, a = spline(arm, u), t = u * 1.15 - .15, dir = V(s * (.1 + .3 * u), -.95 + 1.0 * t * t, -.28 - .72 * u).normalize().multiplyScalar(len * k * (.62 + .5 * sin(u * 2.3))); const A = [a[0] + s * off, a[1], a[2]]; L.push(leaf(A, [A[0] + dir.x, A[1] + dir.y, A[2] + dir.z], w * (1 - row * .12), [s, 0, -.2], .05, { sway: sway * (.25 + .75 * u), tipE: row ? .5 : .1 })); } }); return L;
}
function fuse(list, flat, bone, sway) { // many parts, one draw
  const P = [], N = [], C = [], SI = [], SW = [];
  for (let g of [list].flat(6)) { if (!g.attributes.color) tint(g, 1), g.noSway = 1; const b = g.bone ?? bone, own = !g.noSway; if (g.index) g = g.toNonIndexed(); if (flat) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.getX(i), c.getY(i), own ? c.getZ(i) : 0); SI.push(b, 0, 0, 0); SW.push(1, 0, 0, 0); } }
  const g = new THREE.BufferGeometry(), at = (k, a, q, T = THREE.Float32BufferAttribute) => g.setAttribute(k, new T(a, q)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('skinIndex', SI, 4, THREE.Uint16BufferAttribute); at('skinWeight', SW, 4); g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); return g;
}
const rig = (bone, mat, col, make, x = {}) => ({ rig: 1, bone, mat, col, make, lo: [0, 0, 0], hi: [0, 0, 0], ...x }), on = (b, ...g) => { g.flat(3).forEach(q => q.bone = b); return g; };
const rigGeo = w => fuse(w.make(), w.flat, w.bone);
const SH = s => { const q = JOINT.shoulder(s); return [q.x, q.y, q.z]; }, armAt = (s, a, c = 0, z = 0) => [s * (SHX + (a + c) * A45), 1.465 - (a - c) * A45, -.015 + z], sBone = (s, a) => (s > 0 ? 5 : 8) + (a > .55 ? 2 : a > .29 ? 1 : 0);
const shell = (k, mat, col, r, t, x = {}) => ({ ...bx(k), mat, col, r, t, ...x }), aroundXZ = (x, z) => Math.atan2(z, x);
const suit = (mat, col, x = {}) => ({ lo: [-.4, .08, -.24], hi: [.4, 1.56, .24], mat, col, hide: 1, r: RG.or(RG.y(.1, 1.1), RG.torso(1.05, x.neck || 1.5, .05)), t: x.t || (() => .007), ...x });
const sleeves = (mat, col, a = .02, b = .5, x = {}) => shell('arms', mat, col, RG.arm(a, b, x.side || 0), x.t || .009, { hide: 1, ...x });
// cloth hung from an arc round the body. a: angles from the front, in turns (0 front, .5 back)
const hang = (y, a0, a1, n, len, col, x = {}) => ({ bone: x.bone ?? 0, at: Array.from({ length: n }, (_, i) => { const a = (a0 + (a1 - a0) * i / (n - 1)) * 2 * PI; return [sin(a) * (x.rx || .155), y, Math.cos(a) * (x.rz || .14) + (x.dz || 0)]; }), len, rows: x.rows || Math.round(len * 14), col, w: 1.15, ...x });
const cape = (len, col, x = {}) => ({ bone: 2, cape: 1, at: [[.2, 1.47, -.07], [.11, 1.485, -.125], [0, 1.485, -.142], [-.11, 1.485, -.125], [-.2, 1.47, -.07]].map(([X, y, z]) => [X, y, z - (x.back || .02)]), len, rows: Math.round(len * 12), col, w: 1.35, ...x });
const domeOf = (mat, col, x = {}) => piece(...HD, x.h || .0076, 4, mat, col, f => { f.add(ell(x.c || [0, 1.742, -.006], x.s || [.1, .142, .124]), .01); x.more?.(f); if (x.cut) f.clip(x.cut); }, x);
const openFace = (w = .058, top = 1.775, bot = 1.6) => (x, y, z) => z < .02 ? -9 : mn(w - abs(x), top - y, y - bot); // clip: keeps everything but the face
const face = (mat, col, x = {}) => veil(mat, col, x.r || ((X, y, z) => mx(y - (x.top || 1.812), (x.bot || 1.592) - y, -.012 - z + mx(0, 1.632 - y) * 1.4)), x.t || .008, x);

/* ---------- what a skin can be made of ---------- */
const FLESH = {
  stone: 'float ck=abs(n3(p*17.)-.5)*2.,c2=abs(n3(p*41.+9.)-.5)*2.;sk=mix(vec3(.3,.29,.27),vec3(.46,.44,.4),n3(p*8.))*(.7+.5*n3(p*130.));sk*=smoothstep(.0,.11,ck)*.8+.2;sk*=smoothstep(.0,.05,c2)*.35+.65;sk=mix(sk,vec3(.12,.2,.05)*(.6+.8*n3(p*220.)),smoothstep(.55,.72,n3(p*6.+3.)));gl=uG*smoothstep(.07,.0,ck)*smoothstep(.45,.65,n3(p*5.+1.))*1.6;',
  bark: 'float v=n3(vec3(p.x*46.,p.y*7.+n3(p*14.)*2.,p.z*46.)),r=abs(v-.5)*2.;sk=mix(vec3(.085,.05,.03),vec3(.3,.2,.12),smoothstep(.05,.6,r))*(.7+.5*n3(p*90.));sk=mix(sk,vec3(.1,.19,.04)*(.6+n3(p*240.)),smoothstep(.56,.7,n3(p*7.)));gl=uG*smoothstep(.09,.0,r)*smoothstep(.5,.7,n3(p*5.+4.))*1.5;',
  star: 'float nb=n3(p*5.+vec3(0.,uTm*.05,0.)),n2=n3(p*13.-uTm*.04);vec3 g=mix(vec3(.012,.008,.04),vec3(.18,.03,.3),smoothstep(.35,.75,nb));g=mix(g,vec3(.03,.2,.42),smoothstep(.5,.8,n2)*.8);float s1=smoothstep(.86,.95,n3(p*95.)),s2=smoothstep(.9,.97,n3(p*210.));sk=g*.35;gl=g*.8+vec3(1.3,1.35,1.6)*(s1*(.6+.6*sin(uTm*3.+p.x*90.))+s2);',
  scales: 'vec2 q=vec2((p.x+p.z)*46.,p.y*52.);q.x+=.5*floor(q.y);vec2 f=fract(q)-.5;f.y=fract(q.y)-.2;float d=length(f*vec2(1.,.8));sk*=(.5+.75*smoothstep(.62,.2,d));sk=mix(sk,sk*1.5+.02,smoothstep(.1,.5,f.y)*.35);gl=vec3(0.);',
  ash: 'sk*=.55+.5*n3(p*40.);float v=abs(n3(p*15.)-.5)*2.;sk=mix(sk,vec3(.02),smoothstep(.1,.0,v)*.75);gl=uG*smoothstep(.045,.0,v)*.9;',
  volt: 'float v=abs(n3(p*11.+vec3(0.,uTm*.25,0.))-.5)*2.,w=abs(n3(p*27.-uTm*.4)-.5)*2.;gl=uG*(smoothstep(.055,.0,v)+.45*smoothstep(.04,.0,w))*(.65+.35*sin(uTm*9.+p.y*20.));sk*=.75;',
};
const fleshFn = o => `uniform vec3 uG;uniform float uTm;void flesh(inout vec3 sk,vec3 p,out vec3 gl){gl=vec3(0.);${FLESH[o.flesh] || ''}}`;

/* ---------- woven, grown, forged and alive: extra surface patterns. x is |x|, c the colour, uT the trim, uG the glow ---------- */
const PATS = {
  scale: 'vec2 q=vec2((vB.x+vB.z)*uK*40.,vB.y*uK*46.);q.x+=.5*floor(q.y);vec2 f=vec2(fract(q.x)-.5,fract(q.y)-.15);float d=length(f*vec2(1.,.82));c*=.35+.95*smoothstep(.66,.15,d);c=mix(c,uT,smoothstep(.50,.56,d)*smoothstep(.66,.6,d)*.8);',
  star: 'float nb=n3(vB*6.+vec3(0.,uTm*.06,0.)),n2=n3(vB*15.-uTm*.05);vec3 g=mix(vec3(.01,.008,.05),vec3(.2,.03,.34),smoothstep(.35,.75,nb));g=mix(g,vec3(.02,.2,.45),smoothstep(.5,.8,n2)*.8);float s1=smoothstep(.85,.95,n3(vB*105.)),s2=smoothstep(.9,.97,n3(vB*230.));c=g*.4;gGlow+=g*.7+vec3(1.4,1.4,1.7)*(s1*(.6+.6*sin(uTm*3.+vB.x*90.))+s2*.8);',
  volt: 'float v=abs(n3(vB*13.+vec3(0.,uTm*.5,0.))-.5)*2.;gGlow+=uG*smoothstep(.06,.0,v)*(.7+.5*sin(uTm*11.+vB.y*25.));',
  flame: 'float fy=n3(vec3(vB.x*26.,vB.y*17.-uTm*1.7,vB.z*26.)),f2=n3(vec3(vB.x*60.,vB.y*34.-uTm*3.1,vB.z*60.));float h=smoothstep(.42,.8,fy*.72+f2*.36);gGlow+=mix(uG,vec3(2.4,1.5,.35),h*h)*h*1.5;',
  tiger: 'float tg=smoothstep(.56,.66,n3(vec3(vB.x*9.,vB.y*44.+sin(vB.x*40.)*1.2,vB.z*9.))+.12*sin(vB.y*120.));c=mix(c,uT,tg);',
  spots: 'float sp=n3(vB*52.);float rs=smoothstep(.09,.04,abs(sp-.66));c=mix(c,uT,rs);c=mix(c,c*.62,smoothstep(.68,.74,sp));',
  bark: 'float v=n3(vec3(vB.x*50.,vB.y*8.+n3(vB*14.)*2.,vB.z*50.)),r=abs(v-.5)*2.;c*=.35+.95*smoothstep(.04,.55,r);c=mix(c,vec3(.1,.2,.035)*(.6+n3(vB*240.)),smoothstep(.55,.7,n3(vB*8.)));gGlow+=uG*smoothstep(.08,.0,r)*smoothstep(.52,.7,n3(vB*6.+2.));',
  crack: 'float ck=abs(n3(vB*uK*20.)-.5)*2.;c*=.25+.75*smoothstep(.0,.1,ck);gGlow+=uG*smoothstep(.06,.0,ck)*(.5+.8*n3(vB*7.+uTm*.2));',
  filigree: 'vec2 q=vec2(vB.x+vB.z*.7,vB.y)*uK*26.;float w=sin(q.x+sin(q.y*1.3)*1.7)*sin(q.y+sin(q.x*1.1)*1.7);float l=smoothstep(.11,.03,abs(w));c=mix(c,uT,l*.85);gEn=max(gEn,l);',
  hex: 'vec2 q=vec2(vB.x+vB.z,vB.y)*uK*34.;vec2 r=vec2(1.,1.732),h=r*.5,a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float d=max(dot(g,normalize(r)),g.x);c*=.8+.3*smoothstep(.5,.38,d);gGlow+=uG*smoothstep(.45,.495,d)*(.35+.65*smoothstep(.4,.7,n3(vec3(floor(q*.6),uTm*.7))));',
  hazard: 'float hz=step(.5,fract((vB.x+vB.y+vB.z*.6)*uK*9.));c=mix(c,uT,hz);c*=.65+.5*n3(vB*50.);',
  skull: 'float ey=length(vec2((x-.034)*.92,(y1-1.727)*1.02+x*.12));float so=smoothstep(.0215,.0175,ey);float no=smoothstep(.0105,.007,length(vec2(x*1.25,(y1-1.684)*.62)))*step(y1,1.698);float te=step(x,.036)*smoothstep(.0145,.0125,abs(y1-1.638+x*x*4.));float tl=smoothstep(.13,.02,abs(fract(x*62.)-.0))+smoothstep(.0018,.0006,abs(y1-1.638+x*x*4.));c*=.72+.4*smoothstep(1.58,1.72,y1);c=mix(c,vec3(.012,.008,.008),clamp(so+no,0.,1.)*step(.02,vB.z));c=mix(c,c*.12,te*clamp(tl,0.,1.)*step(.02,vB.z));c*=1.-.5*smoothstep(.05,.075,x)*smoothstep(1.7,1.67,y1);gGlow+=uG*smoothstep(.0085,.002,ey)*step(.02,vB.z);',
  sugar: 'float a=atan(y1-1.73,x-.034),r=length(vec2(x-.034,y1-1.73));float pt=.0245+.0055*abs(sin(a*4.));c=mix(c,uT,smoothstep(pt+.0015,pt,r));c=mix(c,vec3(.01),smoothstep(.0195,.0175,r));c=mix(c,vec3(.9,.42,.02),smoothstep(.0014,.0004,abs(length(vec2(x,(y1-1.788)*.9))-.016)));c=mix(c,vec3(.02,.35,.4),smoothstep(.009,.007,length(vec2(x*1.2,y1-1.788))));c=mix(c,vec3(.01),smoothstep(.009,.006,length(vec2(x*1.3,(y1-1.684)*.7)))*step(y1,1.697));float st=smoothstep(.0014,.0005,abs(y1-1.65-x*x*3.))*step(x,.052)+smoothstep(.0013,.0004,abs(fract(x*95.+.5)-.5)/95.)*step(abs(y1-1.65-x*x*3.),.007)*step(x,.05);c=mix(c,vec3(.02),clamp(st,0.,1.));float ch=length(vec2(x-.052,y1-1.675));c=mix(c,uT,smoothstep(.0014,.0005,abs(ch-.008-.003*sin(atan(y1-1.675,x-.052)*5.))));c=mix(c,vec3(.02,.35,.4),smoothstep(.0014,.0004,abs(fract((y1-1.6)*90.)-.5)/90.)*step(y1,1.622)*step(x,.02));',
  eyes: 'float ey=length(vec2((x-.034)*.52,y1-1.731-(x-.034)*.42));gGlow+=uG*smoothstep(.0095,.006,ey)*step(.03,vB.z);c=mix(c,vec3(.01),smoothstep(.015,.011,ey)*step(.03,vB.z));',
  slit: 'float sl=smoothstep(.0085,.006,abs(y1-1.733+x*.12))*step(x,.066)*step(.025,vB.z);c=mix(c,vec3(.005),sl);gGlow+=uG*sl*(.5+.5*smoothstep(.05,.0,abs(x-.034)));float bh=step(x,.05)*step(.012,x)*step(abs(y1-1.66),.024)*step(.03,vB.z)*smoothstep(.3,.2,length(fract(vec2(x*88.,y1*88.))-.5));c=mix(c,vec3(.005),bh);',
  tee: 'float te=max(step(x,.0115)*step(y1,1.735)*step(1.62,y1),smoothstep(.0125,.0105,abs(y1-1.733+x*.05))*step(x,.062))*step(.025,vB.z);c=mix(c,vec3(.004),te);gGlow+=uG*te*smoothstep(.016,.004,length(vec2((x-.034)*.55,y1-1.733)));',
  port: 'float pr=length(vec2(vB.x,y1-1.725));c=mix(c,vec3(.008,.03,.03),smoothstep(.066,.062,pr)*step(.03,vB.z));gGlow+=uG*smoothstep(.062,.0,pr)*step(.03,vB.z)*(.14+.2*n3(vec3(vB.xy*30.,uTm*.6)));',
  weave: 'vec2 q=vec2(vB.x+vB.z,vB.y)*uK*70.;c*=.6+.55*max(sin(q.x)*step(0.,sin(q.x*.5+q.y*.5)),sin(q.y));',
  mail: 'vec2 q=vec2(vB.x+vB.z,vB.y)*uK*85.;q.x+=.5*floor(q.y);float d=length(fract(q)-.5);c*=.25+1.1*smoothstep(.16,.02,abs(d-.33));',
  lines: 'float ln=abs(fract(vB.y*uK*14.+x*2.)-.5);gGlow+=uG*smoothstep(.045,.02,ln)*step(.3,fract(vB.x*3.7+vB.z*2.3+floor(vB.y*uK*14.)*.37+.1));c*=.8+.3*step(.1,ln);',
  veins: 'float v=abs(n3(vB*uK*16.)-.5)*2.;c=mix(c,uT,smoothstep(.1,.02,v)*.8);',
  stripes: 'c=mix(c,uT,step(.5,fract(vB.y*uK*8.+x*uK*3.)));',
  pulse: 'gGlow+=uG*(.75+.35*sin(uTm*3.));',
  lapis: 'float ly=fract(vB.y*uK*22.),lx=abs(fract((vB.x+vB.z)*uK*11.)-.5);c=mix(c,uT,step(.55,ly));c=mix(c,vec3(.4,.03,.02),step(.8,ly)*step(.25,lx));c*=.75+.25*smoothstep(.0,.08,abs(ly-.55));',
};
const EXTRA = `\n#define y1 vB.y\n`;
Object.assign(KIND, { bone: [.55, 0], ice: [.1, .05], chrome: [.12, 1], fur: [.95, 0], stone: [.92, 0], rubber: [.38, 0], jade: [.16, .03], feather: [.62, .04], glow: [.6, 0], shell: [.25, .3] });

/* ---------- weapon finishes ---------- */
let PAL = null; for (const k in MT) { const base = MT[k]; MT[k] = c => { const m = base(c); if (!PAL) return m; const p = PAL[k] ?? (k === 'iron' ? PAL.iron : undefined); if (p) m.color.set(p); if (PAL.glow && (k === 'edge' || k === 'hot')) { m.emissive.set(PAL.glow); m.emissiveIntensity = PAL.power || 1.8; m.metalness = .1; } if (PAL.dull && (k === 'steel' || k === 'iron')) { m.metalness = .1; m.roughness = .7; } return m; }; }

/* ---------- what trails behind a fighter and bursts from their hits ---------- */
const AURA = { // colours, gravity, upward push, size, life, how many a second
  fire: [[1, .45, .08], [1, .75, .25], -1.2, .7, .03, .7, 14, 0xff7a22], ice: [[.75, .95, 1], [.45, .78, 1], 1.2, .3, .025, .9, 9, 0x7fdcff], petal: [[1, .62, .72], [1, .85, .9], .5, .3, .034, 1.5, 7, 0xffa0b8], volt: [[.5, .95, 1], [.9, 1, 1], 0, .2, .018, .25, 16, 0x5fe8ff], soul: [[.35, 1, .55], [.65, 1, .8], -1, .5, .034, .9, 10, 0x4dff96], gold: [[1, .82, .35], [1, .95, .7], .6, .4, .02, .9, 9, 0xffd35c],
  ink: [[.5, .2, .85], [.16, .06, .3], -.7, .4, .05, .8, 11, 0xa45cff], toxic: [[.55, 1, .1], [.8, 1, .4], -.8, .5, .03, .9, 10, 0x9dff2a], star: [[.75, .7, 1], [1, 1, 1], 0, .15, .018, 1.3, 13, 0x9a8cff], leaf: [[.95, .45, .08], [.75, .25, .04], .7, .3, .036, 1.4, 6, 0xff8a2a], blood: [[.75, .03, .06], [.4, .01, .03], .9, .2, .028, .9, 8, 0xff2a3a], neon: [[1, .15, .75], [.1, .9, 1], 0, .3, .018, .5, 14, 0xff3ac8], steam: [[.75, .72, .68], [.55, .52, .5], -.9, .7, .08, .9, 7, 0xffc68a], sea: [[.25, .8, .75], [.7, 1, .95], 1.6, .4, .022, .8, 9, 0x3fe0c8], raven: [[.05, .05, .08], [.12, .12, .2], .5, .3, .045, 1.4, 6, 0x8fa8ff]
};
