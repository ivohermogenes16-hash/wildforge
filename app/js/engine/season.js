import { LEAGUES, COUNTRIES } from '../data/leagues.js';
import { shuffle, rnd } from '../util.js';
import { SEASON_WEEKS } from './econ.js';
import { ensureU17, buildU20 } from './world.js';
import { CUPS2, CONTS_ALL, COUNTRIES2 } from '../data/leagues2.js';
import { ESTADUAIS } from '../data/estaduais.js';

export const CUPS = [
  { id: 'CDB', name: 'Copa do Brasil', short: 'Copa do Brasil', country: 'BR', from: ['BRA', 'BRB', 'BRC'], extra: ['BRD', 4], prize: 77e6 },
  { id: 'FAC', name: 'FA Cup', short: 'FA Cup', country: 'EN', from: ['ENG1', 'ENG2'], prize: 25e6 },
  { id: 'CDR', name: 'Copa del Rey', short: 'Copa del Rey', country: 'ES', from: ['ESP1', 'ESP2'], prize: 20e6 },
  { id: 'CIT', name: 'Coppa Italia', short: 'Coppa Italia', country: 'IT', from: ['ITA1', 'ITA2'], prize: 20e6 },
  { id: 'CAR', name: 'Copa Argentina', short: 'Copa Argentina', country: 'AR', from: ['ARG1', 'ARG2'], prize: 4e6 },
];
export const CONTS = CONTS_ALL;
CUPS.push(...CUPS2);
const CUP_WEEKS = [3, 9, 15, 21, 29, 37];
const CONT_GROUP_WEEKS = [5, 8, 11, 14, 17, 20];
const CONT_KO_WEEKS = [25, 33, 41];

// Rodízio (método do círculo)
export function roundRobin(ids) {
  const t = ids.slice(); if (t.length % 2) t.push(-1);
  const n = t.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i], b = t[n - 1 - i];
      if (a !== -1 && b !== -1) m.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(m);
    t.splice(1, 0, t.pop());
  }
  return rounds;
}

function addFix(G, comp, w, s, h, a, g = -1, ko = -1) {
  const f = { i: G.fix.length, c: comp.id, w, s, h, a, hg: null, ag: null, g, ko };
  G.fix.push(f);
  return f;
}

function newComp(base) {
  return { table: {}, groups: [], ko: [], koWeeks: [], koRound: -1, champion: null, phase: 'rr', ...base };
}

function scheduleRR(G, comp, double, weekSpan, slot) {
  const per = comp.groups.map((g) => { const r = roundRobin(shuffle(g.slice())); return double ? r.concat(r.map((m) => m.map(([h, a]) => [a, h]))) : r; });
  const R = Math.max(...per.map((r) => r.length));
  comp.rounds = R;
  for (let r = 0; r < R; r++) {
    const w = weekSpan[0] + Math.floor(r * (weekSpan[1] - weekSpan[0]) / R);
    per.forEach((rounds, gi) => { if (rounds[r]) for (const [h, a] of rounds[r]) addFix(G, comp, w, slot, h, a, gi); });
  }
  for (const g of comp.groups) for (const id of g) comp.table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: '' };
  comp.games = double ? (comp.groups[0].length - 1) * 2 : comp.groups[0].length - 1;
}

