// Carreira de Jogador — o motor do mundo é o mesmo do modo técnico
import { newGame, playSlot, msg, news, lineupFor } from './game.js';
import { makePlayer } from './world.js';
import { appointAI } from './life.js';
import { doTransfer } from './market.js';
import { windowInfo } from './market.js';
import { SEASON_WEEKS, playerWage, playerValue } from './econ.js';
import { clamp, ri, rf, rnd, pick, shuffle, gauss } from '../util.js';

export const ARCH = {
  velocista: { n: 'Velocista', ic: '⚡', pos: ['PE', 'PD', 'ATA', 'LD', 'LE'], d: 'Arrancada e contra-ataque.', a: { vel: 12, dri: 6, fin: 0, pas: -2, def: -6, fis: 0 }, perks: ['Arrancada explosiva', 'Corte seco', 'Contra-ataque letal', 'Fôlego de maratonista'] },
  matador: { n: 'Matador', ic: '🎯', pos: ['ATA'], d: 'Vive dentro da área.', a: { fin: 12, fis: 4, vel: 2, pas: -4, def: -8, dri: 0 }, perks: ['Chute colocado+', 'Cabeceio certeiro', 'Frieza no 1x1', 'Faro de gol'] },
  pivo: { n: 'Pivô', ic: '🧱', pos: ['ATA'], d: 'Segura a bola e briga no alto.', a: { fis: 12, fin: 6, pas: 2, vel: -4, dri: -2, def: -4 }, perks: ['Cabeceio certeiro', 'Parede humana', 'Toque de pivô', 'Faro de gol'] },
  driblador: { n: 'Driblador', ic: '🪄', pos: ['PE', 'PD', 'MEI', 'ATA'], d: 'Ganha no um contra um.', a: { dri: 12, vel: 6, fin: 0, pas: 2, def: -8, fis: -4 }, perks: ['Corte seco', 'Caneta', 'Drible da vaca', 'Frieza no 1x1'] },
  armador: { n: 'Armador', ic: '🧠', pos: ['MEI', 'MC'], d: 'Recua para criar o jogo.', a: { pas: 12, dri: 4, fin: 2, vel: 0, def: -4, fis: -2 }, perks: ['Passe em profundidade', 'Visão de jogo', 'Lançamento perfeito', 'Chute de fora'] },
  maestro: { n: 'Maestro', ic: '🎼', pos: ['MC', 'VOL', 'MEI'], d: 'Dita o ritmo do meio.', a: { pas: 10, def: 4, dri: 2, fis: 2, vel: -4, fin: -2 }, perks: ['Visão de jogo', 'Lançamento perfeito', 'Roubada no meio', 'Líder em campo'] },
  boxbox: { n: 'Box-to-box', ic: '🔁', pos: ['VOL', 'MC'], d: 'Ataca e defende o jogo todo.', a: { fis: 8, def: 4, pas: 4, fin: 2, vel: 2, dri: -2 }, perks: ['Fôlego de maratonista', 'Roubada no meio', 'Chute de fora', 'Líder em campo'] },
  lateral: { n: 'Lateral Ofensivo', ic: '↗️', pos: ['LD', 'LE'], d: 'Apoia e cruza na medida.', a: { vel: 8, pas: 6, def: 2, dri: 4, fin: -6, fis: 0 }, perks: ['Cruzamento na medida', 'Arrancada explosiva', 'Recuperação rápida', 'Fôlego de maratonista'] },
  muralha: { n: 'Muralha', ic: '🛡️', pos: ['ZAG', 'VOL'], d: 'Ninguém passa.', a: { def: 14, fis: 8, pas: -2, vel: -2, dri: -6, fin: -8 }, perks: ['Desarme limpo', 'Cabeceio certeiro', 'Antecipação', 'Líder em campo'] },
  paredao: { n: 'Goleiro Paredão', ic: '🧤', pos: ['GOL'], d: 'Reflexo e colocação.', a: { ref: 12, pos: 8, mao: 4, sai: 0, rep: -2, fis: 0 }, perks: ['Reflexo felino', 'Pegador de pênalti', 'Dono da área', 'Reposição rápida'] },
};
export const ORIG = {
  promessa: { n: 'Promessa da base de clube grande', ic: '🌟', d: 'Começa num clube grande, mas vai ter que brigar por espaço.', ovr: 57, pot: [84, 92], trust: 30, fame: 25, money: 20000 },
  varzea: { n: 'Descoberto na várzea', ic: '🏚️', d: 'Clube pequeno, muito espaço para jogar e muito chão pela frente.', ovr: 55, pot: [80, 90], trust: 62, fame: 5, money: 2000 },
  filho: { n: 'Filho de ex-jogador', ic: '👨‍👦', d: 'Sobrenome conhecido: mais atenção da imprensa e um bom empresário.', ovr: 57, pot: [78, 88], trust: 45, fame: 35, money: 60000 },
  volta: { n: 'Volta por cima', ic: '🔥', d: 'Aos 19, depois de uma lesão séria. Mais maduro, menos tempo.', ovr: 61, pot: [76, 86], trust: 50, fame: 10, money: 8000, age: 19 },
  zero: { n: 'Começar do zero', ic: '✨', d: 'Sem história pronta. Tudo depende de você.', ovr: 55, pot: [74, 92], trust: 45, fame: 0, money: 5000 },
};
export const PERSONAS = { reb: { n: 'Craque Rebelde', ic: '😎', perk: 'Decisivo', d: 'Chama a responsabilidade, dribla, provoca.' }, lid: { n: 'Líder do Vestiário', ic: '🫡', perk: 'Capitão', d: 'Joga para o time, cobra e protege os companheiros.' }, art: { n: 'Artista', ic: '🎨', perk: 'Magia', d: 'Jogada bonita, efeito, firula na hora certa.' } };
export const GK_ATTR = [['ref', 'Reflexo'], ['pos', 'Colocação'], ['mao', 'Mãos'], ['sai', 'Saída'], ['rep', 'Reposição'], ['fis', 'Físico']];
export const OUT_ATTR = [['vel', 'Velocidade'], ['fin', 'Finalização'], ['pas', 'Passe'], ['dri', 'Drible'], ['def', 'Defesa'], ['fis', 'Físico']];
const W = {
  ATA: { fin: 0.35, vel: 0.18, dri: 0.18, fis: 0.17, pas: 0.12, def: 0 }, PE: { vel: 0.3, dri: 0.3, fin: 0.2, pas: 0.15, fis: 0.05, def: 0 }, PD: { vel: 0.3, dri: 0.3, fin: 0.2, pas: 0.15, fis: 0.05, def: 0 },
  MEI: { pas: 0.35, dri: 0.25, fin: 0.15, vel: 0.1, fis: 0.05, def: 0.1 }, MC: { pas: 0.32, def: 0.18, dri: 0.18, fis: 0.12, vel: 0.08, fin: 0.12 }, VOL: { def: 0.36, pas: 0.28, fis: 0.22, vel: 0.06, dri: 0.08, fin: 0 },
  LD: { vel: 0.28, def: 0.3, pas: 0.2, fis: 0.12, dri: 0.1, fin: 0 }, LE: { vel: 0.28, def: 0.3, pas: 0.2, fis: 0.12, dri: 0.1, fin: 0 }, ZAG: { def: 0.46, fis: 0.3, vel: 0.1, pas: 0.14, dri: 0, fin: 0 },
  GOL: { ref: 0.34, pos: 0.26, mao: 0.2, sai: 0.1, rep: 0.06, fis: 0.04 },
};
export const attrList = (pc) => (pc.pos === 'GOL' ? GK_ATTR : OUT_ATTR);
export function calcOvr(pc) { const w = W[pc.pos] || W.MC; let s = 0, t = 0; for (const [k, v] of Object.entries(w)) { s += (pc.at[k] ?? 40) * v; t += v; } return Math.round(s / t); }
export const me = (G) => G.players[G.pc.id];
export const lvlNeed = (pc) => 520 + pc.lvl * 125; // evolução mais lenta
const ageXp = (age) => (age <= 19 ? 1.35 : age <= 21 ? 1.2 : age <= 24 ? 1 : age <= 28 ? 0.8 : age <= 31 ? 0.6 : 0.45);
export function potRange(G) { const pc = G.pc; const w = Math.max(1, 12 - pc.seasons * 3 - Math.floor(pc.career.j / 25)); const lo = clamp(pc.pot - Math.ceil(w / 2) + (pc.potSeed % 2), 40, 99); return [lo, Math.min(99, lo + w)]; }

