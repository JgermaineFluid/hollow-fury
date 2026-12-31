// Music: four loops written for this game, one for each kind of screen, and the recorded story lines.
const Tune = {
  on: store.get('music', 1), b: {}, got: {}, cur: null, live: {},
  FILE: { title: 'title', fight: 'fight', fight2: 'fight', story: 'story' }, VOL: { title: .3, fight: .25, fight2: .22, story: .3 },
  load(f) { return this.got[f] ||= new Promise(ok => { const e = document.createElement('script'); e.src = 'voice/tune_' + f + '.js'; e.onerror = ok; e.onload = async () => { const S = VOX['tune_' + f]; delete VOX['tune_' + f]; for (const k in S) { const b = atob(S[k].d), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); S[k].d = null; await new Promise(r => { const p = Sound.ctx.decodeAudioData(u.buffer, a => { this.b[k] = { a, lead: S[k].lead, len: S[k].len }; r(); }, r); p?.catch?.(r); }); } ok(); }; document.head.append(e); }); },
  want() { const m = G.mode; if (document.body.classList.contains('boot')) return null; if (Opening.on) return 'title'; if (m === 'scene') return 'story'; if (G.demo) return null; if (m === 'title' || m === 'result') return Boards && Closet.live && Closet.kind === 'story' ? 'story' : 'title'; return 'fight'; },
  start(k, at) { const s = this.b[k], c = Sound.ctx; if (!s) return null; const n = c.createBufferSource(), g = c.createGain(); n.buffer = s.a; n.loop = true; n.loopStart = s.lead; n.loopEnd = s.lead + s.len; g.gain.value = 0; n.connect(g); g.connect(Sound.out); n.start(at, s.lead); return { n, g, v: 0 }; },
  step(level) {
    const c = Sound.ctx; if (!c || c.state !== 'running') return; const w = this.on ? this.want() : null; if (w && !this.b[w]) { this.load(this.FILE[w]); }
    if (w !== this.cur && (!w || (this.b[w] && (w !== 'fight' || this.b.fight2)))) { for (const k in this.live) { const l = this.live[k]; l.g.gain.setTargetAtTime(0, c.currentTime, .18); l.n.stop(c.currentTime + 1.2); } this.live = {}; this.cur = w; const at = c.currentTime + .03; if (w) for (const k of w === 'fight' ? ['fight', 'fight2'] : [w]) { const l = this.start(k, at); if (l) this.live[k] = l; } }
    const talk = c.currentTime < (Sound.duck || 0) ? .45 : 1, hush = G.mode === 'cine' && G.cine?.name !== 'Respect' ? (G.cine.pre > 0 ? .12 : G.cine.kill ? .25 : .55) : G.paused ? .35 : G.mode === 'result' ? .6 : 1;
    for (const k in this.live) { const l = this.live[k], v = this.VOL[k] * talk * hush * (k === 'fight2' ? (G.mode === 'fight' ? clamp((level - .45) * 2.6, 0, 1) : 0) : 1); if (Math.abs(v - l.v) > .004) { l.v = v; l.g.gain.setTargetAtTime(v, c.currentTime, hush < .3 ? .06 : .22); } }
  },
  toggle() { this.on = this.on ? 0 : 1; store.set('music', this.on); this.mark(); }, mark() { $('mus2').textContent = this.on ? 'Music on' : 'Music off'; }
};
{ // places keep their wind and rain, quieter, underneath
  Sound.music = function (level) { Tune.step(Math.max(0, level)); const c = this.ctx; if (!c || c.state !== 'running') return; const quiet = c.currentTime < (this.duck || 0) ? .55 : 1, here = STAGES[arena.stage.id]?.bed, soft = Tune.on ? .45 : 1; for (const k of BEDS) this.bed(k, k === here ? .3 * quiet * soft : 0); this.crowdG.gain.value = 0; this.bed('l_heart', (G.mode === 'fight' && A && A.hp < A.o.hp * .25) || (G.mode === 'cine' && G.cine?.pre > 0) ? .5 : 0); this.bed('l_fire', [A, D].some(f => f && f.o.id === 'smelter') ? .1 : 0); };
  const slug = s => 's_' + s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48).replace(/^_+|_+$/g, '');
  Sound.line = function (s) { if (this.tale && this.ctx) { this.tale.g.gain.setTargetAtTime(0, this.ctx.currentTime, .04); this.tale = null; } const k = s && slug(s); if (!k || !this.ctx || !this.bank[k]) return 0; this.tale = this.spawn(k, 1.15, 1); if (!this.tale) return 0; this.duck = this.tale.end; return this.tale.dur; };
  const say0 = Scene.say; Scene.say = async function (who, s) { this.talking = this.skip ? 0 : Sound.line(s); await say0.call(this, who, s); Sound.line(); this.talking = 0; };
}
Story.voiced = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
$('mus2').onclick = () => Tune.toggle();
Tune.mark();