// 8.0: clube fundado no meio do ano já joga a várzea na mesma temporada (turno único nas semanas que sobram)
export function startAmateurNow(G) {
  if (G.comps.AMA) return false;
  const ama = G.clubs.filter((c) => c && c.league === 'AMA').map((c) => c.id); if (ama.length < 4) return false;
  const w0 = (G.week || 0) + 1, w1 = SEASON_WEEKS - 2; if (w1 - w0 < ama.length) return false;
  const ca = newComp({ id: 'AMA', kind: 'amateur', name: 'Liga Amadora (Várzea)', short: 'Várzea', country: 'BR', clubs: ama, groups: [ama], up: 1 });
  scheduleRR(G, ca, false, [w0, w1], 1); G.comps.AMA = ca; return true;
}
// 5.1: o sub-20 do usuário pode ser de qualquer clube do jogo
export function u20Clubs(G) {
  const base = G.clubs.filter((c) => c.league === 'BRA');
  const j = G.me?.job; const mine = j && j.youth ? G.clubs[j.cid] : null;
  if (!mine || base.some((c) => c.id === mine.id)) return { ids: base.map((c) => c.id), name: 'Brasileirão Sub-20', country: 'BR' };
  if (mine.country === 'BR') { const keep = base.sort((a, b) => b.rep - a.rep).slice(0, base.length - 1); return { ids: [...keep.map((c) => c.id), mine.id], name: 'Brasileirão Sub-20', country: 'BR' }; }
  const same = G.clubs.filter((c) => c.country === mine.country && c.id !== mine.id && c.league).sort((a, b) => b.rep - a.rep).slice(0, 15);
  const nm = (COUNTRIES[mine.country] || COUNTRIES2?.[mine.country])?.name || mine.country;
  return { ids: [mine.id, ...same.map((c) => c.id)], name: `Sub-20 · ${nm}`, country: mine.country };
}
export function setupU20(G, from = 0) {
  const L = u20Clubs(G);
  for (const id of L.ids) { const c = G.clubs[id]; if (!G.players.some((p) => p && p.club === id && p.u20 && !p.u17)) buildU20(G, c); }
  if (G.comps.U20) for (const f of G.fix) if (f.c === 'U20' && f.hg == null) { f.w = -1; f.dead = true; f.c = 'U20x'; }
  const cu = newComp({ id: 'U20', kind: 'youth', name: L.name, short: 'Sub-20', country: L.country, clubs: L.ids, groups: [L.ids] });
  scheduleRR(G, cu, true, [from, SEASON_WEEKS - 4], 1); G.comps.U20 = cu;
}
export function setupU17(G, from) {
  ensureU17(G);
  const ids = G.clubs.filter((c) => c.league === 'BRA').map((c) => c.id);
  const cu = newComp({ id: 'U17', kind: 'youth', name: 'Brasileirão Sub-17', short: 'Sub-17', country: 'BR', clubs: ids, groups: [ids] });
  scheduleRR(G, cu, false, [from, Math.min(SEASON_WEEKS - 2, Math.max(from + 19, SEASON_WEEKS - 6))], 0); G.comps.U17 = cu;
}
export function setupSeason(G) {
  G.fix = []; G.comps = {}; G.week = 0; G.slot = 0;
  const repSort = (a, b) => G.clubs[b].rep - G.clubs[a].rep;
  for (const L of LEAGUES) {
    const ids = G.clubs.filter((c) => c.league === L.id).map((c) => c.id);
    const comp = newComp({ id: L.id, kind: 'league', name: L.name, short: L.short, country: L.country, tier: L.tier, format: L.format, up: L.up, down: L.down, tv: L.tv, clubs: ids });
    if (L.format === 'groups6') {
      const pots = ids.slice().sort(repSort); const ng = Math.round(ids.length / 6);
      comp.groups = Array.from({ length: ng }, () => []);
      // agrupa por região aproximada: ordem original da lista ~ estados
      const orig = ids.slice();
      orig.forEach((id, i) => comp.groups[Math.floor(i / (ids.length / ng))].push(id));
      scheduleRR(G, comp, true, [L.country === 'BR' ? 3 : 0, 30], 1);
      comp.koWeeks = [32, 35, 38, 41, 44]; comp.koQual = 2; void pots;
    } else if (L.format === 'zones2') {
      const s = shuffle(ids.slice()); const h = Math.ceil(s.length / 2);
      comp.groups = [s.slice(0, h), s.slice(h)];
      scheduleRR(G, comp, true, [L.country === 'BR' ? 3 : 0, SEASON_WEEKS], 1);
    } else {
      comp.groups = [ids];
      // 7.0: playoff de acesso (ex.: Série B 2026: 3º x 6º e 4º x 5º, ida e volta)
      const poW = L.pof ? (L.poRounds || 1) * 2 : 0;
      scheduleRR(G, comp, L.format === 'double', [L.country === 'BR' ? 3 : 0, SEASON_WEEKS - poW], 1);
      if (L.pof) { comp.pof = L.pof; comp.poRounds = L.poRounds || 1; comp.direct = L.direct ?? 2; comp.poWeeks = Array.from({ length: poW }, (_, i) => SEASON_WEEKS - poW + i); }
    }
    G.comps[L.id] = comp;
  }
  // Sub-20
  setupU20(G, 0);
  setupU17(G, 2);
  setupEstaduais(G);
  // Liga amadora (clube próprio)
  const ama = G.clubs.filter((c) => c.league === 'AMA').map((c) => c.id);
  if (ama.length >= 4) {
    const ca = newComp({ id: 'AMA', kind: 'amateur', name: 'Liga Amadora (Várzea)', short: 'Várzea', country: 'BR', clubs: ama, groups: [ama], up: 1 });
    scheduleRR(G, ca, true, [2, SEASON_WEEKS - 2], 1); G.comps.AMA = ca;
  }
  // Copas nacionais
  for (const cup of CUPS) {
    let ids = G.clubs.filter((c) => cup.from.includes(c.league)).map((c) => c.id);
    if (cup.extra) ids = ids.concat(G.clubs.filter((c) => c.league === cup.extra[0]).sort((a, b) => b.rep - a.rep).slice(0, cup.extra[1]).map((c) => c.id));
    ids.sort(repSort);
    const comp = newComp({ id: cup.id, kind: 'cup', name: cup.name, short: cup.short, country: cup.country, clubs: ids, prize: cup.prize, phase: 'ko' });
    let P = 1; while (P < ids.length) P *= 2;
    const nRounds = Math.log2(P);
    comp.koWeeks = CUP_WEEKS.slice(CUP_WEEKS.length - nRounds);
    const byes = P - ids.length; // os melhores passam direto
    const playing = ids.slice(byes);
    comp.byes = ids.slice(0, byes);
    const pairs = [];
    for (let i = 0; i < playing.length / 2; i++) pairs.push([playing[i], playing[playing.length - 1 - i]]);
    startKO(G, comp, shuffle(pairs), 0);
    G.comps[cup.id] = comp;
  }
  // Continentais
  const qual = G.qual || {};
  for (const cont of CONTS) {
    if (cont.swiss) { setupSwiss(G, cont, qual); continue; }
    let ids = qual[cont.id];
    if (!ids || ids.length < 16) ids = defaultQual(G, cont.id);
    const taken = new Set(Object.values(G.comps).filter((k) => k.kind === 'cont').flatMap((k) => k.clubs));
    ids = [...new Set(ids)].filter((id) => G.clubs[id] && G.clubs[id].league && !taken.has(id)).slice(0, 16);
    if (ids.length < 16) { const C = cont; for (const [lg] of C.slots) for (const c of G.clubs.filter((x) => x.league === lg && !taken.has(x.id) && !ids.includes(x.id)).sort((a, b) => b.rep - a.rep)) { if (ids.length >= 16) break; ids.push(c.id); } }
    if (ids.length < 16) continue;
    const comp = newComp({ id: cont.id, kind: 'cont', name: cont.name, short: cont.short, country: cont.country, clubs: ids, prize: cont.prize });
    // potes
    const sorted = ids.slice().sort(repSort);
    comp.groups = [[], [], [], []];
    for (let pot = 0; pot < 4; pot++) { const p = shuffle(sorted.slice(pot * 4, pot * 4 + 4)); p.forEach((id, i) => comp.groups[i].push(id)); }
    scheduleRR(G, comp, true, [CONT_GROUP_WEEKS[0], CONT_GROUP_WEEKS[5] + 1], 0);
    // reposiciona as rodadas nas semanas certas
    const rr = G.fix.filter((f) => f.c === cont.id);
    const weeks = [...new Set(rr.map((f) => f.w))].sort((a, b) => a - b);
    for (const f of rr) f.w = CONT_GROUP_WEEKS[weeks.indexOf(f.w)] ?? f.w;
    comp.koWeeks = CONT_KO_WEEKS; comp.koQual = 2;
    G.comps[cont.id] = comp;
  }
  setupMundial(G);
}