// ---------- criação ----------
export function peneira(opts) {
  // monta o mundo e escolhe clubes que aceitam o jogador
  const G = newGame({ name: 'Técnico', age: 40, mode: 'livre', club: 0 });
  const country = opts.ct || 'BR';
  let clubs = G.clubs.filter((c) => c && c.league && !c.u20 && c.country === country && G.comps[c.league]?.kind === 'league');
  if (clubs.length < 6) clubs = G.clubs.filter((c) => c && c.league && !c.u20 && c.country === 'BR' && G.comps[c.league]?.kind === 'league');
  const o = opts.origin;
  const tier = (c) => G.comps[c.league]?.tier || 3;
  let pool;
  if (o === 'promessa') pool = clubs.filter((c) => c.rep >= 70);
  else if (o === 'varzea') pool = clubs.filter((c) => tier(c) >= 3);
  else if (o === 'filho') pool = clubs.filter((c) => c.rep >= 55 && c.rep < 82);
  else pool = clubs.filter((c) => tier(c) <= 2);
  if (pool.length < 4) pool = clubs;
  const pick4 = shuffle(pool.slice()).slice(0, 4).sort((a, b) => b.rep - a.rep);
  return { G, clubs: pick4.map((c) => c.id) };
}
export function createPc(G, o) {
  const A = ARCH[o.arch], O = ORIG[o.origin]; const c = G.clubs[o.club];
  // tira o "técnico" do mundo: o clube volta a ter técnico da IA
  if (G.me.job) { const oc = G.clubs[G.me.job.cid]; oc.coach = null; appointAI(G, oc); oc.lineup = null; oc.luKeep = null; }
  G.me.job = null; G.me.hist = []; G.me.retired = G.year; G.inbox = []; G.news = G.news.filter((n) => !/assume/.test(n.txt));
  const age = O.age || 16; const base = O.ovr + (o.diff === 0 ? 2 : o.diff === 2 ? -2 : 0);
  const at = {}; for (const [k] of (o.pos === 'GOL' ? GK_ATTR : OUT_ATTR)) at[k] = clamp(Math.round(base + (A.a[k] || 0) + rf(-3, 3) + (o.hcm ? (k === 'fis' ? Math.round((o.hcm - 178) / 5) : (k === 'dri' || k === 'vel') ? Math.round((178 - o.hcm) / 6) : 0) : o.h === 'alto' && k === 'fis' ? 4 : o.h === 'baixo' && (k === 'dri' || k === 'vel') ? 3 : 0)), 30, 80);
  const pot = ri(O.pot[0], O.pot[1]);
  const pc = { v: 1, name: o.name, short: o.short.toUpperCase(), nat: o.nat, pos: o.pos, foot: o.foot, h: o.h, hcm: o.hcm, arch: o.arch, origin: o.origin, cid: c.id, at, pot, potSeed: ri(0, 9), lvl: 0, xp: 0, pts: 0, perks: [], persona: { reb: 0, lid: 0, art: 0 },
    trust: O.trust, trustB: 0, role: 'Promessa', starts: [], season: { j: 0, g: 0, a: 0, ns: 0, min: 0, tit: 0 }, career: { j: 0, g: 0, a: 0, titles: [], awards: [], caps: 0, capg: 0 }, seasons: 0, hist: [], tl: [],
    agent: { n: pick(['Márcio Cunha', 'Renato Paiva', 'Juliana Prates', 'Carlos Brandão', 'Fábio Leme']), cut: o.origin === 'filho' ? 6 : 10, dream: null, objs: [], inter: 0 }, offers: [], money: O.money, fame: O.fame, followers: 200 + O.fame * 300, buys: [], train: { foco: 'equilibrado', int: 1, done: false, bonus: 0 }, set: { lances: o.lances ?? 1, diff: o.diff ?? 1 },
    moments: {}, ach: [], startYear: G.year, num: o.num || ri(14, 40) };
  G.pc = pc;
  const p = makePlayer(G, { n: o.name, pos: o.pos, age, ovr: calcOvr(pc), pot: pc.pot, nat: o.nat, club: c.id, con: G.year + 3, key: 'pc:' + o.name, real: true });
  p.pc = true; p.wage = Math.max(1500, Math.round(playerWage(p, c.country) * 0.6)); p.num = pc.num; pc.id = p.id; pc.wage = p.wage; pc.con = p.con;
  tl(G, '🧒', `Assina o primeiro contrato profissional com o ${c.name}.`);
  msg(G, pc.agent.n, '🤝 Bem-vindo ao profissional', `Sou ${pc.agent.n}, seu empresário. Primeiro objetivo: ganhar a confiança do técnico. Treine bem e aproveite cada minuto. Quando quiser, me diga qual é o seu clube dos sonhos.`, { kind: 'pc' });
  newObjectives(G);
  return pc;
}
export function tl(G, ic, txt) { (G.pc.tl ||= []).unshift({ y: G.year, w: G.week, ic, txt }); if (G.pc.tl.length > 80) G.pc.tl.length = 80; }

