// Today's fight, and challenges: a short code holds one exact fight and the score to beat, so friends can compare without a server.
const Duel = {
  F: ['ronin', 'voss', 'okoro', 'sol', 'dolan', 'yrsa', 'smelter', 'knell', 'nine', 'foreman'], from: null,
  /* ---- the code: every choice packed into one number, with a check digit pair ---- */
  code(c, score) {
    const S = Object.keys(STAGES), L = [[this.F.indexOf(c.foe), 16], [SKINS[c.foe].findIndex(s => s.id === c.look) + 1, 8], [RULES.findIndex(r => r.id === c.rule) + 1, 8], [TEMPERS.findIndex(t => t.id === c.temper) + 1, 16], [S.indexOf(c.stage), 8], [c.lv ?? G.level, 4], [clamp(Math.round(((c.d ?? .62) - .52) / .05), 0, 7), 8], [ROSTER.findIndex(o => o.id === (c.by || ROSTER[G.pick].id)), 16], [Math.min(9999, Math.round(score / 10)), 10000]];
    let n = 0; for (const [v, m] of L) n = n * m + v; return 'fury-' + (n * 97 + n % 97).toString(36);
  },
  read(t) {
    const m = /fury-([a-z0-9]{4,12})\b/i.exec(t || ''); if (!m) return null; let n = parseInt(m[1].toLowerCase(), 36); if (!Number.isSafeInteger(n)) return null; const k = n % 97; n = Math.floor(n / 97); if (n % 97 !== k) return null;
    const cut = m => { const v = n % m; n = Math.floor(n / m); return v; }, score = cut(10000) * 10, by = ROSTER[cut(16)], ds = cut(8), lv = cut(4), stage = Object.keys(STAGES)[cut(8)], ti = cut(16), ri = cut(8), li = cut(8), foe = this.F[cut(16)]; if (n || !by || !foe || !stage || lv > 2) return null;
    const look = SKINS[foe][li - 1], temper = TEMPERS[ti - 1], rule = RULES[ri - 1]; if ((li && !look) || (ti && !temper) || (ri && !rule)) return null;
    return { foe, look: look?.id || null, rule: rule?.id || null, temper: temper?.id || null, stage, lv, by: by.id, score, arts: 1, d: .52 + ds * .05 };
  },
  key() { return Ladder.contract().day; }, best() { const b = store.get('dayBest', {}); return b.day === this.key() ? b.s : 0; }, done() { return store.get('contract', '') === this.key(); },
  score(win) { const c = G.cine; return Math.round(((G.score || 0) + (win ? 1000 + Math.max(0, A.hp) * 10 + (c?.a === A ? 500 : 0) : 0)) / 10) * 10; },
  link(c) { return Full.own && Full.alone ? location.origin + location.pathname + '#' + c : c; },
  /* ---- the fight ---- */
  go(c, friend) {
    this.shut(); const n = v => v.toLocaleString(), back = () => { G.bout = null; show('title'); showPick(); this.open(friend ? c : null); }, first = !friend && !this.done(), who = lookOf(c.foe, c.look)?.name || nameOf(c.foe); let sc = 0;
    const end = win => { sc = this.score(win); this.last = { c: { ...c, lv: c.lv ?? G.level, by: ROSTER[G.pick].id }, s: sc }; if (!friend && win && sc > this.best()) store.set('dayBest', { day: this.key(), s: sc }); $('rp').textContent = n(sc); $('share').hidden = !win; };
    Bout.go({
      mode: 'contract', ...c, prize: first ? 250 : 0, what: friend ? 'Challenge' : 'Contract', wt: 'You win', nt: friend ? 'Again' : 'Beat your score', rk: '1', retry: () => this.go(c, friend), ls: friend ? ' wins. ' + n(c.score) + ' still stands.' : ' got away. Today is not over.',
      won: () => { const B = G.bout, was = this.best(); end(true); if (friend) { B.wt = sc > c.score ? 'Challenge beaten' : 'Not quite'; B.ws = sc > c.score ? `${n(sc)} beats ${n(c.score)}. Send it back.` : `${n(sc)} against ${n(c.score)}. You need ${n(c.score - sc + 10)} more.`; } else { B.ws = `Score ${n(sc)}` + (was && sc <= was ? `. Best today ${n(was)}.` : was ? `, up from ${n(was)}.` : '. A new fighter tomorrow.'); if (first) { store.set('contract', this.key()); tally('contract'); } } },
      lost: () => end(false), next: () => this.go(c, friend), leave: back
    }); this.who = who;
  },
  /* ---- the screen ---- */
  shut() { $('duel').hidden = true; $('dcode').hidden = true; },
  open(c) {
    if (Closet.live) Closet.leave(); const f = c || Ladder.contract(), row = $('drow'), b = (t, k, fn) => { const e = document.createElement('button'); e.className = k; e.textContent = t; e.onclick = fn; row.append(e); }; row.replaceChildren(); $('dcode').hidden = true; $('duel').hidden = false;
    $('dt').textContent = c ? 'You are challenged' : "Today's fight"; $('dw').textContent = lookOf(f.foe, f.look)?.name || nameOf(f.foe); $('dd').textContent = extras({ ...f, boss: 0 }); $('ds').textContent = c ? `Your friend scored ${c.score.toLocaleString()} as ${nameOf(c.by)}` : this.best() ? `Your best today: ${this.best().toLocaleString()}` : this.done() ? 'Beaten today' : 'Win it for 250 coins';
    b('Fight as ' + ROSTER[G.pick].name.replace(/^The /, ''), 'big', () => { if (G.ready) this.go(f, !!c); }); if (!c) b('I have a code', 'txt', () => this.ask()); b('Back', 'txt', () => { this.shut(); this.mark(); });
  },
  ask() { $('dcode').hidden = false; $('dgive').hidden = true; const t = $('dtxt'); t.readOnly = false; t.value = ''; t.placeholder = 'fury-'; $('dgo').hidden = false; $('dmsg').textContent = 'Paste the code your friend sent.'; t.focus(); },
  give() { // hand your score to someone
    const { c, s } = this.last, k = this.code(c, s), t = $('dtxt'), row = $('drow'); this.open(); row.replaceChildren(); $('dt').textContent = 'Challenge a friend'; $('dw').textContent = s.toLocaleString() + ' to beat'; $('dd').textContent = ''; $('ds').textContent = 'Same opponent, same rules. Who does it better?';
    $('dcode').hidden = false; $('dgo').hidden = true; $('dgive').hidden = false; t.readOnly = true; t.value = `I scored ${s.toLocaleString()} as ${nameOf(c.by)} in Hollow Fury. Beat it: ${this.link(k)}`; $('dmsg').textContent = Full.own && Full.alone ? 'Send this. The link opens your fight.' : 'Send this. They tap Today, then I have a code.';
    const e = document.createElement('button'); e.className = 'txt'; e.textContent = 'Back'; e.onclick = () => this.shut(); row.append(e);
  },
  async copy() { const t = $('dtxt'); if (navigator.share && Full.own && Full.alone) { try { await navigator.share({ text: t.value }); return; } catch (e) { if (e.name === 'AbortError') return; } } $('dmsg').textContent = await copyFrom(t) ? 'Copied. Paste it in a message.' : 'Your browser blocked copying. Hold the text and choose Copy.'; },
  mark() { const c = Ladder.contract(), d = this.done(); $('todayw').textContent = d ? 'Beaten' : '250 coins'; $('today').classList.toggle('dot', !d); $('today').setAttribute('aria-label', "Today's fight, " + (lookOf(c.foe, c.look)?.name || nameOf(c.foe))); },
  hash() { const c = this.read(location.hash); if (!c) return; const t = setInterval(() => { if (G.ready && G.mode === 'title' && Opening.gone && !Opening.on && !$('title').hidden) { clearInterval(t); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } this.open(c); } }, 300); }
};
Ladder.daily = () => Duel.go(Ladder.contract());
{ const brain = Bout.brain; Bout.brain = B => { if (B.lv === undefined) return brain(B); const l = G.level; G.level = B.lv; try { return brain(B); } finally { G.level = l; } }; // a challenge is as hard as it was for the sender
  const res = Bout.result; Bout.result = w => { $('share').hidden = true; res.call(Bout, w); if (G.bout && Duel.last && G.bout.mode === 'contract') $('rp').textContent = Duel.last.s.toLocaleString(); }; }
