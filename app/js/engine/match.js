import { setPieceChance } from './coach.js';
import { aiInMatch } from './universe.js';
import { attrs } from './youth.js';
import { clamp, rnd, ri, poisson, weighted, posFit, avg, pick } from '../util.js';

// Formações: posição + coordenadas (x 0..1 largura, y 0..1 do próprio gol ao ataque)
export const FORMATIONS = {
  '4-3-3': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .4], ['MC', .7, .5], ['MC', .3, .5], ['PD', .85, .75], ['ATA', .5, .82], ['PE', .15, .75]],
  '4-4-2': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['MC', .62, .48], ['MC', .38, .48], ['PD', .88, .55], ['PE', .12, .55], ['ATA', .62, .8], ['ATA', .38, .8]],
  '4-2-3-1': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .62, .4], ['VOL', .38, .4], ['MEI', .5, .62], ['PD', .85, .68], ['PE', .15, .68], ['ATA', .5, .85]],
  '4-1-4-1': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .38], ['MC', .64, .55], ['MC', .36, .55], ['PD', .88, .62], ['PE', .12, .62], ['ATA', .5, .84]],
  '4-4-2 L': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .38], ['MC', .72, .5], ['MC', .28, .5], ['MEI', .5, .64], ['ATA', .62, .82], ['ATA', .38, .82]],
  '3-5-2': [['GOL', .5, .04], ['ZAG', .72, .2], ['ZAG', .5, .18], ['ZAG', .28, .2], ['LD', .9, .48], ['VOL', .5, .4], ['MC', .66, .52], ['MC', .34, .52], ['LE', .1, .48], ['ATA', .62, .8], ['ATA', .38, .8]],
  '5-3-2': [['GOL', .5, .04], ['LD', .9, .3], ['ZAG', .7, .2], ['ZAG', .5, .18], ['ZAG', .3, .2], ['LE', .1, .3], ['VOL', .5, .42], ['MC', .7, .5], ['MC', .3, .5], ['ATA', .62, .78], ['ATA', .38, .78]],
  '3-4-3': [['GOL', .5, .04], ['ZAG', .72, .2], ['ZAG', .5, .18], ['ZAG', .28, .2], ['LD', .9, .48], ['MC', .62, .45], ['MC', .38, .45], ['LE', .1, .48], ['PD', .82, .76], ['ATA', .5, .84], ['PE', .18, .76]],
  '4-1-2-1-2': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .38], ['MC', .72, .52], ['MC', .28, .52], ['MEI', .5, .64], ['ATA', .62, .82], ['ATA', .38, .82]],
  '4-3-2-1': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .4], ['MC', .72, .46], ['MC', .28, .46], ['MEI', .66, .66], ['MEI', .34, .66], ['ATA', .5, .84]],
  '4-2-2-2': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .62, .4], ['VOL', .38, .4], ['MEI', .78, .62], ['MEI', .22, .62], ['ATA', .62, .82], ['ATA', .38, .82]],
  '4-5-1': [['GOL', .5, .04], ['LD', .85, .25], ['ZAG', .62, .2], ['ZAG', .38, .2], ['LE', .15, .25], ['VOL', .5, .4], ['MC', .68, .5], ['MC', .32, .5], ['PD', .88, .6], ['PE', .12, .6], ['ATA', .5, .82]],
  '3-4-2-1': [['GOL', .5, .04], ['ZAG', .72, .2], ['ZAG', .5, .18], ['ZAG', .28, .2], ['LD', .9, .46], ['MC', .62, .44], ['MC', .38, .44], ['LE', .1, .46], ['MEI', .66, .66], ['MEI', .34, .66], ['ATA', .5, .84]],
  '3-4-1-2': [['GOL', .5, .04], ['ZAG', .72, .2], ['ZAG', .5, .18], ['ZAG', .28, .2], ['LD', .9, .46], ['MC', .62, .44], ['MC', .38, .44], ['LE', .1, .46], ['MEI', .5, .64], ['ATA', .62, .82], ['ATA', .38, .82]],
  '5-4-1': [['GOL', .5, .04], ['LD', .9, .3], ['ZAG', .7, .2], ['ZAG', .5, .18], ['ZAG', .3, .2], ['LE', .1, .3], ['MC', .62, .46], ['MC', .38, .46], ['PD', .85, .6], ['PE', .15, .6], ['ATA', .5, .8]],
};
export const MENT = ['Defensiva', 'Equilibrada', 'Ofensiva'];
// instruções extras do time: cada uma tem efeito nos números do jogo
export const INSTR = {
  tempo: { n: 'Ritmo', o: ['Cadenciado', 'Normal', 'Acelerado'], fx: [{ ctl: 1, att: -0.8 }, {}, { att: 1, def: -0.6 }] },
  larg: { n: 'Largura', o: ['Por dentro', 'Normal', 'Pelas pontas'], fx: [{ ctl: 1, att: -0.4 }, {}, { att: 1, ctl: -0.6 }] },
  linha: { n: 'Linha defensiva', o: ['Baixa', 'Média', 'Alta'], fx: [{ def: 1.5, att: -1 }, {}, { ctl: 1.2, def: -1.2 }] },
  passe: { n: 'Passes', o: ['Curtos', 'Mistos', 'Longos'], fx: [{ ctl: 1.5, att: -0.5 }, {}, { att: 1, ctl: -1.5 }] },
  marc: { n: 'Marcação', o: ['Por zona', 'Individual'], fx: [{}, { def: 0.8, ctl: -0.4 }] },
  bola: { n: 'Bolas paradas', o: ['Curtas', 'Na área'], fx: [{ ctl: 0.3 }, { att: 0.6 }] },
  contra: { n: 'Contra-ataque', o: ['Não', 'Sim'], fx: [{}, { att: 0.4, ctl: -0.8, def: 0.4 }] },
  impd: { n: 'Linha de impedimento', o: ['Não', 'Sim'], fx: [{}, { def: 0.5, ctl: 0.3 }] },
  foco: { n: 'Lado do ataque', o: ['Esquerda', 'Equilibrado', 'Direita'], fx: [{ att: 0.3 }, {}, { att: 0.3 }] },
  perda: { n: 'Ao perder a bola', o: ['Recompor', 'Normal', 'Pressionar na hora'], fx: [{ def: 0.8, ctl: -0.4 }, {}, { ctl: 0.9, def: -0.5 }] },
  cera: { n: 'Segurar o jogo', o: ['Não', 'Quando estiver ganhando'], fx: [{}, {}] },
  liber: { n: 'Liberdade criativa', o: ['Disciplinado', 'Normal', 'Livre'], fx: [{ def: 0.5, att: -0.4 }, {}, { att: 0.8, def: -0.5 }] },
  forca: { n: 'Força da marcação', o: ['Leve', 'Normal', 'Forte'], fx: [{ def: -0.8, ctl: -0.4 }, {}, { def: 1, ctl: 0.6 }] }, // 8.0: forte rouba mais bolas, mas faz mais faltas e leva mais cartões
};
// 8.0: formação sem a bola (bloco defensivo). Mais defensores = defesa mais forte, ataque um pouco mais lento na transição
export function formDefFx(t) { const fd = t?.formDef && FORMATIONS[t.formDef]; if (!fd) return { att: 0, def: 0, ctl: 0 }; const f0 = formOf(t);
  const my = (f) => { const o = f.filter((x) => x[0] !== 'GOL'); return o.reduce((a, x) => a + x[2], 0) / o.length; }; const mids = (f) => f.filter((x) => x[0] !== 'GOL' && x[2] >= 0.35 && x[2] <= 0.64).length;
  const dy = my(f0) - my(fd); const dm = mids(fd) - mids(f0); const cl = (v, a) => Math.max(-a, Math.min(a, v));
  return { def: cl(dy * 22 + dm * 0.25, 2.5), att: -cl(Math.max(0, dy) * 8, 1.2), ctl: cl(dm * 0.3 - Math.max(0, dy) * 3, 1.2) }; }