// ---------- semana ----------
export function pcFixNow(G) { const pc = G.pc; return G.fix.find((f) => f.w === G.week && f.s === G.slot && f.hg == null && (f.h === pc.cid || f.a === pc.cid) && f.c !== 'U20' && f.c !== 'U17'); }
export function pcNext(G) { const pc = G.pc; return G.fix.filter((f) => f.hg == null && (f.h === pc.cid || f.a === pc.cid) && f.c !== 'U20' && f.c !== 'U17' && (f.w > G.week || (f.w === G.week && f.s >= G.slot))).sort((a, b) => a.w - b.w || a.s - b.s); }
export function sync(G) { const pc = G.pc, p = me(G); if (!p) return; p.ovr = calcOvr(pc); p.pot = Math.max(p.ovr, pc.pot); p.pos = pc.pos; p.pc = true; p.ret = false; if (pc.inj) p.inj = Math.max(p.inj, pc.inj); }
// guarda: o mundo nunca leva o seu jogador sem você aceitar — vira proposta
export function guard(G) {
  const pc = G.pc, p = me(G); if (!p) return;
  if (p.club !== pc.cid) {
    const to = G.clubs[p.club];
    if (to && p.club >= 0) addOffer(G, to.id, 'compra', Math.round(playerValue(p) * rf(0.9, 1.3)), 'tentou te contratar');
    p.club = pc.cid; p.wage = pc.wage; p.con = pc.con; p.loan = null; p.lst = !!pc.listed;
  }
}
// avança um turno. res = resultado da partida ao vivo (se houver)
export function pcStep(G, res) {
  const y0 = G.year, w0 = G.week, f = pcFixNow(G); const p = me(G);
  const rank0 = snapshotAwards(G);
  sync(G);
  const xi = f && !res ? null : null; void xi;
  let onBench = false; G.pc._xi = null; if (f && !res) { try { const lu = lineupFor(G, G.clubs[pc0(G)], false); G.pc._xi = lu.xi.includes(p.id); onBench = !G.pc._xi && (lu.bench || []).includes(p.id); } catch {} }
  playSlot(G, res);
  guard(G);
  let rep = null;
  if (f) { if (onBench && !(f.notas && f.notas[p.id] != null) && f.hg != null && rnd() < 0.3 + (G.pc.trust || 0) / 160) subIn(G, f, p); rep = afterMatch(G, f, res); }
  if (G.week !== w0 || G.year !== y0) weekly(G);
  if (G.year !== y0) seasonEnd(G, y0, rank0);
  sync(G);
  return rep;
}
const pc0 = (G) => G.pc.cid;
// desempenho do boneco quando você não está controlando: depende dos atributos, do adversário e da forma do dia
const PW = { ATA: { fin: .4, dri: .25, vel: .2, pas: .15 }, PE: { dri: .35, vel: .3, fin: .2, pas: .15 }, PD: { dri: .35, vel: .3, fin: .2, pas: .15 }, MEI: { pas: .35, dri: .3, fin: .2, vel: .15 }, MC: { pas: .4, dri: .2, def: .2, fis: .2 }, VOL: { def: .4, pas: .3, fis: .3 }, ZAG: { def: .5, fis: .3, vel: .2 }, LD: { vel: .3, def: .35, pas: .2, fis: .15 }, LE: { vel: .3, def: .35, pas: .2, fis: .15 }, GOL: { ref: .35, pos: .3, mao: .2, sai: .15 } };
export function pcPerf(G, f) {
  const pc = G.pc, p = me(G); if (pc._perf && pc._perf.fi === f.i && pc._perf.y === G.year) return pc._perf;
  const side = f.h === pc.cid ? 0 : 1; const opp = G.clubs[side ? f.h : f.a];
  const w = PW[pc.pos] || PW.MC; let q = 0; for (const [k, v] of Object.entries(w)) q += (pc.at[k] || 50) * v;
  const fitM = (p.fit ?? 100) < 70 ? -0.4 : 0; const morM = ((p.mor ?? 60) - 60) / 120;
  const form = gauss() * 0.5; const edge = (q - (opp.rep || 60) * 0.92) / 16;
  const base = clamp(6.25 + edge * 0.6 + form + fitM + morM + (pc.perks.length * 0.03), 4.6, 8.8);
  const A = pc.at, gd = Math.max(0, base - 5.5);
  let st;
  if (pc.pos === 'GOL') st = { def: Math.max(0, Math.round(1 + gd + rnd() * 3)), pas: Math.round(18 + (A.rep || 50) / 6 + gauss() * 4), saidas: Math.round(rnd() * 3) };
  else { const atk = ['ATA', 'PE', 'PD', 'MEI'].includes(pc.pos), dfn = ['ZAG', 'VOL', 'LD', 'LE'].includes(pc.pos);
    const pas = Math.max(6, Math.round((atk ? 18 : 34) + A.pas / 4 + gauss() * 5)); const acc = clamp(0.6 + A.pas / 330 + form * 0.04, 0.5, 0.95);
    st = { pas, pasOk: Math.round(pas * acc), dri: Math.max(0, Math.round((atk ? 1.5 : 0.4) + A.dri / 30 * (0.6 + rnd()) - 1)), fin: atk ? Math.max(0, Math.round(A.fin / 30 * (0.5 + rnd()))) : Math.round(rnd() * 1.4), des: Math.max(0, Math.round((dfn ? 2 : 0.4) + A.def / 28 * (0.5 + rnd()) - 1)) }; }
  return (pc._perf = { fi: f.i, y: G.year, base, form, st });
}
// nota final: atuação automática + gols/assistências + seus lances (peso menor)
export function pcNota(G, f, o) {
  const pc = G.pc, P = pcPerf(G, f); const side = f.h === pc.cid ? 0 : 1; const gf = side ? f.ag : f.hg, ga = side ? f.hg : f.ag;
  let n = P.base + (gf > ga ? 0.3 : gf < ga ? -0.3 : 0) + o.g * 1.0 + o.a * 0.6;
  if (['GOL', 'ZAG', 'LD', 'LE', 'VOL'].includes(pc.pos)) n += ga === 0 ? 0.5 : -0.12 * ga;
  for (const x of o.log || []) n += x.ok ? 0.22 : -0.15;
  n += o.card || 0;
  if (!o.started) n = 6.3 + (n - 6.3) * 0.65;
  return Math.round(clamp(n, 3, 10) * 10) / 10;
}
// entrou no 2º tempo na simulação
function subIn(G, f, p) {
  const side = f.h === G.pc.cid ? 0 : 1; const mates = Object.entries(f.notas || {}).filter(([id]) => G.players[id]?.club === G.pc.cid).map(([, v]) => v);
  const base = mates.length ? mates.reduce((a, b) => a + b, 0) / mates.length : 6.2;
  let n = 6; void base; let g = 0;
  const own = (f.ev || []).filter((e) => e[1] === 0 && e[2] === side && e[0] >= 65 && e[3] !== p.id);
  if (own.length && ['ATA', 'PE', 'PD', 'MEI', 'MC'].includes(p.pos) && rnd() < 0.25 + G.pc.at.fin / 400) { const e = own[own.length - 1]; const q = G.players[e[3]]; if (q?.st?.g) q.st.g--; e[3] = p.id; g = 1; }
  n = pcNota(G, f, { g, a: 0, log: [], started: false });
  f.notas = f.notas || {}; f.notas[p.id] = Math.round(n * 10) / 10; p.st.j++; p.st.ns = (p.st.ns || 0) + f.notas[p.id]; p.st.g += g; p.st.sub = (p.st.sub || 0) + 1;
}
let lastRank = null;
function snapshotAwards(G) {
  if (G.week < SEASON_WEEKS - 2) return lastRank;
  const nota = (p) => (p.st.j ? p.st.ns / p.st.j : 0); const sc = (p) => nota(p) * 10 + p.st.g * 0.9 + p.st.a * 0.5 + p.ovr * 0.4 + (G.clubs[p.club]?.rep || 0) * 0.08;
  lastRank = G.players.filter((p) => p && p.club >= 0 && !p.u20 && p.st.j >= 10).sort((a, b) => sc(b) - sc(a)).slice(0, 10).map((p) => ({ id: p.id, n: p.n, club: G.clubs[p.club]?.name, g: p.st.g, a: p.st.a, nota: nota(p) }));
  const mine = me(G); if (mine && !lastRank.some((x) => x.id === mine.id) && mine.st.j >= 8) { const pos = G.players.filter((p) => p && p.club >= 0 && !p.u20 && p.st.j >= 10 && sc(p) > sc(mine)).length + 1; lastRank.push({ id: mine.id, n: mine.n, club: G.clubs[mine.club]?.name, g: mine.st.g, a: mine.st.a, nota: nota(mine), pos }); }
  return lastRank;
}
export function afterMatch(G, f, res) {
  const pc = G.pc, p = me(G); const side = f.h === pc.cid ? 0 : 1;
  const gf = side ? f.ag : f.hg, ga = side ? f.hg : f.ag; const won = gf > ga, lost = gf < ga;
  const xiIds = res ? (res.xi?.[side] || []) : null;
  const played = f.notas && f.notas[pc.id] != null;
  const ev = res?.ev || [];
  const g = (f.ev || []).filter((e) => e[1] === 0 && e[3] === pc.id && e[2] === side).length;
  const a = res ? ev.filter((e) => e.t === 'gol' && e.as === pc.id && e.side === side).length : played ? (f.ev || []).filter((e) => e[1] === 0 && e[2] === side && e[4] === pc.id && e[3] !== pc.id).length : 0; // assistência só existe se um companheiro fez o gol
  const log = res?.pcLog || [];
  let nota = played ? f.notas[pc.id] : null;
  const started = res ? (res.xi?.[side] || []).includes(pc.id) : played && pc._xi !== false;
  if (played) { const evs = res?.ev || []; const card = evs.filter((e) => e.p === pc.id && e.t === 'ver').length * -1.2 + evs.filter((e) => e.p === pc.id && e.t === 'am').length * -0.2;
    const old = f.notas[pc.id]; nota = pcNota(G, f, { g, a, log, started, card }); f.notas[pc.id] = nota; p.st.ns = (p.st.ns || 0) + nota - old; }
  pc.starts.unshift(started ? 1 : 0); if (pc.starts.length > 8) pc.starts.length = 8;
  const out = { f, side, played, started, nota, g, a, won, lost, log, xp: 0, trust: 0, moments: [], objs: [], auto: played ? pcPerf(G, f).st : null };
  if (played) {
    pc.season.j++; pc.season.g += g; pc.season.a += a; pc.season.ns += nota; pc.season.tit += started ? 1 : 0; pc.career.j++; pc.career.g += g; pc.career.a += a;
    let xp = Math.round((nota - 5) * 45 + g * 45 + a * 30 + (won ? 20 : 0) + 25 + log.filter((x) => x.ok).length * 12);
    xp = Math.round(Math.max(10, xp) * ageXp(p.age)); out.xp = xp; addXp(G, xp);
    const dt = (nota >= 8 ? 6 : nota >= 7 ? 3 : nota >= 6.3 ? 1 : nota >= 5.5 ? -3 : -6) * [1.3, 1, 0.75][G.pc.set?.diff ?? 1]; out.trust = dt; pc.trust = clamp(pc.trust + dt, 0, 100);
    pc.fame = clamp(pc.fame + (g * 2 + (nota >= 8 ? 2 : 0)) * (G.comps[f.c]?.tier === 1 ? 1.3 : 0.8), 0, 100); pc.followers += Math.round((g * 900 + a * 400 + (nota >= 7.5 ? 600 : 50)) * (1 + pc.fame / 40));
    for (const x of log) { if (x.act === 'driblar' || x.act === 'chutar' && x.ok && !x.def) pc.persona.reb += 3; if (['tocar', 'lancar', 'cruzar', 'cobrir', 'desarmar', 'interceptar'].includes(x.act)) pc.persona.lid += 3; if (['driblar', 'cabecear'].includes(x.act) || (x.ok && x.act === 'chutar')) pc.persona.art += 2; }
    for (const k of Object.keys(pc.persona)) pc.persona[k] = Math.min(100, pc.persona[k]);
    // momentos
    if (!pc.moments.estreia) { pc.moments.estreia = G.year; out.moments.push(['🎽', 'ESTREIA!', `Primeiro jogo como profissional pelo ${G.clubs[pc.cid].name}.`]); tl(G, '🎽', `Estreia pelo ${G.clubs[pc.cid].name}.`); }
    if (g && !pc.moments.gol1) { pc.moments.gol1 = G.year; out.moments.push(['⚽', 'PRIMEIRO GOL!', `O primeiro de muitos. ${G.clubs[side ? f.h : f.a].name} foi a vítima.`]); tl(G, '⚽', `Primeiro gol como profissional, contra o ${G.clubs[side ? f.h : f.a].name}.`); }
    if (g >= 3) { out.moments.push(['🎩', 'HAT-TRICK!', `${g} gols numa partida. A bola é sua!`]); tl(G, '🎩', `Hat-trick contra o ${G.clubs[side ? f.h : f.a].name}.`); }
    if (pc.career.j === 100) { out.moments.push(['💯', '100 JOGOS!', 'Marca histórica na carreira.']); tl(G, '💯', '100 jogos como profissional.'); }
  } else { pc.trust = clamp(pc.trust + (pc.trust < 40 ? 1 : 0), 0, 100); addXp(G, 8); }
  // objetivos do jogo
  if (pc.mobj && played) { const o = pc.mobj; const ok = o.k === 'nota' ? nota >= o.v : o.k === 'part' ? g + a >= o.v : o.k === 'gol' ? g >= o.v : o.k === 'lances' ? log.filter((x) => x.ok).length >= o.v : false; out.objs.push([o.t, ok]); if (ok) { pc.trust = clamp(pc.trust + 4, 0, 100); addXp(G, 60); } }
  pc.mobj = null;
  role(G);
  pc.last = { nota, g, a, w: G.week, y: G.year, res: `${f.hg}–${f.ag}`, vs: G.clubs[side ? f.h : f.a].name };
  return out;
}
export function addXp(G, n) { const pc = G.pc; pc.xp += n; while (pc.xp >= lvlNeed(pc)) { pc.xp -= lvlNeed(pc); pc.lvl++; pc.pts += 3; if (pc.lvl % 4 === 0) pc.perkPick = true; } }
export function role(G) {
  const pc = G.pc, p = me(G); const st = pc.starts.slice(0, 6); const r = st.length ? st.reduce((s, x) => s + x, 0) / st.length : 0;
  pc.trustB = (pc.trust - 45) / 5;
  pc.role = r >= 0.6 ? 'Titular' : r >= 0.3 ? 'Rotação' : p.age <= 18 ? 'Promessa' : 'Reserva';
}
// custo para subir um atributo
export const attrCost = (v) => (v < 65 ? 1 : v < 75 ? 2 : v < 85 ? 3 : 4);
export function spend(G, k) {
  const pc = G.pc; const v = pc.at[k]; const c = attrCost(v); if (pc.pts < c) return 'Pontos insuficientes.';
  const test = { ...pc, at: { ...pc.at, [k]: v + 1 } }; if (calcOvr(test) > pc.pot) return 'Você está no seu teto atual. Continue jogando para ver se ele sobe.';
  if (v >= 99) return 'Máximo.'; pc.at[k] = v + 1; pc.pts -= c; sync(G); return null;
}
export const PERK_FX = { 'Chute colocado+': { chutar: 0.08 }, 'Frieza no 1x1': { chutar: 0.06, driblar: 0.04 }, 'Faro de gol': { chutar: 0.05, cabecear: 0.05 }, 'Cabeceio certeiro': { cabecear: 0.1 }, 'Corte seco': { driblar: 0.08 }, 'Caneta': { driblar: 0.06 }, 'Drible da vaca': { driblar: 0.06 },
  'Arrancada explosiva': { driblar: 0.04, chutar: 0.03 }, 'Contra-ataque letal': { chutar: 0.04, tocar: 0.04 }, 'Fôlego de maratonista': { all: 0.02 }, 'Parede humana': { tocar: 0.06, cabecear: 0.04 }, 'Toque de pivô': { tocar: 0.08 }, 'Passe em profundidade': { tocar: 0.08, lancar: 0.06 },
  'Visão de jogo': { tocar: 0.05, lancar: 0.06 }, 'Lançamento perfeito': { lancar: 0.1 }, 'Chute de fora': { chutar: 0.06 }, 'Roubada no meio': { desarmar: 0.08, interceptar: 0.06 }, 'Líder em campo': { all: 0.03 }, 'Cruzamento na medida': { cruzar: 0.1 }, 'Recuperação rápida': { desarmar: 0.05, cobrir: 0.06 },
  'Desarme limpo': { desarmar: 0.1 }, 'Antecipação': { interceptar: 0.1, cobrir: 0.05 }, 'Reflexo felino': { canto_e: 0.08, canto_d: 0.08, meio: 0.08 }, 'Pegador de pênalti': { canto_e: 0.05, canto_d: 0.05 }, 'Dono da área': { socar: 0.08, segurar: 0.08, sair: 0.08 }, 'Reposição rápida': { all: 0.02 },
  Decisivo: { chutar: 0.08 }, Capitão: { all: 0.04 }, Magia: { driblar: 0.1 } };

