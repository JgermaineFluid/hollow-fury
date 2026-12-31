// Fighters dressed in the outfits modelled in Blender from the concept paintings (game/art/*.js, built by tools/art).
// One mesh and one set of textures per fighter: colour, relief, shine, and glow where something burns.
window.ART = window.ART || {};
const artTex = {}; function atex(id, k, srgb) { const n = id + k; if (artTex[n]) return artTex[n]; const src = ART[id].tex[k] || ART[id].cl[k]; if (!src) return null; const t = new THREE.TextureLoader().load(src); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 6; return artTex[n] = t; }
function artGeo(e) {
  const p = Float32Array.from(unpack(e.p, Int16Array), v => v / 16000), g = new THREE.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(a, n)); at('position', p, 3); at('normal', Float32Array.from(unpack(e.nr, Int8Array), v => v / 127), 3); at('uv', Float32Array.from(unpack(e.u, Uint16Array), v => v / 65535), 2);
  if (e.si) { at('skinIndex', Uint16Array.from(unpack(e.si, Uint8Array)), 4); at('skinWeight', Float32Array.from(unpack(e.sw, Uint8Array), v => v / 255), 4); } at('aSway', e.sy ? Float32Array.from(unpack(e.sy, Uint8Array), v => v / 255) : new Float32Array(p.length / 3), 1); g.setIndex(new THREE.BufferAttribute(unpack(e.i, e.n > 65535 ? Uint32Array : Uint16Array), 1)); return g;
}
function artMat(id, alt = 0) {
  const E = atex(id, 'E', 1), O = atex(id, 'O'), m = new THREE.MeshStandardMaterial({ map: atex(id, 'C', 1), normalMap: atex(id, 'N'), roughnessMap: O, metalnessMap: O, roughness: 1, metalness: 1, envMapIntensity: 1.25, side: THREE.DoubleSide, emissiveMap: E, emissive: E ? 0xffffff : 0, emissiveIntensity: E ? 1.9 : 1 });
  const u = { uIce: ICE, uTm: TIME, uLag: LAG, uAlt: { value: alt } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;attribute float aSway;uniform float uTm;uniform vec3 uLag;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;if(aSway>0.){float q=aSway,ph=position.x*7.+position.z*3.;transformed+=q*(vec3(sin(uTm*2.1+ph+q*2.),.35*sin(uTm*1.7+ph*1.3+q*3.),cos(uTm*1.5+ph))*.012+uLag*q);}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_NOISE + 'uniform float uIce,uAlt;').replace('#include <map_fragment>', `#include <map_fragment>
if(uAlt>.5){vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));vec3 k=c-l;float a=uAlt<1.5?2.3:uAlt<2.5?0.:uAlt<3.5?.7:uAlt<4.5?-.9:uAlt<5.5?3.1:uAlt<6.5?1.5:-1.8;float cs=cos(a),sn=sin(a);vec3 ax=vec3(.57735);k=k*cs+cross(ax,k)*sn;diffuseColor.rgb=max(vec3(0.),uAlt>1.5&&uAlt<2.5?vec3(l)*mix(.7,1.5,smoothstep(.02,.3,l)):l+k);}`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + ICED);
  }; m.customProgramCacheKey = () => 'artwear' + (E ? 'e' : ''); return m;
}
// the skin that the outfit always covers is left out: less to draw, and nothing can poke through
const artBits = s => { const b = unpack(s, Uint8Array); return i => b[i >> 3] >> (i & 7) & 1; };
function artCut(id, g) {
  const a = ART[id], e = BODIES[id], p = g.body.attributes.position.array, I = unpack(e.i, Uint16Array), hid = artBits(a.hide), B = [], H = []; for (let i = 0; i < I.length; i += 3) { if (hid(i / 3) || mn(p[I[i] * 3 + 1], p[I[i + 1] * 3 + 1], p[I[i + 2] * 3 + 1]) > 1.512) continue; (i < e.nb ? B : H).push(I[i], I[i + 1], I[i + 2]); } g.body.setIndex(B); g.hand = cutFrom(g.hand); g.hand.setIndex(H);
  const J = unpack(HEADS[id].geo.head.i, Uint16Array), hh = artBits(a.hideHead), q = g.realHead.attributes.position.array, K = []; for (let i = 0; i < J.length; i += 3) if (!hh(i / 3) && mn(q[J[i] * 3 + 1], q[J[i + 1] * 3 + 1], q[J[i + 2] * 3 + 1]) > 1.497) K.push(J[i], J[i + 1], J[i + 2]); g.realHead = cutFrom(g.realHead); g.realHead.setIndex(K);
}
const artW = (id, name) => new THREE.Mesh(artGeo(ART[id][name]), artMat(id)), artGroup = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
/* what hangs loose on each fighter, and the weapons they carry */
const front = (x0, x1, y, z, img, x = {}) => ({ bone: 0, at: [0, 1, 2, 3].map(i => { const X = x0 + (x1 - x0) * i / 3; return [X, y, z - X * X * 1.6]; }), rows: 8, w: 1.08, img, skin: 1, ...x });
const BACKREST = { b: 2, p: [.1, 1.3, -.23], d: [-.5, -.86, 0], x: [0, 0, -1] };
const ARTWEAR = {
  ronin: { wear: { bald: 1, cloth: [{ bone: 2, cape: 1, at: [[.245, 1.47, -.035], [.18, 1.505, -.10], [.09, 1.50, -.135]], len: .86, rows: 11, w: 1.5, img: 'cape', tatter: 1, skin: 1 }] },
    kind: 'katana', arm: () => ({ g: artGroup(artW('ronin', 'blade')), r0: .14, len: .86, two: -.12, rest: { b: 0, p: [.195, 1.07, .1], d: [.12, -.5, -.86], back: .1, x: [0, 1, 0] }, fixed: [{ g: artGroup(artW('ronin', 'saya')), b: 0, p: [.195, 1.07, .1], d: [.12, -.5, -.86], x: [0, 1, 0] }] }) },
  voss: { wear: { bald: 1 }, kind: 'chain', arm: () => { const w = WEAPON.chain(), hook = artGroup(artW('voss', 'hook')); w.chain.hook = hook; return { ...w, g: artGroup(artW('voss', 'grip')) }; } },
  okoro: { wear: { bald: 1, cloth: [front(-.02, .085, 1.03, .195, 'kente', { len: .42 }), front(-.085, .0, 1.0, .172, 'flame', { len: .66, rows: 9, w: 1.2, tatter: 1 })] },
    kind: 'spear', arm: () => ({ g: artGroup(artW('okoro', 'spear')), r0: .3, len: 1.2, two: -.42, rest: { b: 2, p: [.0, 1.32, -.19], d: [-.5, .86, 0], x: [0, 0, -1] } }) },
  sol: { wear: { bald: 1, cloth: [front(-.055, .055, 1.05, .175, 'tab', { len: .52, w: 1.15 }), { bone: 3, at: [[.07, 1.535, -.075], [.02, 1.54, -.095]], len: .95, rows: 13, w: 2.0, img: 'tail', tatter: 1, skin: 1 }, { bone: 3, at: [[-.0, 1.535, -.098], [-.05, 1.53, -.08]], len: .78, rows: 11, w: 2.0, img: 'tail', tatter: 1, skin: 1 }, { bone: 0, at: [[.10, 1.01, -.13], [0, 1.01, -.15], [-.10, 1.01, -.13]], len: .5, rows: 7, w: 1.4, img: 'skirt', tatter: 2, skin: 1 }] },
    kind: 'kama', arm: () => ({ g: artGroup(artW('sol', 'knife')), g2: artGroup(artW('sol', 'knife')), r0: .1, len: .34, rest: { b: 0, p: [-.15, 1.02, -.16], d: [-.45, -.85, -.1], x: [-.8, .4, 0] }, rest2: { b: 0, p: [.15, 1.02, -.16], d: [.45, -.85, -.1], x: [.8, .4, 0] } }) },
  dolan: { wear: { bald: 1, shaved: 1, cloth: [front(-.075, .035, 1.05, .200, 'tab', { len: .46 }), front(.0, .085, 1.04, .185, 'red', { len: .58, rows: 9, w: 1.2, tatter: 1 })] },
    kind: 'hammer', arm: () => ({ g: artGroup(artW('dolan', 'hammer')), r0: .4, len: .8, two: -.26, rest: BACKREST }) },
  yrsa: { wear: { bald: 1, cloth: [{ bone: 2, cape: 1, at: [[.19, 1.46, -.09], [.10, 1.47, -.145], [0, 1.47, -.16], [-.10, 1.47, -.145], [-.19, 1.46, -.09]], len: 1.0, rows: 12, w: 1.45, img: 'cape', tatter: 1, skin: 1 }, front(-.052, .052, 1.05, .165, 'tab', { len: .5 })] },
    kind: 'axe', arm: () => ({ g: artGroup(artW('yrsa', 'spear')), r0: .5, len: 1.2, two: -.32, rest: { b: 2, p: [.0, 1.30, -.24], d: [-.5, .86, 0], x: [0, 0, -1] } }) },
  smelter: { wear: { bald: 1, cloth: [front(-.075, .055, 1.04, .195, 'apron', { len: .58, rows: 8, w: 1.1 }), { bone: 0, at: [[.10, 1.02, -.15], [0, 1.02, -.17], [-.10, 1.02, -.15]], len: .56, rows: 7, w: 1.3, img: 'flame', tatter: 1, skin: 1 }] },
    kind: 'slag', arm: () => ({ g: artGroup(artW('smelter', 'slag')), r0: .2, len: 1.08, two: -.16, rest: { b: 2, p: [.1, 1.5, -.25], d: [-.42, -.9, 0], x: [0, 0, -1] } }) },
};
for (const id in ARTWEAR) OUTFIT[id] = () => ({ fit: [], art: id, ...ARTWEAR[id].wear, cloth: (ARTWEAR[id].wear.cloth || []).map(c => ({ col: '#444444', art: id, ...c })) });
const artArm = (kind, look, id) => !look && ART[id] && ARTWEAR[id]?.kind === kind ? ARTWEAR[id].arm() : null;