export const FOUL_K = [0.6, 1, 1.6];
export function instrFx(t) { const r = { att: 0, def: 0, ctl: 0 }; for (const [k, d] of Object.entries(INSTR)) { const f = d.fx[t?.[k] ?? (d.o.length === 3 ? 1 : 0)] || {}; for (const x of ['att', 'def', 'ctl']) r[x] += f[x] || 0; } return r; }
// formação do time (aceita formação personalizada arrastando no campinho)
export function formOf(t) { return (t && t.form === 'Personalizada' && t.custom && t.custom.length === 11) ? t.custom : FORMATIONS[t?.form] || FORMATIONS['4-3-3']; }
// função automática pela posição no campo (x = largura 0..1, y = profundidade 0..1)
export function roleAt(x, y) {
  const wide = x > 0.74 ? 'R' : x < 0.26 ? 'L' : '';
  if (y < 0.33) return wide === 'R' ? 'LD' : wide === 'L' ? 'LE' : 'ZAG';
  if (y < 0.46) return wide === 'R' ? 'LD' : wide === 'L' ? 'LE' : 'VOL';
  if (y < 0.6) return wide === 'R' ? 'PD' : wide === 'L' ? 'PE' : 'MC';
  if (y < 0.72) return wide === 'R' ? 'PD' : wide === 'L' ? 'PE' : 'MEI';
  return wide === 'R' ? 'PD' : wide === 'L' ? 'PE' : 'ATA';
}
export const PRESS = ['Baixa', 'Média', 'Alta'];

export function available(p) { return p && p.inj <= 0 && p.sus <= 0; }

// desgaste por minuto em campo (posição, idade, pressão)
export const FITPOS = { GOL: 5, ZAG: 13, LD: 18, LE: 18, ALD: 19, ALE: 19, VOL: 17, MC: 18, MEI: 17, PD: 18, PE: 18, SA: 17, ATA: 16 };
export function fitRate(p, tact) { const ag = p.age >= 33 ? 1.3 : p.age >= 30 ? 1.15 : p.age <= 21 ? 0.92 : 1; return (FITPOS[p.pos] || 24) * ag / 90 * (1 + ((tact?.press ?? 1) - 1) * 0.15); }
export function effAt(p, slot, minute = 0, en = null) {
  const fit = en != null ? Math.max(15, en) : Math.max(30, p.fit - (minute > 55 ? (minute - 55) * 0.35 : 0));
  return p.ovr * posFit(p.pos, slot) * (0.8 + 0.2 * fit / 100) * (0.94 + 0.12 * p.mor / 100);
}

export function squadOf(G, cid, youth) { const e = G._idx?.get(cid); if (e) return (youth ? e.y : e.s).filter((p) => p.club === cid && !!p.u20 === !!youth); return G.players.filter((p) => p && p.club === cid && !!p.u20 === !!youth); }

// Escalação automática gulosa
export function autoLineup(G, club, youth, keepFit = true, pool0 = null) {
  const form = formOf(club.tact);
  let pool = (pool0 || squadOf(G, club.id, youth).filter((p) => !youth || !p.u17)).filter(available);
  if (!pool0 && !youth && pool.length < 14) pool = pool.concat(squadOf(G, club.id, true).filter(available).sort((a, b) => b.ovr - a.ovr).slice(0, 14 - pool.length));
  const used = new Set(); const xi = new Array(form.length).fill(-1);
  const order = form.map((f, i) => i).sort((a, b) => (form[a][0] === 'GOL' ? -1 : 0) - (form[b][0] === 'GOL' ? -1 : 0));
  for (const i of order) {
    const slot = form[i][0]; let best = null, bv = -1;
    for (const p of pool) {
      if (used.has(p.id)) continue;
      let v = effAt(p, slot); if (keepFit && p.fit < 70) v *= 0.85; if (p.pc && G.pc) v += G.pc.trustB || 0;
      if (v > bv) { bv = v; best = p; }
    }
    if (best) { xi[i] = best.id; used.add(best.id); }
  }
  const bench = pool.filter((p) => !used.has(p.id)).sort((a, b) => b.ovr - a.ovr);
  const bn = [];
  const gk = bench.find((p) => p.pos === 'GOL'); if (gk) bn.push(gk.id);
  for (const p of bench) { if (bn.length >= 9) break; if (!bn.includes(p.id)) bn.push(p.id); }
  if (G.pc) { const q = bench.find((p) => p.pc); if (q && !bn.includes(q.id) && (G.pc.trust ?? 50) >= 20) { if (bn.length >= 9) bn.pop(); bn.push(q.id); } }
  return { xi, bench: bn };
}

