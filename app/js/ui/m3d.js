import { kitOf } from '../data/kits.js';
// Partida em 3D: o motor (LiveMatch) decide tudo; a cena 3D (m3d/index.html, num iframe) encena cada lance.
import { SET } from '../settings.js';
import { formOf, atOf } from '../engine/match.js';
import { crest } from './art.js';

const SHOT = ['gol', 'def', 'trave', 'fora'];
const NUM = { GOL: 1, LD: 2, ZAG: 4, LE: 6, VOL: 5, MC: 8, MEI: 10, PD: 7, PE: 11, ATA: 9, ALD: 2, ALE: 6, SA: 10 };
function hexRgb(h) { const n = parseInt((h || '#888888').slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function cdist(a, b) { const A = hexRgb(a), B = hexRgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); }
const short = (n) => { const s = (n || '').split(' '); return s.length > 1 && n.length > 12 ? s[s.length - 1] : n; };

export class Match3D {
  constructor(host, G, m, userSide, hooks, opt = {}) {
    this.G = G; this.m = m; this.us = userSide; this.h = hooks; this.opt = opt;
    this._speed = 2; this._paused = false; this.score = [0, 0]; this.done = false; this._replays = true; this._names = true;
    this.acc = 0; this.wait = null; this.ready = false; this.sid = 0; this.waitT = 0;
    const fr = document.createElement('iframe'); fr.className = 'm3d'; fr.title = 'Partida em 3D';
    fr.src = `m3d/index.html?embed=1&q=${SET.q3d ?? 1}`; host.appendChild(fr); this.fr = fr;
    this.onMsg = (e) => { if (e.source === fr.contentWindow) this.msg(e.data || {}); };
    window.addEventListener('message', this.onMsg);
    this.loadT = setTimeout(() => { if (!this.ready) this.h.onFail?.(); }, 20000);
  }
  walkBtn() { if (this.sk) return; const b = document.createElement('button'); b.className = 'btn m3d-skip'; b.textContent = 'Pular entrada ›'; b.onclick = () => { this.post({ t: 'skipWalk' }); b.remove(); }; this.fr.parentElement.appendChild(b); this.sk = b; }
  post(o) { try { this.fr.contentWindow?.postMessage(o, '*'); } catch {} }
  get paused() { return this._paused; } set paused(v) { this._paused = v; this.post({ t: 'pause', v }); if (!v && this.halfWait) { this.halfWait = false; this.hold = false; this.post({ t: 'kick2' }); } }
  get speed() { return this._speed; } set speed(v) { this._speed = v; this.post({ t: 'speed', n: this.ts() }); }
  get replays() { return this._replays; } set replays(v) { this._replays = v; this.post({ t: 'replays', v }); }
  get names() { return this._names; } set names(v) { this._names = v; this.post({ t: 'names', v }); }
  ts() { return this._speed >= 8 ? 3 : this._speed >= 4 ? 2 : 1; }
  kits() {
    const hc = this.m.s[0].club, ac = this.m.s[1].club; const H = kitOf(hc), A = kitOf(ac);
    const home = { f: H.f, s: H.s, p: H.p, f2: H.f2, f3: H.f3, gk: '#f2c500', gks: '#151515' };
    let away = { f: A.f, s: A.s, p: A.p, f2: A.f2, f3: A.f3, gk: '#25c4d8', gks: '#0b3a40' };
    if (cdist(H.f, A.f) < 110) { const a1 = cdist(H.f, ac.c2) > 110 ? ac.c2 : (cdist(H.f, '#ffffff') > 150 ? '#ffffff' : '#111111'); away = { f: a1, s: ac.c1 === a1 ? '#000000' : ac.c1, p: 0, gk: '#25c4d8', gks: '#0b3a40' }; }
    return [home, away];
  }
  team(s) {
    const sd = this.m.s[s], form = formOf(sd.tact), used = new Set();
    return sd.xi.map((id, i) => { const p = this.G.players[id]; const [pos, fx, fy] = form[i] || ['MC', 0.5, 0.5]; let n = NUM[pos] || 8; while (used.has(n)) n += n < 12 ? 11 : 1; used.add(n);
      const at = p ? atOf(p) : {}; return { id: id ?? i, name: short(p?.n || '—'), num: n, pos, fx, fy: pos === 'GOL' ? 0 : fy, rit: at['Ritmo'] ?? p?.ovr ?? 60, fin: at['Finalização'] ?? 60, ovr: p?.ovr ?? 60 }; });
  }
  // 6.3: clima da torcida da casa — 'bad' (fase muito ruim), 'good' (embalado) ou ''
  mood() { try { const c = this.m.s[0].club; const tb = this.G.comps?.[c.league]?.table?.[c.id]; const f = String(tb?.form || '').slice(-5); const d = (f.match(/D/g) || []).length;
    if (f.length >= 3 && (d >= 4 || /DDD$/.test(f))) return 'bad'; if (/VVV$/.test(f)) return 'good'; return ''; } catch { return ''; } }
  tactOf(i) { const t = this.m.s[i].tact || {}; return { ment: t.ment ?? 1, press: t.press ?? 1, linha: t.linha ?? 1, larg: t.larg ?? 1, arrows: t.arrows || {} }; }
  setTact(side) { this.post({ t: 'tact', side, tact: this.tactOf(side) }); this.post({ t: 'lineup', side, team: this.team(side) }); }
  msg(d) {
    switch (d.t) {
      case 'loaded': {
        const hc = this.m.s[0].club; const f = this.m.f; const night = (f && f.s === 1) || Math.random() < 0.35;
        this.post({ t: 'setup', body: (() => { const o = {}; for (const sd of this.m.s) for (const id of [...sd.xi, ...(sd.bench || [])]) { const p = this.G.players[id]; if (!p) continue; let h = 2166136261; for (const ch of String(p.key || p.n || id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0; const r = (k) => ((h >>> k) % 1000) / 1000; const fis = atOf(p)['Físico'] ?? p.ovr; const base = p.pos === 'GOL' ? 1.035 : p.pos === 'ZAG' ? 1.025 : p.pos === 'VOL' || p.pos === 'ATA' ? 1.0 : 0.985; o[id] = { h: Math.round((base + (r(3) - 0.5) * 0.07) * 1000) / 1000, w: Math.round(Math.max(0.94, Math.min(1.07, 0.97 + (fis - 65) / 30 * 0.06 + (r(11) - 0.5) * 0.03)) * 1000) / 1000, hc: r(17) < 0.08 ? 3 : Math.floor(r(23) * 3) }; } return o; })(), pace: (() => { const o = {}; for (const sd of this.m.s) for (const id of [...sd.xi, ...(sd.bench || [])]) { const p = this.G.players[id]; if (p) o[id] = atOf(p)['Ritmo'] ?? p.ovr; } return o; })(), home: { name: hc.name, c1: hc.c1, c2: hc.c2 }, clubs: this.m.s.map((sd) => ({ name: sd.club.name, key: sd.club.key || sd.club.name, crest: (() => { try { return crest(sd.club, 160); } catch { return ''; } })() })), stadium: hc.stadium || `Estádio ${hc.city || hc.name}`, kits: this.kits(), teams: [this.team(0), this.team(1)],
          time: this.opt.time || (night ? 'noite' : Math.random() < 0.5 ? 'dia' : 'tarde'), rain: !!this.opt.rain, replays: this._replays, names: this._names, ts: this.ts(), tact: [this.tactOf(0), this.tactOf(1)], final: !!this.opt.final, mood: this.mood(), gfx: (window.PCOS && window.PCOS.eq('gfx')) || '', uside: typeof this.us === 'number' ? this.us : -1 });
        break; }
      case 'walk': clearTimeout(this.loadT); this.walkBtn(); break;
      case 'ready': this.ready = true; clearTimeout(this.loadT); this.sk?.remove(); this.sk = null; this.h.onReady?.(); break;
      case 'xshot': try { window.PXSHOT?.(d, this.m); } catch {} break;
      case 'shotDone': if (this.wait && this.wait.id === d.id) this.resolve(); break;
      case 'resume': if (this.wait && this.wait.resolved) this.wait = null; break;
    }
  }
  resolve() {
    const w = this.wait; if (!w || w.resolved) return; w.resolved = true; const e = w.ev;
    if (e.t === 'gol') this.score[e.side]++; this.post({ t: 'score', s: this.score });
    this.h.onEvent(e);
    if (e.t !== 'gol') this.wait = null; else this.waitT = 0;
  }
  update(dt) {
    if (!this.ready || this.done || this._paused || this.hold) return;
    if (this.wait) { this.waitT += dt; if (this.waitT > (this.wait.resolved ? 30 : 28)) { if (!this.wait.resolved) this.resolve(); this.wait = null; } return; }
    this.acc += dt; if (this.acc < 2.6 / this.ts()) return; this.acc = 0; this.plan();
  }
  slotOf(side, id) { return this.m.s[side].xi.indexOf(id); }
  plan() {
    if (this.m.done) { this.finish(); return; }
    const evs = this.m.step();
    for (const e of evs) {
      if (SHOT.includes(e.t) && !this.wait) { let slot = this.slotOf(e.side, e.p); if (slot < 0) slot = 9; this.wait = { ev: e, id: ++this.sid }; this.waitT = 0; this.post({ t: 'shot', side: e.side, slot, out: e.t, id: this.sid }); }
      else if (SHOT.includes(e.t)) { if (e.t === 'gol') this.score[e.side]++; this.h.onEvent(e); this.post({ t: 'score', s: this.score }); }
      else if (e.t === 'int') { this.h.onEvent(e); this.post({ t: 'half' }); this.hold = true; this.halfWait = true; clearTimeout(this.halfT); this.halfT = setTimeout(() => this.h.onPause('int'), 4200 / this.ts()); }
      else if (e.t === 'fim') { this.h.onEvent(e); const sc = this.m.score; const w = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
        if (this.opt.final && w >= 0) { const cap = this.m.s[w].club.capId; let slot = cap != null ? this.slotOf(w, cap) : -1; if (slot < 0) slot = 9; this.post({ t: 'champ', side: w, cap: slot }); this.champT = setTimeout(() => this.finish(), 9000); this.h.onChamp?.(w); }
        else { this.post({ t: 'end' }); this.hold = true; clearTimeout(this.endT); this.endT = setTimeout(() => this.finish(), 4500); } }
      else { this.h.onEvent(e); const slot = this.slotOf(e.side, e.p); if (e.t === 'fal') this.post({ t: 'ev', e: 'fal', side: e.side }); else if (['sub', 'ver', 'am', 'les'].includes(e.t) && slot >= 0) this.post({ t: 'ev', e: e.t, side: e.side, slot, id: e.p, name: short(this.G.players[e.p]?.n || '') }); }
    }
  }
  finish() { if (this.done) return; this.done = true; this.h.onEnd(); }
  skipReplay() { this.post({ t: 'skip' }); }
  skipToEnd() {
    clearTimeout(this.halfT); this.halfWait = false; this.hold = false;
    if (this.wait && !this.wait.resolved) { const e = this.wait.ev; this.h.onEvent(e, true); if (e.t === 'gol') this.score[e.side]++; }
    this.wait = null;
    while (!this.m.done) for (const e of this.m.step()) { this.h.onEvent(e, true); if (e.t === 'gol') this.score[e.side]++; }
    this.score = this.m.score.slice(); this.post({ t: 'score', s: this.score }); this.post({ t: 'end' }); this.finish();
  }
  inject(e) { if (e.t === 'gol') { this.score[e.side]++; this.post({ t: 'score', s: this.score }); this.post({ t: 'goalReset', side: e.side }); } }
  resize() {} draw() {}
  destroy() { window.removeEventListener('message', this.onMsg); clearTimeout(this.loadT); clearTimeout(this.halfT); clearTimeout(this.endT); clearTimeout(this.champT); this.sk?.remove(); this.fr.remove(); }
}