// 7.0: fase de liga (formato atual da Champions/Liga Europa): 36 clubes, 8 jogos contra adversários diferentes;
// 1º-8º direto às oitavas, 9º-24º playoff, 25º-36º eliminados
const SW_WEEKS = [5, 7, 10, 12, 14, 17, 19, 20]; const SW_KO = [25, 28, 32, 36, 41];
function setupSwiss(G, cont, qual) {
  const N = cont.swiss; const taken = new Set(Object.values(G.comps).filter((k) => k.kind === 'cont').flatMap((k) => k.clubs));
  let ids = (qual[cont.id] || []).concat(defaultQual(G, cont.id));
  ids = [...new Set(ids)].filter((id) => G.clubs[id] && G.clubs[id].league && !taken.has(id));
  if (ids.length < N) for (const [lg] of cont.slots) for (const c of G.clubs.filter((x) => x.league === lg && !taken.has(x.id) && !ids.includes(x.id)).sort((a, b) => b.rep - a.rep)) { if (ids.length >= N) break; ids.push(c.id); }
  ids = ids.slice(0, N); if (ids.length < 16) return;
  const n = ids.length - (ids.length % 2);  ids = ids.slice(0, n);
  const comp = newComp({ id: cont.id, kind: 'cont', name: cont.name, short: cont.short, country: cont.country, clubs: ids, prize: cont.prize });
  comp.swiss = true; comp.groups = [ids.slice()];
  for (const id of ids) comp.table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: '' };
  const played = new Map(ids.map((id) => [id, new Set()])); const home = new Map(ids.map((id) => [id, 0]));
  const R = Math.min(8, ids.length - 1);
  for (let r = 0; r < R; r++) {
    let pairs = null;
    for (let t = 0; t < 60 && !pairs; t++) {
      const pool = shuffle(ids.slice()); const out = []; let ok = true;
      while (pool.length) { const a = pool.shift(); const j = pool.findIndex((b) => !played.get(a).has(b)); if (j < 0) { ok = false; break; } out.push([a, pool.splice(j, 1)[0]]); }
      if (ok) pairs = out;
    }
    if (!pairs) { const pool = shuffle(ids.slice()); pairs = []; while (pool.length > 1) pairs.push([pool.shift(), pool.shift()]); }
    for (let [a, b] of pairs) { if (home.get(a) > home.get(b) || (home.get(a) === home.get(b) && rnd() < 0.5)) [a, b] = [b, a]; home.set(a, home.get(a) + 1); played.get(a).add(b); played.get(b).add(a); addFix(G, comp, SW_WEEKS[r], 0, a, b, 0); }
  }
  comp.rounds = R; comp.games = R; comp.koWeeks = SW_KO; comp.koQual = 8; comp.poZone = [9, 24];
  G.comps[cont.id] = comp;
}
// 6.3: Mundial de Clubes — campeões continentais da temporada anterior + melhores do mundo, mata-mata em campo neutro
const MUN_WEEKS = [22, 23, 24];
function setupMundial(G) {
  try {
    const repSort = (a, b) => G.clubs[b].rep - G.clubs[a].rep;
    const ok = (id) => G.clubs[id] && G.clubs[id].league && !G.clubs[id].u20;
    let ids = (G.munQ || []).filter(ok);
    if (ids.length < 4) for (const k of ['UCL', 'LIB', 'UEL', 'SUD', 'CCC', 'ACL', 'CAF']) { const b = (G.comps[k]?.clubs || []).filter((x) => ok(x) && !ids.includes(x)).sort(repSort)[0]; if (b != null) ids.push(b); }
    const pool = [...new Set(Object.values(G.comps).filter((k) => k.kind === 'cont').flatMap((k) => k.clubs))].filter(ok).sort(repSort);
    for (const id of pool) { if (ids.length >= 8) break; if (!ids.includes(id)) ids.push(id); }
    ids = [...new Set(ids)].slice(0, 8); if (ids.length < 8) return;
    const comp = newComp({ id: 'MUN', kind: 'cont', name: 'Mundial de Clubes', short: 'Mundial', country: 'WORLD', org: 'FIFA', clubs: ids, prize: 100e6, phase: 'ko', neutral: true });
    comp.koWeeks = MUN_WEEKS;
    const s = ids.slice().sort(repSort); const pairs = [[s[0], s[7]], [s[3], s[4]], [s[1], s[6]], [s[2], s[5]]];
    startKO(G, comp, pairs, 0);
    G.comps.MUN = comp;
  } catch (e) { console.warn('mundial', e); }
}