export function validLineup(G, club, lu, youth) {
  if (!lu || !lu.xi || lu.xi.length !== 11) return false;
  const form = formOf(club.tact);
  if (!form || form.length !== 11) return false;
  const seen = new Set();
  for (const id of lu.xi.concat(lu.bench || [])) {
    const p = G.players[id]; if (!p || p.club !== club.id || !available(p) || seen.has(id)) return false;
    if (!youth && p.u20 && !lu.xi.includes(id) && false) return false;
    seen.add(id);
  }
  return true;
}

// teste: atributos da carta valem no jogo (Ritmo, Finalização, Passe, Drible, Defesa, Físico)
const _AT = new WeakMap();
export function atOf(p) { let c = _AT.get(p); if (!c || c.o !== p.ovr || c.p !== p.pos) { const a = attrs(p); c = { o: p.ovr, p: p.pos, v: Object.fromEntries(a.map(([k, v]) => [k, v])) }; _AT.set(p, c); } return c.v; }
function lineVal(p, L, e) {
  const a = atOf(p); if (L === 'G') return e;
  const comp = L === 'A' ? 0.4 * a['Finalização'] + 0.32 * a['Ritmo'] + 0.28 * a['Drible'] : L === 'M' ? 0.45 * a['Passe'] + 0.25 * a['Drible'] + 0.15 * a['Ritmo'] + 0.15 * a['Defesa'] : 0.55 * a['Defesa'] + 0.25 * a['Físico'] + 0.2 * a['Ritmo'];
  return e + (comp - p.ovr) * 0.45 * (e / Math.max(1, p.ovr));
}
export function ratings(G, club, xi, minute = 0, tact = club.tact, extra = 0, bon = null, en = null) {
  const form = formOf(tact);
  const lines = { G: [], D: [], M: [], A: [] };
  xi.forEach((id, i) => {
    const p = G.players[id]; if (!p) return;
    const slot = form[i][0];
    const e = effAt(p, slot, minute, en ? en[id] : null);
    const L = slot === 'GOL' ? 'G' : ['LD', 'LE', 'ZAG'].includes(slot) ? 'D' : ['VOL', 'MC', 'MEI'].includes(slot) ? 'M' : 'A';
    lines[L].push(lineVal(p, L, e));
  });
  const missing = 11 - xi.filter((id) => G.players[id]).length;
  const g = avg(lines.G) || 30, d = avg(lines.D) || 30, m = avg(lines.M) || 30, a = avg(lines.A) || avg(lines.M) || 30;
  let att = 0.5 * a + 0.35 * m + 0.15 * d, def = 0.5 * d + 0.3 * m + 0.2 * g, ctl = m * 0.8 + 0.2 * (a + d) / 2;
  if (bon) { att += bon.att || 0; def += bon.def || 0; ctl += bon.ctl || 0; }
  { const ix = instrFx(tact); att += ix.att; def += ix.def; ctl += ix.ctl; }
  { const fx = formDefFx(tact); att += fx.att; def += fx.def; ctl += fx.ctl; }
  const ment = tact.ment - 1; att += ment * 2.5; def -= ment * 2.5;
  ctl += (tact.press - 1) * 1.5;
  // setas desenhadas na prancheta: subir um jogador ajuda o ataque e abre espaço atrás (e vice-versa)
  if (tact.arrows) { let up = 0, dn = 0, wide = 0; for (const [i, a] of Object.entries(tact.arrows)) { if (!form[+i] || form[+i][0] === 'GOL') continue; if (a[1] > 0.04) up += Math.min(a[1], 0.3); else if (a[1] < -0.04) dn += Math.min(-a[1], 0.3); wide += Math.abs(a[0]); }
    att += Math.min(2.2, up * 5) - Math.min(1.5, dn * 3); def += Math.min(2, dn * 5) - Math.min(1.6, up * 3); ctl += Math.min(0.8, wide * 1.5) - Math.min(0.6, up * 1.2); }
  const pen = missing * 4;
  return { att: att + extra - pen, def: def + extra - pen, ctl: ctl + extra - pen, gk: g };
}

export function lambdas(Rh, Ra, neutral) {
  const ctl = Math.exp((Rh.ctl - Ra.ctl) / 40);
  // diferenças muito grandes são amortecidas (gigante x pequeno dá 3, 4 a 0 — não 11)
  const soft = (d) => (d > 10 ? 10 + (d - 10) * 0.35 : d < -10 ? -10 + (d + 10) * 0.6 : d);
  const lh = clamp(1.16 * Math.exp(soft(Rh.att - Ra.def) / 15) * Math.sqrt(ctl) * (neutral ? 0.92 : 1.08), 0.08, 3.0);
  const la = clamp(1.16 * Math.exp(soft(Ra.att - Rh.def) / 15) / Math.sqrt(ctl) * (neutral ? 0.92 : 0.86), 0.08, 3.0);
  return [lh, la];
}

const GW = { ATA: 2.8, PE: 2.3, PD: 2.3, MEI: 1.9, MC: 1.1, VOL: 0.5, LD: 0.45, LE: 0.45, ZAG: 0.55, GOL: 0.005 };
const AW = { ATA: 1.8, PE: 2.8, PD: 2.8, MEI: 3.4, MC: 2, VOL: 0.9, LD: 1.5, LE: 1.5, ZAG: 0.4, GOL: 0.05 };
export function pickScorer(G, xi, form, w = GW, excl = -1, pcId = -1) {
  const opts = xi.map((id, i) => ({ id, slot: form[i][0] })).filter((o) => G.players[o.id] && o.id !== excl);
  if (!opts.length) return -1;
  return weighted(opts, (o) => { const p = G.players[o.id]; const k = w === GW ? (p.pos === 'GOL' ? p.ovr : atOf(p)['Finalização']) : w === AW ? (p.pos === 'GOL' ? p.ovr : atOf(p)['Passe']) : p.ovr; return w[o.slot] * Math.pow(k / 70, 2.4) * (o.id === pcId ? 1.6 : 1); }).id;
}

