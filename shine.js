// Bright, colourful things bleed light. The finished picture is copied, shrunk, blurred and added back, so the main render keeps its smooth edges.
const Shine = (() => {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(), O = new THREE.Vector2(), D = new THREE.Vector2();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene.add(quad);
  const mat = (frag, u, x = {}) => new THREE.RawShaderMaterial({ vertexShader: 'precision highp float;attribute vec3 position;varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision mediump float;varying vec2 v;' + frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...x });
  const pick = mat('uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),s=(m-n)/max(m,.01);return c*c*smoothstep(.8,1.,m)*(.14+1.35*s);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = mat('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
  const add = mat('uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=vec4((texture2D(a,v).rgb*.8+texture2D(b,v).rgb*1.15)*k,1.);}', { a: { value: null }, b: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, transparent: true });
  let copy, a1, a2, b1, b2, W = 0, H = 0; const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const soften = (x, y) => { const w = x.width, h = x.height; blur.uniforms.t.value = x.texture; blur.uniforms.px.value.set(1 / w, 0); pass(blur, y); blur.uniforms.t.value = y.texture; blur.uniforms.px.value.set(0, 1 / h); pass(blur, x); };
  return { k: 1, draw() {
    renderer.getDrawingBufferSize(D); if (D.x !== W || D.y !== H) { W = D.x; H = D.y; [copy, a1, a2, b1, b2].forEach(q => q && q.dispose()); copy = new THREE.FramebufferTexture(W, H, THREE.RGBAFormat); copy.minFilter = copy.magFilter = THREE.LinearFilter; const w = Math.max(8, W >> 2), h = Math.max(8, H >> 2); a1 = rt(w, h); a2 = rt(w, h); b1 = rt(w >> 1, h >> 1); b2 = rt(w >> 1, h >> 1); }
    const info = renderer.info.autoReset, sh = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.info.autoReset = false; renderer.copyFramebufferToTexture(O, copy); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    pick.uniforms.t.value = copy; pick.uniforms.px.value.set(1.2 / W, 1.2 / H); pass(pick, a1); soften(a1, a2); blur.uniforms.t.value = a1.texture; blur.uniforms.px.value.set(1 / a1.width, 0); pass(blur, b1); soften(b1, b2); soften(b1, b2);
    add.uniforms.a.value = a1.texture; add.uniforms.b.value = b1.texture; add.uniforms.k.value = this.k; const ac = renderer.autoClear; renderer.autoClear = false; pass(add, null); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; renderer.shadowMap.needsUpdate = need; renderer.info.autoReset = info;
  } };
})();