// ---------- treino ----------
export const TRAIN = { fin: ['🎯', 'Finalização', ['fin']], pas: ['🧭', 'Passe', ['pas']], dri: ['🪄', 'Drible', ['dri']], fis: ['💪', 'Físico', ['fis', 'vel']], def: ['🛡️', 'Defesa', ['def']], gk: ['🧤', 'Goleiro', ['ref', 'pos', 'mao']], equilibrado: ['⚖️', 'Equilibrado', []], descanso: ['😴', 'Descanso', []] };
function weekly(G) {
  const pc = G.pc, p = me(G);
  // treino
  const t = pc.train; const T = TRAIN[t.foco] || TRAIN.equilibrado;
  if (t.foco !== 'descanso') { const xp = Math.round([35, 55, 80][t.int] * ageXp(p.age)); addXp(G, xp); (pc.trainLog ||= []).unshift({ w: G.week, xp, foco: T[1] });
    if (T[2].length && rnd() < [0.05, 0.08, 0.12][t.int] * ageXp(p.age)) { const k = pick(T[2]); if (pc.at[k] != null && calcOvr({ ...pc, at: { ...pc.at, [k]: pc.at[k] + 1 } }) <= pc.pot) { pc.at[k]++; (pc.trainUp ||= []).unshift({ k, w: G.week }); } }
    if (t.int === 2 && rnd() < 0.04) { const wk = ri(1, 3); pc.inj = wk; p.inj = Math.max(p.inj, wk); tl(G, '🩹', `Lesão no treino: ${wk} semana(s) fora.`); msg(G, 'Departamento médico', '🩹 Lesão no treino', `Você sentiu a coxa no treino intenso. Fora por ${wk} semana(s).`, { kind: 'pc' }); }
  } else { p.fit = Math.min(100, p.fit + 8); pc.trust = clamp(pc.trust - 0.5, 0, 100); }
  t.done = false; t.bonus = 0;
  if (pc.inj > 0) pc.inj--;
  // salário e vida
  pc.money += Math.round(pc.wage / 4.3 * (1 - pc.agent.cut / 100)); pc.wage = p.wage;
  for (const b of pc.buys) pc.money -= Math.round((b.keep || 0) / 4.3);
  // empresário e propostas na janela
  const wi = windowInfo(G, G.clubs[pc.cid].country);
  if (wi.open) offersWeek(G);
  agentWeek(G);
  // renovação
  if (pc.con <= G.year && G.week >= 30 && !pc.renewAsked) { pc.renewAsked = true; renewOffer(G); }
  // convocação
  callupCheck(G);
  // objetivo do próximo jogo
  if (!pc.mobj) pc.mobj = matchObj(G);
  role(G);
}
function matchObj(G) { const pc = G.pc, pos = pc.pos; const att = ['ATA', 'PE', 'PD'].includes(pos); const r = rnd();
  if (att && r < 0.4) return { k: 'part', v: 1, t: 'Participar de 1 gol (gol ou assistência)' };
  if (r < 0.75) return { k: 'nota', v: pc.trust > 65 ? 7.2 : 6.8, t: `Nota ${pc.trust > 65 ? '7,2' : '6,8'} ou mais` };
  return { k: 'lances', v: 2, t: 'Acertar 2 lances decisivos' }; }