export function defaultQual(G, id) {
  const C = CONTS.find((x) => x.id === id); const used = new Set();
  // clubos já colocados numa continental de prioridade maior ficam de fora
  for (const o of CONTS) { if (o.id === id) break; if (G.comps?.[o.id]) for (const x of G.comps[o.id].clubs) used.add(x); }
  const out = [];
  for (const [lg, n] of C.slots) out.push(...G.clubs.filter((c) => c.league === lg && !used.has(c.id)).sort((a, b) => b.rep - a.rep).slice(0, n).map((c) => c.id));
  return out;
}

function startKO(G, comp, pairs, r) {
  comp.koRound = r; comp.phase = 'ko';
  const w = comp.koWeeks[r];
  const slot = comp.koSlots ? comp.koSlots[r] : comp.kind === 'league' ? 1 : 0;
  comp.ko[r] = pairs.map(([h, a]) => addFix(G, comp, w, slot, h, a, -1, r).i);
}

export function standings(G, comp, gi = 0) {
  const ids = comp.groups[gi] || comp.clubs;
  return ids.slice().sort((a, b) => {
    const A = comp.table[a], B = comp.table[b];
    return B.pts - A.pts || (B.gf - B.ga) - (A.gf - A.ga) || B.gf - A.gf || B.w - A.w || G.clubs[b].rep - G.clubs[a].rep;
  });
}