// Simulação rápida (Poisson) para jogos da IA
export function quickSim(G, f, hc, ac, hxi, axi, opt = {}) {
  const Rh = ratings(G, hc, hxi, 0, hc.tact, opt.hx || 0), Ra = ratings(G, ac, axi, 0, ac.tact, opt.ax || 0);
  const [lh, la] = lambdas(Rh, Ra, opt.neutral);
  const hg = poisson(lh), ag = poisson(la);
  const fh = formOf(hc.tact), fa = formOf(ac.tact);
  const ev = []; const pcK = G.pc ? G.pc.id : -1;
  const mins = () => ri(1, 90);
  for (let i = 0; i < hg; i++) { const s = pickScorer(G, hxi, fh, GW, -1, pcK); const as = rnd() < 0.72 ? pickScorer(G, hxi, fh, AW, s, pcK) : -1; ev.push({ m: mins(), t: 'gol', side: 0, p: s, as }); }
  for (let i = 0; i < ag; i++) { const s = pickScorer(G, axi, fa, GW, -1, pcK); const as = rnd() < 0.72 ? pickScorer(G, axi, fa, AW, s, pcK) : -1; ev.push({ m: mins(), t: 'gol', side: 1, p: s, as }); }
  for (const [side, xi] of [[0, hxi], [1, axi]]) {
    const fk = FOUL_K[(side ? ac : hc).tact?.forca ?? 1] ?? 1; const ny = poisson(1.9 * (0.4 + 0.6 * fk)); for (let i = 0; i < ny; i++) ev.push({ m: mins(), t: 'am', side, p: pick(xi) });
    if (rnd() < 0.045) ev.push({ m: mins(), t: 'ver', side, p: pick(xi) });
    if (rnd() < 0.09) ev.push({ m: mins(), t: 'les', side, p: pick(xi) });
  }
  ev.sort((a, b) => a.m - b.m);
  return { hg, ag, ev, stats: { pos: [Math.round(50 + (Rh.ctl - Ra.ctl) * 0.9), 0], sh: [Math.round(lh * 5 + ri(0, 4)), Math.round(la * 5 + ri(0, 4))] } };
}