export function newObjectives(G) { const pc = G.pc; const att = ['ATA', 'PE', 'PD'].includes(pc.pos), mid = ['MEI', 'MC'].includes(pc.pos);
  pc.sobj = [att ? { k: 'g', v: pc.role === 'Titular' ? 12 : 5, t: `Marcar ${pc.role === 'Titular' ? 12 : 5} gols` } : mid ? { k: 'a', v: 6, t: 'Dar 6 assistências' } : { k: 'nota', v: 6.8, t: 'Nota média 6,8+' }, { k: 'j', v: pc.role === 'Titular' ? 25 : 12, t: `Jogar ${pc.role === 'Titular' ? 25 : 12} partidas` }]; }

// ---------- mercado ----------
export function addOffer(G, cid, type, fee, why) {
  const pc = G.pc, c = G.clubs[cid], p = me(G); if (!c || cid === pc.cid || pc.offers.some((o) => o.cid === cid)) return;
  const wage = Math.round(Math.max(pc.wage * rf(1.1, 1.8), playerWage(p, c.country) * rf(0.8, 1.2)) / 100) * 100;
  const o = { id: (pc.oid = (pc.oid || 0) + 1), cid, type, fee: type === 'emprestimo' ? 0 : fee, wage, years: type === 'emprestimo' ? 1 : ri(3, 5), until: G.t + 3, why: why || '', role: c.rep > G.clubs[pc.cid].rep + 6 ? 'Rotação' : 'Titular' };
  pc.offers.push(o);
  msg(G, pc.agent.n, `📨 Proposta: ${c.name}`, `${c.name} ${why || 'quer você'}. ${type === 'emprestimo' ? 'Empréstimo de 1 temporada' : `Transferência por ${fmt(fee)}`}, salário de ${fmt(wage)}/mês. Responda na aba Mercado.`, { kind: 'pc' });
}
const fmt = (v) => (v >= 1e6 ? `R$ ${(v / 1e6).toFixed(1).replace('.', ',')} mi` : `R$ ${Math.round(v / 1000)} mil`);
function offersWeek(G) {
  const pc = G.pc, p = me(G); pc.offers = pc.offers.filter((o) => o.until >= G.t);
  const avg = pc.season.j ? pc.season.ns / pc.season.j : 6.3;
  const hot = (avg - 6.2) * 0.25 + pc.fame / 300 + pc.agent.inter / 200 + (pc.listed ? 0.15 : 0);
  if (rnd() > clamp(hot, 0.03, 0.45)) return;
  const cur = G.clubs[pc.cid]; const d = pc.agent.dream;
  let pool = G.clubs.filter((c) => c && c.league && !c.u20 && c.id !== pc.cid && Math.abs(c.rep - clamp(cur.rep * 0.35 + (p.ovr + (avg > 7 ? 12 : avg > 6.6 ? 6 : 0) + (p.age <= 19 ? 6 : 0)) * 0.65, 25, 95)) < 9);
  if (d && rnd() < 0.3 + pc.agent.inter / 150) { const dp = pool.concat(G.clubs.filter((c) => c && c.league && !c.u20 && c.id !== pc.cid)).filter((c) => (!d.ct || c.country === d.ct) && (!d.big || c.rep >= 78) && (d.cid == null || c.id === d.cid)); if (dp.length) pool = dp; }
  const c = pick(pool); if (!c) return;
  const loan = pc.role !== 'Titular' && p.age <= 22 && rnd() < 0.5;
  addOffer(G, c.id, loan ? 'emprestimo' : 'compra', Math.round(playerValue(p) * rf(0.9, 1.4)), loan ? 'quer você emprestado para ganhar minutos' : 'quer te contratar');
}
export function acceptOffer(G, oid) {
  const pc = G.pc, p = me(G); const o = pc.offers.find((x) => x.id === oid); if (!o) return 'Proposta expirou.';
  const wi = windowInfo(G, G.clubs[pc.cid].country); if (!wi.open && !pc.free) return 'A janela está fechada. A transferência só pode sair quando ela abrir.';
  const from = G.clubs[pc.cid], to = G.clubs[o.cid];
  if (o.type === 'emprestimo') { p.loan = null; p.club = to.id; pc.loanFrom = from.id; pc.loanUntil = G.year + 1; }
  else doTransfer(G, p, to.id, pc.free ? 0 : o.fee, o.wage, o.years);
  p.pc = true; pc.cid = to.id; pc.wage = o.wage; p.wage = o.wage; if (o.type !== 'emprestimo') { pc.con = G.year + o.years; p.con = pc.con; }
  pc.offers = []; pc.listed = false; p.lst = false; pc.free = false; pc.trust = o.role === 'Titular' ? 58 : 42; pc.starts = []; role(G);
  if (pc.agent.dream && (pc.agent.dream.cid === to.id || (pc.agent.dream.big && to.rep >= 78))) { tl(G, '🌟', `Realiza o sonho: chega ao ${to.name}!`); }
  tl(G, o.type === 'emprestimo' ? '🔁' : '✍️', o.type === 'emprestimo' ? `Emprestado ao ${to.name}.` : `Transferido para o ${to.name} por ${fmt(o.fee)}.`);
  news(G, `✍️ ${pc.name} ${o.type === 'emprestimo' ? 'é emprestado ao' : 'é o novo reforço do'} ${to.name}.`, 'mercado');
  pc.agent.inter = Math.max(0, pc.agent.inter - 30); newObjectives(G);
  return null;
}
export function rejectOffer(G, oid) { const pc = G.pc; pc.offers = pc.offers.filter((o) => o.id !== oid); }
export function askTransfer(G) { const pc = G.pc, p = me(G); pc.listed = true; p.lst = true; pc.trust = clamp(pc.trust - 8, 0, 100); tl(G, '📢', 'Pede para ser negociado.'); }
// empresário: objetivos que aumentam a chance da proposta dos sonhos
function agentWeek(G) {
  const pc = G.pc; const a = pc.agent; if (!a.dream) return;
  if (!a.objs.length) { a.objs = [{ k: 'g', v: pc.season.g + (['ATA', 'PE', 'PD'].includes(pc.pos) ? 4 : 2), t: '', done: false }, { k: 'nota', v: 7, t: 'Nota média 7 ou mais', done: false }, { k: 'j', v: pc.season.j + 6, t: '', done: false }];
    a.objs[0].t = `Chegar a ${a.objs[0].v} ${['ATA', 'PE', 'PD'].includes(pc.pos) ? 'gols' : 'gols ou assistências'} na temporada`; a.objs[2].t = `Chegar a ${a.objs[2].v} jogos na temporada`; }
  for (const o of a.objs) { if (o.done) continue; const v = o.k === 'g' ? pc.season.g + (['ATA', 'PE', 'PD'].includes(pc.pos) ? 0 : pc.season.a) : o.k === 'j' ? pc.season.j : (pc.season.j >= 4 ? pc.season.ns / pc.season.j : 0);
    if (v >= o.v) { o.done = true; a.inter = Math.min(100, a.inter + 30); msg(G, a.n, '✅ Objetivo cumprido', `${o.t}: feito! Os clubes que você quer estão olhando. Interesse: ${a.inter}%.`, { kind: 'pc' }); } }
  if (a.objs.every((o) => o.done)) a.objs = [];
}
export function setDream(G, d) { const pc = G.pc; pc.agent.dream = d; pc.agent.objs = []; pc.agent.inter = Math.max(pc.agent.inter, 10); agentWeek(G); }
function renewOffer(G) { const pc = G.pc, p = me(G), c = G.clubs[pc.cid]; const want = pc.trust >= 40 || p.ovr >= 60;
  if (!want) { msg(G, c.name, '📄 Contrato', `O ${c.name} não vai renovar seu contrato. No fim da temporada você fica livre no mercado.`, { kind: 'pc' }); pc.noRenew = true; return; }
  pc.renew = { wage: Math.round(Math.max(pc.wage * rf(1.1, 1.5), playerWage(p, c.country) * 0.9) / 100) * 100, years: ri(2, 4), luvas: Math.round(pc.wage * rf(1, 3) / 1000) * 1000, bonusG: Math.round(pc.wage * 0.05 / 100) * 100, clause: Math.round(playerValue(p) * 3 / 1e5) * 1e5 };
  msg(G, c.name, '📄 Proposta de renovação', `O ${c.name} quer renovar. Negocie na aba Mercado → Contrato.`, { kind: 'pc' }); }
