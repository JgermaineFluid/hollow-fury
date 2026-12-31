'use strict';
// Settings: sound, picture, where the buttons sit, and a code that carries your progress to another phone.
const Pads = {
  v: { s: 1, o: 1, px: 0, py: 0, ax: 0, ay: 0, swap: 0, ...store.get('pads', {}) },
  apply() { // offsets are kept as a share of the screen, and nothing may leave it
    const v = this.v, W = innerWidth, H = innerHeight, P = $('pad'), R = $('acts'), b = document.body; b.classList.toggle('swap', !!v.swap); for (const e of [P, R]) { e.style.setProperty('--ks', v.s); e.style.setProperty('--ko', v.o); e.style.transform = 'none'; }
    const both = P.offsetWidth + R.offsetWidth; if (both > W - 28) for (const e of [P, R]) e.style.setProperty('--ks', v.s * (W - 28) / both);
    for (const [e, x, y] of [[P, 'px', 'py'], [R, 'ax', 'ay']]) { const r = e.getBoundingClientRect(); if (!r.width) { this.late = 1; continue; } const top = e === R ? H * .3 : H * .2, dx = clamp(v[x] * W, 4 - r.left, W - 4 - r.right), dy = clamp(v[y] * H, Math.min(0, top - r.top), H - 6 - r.bottom); e.style.transform = `translate(${dx}px,${dy}px)`; }
  },
  save() { store.set('pads', this.v); this.apply(); },
  edit() {
    $('set').hidden = true; document.body.classList.add('editing'); $('padedit').hidden = false; this.apply(); this.marks();
  },
  done() { document.body.classList.remove('editing'); $('padedit').hidden = true; $('set').hidden = false; },
  marks() { $('pes').textContent = Math.round(this.v.s * 100) + '%'; $('peo').textContent = Math.round(this.v.o * 100) + '%'; },
  bump(k, d, a, b) { this.v[k] = Math.round(clamp(this.v[k] + d, a, b) * 100) / 100; this.save(); this.marks(); }
};
{ const e = $('pedrag'); let g = null; const at = (b, v) => { const r = b.getBoundingClientRect(); return Math.hypot(v.clientX - (r.left + r.right) / 2, v.clientY - (r.top + r.bottom) / 2); };
  e.addEventListener('pointerdown', v => { v.preventDefault(); const p = at($('pad'), v) < at($('acts'), v) ? 'p' : 'a', m = new DOMMatrix(getComputedStyle($(p === 'p' ? 'pad' : 'acts')).transform); g = { p, x: v.clientX - m.e, y: v.clientY - m.f }; try { e.setPointerCapture(v.pointerId); } catch (_) { } });
  e.addEventListener('pointermove', v => { if (!g) return; Pads.v[g.p + 'x'] = (v.clientX - g.x) / innerWidth; Pads.v[g.p + 'y'] = (v.clientY - g.y) / innerHeight; Pads.apply(); });
  const up = () => { if (!g) return; const p = g.p, m = new DOMMatrix(getComputedStyle($(p === 'p' ? 'pad' : 'acts')).transform); Pads.v[p + 'x'] = m.e / innerWidth; Pads.v[p + 'y'] = m.f / innerHeight; g = null; Pads.save(); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); }
$('pesm').onclick = () => Pads.bump('s', -.05, .75, 1.3); $('pesp').onclick = () => Pads.bump('s', .05, .75, 1.3); $('peom').onclick = () => Pads.bump('o', -.15, .4, 1.6); $('peop').onclick = () => Pads.bump('o', .15, .4, 1.6);
$('peswap').onclick = () => { const v = Pads.v; v.swap = v.swap ? 0 : 1; v.px = v.py = v.ax = v.ay = 0; Pads.save(); }; $('pereset').onclick = () => { Object.assign(Pads.v, { s: 1, o: 1, px: 0, py: 0, ax: 0, ay: 0, swap: 0 }); Pads.save(); Pads.marks(); }; $('pedone').onclick = () => Pads.done();
addEventListener('resize', () => Pads.apply()); { const s2 = show; show = m => { s2(m); if (!['title', 'result', 'scene'].includes(m) && Pads.late) { Pads.late = 0; Pads.apply(); } }; } Pads.late = 1;

