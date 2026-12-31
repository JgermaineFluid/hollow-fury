// Lights, particles and sound. The places themselves are in stages.js.
const canvas2 = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }

function buildArena(scene, renderer) {
  scene.background = new THREE.Color(0x14110f);
  const blob = tex(canvas2(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  /* lights */
  const hemi = new THREE.HemisphereLight(0xf5e6c4, 0x3a3026, .5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6); key.position.set(-3.2, 6.2, 5.2); key.castShadow = true; key.shadow.mapSize.set(1280, 1280); Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.2, bottom: -2.2, near: 1, far: 18 }); key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffe2ab, 3.4); rim.position.set(3.5, 4.6, -7); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xbfd0d6, 1.3); rim2.position.set(-6, 3, -4); scene.add(rim2);
  const flash = new THREE.PointLight(0xffe0b0, 0, 5, 1.6); scene.add(flash);
  const stage = buildStages(scene, renderer, { hemi, key, rim, rim2 }, blob);

  /* particles */
  const MAX = 420, pg = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), pc = new Float32Array(MAX * 4), ps = new Float32Array(MAX), P = Array.from({ length: MAX }, () => ({ life: 0 })); let pi = 0;
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('pc', new THREE.BufferAttribute(pc, 4)); pg.setAttribute('ps', new THREE.BufferAttribute(ps, 1));
  const pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 600 }, m: { value: blob } }, vertexShader: 'attribute vec4 pc;attribute float ps;uniform float h;varying vec4 c;void main(){c=pc;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=ps*h/-q.z;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;void main(){float a=texture2D(m,gl_PointCoord).a;gl_FragColor=vec4(c.rgb,c.a*smoothstep(0.,.6,a));}' });
  const pts = new THREE.Points(pg, pmat); pts.frustumCulled = false; scene.add(pts);
  const spawn = (x, y, z, vx, vy, vz, size, life, c, a, grav = 9, grow = 0, drag = .99) => { const q = P[pi = (pi + 1) % MAX]; Object.assign(q, { wet: 0, x, y, z, vx, vy, vz, size, life, max: life, c, a, grav, grow, drag }); };
  const burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: blob, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, color: 0xfff1d6, fog: false })); scene.add(burst);

  // shockwaves for the biggest moments
  const rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 1 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 c;void main(){float r=length(u),a=atan(u.y,u.x),e=1.-pow(1.-t,3.),w=.16*(1.-t)+.015,k=smoothstep(w,0.,abs(r-e*.92));float ray=pow(max(0.,sin(a*13.+sin(a*5.)*3.)),6.)*smoothstep(e,e*.3,r)*(1.-t)*.5;gl_FragColor=vec4(c*(k+ray)*pow(1.-t,1.2)*1.6,1.);}' })); m.visible = false; m.renderOrder = 9; m.life = 0; scene.add(m); return m; }); let ri = 0;
  const ct = tex(canvas2(256, 256, g => { g.strokeStyle = '#120d09'; for (let i = 0; i < 11; i++) { let a = i / 11 * 6.28 + Math.random() * .4, x = 128, y = 128; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { a += Math.random() * .9 - .45; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + .6) * 20, y + Math.sin(a + .6) * 20); g.stroke(); } })), cracks = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; }); let ci = 0;
  const SW = [.93, .95, .92], BL = [.33, .012, .015];
  return {
    hype: 0, key,
    impact(v, dir, power, kind) {
      const n = kind === 'block' ? 6 : 12 + power * 16 | 0;
      for (let i = 0; i < n; i++) spawn(v.x, v.y, v.z, dir * rnd(3.6, -.6) * (.5 + power * .6), rnd(3.4, -.4), rnd(1.6, -1.2), rnd(.024, .009), rnd(.6, .25), SW, .65);
      if (kind === 'head') for (let i = 0; i < 7 + power * 20; i++) spawn(v.x, v.y, v.z, dir * rnd(3.8, .2) * (.6 + power * .6), rnd(2.9, -.3), rnd(1.1, -.9), rnd(.036, .011), rnd(.9, .4), BL, .95);
      burst.position.copy(v); burst.material.opacity = kind === 'block' ? .22 : .2 + power * .16; burst.scale.setScalar(.28 + power * .34); flash.position.set(v.x, v.y, v.z + .5); flash.intensity = .5 + power * 1.1; this.hype = Math.min(1, this.hype + .12 + power * .3);
    },
    sparks(v, n = 20) { for (let i = 0; i < n; i++) spawn(v.x, v.y, v.z, rnd(4, -4), rnd(4.5, -1), rnd(2.4, -2), rnd(.022, .008), rnd(.55, .15), Math.random() < .5 ? [1, .86, .5] : [1, .62, .2], 1, 11); burst.position.copy(v); burst.material.opacity = .8; burst.scale.setScalar(.55); flash.position.set(v.x, v.y, v.z + .5); flash.intensity = 4; this.hype = Math.min(1, this.hype + .3); },
    blast(v, k, n, sp = 1, up = 1) { const q = AURA[k]; for (let i = 0; i < n; i++) { const a = rnd(6.283), r = rnd(1, .2) * sp; spawn(v.x + rnd(.12, -.12), v.y + rnd(.3, -.3), v.z + rnd(.12, -.12), Math.cos(a) * r * 2.4, rnd(3.4, .3) * up, Math.sin(a) * r * 1.8, q[4] * rnd(2, .9), q[5] * rnd(1.3, .7), q[Math.random() * 2 | 0], .95, q[2] * 1.6 + 1, 0, .97); } }, // thrown out in every direction, in the colours of an outfit
    embers(v, n = 10, up = 1.6) { for (let i = 0; i < n; i++) spawn(v.x + rnd(.12, -.12), v.y + rnd(.1, -.05), v.z + rnd(.15, -.15), rnd(1.4, -1.4), rnd(up, .2), rnd(1, -1), rnd(.05, .016), rnd(.8, .3), Math.random() < .5 ? [1, .4, .06] : [1, .7, .22], .95, 3); flash.position.set(v.x, v.y + .3, v.z + .5); flash.intensity = Math.max(flash.intensity, 2); },
    frost(v, n = 20) { for (let i = 0; i < n; i++) spawn(v.x + rnd(.3, -.3), v.y + rnd(.7, -.7), v.z + rnd(.3, -.3), rnd(1.6, -1.6), rnd(1.8, -.4), rnd(1.2, -1.2), rnd(.06, .014), rnd(.9, .3), Math.random() < .5 ? [.75, .95, 1] : [.4, .75, 1], .8, 2.6); },
    // each outfit sheds its own weather, and throws it on a hit
    aura(f, k, dt) { const q = AURA[k]; if (!q || Math.random() > q[6] * dt) return; const b = [0, 2, 4, 6, 9, 12, 15][Math.random() * 7 | 0], v = f.bone(b); spawn(v.x + rnd(.16, -.16), v.y + rnd(.14, -.1), v.z + rnd(.16, -.16), rnd(.25, -.25), rnd(q[3], 0), rnd(.25, -.25), q[4] * rnd(1.2, .6), q[5] * rnd(1.2, .7), q[Math.random() * 2 | 0], .8, q[2] * .5, 0, .985); },
    themed(v, k, n, dir) { const q = AURA[k]; if (!q) return; for (let i = 0; i < n; i++) spawn(v.x, v.y, v.z, dir * rnd(4.2, -1.4), rnd(3.6, -.8), rnd(2, -2), q[4] * rnd(1.7, .8), q[5] * rnd(.9, .5), q[Math.random() * 2 | 0], .95, q[2] * 2.2 + 2, 0, .96); if (n > 14) this.ring(v, q[7], .7); },
    coins(v, n) { for (let i = 0; i < n; i++) spawn(v.x + rnd(.2, -.2), v.y, v.z + rnd(.2, -.2), rnd(2.6, -2.6), rnd(6, 2.4), rnd(1.8, -1), rnd(.05, .03), rnd(1.9, 1.1), Math.random() < .5 ? [1, .82, .3] : [1, .95, .62], 1, 11); },
    smoke(x, y) { for (let i = 0; i < 26; i++) spawn(x + rnd(.25, -.25), rnd(1.7, .1), rnd(.25, -.25), rnd(.9, -.9), rnd(.8, -.1), rnd(.6, -.6), rnd(.34, .16), rnd(.8, .35), [.09, .075, .07], .5, -.4, .6, .94); },
    slash(v) { burst.position.copy(v); burst.material.opacity = 1; burst.scale.set(3.4, .05, 1); this.sparks(v, 30); burst.scale.set(3.4, .06, 1); },
    ring(v, c, k = 1) { const m = rings[ri = (ri + 1) % rings.length]; m.position.copy(v); m.scale.setScalar(2.9 * k); m.material.uniforms.c.value.setHex(c); m.life = 1; m.visible = true; },
    crack(x) { const m = cracks[ci = (ci + 1) % cracks.length]; m.position.set(x, .012, rnd(.12, -.12)); m.rotation.z = rnd(6); m.material.opacity = .8; },
    night(on) { stage.night(on); }, stage,
    dust(x, z, n = 12) { for (let i = 0; i < n; i++) spawn(x + rnd(.4, -.4), .06, z + rnd(.3, -.3), rnd(1.4, -1.4), rnd(.7, .1), rnd(.8, -.8), rnd(.22, .1), rnd(1.1, .5), stage.s?.dust || [.6, .55, .5], .2, .3, .5, .95); },
    update(dt, t, px) {
      pmat.uniforms.h.value = px;
      for (let i = 0; i < MAX; i++) { const q = P[i]; if (q.life > 0) { q.life -= dt; q.vy -= q.grav * dt; q.vx *= q.drag; q.vz *= q.drag; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .012) { q.y = .012; q.vx = q.vz = q.vy = 0; if (q.c === BL && !q.wet) { q.wet = 1; q.life = q.max = rnd(4, 2); q.size *= 1.5; } } q.size += q.grow * dt; pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; pc[i * 4] = q.c[0]; pc[i * 4 + 1] = q.c[1]; pc[i * 4 + 2] = q.c[2]; pc[i * 4 + 3] = q.a * Math.min(1, q.life / q.max * 1.6); ps[i] = q.size; } else ps[i] = 0; }
      pg.attributes.position.needsUpdate = pg.attributes.pc.needsUpdate = pg.attributes.ps.needsUpdate = true;
      this.hype = Math.max(0, this.hype - dt * .35); stage.update(t, px);
      for (const m of rings) if (m.visible) { m.life -= dt * 2.6; m.material.uniforms.t.value = 1 - Math.max(0, m.life); if (m.life <= 0) m.visible = false; }
      for (const m of cracks) m.material.opacity *= Math.pow(.86, dt);
      burst.material.opacity *= Math.pow(.0008, dt * 3); flash.intensity *= Math.pow(.001, dt * 2.5);
    }
  };
}