export function negotiate(G, ask) {
  const pc = G.pc, R = pc.renew; if (!R) return { ok: false, txt: 'Não há proposta.' };
  const greed = ask.wage / R.wage + (ask.luvas / Math.max(1, R.luvas)) * 0.25 + (ask.bonusG / Math.max(1, R.bonusG)) * 0.1 - (ask.clause / Math.max(1, R.clause)) * 0.15;
  const lim = 1.25 + (pc.trust - 50) / 200 + (pc.fame / 400); pc.negT = (pc.negT || 0) + 1;
  if (greed <= lim && rnd() < 0.85) { const p = me(G); pc.wage = ask.wage; p.wage = ask.wage; pc.con = G.year + R.years; p.con = pc.con; pc.money += ask.luvas; pc.bonusG = ask.bonusG; pc.clause = ask.clause; pc.renew = null; pc.renewAsked = false; pc.negT = 0; tl(G, '📝', `Renova contrato até ${pc.con} (${fmt(ask.wage)}/mês).`); return { ok: true, txt: 'Acordo fechado! Contrato renovado.' }; }
  if (pc.negT >= 3) { pc.renew = null; pc.noRenew = true; return { ok: false, txt: 'O clube encerrou a negociação. Você sai livre no fim do contrato.' }; }
  return { ok: false, txt: 'O clube recusou. Tente pedir um pouco menos.' };
}
// ---------- seleção ----------
function callupCheck(G) {
  const pc = G.pc, p = me(G); if (!G.nat) return;
  const T = G.nat.teams?.[pc.nat]; if (!T) return;
  const inSq = (T.squad || []).includes(pc.id);
  if (inSq && !pc.inSq) { pc.career.caps++; pc.callNow = { lvl: 'principal', code: pc.nat }; tl(G, '🇧🇷', `Convocado para a seleção principal (${T.name})!`); msg(G, 'Federação', `📺 Convocado: ${T.flag} ${T.name}`, 'Seu nome foi anunciado na convocação! Você vai defender a seleção na próxima data.', { kind: 'pc', tvpc: 1 }); }
  pc.inSq = inSq;
  if (!inSq && p.age <= 20 && [12, 26].includes(G.week) && p.ovr >= 58 + (20 - p.age) * 0 && pc.season.j >= 4 && rnd() < 0.55 && !pc['u' + G.year + G.week]) { pc['u' + G.year + G.week] = 1; pc.callNow = { lvl: p.age <= 17 ? 'sub-17' : 'sub-20', code: pc.nat }; pc.career.yc = (pc.career.yc || 0) + 1; tl(G, '🎟️', `Convocado para a seleção ${pc.callNow.lvl}.`); msg(G, 'Federação', `📺 Convocado para a seleção ${pc.callNow.lvl}`, 'Chamada para os treinos e amistosos da base. Grande passo!', { kind: 'pc' }); }
}
// ---------- fim de temporada ----------
function seasonEnd(G, y, rank) {
  const pc = G.pc, p = me(G);
  const s = pc.season; const avg = s.j ? s.ns / s.j : 0;
  const aw = (p.aw || []).filter((x) => x.y === y).map((x) => x.k);
  // revelação: melhor sub-21 da liga do clube
  const lg = G.comps[G.clubs[pc.cid].league];
  if (lg && p.age - 1 <= 21 && s.j >= 10) { const young = G.players.filter((q) => q && q.club >= 0 && lg.clubs.includes(q.club) && q.age - 1 <= 21 && (q.oh?.slice(-1)[0]?.[1] ?? 0) >= 0); void young; if (avg >= 6.9 || s.g >= 8) aw.push('Revelação do campeonato'); }
  const champs = Object.values(G.hist?.[y]?.champs || []).filter((c) => c.cid === pc.cid && c.kind !== 'youth').map((c) => c.c);
  for (const c of champs) { pc.career.titles.push({ y, c }); tl(G, '🏆', `Campeão: ${c}.`); }
  for (const a of aw) { pc.career.awards.push({ y, k: a }); tl(G, '🏅', `${a} ${y}.`); }
  const ballon = (rank || []).slice(0, 5); const myPos = rank ? (rank.findIndex((x) => x.id === pc.id) + 1 || rank.find((x) => x.id === pc.id)?.pos || 0) : 0;
  pc.hist.unshift({ y, club: G.clubs[pc.cid].name, j: s.j, g: s.g, a: s.a, nota: Math.round(avg * 10) / 10, ovr: calcOvr(pc), titles: champs, aw });
  pc.recap = { y, s: { ...s, avg }, titles: champs, aw, ballon, myPos, done: false };
  pc.season = { j: 0, g: 0, a: 0, ns: 0, min: 0, tit: 0 }; pc.seasons++;
  // idade: declínio físico a partir dos 31
  if (p.age >= 31) { for (const k of ['vel', 'fis', 'ref']) if (pc.at[k] != null) pc.at[k] = Math.max(30, pc.at[k] - ri(1, 3) - Math.max(0, p.age - 33)); }
  if (p.age >= 30) pc.pot = Math.max(calcOvr(pc), pc.pot - ri(1, 2));
  // empréstimo volta
  if (pc.loanFrom != null && pc.loanUntil <= G.year) { const from = G.clubs[pc.loanFrom]; p.club = from.id; pc.cid = from.id; pc.loanFrom = null; tl(G, '↩️', `Volta de empréstimo ao ${from.name}.`); pc.trust = 50; pc.starts = []; }
  // fim de contrato
  if (pc.con < G.year) { pc.free = true; msg(G, pc.agent.n, '🆓 Você está livre', 'Seu contrato acabou. Vou buscar clubes: as propostas aparecem na aba Mercado, sem custo de transferência.', { kind: 'pc' }); for (let i = 0; i < 3; i++) { const c = pick(G.clubs.filter((c) => c && c.league && !c.u20 && Math.abs(c.rep - (p.ovr + 5)) < 14)); if (c) addOffer(G, c.id, 'compra', 0, 'quer você de graça'); } }
  pc.renewAsked = false; pc.noRenew = false; newObjectives(G);
  if (p.age >= 40 || (p.age >= 37 && calcOvr(pc) < 62)) pc.mustRetire = true;
}
export function retire(G) { const pc = G.pc; pc.retired = G.year; tl(G, '👋', `Encerra a carreira aos ${me(G).age} anos.`); }
// vira técnico no mesmo mundo
export function toCoach(G) {
  const pc = G.pc, p = me(G); const rep = clamp(20 + pc.career.titles.length * 3 + pc.career.awards.length * 2 + Math.floor(pc.career.j / 40) + (pc.fame / 5), 20, 80);
  p.club = -2; p.ret = true; p.pc = false;
  G.me.name = pc.name; G.me.age = p.age; G.me.rep = Math.round(rep); G.me.retired = null; G.me.money += pc.money; G.me.exPlayer = { name: pc.name, j: pc.career.j, g: pc.career.g, titles: pc.career.titles.length };
  G.pcDone = pc; delete G.pc;
  msg(G, 'Imprensa', '🎙️ De craque a técnico', `${G.me.name} pendura as chuteiras e começa a carreira de técnico. Com o nome que fez em campo, as propostas não devem demorar.`);
}
