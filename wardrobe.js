// Clothing, armour, swinging cloth and weapons.
// Fitted pieces are shells grown off the fighter's own body field, so they always fit and bend with the skeleton.
const abs = Math.abs, mx = Math.max, mn = Math.min, sin = Math.sin, saw = v => v - Math.floor(v);
const along = (x, y) => ((abs(x) - SHX) + (1.465 - y)) * A45, across = (x, y) => ((abs(x) - SHX) - (1.465 - y)) * A45;
/* regions: negative inside */
const RG = {
  y: (a, b) => (x, y) => mx(a - y, y - b),
  arm: (a, b, s = 0) => (x, y) => mx(a - along(x, y), along(x, y) - b, across(x, y) - .2, -across(x, y) - .14, s ? -s * x * .7 : -1),
  torso: (a, b, sleeve = .02) => (x, y) => mx(a - y, y - b, mn(along(x, y) - sleeve, across(x, y) + .105)),
  and: (...f) => (x, y, z) => { let m = -9; for (const g of f) m = mx(m, g(x, y, z)); return m; },
  or: (...f) => (x, y, z) => { let m = 9; for (const g of f) m = mn(m, g(x, y, z)); return m; },
  not: f => (x, y, z) => -f(x, y, z), front: (z0 = 0) => (x, y, z) => z0 - z, back: (z0 = 0) => (x, y, z) => z - z0, side: s => x => -s * x,
};
function shellGeo(body, g) {
  const h = body.h, lo = body.lo, i0 = [0, 1, 2].map(i => mx(0, Math.floor((g.lo[i] - lo[i]) / h))), i1 = [0, 1, 2].map(i => mn(body.n[i] - 1, Math.ceil((g.hi[i] - lo[i]) / h)));
  const f = Object.create(Field.prototype); f.h = h; f.lo = i0.map((v, i) => lo[i] + v * h); f.n = i0.map((v, i) => i1[i] - v + 1); f.F = new Float32Array(f.n[0] * f.n[1] * f.n[2]).fill(1);
  const [nx, ny, nz] = f.n, src = g.mat === 'iron' || g.soft ? (body.SF || (body.SF = body.S.map((v, i) => v < .07 ? mn(v, body.F[i] + .002) : v))) : body.F; let q = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { let b = i0[0] + body.n[0] * (y + i0[1] + body.n[1] * (z + i0[2])); for (let x = 0; x < nx; x++, q++, b++) {
    const v = src[b]; if (v > .06) continue; const X = f.lo[0] + x * h, Y = f.lo[1] + y * h, Z = f.lo[2] + z * h, r = g.r(X, Y, Z); if (r > .05) { f.F[q] = r; continue; } f.F[q] = mx(v - (typeof g.t === 'number' ? g.t : g.t(X, Y, Z)), r, Y < body.crotch ? .004 - abs(X) : -1);
  } }
  SLEEVE = g.hi[0] === .72; const m = f.mesh(); SLEEVE = false;
  { const I = m.index.array, p = m.attributes.position, J = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (body.at((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3) > -.005) J.push(a, b, c); } m.setIndex(J); } // nothing is drawn where the skin already covers it
  return dress(m, g);
}
function horn(f, pts, r0, r1, flat = 0) { // a curved tapering spike through the given points
  const n = 14, P = []; for (let i = 0; i <= n; i++) { const u = i / n * (pts.length - 1), k = mn(pts.length - 2, u | 0), t = u - k, a = pts[mx(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[mn(pts.length - 1, k + 2)]; P.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  for (let i = 0; i < n; i++) f.add(cap(P[i], P[i + 1], lerpN(r0, r1, i / n), lerpN(r0, r1, (i + 1) / n)), .006);
}
const lerpN = (a, b, t) => a + (b - a) * t, both = fn => { fn(1); fn(-1); }, HD = [[-.3, 1.55, -.24], [.3, 2.1, .22]];
const piece = (lo, hi, h, bone, mat, col, make, x = {}) => ({ lo, hi, h, bone, mat, col, make, ...x });
function shapeGeo(g, body) { const f = new Field(g.lo, g.hi, g.h ? g.h * 1.12 : .0128); g.make(f, body); if (g.r) f.clip(g.r); const m = f.mesh(); if (g.bone === 5 || g.bone === 8) m.translate((SHX - .185) * (g.bone === 5 ? 1 : -1) * 1.15, 0, 0); return dress(m, g); }
function dress(geo, g) { if (g.bone !== undefined) { const n = geo.attributes.position.count, w = geo.attributes.skinWeight, q = geo.attributes.skinIndex; for (let i = 0; i < n; i++) { q.setXYZW(i, g.bone, 0, 0, 0); w.setXYZW(i, 1, 0, 0, 0); } } const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) c.setY(i, g.r ? mn(1, mx(0, -g.r(p.getX(i), p.getY(i), p.getZ(i)) / .04)) : 1); return geo; }
// a mask grown off the fighter's own face, so it follows every cheekbone. r: region (negative inside), t: thickness
let FACE = null; const faceZ = (x, y) => { const p = FACE.attributes.position; let z = -1; for (let i = 0; i < p.count; i++) if (abs(p.getX(i) - x) < .007 && abs(p.getY(i) - y) < .007 && p.getZ(i) > z) z = p.getZ(i); return z; };
function faceGeo(head, w) {
  const p = head.attributes.position, n = head.attributes.normal, I = head.index.array, map = new Map(), P = [], C = [], J = [], id = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 5000)).join(); if (map.has(k)) return map.get(k); const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = w.r(x, y, z), e = mn(1, mx(0, -r / .008)), t = (typeof w.t === 'number' ? w.t : w.t(x, y, z)) * e + .0012 - (r > 0 ? .004 : 0), j = P.length / 3; P.push(x + n.getX(i) * t, y + n.getY(i) * t, z + n.getZ(i) * t); C.push(1, mn(1, mx(0, -r / .017)), 1); map.set(k, j); return j; };
  for (let i = 0; i < I.length; i += 3) { const c = [I[i], I[i + 1], I[i + 2]]; if (c.some(i => w.r(p.getX(i), p.getY(i), p.getZ(i)) < 0)) J.push(...c.map(id)); }
  const g = new THREE.BufferGeometry(), m = P.length / 3, at = (k, a, q, T = THREE.Float32BufferAttribute) => g.setAttribute(k, new T(a, q)); at('position', P, 3); at('color', C, 3); at('skinIndex', Array.from({ length: m * 4 }, (_, i) => i % 4 ? 0 : 4), 4, THREE.Uint16BufferAttribute); at('skinWeight', Array.from({ length: m * 4 }, (_, i) => i % 4 ? 0 : 1), 4); g.setIndex(J); g.computeVertexNormals(); return g;
}
const veil = (mat, col, r, t, x = {}) => ({ face: 1, lo: [-.1, 1.5, -.1], hi: [.1, 1.9, .2], mat, col, r, t, ...x });
function bury(geos, fit) { // drop the parts of a layer that lie well inside a thicker layer
  const S = fit.map((w, i) => ({ w, i })).filter(({ w }) => !w.rig && !w.face && !w.make && w.r), T = (w, x, y, z) => typeof w.t === 'number' ? w.t : w.t(x, y, z);
  for (const { w, i } of S) { const O = S.filter(o => o.i !== i && o.w.lo.every((v, k) => v < w.hi[k]) && o.w.hi.every((v, k) => v > w.lo[k])); if (!O.length) continue; const g = geos[i], p = g.attributes.position, n = p.count, hid = new Uint8Array(n); for (let v = 0; v < n; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); for (const { w: q } of O) if (x > q.lo[0] && x < q.hi[0] && y > q.lo[1] && y < q.hi[1] && z > q.lo[2] && z < q.hi[2] && q.r(x, y, z) < -.024 && T(q, x, y, z) > T(w, x, y, z) + .007) { hid[v] = 1; break; } }
    const I = g.index.array, J = []; for (let k = 0; k < I.length; k += 3) if (!(hid[I[k]] && hid[I[k + 1]] && hid[I[k + 2]])) J.push(I[k], I[k + 1], I[k + 2]); if (J.length < I.length) g.setIndex(J); }
}
function hideUnder(geo, list) { // remove skin that clothing fully covers
  const p = geo.attributes.position, I = geo.index.array, cov = new Uint8Array(p.count), J = [];
  for (let i = 0; i < p.count; i++) for (const g of list) if (g.hide && (g.hide === 1 ? g.r : g.hide)(p.getX(i), p.getY(i), p.getZ(i)) < -.014) { cov[i] = 1; break; }
  for (let i = 0; i < I.length; i += 3) if (!(cov[I[i]] && cov[I[i + 1]] && cov[I[i + 2]])) J.push(I[i], I[i + 1], I[i + 2]); geo.setIndex(J); return geo;
}