$('today').onclick = () => { if (G.ready) Duel.open(); }; $('share').onclick = () => Duel.give(); $('dgive').onclick = () => Duel.copy();
$('dgo').onclick = () => { const c = Duel.read($('dtxt').value); if (!c) { $('dmsg').textContent = 'That code does not work. Copy the whole message and try again.'; return; } Duel.open(c); };
$('menu').addEventListener('click', () => Duel.mark()); addEventListener('hashchange', () => Duel.hash()); addEventListener('focus', () => Duel.mark()); Duel.mark(); Duel.hash();

/* ---- put the game on the phone as an app ---- */
const App = {
  ask: window.pitAsk || null, android: /Android/.test(navigator.userAgent),
  mark() { $('app').hidden = Full.app; },
  async tap() { if (window.pitAsk) { const p = window.pitAsk; window.pitAsk = null; p.prompt(); const r = await p.userChoice.catch(() => 0); if (r?.outcome === 'accepted') { $('app').hidden = true; toast('Installed', 'Open Hollow Fury from its icon'); } return; } this.show(); },
  show() {
    const own = Full.own && Full.alone, L = Full.ios ? [own ? 'Tap the Share button in Safari' : 'Open this page in Safari and tap Share', 'Choose Add to Home Screen', 'Open Hollow Fury from its new icon'] : this.android ? [own ? 'Tap the menu at the top right of your browser' : 'Open this page in Chrome and tap its menu', 'Choose Install app or Add to Home screen', 'Open Hollow Fury from its new icon'] : ['Open this page on your phone', 'Tap Get app again there', 'It will show you the steps'];
    $('insts').replaceChildren(...L.map(t => { const e = document.createElement('li'); e.textContent = t; return e; })); const xp = Object.keys(store.get('career', {})).length; $('instp').textContent = own ? 'No address bar, and it opens faster.' : 'On this link the address bar may stay.'; $('instc').hidden = !(Full.ios && xp); $('instn').hidden = $('instc').hidden; $('inst').hidden = false;
  }
};
$('app').onclick = () => App.tap(); $('instc').onclick = async () => { const t = $('codet'); $('inst').hidden = true; Settings.open(); $('codeb').click(); for (let i = 0; i < 30 && !t.value; i++) await nap(50); $('ccopy').click(); }; addEventListener('appinstalled', () => { $('app').hidden = true; }); App.mark(); Full.tell = () => App.show();