// ---------- Motor ao vivo (minuto a minuto) ----------
export class LiveMatch {
  constructor(G, f, sides, opt = {}) {
    // sides: [{club, xi, bench, tact, user}] ×2
    this.G = G; this.f = f; this.s = sides; this.opt = opt;
    this.xi0 = [sides[0].xi.slice(), sides[1].xi.slice()];
    if (opt.pc) { this.pc = opt.pc; const n = opt.pc.n || 4; const q = []; for (let i = 0; i < n; i++) q.push(ri(6 + Math.floor(i * 82 / n), Math.min(88, 6 + Math.floor((i + 1) * 82 / n)))); this.pcQ = q.sort((a, b) => a - b); }
    this.min = 0; this.score = [0, 0]; this.ev = []; this.subs = [0, 0]; this.sent = [new Set(), new Set()];
    this.st = { pos: [0, 0], sh: [0, 0], ont: [0, 0], cor: [0, 0], fal: [0, 0] };
    this.ball = { x: 0.5, y: 0.5, own: 0 }; this.played = [new Set(sides[0].xi), new Set(sides[1].xi)];
    this.done = false; this.half = false;
    this.en = {}; for (const sd of sides) for (const id of sd.xi) { const p = G.players[id]; if (p) this.en[id] = p.fit; }
    // clima, gramado, árbitro e estatísticas avançadas
    const wk = f?.w ?? 0; const cold = wk > 20 && wk < 33;
    this.weather = opt.weather || pick(cold ? ['sol', 'nublado', 'chuva', 'frio', 'frio'] : ['sol', 'sol', 'nublado', 'chuva', 'calor']);
    this.pitch = opt.pitch || pick(['ótimo', 'bom', 'bom', 'irregular']);
    this.ref = opt.ref || makeRef(f);
    this.st.xg = [0, 0]; this.st.pas = [0, 0]; this.st.pok = [0, 0]; this.st.imp = [0, 0];
    this.heat = [new Array(48).fill(0), new Array(48).fill(0)]; this.net = [{}, {}]; this.lances = 0; this.pend = null;
  }
  wx() { return { chuva: { ctl: -1.5, err: 0.06 }, calor: { fit: 1.15 }, frio: { fit: 0.95 }, sol: {}, nublado: {} }[this.weather] || {}; }
  form(i) { return formOf(this.s[i].tact); }
  R(i) { const sd = this.s[i]; const r = ratings(this.G, sd.club, sd.xi.map((id) => (this.sent[i].has(id) ? -1 : id)), this.min, sd.tact, (sd.extra || 0) + tacticEdge(sd.tact, this.s[1 - i].tact), sd.bon, this.en);
    const w = this.wx(); if (w.ctl) { r.ctl += w.ctl * (sd.tact.passe === 0 ? 1.4 : 0.6); } if (this.pitch === 'irregular' && sd.tact.passe === 0) r.ctl -= 1;
    if (sd.tact.cera === 1 && this.score[i] > this.score[1 - i] && this.min > 70) { r.def += 1.2; r.att -= 1.5; }
    return r; }
  name(id) { const p = this.G.players[id]; return p ? p.n : '—'; }
  push(e) { e.m = this.min; this.ev.push(e); return e; }
  // jogadas ensaiadas: escanteio e falta perigosa usam a jogada escolhida e o cobrador definido
  setPiece(own, kind, out) {
    const sd = this.s[own], op = this.s[1 - own]; const xi = sd.xi.filter((id) => !this.sent[own].has(id)); if (!xi.length) return;
    const tk0 = sd.tact?.takers?.[kind]; const taker = xi.includes(tk0) ? tk0 : xi.slice().sort((a, b) => (this.G.players[b]?.ovr || 0) - (this.G.players[a]?.ovr || 0)).find((id) => this.form(own)[sd.xi.indexOf(id)]?.[0] !== 'GOL');
    const tp = this.G.players[taker]; const ch = setPieceChance(this.G, own, kind, sd.tact, op.club, tp ? tp.ovr : 65);
    const play = sd.tact?.plays?.[kind] || (kind === 'ck' ? 'primeiro' : 'cruz');
    if (rnd() >= ch * 1.9) return; // não virou nem finalização
    this.st.sh[own]++; const xg = Math.round(ch * 100 * 1.6) / 100; this.st.xg[own] = Math.round((this.st.xg[own] + xg) * 100) / 100;
    const form = this.form(own);
    let sc = taker; if (!(kind === 'fk' && play === 'direto')) { const cand = xi.filter((id) => id !== taker && form[sd.xi.indexOf(id)]?.[0] !== 'GOL'); const w = (id) => { const p = this.G.players[id]; const pos = form[sd.xi.indexOf(id)]?.[0]; return (p?.ovr || 60) * (['ZAG', 'ATA'].includes(pos) ? (play === 'marca' || play === 'rolada' ? 0.7 : 1.6) : ['MC', 'MEI', 'VOL'].includes(pos) ? (play === 'marca' || play === 'rolada' ? 1.8 : 0.7) : 0.8); }; let t = cand.reduce((a, id) => a + w(id), 0) * rnd(); for (const id of cand) { t -= w(id); if (t <= 0) { sc = id; break; } } }
    if (rnd() < 0.52) { this.score[own]++; this.st.ont[own]++; out.push(this.push({ t: 'gol', side: own, p: sc, as: sc === taker ? -1 : taker, xg, bp: kind, play })); }
    else { this.st.ont[own]++; out.push(this.push({ t: 'def', side: own, p: sc, gk: op.xi.find((id, i) => this.form(1 - own)[i][0] === 'GOL'), xg, bp: kind })); }
  }
  step() {
    if (this.done) return [];
    if (this.pend) { if (this.pend.kind === 'pc') { if (this.auto) return this.resolvePc({ ok: rnd() < (this.pend.q || 0.35), act: this.pend.acts?.[0] || 'chutar' }); return []; } if (this.auto || (!this.s[0].user && !this.s[1].user)) return this.resolveLance(rnd() < (this.pend.q || 0.3)); return []; }
    this.min++;
    for (const i of [0, 1]) { const sd = this.s[i]; for (const id of sd.xi) { if (this.sent[i].has(id)) continue; const p = this.G.players[id]; if (!p) continue; if (this.en[id] == null) this.en[id] = p.fit; this.en[id] = Math.max(15, this.en[id] - fitRate(p, sd.tact) * (this.wx().fit || 1) * (this.min > 45 ? 1.12 : 0.88) * (0.85 + Math.random() * 0.3)); } }
    for (const i of [0, 1]) aiInMatch(this.G, i, this.s[i], this.score, this.min);
    const out = [];
    const R0 = this.R(0), R1 = this.R(1);
    const [l0, l1] = lambdas(R0, R1, this.opt.neutral);
    const pos0 = clamp(0.5 + (R0.ctl - R1.ctl) / 50, 0.28, 0.72);
    const own = rnd() < pos0 ? 0 : 1; this.st.pos[own]++;
    this.ball.own = own; this.track(own, R0, R1);
    if (this.pend) return out;
    // carreira de jogador: momentos decisivos do seu jogador
    if (this.pc) { const on = this.pcOn(); if (on && !this.pcWas && this.min > 2) { const left = Math.max(1, Math.round((this.pc.n || 4) * (90 - this.min) / 85)); const q = []; for (let i = 0; i < left; i++) q.push(ri(this.min + 2, 88)); this.pcQ = q.sort((a, b) => a - b); } this.pcWas = on; }
    if (this.pc && !this.auto && this.pcQ && this.pcQ.length && this.min >= this.pcQ[0] && this.min < 90) { this.pcQ.shift(); const mo = this.pcMoment(); if (mo) { this.pend = mo; out.push(this.push({ ...mo })); return out; } }
    // pênalti em falta na área (com checagem do VAR às vezes)
    if (this.min !== 45 && this.min >= 6 && this.min < 89 && rnd() < 0.0055) { const sdp = this.s[own]; const xip = sdp.xi.filter((id) => !this.sent[own].has(id)); const tk = pickScorer(this.G, xip, this.form(own)); const gkp = this.s[1 - own].xi.find((id, k) => this.form(1 - own)[k][0] === 'GOL');
      if (this.s[own].user && !this.auto) { this.pend = { t: 'lance', kind: 'pen', side: own, p: tk, gk: gkp, q: 0.76, xg: 0.76, var: rnd() < 0.3 }; out.push(this.push({ ...this.pend })); return out; }
      if (this.s[1 - own].user && !this.auto) { this.pend = { t: 'lance', kind: 'defpen', side: own, p: tk, gk: gkp, q: 0.76, xg: 0.76, var: rnd() < 0.3 }; out.push(this.push({ ...this.pend })); return out; }
      this.st.sh[own]++; this.st.xg[own] += 0.76; out.push(this.push({ t: 'pen', side: own, p: tk }));
      if (rnd() < 0.76) { this.score[own]++; this.st.ont[own]++; out.push(this.push({ t: 'gol', side: own, p: tk, as: -1, pen: true, xg: 0.76 })); } else out.push(this.push({ t: 'def', side: own, p: tk, gk: gkp, pen: true, xg: 0.76 }));
    }
    const lam = own === 0 ? l0 : l1, posS = own === 0 ? pos0 : 1 - pos0;
    const conv = 0.3;
    const pChance = lam / (conv * 90 * posS) * 0.86;
    const sd = this.s[own], opp = this.s[1 - own];
    const xi = sd.xi.filter((id) => !this.sent[own].has(id));
    if (rnd() < pChance && xi.length) {
      const pcK = this.pc && this.pc.side === own ? this.pc.id : -1;
      const shooter = pickScorer(this.G, sd.xi.filter((id) => !this.sent[own].has(id)), this.form(own).filter((_, i) => !this.sent[own].has(sd.xi[i])), GW, -1, pcK);
      const gkId = opp.xi.find((id, i) => this.form(1 - own)[i][0] === 'GOL');
      const sp = this.G.players[shooter], gk = this.G.players[gkId];
      const q = conv * clamp(Math.exp(((sp ? sp.ovr : 60) - (gk ? gk.ovr : 60)) / 50), 0.75, 1.2);
      this.st.sh[own]++; const xg = Math.round(clamp(q * (0.6 + rnd() * 0.8), 0.02, 0.85) * 100) / 100; this.st.xg[own] = Math.round((this.st.xg[own] + xg) * 100) / 100;
      // lance decisivo jogável (só para o time do usuário, nos momentos que importam)
      const userSide = this.s[own].user && !this.auto; const close = Math.abs(this.score[0] - this.score[1]) <= 1;
      if (userSide && this.lances < 2 && this.min >= 55 && this.min < 89 && close && rnd() < 0.22) { this.lances++; const kind = pick(['pen', 'falta', '1x1']); this.pend = { t: 'lance', kind, side: own, p: shooter, gk: gkId, q, xg }; out.push(this.push({ ...this.pend })); return out; }
      if (!this.s[1 - own].user || this.auto ? false : (this.lances < 2 && this.min >= 60 && this.min < 89 && close && rnd() < 0.12)) { this.lances++; this.pend = { t: 'lance', kind: 'defpen', side: own, p: shooter, gk: gkId, q, xg }; out.push(this.push({ ...this.pend })); return out; }
      const r = rnd();
      if (r < q) {
        this.score[own]++; this.st.ont[own]++;
        const as = rnd() < 0.7 ? pickScorer(this.G, xi, this.form(own), AW, shooter, pcK) : -1;
        const ge = this.push({ t: 'gol', side: own, p: shooter, as, xg });
        if (rnd() < 0.07) { this.score[own]--; ge.t = 'var'; ge.res = 'anulado'; ge.why = pick(['impedimento', 'falta no início da jogada', 'mão na bola']); }
        else if (rnd() < 0.06) ge.var = 'confirmado';
        out.push(ge);
      } else if (r < q + 0.32) { this.st.ont[own]++; out.push(this.push({ t: 'def', side: own, p: shooter, gk: gkId, xg })); }
      else if (r < q + 0.38) out.push(this.push({ t: 'trave', side: own, p: shooter, xg }));
      else { out.push(this.push({ t: 'fora', side: own, p: shooter, xg })); if (rnd() < 0.35) { this.st.cor[own]++; this.setPiece(own, 'ck', out); } }
    } else if (rnd() < 0.035 * (opp.tact.press + 1) / 2 * (FOUL_K[opp.tact.forca ?? 1] ?? 1)) {
      this.st.fal[1 - own]++; out.push({ t: 'fal', side: own, m: this.min }); if (rnd() < 0.28) this.setPiece(own, 'fk', out);
      if (rnd() < 0.16 * (this.ref?.k || 1) * (this.derby ? 1.3 : 1)) { // clássico é mais pegado
        const oxi = opp.xi.filter((id) => !this.sent[1 - own].has(id));
        let p = pick(oxi); if (this.calm?.has(p) && rnd() < 0.6) p = pick(oxi); // técnico pediu calma a ele
        const already = this.ev.some((e) => e.t === 'am' && e.p === p);
        if (already || rnd() < 0.03) { this.sent[1 - own].add(p); out.push(this.push({ t: 'ver', side: 1 - own, p, second: already })); }
        else out.push(this.push({ t: 'am', side: 1 - own, p }));
      }
    }
    else if (rnd() < 0.075 && !this.pend) { this.st.cor[own]++; this.setPiece(own, 'ck', out); }
    if (rnd() < 0.0012) { const p = pick(xi); out.push(this.push({ t: 'les', side: own, p })); }
    // IA faz substituições
    for (let i = 0; i < 2; i++) if (!this.s[i].user) this.aiSubs(i, out);
    if (this.min === 45) { out.push(this.push({ t: 'int' })); this.half = true; }
    if (this.min >= 90 + (this.opt.extra || 0)) { this.done = true; out.push(this.push({ t: 'fim' })); }
    return out;
  }
  sub(i, outId, inId) {
    const sd = this.s[i]; const k = sd.xi.indexOf(outId);
    if (k < 0 || this.subs[i] >= 5 || this.sent[i].has(outId) || this.played[i].has(inId)) return false;
    sd.xi[k] = inId; sd.bench = sd.bench.filter((x) => x !== inId); this.subs[i]++; this.played[i].add(inId); { const q = this.G.players[inId]; if (q) this.en[inId] = q.fit; }
    this.push({ t: 'sub', side: i, p: inId, o: outId });
    return true;
  }
  // sugestões de troca: lesionado, pendurado com amarelo, cansado, ou reserva claramente melhor
  suggestSubs(i, max = 3) {
    const sd = this.s[i]; const G = this.G; const form = this.form(i); const out = [];
    const left = 5 - this.subs[i]; if (left <= 0) return out;
    const yel = new Set(this.ev.filter((e) => e.t === 'am' && e.side === i).map((e) => e.p));
    const injd = new Set(this.ev.filter((e) => e.t === 'les' && e.side === i).map((e) => e.p));
    const [a, b] = i === 0 ? this.score : [this.score[1], this.score[0]]; const diff = a - b;
    const cand = [];
    sd.xi.forEach((id, j) => {
      const p = G.players[id]; if (!p || this.sent[i].has(id)) return; const slot = form[j][0];
      if (slot === 'GOL' && !injd.has(id)) return;
      if (this.xi0 && !this.xi0[i].includes(id) && !injd.has(id)) return; // quem entrou no jogo não sai de novo (só por lesão)
      const live = this.en[id] ?? p.fit;
      let need = 0, why = '';
      if (injd.has(id)) { need = 100; why = 'lesionado'; }
      else if (yel.has(id) && this.min >= 55 && ['ZAG', 'VOL', 'LD', 'LE'].includes(p.pos)) { need = 30; why = 'pendurado'; }
      if (this.min >= 55 && live < 70 && need < 40) { need = Math.max(need, 80 - live); why = why || 'cansado'; }
      cand.push({ j, id, slot, need, why, v: effAt(p, slot, this.min, this.en[id]) - (yel.has(id) ? 3 : 0) });
    });
    const used = new Set();
    cand.sort((x, y) => y.need - x.need || x.v - y.v);
    for (const c of cand) {
      if (out.length >= Math.min(max, left)) break;
      let best = null, bv = -1;
      for (const id of sd.bench) {
        if (this.played[i].has(id) || used.has(id)) continue; const p = G.players[id]; if (!p || !available(p)) continue;
        let v = effAt(p, c.slot); if (p.pc && G.pc) v += 4 + (G.pc.trustB || 0);
        // perdendo: prefere atacante; ganhando: prefere defensor
        if (this.min >= 65 && diff < 0 && ['ATA', 'SA', 'PD', 'PE', 'MEI'].includes(p.pos)) v += 2;
        if (this.min >= 70 && diff > 0 && ['ZAG', 'VOL', 'LD', 'LE'].includes(p.pos)) v += 1.5;
        if (v > bv) { bv = v; best = id; }
      }
      if (best == null) continue;
      if (!c.need && (this.min < 46 || bv < c.v + 2)) continue;
      if (c.need && c.need < 100 && bv < c.v - 6) continue;
      used.add(best); out.push({ out: c.id, in: best, why: c.why || 'reforço', gain: Math.round((bv - c.v) * 10) / 10 });
    }
    return out;
  }
  aiSubs(i, out) {
    const sd = this.s[i];
    if (this.subs[i] >= 5 || !sd.bench.length) return;
    const inj = this.ev.find((e) => e.t === 'les' && e.side === i && sd.xi.includes(e.p) && !e.handled);
    const want = (this.min === 60 && this.subs[i] < 2) || (this.min === 70 && this.subs[i] < 3) || (this.min === 78 && this.subs[i] < 4) || (this.min === 85 && this.subs[i] < 5 && rnd() < 0.5);
    if (!want && !inj) return;
    if (inj) inj.handled = true;
    const n = inj ? 1 : this.min === 60 ? 2 - this.subs[i] : 1;
    for (const sg of this.suggestSubs(i, Math.max(1, n))) if (this.sub(i, sg.out, sg.in)) out.push(this.ev[this.ev.length - 1]);
  }
  track(own, R0, R1) {
    const sd = this.s[own], form = this.form(own), xi = sd.xi.filter((id) => !this.sent[own].has(id)); const R = own ? R1 : R0, O = own ? R0 : R1;
    const n = 4 + Math.round(rnd() * 4 + (sd.tact.passe === 0 ? 3 : sd.tact.passe === 2 ? -1 : 0)); const acc = clamp(0.78 + (R.ctl - O.ctl) / 120 + (sd.tact.passe === 0 ? 0.04 : sd.tact.passe === 2 ? -0.06 : 0) - (this.wx().err || 0), 0.6, 0.93);
    this.st.pas[own] += n; this.st.pok[own] += Math.round(n * acc);
    for (let k = 0; k < n; k++) { const a = Math.floor(rnd() * xi.length), b = Math.floor(rnd() * xi.length); if (a === b) continue; const ia = sd.xi.indexOf(xi[a]), ib = sd.xi.indexOf(xi[b]); const fa = form[ia], fb = form[ib]; if (!fa || !fb) continue;
      if (Math.hypot(fa[1] - fb[1], fa[2] - fb[2]) > 0.42) continue; const key = xi[a] < xi[b] ? xi[a] + '-' + xi[b] : xi[b] + '-' + xi[a]; this.net[own][key] = (this.net[own][key] || 0) + 1; }
    const adv = clamp(0.5 + (R.att - O.def) / 60 + (sd.tact.ment - 1) * 0.08, 0.2, 0.85);
    for (let k = 0; k < 3; k++) { const y = clamp(Math.floor((rnd() < adv ? 0.45 + rnd() * 0.55 : rnd() * 0.6) * 8), 0, 7); const wide = sd.tact.larg === 2 ? (rnd() < 0.6 ? (rnd() < 0.5 ? 0 : 5) : Math.floor(rnd() * 6)) : sd.tact.larg === 0 ? 1 + Math.floor(rnd() * 4) : Math.floor(rnd() * 6); this.heat[own][y * 6 + wide]++; }
  }
  // resultado do lance decisivo jogado pelo usuário
  resolveLance(ok) {
    const L = this.pend; if (!L) return []; this.pend = null; const out = [];
    this.st.sh[L.side]++; this.st.xg[L.side] = Math.round((this.st.xg[L.side] + (L.xg || 0.3)) * 100) / 100;
    if (L.kind === 'defpen') ok = !ok; // no pênalti contra, "ok" = o goleiro defendeu
    if (ok) { this.score[L.side]++; this.st.ont[L.side]++; out.push(this.push({ t: 'gol', side: L.side, p: L.p, as: -1, lance: L.kind, pen: L.kind === 'pen' || L.kind === 'defpen', xg: L.xg })); }
    else { this.st.ont[L.side]++; out.push(this.push({ t: 'def', side: L.side, p: L.p, gk: L.gk, lance: L.kind, xg: L.xg })); }
    return out;
  }
  // ---- carreira de jogador ----
  pcOn() { const pc = this.pc; if (!pc) return false; const s = pc.side; return this.s[s].xi.includes(pc.id) && !this.sent[s].has(pc.id); }
  pcMoment() {
    if (!this.pcOn()) return null;
    const pc = this.pc, s = pc.side, G = this.G, me = G.players[pc.id]; if (!me) return null;
    const pos = me.pos; const attPos = ['ATA', 'PE', 'PD'].includes(pos), midPos = ['MEI', 'MC'].includes(pos), latPos = ['LD', 'LE'].includes(pos), volPos = pos === 'VOL', zag = pos === 'ZAG', gk = pos === 'GOL';
    let pool;
    if (gk) pool = ['defesa', 'defesa', 'saida', 'cruzdef'];
    else if (attPos) pool = ['1x1', 'chute', 'chute', 'drible', 'area', 'falta'];
    else if (midPos) pool = ['chute', 'passe', 'passe', 'drible', 'falta'];
    else if (latPos) pool = ['cruz', 'drible', 'desarme', 'passe'];
    else if (volPos) pool = ['desarme', 'passe', 'intercept', 'chute'];
    else pool = ['desarme', 'intercept', 'cabdef', 'cabof'];
    const sit = pick(pool);
    const DEF = ['defesa', 'saida', 'cruzdef', 'desarme', 'intercept', 'cabdef'];
    const def = DEF.includes(sit);
    const atk = def ? 1 - s : s; // time que está atacando no lance
    const xiA = this.s[atk].xi.filter((id) => !this.sent[atk].has(id)); const fA = this.form(atk);
    const xiD = this.s[1 - atk].xi.filter((id) => !this.sent[1 - atk].has(id)); const fD = this.form(1 - atk);
    const gkD = this.s[1 - atk].xi.find((id, i) => fD[i]?.[0] === 'GOL');
    const ng = (side, ids) => ids.filter((id) => this.form(side)[this.s[side].xi.indexOf(id)]?.[0] !== 'GOL');
    const attA = ng(atk, xiA).sort((a, b) => (G.players[b]?.ovr || 0) - (G.players[a]?.ovr || 0)); const opp = def ? attA[Math.floor(rnd() * Math.min(4, attA.length))] : ng(1 - atk, xiD)[Math.floor(rnd() * Math.max(1, ng(1 - atk, xiD).length))];
    const mates = xiA.filter((id) => id !== pc.id && this.s[atk].xi.indexOf(id) >= 0 && fA[this.s[atk].xi.indexOf(id)]?.[0] !== 'GOL').sort((a, b) => (G.players[b]?.ovr || 0) - (G.players[a]?.ovr || 0)).slice(0, 3);
    const acts = { '1x1': ['chutar', 'driblar', 'tocar'], chute: ['chutar', 'tocar', 'driblar'], drible: ['driblar', 'tocar', 'chutar'], area: ['chutar', 'cabecear', 'tocar'], falta: ['chutar', 'cruzar'], passe: ['tocar', 'lancar', 'chutar'], cruz: ['cruzar', 'driblar', 'tocar'],
      cabof: ['cabecear', 'tocar'], desarme: ['desarmar', 'cobrir', 'falta'], intercept: ['interceptar', 'cobrir'], cabdef: ['cabecear', 'afastar'], defesa: ['canto_e', 'meio', 'canto_d'], saida: ['sair', 'ficar'], cruzdef: ['socar', 'segurar', 'ficar'] }[sit];
    return { t: 'lance', kind: 'pc', sit, def, side: atk, p: pc.id, opp, gk: def ? pc.id : gkD, mates, acts, q: 0.35, imp: Math.abs(this.score[0] - this.score[1]) <= 1 && this.min >= 70 };
  }
  // resultado do lance do seu jogador: r = { ok, act, mate }
  resolvePc(r) {
    const L = this.pend; this.pend = null; if (!L) return []; const out = []; const s = L.side; const pcId = L.p;
    (this.pcLog ||= []).push({ m: this.min, sit: L.sit, act: r.act, ok: !!r.ok, def: L.def });
    if (!L.def) {
      this.st.sh[s]++;
      const pass = ['tocar', 'lancar', 'cruzar'].includes(r.act);
      if (r.ok) {
        const mate = r.mate ?? L.mates?.[0];
        if (pass && mate != null && rnd() < (r.act === 'cruzar' ? 0.55 : 0.62)) { this.score[s]++; this.st.ont[s]++; out.push(this.push({ t: 'gol', side: s, p: mate, as: pcId, xg: 0.45, pcl: 1 })); }
        else if (pass) { this.st.ont[s]++; out.push(this.push({ t: 'def', side: s, p: mate ?? pcId, gk: L.gk, xg: 0.3, pcl: 1, pcAs: 1 })); }
        else { this.score[s]++; this.st.ont[s]++; out.push(this.push({ t: 'gol', side: s, p: pcId, as: -1, xg: 0.4, pcl: 1 })); }
      } else {
        if (pass) out.push(this.push({ t: 'pcx', side: s, p: pcId, txt: 'A defesa cortou o passe.' }));
        else if (rnd() < 0.5) { this.st.ont[s]++; out.push(this.push({ t: 'def', side: s, p: pcId, gk: L.gk, xg: 0.3, pcl: 1 })); }
        else out.push(this.push({ t: 'fora', side: s, p: pcId, xg: 0.25, pcl: 1 }));
      }
    } else {
      // lance defensivo: o adversário ataca (lado s) e você defende
      if (r.ok) out.push(this.push({ t: L.gk === pcId ? 'def' : 'pcx', side: s, p: L.opp, gk: L.gk, pcDef: 1, txt: 'Desarmou na hora certa!' }));
      else { this.st.sh[s]++; if (rnd() < 0.6) { this.score[s]++; this.st.ont[s]++; out.push(this.push({ t: 'gol', side: s, p: L.opp, as: -1, xg: 0.5, pcl: 1 })); } else out.push(this.push({ t: 'fora', side: s, p: L.opp, xg: 0.3 })); }
    }
    return out;
  }
  finish(auto) { this.auto = true; if (auto) for (const sd of this.s) sd.user = false; if (this.pend) this.resolveLance(rnd() < (this.pend.q || 0.3)); while (!this.done) this.step(); return this.result(); }
  result() {
    const tot = this.st.pos[0] + this.st.pos[1] || 1;
    return { pcLog: this.pcLog || [], xi: [this.xi0?.[0] || this.s[0].xi.slice(), this.xi0?.[1] || this.s[1].xi.slice()], en: this.en, hg: this.score[0], ag: this.score[1], ev: this.ev.filter((e) => ['gol', 'am', 'ver', 'les', 'sub'].includes(e.t)), stats: { pos: [Math.round(this.st.pos[0] / tot * 100), 0], sh: this.st.sh, ont: this.st.ont, xg: this.st.xg, pas: this.st.pas, pok: this.st.pok, cor: this.st.cor, fal: this.st.fal }, adv: { netXi: [this.s[0].xi.slice(), this.s[1].xi.slice()], weather: this.weather, pitch: this.pitch, ref: this.ref, heat: this.heat, net: this.net.map((o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 14)), var: this.ev.filter((e) => e.t === 'var' || e.var).map((e) => ({ m: e.m, side: e.side, res: e.res || e.var, why: e.why || '' })) }, played: this.played, xi: [this.s[0].xi, this.s[1].xi] };
  }
}