/* ---------- fabrics ---------- */
const KIND = { cloth: [.88, 0], denim: [.92, 0], leather: [.52, .02], metal: [.34, .92], lacquer: [.2, .12], suit: [.46, .04], gold: [.26, 1], iron: [.55, .85] };
// creases that gather at the knee, the hip and the hem, and hang between them
const FOLDS = `float gH=0.;float folds(vec3 p){float k=.42+.75*exp(-pow((p.y-.5)/.1,2.))+.6*exp(-pow((p.y-.9)/.09,2.))+.8*smoothstep(.38,.2,p.y);float a=n3(p*7.)*1.7;
vec3 u=vec3(p.x*8.+a,p.y*13.+p.z*7.+a,p.z*8.),w=vec3(p.x*17.+a,p.y*4.+a*.6,p.z*17.);float h=1.-abs(n3(u)-.5)*2.6,v=1.-abs(n3(w)-.5)*2.6;h=max(h,0.);v=max(v,0.);return (h*h*k+v*v*.55*(1.3-k*.6))*.72;}`;
function fabric(g) {
  const [ro, me] = KIND[g.mat], k = g.mat, metal = me > .5, soft = k === 'cloth' || k === 'denim', hard = !soft && !['fur', 'glow', 'feather', 'straw', 'ice', 'suit', 'pumpkin', 'shell', 'chrome'].includes(k);
  const pats = { ...PATS, none: '', pleat: 'c*=.8+.32*smoothstep(-.6,.6,sin(atan(vB.z,x-.115)*15.));',
    kente: 'float ky=vB.y*34.+vB.x*20.,kx=vB.x*46.-vB.y*20.;float a=step(.5,fract(ky*.5)),b=step(.5,fract(kx*.5));c=mix(c,uT,a*b);c=mix(c,vec3(.32,.03,.02),(1.-a)*step(.72,fract(kx)));c=mix(c,vec3(.02,.1,.05),(1.-b)*step(.78,fract(ky)));',
    seams: 'float sm=smoothstep(.0022,.0008,abs(x-.128))*step(vB.y,1.)+smoothstep(.002,.0008,abs(fract(vB.y*5.5)-.5)/5.5)*.8;c*=1.-.6*clamp(sm,0.,1.);',
    emblem: 'vec2 eb=vec2(vB.x,vB.y-1.33);float rr=length(eb);float em=step(vB.z,-.03)*(smoothstep(.003,.001,abs(rr-.082))+smoothstep(.003,.001,abs(rr-.07))+step(rr,.06)*step(abs(eb.x),.012+.02*step(.02,eb.y)*step(eb.y,.045)));c=mix(c,uT,clamp(em,0.,1.)*(.5+.5*n3(vB*160.)));',
    oni: 'float mz=smoothstep(.0,.004,.0085-abs(vB.y-1.652+x*x*4.))*step(x,.037);float th=smoothstep(.12,.2,abs(fract(vB.x*78.+.5)-.5))*step(.0012,abs(vB.y-1.652+x*x*4.));c=mix(c,mix(vec3(.012,.004,.004),vec3(.62,.5,.3),th),mz);c*=1.-.45*smoothstep(.2,.8,sin((vB.y+x*.75)*210.+3.1))*step(1.66,vB.y);',
    lace: 'float ly=fract(vB.y*16.+.2),lx=fract(vB.x*16.);c=mix(c,uT,smoothstep(.1,.06,abs(abs(lx-.5)-abs(ly-.5)))*.9);',
    rivet: 'vec2 rv=fract(vec2(atan(vB.z,x-.2)*3.,(vB.y+x)*13.))-.5;float rd=length(rv);c=mix(c,c*1.7,smoothstep(.2,.14,rd));c*=1.-.6*smoothstep(.05,.0,abs(rd-.22));',
    cyber: 'float ca=abs(n3(vB*13.+2.)-.5)*2.;vec2 cg=abs(fract(vec2((vB.x+vB.y)*17.,(vB.x-vB.y)*11.+vB.z*9.))-.5);c*=.75+.5*step(.06,min(cg.x,cg.y));gGlow=vec3(.05,1.5,2.4)*(smoothstep(.045,.0,cg.x)*step(.3,fract((vB.x-vB.y)*3.1))+.8*smoothstep(.05,.0,ca)*0.);',
    visor: 'gGlow=vec3(.06,1.5,2.4)*(.55+.45*smoothstep(-.2,.6,sin(vB.y*900.)));c=vec3(.01);',
    hotslit: 'float hs=smoothstep(.2,.05,abs(fract(vB.x*46.+.5)-.5))*step(vB.y,1.685)*step(1.63,vB.y)*step(.05,vB.z);gGlow=vec3(2.4,.42,.03)*hs;c=mix(c,vec3(.01),hs);',
    magma: 'float cr=abs(n3(vB*24.)-.5)*2.;c=mix(c,vec3(.02),.4);gGlow=vec3(2.1,.3,.02)*smoothstep(.12,.0,cr)*(.6+.8*n3(vB*7.));' }, pat = (g.pat || 'none').split(' ').map(k => { if (pats[k] === undefined) throw Error('no pattern ' + k); return pats[k] && '{' + pats[k] + '}'; }).join('\n');
  const col0 = `
 float x=abs(vB.x),e=vColor.g,w1=n3(vB*22.),w2=n3(vB*95.);vec3 c=diffuseColor.rgb*(.78+.34*w1);
 ${k === 'cloth' || k === 'denim' ? 'c*=.86+.28*n3(vB*vec3(700.,240.,700.));' + (k === 'denim' ? 'c=mix(c,c*1.7+.02,.45*smoothstep(.45,.85,n3(vB*vec3(9.,5.,9.)))*step(0.,vB.z));' : '') : ''}
 ${k === 'leather' || k === 'suit' ? 'float gr=n3(vB*260.);c*=.82+.3*gr;c=mix(c,c*1.9+.012,.5*smoothstep(.62,.9,w2)*(1.-ao*.5));' : ''}
 ${k === 'gold' ? 'float ln=abs(fract((vB.y+.35*abs(sin(atan(vB.z,x)*5.))*.05)*42.)-.5),dt=abs(fract(atan(vB.z,x-.02)*5.)-.5);float cv=smoothstep(.09,.0,ln)*.55+.3*smoothstep(.07,.0,abs(ln-.3))*step(.18,dt);c*=1.-cv;c=mix(c,c*vec3(.42,.26,.14),smoothstep(.85,.35,ao));c*=.92+.16*n3(vB*140.);gEn=cv;' : metal ? 'float wr=smoothstep(.52,.8,n3(vB*60.)+.25*(1.-e));float cl=smoothstep(.3,.75,dot(diffuse,vec3(.333)));c=mix(c,c*.45,.5*(1.-.85*cl)*smoothstep(.5,.75,w1));c=mix(c,c*1.5+.03,wr*.6*(1.-cl));' : ''}
 ${k === 'lacquer' ? 'c=mix(c,vec3(.2,.14,.08),.75*smoothstep(.7,.86,w2)*smoothstep(.5,.1,e));' : ''}
 ${k === 'fur' ? 'float fu=n3(vec3(vB.x*330.,vB.y*95.,vB.z*330.)),fv=n3(vec3(vB.x*90.,vB.y*30.,vB.z*90.));c*=.4+.75*fu+.35*fv;' : ''}${k === 'bone' ? 'c*=.72+.4*n3(vB*vec3(60.,190.,60.));c=mix(c,c*vec3(.45,.33,.2),smoothstep(.75,.3,ao)*.9+.25*smoothstep(.6,.8,n3(vB*26.)));' : ''}${k === 'stone' ? 'c*=.6+.55*n3(vB*70.)+.2*n3(vB*240.);' : ''}${k === 'ice' ? 'float ic=abs(n3(vB*16.)-.5)*2.;c=mix(c,vec3(.9,.97,1.),smoothstep(.12,.0,ic)*.7);c*=.55+.7*n3(vB*9.);gGlow+=c*.28;' : ''}${k === 'jade' ? 'c*=.6+.6*n3(vB*11.);c=mix(c,c*1.8+.05,smoothstep(.6,.8,n3(vB*27.)));gGlow+=c*.07;' : ''}${k === 'glow' ? 'gGlow+=uG;' : ''}
 ${pat}
 float tr=smoothstep(.26,.2,e)*uTw;c=mix(c,uT*(.8+.3*w1),tr);${metal || k === 'lacquer' ? '' : 'float st=smoothstep(.05,.02,abs(e-.42))*step(.4,fract((vB.x+vB.y+vB.z)*70.));c=mix(c,c*1.8+.03,st*.5);'}
 c*=mix(1.,.55,smoothstep(.55,.0,vB.y)*.5*w1);
 ${hard ? 'float rim=smoothstep(.02,.1,e)*smoothstep(.34,.26,e),gv=smoothstep(.05,.0,abs(e-.32)),ham=n3(vB*'+(metal?'85.':'60.')+');gH=rim*.0016-gv*.0013+(ham-.5)*'+(metal?'.0011':'.0007')+'+(n3(vB*24.)-.5)*.0016;float sc=smoothstep(.012,.0,abs(n3(vB*vec3(34.,9.,34.)+7.)-.5))*smoothstep(.45,.75,w1);gH-=sc*.0007;float ew=smoothstep(.5,.85,rim*.7+w2*.5);c*=1.-.5*gv;c=mix(c,c*'+(metal?'1.55+.05':k==='leather'?'1.9+.03':'1.35+.02')+',clamp(ew*.55+sc*.5,0.,1.));c=mix(c,c*vec3(.38,.3,.24),.55*smoothstep(.55,.2,ao)+.3*smoothstep(.62,.85,n3(vB*13.+3.)));' : ''}${soft ? 'float fo=folds(vB);gH=fo*.0105;c*=.62+.62*smoothstep(.0,.75,fo);' : ''}diffuseColor.rgb=c*(.3+.7*ao*ao);gR=tr;gB=w2;`;
  const m = paint(new THREE.MeshStandardMaterial({ color: g.col, roughness: ro, metalness: me, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: metal ? 1.5 : k === 'ice' || k === 'jade' ? 1.4 : .8 }), { uT: col(g.trim || g.col), uTw: { value: g.trim && !g.noTrim ? 1 : 0 }, uG: { value: new THREE.Color(g.glow || '#000').multiplyScalar(g.power || 1.6) }, uK: { value: g.k || 1 }, uTm: TIME }, EXTRA + 'uniform vec3 uT,uG;uniform float uTw,uTm,uK;vec3 gGlow=vec3(0.);float gEn=0.;' + (soft ? FOLDS : hard ? 'float gH=0.;' : ''), col0,
    `roughnessFactor=clamp(roughness+.22*(gB-.5)${k === 'gold' ? '+.3*gEn+.06*n3(vB*31.)-.04' : metal ? '+.25*n3(vB*31.)-.1' : ''},.08,1.);`,
    `{float fd=1.-smoothstep(.0015,.006,fwidth(vB.x)+fwidth(vB.y)+fwidth(vB.z));vec3 q=vB*${k === 'cloth' || k === 'denim' ? '340.' : '210.'};normal=normalize(normal+(vec3(n3(q),n3(q+31.),n3(q+57.))-.5)*${metal ? '.12' : k === 'lacquer' || k === 'ice' || k === 'jade' ? '.05' : k === 'stone' || k === 'fur' ? '.9' : '.4'}*fd);
 ${k === 'cloth' || k === 'denim' ? 'vec3 w=vB*vec3(26.,11.,26.);float a=n3(w);normal=normalize(normal+vec3(n3(w+vec3(.6,0.,0.))-a,(n3(w+vec3(0.,.5,0.))-a)*.8,n3(w+vec3(0.,0.,.6))-a)*.6);' : ''}}${soft || hard ? BUMPUP : ''}`);
  if (g.flat) m.flatShading = true; if (g.wave) { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.uniforms.uLag = m.userData.lag; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTm;uniform vec3 uLag;').replace('vB=position;', `vB=position;{float q=color.b,ph=position.x*7.+position.z*3.;transformed+=q*(vec3(sin(uTm*2.3+ph+q*2.),.6*sin(uTm*1.9+ph*1.3+q*3.),cos(uTm*1.6+ph))*${(+g.wave).toFixed(3)}+uLag*q);}`); }; m.userData.lag = LAG; const ck = m.customProgramCacheKey(); m.customProgramCacheKey = () => ck + 'w' + g.wave; }
  if (/gGlow/.test(col0)) { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;'); }; const ck = m.customProgramCacheKey(); m.customProgramCacheKey = () => ck + 'g'; }
  return m;
}

/* ---------- outfits ---------- */
const BOX = { leg: [[-.32, -.03, -.26], [.32, 1.1, .27]], top: [[-.36, .92, -.24], [.36, 1.62, .24]], arms: [[-.72, .95, -.16], [.72, 1.6, .16]], foot: [[-.24, -.03, -.13], [.24, .56, .24]] };
const bx = k => ({ lo: BOX[k][0], hi: BOX[k][1] });
const pants = (o, loose, hem, col, extra = {}) => ({ ...bx('leg'), mat: 'cloth', col, hide: RG.y(hem + .02, 1.02), ...extra, r: RG.y(hem, extra.top || 1.055), make(f, body) {
  const k = loose, { lo, h, n, F } = f, bag = extra.cuff ? 1 : 0; let i = 0; // cut from the fighter's own legs, then let out where cloth hangs
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) { const X = lo[0] + x * h, Y = lo[1] + y * h, Z = lo[2] + z * h, t = .006 + k * .3 + bag * (.002 + .008 * mx(0, 1 - abs(Y - .56) / .1) + .004 * mx(0, 1 - abs(Y - .88) / .1) + .003 * sin(Y * 95 + sin(X * 40) * 1.6 + Z * 30) * mx(0, 1 - abs(Y - .5) / .2)); F[i] = mn(F[i], body.at(X, Y, Z) - t); }
  f.clip((x, y) => y < body.crotch ? .004 - abs(x) : -1);
  for (const s of [1, -1]) { const K = JOINT.knee(s), N = JOINT.ankle(s); if (bag) f.add(cap([K.x, K.y - .02, K.z - .012], [N.x, hem - .02, -.012], .05 + k * .5, extra.cuff + k * .6), .03);
    if (extra.break) for (let i = 0; i < 3; i++) f.add(ell([N.x, hem + .03 + i * .04, -.01], [.062 + k, .014, .066 + k]), .02); }
} });
const boots = (h, col, trim, extra = {}) => ({ ...bx('foot'), mat: 'leather', col, trim, hide: 1, kit: 'boots', r: RG.y(-.03, h), t: (x, y, z) => .012 + (y < .03 ? .01 : 0) + (y > .1 ? .003 * sin(y * 120) * mx(0, .2 - abs(y - .15) * 3) : 0) + (y > h - .035 ? .007 : 0), ...extra });
const belt = (a, b, col, mat = 'leather', t = .02, trim) => ({ kit: 'waist', ...bx('top'), mat, col, trim, r: RG.and(RG.y(a, b), RG.not(RG.arm(.12, 1))), t });
const OUTFIT = {
  ronin: o => ({ fit: [
    pants(o, .034, .2, '#1c2236', { pat: 'pleat', cuff: .062, top: 1.08 }),
    { ...bx('top'), mat: 'cloth', col: '#242c47', trim: '#b9a27a', hide: 1, r: RG.and(RG.torso(1.02, 1.515, .24), x0 => -9, (x, y) => ((y - 1.2) * .5 - .1 - x) * .85), t: (x, y, z) => .013 + .004 * sin((x + y) * 46) },
    belt(1.0, 1.1, '#8d1d17', 'cloth', (x, y) => .024 + .003 * sin(y * 190), '#d8c08a'),
    { ...bx('arms'), mat: 'lacquer', col: '#6f120e', trim: '#c9a45c', r: RG.arm(-.03, .215, 1), t: (x, y) => .022 + .013 * saw(along(x, y) * 21), pat: 'lace' },
    { ...bx('arms'), mat: 'lacquer', col: '#17171c', trim: '#c9a45c', hide: 1, r: RG.arm(.335, .535), t: (x, y, z) => .009 + .006 * mx(0, sin(Math.atan2(z + .015, across(x, y)) * 7)) },
    { ...bx('foot'), mat: 'lacquer', col: '#17171c', trim: '#8d1d17', r: RG.and(RG.y(.12, .47), (x, y, z) => -.015 - z), t: (x, y, z) => .014 + .006 * mx(0, sin(x * 150)) },
    { ...bx('foot'), mat: 'cloth', col: '#d9d2c1', hide: 1, r: RG.y(-.03, .13), t: (x, y) => y < .022 ? .012 : .006 },
    piece(...HD, .0072, 4, 'lacquer', '#1a1a20', f => { f.add(ell([0, 1.775, -.012], [.1, .1, .122]), .01); f.clip((x, y, z) => mx((z > .03 ? 1.768 : 1.735) - y, -9)); for (let i = 0; i < 9; i++) { const a = -1.35 + i * .3375; f.add(cap([sin(a) * .1, 1.785, -.012 + Math.cos(a) * .118], [sin(a) * .03, 1.873, -.012 + Math.cos(a) * .035], .005, .004), .004); } for (let i = 0; i < 4; i++) for (let k = 0; k < 18; k++) { const a = 1.25 + k / 18 * 3.78, b = 1.25 + (k + 1) / 18 * 3.78, q = .104 + i * .013, y = 1.745 - i * .03; f.add(cap([sin(a) * q, y, -.012 + Math.cos(a) * (q + .012)], [sin(b) * q, y, -.012 + Math.cos(b) * (q + .012)], .013, .013), .006); } f.add(cap([-.085, 1.772, .075], [0, 1.778, .124], .009, .012), .008); f.add(cap([.085, 1.772, .075], [0, 1.778, .124], .009, .012), .008); }),
    piece(...HD, .007, 4, 'gold', '#d9a53a', f => { both(s => horn(f, [[s * .012, 1.79, .125], [s * .075, 1.835, .135], [s * .135, 1.92, .118], [s * .135, 2.03, .085]], .0125, .004)); f.add(ell([0, 1.8, .128], [.022, .026, .01]), .008); }),
    veil('lacquer', '#7d0f0b', (x, y, z) => mx(y - (1.716 - abs(x) * .32 + mx(0, abs(x) - .045) * .9), 1.585 - y, mx(0, 1.632 - y) * 2.2 - z), (x, y, z) => .0075 + .0035 * mx(0, sin((y + abs(x) * .75) * 210)) * mn(1, abs(x) * 30) * (y > 1.66 ? 1 : .35) + .004 * Math.exp(-((x / .012) ** 2)) * (y > 1.665 ? 1 : 0), { pat: 'oni', trim: '#c9983a' }),
    piece([-.07, 1.6, .06], [.07, 1.72, .19], .0042, 4, 'lacquer', '#efe3c4', f => both(s => { const z = faceZ(s * .024, 1.64); horn(f, [[s * .024, 1.632, z + .004], [s * .031, 1.655, z + .019], [s * .034, 1.69, z + .02]], .0062, .0018); const z2 = faceZ(s * .012, 1.655); horn(f, [[s * .013, 1.66, z2 + .006], [s * .014, 1.64, z2 + .015]], .0042, .0014); }))],
    fit2: 1, bald: 1, cloth: [
      { bone: 4, at: [[.012, 1.8, -.12], [-.03, 1.795, -.115]], len: .42, rows: 8, col: '#8d1d17', w: .8 }, { bone: 4, at: [[.035, 1.8, -.115], [.0, 1.8, -.12]], len: .3, rows: 6, col: '#8d1d17', w: .8 },
      { bone: 0, at: [[-.075, 1.02, .135], [-.025, 1.02, .147], [.025, 1.02, .147], [.075, 1.02, .135]], len: .52, rows: 8, col: '#242c47', trim: '#b9a27a', w: 1.25 },
      { bone: 0, at: [[.07, 1.02, -.13], [.0, 1.02, -.142], [-.07, 1.02, -.13]], len: .56, rows: 8, col: '#1c2236', trim: '#b9a27a', w: 1.35 }] }),
  voss: o => ({ fit: [
    pants(o, .013, .15, '#2c3440', { mat: 'denim', pat: 'seams', break: 1, cuff: .052 }), boots(.27, '#2a1c13', '#4a3220'),
    { ...bx('top'), mat: 'leather', col: '#17110e', trim: '#7a5230', pat: 'emblem', hide: 1, r: RG.and(RG.torso(1.03, 1.545, .035), (x, y, z) => z < 0 ? -9 : (.052 + mx(0, y - 1.36) * .32 - abs(x)) * .9), t: (x, y, z) => .014 + (y > 1.49 ? .012 : 0) + (z > 0 && abs(x) < .09 ? .005 : 0) },
    belt(1.0, 1.045, '#15100c', 'leather', .024, '#8a7a5c'),
    { ...bx('top'), mat: 'metal', col: '#b9a47c', r: (x, y, z) => mx(abs(x) - .034, abs(y - 1.022) - .028, .05 - z), t: .034 },
    { ...bx('arms'), mat: 'leather', col: '#1c130d', trim: '#6b4429', hide: 1, r: RG.arm(.4, .54), t: (x, y) => .009 + .003 * sin(along(x, y) * 150) },
    { ...bx('leg'), mat: 'iron', col: '#4d4a46', r: (x, y, z) => mx(Math.hypot(abs(x) - .115, (y - .51) * .85) - .052, .0 - z), t: .036 },
    { ...bx('arms'), mat: 'iron', col: '#3c4148', pat: 'cyber', hide: 1, r: RG.arm(-.05, .54, -1), t: (x, y, z) => .013 + .007 * mx(0, sin(along(x, y) * 62)) + .004 * mx(0, sin(Math.atan2(z, across(x, y)) * 6)) + (along(x, y) < .08 ? .012 : 0) },
    piece([-.42, 1.38, -.14], [-.1, 1.72, .14], .0085, 8, 'iron', '#3c4148', f => { horn(f, [[-.2, 1.49, .0], [-.25, 1.56, .0], [-.28, 1.64, -.01]], .026, .003); horn(f, [[-.25, 1.45, .045], [-.31, 1.5, .06], [-.35, 1.56, .065]], .02, .003); horn(f, [[-.25, 1.45, -.05], [-.31, 1.5, -.065], [-.35, 1.56, -.07]], .02, .003); }),
    piece([-.11, 1.68, -.05], [.11, 1.77, .16], .0055, 4, 'metal', '#22262b', f => { f.add(ell([0, 1.727, .02], [.084, .05, .108]), .006); f.clip((x, y, z) => mx(abs(y - 1.727) - .022, .01 - z)); }),
    piece([-.11, 1.68, -.05], [.11, 1.77, .16], .005, 4, 'metal', '#0a1418', f => { f.add(ell([0, 1.727, .02], [.088, .054, .113]), .006); f.clip((x, y, z) => mx(abs(y - 1.728) - .009, .04 - z)); }, { pat: 'visor' }),
    { ...bx('top'), mat: 'leather', col: '#4a2d18', trim: '#2a1a0f', r: (x, y, z) => mx(RG.torso(1.09, 1.5, .0)(x, y), abs((x * -.72) + (y - 1.27) * .69) - .03), t: (x, y, z) => .026 + .006 * mx(0, sin((x + y) * 150)) }],
    cloth: [{ bone: 1, at: [[.145, 1.06, .02], [.135, 1.06, -.07], [.08, 1.06, -.12]], len: .56, rows: 7, col: '#3a2115', trim: '#6b4429', leather: 1, w: 1.15 }, { bone: 1, at: [[-.08, 1.06, -.12], [-.135, 1.06, -.07], [-.145, 1.06, .02]], len: .56, rows: 7, col: '#3a2115', trim: '#6b4429', leather: 1, w: 1.15 }] }),
  okoro: o => ({ fit: [
    pants(o, .006, .6, '#16130f', { top: 1.03 }),
    { ...bx('leg'), mat: 'leather', col: '#5a3217', trim: '#d9a53a', r: RG.y(.8, 1.05), t: (x, y, z) => .024 + .009 * mx(0, sin(Math.atan2(z, x) * 17)) * (y < .98 ? 1 : 0) },
    belt(1.0, 1.075, '#c08a26', 'gold', (x, y) => .03 + .004 * sin(y * 260)),
    { ...bx('top'), mat: 'cloth', col: '#c98b1d', trim: '#17130f', pat: 'kente', r: RG.and(RG.torso(1.03, 1.52, .06), (x, y) => abs((x - .02) * .8 - (y - 1.3) * .62) - .062), t: .013 },
    { ...bx('top'), mat: 'gold', col: '#d7a23a', r: RG.and((x, y, z) => Math.hypot(x, (y - 1.535) * .9, (z - .0) * .8) - .135, RG.y(1.405, 1.57), (x, y, z) => z < 0 ? 1.47 - y : -9), t: (x, y, z) => .011 + .006 * mx(0, sin(Math.hypot(x, y - 1.55) * 330)) },
    { ...bx('arms'), mat: 'gold', col: '#d7a23a', r: RG.or(RG.arm(.395, .53), RG.arm(.1, .135)), t: (x, y) => .01 + .005 * mx(0, sin(along(x, y) * 330)) },
    { ...bx('foot'), mat: 'gold', col: '#c9952f', trim: '#5a3217', r: RG.and(RG.y(.13, .47), (x, y, z) => -.03 - z), t: (x, y, z) => .013 + .007 * mx(0, 1 - abs(abs(x) - .118) * 50) },
    piece([-.3, 1.62, -.16], [.3, 2.12, .16], .0072, 4, 'gold', '#e0a93c', f => { for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, b = (k + 1) / 24 * 6.2832; for (const y of [1.785, 1.803]) f.add(cap([sin(a) * .092, y + .012 * Math.cos(a), .0 + Math.cos(a) * .113], [sin(b) * .092, y + .012 * Math.cos(b), Math.cos(b) * .113], .0095, .0095), .006); } for (let i = 0; i < 9; i++) { const a = (i - 4) * .33, L = i % 2 ? .13 : .19; horn(f, [[sin(a) * .1, 1.79 + Math.cos(a) * .06, -.06], [sin(a) * (.12 + L * .5), 1.8 + Math.cos(a) * (.07 + L * .5), -.075], [sin(a) * (.12 + L), 1.8 + Math.cos(a) * (.07 + L), -.08]], .015, .003); } f.add(ell([0, 1.81, .118], [.02, .026, .012]), .008); }),
    { ...bx('arms'), mat: 'gold', col: '#d7a23a', r: RG.arm(-.085, .085), t: (x, y, z) => .026 + .012 * saw(along(x, y) * 22) + .005 * mx(0, sin(Math.atan2(z, across(x, y)) * 9)) },
    ...[1, -1].map(s => piece(s > 0 ? [.1, 1.4, -.12] : [-.4, 1.4, -.12], s > 0 ? [.4, 1.66, .12] : [-.1, 1.66, .12], .008, s > 0 ? 5 : 8, 'gold', '#e0a93c', f => { for (let i = 0; i < 5; i++) { const a = (i - 2) * .5; horn(f, [[s * .215, 1.49, sin(a) * .045], [s * (.25 + .02 * Math.cos(a)), 1.54 + .015 * Math.cos(a), sin(a) * .075], [s * .275, 1.585 + .03 * Math.cos(a), sin(a) * .1]], .014, .003); } }))],
    cloth: [{ bone: 0, at: [[-.07, 1.03, .13], [-.024, 1.03, .143], [.024, 1.03, .143], [.07, 1.03, .13]], len: .6, rows: 8, col: '#c98b1d', trim: '#17130f', pat: 1, w: 1.05 }, { bone: 0, at: [[.08, 1.03, -.135], [0, 1.03, -.148], [-.08, 1.03, -.135]], len: .62, rows: 8, col: '#8c1f12', trim: '#d9a53a', pat: 1, w: 1.1 }, { bone: 2, at: [[.17, 1.49, -.06], [.12, 1.48, -.095], [.06, 1.47, -.11]], len: .46, rows: 7, col: '#c98b1d', trim: '#17130f', pat: 1, w: 1.2 }] }),
  sol: o => ({ fit: [
    { lo: [-.4, .08, -.24], hi: [.4, 1.56, .24], mat: 'suit', col: '#1d1b20', trim: '#7d1512', pat: 'seams', hide: 1, r: RG.or(RG.y(.1, 1.1), RG.torso(1.05, 1.5, .03)), t: (x, y, z) => .0062 },
    { ...bx('top'), mat: 'leather', col: '#6e1512', trim: '#c9a45c', r: RG.and(RG.torso(1.1, 1.46, -.01), (x, y, z) => abs(x) - (.075 + abs(y - 1.27) * .34)), t: (x, y, z) => .013 + .004 * mx(0, sin(y * 170)) },
    { ...bx('foot'), mat: 'leather', col: '#241a19', trim: '#7d1512', hide: 1, r: (x, y, z) => mx(-.03 - y, y - (.5 + (z > 0 ? .05 : 0))), t: (x, y) => .011 + (y < .03 ? .009 : 0) + (abs(saw(y * 11) - .5) < .13 && y > .12 ? .006 : 0) },
    { ...bx('arms'), mat: 'leather', col: '#241a19', trim: '#7d1512', hide: 1, r: RG.arm(.26, .54), t: (x, y) => .007 + (abs(saw(along(x, y) * 14) - .5) < .14 ? .005 : 0) },
    { ...bx('arms'), mat: 'metal', col: '#6d6a6b', trim: '#c9a45c', r: RG.arm(-.075, .19, -1), t: (x, y) => .02 + .01 * saw(along(x, y) * 15) },
    belt(1.0, 1.05, '#3a1d18', 'leather', .017, '#c9a45c'),
    { ...bx('leg'), mat: 'leather', col: '#3a1d18', trim: '#c9a45c', r: RG.and(RG.or(RG.y(.76, .785), RG.y(.69, .715)), RG.side(1)), t: .015 },
    { ...bx('top'), mat: 'cloth', col: '#9c1c16', hide: 1, r: RG.y(1.5, 1.578), t: (x, y, z) => .02 + .006 * sin(y * 150 + x * 30) },
    piece([-.2, 1.5, -.22], [.2, 1.98, .2], .0068, 4, 'cloth', '#7c1410', f => { f.add(ell([0, 1.735, -.03], [.118, .148, .139]), .01); f.add(cap([0, 1.79, -.04], [0, 1.88, .065], .075, .016), .05); f.add(ell([0, 1.58, -.035], [.115, .06, .11]), .06); f.sub(ell([0, 1.735, .0], [.098, .123, .14]), .004); f.clip((x, y, z) => mn(z - .042 - mx(0, y - 1.77) * .45, y - 1.625 + abs(x) * .3)); for (let i = 0; i < 4; i++) f.add(cap([-.1, 1.6 - i * .02, .05], [.1, 1.592 - i * .02, .055], .009, .009), .012); }),
    veil('cloth', '#4a0b0d', (x, y, z) => mx(y - (1.708 - abs(x) * .22 + mx(0, abs(x) - .04) * .5), 1.575 - y, mx(0, 1.632 - y) * 1.6 - .02 - z), (x, y, z) => .0055 + .0022 * sin((y - abs(x) * .55) * 260 + x * 30), { trim: '#c39a45' }),
    veil('gold', '#d0a045', (x, y, z) => mx(abs(y - 1.772 + abs(x) * .25) - .0095 + abs(x) * .06, abs(x) - .07, .02 - z), (x, y) => .005 + .004 * mx(0, 1 - abs(x) * 70)),
    { ...bx('arms'), mat: 'metal', col: '#6d6a6b', trim: '#c9a45c', r: RG.arm(-.075, .15, 1), t: (x, y) => .018 + .01 * saw(along(x, y) * 15) },
    piece([.1, 1.38, -.12], [.42, 1.7, .12], .008, 5, 'metal', '#8a8788', f => { for (let i = 0; i < 3; i++) horn(f, [[.21, 1.49, (i - 1) * .04], [.255, 1.545, (i - 1) * .055], [.27, 1.615, (i - 1) * .06]], .014, .002); })], bald: 1,
    cloth: [{ bone: 3, at: [[.05, 1.545, -.075], [.0, 1.545, -.09]], len: .78, rows: 12, col: '#9c1c16', w: 1.6 }, { bone: 3, at: [[.0, 1.54, -.09], [-.05, 1.54, -.075]], len: .64, rows: 10, col: '#9c1c16', w: 1.6 }, { bone: 0, at: [[.16, 1.01, .03], [.15, 1.01, -.05], [.1, 1.01, -.11]], len: .42, rows: 6, col: '#1d1b20', trim: '#7d1512', w: 1.2 }, { bone: 0, at: [[-.1, 1.01, -.11], [-.15, 1.01, -.05], [-.16, 1.01, .03]], len: .42, rows: 6, col: '#1d1b20', trim: '#7d1512', w: 1.2 }] }),
  dolan: o => ({ fit: [
    pants(o, .024, .16, '#3a372c', { break: 1, cuff: .062, mat: 'denim' }), boots(.24, '#1d1713', '#5b5348', { t: (x, y, z) => .017 + (y < .035 ? .013 : 0) + (y > .2 ? .008 : 0) + (z > .06 && y < .1 ? .007 : 0) }),
    { ...bx('top'), mat: 'leather', col: '#4a2d1a', trim: '#7b5433', hide: 1, r: RG.or(RG.and(RG.torso(1.0, 1.44, -.02), (x, y, z) => .02 - z, (x, y) => abs(x) - (.155 - mx(0, y - 1.25) * .32)), RG.and(RG.torso(1.0, 1.53, .01), (x, y, z) => abs(z < 0 ? abs(abs(x) - (y - 1.0) * .22) : abs(x) - .09) - .018)), t: .015 },
    belt(.995, 1.07, '#1d1713', 'leather', .03, '#7b5433'),
    { ...bx('top'), mat: 'iron', col: '#7a7266', r: (x, y, z) => mx(Math.hypot(x, y - 1.033) - .05, .05 - z), t: (x, y) => .046 + .006 * sin(Math.hypot(x, y - 1.033) * 240) },
    { ...bx('arms'), mat: 'iron', col: '#5f5a53', pat: 'rivet', r: RG.arm(-.075, .2, -1), t: (x, y) => .032 + .014 * saw(along(x, y) * 13) },
    { ...bx('arms'), mat: 'iron', col: '#57524c', pat: 'rivet', hide: 1, r: RG.arm(.29, .545, -1), t: (x, y) => .018 + .008 * saw(along(x, y) * 15) },
    { ...bx('arms'), mat: 'leather', col: '#2b1c12', trim: '#7b5433', hide: 1, r: RG.arm(.42, .54, 1), t: .012 },
    piece(...HD, .0078, 4, 'iron', '#6b655c', f => { f.add(ell([0, 1.775, -.008], [.102, .1, .122]), .01); f.clip((x, y, z) => (z > .02 ? 1.77 : 1.72) - y); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, b = (k + 1) / 24 * 6.2832; f.add(cap([sin(a) * .103, 1.775, -.008 + Math.cos(a) * .121], [sin(b) * .103, 1.775, -.008 + Math.cos(b) * .121], .012, .012), .006); } f.add(cap([0, 1.78, .118], [0, 1.88, .0], .012, .012), .008); f.add(cap([0, 1.88, .0], [0, 1.79, -.13], .012, .012), .008); f.add(cap([0, 1.778, .122], [0, 1.708, .137], .012, .009), .008); both(s => f.add(cap([s * .09, 1.795, .0], [s * .125, 1.8, .005], .036, .034), .012)); }, { pat: 'rivet' }),
    piece([-.36, 1.7, -.12], [.36, 2.08, .24], .0085, 4, 'lacquer', '#cdbb94', f => both(s => horn(f, [[s * .11, 1.8, .003], [s * .2, 1.81, .015], [s * .27, 1.875, .06], [s * .265, 1.985, .11]], .034, .005))),
    piece([-.42, 1.38, -.14], [-.1, 1.72, .14], .0085, 8, 'iron', '#5f5a53', f => { for (let i = 0; i < 3; i++) horn(f, [[-.225, 1.5, (i - 1) * .05], [-.28, 1.56, (i - 1) * .07], [-.31, 1.63, (i - 1) * .075]], .02, .003); })], bald: 1,
    cloth: [{ bone: 0, at: [[-.125, 1.01, .11], [-.045, 1.01, .16], [.045, 1.01, .16], [.125, 1.01, .11]], len: .54, rows: 7, col: '#4a2d1a', trim: '#7b5433', leather: 1, w: 1.08 }] }),
  yrsa: o => ({ fit: [
    pants(o, .012, .2, '#2c2f33', { cuff: .054, top: 1.04, mat: 'denim' }),
    boots(.4, '#4b3b2e', '#c9c4b6', { t: (x, y, z) => .014 + (y < .035 ? .012 : 0) + (y > .3 ? .014 + .009 * mx(0, sin(Math.atan2(z, abs(x) - .118) * 23 + y * 90)) : .004 * mx(0, sin((y + z * .5) * 130))) }),
    { ...bx('top'), mat: 'leather', col: '#232c34', trim: '#8fa8b6', hide: 1, r: RG.and(RG.torso(1.02, 1.4, -.02), (x, y, z) => z > 0 ? y - 1.402 + abs(abs(x) - .075) * .35 : y - 1.4), t: (x, y, z) => .011 + .005 * mx(0, sin(y * 150)) },
    { ...bx('top'), mat: 'iron', col: '#7d8c97', r: RG.and(RG.y(1.1, 1.475), (x, y, z) => .02 - z, (x, y) => abs(x) - (.13 - mx(0, y - 1.4) * .55 - mx(0, 1.24 - y) * .55)), soft: 1, t: (x, y) => .021 + .004 * mx(0, 1 - abs(x) * 60) + .004 * mx(0, sin((y + abs(x) * .5) * 95)) * (y < 1.27 ? 1 : 0) },
    belt(1.0, 1.075, '#3b2d22', 'leather', .024, '#9db4c0'),
    { ...bx('top'), mat: 'iron', col: '#8ea1ad', r: (x, y, z) => mx(Math.hypot(x, y - 1.037) - .046, .04 - z), t: (x, y) => .04 + .006 * sin(Math.hypot(x, y - 1.037) * 260) },
    { ...bx('arms'), mat: 'iron', col: '#74838e', pat: 'rivet', hide: 1, r: RG.arm(.33, .535), t: (x, y) => .012 + .007 * saw(along(x, y) * 15) },
    { ...bx('arms'), mat: 'cloth', col: '#cfd2cf', r: RG.arm(.29, .345), t: (x, y, z) => .016 + .01 * mx(0, sin(Math.atan2(z, across(x, y)) * 19 + along(x, y) * 160)) },
    { ...bx('arms'), mat: 'iron', col: '#74838e', trim: '#b9d6e4', r: RG.arm(-.08, .2, 1), t: (x, y) => .024 + .013 * saw(along(x, y) * 14) },
    { lo: [-.36, 1.36, -.24], hi: [.36, 1.66, .24], mat: 'cloth', col: '#d9dcd8', r: (x, y, z) => mx(1.44 - y + (z > 0 ? .055 - abs(x) * .3 : -.05), y - 1.585, along(x, y) - (x < 0 ? .1 : .035), across(x, y) < 0 && along(x, y) > .03 ? -across(x, y) - .05 : -1, z > 0 ? .045 - abs(x) : -1), t: (x, y, z) => .032 + .015 * mx(0, sin(x * 95 + z * 60 + 4 * sin(y * 70))) + .009 * sin((y * 1.3 + z) * 140 + x * 30) },
    piece([-.2, 1.7, -.2], [.2, 1.98, .2], .0066, 4, 'iron', '#a9bac5', f => { for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, b = (k + 1) / 24 * 6.2832, y = c => 1.783 + .022 * Math.cos(c), q = c => [sin(c) * .099, y(c), -.004 + Math.cos(c) * .119]; f.add(cap(q(a), q(b), .0085, .0085), .005); } f.add(ell([0, 1.812, .12], [.016, .026, .009]), .006); both(s => { for (let i = 0; i < 4; i++) horn(f, [[s * .098, 1.795 + i * .012, .02 - i * .016], [s * (.118 + i * .004), 1.83 + i * .014, -.03 - i * .02], [s * (.112 + i * .004), 1.86 + i * .022, -.095 - i * .016]], .009, .0025); }); })],
    cloth: [{ bone: 2, at: [[.17, 1.48, -.09], [.06, 1.475, -.14], [-.06, 1.475, -.14], [-.17, 1.48, -.09]], len: .74, rows: 9, col: '#3a4650', trim: '#cfd8dc', w: 1.25, tatter: 2 }, { bone: 0, at: [[-.075, 1.01, .13], [-.025, 1.01, .143], [.025, 1.01, .143], [.075, 1.01, .13]], len: .5, rows: 7, col: '#26323c', trim: '#9db4c0', w: 1.12 }] }),
  smelter: o => ({ fit: [
    pants(o, .02, .3, '#1b1613', { cuff: .06, pat: 'magma' }), boots(.34, '#2c2826', '#6b655c', { mat: 'iron', t: (x, y) => .02 + .008 * saw(y * 14) }),
    belt(1.0, 1.08, '#3a3531', 'iron', (x, y, z) => .034 + .008 * mx(0, sin(Math.atan2(z, x) * 14))),
    { ...bx('arms'), mat: 'iron', col: '#3f3a36', pat: 'rivet', r: RG.arm(-.09, .18), t: (x, y) => .036 + .016 * saw(along(x, y) * 13) },
    { ...bx('arms'), mat: 'iron', col: '#3f3a36', pat: 'magma', hide: 1, r: RG.arm(.3, .545), t: (x, y) => .018 + .01 * saw(along(x, y) * 13) },
    { ...bx('top'), mat: 'iron', col: '#3a3531', pat: 'magma', r: RG.and(RG.torso(1.24, 1.5, -.02), (x, y, z) => abs(x) - .15), t: (x, y) => .02 + .006 * sin(y * 90) },
    ...[1, -1].map(s => piece(s > 0 ? [.08, 1.38, -.18] : [-.5, 1.38, -.18], s > 0 ? [.5, 1.9, .16] : [-.08, 1.9, .16], .0095, s > 0 ? 5 : 8, 'iron', '#2a2522', f => { horn(f, [[s * .19, 1.5, -.02], [s * .26, 1.62, -.05], [s * .29, 1.8, -.06]], .036, .004); horn(f, [[s * .23, 1.47, .05], [s * .32, 1.54, .07], [s * .38, 1.66, .08]], .03, .004); horn(f, [[s * .25, 1.44, -.06], [s * .35, 1.5, -.09], [s * .43, 1.6, -.1]], .028, .004); }, { pat: 'magma' })),
    piece(...HD, .008, 4, 'iron', '#2a2522', f => { for (let i = 0; i < 7; i++) { const a = (i - 3) * .42, L = [.1, .15, .12, .2, .12, .15, .1][i]; horn(f, [[sin(a) * .07, 1.81 + .03 * Math.cos(a), .03 - abs(a) * .03], [sin(a) * (.08 + L * .4), 1.83 + Math.cos(a) * (.03 + L * .5), .0 - abs(a) * .03], [sin(a) * (.08 + L * .75), 1.83 + Math.cos(a) * (.03 + L), -.05 - abs(a) * .02]], .026, .004); } }, { pat: 'magma' }),
    piece([-.12, 1.56, -.05], [.12, 1.74, .19], .006, 4, 'iron', '#35302c', f => { f.add(ell([0, 1.655, .03], [.086, .072, .108]), .01); f.add(ell([0, 1.625, .1], [.045, .03, .038]), .02); f.clip((x, y, z) => mx(y - (1.7 - abs(x) * .15), -.03 - z)); }, { pat: 'hotslit' })],
    cloth: [{ bone: 0, at: [[-.1, 1.02, .13], [-.035, 1.02, .155], [.035, 1.02, .155], [.1, 1.02, .13]], len: .5, rows: 7, col: '#191411', trim: '#ff6a1a', w: 1.1, tatter: 1 }, { bone: 0, at: [[.1, 1.02, -.14], [0, 1.02, -.155], [-.1, 1.02, -.14]], len: .58, rows: 7, col: '#191411', trim: '#ff6a1a', w: 1.1, tatter: 1 }] }),
};

