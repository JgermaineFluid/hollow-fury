// Weapon skins: every temper has its own model for every kind of weapon, made in Blender (tools/arms) and fetched only when somebody carries it.
const EDGE = { ronin: 'katana', nine: 'katana', okoro: 'spear', yrsa: 'glaive', sol: 'kama', dolan: 'hammer', knell: 'hammer', voss: 'hook', foreman: 'hook', smelter: 'slag' };
const RARITY = { keen: 'Common', feather: 'Common', rime: 'Rare', ember: 'Rare', coinstrike: 'Epic', anvil: 'Epic', thunder: 'Legendary', leech: 'Legendary' };
const SKINTEXT = { keen: 'Honed bright steel, blue wrap and brass.', feather: 'Feather-cut pearl and jade.', rime: 'Living ice, grown over night steel.', ember: 'A charred flame that never cooled.', coinstrike: 'Solid gold, set with lucky coins.', anvil: 'Riveted block iron, straight off the forge.', thunder: 'A caught lightning bolt in broken pieces.', leech: 'Thorns, bone and one open eye. It is alive.' };
const Edges = {
  got: {}, mats: {}, clock: { value: 0 },
  load(n) { return this.got[n] ||= (window.ARMS?.[n] ? Promise.resolve() : script('arms/' + n + '.js')).then(() => { const S = ARMS[n], o = {}; for (const k in S) o[k] = this.geo(S[k]); delete ARMS[n]; return o; }).catch(e => { delete this.got[n]; throw e; }); },
  geo(S) {
    const g = new THREE.BufferGeometry(), P = unpack(S.p, Int16Array), p = new Float32Array(P.length), C = unpack(S.c, Uint8Array), c = new Float32Array(S.n * 3), m = new Uint8Array(S.n * 2), e = new Float32Array(S.n * 3), L = new Float32Array(256); for (let i = 0; i < 256; i++) L[i] = Math.pow(i / 255, 2.2);
    for (let i = 0; i < P.length; i++) p[i] = P[i] / 20000; for (let i = 0; i < S.n; i++) { for (let k = 0; k < 3; k++) { c[i * 3 + k] = L[C[i * 8 + k]]; e[i * 3 + k] = L[C[i * 8 + 5 + k]] * 4; } m[i * 2] = C[i * 8 + 3]; m[i * 2 + 1] = C[i * 8 + 4]; }
    const at = (n, a, k, u) => g.setAttribute(n, new THREE.BufferAttribute(a, k, u)); at('position', p, 3); at('normal', unpack(S.r, Int8Array), 3, true); at('color', c, 3); at('aM', m, 2, true); at('aG', e, 3); g.setIndex(new THREE.BufferAttribute(unpack(S.i, S.n < 65536 ? Uint16Array : Uint32Array), 1)); g.computeBoundingSphere(); return g;
  },
  // how each one lives: x how strongly the light breathes, y how fast, z how sharply it crackles, w how much the outline shines like ice
  LIFE: { rime: [.25, 1.6, 0, 1], ember: [.45, 2.6, 0, 0], thunder: [.3, 9, 1, .25], leech: [.6, 4.2, 0, .12], anvil: [.35, 1.8, 0, 0] },
  mat(id) {
    if (this.mats[id]) return this.mats[id]; const L = new THREE.Vector4(...this.LIFE[id] || [0, 0, 0, 0]), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.6 }); m.defines = { ...m.defines, EDGE: 1 };
    m.onBeforeCompile = s => {
      s.uniforms.uT = this.clock; s.uniforms.uL = { value: L };
      s.vertexShader = 'attribute vec2 aM;attribute vec3 aG;varying vec2 vM;varying vec3 vG,vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vG=aG;vO=position;');
      s.fragmentShader = 'uniform float uT;uniform vec4 uL;varying vec2 vM;varying vec3 vG,vO;float eh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float en(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(eh(i),eh(i+vec3(1,0,0)),f.x),mix(eh(i+vec3(0,1,0)),eh(i+vec3(1,1,0)),f.x),f.y),mix(mix(eh(i+vec3(0,0,1)),eh(i+vec3(1,0,1)),f.x),mix(eh(i+vec3(0,1,1)),eh(i+vec3(1)),f.x),f.y),f.z);}\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat eA=en(vO*vec3(260.,260.,60.)),eB=en(vO*70.);diffuseColor.rgb*=.8+.2*eA+.14*eB;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vM.y+(eA-.5)*.16+(eB-.5)*.14,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x;')
        .replace('#include <emissivemap_fragment>', 'float eP=1.-uL.x+uL.x*(.5+.5*sin(vO.z*16.-uT*uL.y))*1.6;eP*=1.+uL.z*(step(.86,en(vec3(vO.z*22.,floor(uT*14.),3.)))*2.2-.2);totalEmissiveRadiance+=vG*eP+diffuseColor.rgb*pow(1.-abs(normalize(vNormal).z),2.5)*uL.w*1.1;');
    };
    return this.mats[id] = m;
  },
  // the shop's display: the weapon alone, floating and turning in the free part of the screen, before the fighter takes it up
  show(f, id, t) {
    if (this.on !== id + f.o.id) { this.unshow(); this.on = id + f.o.id; const my = this.on; this.load(EDGE[f.o.id] + '_' + id).then(S => { if (this.on !== my) return; const g = S.hook || S.g, q = new THREE.Mesh(g, this.mat(id)), s = new THREE.Group(); g.computeBoundingBox(); g.boundingBox.getCenter(q.position).negate(); q.frustumCulled = false; q.onBeforeRender = () => { this.clock.value = performance.now() / 1000 % 600; }; s.add(q); s.userData.b = g.boundingBox.getSize(V()); this.stand = s; scene.add(s); }).catch(() => { }); }
    const s = this.stand; if (!s) return; const tall = VP.w < VP.h, c = tall ? [0, .52] : [.43, .5], w = tall ? .84 : .5, h = tall ? .2 : .4, un = (x, y) => { const d = V(x, y, .5).unproject(cam).sub(cam.position), f0 = cam.getWorldDirection(V()); return d.multiplyScalar(2.2 / d.dot(f0)).add(cam.position); };
    const P = un(...c), X = un(c[0] + w, c[1]).sub(P), Y = un(c[0], c[1] + h).sub(P), b = s.userData.b, k = Math.min(2 * X.length() / b.z, 2 * Y.length() / b.x) * .94, z = X.clone().normalize(), y0 = Y.normalize(), n = V().crossVectors(z, y0), a = sin(t * .025) * .75, tilt = .1; z.addScaledVector(y0, tilt).normalize(); const x = y0.clone().multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a)); x.addScaledVector(z, -x.dot(z)).normalize(); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); s.position.copy(P).addScaledVector(y0, Math.sin(t * .04) * .012); s.scale.setScalar(k * Math.min(1, .6 + t * .03));
  },
  unshow() { if (this.stand) scene.remove(this.stand); this.stand = null; this.on = null; },
  veil(f, off) { f.g.visible = !off; for (const c of f.b.cloth) c.mesh.visible = !off; },
  hide(w, on) { for (const g of [w.g, w.g2, w.chain?.hook]) if (g) for (const c of g.children) if (!c.userData.edge) { if (on) { c.userData.was ??= c.visible; c.visible = false; } else if (c.userData.was !== undefined) { c.visible = c.userData.was; delete c.userData.was; } } },
  strip(f) { const w = f.arms.w; for (const g of [w.g, w.g2, w.chain?.hook]) if (g) for (const c of [...g.children]) if (c.userData.edge) g.remove(c); this.hide(w, false); for (const x of w.fixed || []) x.g.visible = true; if (w.chain && w.link0) w.chain.links.material = w.link0; f.edge = null; },
  async dress(f, t) { // the reach and the grip never change, only what you see
    const id = t?.id || null, kind = EDGE[f.o.id]; if (f.want === id) return; f.want = id; if (!id || !kind || !RARITY[id]) { if (f.edge) this.strip(f); return; }
    let S; try { S = await this.load(kind + '_' + id); } catch (e) { return; } if (f.want !== id || f.gone0) return; this.strip(f); const w = f.arms.w, m = this.mat(id), put = (g, G) => { if (!g || !G) return; const q = new THREE.Mesh(G, m); q.userData.edge = 1; q.onBeforeRender = () => { this.clock.value = performance.now() / 1000 % 600; }; q.castShadow = true; q.frustumCulled = false; g.add(q); }; this.hide(w, true); put(w.g, S.g); put(w.g2, S.g); put(w.chain?.hook, S.hook);
    if (kind === 'katana') for (const x of w.fixed || []) x.g.visible = id === 'keen'; // only the slim one still fits its sheath
    if (w.chain) { w.link0 ||= w.chain.links.material; const k = w.chain.links.material = w.link0.clone(); k.map = null; k.color.set({ keen: '#cfd6de', feather: '#bfe6d2', rime: '#7fc4f0', ember: '#4a3028', coinstrike: '#f0b83c', anvil: '#5a5654', thunder: '#7f94d8', leech: '#7a1420' }[id]); if (k.emissive) k.emissive.set({ ember: '#a02c04', thunder: '#1c4aa8', leech: '#50040c', rime: '#0c3a60' }[id] || '#000'); }
    f.edge = id;
  }
};
Object.defineProperty(Fighter.prototype, 'temper', { configurable: true, get() { return this.temper0 || null; }, set(t) { this.temper0 = t; Edges.dress(this, t); } });
{ const d = Fighter.prototype.dispose; Fighter.prototype.dispose = function () { this.gone0 = 1; this.arms.w.chain && this.edge && Edges.strip(this); return d.call(this); }; }