/* ---- progress as a code: other games' players lose everything with the phone ---- */
const Backup = {
  async pipe(u, S) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer()); },
  all() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('pit.') && k !== 'pit.q') o[k.slice(4)] = localStorage.getItem(k); } return o; },
  async make() { const u = await this.pipe(new TextEncoder().encode(JSON.stringify(this.all())), new CompressionStream('deflate-raw')); let s = ''; for (const b of u) s += String.fromCharCode(b); return 'PIT1.' + btoa(s); },
  async read(t) { const m = /^PIT1\.([A-Za-z0-9+/=]+)$/.exec(t.replace(/\s+/g, '')); if (!m) return null; try { const u = await this.pipe(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')), o = JSON.parse(new TextDecoder().decode(u)); for (const k in o) { if (!/^[\w.]+$/.test(k) || typeof o[k] !== 'string') return null; JSON.parse(o[k]); } return Object.keys(o).length ? o : null; } catch (e) { return null; } },
  put(o) { for (const k of Object.keys(this.all())) localStorage.removeItem('pit.' + k); for (const k in o) localStorage.setItem('pit.' + k, o[k]); }
};
const Settings = {
  open() { $('set').hidden = false; $('code').hidden = true; this.mark(); },
  mark() { $('snd').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('vib').textContent = G.novib ? 'Vibration off' : 'Vibration on'; $('pic').textContent = G.smooth ? 'Picture: smoothest' : 'Picture: automatic'; },
  smooth() { if (G.smooth) { quality = clampQ(.8); G.lite = 1; } else { quality = clampQ(matchMedia('(pointer:coarse)').matches ? 1.6 : 2); G.lite = 0; renderer.shadowMap.autoUpdate = true; store.set('q', 0); } size(); }
};
G.smooth = store.get('smooth', 0); if (G.smooth) Settings.smooth();
$('gear').onclick = $('gear2').onclick = () => Settings.open(); $('sdone').onclick = () => { $('set').hidden = true; };
$('vib').onclick = () => { G.novib = G.novib ? 0 : 1; store.set('novib', G.novib); Settings.mark(); buzz(30); }; $('pic').onclick = () => { G.smooth = G.smooth ? 0 : 1; store.set('smooth', G.smooth); Settings.smooth(); Settings.mark(); }; $('padb').onclick = () => Pads.edit();
$('codeb').onclick = async () => { $('code').hidden = false; $('codet').value = ''; $('codem').textContent = 'Copy this code and keep it somewhere safe. To bring progress back, paste a code here and press Load.'; $('codet').value = await Backup.make(); };
const copyFrom = async t => { t.focus(); t.select(); t.setSelectionRange(0, t.value.length); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (_) { } } return ok; };
$('ccopy').onclick = async () => { $('codem').textContent = await copyFrom($('codet')) ? 'Copied. Paste it into a note or a message to yourself.' : 'Your browser blocked copying. The code is selected, so hold it and choose Copy.'; };
$('codet').oninput = () => { Settings.sure = null; $('cload').textContent = 'Load'; };
$('cload').onclick = async () => {
  const t = $('codet').value; if (Settings.sure && Settings.sure[0] === t) { Backup.put(Settings.sure[1]); location.reload(); return; }
  const o = await Backup.read(t); if (!o) { $('codem').textContent = 'That code is incomplete or has a typo. Copy the whole thing and try again.'; return; } const n = k => { try { return JSON.parse(o[k]); } catch (e) { return null; } }; Settings.sure = [t, o]; $('codem').textContent = `This code holds ${coinText(+n('coins') || 0)} and ${Object.values(n('own') || {}).flat().length} outfits. It replaces what is on this phone.`; $('cload').textContent = 'Replace it';
};
Settings.mark();

/* ---- full screen. Android and computers can do it from a button; an iPhone only hides its bars for a page opened from the Home Screen. ---- */
const Full = {
  app: navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches, ios: /iPhone|iPod/.test(navigator.userAgent), alone: (() => { try { return window.top === window; } catch (e) { return false; } })(), own: !!document.querySelector('link[rel=manifest]'),
  can() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }, on() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  async toggle() { const e = document.documentElement; try { store.set('nofull', this.on() ? 1 : 0); if (this.on()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { await (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' }); screen_lock(); } } catch (x) { toast('Full screen', 'This browser said no'); } },
  mark() { $('full').textContent = this.on() ? 'Leave full screen' : 'Full screen'; $('full').hidden = this.app || !(this.can() || (this.ios && this.own && this.alone)); },
  tell() { $('instp').textContent = 'Tap the Share button in Safari, choose Add to Home Screen, then open Hollow Fury from its new icon. No address bar, and it loads faster.'; $('inst').hidden = false; }
};
$('full').onclick = () => Full.can() ? Full.toggle() : Full.tell(); $('instok').onclick = () => { $('inst').hidden = true; }; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => Full.mark()); Full.mark();
if (Full.ios && Full.own && Full.alone && !Full.app && !store.get('told', 0)) { const t = setInterval(() => { if (G.mode === 'title' && Opening.gone && !Opening.on && !$('title').hidden) { clearInterval(t); store.set('told', 1); setTimeout(() => Full.tell(), 1200); } }, 400); }
if (Full.own && Full.alone && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