/* ---------- swinging cloth ---------- */
class Cloth {
  constructor(d, bones) {
    this.d = d; this.bones = bones; const C = this.C = d.at.length, R = this.R = d.rows, n = C * (R + 1); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.seg = d.len / R; this.fresh = true;
    this.a = d.at.map(p => V(...p).sub(boneBind[d.bone])); this.gap = []; for (let c = 1; c < C; c++) this.gap.push(this.a[c].distanceTo(this.a[c - 1]));
    const K = 3, cols = this.cols = (C - 1) * K + 1, rows = this.rows = R * 2 + 1, g = new THREE.BufferGeometry(); this.pos = new Float32Array(cols * rows * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3));
    const uv = [], I = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) uv.push(c / (cols - 1), r / (rows - 1)); for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c; I.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, clothTex(d)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  step(dt, caps, floor = .015) {
    const { C, R, p, q, a, bones, d, seg } = this, B = bones[d.bone], M = B.matrixWorld, w = V(), h = mn(dt, 1 / 40), S = M.getMaxScaleOnAxis(); let far = this.fresh;
    for (let c = 0; c < C; c++) { w.copy(a[c]).applyMatrix4(M); if (Math.hypot(w.x - p[c * 3], w.y - p[c * 3 + 1]) > .7) far = true; p[c * 3] = w.x; p[c * 3 + 1] = w.y; p[c * 3 + 2] = w.z; }
    if (far) { for (let r = 1; r <= R; r++) for (let c = 0; c < C; c++) { const i = (r * C + c) * 3; p[i] = p[c * 3]; p[i + 1] = p[c * 3 + 1] - r * seg * S; p[i + 2] = p[c * 3 + 2]; } q.set(p); this.fresh = false; }
    const damp = d.leather ? .9 : .945, g = (d.leather ? 17 : 13) * h * h, t = performance.now() * .001;
    for (let i = C * 3; i < p.length; i += 3) { const vx = (p[i] - q[i]) * damp, vy = (p[i + 1] - q[i + 1]) * damp, vz = (p[i + 2] - q[i + 2]) * damp; q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; p[i] += mx(-.075, mn(.075, vx)) + sin(t * 1.7 + i) * .00012; p[i + 1] += mx(-.075, mn(.075, vy)) - g; p[i + 2] += mx(-.075, mn(.075, vz)); }
    const link = (i, j, L, fix) => { const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-5, e = (l - L) / l * (fix ? 1 : .5); p[j] -= x * e; p[j + 1] -= y * e; p[j + 2] -= z * e; if (!fix) { p[i] += x * e; p[i + 1] += y * e; p[i + 2] += z * e; } };
    for (let k = 0; k < 4; k++) {
      for (let r = 1; r <= R; r++) for (let c = 0; c < C; c++) { link(((r - 1) * C + c) * 3, (r * C + c) * 3, seg * S, r === 1); if (c) link((r * C + c - 1) * 3, (r * C + c) * 3, this.gap[c - 1] * S * (1 + (d.w - 1) * r / R), false); }
      for (let i = C * 3; i < p.length; i += 3) { for (const s of caps) { const bx = s[3] - s[0], by = s[4] - s[1], bz = s[5] - s[2], px = p[i] - s[0], py = p[i + 1] - s[1], pz = p[i + 2] - s[2]; let u = (px * bx + py * by + pz * bz) / s[7]; u = u < 0 ? 0 : u > 1 ? 1 : u; const x = px - bx * u, y = py - by * u, z = pz - bz * u, l = x * x + y * y + z * z; if (l < s[6] * s[6] && l > 1e-8) { const e = s[6] / Math.sqrt(l) - 1; p[i] += x * e; p[i + 1] += y * e; p[i + 2] += z * e; } } if (p[i + 1] < floor) { p[i + 1] = floor; q[i] = p[i]; q[i + 2] = p[i + 2]; } }
    }
    // smooth surface from the coarse net
    const cr = (a, b, c, e, t) => .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t), { cols, rows, pos } = this, at = (r, c, j) => p[(mn(R, mx(0, r)) * C + mn(C - 1, mx(0, c))) * 3 + j]; let o = 0;
    for (let r = 0; r < rows; r++) { const rr = r >> 1, rt = r & 1 ? .5 : 0; for (let c = 0; c < cols; c++) { const cc = mn(C - 2, c / 3 | 0), ct = c / 3 - cc; for (let j = 0; j < 3; j++) { const f = k => cr(at(k, cc - 1, j), at(k, cc, j), at(k, cc + 1, j), at(k, cc + 2, j), ct); pos[o++] = rt ? .5 * f(rr) + .5 * f(rr + 1) : f(rr); } } }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