export function koWinner(f) {
  if (f.hg > f.ag) return f.h; if (f.ag > f.hg) return f.a;
  return f.pen && f.pen[0] > f.pen[1] ? f.h : f.a;
}

// 7.0: playoff de acesso dentro da liga
function news0(G, txt) { G.news.unshift({ t: G.t, y: G.year, w: G.week, txt }); }
function startPO(G, comp) {
  const st = standings(G, comp, 0); const [a, b] = comp.pof; const seed = st.slice(a - 1, b);
  const pairs = []; for (let i = 0; i < seed.length / 2; i++) pairs.push([seed[i], seed[seed.length - 1 - i]]);
  comp.po = { seed, round: 0, ties: [] }; comp.phase = 'po'; comp.poUp = [];
  poRound(G, comp, pairs, 0);
  news0(G, `🔥 Playoff de acesso da ${comp.short}: ${pairs.map(([x, y]) => `${G.clubs[x].short || G.clubs[x].name} x ${G.clubs[y].short || G.clubs[y].name}`).join(' e ')}`);
}
function poRound(G, comp, pairs, r) {
  const w0 = comp.poWeeks[r * 2], w1 = comp.poWeeks[r * 2 + 1] ?? w0 + 1;
  comp.po.round = r; comp.po.ties = pairs.map(([better, worse]) => { const f1 = addFix(G, comp, Math.max(w0, G.week), 1, worse, better, -1, 50 + r * 2); const f2 = addFix(G, comp, Math.max(w1, G.week + 1), 1, better, worse, -1, 51 + r * 2); f1.po = f2.po = 1; return { w: better, b: worse, f: [f1.i, f2.i] }; });
}
// Avança fases (chamado após cada rodada)
export function progressComps(G) {
  for (const comp of Object.values(G.comps)) {
    if (comp.champion != null) continue;
    const mine = G.fix.filter((f) => f.c === comp.id);
    if (comp.phase === 'rr') {
      if (mine.some((f) => f.hg == null)) continue;
      if (comp.pof && comp.poWeeks) { startPO(G, comp); continue; }
      if (comp.swiss) { const st = standings(G, comp, 0); const top = st.slice(0, 8), mid = st.slice(8, 24); const pairs = []; for (let i = 0; i < mid.length / 2; i++) pairs.push([mid[i], mid[mid.length - 1 - i]]); comp.byes = top; G.events.push({ t: 'contgroups', c: comp.id, clubs: st.slice() }); G.events.push({ t: 'advance', c: comp.id, clubs: top.concat(mid), n: 24 }); comp.koWeeks = SW_KO; startKO(G, comp, pairs, 0); continue; }
      if (comp.koWeeks.length) {
        const q = comp.groups.map((g, gi) => standings(G, comp, gi).slice(0, comp.koQual));
        let pairs = [];
        if (comp.kind === 'state') {
          if (q.length === 1) pairs = comp.koQual === 2 ? [[q[0][0], q[0][1]]] : [[q[0][0], q[0][3]], [q[0][1], q[0][2]]];
          else if (comp.koQual === 4) pairs = [[q[0][0], q[1][3]], [q[1][1], q[0][2]], [q[1][0], q[0][3]], [q[0][1], q[1][2]]];
          else pairs = [[q[0][0], q[1][1]], [q[1][0], q[0][1]]];
        } else if (q.length === 4 && comp.kind === 'cont') {
          pairs = [[q[0][0], q[1][1]], [q[1][0], q[0][1]], [q[2][0], q[3][1]], [q[3][0], q[2][1]]];
        } else {
          for (let i = 0; i < q.length; i += 2) { pairs.push([q[i][0], q[i + 1][1]]); pairs.push([q[i + 1][0], q[i][1]]); }
        }
        if (comp.kind === 'cont') { G.events.push({ t: 'contgroups', c: comp.id, clubs: comp.groups.flat() }); G.events.push({ t: 'advance', c: comp.id, clubs: pairs.flat(), n: pairs.length * 2 }); }
        startKO(G, comp, pairs, 0);
      } else {
        comp.phase = 'done';
        if (comp.groups.length === 2) {
          const a = standings(G, comp, 0)[0], b = standings(G, comp, 1)[0];
          comp.champion = comp.table[a].pts >= comp.table[b].pts ? a : b;
        } else comp.champion = standings(G, comp, 0)[0];
        G.events.push({ t: 'champion', c: comp.id, club: comp.champion });
      }
    } else if (comp.phase === 'po') {
      const P = comp.po; const fx = P.ties.flatMap((t) => t.f.map((i) => G.fix[i]));
      if (fx.some((f) => f.hg == null)) continue;
      const win = P.ties.map((t) => { const [f1, f2] = t.f.map((i) => G.fix[i]); const gb = (f1.h === t.b ? f1.hg : f1.ag) + (f2.h === t.b ? f2.hg : f2.ag); const gw = (f1.h === t.w ? f1.hg : f1.ag) + (f2.h === t.w ? f2.hg : f2.ag); return gw > gb ? t.w : t.b; });
      if (P.round + 1 < comp.poRounds && win.length > 1) { const seeds = win.slice().sort((a, b) => P.seed.indexOf(a) - P.seed.indexOf(b)); poRound(G, comp, [[seeds[0], seeds[seeds.length - 1]]], P.round + 1); news0(G, `🔥 Final do playoff da ${comp.short}: ${G.clubs[seeds[0]].name} x ${G.clubs[seeds[seeds.length - 1]].name}`); continue; }
      comp.poUp = (comp.poUp || []).concat(win); comp.phase = 'done'; comp.champion = standings(G, comp, 0)[0];
      for (const id of win) news0(G, `⬆️ ${G.clubs[id].name} vence o playoff e sobe! (${comp.short})`);
      G.events.push({ t: 'champion', c: comp.id, club: comp.champion });
    } else if (comp.phase === 'ko') {
      const r = comp.koRound; const ties = comp.ko[r].map((i) => G.fix[i]);
      if (ties.some((f) => f.hg == null)) continue;
      let winners = ties.map(koWinner);
      if (r === 0 && comp.byes && comp.byes.length) { winners = comp.byes.concat(winners); comp.byes = []; }
      if (winners.length > 1 && (comp.kind === 'cup' || comp.kind === 'cont')) G.events.push({ t: 'advance', c: comp.id, clubs: winners.slice(), n: winners.length });
      if (comp.kind === 'league' && r === comp.koWeeks.length - 3) comp.semis = winners.slice();
      if (winners.length === 1) {
        comp.champion = winners[0]; comp.phase = 'done';
        comp.runnerUp = ties[0].h === winners[0] ? ties[0].a : ties[0].h;
        G.events.push({ t: 'champion', c: comp.id, club: comp.champion });
      } else {
        const pairs = [];
        for (let i = 0; i < winners.length / 2; i++) {
          const a = winners[i], b = winners[winners.length - 1 - i];
          pairs.push(G.clubs[a].rep >= G.clubs[b].rep ? [a, b] : [b, a]);
        }
        startKO(G, comp, r === 0 && comp.kind === 'cup' ? shuffle(pairs) : pairs, r + 1);
      }
    }
  }
}