/* ---------- sound: everything synthesised ---------- */
const BEDS = ['l_shrine', 'l_neon', 'l_desert', 'l_ice', 'l_foundry', 'l_lava'];
const Sound = {
  on: true, ctx: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      const c = this.ctx = new C(), comp = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.on ? .6 : 0; this.out.connect(comp); comp.connect(c.destination);
      const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = .6; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .6; this.crowdG = c.createGain(); this.crowdG.gain.value = .025; s.connect(f); f.connect(this.crowdG); this.crowdG.connect(this.out); s.start();
      this.next = c.currentTime + .1; this.beat = 0; this.load();
    } catch (e) { this.ctx = null; }
  },
  // recorded sounds start on the exact frame of the hit; built-in ones play until (or unless) they load
  bank: {}, got: {}, loops: {}, load() { this.take(SFX); this.vox('announcer'); },
  async take(set) { // decoded a few at a time so the fight never stutters
    const L = Object.entries(set); while (L.length) { await Promise.all(L.splice(0, 4).map(([k, v]) => this.decode(k, v))); await new Promise(r => setTimeout(r, 8)); }
  },
  decode(k, v) {
    if (this.got[k] || !this.ctx) return; this.got[k] = 1; const b = atob(v), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    return new Promise(ok => { const p = this.ctx.decodeAudioData(u.buffer, a => {
      const d = a.getChannelData(0), n = k.startsWith('an_') ? k : k.replace(/_\d+$/, ''); let pk = 0, i = 0; for (const x of d) pk = Math.max(pk, Math.abs(x)); if (pk < .01) return ok(); while (i < d.length && Math.abs(d[i]) < pk * .06) i++;
      if (n.startsWith('l_')) a = this.seam(a, i); (this.bank[n] ||= []).push({ a, off: n.startsWith('l_') ? 0 : Math.max(0, i / a.sampleRate - .004), g: Math.min(4, .8 / pk) }); ok();
    }, () => ok()); p && p.catch && p.catch(() => ok()); });
  },
  seam(a, i) { // blend the tail into the start so a loop has no gap
    const d = a.getChannelData(0); let e = d.length; while (e > i + 1 && Math.abs(d[e - 1]) < .004) e--; const x = Math.min(a.sampleRate * .6 | 0, (e - i) >> 2), n = e - i - x; if (n < 100) return a; const o = this.ctx.createBuffer(1, n, a.sampleRate), q = o.getChannelData(0);
    for (let j = 0; j < n; j++) q[j] = d[i + j]; for (let j = 0; j < x; j++) { const t = j / x; q[j] = d[i + j] * Math.sqrt(t) + d[i + n + j] * Math.sqrt(1 - t); } return o;
  },
  vox(id) { if (id === 'yrsa') return Promise.resolve(); if (this.voxed?.[id]) return this.voxed[id]; return (this.voxed ||= {})[id] = new Promise(ok => { const e = document.createElement('script'); e.src = 'voice/' + id + '.js'; e.onload = () => { this.take(VOX[id] || {}).then(ok); }; e.onerror = ok; document.head.append(e); }); },
  spawn(n, vol, rate) { const l = this.bank[n], c = this.ctx; if (!l || !c || !l.length) return null; let p = l[Math.random() * l.length | 0]; if (l.length > 1 && p === l.last) p = l[(l.indexOf(p) + 1) % l.length]; l.last = p; const s = c.createBufferSource(), g = c.createGain(); s.buffer = p.a; s.playbackRate.value = rate; g.gain.value = p.g * vol; s.connect(g); g.connect(this.out); s.start(0, p.off); return { s, g, dur: (p.a.duration - p.off) / rate, end: c.currentTime + (p.a.duration - p.off) / rate }; },
  // Yrsa borrows from the others, pitched to sound like ice and heavy steel
  LEND: { sw_axe: ['sw_hammer', 1.18], ht_axe: ['ht_slag', 1.22], sp_rime: ['sp_gale', 1.4], sp_storm: ['sp_cyc', .8], sp_floe: ['sp_slide', 1.1], sp_avalanche: ['sp_quake', 1.1], sp_still: ['sp_reed', 1.3], sp_stillcut: ['sp_iai', .85], sp_winter: ['sp_moonfall', .75] },
  play(n, vol = 1, bend = .07, rate = 1) { const l = !this.bank[n] && this.LEND[n]; if (l) { n = l[0]; rate *= l[1]; } return !!this.spawn(n, vol, rnd(1 + bend, 1 - bend) * rate); },
  // one announcer at a time: a bigger call cuts off a smaller one
  announce(text, pri = 1) {
    const k = 'an_' + text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), K = k; if (!this.ctx || !this.bank[K]) return 0; const t = this.ctx.currentTime, on = this.anOn; if (pri < 3 && t < (this.saidT?.[K] || 0)) return 0; if (on && on.end > t) { if (on.pri >= pri) return 0; on.g.gain.setTargetAtTime(0, t, .03); }
    const v = this.spawn(K, 1.05, 1); if (!v) return 0; v.pri = pri; this.anOn = v; (this.saidT ||= {})[K] = t + 9; this.duck = v.end; return v.dur;
  },
  // fighters never talk over themselves
  voice(f, kind, chance = 1, must = 0) {
    const n = 'v_' + (f.vox || f.o.id) + '_' + kind; if (!this.ctx || !this.bank[n]) return 0; const t = this.ctx.currentTime; if (!must && (Math.random() > chance || t < (f.quiet || 0))) return 0;
    if (f.said && f.said.end > t) { if (!must) return 0; f.said.g.gain.setTargetAtTime(0, t, .03); } const v = this.spawn(n, .85, 1); if (!v) return 0; f.said = v; f.quiet = v.end + 1.6; this.duck = Math.max(this.duck || 0, v.end); return v.dur;
  },
  hush(f) { if (f.said && this.ctx) { f.said.g.gain.setTargetAtTime(0, this.ctx.currentTime, .03); f.said = null; } },
  body(f, n, vol, chance = 1) { if (Math.random() < chance && !(f.said && this.ctx && f.said.end > this.ctx.currentTime)) this.play(n + (f.o.fem ? 'f' : ''), vol, .05, f.o.pitch || { dolan: .88, smelter: .74, okoro: .95 }[f.o.id] || 1); },
  grunt(f, pw) { this.body(f, 'grunt', .35 + pw * .3, .3 + pw * .6); },
  swing(w, n, metal) { if (this.play('sw_' + w, .5 + n * .1)) return; metal ? this.blade(n) : this.whoosh(n); },
  // looping beds: fade to a level, start on first use
  bed(n, vol) { let l = this.loops[n]; if (!l) { if (!vol || !this.bank[n]) return false; const c = this.ctx, p = this.bank[n][0], s = c.createBufferSource(), g = c.createGain(); s.buffer = p.a; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(); l = this.loops[n] = { s, g, k: p.g, v: -1 }; } if (Math.abs(l.v - vol) > .004) { l.v = vol; l.g.gain.setTargetAtTime(vol * l.k, this.ctx.currentTime, .25); } return true; },
  mute(m) { this.on = !m; if (this.out) this.out.gain.value = m ? 0 : .6; },
  noise(dur, f0, f1, vol, type = 'lowpass', q = 1, at = 0) { const c = this.ctx; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur); },
  tone(dur, f0, f1, vol, type = 'sine', at = 0) { const c = this.ctx; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur); },
  whoosh(n) { if (this.play('whoosh', .3 + n * .12)) return; this.noise(.14 + n * .05, 500, 2400 - n * 500, .11 + n * .05, 'bandpass', 1.2); },
  hit(n) { if (this.play('hit' + Math.min(2, n | 0), .8 + n * .1)) return; const r = rnd(1.12, .9); this.tone(.13 + n * .06, 170 * r, 42, .65 + n * .15); this.noise(.05 + n * .02, 5200 * r, 700, .5 + n * .12); this.noise(.11 + n * .06, 900 * r, 160, .55); if (n > 1) { this.tone(.34, 90, 30, .7); this.noise(.03, 7000, 3000, .5, 'highpass', 1, .008); } this.cheer(.05 + n * .04); },
  blade(n) { if (this.play('blade', .4 + n * .1)) return; this.noise(.12 + n * .04, 7000, 2600, .13 + n * .05, 'bandpass', 3); this.tone(.22, 3100 + rnd(400), 2300, .035, 'triangle'); this.whoosh(n); },
  slice() { if (this.play('slice', 0.8)) return; this.noise(.09, 9000, 1500, .5, 'highpass', .7); this.noise(.16, 2600, 300, .4, 'bandpass', .8, .02); },
  clang() { if (this.play('clang', 0.75)) return; for (const [f, v] of [[620, .22], [1370, .16], [2280, .1], [3150, .06]]) this.tone(.6, f * rnd(1.05, .95), f * .98, v, 'triangle'); this.noise(.04, 6000, 2000, .4, 'highpass'); },
  warp() { if (this.play('warp', 0.6)) return; this.noise(.3, 300, 3200, .3, 'bandpass', 1.4); this.tone(.2, 500, 90, .2); },
  block() { if (this.play('block', 0.7)) return; this.tone(.08, 260, 110, .35, 'triangle'); this.noise(.07, 1700, 420, .4); },
  parry() { if (this.play('parry', 0.8)) return; this.tone(.5, 1480, 1460, .16, 'triangle'); this.tone(.35, 2210, 2190, .1); this.noise(.06, 6000, 2000, .4, 'highpass'); },
  fall() { if (this.play('fall', 0.85)) return; this.tone(.24, 95, 34, .85); this.noise(.2, 700, 110, .7); this.noise(.4, 2400, 400, .06, 'bandpass'); },
  bell(n = 1) { if (this.play('bell', .7, 0)) { for (let i = 1; i < n; i++) setTimeout(() => this.play('bell', .7, 0), i * 280); return; } for (let i = 0; i < n; i++) for (const [f, v] of [[830, .28], [1245, .16], [2093, .1], [2790, .05]]) this.tone(1.5, f, f * .995, v, 'sine', i * .28); },
  charge() { if (!this.play('charge', .8)) { this.tone(.5, 60, 240, .4, 'sawtooth'); this.noise(.6, 200, 5000, .3, 'bandpass', 2); } this.cheer(.2); },
  cheer(v) { if (!this.ctx) return; this.hypeT = this.ctx.currentTime + .8; if (v > .15 && this.ctx.currentTime > (this.roarT || 0)) { this.roarT = this.ctx.currentTime + 2.5; this.play('roar', .25 + v); }  },
  say(s, pri = 3) { if (!this.on || this.announce(s, pri) || (this.bank.an_fight && s !== 'Well done!')) return; try { const u = new SpeechSynthesisUtterance(s); u.pitch = .3; u.rate = .92; u.volume = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } },
  music(level) { // war drums that thicken as the fight tightens
    const c = this.ctx; if (!c || c.state !== 'running') return; const quiet = c.currentTime < (this.duck || 0) ? .55 : 1; const here = STAGES[arena.stage.id]?.bed; let bedOn = 0; for (const k of BEDS) bedOn |= +this.bed(k, k === here ? .3 * quiet : 0) && k === here; this.crowdG.gain.value = bedOn ? 0 : .012; const own = this.bed('l_title', level < 0 ? .3 * quiet : 0) | this.bed('l_fight', level >= 0 ? (.2 + level * .14) * quiet : 0); this.bed('l_heart', G.mode === 'fight' && A && A.hp < A.o.hp * .25 ? .5 : 0); this.bed('l_fire', [A, D].some(f => f && f.o.id === 'smelter') ? .1 : 0); if (own) return; if (this.next < c.currentTime - .5) this.next = c.currentTime;
    while (this.next < c.currentTime + .12) {
      const b = this.beat++ % 16, at = Math.max(0, this.next - c.currentTime), v = .16 + level * .14;
      if (level >= 0) { if ([0, 3, 6, 10].includes(b)) this.tone(.3, b ? 92 : 78, 40, v * 1.5, 'sine', at); if (b === 8 || (level > .5 && b === 14)) this.noise(.12, 1500, 300, v * .7, 'lowpass', 1, at); if (level > .3 && b % 2 === 0) this.noise(.03, 8000, 5000, v * .14, 'highpass', 1, at); if (b === 0) this.tone(1.6, 55, 54.5, v * .35, 'sawtooth', at); }
      this.next += 60 / (92 + level * 22) / 4;
    }
  }
};