function clothTex(d) {
  if (d.img) return new THREE.MeshStandardMaterial({ map: atex(d.art, d.img, 1), color: d.dye || '#ffffff', emissive: d.lit || '#000000', emissiveMap: d.lit ? atex(d.art, d.img, 1) : null, side: THREE.DoubleSide, roughness: d.leather ? .6 : .88, alphaTest: d.tatter ? .5 : 0, envMapIntensity: .7 });
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = d.col; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,240,210,.05)'; g.fillRect(Math.random() * 128, Math.random() * 256, d.leather ? 3 : 1, d.leather ? 3 : 7); }
  if (d.pat) for (let y = 0; y < 256; y += 32) { g.fillStyle = y % 64 ? 'rgba(20,10,5,.75)' : 'rgba(150,25,12,.85)'; for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 16, y + 22); g.lineTo(x + 32, y + 6); g.lineTo(x + 32, y + 13); g.lineTo(x + 16, y + 29); g.lineTo(x, y + 13); g.fill(); } }
  d.draw?.(g); if (d.trim) { g.strokeStyle = d.trim; g.lineWidth = 9; g.strokeRect(5, -20, 118, 269); } const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(.2, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = q; g.fillRect(0, 0, 128, 256);
  if (d.tatter) { g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < 128; x += 9) { const h = 20 + Math.random() * 70; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 4, 256 - h); g.lineTo(x + 9, 256); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: d.leather ? .55 : .85, alphaTest: d.tatter ? .4 : 0, envMapIntensity: .7, metalness: d.metal || 0, emissive: d.glow ? 0xffffff : d.tatter === 1 && !d.skin ? 0x3a0e00 : 0, emissiveMap: d.glow ? glowTex(d) : null, emissiveIntensity: d.power || 1 });
}