const REFN = ['Anderson Daronco', 'Raphael Claus', 'Wilton Sampaio', 'Ramon Abatti', 'Bruno Arleu', 'Savio Pereira', 'Flávio de Souza', 'Paulo Zanovelli', 'Rafael Klein', 'Braulio Machado'];
export function makeRef(f) { const k = ((f?.h ?? 1) * 31 + (f?.a ?? 2) * 17 + (f?.w ?? 0)) % REFN.length; const rig = [0.75, 1, 1, 1.3][k % 4]; return { n: 'Árbitro ' + (k + 1), nome: REFN[k], k: rig, perfil: rig > 1.1 ? 'rigoroso' : rig < 0.9 ? 'deixa o jogo correr' : 'equilibrado' }; }
// vantagem tática: algumas escolhas funcionam melhor contra outras
export function tacticEdge(a, b) { if (!a || !b) return 0; let e = 0;
  if (a.contra === 1 && b.ment === 2) e += 1.2; if (a.contra === 1 && b.ment === 0) e -= 0.6;
  if (a.press === 2 && b.passe === 2) e += 0.6; if (a.press === 2 && b.passe === 0) e -= 0.4;
  if (a.linha === 2 && b.contra === 1) e -= 0.8; if (a.impd === 1 && b.passe === 2) e += 0.5;
  if (a.larg === 2 && b.larg === 0) e += 0.4; if (a.perda === 2 && b.tempo === 0) e += 0.4;
  return e; }
export function penalties() { let a = 0, b = 0; for (let i = 0; i < 5; i++) { if (rnd() < 0.76) a++; if (rnd() < 0.76) b++; } while (a === b) { if (rnd() < 0.76) a++; if (rnd() < 0.76) b++; } return [a, b]; }
