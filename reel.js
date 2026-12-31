// The front screen: whoever you are looking at shows you two specials and a signature combo, with the name of each, instead of just standing there.
const Reel = {
  SHOW: { ronin: ['iai', 'Red Moon Rising', 'moon'], voss: ['halo', 'Dead Man\'s Hand', 'bounty'], okoro: ['wheel', 'Lion\'s Share', 'flurry'], sol: ['cyc', 'Red Harvest', 'moonfall'], dolan: ['skull', 'Overtime', 'wreck'], yrsa: ['storm', 'Winter Harvest', 'avalanche'], smelter: ['eruption', 'Meltdown Waltz', 'melt'], knell: ['peal', 'Bring Out Your Dead', 'clapper'], nine: ['waltz', 'Seven, Eight', 'pirou'], foreman: ['overtime', 'Forty Men', 'pinkslip'] },
  who: null, n: 0, wait: 0, q: [], on: 0, loud: 0, said: '',
  list(id) { return (this.SHOW[id] || SPECIAL[id].slice(0, 2).map(x => x[2])).map(k => { if (MOVES[k]) return [MOVES[k].name, [k]]; const c = Object.entries(COMBO[id]).find(([, n]) => n === k); return c && c[0][0] !== '!' ? [k, c[0].split('>')] : null; }).filter(Boolean); },
  name(s) { if (s === this.said) return; this.said = s; const e = $('rmove'); if (s) { e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on'; } else e.className = 'off'; },
  stop() { if (!this.who) return; this.who = null; this.q = []; clearShots(); this.name(''); },
  run() {
    if (G.mode !== 'title' || Closet.live || !A || D || !$('load').hidden || !Opening.gone || Opening.on) return this.stop();
    if (this.who !== A) { this.who = A; this.n = 0; this.wait = 46; this.q = []; this.name(''); clearShots(); this.L = this.list(A.o.id); }
    this.on = 1; this.loud = this.n < this.L.length; if (G.stop > 0) G.stop--; stepShots(); A.f = 1; A.wind = 100; const i = NOPAD();
    if (this.q.length && A.st === 'atk' && A.t >= A.mv.s + A.mv.a + 4) A.attack(this.q.shift(), -1, true);
    else if (A.free() && !this.q.length) {
      if (Math.abs(A.x) > .5) i[A.x > 0 ? 'l' : 'r'] = 1; // walk back to the mark
      if (--this.wait === 26) this.name(''); if (this.wait <= 0 && !(G.calm && this.n >= this.L.length)) { const [n, s] = this.L[this.n++ % this.L.length]; this.q = s.slice(1); this.name(n); A.attack(s[0]); this.wait = this.n % this.L.length ? 78 : 190; }
    }
    if (A.st === 'atk' && A.mv.w) A.armT = Math.max(A.armT, 5); A.step(i, DUMMY); A.y = Math.max(0, A.y); A.x = clamp(A.x, -.6, 1.7); A.f = 1; G.shake = Math.min(G.shake, .12); this.on = 0;
  }
};
{ const s0 = step; step = () => { s0(); Reel.run(); }; const p0 = Sound.play; Sound.play = function (n, v = 1, ...r) { return Reel.on ? !Reel.loud || p0.call(this, n, v * .5, ...r) || true : p0.call(this, n, v, ...r); }; } // heard once, then it carries on quietly