function glowTex(d) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256); d.glow(g); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }

/* ---------- weapons: origin at the grip, blade runs along +z, cutting edge toward +x ---------- */
const MT = { steel: () => new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: 1, roughness: .2, envMapIntensity: 1.9, side: THREE.DoubleSide }), edge: () => new THREE.MeshStandardMaterial({ color: 0xf6f8fa, metalness: .9, roughness: .12, envMapIntensity: 2.4, side: THREE.DoubleSide }), iron: (c = 0x4b4743) => new THREE.MeshStandardMaterial({ color: c, metalness: .85, roughness: .5, envMapIntensity: 1.2 }), wood: (c = 0x4a2c18) => new THREE.MeshStandardMaterial({ color: c, roughness: .6 }), gold: () => new THREE.MeshStandardMaterial({ color: 0xd7a23a, metalness: 1, roughness: .28, envMapIntensity: 1.6 }), wrap: c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 }), hot: () => new THREE.MeshStandardMaterial({ color: 0x40170a, emissive: 0xff5a12, emissiveIntensity: 1.7, roughness: .6 }) };
const rod = (r0, r1, z0, z1, m, n = 12) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, n); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); return new THREE.Mesh(g, m); };
function blade(outline, th, m, bevel = .004) { // outline points are [z, x]
  const s = new THREE.Shape(); outline.forEach(([z, x], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .5, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -th / 2); g.rotateX(Math.PI / 2); const me = new THREE.Mesh(g, m); return me;
}
const arcPts = (z0, z1, x, w, bow, n = 14) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, z = z0 + (z1 - z0) * t, c = x - bow * t * t, ww = w * (t > .9 ? (1 - t) / .1 * .8 + .02 : 1); a.push([z, c + ww * .5]); b.unshift([z + (t > .9 ? .01 : 0), c - w * .5]); } return a.concat(b); };
const WEAPON = {
  katana() {
    const g = new THREE.Group(), bl = blade(arcPts(.12, .86, .004, .03, .055), .004, MT.steel()), ed = blade(arcPts(.12, .85, .017, .006, .055), .0025, MT.edge(), .001); g.add(bl, ed, rod(.034, .034, .098, .107, MT.gold(), 20), rod(.0145, .0135, -.17, .1, MT.wrap(0x15151b)));
    for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(.0145, .0028, 5, 10), MT.wrap(0x7d1713)); d.position.z = -.15 + i * .028; d.rotation.x = .5 * (i % 2 ? 1 : -1); g.add(d); }
    const saya = new THREE.Group(), sm = new THREE.Mesh(blade(arcPts(0, .78, 0, .044, .055), .02, MT.wood()).geometry, new THREE.MeshStandardMaterial({ color: 0x0d0d11, roughness: .18, envMapIntensity: 1.4 })); saya.add(sm, rod(.026, .026, .0, .02, MT.gold()));
    return { g, r0: .14, len: .86, two: -.12, rest: { b: 0, p: [.175, 1.07, .1], d: [.1, -.42, -.9], back: .1, x: [0, 1, 0] }, fixed: [{ g: saya, b: 0, p: [.175, 1.07, .1], d: [.1, -.42, -.9], x: [0, 1, 0] }] };
  },
  spear() {
    const g = new THREE.Group(); g.add(rod(.0135, .0125, -.72, .84, MT.wood(0x3b2113))); const m = MT.gold(); for (const z of [-.7, -.2, .3, .8]) g.add(rod(.018, .018, z, z + .035, m)); g.add(rod(.024, .016, .835, .88, m));
    g.add(blade([[.87, .012], [.93, .038], [.99, .042], [1.08, .026], [1.2, 0], [1.08, -.026], [.99, -.042], [.93, -.038], [.87, -.012]], .006, MT.steel(), .003), blade([[.9, .003], [1.17, .001], [1.17, -.001], [.9, -.003]], .013, MT.edge(), .001));
    const tm = MT.wrap(0x9c1c12); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.007, .1, 5), tm), a = i / 9 * 6.283; c.position.set(Math.cos(a) * .024, Math.sin(a) * .024, .8); c.rotation.set(Math.PI / 2 + Math.sin(a) * .35, 0, -Math.cos(a) * .35); g.add(c); }
    return { g, r0: .3, len: 1.2, two: -.42, rest: { b: 2, p: [.0, 1.32, -.175], d: [-.5, .86, 0], x: [0, 0, -1] } };
  },
  kama() {
    const mk = () => { const g = new THREE.Group(); g.add(rod(.013, .012, -.1, .27, MT.wood(0x2a1712))); const pts = [], bk = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 1.75, r = .2 - t * .02; pts.push([.235 + Math.sin(a) * .06 - t * .05, Math.sin(a * .9) * r * 1.08]); bk.unshift([.275 + Math.sin(a) * .07 * (1 - t) - t * .068, Math.sin(a * .9) * r * 1.09]); } g.add(blade(pts.concat(bk), .004, MT.steel(), .002), rod(.019, .019, .225, .285, MT.gold())); for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(.0135, .003, 5, 10), MT.wrap(0x9c1c16)); d.position.z = -.07 + i * .025; g.add(d); } return g; };
    return { g: mk(), g2: mk(), r0: .1, len: .34, rest: { b: 0, p: [-.13, 1.02, -.15], d: [-.45, -.85, -.1], x: [-.8, .4, 0] }, rest2: { b: 0, p: [.13, 1.02, -.15], d: [.45, -.85, -.1], x: [.8, .4, 0] } };
  },
  hammer() {
    const g = new THREE.Group(), im = MT.iron(0x59534c); g.add(rod(.019, .017, -.36, .62, MT.wood(0x5a3a20)));
    const hd = new THREE.Shape(); const w = .075; hd.moveTo(-w, -w + .02); hd.lineTo(-w + .02, -w); hd.lineTo(w - .02, -w); hd.lineTo(w, -w + .02); hd.lineTo(w, w - .02); hd.lineTo(w - .02, w); hd.lineTo(-w + .02, w); hd.lineTo(-w, w - .02); hd.closePath();
    const hg = new THREE.ExtrudeGeometry(hd, { depth: .24, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 2 }); hg.translate(0, 0, -.12); hg.rotateY(Math.PI / 2); const hm = new THREE.Mesh(hg, im); hm.position.z = .64; g.add(hm);
    for (const x of [-.075, .075]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.02, .175, .175), MT.iron(0x8a7a5c)); b.position.set(x, 0, .64); g.add(b); } g.add(rod(.03, .03, .5, .56, MT.iron(0x8a7a5c)), rod(.024, .024, -.37, -.33, MT.iron())); for (let i = 0; i < 6; i++) g.add(rod(.0215, .0215, -.26 + i * .04, -.235 + i * .04, MT.wrap(0x2b1c12)));
    return { g, r0: .4, len: .7, two: -.26, rest: { b: 2, p: [.1, 1.3, -.21], d: [-.5, -.86, 0], x: [0, 0, -1] } };
  },
  chain() {
    const g = new THREE.Group(), hook = new THREE.Group(), im = MT.iron(0x7d776d), pts = [], bk = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * 3.6; pts.push([.05 + Math.sin(a) * .065, .045 - Math.cos(a) * .055]); bk.unshift([.05 + Math.sin(a) * .045 * (1 - t * .4), .045 - Math.cos(a) * .034]); } hook.add(blade(pts.concat(bk), .012, MT.steel(), .003), rod(.017, .014, -.03, .03, im)); g.add(rod(.014, .014, -.06, .06, im));
    const lg = new THREE.TorusGeometry(.017, .0052, 6, 10); lg.scale(1, 1.5, 1); const N = 34, links = new THREE.InstancedMesh(lg, im, N); links.frustumCulled = false; links.castShadow = true;
    const coil = new THREE.InstancedMesh(lg, im, 46), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(); for (let i = 0; i < 46; i++) { const a = i * .42, r = .052; const c = V(Math.cos(a) * r, Math.sin(a) * r, i * .0034 - .08); q.setFromAxisAngle(V(0, 0, 1), a); q2.setFromAxisAngle(V(0, 1, 0), i % 2 ? 1.4 : .2); coil.setMatrixAt(i, M.compose(c, q.clone().multiply(q2), V(1, 1, 1))); } coil.castShadow = true; coil.frustumCulled = false;
    return { g, r0: .3, len: 1.25, chain: { hook, links, N }, rest: { b: 0, p: [-.19, .98, .0], d: [0, -1, 0], x: [1, 0, 0] }, fixed: [{ g: coil, b: 6, p: [.185 + .43 * A45, 1.465 - .43 * A45, -.015], d: [A45, -A45, 0], x: [0, 0, 1] }] };
  },
  axe() {
    const g = new THREE.Group(), im = MT.iron(0x6d7a84), f = (s, k) => { const top = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; top.push([.66 + t * (.15 + .035 * Math.abs(t)) * k, s * (.055 + (.165 - .045 * t * t) * k)]); } return [[.7, s * .012], ...top.reverse(), [.62, s * .012]]; };
    g.add(rod(.018, .0165, -.4, .8, MT.wood(0x4a3a2c)), blade(f(1, 1), .009, MT.steel(), .004), blade(f(-1, .62), .009, MT.steel(), .004)); // a broad blade in front, a smaller one behind
    const edge = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1; edge.push([.66 + t * (.15 + .035 * Math.abs(t)), .055 + .165 - .045 * t * t + .004]); } for (let i = 12; i >= 0; i--) { const t = i / 12 * 2 - 1; edge.push([.66 + t * (.142 + .035 * Math.abs(t)), .055 + .148 - .045 * t * t]); } g.add(blade(edge, .004, MT.edge(), .001));
    const rune = new THREE.MeshStandardMaterial({ color: 0x0a2a3a, emissive: 0x4fd0ff, emissiveIntensity: 1.8 }); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.006, .022, .03), rune); r.position.set(.085 + i * .032, 0, .66 + (i % 2 ? .012 : -.012)); r.rotation.y = .5 * (i - 1); g.add(r); }
    g.add(rod(.03, .03, .59, .73, im), rod(.022, .004, .8, .9, MT.steel()), rod(.025, .025, -.42, -.38, im)); for (let i = 0; i < 7; i++) g.add(rod(.0205, .0205, -.28 + i * .04, -.252 + i * .04, MT.wrap(0x26303a)));
    return { g, r0: .42, len: .82, two: -.27, rest: { b: 2, p: [.1, 1.3, -.21], d: [-.5, -.86, 0], x: [0, 0, -1] } };
  },
  slag() {
    const g = new THREE.Group(), o = []; for (let i = 0; i <= 9; i++) o.push([.12 + i * .095, .055 + (i % 2) * .014 - i * .002]); o.push([1.1, 0]); for (let i = 9; i >= 0; i--) o.push([.12 + i * .095, -.055 - ((i + 1) % 2) * .014 + i * .002]); g.add(blade(o, .02, MT.hot(), .006), blade([[.12, .022], [1.0, .012], [1.0, -.012], [.12, -.022]], .036, MT.iron(0x25211f), .003), rod(.02, .02, -.24, .12, MT.iron(0x25211f)), blade([[.09, .13], [.13, .13], [.13, -.13], [.09, -.13]], .03, MT.iron(0x25211f)));
    return { g, r0: .2, len: 1.08, two: -.16, rest: { b: 2, p: [.1, 1.5, -.19], d: [-.42, -.9, 0], x: [0, 0, -1] } };
  }
};
const RIM = new THREE.Matrix4(); // orientation helper: z along d, x toward hint
const aimQ = (d, x, out) => { const z = _.t.copy(d).normalize(), X = V().copy(x).addScaledVector(z, -x.dot(z)).normalize(), Y = V().crossVectors(z, X); return out.setFromRotationMatrix(RIM.makeBasis(X, Y, z)); };