export function recordResult(G, f) {
  const comp = G.comps[f.c];
  if (f.ko >= 0 || !comp.table[f.h]) return;
  const H = comp.table[f.h], A = comp.table[f.a];
  H.p++; A.p++; H.gf += f.hg; H.ga += f.ag; A.gf += f.ag; A.ga += f.hg;
  const rh = f.hg > f.ag ? 'V' : f.hg === f.ag ? 'E' : 'D';
  const ra = rh === 'V' ? 'D' : rh === 'D' ? 'V' : 'E';
  for (const [T, r] of [[H, rh], [A, ra]]) {
    if (r === 'V') { T.w++; T.pts += 3; } else if (r === 'E') { T.d++; T.pts++; } else T.l++;
    T.form = (T.form + r).slice(-5);
  }
}

export function fixturesOf(G, cid) { return G.fix.filter((f) => f.h === cid || f.a === cid).sort((a, b) => a.w - b.w || a.s - b.s); }

// ===== campeonatos estaduais (jan–mar): datas no meio e no fim de semana =====
const EST_DATES = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [4, 0], [6, 0], [7, 0], [10, 0]];
export function setupEstaduais(G) {
  for (const E of ESTADUAIS) {
    const ids = E.clubs.map((n) => G.clubs.find((c) => c.key === n || c.name === n)).filter((c) => c && c.country === 'BR').map((c) => c.id);
    if (ids.length < 4) continue;
    const n = ids.length; const sorted = ids.slice().sort((a, b) => G.clubs[b].rep - G.clubs[a].rep);
    const comp = newComp({ id: E.id, kind: 'state', uf: E.uf, name: E.name, short: E.short, country: 'BR', clubs: ids, prize: E.prize });
    let ko;
    if (n <= 8) { comp.groups = [ids]; comp.koQual = n >= 6 ? 4 : 2; ko = comp.koQual === 4 ? 2 : 1; comp.fmt = 'Pontos corridos em turno único'; }
    else { const A = [], B = []; sorted.forEach((id, i) => ((i % 4 === 0 || i % 4 === 3) ? A : B).push(id)); comp.groups = [A, B]; comp.koQual = n >= 12 ? 4 : 2; ko = comp.koQual === 4 ? 3 : 2; comp.fmt = 'Dois grupos em turno único'; }
    const per = comp.groups.map((g) => roundRobin(shuffle(g.slice())));
    const R = Math.max(...per.map((r) => r.length));
    for (let r = 0; r < R; r++) { const [w, sl] = EST_DATES[r]; per.forEach((rounds, gi) => { if (rounds[r]) for (const [h, a] of rounds[r]) addFix(G, comp, w, sl, h, a, gi); }); }
    for (const id of ids) comp.table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: '' };
    comp.rounds = R; comp.games = R;
    const kd = EST_DATES.slice(EST_DATES.length - ko);
    comp.koWeeks = kd.map((d) => d[0]); comp.koSlots = kd.map((d) => d[1]);
    G.comps[E.id] = comp;
  }
}