class Arms { // holds a fighter's weapon: worn, drawn, or in flight
  constructor(kind, bones, group, look, id) {
    PAL = look?.wpn || null; const w = this.w = artArm(kind, look, id) || WEAPON[kind](); PAL = null; if (look?.forge) for (const g of [w.g, w.g2]) if (g) look.forge(g, w); this.kind = kind; this.bones = bones; this.group = group; this.draw = 0; this.gone = 0; group.add(w.g); if (w.g2) group.add(w.g2); this.parts = [w.g, w.g2].filter(Boolean); this.shadow(w.g); if (w.g2) this.shadow(w.g2);
    for (const f of w.fixed || []) { bones[f.b].add(f.g); f.g.position.set(...f.p).sub(boneBind[f.b]); aimQ(V(...f.d), V(...f.x), f.g.quaternion); this.shadow(f.g); }
    if (w.chain) { this.rope = Array.from({ length: 18 }, () => ({ p: V(), q: V() })); this.fresh = true; scene.add(w.chain.links); scene.add(w.chain.hook); this.shadow(w.chain.hook); }
    const T = 30, g = new THREE.BufferGeometry(); this.T = T; this.tp = new Float32Array(T * 2 * 3); this.tc = new Float32Array(T * 2 * 4); g.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.tc, 4)); const I = []; for (let i = 0; i < T - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    this.trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.trail.frustumCulled = false; scene.add(this.trail); this.hist = [];
  }
  shadow(g) { g.traverse(m => { if (m.isMesh) m.castShadow = true; }); }
  dispose() { const c = this.w.chain; for (const o of [this.trail, c && c.links, c && c.hook]) if (o) { scene.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } }
  // side: which hand holds it ('R' normally, 'L' when mirrored); dir vectors are root space
  place(side, dt, reach, tipAt) {
    const { w, bones, draw } = this, s = side === 'R' ? -1 : 1, one = (g, rest, sd, hand) => {
      const held = hand === (side === 'R' ? 10 : 7) && WPN.on, grip = held ? WPN.p.clone() : _.p.set(sd * A45 * (.07 - .022), -A45 * (.07 + .022), 0).applyQuaternion(bones[hand].quaternion).add(bones[hand].position).clone(), hq = new THREE.Quaternion(), dz = V(0, 0, 1).applyQuaternion(bones[hand].quaternion), dx = V(sd * A45, -A45, 0).applyQuaternion(bones[hand].quaternion); aimQ(dz, dx, hq); if (held) hq.slerp(WPN.q, WPN.w);
      const b = bones[rest.b], d = V(...rest.d), rp = V(...rest.p); if (rest.back) rp.addScaledVector(d.clone().normalize(), -rest.back); rp.sub(boneBind[rest.b]).applyQuaternion(b.quaternion).add(b.position); const rq = aimQ(d.applyQuaternion(b.quaternion), V(...rest.x).applyQuaternion(b.quaternion), new THREE.Quaternion()), k = draw * draw * (3 - 2 * draw);
      g.position.lerpVectors(rp, grip, k); g.quaternion.slerpQuaternions(rq, hq, k); g.visible = this.gone <= 0 || g === w.g2;
    };
    one(w.g, w.rest, s, side === 'R' ? 10 : 7); if (w.g2) one(w.g2, w.rest2, -s, side === 'R' ? 7 : 10); this.group.updateMatrixWorld(true);
    if (w.chain) this.chain(dt, reach, tipAt);
  }
  tip(l = this.w.len) { if (this.w.chain) return this.w.chain.hook.position.clone(); return V(0, 0, l).applyMatrix4(this.w.g.matrixWorld); }
  chain(dt, reach, tipAt) {
    const { links, hook, N } = this.w.chain, R = this.rope, on = this.draw > .25, h = V(0, 0, .05).applyMatrix4(this.w.g.matrixWorld); links.visible = hook.visible = on; if (!on) { this.fresh = true; return; }
    if (this.fresh) { R.forEach((n, i) => { n.p.copy(h); n.p.y -= i * .02; n.q.copy(n.p); }); this.fresh = false; }
    const L = (tipAt ? mx(.25, h.distanceTo(tipAt)) * 1.04 : .62) / (R.length - 1);
    R[0].p.copy(h); for (let i = 1; i < R.length; i++) { const n = R[i], v = n.p.clone().sub(n.q).multiplyScalar(.92); n.q.copy(n.p); n.p.add(v); n.p.y -= .0024; if (tipAt) n.p.lerp(V().lerpVectors(h, tipAt, i / (R.length - 1)).add(V(0, sin(i * .9 + performance.now() * .03) * .02 * (1 - reach), 0)), .3 + .4 * reach); }
    if (tipAt) R[R.length - 1].p.copy(tipAt); for (let k = 0; k < 6; k++) for (let i = 1; i < R.length; i++) { const a = R[i - 1].p, b = R[i].p, d = b.clone().sub(a), l = d.length() || 1e-4; if (l > L || !tipAt) b.addScaledVector(d, (L - l) / l); if (b.y < .03) b.y = .03; }
    const cv = new THREE.CatmullRomCurve3(R.map(n => n.p)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(); for (let i = 0; i < N; i++) { const u = (i + .5) / N; q.setFromUnitVectors(V(0, 1, 0), cv.getTangent(u)); q2.setFromAxisAngle(V(0, 1, 0), i % 2 ? 1.57 : 0); links.setMatrixAt(i, M.compose(cv.getPoint(u), q.multiply(q2), V(1, 1, 1))); } links.instanceMatrix.needsUpdate = true;
    const e = R[R.length - 1].p; hook.position.copy(e); hook.quaternion.setFromUnitVectors(V(0, 0, 1), e.clone().sub(R[R.length - 3].p).normalize());
  }
  streak(on, a, b, color) { // glowing arc behind a fast strike
    if (on) this.hist.unshift([a, b]); else if (this.hist.length) this.hist.pop(); if (this.hist.length > 9) this.hist.length = 9; const n = this.hist.length; this.trail.visible = n > 1; if (n < 2) return;
    const H = this.hist, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), L = Math.min(n - 1, 8);
    for (let i = 0; i < this.T; i++) { const u = i / (this.T - 1) * L, k = Math.min(n - 2, u | 0), t = u - k, q = j => H[Math.max(0, Math.min(n - 1, k + j))], f = Math.pow(1 - i / (this.T - 1), 1.8) * .42; for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 3, c = (i * 2 + j) * 4, w = [q(-1)[j], q(0)[j], q(1)[j], q(2)[j]]; this.tp[o] = cr(w[0].x, w[1].x, w[2].x, w[3].x, t); this.tp[o + 1] = cr(w[0].y, w[1].y, w[2].y, w[3].y, t); this.tp[o + 2] = cr(w[0].z, w[1].z, w[2].z, w[3].z, t); this.tc[c] = color[0]; this.tc[c + 1] = color[1]; this.tc[c + 2] = color[2]; this.tc[c + 3] = j ? f : f * .08; } }
    this.trail.geometry.attributes.position.needsUpdate = this.trail.geometry.attributes.color.needsUpdate = true;
  }
}
