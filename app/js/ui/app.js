import { esc, money, POS_LINE, clamp } from '../util.js';
import { crest, face, ovrBadge, ICONS, FLAG, ovrColor, textOn } from './art.js';
import { saveGame } from '../store.js';
import { SEASON_WEEKS, playerValue } from '../engine/econ.js';
import { myClub, userFixNow, nextUserFix, playSlot, strength, lineupFor, repairLineup, answerPress, takeJob, setObjective } from '../engine/game.js';
import { standings, fixturesOf, koWinner } from '../engine/season.js';
import { FORMATIONS, MENT, PRESS, ratings, autoLineup, available, formOf, roleAt } from '../engine/match.js';

export const S = { G: null, tab: 'home', sub: { sq: 'elenco', jg: 'cal', mk: 'busca', base: 'elenco', tat: 'res' }, page: null, sel: null, comp: null, filt: { pos: '', min: '', age: '', league: '', free: false, q: '' }, sqView: 'main', sort: 'pos' };
export const H = {};
const app = document.getElementById('app');

// ---------- utilidades ----------
// 5.0: sem "toast" embaixo — avisos simples descem do topo; eventos importantes aparecem no centro
const BIG_RE = /contratad|assinou|assinad|bem-vindo|campe[aã]|t[ií]tulo|promovid|acesso|vendid|comprou|compra conclu|demitid|novo clube|fundad|sa[fF]\b|recorde|🏆|🎉|✅/i;
const BAD_RE = /^erro|não |nao |sem |falt|insuficiente|bloquead|negad|recus|precisa|cancelad|❌|⚠/i;
export function toast(t, ms = 2200, kind) {
  t = String(t ?? ''); kind ||= BIG_RE.test(t) ? 'big' : BAD_RE.test(t) ? 'bad' : 'ok';
  if (kind === 'big') return centerNote(t, Math.max(ms, 1900));
  document.querySelectorAll('.pbanner').forEach((x) => x.remove());
  const d = document.createElement('div'); d.className = 'pbanner ' + kind; d.innerHTML = `<span class="pb-ic">${kind === 'bad' ? '!' : '✓'}</span><span class="pb-t"></span>`; d.querySelector('.pb-t').textContent = t;
  d.onclick = () => d.classList.add('out'); document.body.appendChild(d);
  try { window.PSFX?.(kind === 'bad' ? 'bad' : 'pop'); } catch {}
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 320); }, ms);
}
const WARN_RE = /^(erro|não|nao|sem |falt|o apelido|o código|essa liga|esse clube|escreva|você não|você já|seu elenco|o elenco|elenco cheio|caixa insuf|alguém|toque de novo|nenhum|os anúncios|liga não|ninguém)/i;
export function centerNote(t, ms = 2000, kind) {
  document.querySelectorAll('.pcenter').forEach((x) => x.remove()); t = String(t ?? '');
  const bad = kind === 'bad' || (!kind && WARN_RE.test(t.replace(/^[^\p{L}\p{N}]+/u, '')));
  const d = document.createElement('div'); d.className = 'pcenter' + (bad ? ' bad' : ''); d.innerHTML = `<div class="pc-card"><div class="pc-ring"><span>${bad ? '!' : '✓'}</span></div><div class="pc-t"></div></div>`; d.querySelector('.pc-t').textContent = t.replace(/^[^\p{L}\p{N}]+/u, '');
  d.onclick = () => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }; document.body.appendChild(d);
  try { window.PSFX?.(bad ? 'bad' : 'ok'); } catch {}
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, bad ? Math.max(ms, 2400) : ms);
}
window.PBANNER = (t, k) => toast(t, 2200, k === 'ok' ? 'ok' : k);
const sheetStack = [];
export function openSheet(html, onClose) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<button class="sheet-x" data-a="cs">✕</button><div class="sheet">${html}</div>`; bg.classList.add('fresh'); setTimeout(() => bg.classList.remove('fresh'), 700);
  bg.addEventListener('click', (e) => { if (e.target === bg) closeSheet(); });
  document.body.appendChild(bg); sheetStack.push({ bg, onClose });
  return bg.querySelector('.sheet');
}
export function closeSheet(all) { do { const s = sheetStack.pop(); if (!s) break; const b = s.bg; b.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); b.classList.add('out'); setTimeout(() => b.remove(), 200); s.onClose && s.onClose(); } while (all); }
export function replaceSheet(html) { const s = sheetStack[sheetStack.length - 1]; if (!s) return openSheet(html); const el = s.bg.querySelector('.sheet'); el.innerHTML = html; return el; }
H.cs = () => closeSheet();
let saveT = null;
export function save(now) { clearTimeout(saveT); const go = () => { try { S.onSave?.(S.G); } catch {} return saveGame(S.G).catch((e) => console.warn('save', e)); }; if (now) return go(); saveT = setTimeout(go, 400); }

document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el) return; const fn = H[el.dataset.a]; if (fn) { e.preventDefault(); fn(el.dataset.v, el, e); } });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-ch]'); if (el && H[el.dataset.ch]) H[el.dataset.ch](el.value, el, e); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-in]'); if (el && H[el.dataset.in]) H[el.dataset.in](el.value, el, e); });

export const lineOf = (pos) => POS_LINE[pos];
export const posTag = (pos) => `<span class="pos ${POS_LINE[pos]}">${pos}</span>`;
export const clubOf = (p) => (p && p.club >= 0 ? S.G.clubs[p.club] : null);
export function clubTag(c, size = 22) { if (!c) return '<span class="mut">Sem clube</span>'; return `<span class="row" style="gap:6px;display:inline-flex" data-a="club" data-v="${c.id}">${crest(c, size)}<span class="ell">${esc(c.name)}</span></span>`; }
export function stars(rep) { const n = clamp(Math.round(rep / 20), 1, 5); return '<span class="gold">' + '★'.repeat(n) + '</span><span class="dim">' + '★'.repeat(5 - n) + '</span>'; }
// estrelas estilo EA FC (meia estrela): v de 0.5 a 5
export function starsH(v, cls = '') { v = Math.max(0.5, Math.min(5, Math.round(v * 2) / 2)); return `<span class="srt ${cls}" title="${String(v).replace('.', ',')} estrelas"><i>★★★★★</i><b style="width:${v * 20}%">★★★★★</b></span>`; }
export function clubStars(rep) { return Math.max(0.5, Math.min(5, Math.round(((rep - 18) / 15) * 2) / 2)); }
export function compName(id) { return S.G.comps[id]?.short || id; }
export function wk(w) { return dateStr(w); }
export function shortName(n) { const s = n.split(' '); return s.length > 1 && n.length > 12 ? s[s.length - 1] : n; }
export function potRange(p, mine) { if (mine || S.G.me.job?.cid === p.club || S.G._pfScout === S.G.year) return p.pot; const lo = Math.max(p.ovr, p.pot - 4), hi = Math.min(95, p.pot + 3); return lo === hi ? lo : `${lo}–${hi}`; }
export const delta = (p) => { const d = p.ovr - (p.s0 ?? p.ovr); return d > 0 ? `<span class="dl up">▲${d}</span>` : d < 0 ? `<span class="dl dn">▼${-d}</span>` : '<span class="dl">–</span>'; };
export const potStars = (p) => { const n = clamp(Math.round((p.pot - 45) / 10), 1, 5); return `<span class="gold xs">${'★'.repeat(n)}</span>`; };

export function playerRow(p, o = {}) {
  if (!p) return '';
  const c = clubOf(p);
  const flags = [p.inj > 0 ? `<span class="pill r">🩹${p.inj}</span>` : '', p.sus > 0 ? '<span class="pill r">🟥</span>' : '', o.mine && p.con <= S.G.year ? '<span class="pill y">📄</span>' : '', p.lst ? '<span class="pill y">À venda</span>' : ''].join('');
  const sub = o.club ? `${c ? esc(c.short) + ' · ' : 'Livre · '}${p.age} anos · ${money(playerValue(p))}` : `${p.age} anos · ${FLAG[p.nat] || ''} ${o.mine ? `· ⚡${Math.round(p.fit)}` : ''}`;
  return `<div class="li tap" data-a="player" data-v="${p.id}">${face(p, 34, c)}<div class="grow"><div class="row" style="gap:6px"><span class="b ell">${esc(p.n)}</span>${flags}</div><div class="xs mut">${sub}</div></div>${posTag(p.pos)}${ovrBadge(p.ovr)}${o.extra || ''}</div>`;
}

// ---------- estrutura ----------
const NAV = [['home', 'Início', 'home'], ['sq', 'Elenco', 'squad'], ['tat', 'Tática', 'tact'], ['base', 'Base', 'base'], ['jg', 'Jogos', 'cal'], ['mk', 'Mercado', 'mkt'], ['clube', 'Clube', 'club'], ['carreira', 'Carreira', 'career'], ['nat', 'Seleção', 'flag'], ['neg', 'Negócios', 'biz'], ['mundo', 'Mundo', 'world'], ['more', 'Mais', 'more']];
export const PAGES = {}; export const PAGES_T = {}; export const PAGES_BACK = {};
export function render() {
  const G = S.G; if (!G) return;
  if (G.pc && PAGES.__pc) return PAGES.__pc();
  const c = myClub(G);
  const unread = G.inbox.filter((m) => !m.read).length;
  const title = c ? (G.me.job.youth ? `${c.name} Sub-20` : c.name) : 'Sem clube';
  let body = '';
  try {
    if (S.page) body = PAGES[S.page]?.() ?? '';
    else body = (VIEWS[S.tab] || VIEWS.home)();
  } catch (e) { console.error(e); body = `<div class="card bad">Erro: ${esc(e.message)}</div>`; }
  if (!S.page && (S.tab || 'home') === 'home' && c && window.CENTRAL) { try { app.innerHTML = window.CENTRAL(G); app.dataset.view = 'central'; app.classList.add('fcx'); fitCentral(); S.afterRender?.(); window.PCAREER?.(G); return; } catch (e) { console.error(e); } }
  const now = userFixNow(G);
  const sc = app.querySelector('main')?.scrollTop || 0; const vk = (S.page || S.tab) + ':' + (S.page ? '' : S.sub[S.tab] || ''); const same = app.dataset.view === vk;
  app.style.setProperty('--cc1', c?.c1 || '#2fe08a'); app.style.setProperty('--cc2', c?.c2 || '#0b4d2c'); app.classList.add('fcx');
  if (c && window.CENTRAL) { try { app.innerHTML = `<div class="cv-bg"></div><div class="right cvright"><div class="cvh"><div class="cv cvtop">${cvTop(G, S.tab)}</div></div><main class="${same ? '' : 'enter'}">${body}</main></div>`; app.dataset.view = vk; fitCentral(); if (same) app.querySelector('main').scrollTop = sc; try { S.afterRender?.(); } catch (e) { console.warn(e); } try { window.PCAREER?.(G); } catch {} return; } catch (e) { console.error(e); } }
  app.innerHTML = `<nav class="rail"><div class="rail-top">${c ? crest(c, 30) : '<b>P</b>'}</div>${NAV.filter(([k]) => k !== 'nat' || S.G.me.nat).map(([k, l, ic]) => `<button class="${S.tab === k && !S.page ? 'on' : ''}" data-a="tab" data-v="${k}">${ICONS[ic]}<span>${l}</span>${k === 'more' && unread ? `<span class="badge">${unread}</span>` : ''}</button>`).join('')}</nav>
  <div class="right"><header class="top">${S.page ? `<button class="btn sm" data-a="back">‹ Voltar</button>` : c ? crest(c, 32) : '<span class="logo" style="font-size:20px">P<span>.</span></span>'}
    <div class="grow"><div class="t1 ell">${esc(S.page ? (PAGES_T[S.page] || '') : title)}</div><div class="t2">${dateStr(Math.min(G.week, SEASON_WEEKS - 1), true)} de ${G.year} ${G.me.job && !G.me.job.youth ? (inWindow(G) ? '<span class="mk-pill open">Mercado aberto</span>' : '<span class="mk-pill">Mercado fechado</span>') : `· sem. ${Math.min(G.week, SEASON_WEEKS - 1) + 1}/${SEASON_WEEKS}`}${c && G.me.obj ? ` · 🎯 ${esc(G.me.obj.text)}` : ''}</div></div>
    <button class="icon-btn" data-a="search" title="Buscar">🔎</button><button class="icon-btn" data-a="go" data-v="inbox">📩${unread ? `<span class="badge">${unread}</span>` : ''}</button>
    ${window.PTOPON ? window.PTOPON() : ''}${window.PPF ? window.PPFCHIP() : ''}<span class="money-pill dual" data-a="moneyinfo">${c && G.me.job && !G.me.job.youth ? `<span title="Caixa do clube"><i>🏟️</i>${money(c.money)}</span>` : ''}<span title="Seu dinheiro pessoal"><i>👤</i>${money(G.me.money)}</span></span>
    <button class="btn sim-hd" data-a="simper" title="Simular período">⏩</button><button class="btn pri cont" data-a="continue">${now ? '▶ Jogo' : 'Continuar'} ›</button></header>
  <main class="${same ? '' : 'enter'}">${body}</main></div>`;
  app.dataset.view = vk;
  if (same) app.querySelector('main').scrollTop = sc;
  try { S.afterRender?.(); } catch (e) { console.warn(e); }
  try { window.PCAREER?.(G); } catch {}
}
H.moneyinfo = () => {
  const G = S.G, c = myClub(G); const fr = G.me.freeze && G.me.freeze >= G.t; const ffp = G.uv?.regs?.ffp && c && c.money < 0;
  openSheet(`<h2>💰 Seu dinheiro x dinheiro do clube</h2>
  <div class="mi-grid"><div class="mi-card"><i>👤</i><small>Seu dinheiro pessoal</small><b>${money(G.me.money)}</b><p>Salário de técnico, dividendos e investimentos. Serve para <b>empresas, investimentos, comprar SAF e fundar clube</b>.</p><button class="btn sm" data-a="go" data-v="financas">Ver patrimônio</button></div>
  ${c ? `<div class="mi-card"><i>🏟️</i><small>Caixa do ${esc(c.name)}</small><b class="${c.money < 0 ? 'bad' : ''}">${money(c.money)}</b><p>Dinheiro do clube. É com ele que o clube <b>contrata jogadores, paga salários e faz obras</b>. O técnico não pode usar o próprio dinheiro aqui — só o dono do clube pode fazer aporte.</p><button class="btn sm" data-a="tab" data-v="clube">Finanças do clube</button></div>` : ''}</div>
  ${fr ? `<div class="mi-alert">🧊 <b>Contratações congeladas</b> pela diretoria por mais ${G.me.freeze - G.t + 1} semana(s). Libera sozinho; até lá só jogadores sem custo (livres).</div>` : ''}
  ${ffp ? `<div class="mi-alert">⚖️ <b>Fair play financeiro:</b> com o caixa negativo o clube não pode pagar transferências. Venda jogadores ou aguarde receitas.</div>` : ''}
  <p class="xs mut">Empresas usam o caixa de cada empresa: se faltar, o jogo oferece colocar dinheiro seu na hora.</p>`);
};
H.tab = (v) => { try { window.LumbraAnalytics?.event('tela', { aba: v }); } catch {} S.tab = v; S.page = null; S.sel = null; app.dataset.view = ''; render(); };
H.go = (v) => { try { window.LumbraAnalytics?.event('tela', { pagina: v }); } catch {} S.page = v; app.dataset.view = ''; render(); };
H.back = () => { S.page = PAGES_BACK[S.page] || null; render(); };
H.sub = (v) => { const [k, s] = v.split(':'); S.sub[k] = s; S.sel = null; render(); };
const seg = (k, items) => `<div class="seg">${items.map(([v, l]) => `<button class="${S.sub[k] === v ? 'on' : ''}" data-a="sub" data-v="${k}:${v}">${l}</button>`).join('')}</div>`;

// ---------- INÍCIO ----------
export function fixLine(f, cid) {
  const G = S.G; const home = f.h === cid; const opp = G.clubs[home ? f.a : f.h];
  let res = '';
  if (f.hg != null) {
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    const r = gf > ga ? 'V' : gf < ga ? 'D' : f.pen ? ((home ? f.pen[0] > f.pen[1] : f.pen[1] > f.pen[0]) ? 'V' : 'D') : 'E';
    res = `<span class="pill ${r === 'V' ? 'g' : r === 'D' ? 'r' : ''}">${f.hg}–${f.ag}${f.pen ? ` (${f.pen[0]}–${f.pen[1]}p)` : ''}</span>`;
  }
  return `<div class="li tap" data-a="fix" data-v="${f.i}"><span class="xs mut" style="width:46px">${dateStr(f.w, false, f.s ? 3 : 0)}</span>${crest(opp, 24)}<div class="grow"><div class="b ell">${home ? '' : '@ '}${esc(opp.name)}</div><div class="xs mut">${compName(f.c)} · ${fixPhase(f)}</div></div>${res || `<span class="pill">${home ? 'Casa' : 'Fora'}</span>`}</div>`;
}
function miniTable(comp, cid) {
  const G = S.G; const gi = Math.max(0, comp.groups.findIndex((g) => g.includes(cid)));
  const tab = standings(G, comp, gi); const me = tab.indexOf(cid);
  const from = clamp(me - 3, 0, Math.max(0, tab.length - 8));
  return `<table class="tb"><tr><th>#</th><th class="l">Clube</th><th>J</th><th>SG</th><th>P</th></tr>${tab.slice(from, from + 8).map((id, k) => { const r = comp.table[id], cl = G.clubs[id]; return `<tr class="${id === cid ? 'me' : ''}" data-a="club" data-v="${id}"><td>${from + k + 1}</td><td class="l"><span class="row" style="gap:6px">${crest(cl, 18)}<span class="ell" style="max-width:120px">${esc(cl.name)}</span></span></td><td>${r.p}</td><td>${r.gf - r.ga}</td><td class="b">${r.pts}</td></tr>`; }).join('')}</table>`;
}
const VIEWS = {};
function hubBanner(G, c) {
  const me = G.me, youth = me.job.youth; const compId = youth ? 'U20' : c.league; const comp = G.comps[compId];
  let pos = '', form = '', pts = '';
  if (comp && comp.table && comp.table[c.id]) { const gi = Math.max(0, comp.groups.findIndex((g) => g.includes(c.id))); const tab = standings(G, comp, gi); pos = tab.indexOf(c.id) + 1; const r = comp.table[c.id]; form = r.form || ''; pts = r.pts; }
  const sq = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 : !p.u20)); const avg = Math.round(sq.reduce((s, p) => s + p.ovr, 0) / (sq.length || 1));
  const best = sq.slice().sort((a, b) => b.ovr - a.ovr)[0];
  const stat = (l, v, cls = '') => `<div class="hb-st ${cls}"><small>${l}</small><b>${v}</b></div>`;
  return `<div class="hub-banner"><div class="hb-name">${esc(c.short || c.name)}</div><div class="hb-crest">${crest(c, 64)}</div>
  <div class="hb-main"><small>${esc(comp?.short || comp?.name || '')} · ${G.year}</small><b>${esc(youth ? c.name + ' Sub-20' : c.name)}</b>
  <div class="hb-form">${form ? form.split('').slice(-5).map((x) => `<i class="${x}">${x}</i>`).join('') : '<span class="xs mut">Sem jogos ainda</span>'}</div></div>
  <div class="hb-stats">${stat('Posição', pos ? pos + 'º' : '–', 'hl')}${stat('Pontos', pts === '' ? '–' : pts)}${stat('Média', avg)}${stat('Estrela', best ? `<span class="ell">${esc(shortName(best.n))}</span> <em>${best.ovr}</em>` : '–', 'wide')}${!youth ? stat('Diretoria', Math.round(c.board.conf) + '%') : stat('Reputação', Math.round(me.rep))}</div></div>`;
}
VIEWS.homeOld = () => {
  const G = S.G, me = G.me, c = myClub(G);
  let col1 = '', col2 = '', col3 = '';
  if (!c) {
    col1 = `<div class="card hero-card"><h3>Situação</h3><div class="xb" style="font-size:18px">Você está sem clube</div><p class="mut sm">Candidate-se a vagas na Carreira ou espere propostas. O tempo passa a cada "Continuar".</p><button class="btn blk" data-a="tab" data-v="carreira">Ver vagas abertas</button></div>`;
  } else {
    const nf = nextUserFix(G);
    if (nf) {
      const hc = G.clubs[nf.h], ac = G.clubs[nf.a]; const now = nf.w === G.week && nf.s === G.slot;
      col1 += `<div class="card hero-card" style="--c1:${hc.c1};--c2:${ac.c1}"><h3><span>Próximo jogo · ${esc(compName(nf.c))} · ${esc(fixPhase(nf))}</span><span class="pill ${now ? 'g' : ''}">${now ? 'Hoje' : wk(nf.w)}</span></h3>
      <div class="match-hero"><div data-a="club" data-v="${hc.id}">${crest(hc, 54)}<div class="nm">${esc(hc.name)}</div><div class="xs mut">${Math.round(strength(G, hc.id, me.job.youth))} força</div></div><div class="vs">VS</div><div data-a="club" data-v="${ac.id}">${crest(ac, 54)}<div class="nm">${esc(ac.name)}</div><div class="xs mut">${Math.round(strength(G, ac.id, me.job.youth))} força</div></div></div>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn pri grow" data-a="continue">${now ? '▶ Ir para o jogo' : 'Continuar ›'}</button><button class="btn" data-a="simper">⏩ Simular período</button></div></div>`;
    }
    col1 += `${window.PONHOME ? window.PONHOME() : ''}<div class="vid-slot">${window.PVIDCARD ? window.PVIDCARD() : ''}</div>`;
    if (!me.job.youth) col1 += `<div class="card"><div class="row sm"><span class="grow mut">Confiança da diretoria</span><b>${Math.round(c.board.conf)}%</b></div><div class="bar"><i style="width:${c.board.conf}%;background:${c.board.conf < 30 ? 'var(--red)' : c.board.conf < 55 ? 'var(--gold)' : 'var(--ac)'}"></i></div><div class="xs mut" style="margin-top:6px">🎯 ${esc(me.obj?.text || '')}</div></div>`;
    else col1 += `<div class="card"><div class="row sm"><span class="grow mut">Sua reputação</span><b>${Math.round(me.rep)}/100</b></div><div class="bar"><i style="width:${me.rep}%;background:linear-gradient(90deg,var(--ac2),var(--gold))"></i></div><div class="xs mut" style="margin-top:6px">Técnico do sub-20: vença e revele talentos para ser notado.</div></div>`;
    // 5.1: a tabela acompanha o campeonato do próximo jogo (estadual, copa, continental…)
    const nfc = nf ? G.comps[nf.c] : null; let compId = me.job.youth ? 'U20' : c.league;
    if (nfc && nfc.table?.[c.id] && nf.ko < 0) compId = nf.c;
    const comp = G.comps[compId];
    if (nfc && nf.ko >= 0 && nfc.ko?.[nf.ko]) { const ties = nfc.ko[nf.ko].map((i) => G.fix[i]).filter(Boolean).filter((x, k, a) => a.findIndex((y) => (y.h === x.h && y.a === x.a) || (y.h === x.a && y.a === x.h)) === k).slice(0, 8);
      col2 += `<div class="card"><h3><span>${esc(nfc.short || nfc.name)} · ${esc(fixPhase(nf))}</span></h3><div class="list">${ties.map((x) => `<div class="li xs ${x.h === c.id || x.a === c.id ? 'sel' : ''}">${crest(G.clubs[x.h], 16)}<span class="grow ell">${esc(G.clubs[x.h].short || G.clubs[x.h].name)}</span><b>${x.hg != null ? `${x.hg}–${x.ag}` : '×'}</b><span class="grow ell" style="text-align:right">${esc(G.clubs[x.a].short || G.clubs[x.a].name)}</span>${crest(G.clubs[x.a], 16)}</div>`).join('')}</div></div>`; }
    else if (comp && comp.table[c.id]) col2 += `<div class="card"><h3><span>${esc(comp.short)}</span><span class="form">${comp.table[c.id].form.split('').map((x) => `<i class="${x}"></i>`).join('')}</span></h3>${miniTable(comp, c.id)}</div>`;
    const last = fixturesOf(G, c.id).filter((f) => f.hg != null && (me.job.youth ? f.c === 'U20' : G.comps[f.c]?.kind !== 'youth')).slice(-3).reverse();
    if (last.length) col2 += `<div class="card"><h3>Últimos resultados</h3><div class="list">${last.map((f) => fixLine(f, c.id)).join('')}</div></div>`;
  }
  if (c) {
    const recent = {}; for (const e of (me.dev || [])) { if (G.t - e.t > 10) break; recent[e.pid] = (recent[e.pid] || 0) + 1; }
    const ups = Object.entries(recent).map(([id, n]) => [G.players[id], n]).filter(([p]) => p && p.club === c.id).sort((a, b) => b[1] - a[1]).slice(0, 5);
    col1 += `<div class="card"><h3><span>📈 Evolução recente</span><span class="xs mut">últimas 10 sem.</span></h3>${ups.length ? `<div class="list">${ups.map(([p, n]) => `<div class="li tap" data-a="player" data-v="${p.id}">${face(p, 24, c)}<span class="grow b ell">${esc(p.n)}</span>${posTag(p.pos)}<span class="dl up">▲${n}</span>${ovrBadge(p.ovr)}</div>`).join('')}</div>` : '<div class="xs mut">Ninguém evoluiu ainda. Treino técnico e minutos em campo aceleram.</div>'}</div>`;
  }
  const decs = G.inbox.filter((m) => m.kind === 'dec' && !m.done && !m.expired);
  if (decs.length) col3 = `<div class="card dec-card"><h3><span>⚡ Decisões pendentes</span><span class="badge">${decs.length}</span></h3><div class="list">${decs.slice(0, 4).map((m) => `<div class="li tap" data-a="msg" data-v="${m.id}"><div class="grow"><div class="b ell">${esc(m.title)}</div><div class="xs mut">${esc(m.from)} · responda até ${wk(m.exp)}</div></div>›</div>`).join('')}</div></div>` + col3;
  if (c) col2 += `<div class="card"><h3>Clima no clube</h3>${[['Torcida', c.fans ?? 50], ['Entrosamento', c.chem ?? 60], ['Pressão da imprensa', me.pp ?? 20]].map(([l, v], i) => `<div style="margin-bottom:5px"><div class="row xs"><span class="grow mut">${l}</span><b>${Math.round(v)}</b></div><div class="bar"><i style="width:${v}%;background:${i === 2 ? (v > 65 ? 'var(--red)' : 'var(--org)') : v < 35 ? 'var(--red)' : v < 55 ? 'var(--gold)' : 'var(--ac)'}"></i></div></div>`).join('')}</div>`;
  const unread = G.inbox.filter((m) => !m.read && m.kind !== 'dec');
  if (unread.length) col3 += `<div class="card"><h3><span>Caixa de entrada</span><span class="badge">${unread.length}</span></h3><div class="list">${unread.slice(0, 4).map((m) => `<div class="li tap" data-a="msg" data-v="${m.id}"><div class="grow"><div class="b ell">${esc(m.title)}</div><div class="xs mut">${esc(m.from)}</div></div>›</div>`).join('')}</div></div>`;
  col3 += `<div class="card"><h3><span>Notícias</span><span class="sm" data-a="newsgo">ver jornal ›</span></h3><div>${S.newsHome ? S.newsHome(G) : ''}</div></div>`;
  if (me.nat) { const nf = nextNatFix(G); const T = G.nat.teams[me.nat.code]; const tm = (k) => G.nat.teams[k]; col1 += `<div class="card" data-a="tab" data-v="nat"><h3><span>${T.flag} Seleção ${esc(T.name)}</span><span class="pill">Federação ${Math.round(T.conf)}%</span></h3>${nf ? `<div class="row" style="justify-content:center;gap:10px"><span style="font-size:26px">${tm(nf.h).flag}</span><b>${esc(tm(nf.h).name)} x ${esc(tm(nf.a).name)}</b><span style="font-size:26px">${tm(nf.a).flag}</span></div><div class="xs mut" style="text-align:center">${wk(nf.w)}${nf.w === G.week && G.slot === 0 ? ' · HOJE' : ''}</div>` : '<div class="xs mut">Sem jogos marcados.</div>'}</div>`; }
  col1 = `<div id="homex"></div>` + col1;
  return `${c ? hubBanner(G, c) : ''}<div class="dash"><div>${col1}</div><div>${col2 || col3}</div>${col2 ? `<div>${col3}</div>` : ''}</div>`;
};

// 7.0: central da carreira (painel fluido)
VIEWS.home = () => {
  const G = S.G, me = G.me, c = myClub(G);
  if (!c) return VIEWS.homeOld();
  const youth = me.job.youth; const nf = nextUserFix(G);
  const sq = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 : !p.u20));
  const avgAge = sq.length ? (sq.reduce((s2, p) => s2 + p.age, 0) / sq.length).toFixed(1).replace('.', ',') : '–'; const u21 = sq.filter((p) => p.age <= 21).length;
  const avgOvr = Math.round(sq.reduce((s2, p) => s2 + p.ovr, 0) / (sq.length || 1));
  const best = sq.slice().sort((x, y) => (y.st?.ns || 0) / Math.max(1, y.st?.j || 0) * Math.min(1, (y.st?.j || 0) / 5) + y.ovr / 30 - ((x.st?.ns || 0) / Math.max(1, x.st?.j || 0) * Math.min(1, (x.st?.j || 0) / 5) + x.ovr / 30))[0];
  const kit = (() => { try { return window.KITOF ? window.KITOF(c) : null; } catch { return null; } })();
  const W = (() => { try { return window.WININFO ? window.WININFO(G) : null; } catch { return null; } })();
  const offers = G.inbox.filter((m) => (m.kind === 'offer' || m.kind === 'dec') && !m.done && !m.expired).length;
  // notícias
  const NC = S.newsCards ? S.newsCards(G, 3) : [];
  const newsH = NC.length ? NC.map((n, i) => `<div class="cx-news ${i === 2 ? 'hl' : ''}" data-a="newsgo" style="--k:${n.col};--d:${i * 0.07}s">${n.art}<div class="cx-nt"><span class="cx-kick">${esc(n.kick)}</span><b>${esc(n.txt)}</b><small>${wk(n.w)} ${n.y}</small></div></div>`).join('') : '<div class="xs mut">Sem notícias ainda. Jogue algumas rodadas!</div>';
  // próximos jogos
  const nexts = fixturesOf(G, c.id).filter((f) => f.hg == null && (youth ? f.c === 'U20' : G.comps[f.c]?.kind !== 'youth')).slice(0, 3);
  const nowF = userFixNow(G);
  const nxH = nexts.map((f) => { const o = G.clubs[f.h === c.id ? f.a : f.h]; const isNow = nowF && nowF.i === f.i; return `<div class="cx-fx ${isNow ? 'now' : ''}" data-a="${isNow ? 'continue' : 'club'}" data-v="${isNow ? '' : o.id}"><span class="cx-ha">${f.h === c.id ? 'C' : 'F'}</span>${crest(o, 28)}<div class="grow"><b>${esc(o.name)}</b><small>${esc(compName(f.c))} · ${esc(fixPhase(f))}</small></div><div class="cx-when"><b>${isNow ? 'HOJE' : wk(f.w)}</b><small>força ${Math.round(strength(G, o.id, youth))}</small></div></div>`; }).join('') || '<div class="xs mut">Sem jogos marcados.</div>';
  // situação
  const mor = Math.round(sq.reduce((s2, p) => s2 + (p.mor ?? 60), 0) / (sq.length || 1)); const fit = Math.round(sq.reduce((s2, p) => s2 + (p.fit ?? 100), 0) / (sq.length || 1));
  const wwk = window.WAGES ? window.WAGES(G, c.id) : 1e5; const finV = clamp(Math.round(50 + (c.money || 0) / Math.max(1e6, wwk * 30) * 20), 3, 99);
  const bars = [['<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/></svg>', 'Moral do elenco', mor, '#2fe08a'], ['💰', 'Finanças', finV, '#f4c542'], ['💪', 'Condição física', fit, '#4cc9f0'], ...(!youth ? [['🏛️', 'Confiança da diretoria', Math.round(c.board.conf), '#ff5a6a']] : [['⭐', 'Sua reputação', Math.round(me.rep), '#b36bff']])];
  const sitH = bars.map(([ic, l, v, col], i) => `<div class="cx-bar" style="--c:${col};--d:${i * 0.08}s"><span class="cx-bi">${ic}</span><div class="grow"><small>${l}</small><i><b style="width:${v}%"></b></i></div><em>${v}</em></div>`).join('');
  // classificação
  const nfc = nf ? G.comps[nf.c] : null; let compId = youth ? 'U20' : c.league; if (nfc && nfc.table?.[c.id] && nf.ko < 0) compId = nf.c; const comp = G.comps[compId];
  let tbH = ''; if (comp && comp.table?.[c.id]) { const gi = Math.max(0, (comp.groups || []).findIndex((g) => g.includes(c.id))); const tab = standings(G, comp, gi); const me2 = tab.indexOf(c.id); const from = clamp(me2 - 4, 0, Math.max(0, tab.length - 9)); const rows = tab.slice(from, from + 9); const up = comp.up || (comp.tier > 1 ? 4 : 0), dn = comp.down || 4;
    tbH = `<table class="cx-tb"><tr><th>#</th><th class="l">Clube</th><th>J</th><th>SG</th><th>P</th></tr>${rows.map((id) => { const r = comp.table[id]; const pos = tab.indexOf(id) + 1; const z = pos <= (comp.tier === 1 ? 4 : up) ? 'z1' : pos > tab.length - dn ? 'z3' : comp.tier !== 1 && pos <= 6 && comp.po ? 'z2' : ''; return `<tr class="${id === c.id ? 'me' : ''} ${z}" data-a="club" data-v="${id}"><td>${pos}</td><td class="l"><span class="row" style="gap:5px">${crest(G.clubs[id], 15)}<span class="ell">${esc(G.clubs[id].short || G.clubs[id].name)}</span></span></td><td>${r.p}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td class="b">${r.pts}</td></tr>`; }).join('')}</table>`; }
  // agenda (mês atual)
  const D0 = window.DATEOFWEEK ? window.DATEOFWEEK(G.week) : { d: 1, m: 0 }; const mes = D0.m; const mdays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes];
  const marks = {}; for (const f of fixturesOf(G, c.id)) { const d = window.DATEOFWEEK ? window.DATEOFWEEK(f.w, (f.s || 0) * 3) : null; if (d && d.m === mes) marks[d.d] = f.h === c.id ? 'h' : 'a'; }
  const first = new Date(G.year, mes, 1).getDay(); let cal = ''; for (let i = 0; i < first; i++) cal += '<i></i>'; for (let d = 1; d <= mdays; d++) cal += `<i class="${marks[d] || ''} ${d === D0.d ? 'td' : ''}">${d}</i>`;
  const MESN = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'][mes];
  const decs = G.inbox.filter((m) => m.kind === 'dec' && !m.done && !m.expired);
  const fm = (comp?.table?.[c.id]?.form || '').slice(-5).split('').filter(Boolean);
  const shirt = (p) => { const k = kit || { f: c.c1, f2: c.c2, p: 0 }; const pat = k.p === 1 ? [1, 3, 5].map((i) => `<rect x="${i * 17}" width="17" height="120" fill="${k.f2}"/>`).join('') : k.p === 2 ? [1, 3, 5, 7].map((i) => `<rect y="${i * 14}" width="120" height="14" fill="${k.f2}"/>`).join('') : k.p === 4 ? `<rect x="60" width="60" height="120" fill="${k.f2}"/>` : ''; const P = 'M40 6 Q60 18 80 6 L98 11 Q108 15 116 32 L102 44 L94 38 L95 104 Q60 110 25 104 L26 38 L18 44 L4 32 Q12 15 22 11 Z'; const tc = (textOn ? textOn(k.f) : '#fff'); return `<svg viewBox="0 0 120 114" class="cx-shirt"><defs><clipPath id="cxs"><path d="${P}"/></clipPath></defs><g clip-path="url(#cxs)"><rect width="120" height="120" fill="${k.f}"/>${pat}<rect width="120" height="120" fill="url(#cxg)"/></g><linearGradient id="cxg" x1="0" x2="1"><stop offset="0" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-opacity=".25"/></linearGradient><path d="${P}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.4"/><text x="60" y="80" text-anchor="middle" font-weight="900" font-size="38" font-style="italic" fill="${tc}" stroke="#000" stroke-width="1">${(p.num || (sq.indexOf(p) % 23) + 1)}</text></svg>`; };
  return `<div class="cx">
  ${decs.length ? `<div class="cx-dec" data-a="msg" data-v="${decs[0].id}"><span>⚡</span><b>${decs.length} decisão(ões) pendente(s)</b><small>${esc(decs[0].title)} · responda até ${wk(decs[0].exp)}</small><em>Responder ›</em></div>` : ''}
  <div class="cx-grid">
   <div class="cx-col">
    <div class="cx-card cx-mk" data-a="tab" data-v="mk"><div class="cx-mki">⇄</div><div class="grow"><b class="cx-h">Mercado</b>${W ? `<span class="cx-pill ${W.open ? 'on' : ''}">${W.open ? `ABERTA · ${W.left + 1} SEM.` : `ABRE EM ${W.next}`}</span>` : ''}<small>${offers ? `<b>${offers} proposta(s)</b> esperando resposta` : 'Acompanhe as negociações'}</small></div></div>
    <div class="cx-two"><div class="cx-card cx-mini" data-a="tab" data-v="sq"><small>IDADE MÉDIA</small><b>${avgAge}<em>anos</em></b><span>${u21} com até 21</span></div><div class="cx-card cx-mini" data-a="tab" data-v="sq"><small>ELENCO</small><b>${sq.length}<em>jog.</em></b><span>Overall médio ${avgOvr}</span></div></div>
    ${best ? `<div class="cx-card cx-star" data-a="player" data-v="${best.id}" style="--c1:${c.c1};--c2:${c.c2}">${shirt(best)}<div class="cx-ovr"><small>OVR</small><b>${best.ovr}</b></div><div class="cx-who"><small>★ DESTAQUE DO ELENCO</small><b>${FLAG[best.nat] || ''}<span class="ell">${esc(shortName(best.n).toUpperCase())}</span></b><span>${POS_NAME_SHORT[best.pos] || best.pos} · ${best.age} anos${best.st?.g ? ` · ${best.st.g} gols` : ''}</span></div></div>` : ''}
    <div class="cx-card cx-cal"><div class="cx-hd"><b class="cx-h">Agenda · ${MESN.toLowerCase()}</b><a data-a="tab" data-v="jg">Ver tudo ›</a></div><div class="cx-cg">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<u>${x}</u>`).join('')}${cal}</div><div class="cx-leg"><i class="h"></i>Casa<i class="a"></i>Fora</div></div>
   </div>
   <div class="cx-col cx-mid">
    <div class="cx-card"><div class="cx-hd"><b class="cx-h">Notícias</b><a data-a="newsgo">Abrir jornal ›</a></div><div class="cx-nrow">${newsH}</div></div>
    <div class="cx-two">
     <div class="cx-card"><div class="cx-hd"><b class="cx-h">Próximas partidas</b><a data-a="tab" data-v="jg">Calendário ›</a></div>${nxH}<button class="cx-btn" data-a="continue">${nowF ? '▶ Ir para o jogo' : 'Continuar ›'}</button><button class="cx-btn gh" data-a="simper">⏩ Simular período</button></div>
     <div class="cx-card cx-fin" data-a="tab" data-v="clube"><div class="cx-hd"><b class="cx-h">Finanças</b><a>Balanço ›</a></div><small>Saldo do clube</small><b class="cx-big ${c.money < 0 ? 'neg' : ''}">${money(c.money)}</b>
      <div class="cx-fl"><span>👥 Folha semanal</span><b>${money(window.WAGES ? window.WAGES(G, c.id) : 0)}</b></div><div class="cx-fl"><span>📊 Teto da folha</span><b>${money(window.WAGEB ? window.WAGEB(G, c) : 0)}</b></div><div class="cx-fl"><span>👤 Seu dinheiro</span><b>${money(me.money)}</b></div></div>
    </div>
   </div>
   <div class="cx-col">
    <div class="cx-card"><div class="cx-hd"><b class="cx-h">Situação do clube</b></div>${sitH}
     <div class="cx-meta"><small>META DA TEMPORADA</small><b>${esc(me.obj?.text || (youth ? 'Revelar talentos' : '—'))}</b></div><div class="cx-form"><span>Forma atual</span>${fm.length ? fm.map((x) => `<i class="f${x}">${x}</i>`).join('') : '<em>—</em>'}</div></div>
    ${tbH ? `<div class="cx-card"><div class="cx-hd"><b class="cx-h">${esc(comp.short || comp.name)}</b><a data-a="tab" data-v="jg">Tabela ›</a></div>${tbH}</div>` : ''}
   </div>
  </div>
  <div class="cx-extra">${window.PONHOME ? window.PONHOME() : ''}<div class="vid-slot">${window.PVIDCARD ? window.PVIDCARD() : ''}</div><div id="homex"></div></div>
  </div>`;
};
const POS_NAME_SHORT = { GOL: 'Goleiro', LD: 'Lateral', LE: 'Lateral', ZAG: 'Zagueiro', VOL: 'Volante', MC: 'Meia', MEI: 'Meia', PE: 'Ponta', PD: 'Ponta', ATA: 'Atacante' };

// ---------- ELENCO (tabela estilo FM) ----------
export function mySide() {
  const G = S.G, c = myClub(G); const youth = G.me.job?.youth;
  const tact = youth ? (G.me.u20tact ||= { ...c.tact }) : c.tact;
  return { G, c, youth, tact };
}
export function myLineup() {
  const { G, c, youth, tact } = mySide();
  let st = youth ? G.me.u20lineup : (c.lineup || c.luKeep);
  if (!st || !st.xi || st.xi.length !== formOf(tact).length) st = st && st.xi ? repairLineup(G, { ...c, tact }, st, youth, true) : autoLineup(G, { ...c, tact }, youth);
  else if (st.xi.concat(st.bench || []).some((id) => { const p = G.players[id]; return !p || p.club !== c.id || (youth && (!p.u20 || p.u17)); })) {
    // só quem saiu do clube (vendido, emprestado, promovido) é trocado; lesionados continuam na sua escalação
    const r = repairLineup(G, { ...c, tact }, st, youth, true); st = { xi: r.xi, bench: r.bench };
  }
  st = { xi: st.xi, bench: st.bench || [] };
  if (youth) G.me.u20lineup = st; else { c.lineup = st; c.luKeep = st; }
  return st;
}
const POS_ORDER = ['GOL', 'LD', 'ZAG', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];
export function squadTable(ps, o = {}) {
  const G = S.G; const sort = S.sort;
  const key = { pos: (p) => POS_ORDER.indexOf(p.pos) * 100 - p.ovr, ovr: (p) => -p.ovr, pot: (p) => -p.pot, age: (p) => p.age, val: (p) => -playerValue(p), fit: (p) => p.fit, con: (p) => p.con, n: (p) => p.n, evo: (p) => -(p.ovr - (p.s0 ?? p.ovr)) };
  const arr = ps.slice().sort((a, b) => { const A = key[sort](a), B = key[sort](b); return A < B ? -1 : A > B ? 1 : 0; });
  const th = (k, l, cls = '') => `<th class="${cls} ${sort === k ? 'ok' : ''}" data-a="sort" data-v="${k}">${l}</th>`;
  const lu = o.lu;
  return `<div class="card flat tbl-card"><table class="tb sq">
  <tr>${th('pos', 'Pos')}${th('n', 'Nome', 'l')}${th('age', 'Id')}${th('ovr', 'Ger')}${th('evo', 'Evol.')}${th('pot', 'Pot')}${th('fit', '⚡')}<th>Moral</th><th>Satisf.</th>${th('val', 'Valor', 'hide-s')}${o.mine ? `<th class="hide-s">Salário</th>${th('con', 'Contr.')}` : '<th>Clube</th>'}</tr>
  ${arr.map((p) => {
    const st = lu ? (lu.xi.includes(p.id) ? '<span class="dotst on"></span>' : lu.bench.includes(p.id) ? '<span class="dotst b"></span>' : '') : '';
    const mor = p.mor >= 75 ? '😀' : p.mor >= 55 ? '🙂' : p.mor >= 40 ? '😐' : '😠';
    return `<tr data-a="player" data-v="${p.id}"><td>${posTag(p.pos)}</td><td class="l"><span class="row" style="gap:6px">${st}${face(p, 24, clubOf(p))}<span class="b ell" style="max-width:170px">${esc(p.n)}</span>${p.inj > 0 ? '🩹' : ''}${p.sus > 0 ? '🟥' : ''}${p.lst ? '💲' : ''}</span></td><td>${p.age}</td><td>${ovrBadge(p.ovr)}</td><td>${delta(p)}</td><td>${o.mine ? `<b class="ok">${p.pot}</b>` : potStars(p)}</td><td><div class="minibar"><i style="width:${p.fit}%;background:${p.fit < 60 ? 'var(--red)' : p.fit < 80 ? 'var(--gold)' : 'var(--ac)'}"></i></div></td><td>${mor}</td><td title="${esc(p.per || '')}">${(p.sat ?? 65) >= 70 ? '💚' : (p.sat ?? 65) >= 45 ? '💛' : (p.sat ?? 65) >= 25 ? '🧡' : '💔'}</td><td class="hide-s sm">${money(playerValue(p))}</td>${o.mine ? `<td class="hide-s sm">${money(p.wage)}</td><td class="${p.con <= G.year ? 'warn b' : ''}">${p.con}</td>` : `<td class="sm ell">${esc(clubOf(p)?.short || '—')}</td>`}</tr>`;
  }).join('')}</table></div>`;
}
H.sort = (v) => { S.sort = v; render(); };
VIEWS.sq = () => {
  const G = S.G, c = myClub(G);
  if (!c) return `<div class="empty">Você não está treinando nenhum clube.</div>`;
  const youth = G.me.job.youth;
  const sq = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 : !p.u20));
  const avg = Math.round(sq.reduce((s, p) => s + p.ovr, 0) / (sq.length || 1));
  const wages = sq.reduce((s, p) => s + p.wage, 0);
  const lu = myLineup();
  return `<div class="row" style="gap:10px;margin-bottom:10px;flex-wrap:wrap"><span class="pill">${sq.length} jogadores</span><span class="pill">Média ${avg}</span><span class="pill">Folha ${money(wages)}/sem.</span><span class="pill g">● titular</span><span class="pill b">● banco</span><span class="grow"></span><span class="xs mut">Toque no cabeçalho para ordenar</span></div>${squadTable(sq, { mine: true, lu })}`;
};

// ---------- TÁTICA (escalação + tática + treino) ----------
export function pitchLines() { return `<svg class="lines" viewBox="0 0 150 100" preserveAspectRatio="none"><g fill="none" stroke="#ffffff55" stroke-width=".6"><rect x="3" y="3" width="144" height="94"/><line x1="75" y1="3" x2="75" y2="97"/><circle cx="75" cy="50" r="12"/><rect x="3" y="25" width="22" height="50"/><rect x="125" y="25" width="22" height="50"/><rect x="3" y="38" width="8" height="24"/><rect x="139" y="38" width="8" height="24"/></g></svg>`; }
VIEWS.tat = () => {
  const G = S.G, c = myClub(G);
  if (!c) return `<div class="empty">Você não está treinando nenhum clube.</div>`;
  const { youth, tact } = mySide();
  const lu = myLineup(); const form = formOf(tact);
  const kit = c.c1 || '#2fe08a';
  const pitch = `<div class="pitch" id="tpitch">${pitchLines()}${form.map(([pos, x, y], i) => {
    const p = G.players[lu.xi[i]]; const sel = S.sel && S.sel.i === i;
    const bad = p && p.pos !== pos;
    return `<div class="pslot" style="left:${7 + y * 86}%;top:${8 + x * 84}%" data-a="slot" data-v="${i}" data-slot="${i}"><div class="dot ${sel ? 'sel' : ''} ${bad ? 'off' : ''}" style="--k:${pos === 'GOL' ? '#f4c542' : kit};--t:${pos === 'GOL' ? '#111' : textOn(kit)}"><b>${p ? p.ovr : '+'}</b>${p && !available(p) ? `<i class="injm">${p.inj > 0 ? '🩹' : '🟥'}</i>` : ''}</div><div class="rl ${bad ? 'warn' : ''}">${pos}</div><div class="nm">${p ? esc(shortName(p.n)) : '—'}</div></div>`;
  }).join('')}</div>`;
  const R = ratings(G, c, lu.xi, 0, tact);
  const bar = (l, v) => `<div style="margin-bottom:6px"><div class="row xs"><span class="grow mut">${l}</span><b>${Math.round(v)}</b></div><div class="bar"><i style="width:${clamp((v - 40) * 2, 3, 100)}%"></i></div></div>`;
  let right = seg('tat', [['res', 'Jogadores'], ['tat', 'Estilo'], ['treino', 'Treino']]);
  if (S.sub.tat === 'res') {
    const pool = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 && !p.u17 : !p.u20) && !lu.xi.includes(p.id));
    const bench = lu.bench.map((id) => G.players[id]).filter((p) => p && pool.includes(p));
    const out = pool.filter((p) => !lu.bench.includes(p.id)).sort((a, b) => b.ovr - a.ovr);
    const card = (p, n) => `<div class="bcard ${!available(p) ? 'off' : ''} ${S.swapIn != null ? 'swapt' : ''}" data-a="benchtap" data-v="${p.id}"><span class="bnum">${n}</span><span class="bx" data-a="unbench" data-v="${p.id}" title="Tirar do banco">✕</span><span class="grip" data-dragp="${p.id}">⠿</span><div class="grow" style="min-width:0"><div class="bpos">${posTag(p.pos)}</div><b class="ell bnm">${esc(shortName(p.n))}</b><div class="bfit"><i style="width:${Math.round(p.fit)}%;background:${p.fit < 65 ? '#ff9f43' : '#2fe08a'}"></i></div></div>${ovrBadge(p.ovr)}</div>`;
    const sp = S.sel ? G.players[lu.xi[S.sel.i]] : null;
    if (sp) right += `<div class="sel-card"><div class="row" style="gap:8px;align-items:center">${posTag(sp.pos)}<b class="grow ell">${esc(sp.n)}</b>${ovrBadge(sp.ovr)}</div><div class="sel-stats"><span>⚡ ${Math.round(sp.fit)}%</span><span>😊 ${Math.round(sp.mor)}</span><span>${sp.st.j} jogos</span><span>${sp.st.g} gols</span><span>${sp.st.a} assist.</span><span>nota ${sp.st.j ? (sp.st.ns / sp.st.j).toFixed(1) : '–'}</span></div><button class="btn sm blk" data-a="player" data-v="${sp.id}">Ver ficha completa</button></div>`;
    right += `<div class="hint ${S.swapIn != null ? 'pulse' : ''}" style="margin-bottom:8px">${S.swapIn != null ? `👉 Toque no reserva que vai sair do banco para ${esc(shortName(G.players[S.swapIn].n))} entrar.` : S.sel ? '👉 Agora toque no jogador que vai entrar (ou arraste o titular até um reserva).' : '✋ Toque num jogador do campo para ver os números e trocar. Arraste do campo para o banco (ou pelo ⠿) para substituir. Quem está fora da lista entra no banco pelo botão ⇄.'}</div>
    <div class="bench-head"><span>🪑 Banco de reservas</span><span class="pill">${bench.length}/9</span></div>
    <div class="bench-grid">${bench.map((p, i) => card(p, 12 + i)).join('')}${Array.from({ length: Math.max(0, 9 - bench.length) }, (_, i) => `<div class="bcard empty"><span class="bnum">${12 + bench.length + i}</span><span class="xs mut">vago</span></div>`).join('')}</div>
    <div class="bench-head" style="margin-top:10px"><span>Fora da lista</span><span class="pill">${out.length}</span></div>
    <div class="list">${out.map((p) => `<div class="li tap sm ${S.swapIn === p.id ? 'swapsel' : ''}" data-a="pickp" data-v="${p.id}"><span class="grip" data-dragp="${p.id}">⠿</span>${posTag(p.pos)}<span class="grow b ell">${esc(p.n)}</span><span class="xs ${p.fit < 65 ? 'warn' : 'mut'}">⚡${Math.round(p.fit)}</span>${!available(p) ? `<span class="xs bad">${p.inj > 0 ? '🩹 lesionado' : '🟥 suspenso'}</span>` : ''}<button class="btn sm ${S.swapIn === p.id ? 'pri' : ''}" data-a="tobench" data-v="${p.id}">${S.swapIn === p.id ? 'Cancelar' : lu.bench.length >= 9 ? '⇄ banco' : '+ banco'}</button>${ovrBadge(p.ovr)}</div>`).join('')}</div>`;
  } else if (S.sub.tat === 'tat') {
    right += `<div class="card flat">${bar('Ataque', R.att)}${bar('Meio-campo', R.ctl)}${bar('Defesa', R.def)}</div>
    <div class="field"><label>Mentalidade</label><div class="seg" style="margin:0">${MENT.map((m, i) => `<button class="${tact.ment === i ? 'on' : ''}" data-a="tact" data-v="ment:${i}">${m}</button>`).join('')}</div></div>
    <div class="field"><label>Pressão</label><div class="seg" style="margin:0">${PRESS.map((m, i) => `<button class="${tact.press === i ? 'on' : ''}" data-a="tact" data-v="press:${i}">${m}</button>`).join('')}</div></div>
    ${Object.entries(INSTR).map(([k, d]) => `<div class="field"><label>${d.n}</label><div class="seg" style="margin:0">${d.o.map((o, i) => `<button class="${(tact[k] ?? (d.o.length === 3 ? 1 : 0)) === i ? 'on' : ''}" data-a="tact" data-v="${k}:${i}">${o}</button>`).join('')}</div></div>`).join('')}
    <div class="field"><label>Formação sem a bola</label><div class="chips" style="flex-wrap:wrap">${['', ...Object.keys(FORMATIONS)].map((f) => `<span class="chip ${(tact.formDef || '') === f ? 'on' : ''}" data-a="tfdef" data-v="${f}">${f || 'Igual'}</span>`).join('')}</div></div>
    <p class="xs mut">Ofensiva e passes longos criam mais chances, mas expõem a defesa. Linha alta e pressão dominam o meio e cansam mais. Adversários estudam o que você repete.</p>
    <div class="card flat"><h3>Táticas salvas</h3>${[0, 1, 2].map((i) => { const P = (c.presets ||= [])[i]; return `<div class="li"><span class="grow"><b>${P ? esc(P.n) : `Espaço ${i + 1}`}</b>${P ? ` <span class="xs mut">${P.t.form} · ${MENT[P.t.ment]}</span>` : ''}</span>${P ? `<button class="btn sm" data-a="preload" data-v="${i}">Carregar</button>` : ''}<button class="btn sm" data-a="presave" data-v="${i}">Salvar aqui</button></div>`; }).join('')}</div>`;
  } else {
    right += trainView(G, c, youth);
  }
  const forms = Object.keys(FORMATIONS).concat(tact.custom ? ['Personalizada'] : []);
  return `<div class="tact-wrap"><div class="tact-l"><div class="chips">${forms.map((f) => `<span class="chip ${tact.form === f ? 'on' : ''}" data-a="form" data-v="${f}">${f}</span>`).join('')}</div>${pitch}<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm grow" data-a="autolu">⚡ Escalar automático</button><button class="btn sm pri grow" data-a="savetac">💾 Salvar escalação</button>${tact.form === 'Personalizada' ? '<button class="btn sm" data-a="resetform">↺ Formação padrão</button>' : ''}</div></div><div class="tact-r card flat">${right}</div></div>`;
};
H.resetform = () => { const t = mySide().tact; t.form = '4-3-3'; render(); save(); };
H.form = (v) => { mySide().tact.form = v; render(); save(); };
function setMyLu(lu) { const { G, c, youth } = mySide(); const v = { xi: lu.xi.slice(), bench: lu.bench.slice() }; if (youth) G.me.u20lineup = v; else { c.lineup = v; c.luKeep = v; } return v; }
H.autolu = () => { const { G, c, youth, tact } = mySide(); setMyLu(autoLineup(G, { ...c, tact }, youth)); S.sel = null; S.swapIn = null; toast('Time escalado'); render(); save(); };
H.slot = (v) => { S.sel = S.sel && S.sel.i === +v ? null : { i: +v }; S.infoP = null; S.sub.tat = 'res'; render(); };
H.pickp = (v) => {
  const { G, c, youth } = mySide(); const p = G.players[+v];
  if (!S.sel) { H.player(v); return; }
  if (!available(p)) { toast('Jogador indisponível'); return; }
  const lu = myLineup();
  const i = S.sel.i; const out = lu.xi[i];
  lu.xi[i] = p.id; lu.bench = lu.bench.filter((x) => x !== p.id);
  if (out >= 0 && !lu.bench.includes(out)) { lu.bench.unshift(out); if (lu.bench.length > 9) lu.bench.pop(); }
  S.sel = null; render(); save();
};
H.tobench = (v) => { const lu = myLineup(); S.sel = null; if (lu.bench.includes(+v)) return; if (lu.bench.length >= 9) { S.swapIn = S.swapIn === +v ? null : +v; render(); return; } lu.bench.push(+v); S.swapIn = null; toast(`${shortName(S.G.players[+v].n)} foi para o banco`); render(); save(); };
H.unbench = (v) => { const lu = myLineup(); lu.bench = lu.bench.filter((x) => x !== +v); S.swapIn = null; toast(`${shortName(S.G.players[+v].n)} saiu da lista`); render(); save(); };
H.benchtap = (v) => {
  const G = S.G, lu = myLineup(), id = +v;
  if (S.swapIn != null) { const i = lu.bench.indexOf(id); const inP = G.players[S.swapIn]; if (i >= 0) { lu.bench[i] = S.swapIn; toast(`🔄 ${shortName(inP.n)} no banco, ${shortName(G.players[id].n)} fora da lista`); } S.swapIn = null; render(); save(); return; }
  H.pickp(v);
};
H.savetac = () => { setMyLu(myLineup()); save(true); toast('💾 Escalação salva! Ela só muda quando você mudar.'); };
H.presave = (i) => { const { c, tact } = mySide(); const lu = myLineup(); const n = `${tact.form} ${MENT[tact.ment].toLowerCase()}`; (c.presets ||= [])[+i] = { n, t: JSON.parse(JSON.stringify(tact)), lu: { xi: lu.xi.slice(), bench: lu.bench.slice() } }; save(true); toast('💾 Tática salva'); render(); };
H.preload = (i) => { const { G, c, youth } = mySide(); const P = c.presets?.[+i]; if (!P) return; const t = mySide().tact; Object.assign(t, JSON.parse(JSON.stringify(P.t))); const ok = P.lu.xi.every((id) => G.players[id]?.club === c.id); if (ok) setMyLu(P.lu); toast(ok ? `Tática "${P.n}" carregada` : `Tática carregada (escalação refeita: alguns jogadores saíram)`); render(); save(); };
H.tact = (v) => { const [k, n] = v.split(':'); mySide().tact[k] = +n; render(); save(); };
VIEWS._train = (G, c, youth) => trainView(G, c, youth);
function trainView(G, c, youth) {
  const tr = youth ? (G.me.u20train ||= { foco: 'equilibrado', int: 1 }) : c.train;
  const sq = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 && !p.u17 : !p.u20));
  const fit = sq.length ? Math.round(sq.reduce((s, p) => s + p.fit, 0) / sq.length) : 0;
  const inj = sq.filter((p) => p.inj > 0); const evo = sq.filter((p) => p.ovr > (p.s0 ?? p.ovr));
  const risk = tr.int === 2 ? (c.infra?.med || 2) >= 4 ? 'Médio' : 'Alto' : tr.int === 1 ? 'Baixo' : 'Mínimo';
  const pre = G.me.pre && G.me.pre.y === G.year ? PRE[G.me.pre.k] : null; const pb = G.me.preBon && G.t < G.me.preBon.until ? G.me.preBon : null;
  const ind = sq.filter((p) => p.itr);
  return `<div class="card flat"><h3>Relatório do treino</h3><div class="train-kpi"><div><b class="${fit < 75 ? 'warn' : 'ok'}">${fit}%</b><span>Fôlego médio</span></div><div><b class="${inj.length > 2 ? 'bad' : ''}">${inj.length}</b><span>Lesionados</span></div><div><b class="ok">${evo.length}</b><span>Evoluíram</span></div><div><b>${risk}</b><span>Risco de lesão</span></div></div>
    ${pre ? `<div class="hint" style="margin-top:8px">${pre.n}${pb ? ` · efeito ${pb.all > 0 ? '+' : ''}${String(pb.all).replace('.', ',')} de força por mais ${pb.until - G.t} sem.` : ' · efeito encerrado'}</div>` : '<div class="xs mut" style="margin-top:6px">Pré-temporada: decidida no início de cada temporada.</div>'}
    ${inj.length ? `<div class="xs mut" style="margin-top:6px">🩹 ${inj.map((p) => `${esc(shortName(p.n))} (${p.inj} sem.)`).join(', ')}</div>` : ''}</div>
  <div class="card flat"><h3>Treino coletivo</h3><div class="train-grid">${Object.entries(TRAIN_FX).map(([k, x]) => `<div class="tcard ${tr.foco === k ? 'on' : ''}" data-a="train" data-v="foco:${k}"><b>${x.n}</b><span>${x.d}</span></div>`).join('')}</div>
  <div class="field" style="margin-top:8px"><label>Intensidade</label><div class="seg" style="margin:0">${['Leve', 'Normal', 'Pesada'].map((m, i) => `<button class="${tr.int === i ? 'on' : ''}" data-a="train" data-v="int:${i}">${m}</button>`).join('')}</div></div><p class="xs mut">Leve recupera mais fôlego e evolui menos (-25%). Pesada evolui +25%, cansa e pode lesionar.</p></div>
  <div class="card flat"><h3>Treino individual (${ind.length})</h3><div class="list">${sq.slice().sort((a, b) => !!b.itr - !!a.itr || b.ovr - a.ovr).map((p) => `<div class="li tap sm" data-a="itr" data-v="${p.id}">${posTag(p.pos)}<span class="grow b ell">${esc(p.n)}</span><span class="xs ${p.itr ? 'ok' : 'mut'}">${p.itr ? (p.itr.startsWith('pos:') ? `→ ${p.itr.slice(4)} ${p.posL || 0}/10` : ITR[p.itr].n) : '—'}</span></div>`).join('')}</div></div>`;
}
H.train = (v) => { const { G, c, youth } = mySide(); const tr = youth ? G.me.u20train : c.train; const [k, n] = v.split(':'); tr[k] = k === 'int' ? +n : n; render(); save(); };

// ---------- JOGOS ----------
VIEWS.jg = () => {
  let h = seg('jg', [['cal', 'Calendário'], ['tab', 'Tabelas'], ['art', 'Artilharia']]);
  if (S.sub.jg === 'cal') h += myCompsCard() + calView(); else if (S.sub.jg === 'tab') h += tablesView(); else h += scorersView();
  return h;
};
function calView() {
  const G = S.G, c = myClub(G);
  if (!c) return '<div class="empty">Sem clube no momento.</div>';
  const youth = G.me.job.youth;
  const fx = fixturesOf(G, c.id).filter((f) => (youth ? f.c === 'U20' : G.comps[f.c]?.kind !== 'youth'));
  const half = Math.ceil(fx.length / 2);
  return `<div class="cols2"><div class="card flat" style="padding:4px 12px"><div class="list">${fx.slice(0, half).map((f) => fixLine(f, c.id)).join('') || '<div class="empty">Sem jogos.</div>'}</div></div><div class="card flat" style="padding:4px 12px"><div class="list">${fx.slice(half).map((f) => fixLine(f, c.id)).join('')}</div></div></div>`;
}
export function myComps() {
  const G = S.G, c = myClub(G);
  if (!c) return [];
  if (G.me.job.youth) return ['U20', c.league].filter((x) => G.comps[x]);
  return Object.values(G.comps).filter((k) => k.clubs.includes(c.id) && k.kind !== 'youth').map((k) => k.id);
}
function compPicker() {
  const G = S.G; const mine = myComps();
  if (!S.comp || !G.comps[S.comp]) S.comp = mine[0] || 'BRA';
  const all = Object.values(G.comps);
  return `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">${mine.map((id) => `<span class="chip ${S.comp === id ? 'on' : ''}" data-a="comp" data-v="${id}">${esc(G.comps[id].short)}</span>`).join('')}
  <select data-ch="comp" style="width:auto;flex:1;min-width:180px">${compGroups(all).map(([l, xs]) => `<optgroup label="${esc(l)}">${xs.map((x) => `<option value="${x.id}" ${S.comp === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
}
function compGroups(all) {
  const out = []; const used = new Set();
  const add = (l, xs) => { xs = xs.filter((x) => !used.has(x.id) && x.kind !== 'youth'); xs.forEach((x) => used.add(x.id)); if (xs.length) out.push([l, xs]); };
  add('Brasil', all.filter((x) => x.country === 'BR' && x.kind !== 'state'));
  add('Estaduais', all.filter((x) => x.kind === 'state').sort((a, b) => a.name.localeCompare(b.name)));
  add('Continentais', all.filter((x) => x.kind === 'cont'));
  const cs = [...new Set(all.map((x) => x.country))];
  for (const k of cs) add(COUNTRIES[k]?.name || k, all.filter((x) => x.country === k));
  return out;
}
// ===== fase de cada competição =====
export function koRoundName(comp, r) { const left = comp.koWeeks.length - r; return left === 1 ? 'Final' : left === 2 ? 'Semifinal' : left === 3 ? 'Quartas de final' : left === 4 ? 'Oitavas de final' : `${r + 1}ª fase`; }
export function fixPhase(f) {
  const G = S.G; const comp = G.comps[f.c]; if (!comp) return '';
  if (f.po) return `Playoff de acesso · ${f.ko >= 52 ? 'final · ' : ''}${f.ko % 2 ? 'volta' : 'ida'}`;
  if (f.ko >= 0) return koRoundName(comp, f.ko);
  const same = G.fix.filter((x) => x.c === f.c && x.ko < 0 && (x.h === f.h || x.a === f.h)).sort((a, b) => a.w - b.w || a.s - b.s);
  const rd = same.indexOf(f) + 1;
  const grp = comp.groups.length > 1 ? `${comp.format === 'zones2' ? 'Zona' : 'Grupo'} ${String.fromCharCode(65 + Math.max(0, comp.groups.findIndex((g) => g.includes(f.h))))} · ` : '';
  return comp.kind === 'league' && comp.format !== 'groups6' ? `${rd}ª rodada` : `${comp.kind === 'state' || comp.kind === 'cont' || comp.format === 'groups6' ? 'Fase de grupos' : 'Fase inicial'} · ${grp}${rd}ª rodada`;
}
export function compStatus(comp, cid) {
  const G = S.G; const total = comp.groups.length ? standings(G, comp, 0).length : 0;
  if (comp.champion != null) return { ph: 'Encerrado', me: comp.champion === cid ? 'Campeão!' : comp.runnerUp === cid ? 'Vice-campeão' : elimText(comp, cid) || 'Fora da disputa', tone: comp.champion === cid ? 'gold' : '' };
  if (comp.phase === 'ko') {
    const r = comp.koRound; const ties = comp.ko[r].map((i) => G.fix[i]); const t = ties.find((f) => f.h === cid || f.a === cid);
    const ph = koRoundName(comp, r);
    if (t) { const o = G.clubs[t.h === cid ? t.a : t.h]; return { ph, me: `${t.hg != null ? 'Jogou' : 'Enfrenta'} ${o.name}${t.hg != null ? ` (${t.h === cid ? t.hg : t.ag}–${t.h === cid ? t.ag : t.hg})` : ''}`, tone: 'ok' }; }
    if (comp.byes?.includes(cid)) return { ph, me: 'Classificado direto para a próxima fase', tone: 'ok' };
    return { ph, me: elimText(comp, cid) || 'Eliminado', tone: 'bad' };
  }
  if (comp.kind === 'cup' && !comp.ko.length) return { ph: 'Aguardando sorteio', me: '' };
  const gi = Math.max(0, comp.groups.findIndex((g) => g.includes(cid))); const tab = standings(G, comp, gi); const pos = tab.indexOf(cid) + 1; const n = tab.length;
  const played = comp.table[cid]?.p || 0; const games = comp.games || (n - 1);
  const ph = comp.kind === 'league' && comp.format !== 'groups6' ? `${Math.min(games, played + 1)}ª rodada de ${games}` : `Fase de grupos · ${played}/${games} jogos`;
  const grp = comp.groups.length > 1 ? ` no ${comp.format === 'zones2' ? 'Zona' : 'Grupo'} ${String.fromCharCode(65 + gi)}` : '';
  const q = comp.koQual ? (pos <= comp.koQual ? ' · na zona de classificação' : ` · classificam ${comp.koQual}`) : comp.up && pos <= comp.up ? ' · zona de acesso' : comp.down && pos > n - comp.down ? ' · zona de rebaixamento' : '';
  return { ph, me: `${pos}º${grp}${q}`, tone: comp.koQual ? (pos <= comp.koQual ? 'ok' : 'warn') : comp.down && pos > n - comp.down ? 'bad' : '' };
}
function elimText(comp, cid) {
  const G = S.G;
  for (let r = comp.ko.length - 1; r >= 0; r--) { const f = comp.ko[r].map((i) => G.fix[i]).find((x) => x.h === cid || x.a === cid); if (f && f.hg != null) return `Eliminado: ${koRoundName(comp, r)}`; }
  if (comp.clubs.includes(cid) && comp.groups.length) return 'Eliminado na fase de grupos';
  return '';
}
export function myCompsCard() {
  const G = S.G; const c = myClub(G); if (!c) return '';
  const ids = myComps(); if (!ids.length) return '';
  return `<div class="comp-strip">${ids.map((id) => { const k = G.comps[id]; const st = compStatus(k, c.id); return `<div class="comp-chip ${S.comp === id && S.sub.jg === 'tab' ? 'on' : ''}" data-a="compgo" data-v="${id}"><div class="cc-k">${esc(KIND_L[k.kind] || 'Competição')}</div><div class="cc-n ell">${esc(k.short)}</div><div class="cc-p">${esc(st.ph)}</div><div class="cc-m ${st.tone || ''}">${esc(st.me)}</div></div>`; }).join('')}</div>`;
}
const KIND_L = { league: 'Liga', cup: 'Copa nacional', cont: 'Continental', state: 'Estadual', amateur: 'Amador', youth: 'Base' };
H.compgo = (v) => { S.comp = v; S.sub.jg = 'tab'; S.tab = 'jg'; S.page = null; render(); };
function tablesView() { const G = S.G; const comp = G.comps[S.comp] || G.comps[myComps()[0]]; const my = myClub(G)?.id; let top = '';
  if (comp && my != null && comp.clubs.includes(my)) { const st = compStatus(comp, my); top = `<div class="comp-head"><div><div class="xs mut">${esc(KIND_L[comp.kind] || '')}${comp.fmt ? ' · ' + esc(comp.fmt) : ''}</div><div class="ch-n">${esc(comp.name)}</div></div><div class="ch-ph"><div class="xs mut">Fase atual</div><b>${esc(st.ph)}</b></div><div class="ch-me ${st.tone || ''}"><div class="xs mut">Sua situação</div><b>${esc(st.me)}</b></div></div>`; }
  else if (comp) top = `<div class="comp-head"><div><div class="xs mut">${esc(KIND_L[comp.kind] || '')}</div><div class="ch-n">${esc(comp.name)}</div></div><div class="ch-ph"><div class="xs mut">Fase atual</div><b>${esc(comp.champion != null ? 'Encerrado' : comp.phase === 'ko' ? koRoundName(comp, comp.koRound) : 'Fase de grupos / pontos corridos')}</b></div></div>`;
  return myCompsCard() + compPicker() + top + compTables(comp); }
H.comp = (v) => { S.comp = v; render(); };
function bracketHtml(comp, my) {
  const G = S.G; const R = comp.koWeeks?.length || comp.ko.length;
  const team = (id, g, win) => { const c = G.clubs[id]; return c ? `<div class="bk-t ${win ? 'w' : ''} ${id === my ? 'me' : ''}">${crest(c, 16)}<span class="ell">${esc(c.short || c.name)}</span><b>${g ?? ''}</b></div>` : '<div class="bk-t tbd"><span>a definir</span></div>'; };
  let h = '<div class="bracket">';
  for (let r = 0; r < R; r++) {
    const fx = (comp.ko[r] || []).map((i) => G.fix[i]); const seen = new Set(); const ties = [];
    for (const f of fx) { const k = [f.h, f.a].sort().join('-'); if (seen.has(k)) { const t = ties.find((x) => x.k === k); t.f2 = f; continue; } seen.add(k); ties.push({ k, f }); }
    h += `<div class="bk-col"><div class="bk-h">${esc(koRoundName(comp, r))}</div>${ties.length ? ties.map(({ f, f2 }) => { const ga = (f.hg ?? 0) + (f2 ? f2.ag ?? 0 : 0), gb = (f.ag ?? 0) + (f2 ? f2.hg ?? 0 : 0); const done = f.hg != null && (!f2 || f2.hg != null); const w = done ? (ga > gb ? f.h : gb > ga ? f.a : koWinner(f2 || f)) : null;
      return `<div class="bk-m" data-a="fix" data-v="${f.i}">${team(f.h, f.hg != null ? ga : '', w === f.h)}${team(f.a, f.hg != null ? gb : '', w === f.a)}</div>`; }).join('') : '<div class="bk-m tbd">—</div>'}</div>`;
  }
  return h + '</div>';
}
export function compTables(comp) {
  const G = S.G; const my = myClub(G)?.id;
  let h = '';
  if (comp.champion != null) h += `<div class="card" style="text-align:center">🏆 <b>Campeão: ${esc(G.clubs[comp.champion].name)}</b></div>`;
  const multi = comp.groups.length > 1;
  if (comp.groups.length && comp.kind !== 'cup') {
    h += `<div class="${multi ? 'cols2' : ''}">`;
    comp.groups.forEach((g, gi) => {
      const tab = standings(G, comp, gi); const n = tab.length;
      const zone = (i) => {
        if (comp.kind === 'league' && comp.format !== 'groups6') { if (comp.up && i < (comp.format === 'zones2' ? 1 : comp.up)) return 'zone-up'; if (comp.tier === 1 && i < 6 && ['BRA', 'ENG1', 'ESP1', 'ITA1', 'ARG1'].includes(comp.id)) return 'zone-cont'; if (comp.down && i >= n - (comp.format === 'zones2' ? 1 : comp.down)) return 'zone-down'; }
        if (comp.koQual && i < comp.koQual) return 'zone-up';
        if (comp.kind === 'amateur' && i === 0) return 'zone-up';
        return '';
      };
      h += `<div class="card flat" style="padding:8px">${multi ? `<h3 style="margin:4px 6px 6px">${comp.format === 'zones2' ? 'Zona' : 'Grupo'} ${String.fromCharCode(65 + gi)}</h3>` : ''}<table class="tb"><tr><th>#</th><th class="l">Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>P</th><th class="hide-s">Forma</th></tr>${tab.map((id, i) => {
        const r = comp.table[id], cl = G.clubs[id];
        return `<tr class="${id === my ? 'me' : ''}" data-a="club" data-v="${id}"><td class="${zone(i)}">${i + 1}</td><td class="l"><span class="row" style="gap:6px">${crest(cl, 18)}<span class="ell" style="max-width:150px">${esc(cl.name)}</span></span></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf - r.ga}</td><td class="b">${r.pts}</td><td class="form hide-s">${r.form.split('').map((x) => `<i class="${x}"></i>`).join('')}</td></tr>`;
      }).join('')}</table></div>`;
    });
    h += '</div>';
  }
  if (comp.ko.length) {
    const names = (r) => koRoundName(comp, r);
    h += bracketHtml(comp, my);
    h += '<div class="cols2 adv-only">';
    for (let r = comp.ko.length - 1; r >= 0; r--) {
      h += `<div class="card flat"><h3>${names(r, comp.koWeeks.length)}</h3><div class="list">${comp.ko[r].map((i) => { const f = G.fix[i]; const a = G.clubs[f.h], b = G.clubs[f.a]; return `<div class="li tap sm" data-a="fix" data-v="${f.i}">${crest(a, 20)}<span class="grow ell ${f.h === my ? 'b ok' : ''}">${esc(a.name)}</span><b>${f.hg != null ? `${f.hg}–${f.ag}${f.pen ? '*' : ''}` : wk(f.w)}</b><span class="grow ell" style="text-align:right">${esc(b.name)}</span>${crest(b, 20)}</div>`; }).join('')}</div></div>`;
    }
    h += '</div>';
  }
  if (comp.kind === 'cup' && !comp.ko.length) h += '<div class="empty">Ainda não começou.</div>';
  return h;
}
function scorersView() {
  const G = S.G; let h = compPicker();
  const comp = G.comps[S.comp]; const youth = comp.kind === 'youth';
  const ps = G.players.filter((p) => p && p.club >= 0 && comp.clubs.includes(p.club) && !!p.u20 === youth && p.st.g > 0).sort((a, b) => b.st.g - a.st.g || b.st.a - a.st.a).slice(0, 30);
  h += `<div class="card flat tbl-card"><table class="tb"><tr><th>#</th><th class="l">Jogador</th><th>Clube</th><th>J</th><th>Gols</th><th>Assist.</th></tr>${ps.map((p, i) => `<tr data-a="player" data-v="${p.id}"><td>${i + 1}</td><td class="l"><span class="row" style="gap:6px">${face(p, 22, clubOf(p))}<b class="ell">${esc(p.n)}</b></span></td><td>${crest(clubOf(p), 18)}</td><td>${p.st.j}</td><td class="b">${p.st.g}</td><td>${p.st.a}</td></tr>`).join('')}</table>${ps.length ? '' : '<div class="empty">Ninguém marcou ainda.</div>'}<div class="xs mut" style="padding:8px">Gols em todas as competições da temporada</div></div>`;
  return h;
}

// 6.3: convocação estilo TV
function tvCallup(m) {
  const G = S.G; const T = G.nat?.teams?.[m.tv.code]; if (!T) return;
  const L = { GOL: 'G', LD: 'D', ZAG: 'D', LE: 'D', VOL: 'M', MC: 'M', MEI: 'M', PE: 'A', PD: 'A', ATA: 'A' };
  const ps = m.tv.list.map((id) => G.players[id]).filter(Boolean);
  const grp = [['G', 'GOLEIROS'], ['D', 'DEFENSORES'], ['M', 'MEIO-CAMPISTAS'], ['A', 'ATACANTES']].map(([k, t]) => [t, ps.filter((p) => L[p.pos] === k)]);
  let n = 0;
  const el = document.createElement('div'); el.className = 'tvc'; el.style.cssText = `--c1:${T.c1};--c2:${T.c2}`;
  el.innerHTML = `<div class="tvc-box"><div class="tvc-top"><span class="tvc-live">● AO VIVO</span><span>${T.flag} SELEÇÃO ${esc(T.name).toUpperCase()}</span></div><h2>CONVOCAÇÃO ${m.tv.tour ? 'PARA O TORNEIO' : 'OFICIAL'}</h2>
  <div class="tvc-cols">${grp.map(([t, L2]) => `<div><small>${t}</small>${L2.map((p) => `<div class="tvc-p" style="--d:${0.25 + (n++) * 0.09}s"><b>${esc(p.n)}</b><i>${esc(G.clubs[p.club]?.short || G.clubs[p.club]?.name || (p.virt ? 'Seleção' : ''))}</i></div>`).join('')}</div>`).join('')}</div>
  <div class="tvc-bar"><b>${G.me.name}</b> anuncia ${ps.length} nomes · ajuste na aba Seleção</div><button class="btn pri blk" data-a="tvcx">Fechar</button></div>`;
  document.body.appendChild(el); try { window.PSFX?.('horn'); } catch {}
}
H.tvcx = () => document.querySelector('.tvc')?.remove();
// ---------- caixa de entrada ----------
H.msg = (v) => {
  const G = S.G; const m = G.inbox.find((x) => x.id === +v); if (!m) return;
  m.read = true;
  if (m.press && m.kind === 'dec') { import('./press.js').then((P) => P.openPress(m, () => render())); render(); return; }
  if (m.tv && !m.tvSeen) { m.tvSeen = true; tvCallup(m); render(); return; }
  let act = '';
  if (!m.done && !m.expired) {
    if (m.kind === 'job') act = `<div class="row" style="margin-top:14px"><button class="btn red grow" data-a="msgact" data-v="${m.id}:no">Recusar</button><button class="btn pri grow" data-a="msgact" data-v="${m.id}:yes">Aceitar</button></div>`;
    if (m.kind === 'bid') act = `<div class="row" style="margin-top:14px"><button class="btn red grow" data-a="msgact" data-v="${m.id}:no">Recusar</button><button class="btn pri grow" data-a="nego" data-v="${m.id}">💼 Abrir negociação</button></div>`;
    if (m.kind === 'natjob') act = `<div class="row" style="margin-top:14px"><button class="btn red grow" data-a="msgact" data-v="${m.id}:no">Recusar</button><button class="btn pri grow" data-a="msgact" data-v="${m.id}:yes">Aceitar a seleção</button></div>`;
    if (m.kind === 'loanoff') act = `<div class="row" style="margin-top:14px"><button class="btn red grow" data-a="msgact" data-v="${m.id}:no">Recusar</button><button class="btn pri grow" data-a="msgact" data-v="${m.id}:yes">Emprestar</button></div>`;
    if (m.kind === 'agent') act = `<div class="row" style="margin-top:14px"><button class="btn grow" data-a="msgact" data-v="${m.id}:no">Dispensar</button><button class="btn pri grow" data-a="msgact" data-v="${m.id}:ver">Ver jogador</button></div>`;
    if (m.kind === 'dec') act = `<div class="col" style="margin-top:12px">${m.opts.map((o, i) => `<button class="btn" style="justify-content:flex-start;text-align:left" data-a="decide" data-v="${m.id}:${i}">${m.press ? '“' + esc(o.l) + '”' : esc(o.l)}</button>`).join('')}</div><p class="xs mut" style="margin-top:6px">Sem resposta até ${wk(m.exp)}: vale a opção “${esc(m.opts[m.def ?? 0].l)}”.</p>`;
    if (m.kind === 'press') act = `<div class="col" style="margin-top:14px">${m.ans.map((a, i) => `<button class="btn" style="justify-content:flex-start;text-align:left" data-a="msgact" data-v="${m.id}:${i}">“${esc(a[0])}”</button>`).join('')}</div>`;
  } else if (m.expired) act = '<p class="mut sm">Esta proposta expirou.</p>';
  else if (m.kind === 'press' && m.choice != null) act = `<p class="sm ok">Você respondeu: “${esc(m.ans[m.choice][0])}”</p>`;
  if (m.kind === 'dec' && m.done) act = `<p class="sm ok">Decisão: “${esc(m.opts[m.choice]?.l || '')}”</p>${m.auto ? `<p class="xs mut">${esc(m.auto)}</p>` : ''}`;
  openSheet(`<div class="xs mut">${esc(m.from)} · ${wk(m.w)} ${m.y}</div><h2>${esc(m.title)}</h2><div style="white-space:pre-wrap">${esc(m.body)}</div>${act}`);
  render();
};
H.msgact = (v) => {
  const G = S.G; const [id, a] = v.split(':'); const m = G.inbox.find((x) => x.id === +id); if (!m) return;
  if (m.kind === 'job') {
    if (a === 'yes') { closeSheet(); H.jobneg(m.id); return; }
    m.done = true; onRefuseJob(G, m.cid);
  } else if (m.kind === 'natjob') { if (a === 'yes') { takeNatJob(G, m.code); toast(`🌍 Você é o técnico da seleção!`, 3000); } m.done = true; }
  else if (m.kind === 'loanoff') { if (a === 'yes') toast(acceptLoanOffer(G, m)); m.done = true; }
  else if (m.kind === 'agent') { m.done = true; if (a === 'ver') { closeSheet(); H.player(String(m.pid)); render(); save(); return; } }
  else if (m.kind === 'bid') { if (a === 'yes') toast(H._acceptBid(m)); m.done = true; }
  else if (m.kind === 'press') { answerPress(G, m, +a); toast('Resposta dada à imprensa'); }
  closeSheet(); render(); save();
};
// 6.3: limpar a caixa de entrada de uma vez (só ficam as mensagens que ainda pedem resposta)
const inbKeep = (m) => m.kind && !m.done && !m.expired;
H.inbclear = () => { const G = S.G; const n0 = G.inbox.length; G.inbox = G.inbox.filter(inbKeep); const k = G.inbox.length; save(); render(); toast(n0 - k ? `${n0 - k} mensage${n0 - k > 1 ? 'ns apagadas' : 'm apagada'}${k ? ` · ${k} esperando resposta ficaram` : ''}` : 'Nada para apagar.', 2600, 'ok'); };
H.inbread = () => { for (const m of S.G.inbox) m.read = true; save(); render(); };
PAGES.inbox = () => { const G = S.G; return `${G.inbox.length ? `<div class="row" style="gap:6px;margin:0 0 8px"><button class="btn sm grow" data-a="inbread">✓ Marcar tudo como lido</button><button class="btn sm grow" data-a="inbclear">🗑️ Limpar caixa de entrada</button></div>` : ''}<div class="card flat" style="padding:2px 12px"><div class="list">${G.inbox.map((m) => `<div class="inb tap ${m.read ? '' : 'unread'}" data-a="msg" data-v="${m.id}"><div class="row"><div class="grow"><div class="ti ell">${esc(m.title)}</div><div class="xs mut">${esc(m.from)} · ${wk(m.w)} ${m.y}${m.kind && !m.done && !m.expired ? ' · <span class="ok">aguardando resposta</span>' : ''}</div></div>›</div></div>`).join('') || '<div class="empty">Nada por aqui.</div>'}</div></div>`; };
PAGES_T.inbox = 'Caixa de entrada';
PAGES.noticias = () => `<div class="card flat" style="padding:2px 12px"><div class="list">${S.G.news.map((n) => `<div class="li sm"><span class="xs dim" style="width:56px">${wk(n.w)}<br>${n.y}</span><span class="grow">${esc(n.txt)}</span></div>`).join('')}</div></div>`;
PAGES_T.noticias = 'Notícias';
H.newsgo = () => { S.tab = 'mundo'; S.sub.mu = 'news'; S.page = null; render(); };
export { VIEWS };
export { playSlot, userFixNow, strength };

// ---------- arrastar no campinho ----------
let drag = null, lastDrop = 0;
document.addEventListener('click', (e) => { if (Date.now() - lastDrop < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointerdown', (e) => {
  const sl = e.target.closest('.pslot[data-slot]'), gr = e.target.closest('[data-dragp]');
  if (!sl && !gr) return;
  drag = { slot: sl ? +sl.dataset.slot : null, pid: gr ? +gr.dataset.dragp : null, x0: e.clientX, y0: e.clientY, on: false, src: sl || gr };
  if (gr) startDrag(e);
});
function startDrag(e) {
  const { G, c, youth } = mySide(); const lu = myLineup();
  const p = G.players[drag.pid ?? lu.xi[drag.slot]]; if (!p) { drag = null; return; }
  drag.on = true;
  const g = document.createElement('div'); g.className = 'drag-ghost';
  g.innerHTML = `<div class="dot" style="--k:${c.c1};--t:${textOn(c.c1)}"><b>${p.ovr}</b></div><div class="nm">${esc(shortName(p.n))}</div>`;
  document.body.appendChild(g); drag.g = g; drag.src.classList.add('dragsrc');
  moveGhost(e);
}
function moveGhost(e) {
  drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px';
  document.querySelectorAll('.pslot.droptgt').forEach((x) => x.classList.remove('droptgt'));
  drag.g.style.display = 'none'; const el = document.elementFromPoint(e.clientX, e.clientY); drag.g.style.display = '';
  const t = el?.closest('.pslot[data-slot]'); if (t && +t.dataset.slot !== drag.slot) t.classList.add('droptgt');
  document.querySelectorAll('.bcard.droptgt').forEach((x) => x.classList.remove('droptgt')); const bt = el?.closest('.bcard[data-v]'); if (bt) bt.classList.add('droptgt');
  const pitch = document.getElementById('tpitch'); if (pitch) pitch.classList.toggle('dropzone', !!el?.closest('#tpitch') && !t && drag.slot != null);
}
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.on) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) startDrag(e); else return; }
  if (drag && drag.on) { e.preventDefault(); moveGhost(e); }
}, { passive: false });
function endDrag(e, cancel) {
  if (!drag) return; const d = drag; drag = null;
  if (!d.on) return;
  lastDrop = Date.now();
  d.g.remove(); d.src.classList.remove('dragsrc');
  const pitch = document.getElementById('tpitch'); pitch?.classList.remove('dropzone');
  if (cancel) { render(); return; }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const t = el?.closest('.pslot[data-slot]');
  const { G, c, youth, tact } = mySide(); const lu = myLineup();
  const bt = el?.closest('.bcard[data-v], .li[data-a="pickp"]');
  if (!t && bt && d.slot != null) { const p = G.players[+bt.dataset.v]; if (!p || !available(p)) { toast('Jogador indisponível'); render(); return; } const out = lu.xi[d.slot]; lu.xi[d.slot] = p.id; const bi = lu.bench.indexOf(p.id); if (bi >= 0) lu.bench[bi] = out; else if (out >= 0 && !lu.bench.includes(out)) { lu.bench.unshift(out); if (lu.bench.length > 9) lu.bench.pop(); } S.sel = null; toast(`🔄 ${shortName(p.n)} entra, ${shortName(G.players[out]?.n || '')} vai para o banco`); render(); save(); return; }
  if (!t && bt && d.pid != null && bt.classList.contains('bcard')) { const bid = +bt.dataset.v; if (bid !== d.pid) { const bi = lu.bench.indexOf(bid); const oi = lu.bench.indexOf(d.pid); if (oi >= 0) { [lu.bench[bi], lu.bench[oi]] = [lu.bench[oi], lu.bench[bi]]; } else if (bi >= 0) { lu.bench[bi] = d.pid; toast(`🔄 ${shortName(G.players[d.pid].n)} no banco`); } } render(); save(); return; }
  if (t) {
    const j = +t.dataset.slot;
    if (d.slot != null) { if (j !== d.slot) { [lu.xi[d.slot], lu.xi[j]] = [lu.xi[j], lu.xi[d.slot]]; toast('Posições trocadas'); } }
    else {
      const p = G.players[d.pid]; if (!available(p)) { toast('Jogador indisponível'); render(); return; }
      const out = lu.xi[j]; lu.xi[j] = p.id; lu.bench = lu.bench.filter((x) => x !== p.id);
      if (out >= 0 && !lu.bench.includes(out)) { lu.bench.unshift(out); if (lu.bench.length > 9) lu.bench.pop(); }
      toast(`${shortName(p.n)} entra no time`);
    }
  } else if (d.slot != null && el?.closest('#tpitch')) {
    const r = pitch.getBoundingClientRect();
    const X = (e.clientX - r.left) / r.width * 100, Y = (e.clientY - r.top) / r.height * 100;
    const inv = S.pitchInv ? S.pitchInv(X, Y) : { depth: (X - 7) / 86, width: (Y - 8) / 84 }; const depth = clamp(inv.depth, 0.1, 0.92), width = clamp(inv.width, 0.03, 0.97);
    const form = formOf(tact);
    if (form[d.slot][0] === 'GOL') { toast('O goleiro fica no gol 😉'); render(); return; }
    if (tact.form !== 'Personalizada') { tact.custom = form.map((f) => f.slice()); tact.form = 'Personalizada'; }
    const role = roleAt(width, depth);
    tact.custom[d.slot] = [role, +width.toFixed(3), +depth.toFixed(3)];
    toast(`Nova função: ${role}`);
  }
  render(); save();
}
document.addEventListener('pointerup', (e) => endDrag(e));
document.addEventListener('pointercancel', (e) => endDrag(e, true));

// ---------- decisões (diretoria, vestiário, imprensa, comercial) ----------
import { resolveDecision } from '../engine/life.js';
import { takeNatJob, nextNatFix } from '../engine/nations.js';
import { INSTR } from '../engine/match.js';
import { dateStr, inWindow } from '../engine/market.js';
import { COUNTRIES } from '../data/leagues.js';
import { jobInfo, onRefuseJob } from '../engine/universe.js';
import { TRAIN_FX, ITR, PRE } from '../engine/life.js';
import { acceptLoanOffer } from '../engine/market2.js';
import { coachWage } from '../engine/econ.js';
H.decide = (v) => {
  const G = S.G; const [id, i] = v.split(':').map(Number); const m = G.inbox.find((x) => x.id === id); if (!m) return;
  const r = resolveDecision(G, m, i); closeSheet(); toast(r, 3200); render(); save();
};
// ---------- negociação de contrato do técnico ----------
H.jobneg = (id) => {
  const G = S.G; const m = G.inbox.find((x) => x.id === +id); if (!m) return;
  const c = G.clubs[m.cid]; const base = coachWage(c.rep, c.country, m.youth);
  S.jn = { m: m.id, base, wage: base, years: m.youth ? 1 : 2, tries: 0, tbon: 0, pbon: 0, tb: 0, obj: 0 };
  openSheet(jobNegHtml());
};
function jobNegHtml() {
  const G = S.G, n = S.jn, m = G.inbox.find((x) => x.id === n.m), c = G.clubs[m.cid];
  return `<div class="row" style="gap:10px">${crest(c, 40)}<div><h2 style="margin:0">Contrato: ${esc(c.name)}${m.youth ? ' (Sub-20)' : ''}</h2><div class="xs mut">Diretoria ${esc(c.board.type || '')} · reputação do clube ${c.rep}</div></div></div>
  <div class="card flat" style="margin-top:10px"><div class="kv"><span class="mut">Oferta do clube</span><b>${money(n.base)}/sem.</b></div>
  <div class="field" style="margin-top:6px"><label>Seu pedido: <b id="jnw">${money(n.wage)}</b>/sem.</label><input type="range" min="${Math.round(n.base * 0.9)}" max="${Math.round(n.base * 1.6)}" step="${Math.max(100, Math.round(n.base / 100))}" value="${n.wage}" data-in="jnw"></div>
  <div class="field"><label>Duração</label><div class="seg" style="margin:0">${[1, 2, 3, 4].map((y) => `<button class="${n.years === y ? 'on' : ''}" data-a="jny" data-v="${y}">${y} ano${y > 1 ? 's' : ''}</button>`).join('')}</div></div>
  ${m.youth ? '' : (() => { const J = jobInfo(G, c.id); return `<div class="field"><label>Bônus por título: <b id="jnt">${money(n.tbon)}</b></label><input type="range" min="0" max="${n.base * 20}" step="${n.base}" value="${n.tbon}" data-in="jnt"></div>
  <div class="field"><label>Bônus por cumprir a meta: <b id="jnp">${money(n.pbon)}</b></label><input type="range" min="0" max="${n.base * 10}" step="${n.base}" value="${n.pbon}" data-in="jnp"></div>
  <div class="field"><label>Verba garantida para contratações: <b id="jnb">${money(n.tb)}</b> <span class="xs mut">(caixa do clube: ${money(c.money)})</span></label><input type="range" min="0" max="${Math.max(0, Math.round(c.money * 0.8))}" step="${Math.max(10000, Math.round(Math.abs(c.money) / 50))}" value="${n.tb}" data-in="jnb"></div>
  <div class="field"><label>Meta da temporada (${esc(J.idt.expect)})</label><div class="seg" style="margin:0">${[[-2, 'Ambiciosa'], [0, 'Padrão'], [2, 'Conservadora']].map(([k, l]) => `<button class="${n.obj === k ? 'on' : ''}" data-a="jno" data-v="${k}">${l}</button>`).join('')}</div></div>`; })()}
  <p class="xs mut">Pedir muito acima da oferta pode fazer o clube recusar. Meta ambiciosa e contratos longos agradam a diretoria; bônus e verba altos pesam contra.</p></div>
  <div class="row"><button class="btn red grow" data-a="jnno">Recusar proposta</button><button class="btn pri grow" data-a="jnok">Enviar proposta</button></div>`;
}
H.jnt = (v) => { S.jn.tbon = +v; document.getElementById('jnt').textContent = money(+v); };
H.jnp = (v) => { S.jn.pbon = +v; document.getElementById('jnp').textContent = money(+v); };
H.jnb = (v) => { S.jn.tb = +v; document.getElementById('jnb').textContent = money(+v); };
H.jno = (v) => { S.jn.obj = +v; replaceSheet(jobNegHtml()); };
H.jnw = (v) => { S.jn.wage = +v; document.getElementById('jnw').textContent = money(+v); };
H.jny = (v) => { S.jn.years = +v; replaceSheet(jobNegHtml()); };
H.jnno = () => { const m = S.G.inbox.find((x) => x.id === S.jn.m); if (m) { m.done = true; onRefuseJob(S.G, m.cid); } closeSheet(); render(); save(); };
H.jnok = () => {
  const G = S.G, n = S.jn, m = G.inbox.find((x) => x.id === n.m), c = G.clubs[m.cid];
  const ratio = n.wage / n.base; const p = 1 - Math.max(0, ratio - 1) * 2.2 + (G.me.rep - c.rep) / 60 - (n.years >= 4 ? 0.15 : 0) - n.tbon / (n.base * 80) - n.pbon / (n.base * 40) - (c.money > 0 ? n.tb / c.money * 0.5 : 0) - n.obj * 0.08;
  if (Math.random() < p) {
    takeJob(G, m.cid, m.youth, false, { wage: n.wage, years: n.years, tbon: n.tbon, pbon: n.pbon, tb: n.tb, objAdj: n.obj }); setObjective(G); m.done = true;
    for (const x of G.inbox) if (x.kind === 'job' && !x.done) x.done = true;
    closeSheet(); toast(`✍️ Você é o novo técnico do ${c.name}! Contrato até ${G.me.job.until}.`, 3200); S.tab = 'home'; S.page = null; render(); save();
  } else if (n.tries++ < 1) { toast('❌ O clube recusou esses termos. Última chance: reduza o pedido.', 3000); n.wage = Math.round((n.wage + n.base) / 2); replaceSheet(jobNegHtml()); }
  else { m.done = true; closeSheet(); toast(`O ${c.name} desistiu da negociação.`, 3000); render(); save(); }
};

import { dateOfWeek, windowInfo, weeklyWages, wageBudget } from '../engine/market.js';
import { kitOf } from '../data/kits.js';
window.DATEOFWEEK = dateOfWeek; window.WININFO = (G) => windowInfo(G); window.KITOF = kitOf; window.WAGES = weeklyWages; window.WAGEB = wageBudget;

// ===================== 7.0: CENTRAL (igual à prévia) =====================
function fitCentral() { const W = window.innerWidth, Hh = window.innerHeight; const k = Math.min(W / 1600, Hh / 720); app.style.setProperty('--k', k); for (const st of document.querySelectorAll('.cv')) { st.style.transform = `scale(${k})`; st.style.left = Math.max(0, (W - 1600 * k) / 2) + 'px'; st.style.top = st.classList.contains('cvtop') ? '0px' : Math.max(0, (Hh - 720 * k) / 2) + 'px'; } }
window.addEventListener('resize', () => { if (document.querySelector('.cv')) fitCentral(); });
const CVI = { home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', sq: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>', tat: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3"/>', jg: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', mk: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>', base: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>', clube: '<path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/>', neg: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>', carreira: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', mundo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>', nat: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>' };
const CVNAME = { sq: 'Elenco', tat: 'Tática', jg: 'Jogos', mk: 'Mercado', base: 'Base', clube: 'Clube', neg: 'Negócios', carreira: 'Carreira', mundo: 'Mundo', nat: 'Seleção', more: 'Mais' };
const MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'], MESN = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], DSEM = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'], DS3 = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const cvDate = (G, w, s2 = 0) => { const d = window.DATEOFWEEK ? window.DATEOFWEEK(Math.min(w, SEASON_WEEKS - 1), s2) : { d: 1, m: 0 }; const dt = new Date(G.year, d.m, d.d); return { d: d.d, m: d.m, wd: dt.getDay() }; };
const NART = {
  jogo: () => '<svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><rect width="300" height="300" fill="#0c1416"/><g fill="#2fe08a" fill-opacity=".16"><rect x="30" y="170" width="34" height="90" rx="4"/><rect x="80" y="130" width="34" height="130" rx="4"/><rect x="130" y="150" width="34" height="110" rx="4"/><rect x="180" y="90" width="34" height="170" rx="4"/><rect x="230" y="60" width="34" height="200" rx="4"/></g><path d="M47 160 L97 120 L147 140 L197 80 L247 50" stroke="#7dffc0" stroke-width="3" fill="none"/><circle cx="247" cy="50" r="6" fill="#7dffc0"/></svg>',
  estadio: () => '<svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="cvg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16352a"/><stop offset="1" stop-color="#040807"/></linearGradient></defs><rect width="300" height="300" fill="url(#cvg1)"/><g stroke="#2fe08a" stroke-opacity=".22" fill="none"><path d="M-20 210 Q150 150 320 210"/><path d="M-20 240 Q150 180 320 240"/><ellipse cx="150" cy="250" rx="120" ry="30"/></g><g fill="#ffffff" fill-opacity=".85"><rect x="40" y="60" width="4" height="70"/><rect x="256" y="60" width="4" height="70"/><circle cx="42" cy="58" r="10" fill="#fff6c8"/><circle cx="258" cy="58" r="10" fill="#fff6c8"/></g><path d="M42 58 L120 220 L0 220Z" fill="#fff6c8" fill-opacity=".08"/><path d="M258 58 L300 220 L180 220Z" fill="#fff6c8" fill-opacity=".08"/></svg>',
  titulo: () => '<svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="cvg3" cx=".7" cy=".35" r=".8"><stop offset="0" stop-color="#5a4410"/><stop offset=".55" stop-color="#16140a"/><stop offset="1" stop-color="#070605"/></radialGradient></defs><rect width="360" height="300" fill="url(#cvg3)"/><g transform="translate(245 50)" fill="none" stroke="#f4c542" stroke-width="3" stroke-opacity=".85"><path d="M0 0 H60 V22 A30 30 0 0 1 0 22 Z"/><path d="M0 8 H-14 A12 12 0 0 0 0 30 M60 8 H74 A12 12 0 0 1 60 30"/><path d="M30 52 V74 M14 74 H46 V86 H14 Z"/></g><g fill="#f4c542" fill-opacity=".5"><circle cx="40" cy="40" r="2"/><circle cx="110" cy="70" r="1.5"/><circle cx="190" cy="30" r="2"/><circle cx="330" cy="160" r="1.5"/><circle cx="210" cy="140" r="2.5"/></g></svg>',
  mercado: () => '<svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="cvg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10263a"/><stop offset="1" stop-color="#05080c"/></linearGradient></defs><rect width="300" height="300" fill="url(#cvg4)"/><g fill="none" stroke="#4cc9f0" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"><path d="M70 60h150l-30-26M230 120H80l30 26"/></g><g fill="#4cc9f0" fill-opacity=".35"><circle cx="40" cy="60" r="2"/><circle cx="260" cy="250" r="2"/><circle cx="150" cy="40" r="1.6"/></g></svg>',
  negocio: () => '<svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><rect width="300" height="300" fill="#120f1d"/><g fill="#b36bff" fill-opacity=".22"><rect x="60" y="120" width="40" height="140"/><rect x="120" y="80" width="50" height="180"/><rect x="190" y="140" width="40" height="120"/></g><path d="M40 230 L110 170 L160 190 L250 90" stroke="#d6b3ff" stroke-width="3" fill="none"/></svg>',
  torcida: () => '<svg width="100%" height="100%" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><rect width="300" height="300" fill="#1a0c0c"/><g fill="#ff5a5f" fill-opacity=".25">' + Array.from({ length: 40 }, (_, i) => `<circle cx="${(i % 10) * 32 + 10}" cy="${Math.floor(i / 10) * 34 + 170}" r="12"/>`).join('') + '</g><path d="M60 60 L60 150 M60 60 L150 80 L60 100" stroke="#ffb3b3" stroke-width="4" fill="#ff5a5f55"/></svg>',
};
NART.geral = NART.estadio; NART.crise = NART.torcida; NART.selecao = NART.mercado;

function cvTop(G, act) {
  const me = G.me, c = myClub(G); const youth = me.job.youth; const now = userFixNow(G); const nf = nextUserFix(G);
  const unread = G.inbox.filter((m) => !m.read).length; const D = cvDate(G, G.week, G.slot ? 3 : 0); const lg = G.comps[youth ? 'U20' : c.league];
  const nfo = nf ? G.clubs[nf.h === c.id ? nf.a : nf.h] : null; const nfd = nf ? cvDate(G, nf.w, (nf.s || 0) * 3) : null;
  const nav = NAV.filter(([k]) => k !== 'home' && (k !== 'nat' || me.nat) && CVI[k]);
  const pg = S.page;
  return `<div class="top">
  <div class="club" data-a="tab" data-v="clube">${crest(c, 44)}<div><b class="h">${esc((youth ? c.name + ' Sub-20' : c.name).toUpperCase())}</b><small>Téc. ${esc(me.name)} · ${esc(lg?.short || '')} ${G.year}</small></div></div>
  <div class="date" data-a="tab" data-v="jg"><small>${DSEM[D.wd]}</small><b class="h">${D.d} ${MES3[D.m]}</b></div>
  <div class="nav">${pg ? '<i class="back" data-a="back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Voltar</i>' : ''}${act === 'home' && !pg ? `<i class="on"><svg viewBox="0 0 24 24">${CVI.home}</svg>Central</i>` : `<i data-a="tab" data-v="home" title="Central"><svg viewBox="0 0 24 24">${CVI.home}</svg></i>`}${nav.map(([k]) => k === act && !pg ? `<i class="on" data-a="tab" data-v="${k}"><svg viewBox="0 0 24 24">${CVI[k]}</svg>${CVNAME[k] || ''}</i>` : `<i data-a="tab" data-v="${k}" title="${CVNAME[k] || ''}"><svg viewBox="0 0 24 24">${CVI[k]}</svg></i>`).join('')}</div>
  <div class="ib" data-a="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></div>
  <div class="ib" data-a="go" data-v="inbox"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>${unread ? '<em></em>' : ''}</div>
  <div class="pf" data-a="tloja"><span>P</span>${window.PPF ? Math.round(window.PPF.bal()) : 0}</div>
  <div class="ib sim" data-a="simper" title="Simular período"><svg viewBox="0 0 24 24"><path d="M4 6l7 6-7 6zM12 6l7 6-7 6z"/></svg></div>
  <div class="cont" data-a="continue"><div><b class="h">${now ? 'JOGAR' : 'CONTINUAR'}</b><small>${nfo ? `${DS3[nfd.wd]} · ${esc((nfo.short || nfo.name).toUpperCase())} (${nf.h === c.id ? 'C' : 'F'})` : 'AVANÇAR'}</small></div><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#04100a" stroke-width="3" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></div>
</div>`;
}
window.CENTRAL = (G) => {
  const me = G.me, c = myClub(G); const youth = me.job.youth; const now = userFixNow(G); const nf = nextUserFix(G);
  const unread = G.inbox.filter((m) => !m.read).length;
  const sq = G.players.filter((p) => p && p.club === c.id && (youth ? p.u20 : !p.u20));
  const avgAge = sq.length ? (sq.reduce((a, p) => a + p.age, 0) / sq.length).toFixed(1).replace('.', ',') : '–'; const u21 = sq.filter((p) => p.age <= 21).length; const avgOvr = Math.round(sq.reduce((a, p) => a + p.ovr, 0) / (sq.length || 1));
  const sc = (p) => (p.st?.j ? (p.st.ns || 0) / p.st.j * Math.min(1, p.st.j / 5) : 0) + p.ovr / 30 + (p.st?.g || 0) * 0.05;
  const best = sq.slice().sort((a, b) => sc(b) - sc(a))[0];
  const D = cvDate(G, G.week, G.slot ? 3 : 0);
  const lg = G.comps[youth ? 'U20' : c.league];
  const nfo = nf ? G.clubs[nf.h === c.id ? nf.a : nf.h] : null; const nfd = nf ? cvDate(G, nf.w, (nf.s || 0) * 3) : null;
  const W = window.WININFO ? (() => { try { return window.WININFO(G); } catch { return null; } })() : null;
  const offers = G.inbox.filter((m) => (m.kind === 'offer' || m.kind === 'bid') && !m.done && !m.expired).length; const decs = G.inbox.filter((m) => m.kind === 'dec' && !m.done && !m.expired);
  const scouts = (G.me.scoutRep || []).length || 0;
  const nav = NAV.filter(([k]) => k !== 'home' && (k !== 'nat' || me.nat) && CVI[k]);
  // camisa do destaque
  const kit = window.KITOF ? window.KITOF(c) : { f: c.c1, f2: c.c2, p: 0 };
  const shirt = (p) => { const k = kit; const pat = k.p === 1 ? [34, 52, 70].map((x) => `<rect x="${x}" width="9" height="140" fill="${k.f2}"/>`).join('') : k.p === 2 ? [30, 60, 90, 120].map((y) => `<rect y="${y}" width="120" height="12" fill="${k.f2}"/>`).join('') : k.p === 4 ? `<rect x="60" width="60" height="140" fill="${k.f2}"/>` : k.p === 5 ? `<rect x="47" width="26" height="140" fill="${k.f2}"/>` : k.p === 6 ? `<rect y="50" width="120" height="16" fill="${k.f2}"/>` : ''; return `<svg class="shirt" viewBox="0 0 120 140"><defs><clipPath id="cvtsh"><path d="M36 10 L50 4 Q60 14 70 4 L84 10 L114 30 L102 54 L90 47 L90 140 L30 140 L30 47 L18 54 L6 30 Z"/></clipPath></defs><g clip-path="url(#cvtsh)"><rect width="120" height="140" fill="${k.f}"/>${pat}</g><path d="M36 10 L50 4 Q60 14 70 4 L84 10 L114 30 L102 54 L90 47 L90 140 L30 140 L30 47 L18 54 L6 30 Z" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/><text x="60" y="96" text-anchor="middle" font-weight="900" font-size="40" fill="#2fe08a" stroke="#000" stroke-width="1.5">${p.num || ((sq.indexOf(p) % 23) + 1)}</text></svg>`; };
  // calendário
  const mdays = [31, (G.year % 4 ? 28 : 29), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][D.m]; const first = new Date(G.year, D.m, 1).getDay(); const prevDays = [31, 31, (G.year % 4 ? 28 : 29), 31, 30, 31, 30, 31, 31, 30, 31, 30][D.m];
  const mk = {}; for (const f of fixturesOf(G, c.id)) { const d = cvDate(G, f.w, (f.s || 0) * 3); if (d.m === D.m && f.hg == null) { const o = G.clubs[f.h === c.id ? f.a : f.h]; mk[d.d] = (o && (c.rivals || []).includes(o.id)) || /cl[aá]ssico/i.test(f.tag || '') ? 'bg' : f.h === c.id ? 'gm' : 'gmf'; } }
  let cal = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<div class="d">${x}</div>`).join('');
  for (let i = first - 1; i >= 0; i--) cal += `<div class="x">${prevDays - i}</div>`; for (let d = 1; d <= mdays; d++) cal += `<div class="${mk[d] || ''} ${d === D.d ? 'today' : ''}">${d}</div>`; const tot = first + mdays; for (let d = 1; d <= (7 - tot % 7) % 7; d++) cal += `<div class="x">${d}</div>`;
  // notícias
  const NC = S.newsCards ? S.newsCards(G, 3) : [];
  const TAGC = { clube: 'tg', voce: 'ty', rival: 'tr', mundo: 'tb', geral: 'tb' };
  const TAGT = { jogo: 'RESULTADO', mercado: 'MERCADO', titulo: 'TÍTULO', negocio: 'NEGÓCIOS', torcida: 'TORCIDA', crise: 'BASTIDORES', selecao: 'SELEÇÃO', geral: 'NOTÍCIA' };
  const SRC = [['DN', 'Diário da Bola', '#fff'], ['P', 'Rede Prancheta', '#2fe08a'], ['★', 'Bastidores', '#f4c542']];
  const split = (t) => { const m = t.match(/^(.{12,60}?)[:—–!.](\s.+)$/); if (m) return [m[1], m[2].trim()]; const cs = [...t]; return cs.length > 58 ? [cs.slice(0, 58).join('').replace(/\s\S*$/, '').replace(/[\p{Regional_Indicator}\uD800-\uDFFF]+$/u, '').trim() + '…', t] : [t, '']; };
  const newsH = NC.map((n, i) => { const big = i === 2; const [h, p] = split(n.txt); const d = cvDate(G, n.w); const tp = big ? 'titulo' : (n.topic in NART ? n.topic : 'geral'); return `<div class="nw ${big ? 'big' : ''}" data-a="newsgo" ${big ? 'style="border-color:rgba(244,197,66,.35)"' : ''}><div class="art">${(NART[tp] || NART.geral)()}</div><span class="lbl tag ${big ? 'ty' : TAGC[n.kind] || 'tg'}">${big ? 'DESTAQUE' : TAGT[n.topic] || n.kick}</span><div class="src"><i style="background:${SRC[i][2]}">${SRC[i][0]}</i>${SRC[i][1]}</div><b class="h" ${big ? 'style="color:#fff3c4"' : ''}>${esc(h)}</b>${p ? `<p>${esc(p.length > 110 ? p.slice(0, 108) + '…' : p)}</p>` : ''}<div class="ft"><span>${d.d} ${MES3[d.m].toLowerCase()} ${n.y}</span><span ${big ? 'style="color:#ffd970"' : ''}>${big ? 'Ver destaque ›' : n.kick.toLowerCase().replace(/^./, (x) => x.toUpperCase())}</span></div></div>`; }).join('') || '<div class="nw"><b class="h">Sem notícias ainda</b></div>';
  // próximas partidas
  const nexts = fixturesOf(G, c.id).filter((f) => f.hg == null && (youth ? true : G.comps[f.c]?.kind !== 'youth')).slice(0, 3);
  const fxH = nexts.map((f) => { const o = G.clubs[f.h === c.id ? f.a : f.h]; const d = cvDate(G, f.w, (f.s || 0) * 3); const isC = (c.rivals || []).includes(o.id); return `<div class="fx" data-a="club" data-v="${o.id}"><span class="ha ${f.h === c.id ? 'c' : 'f'}">${f.h === c.id ? 'C' : 'F'}</span><span class="cr">${crest(o, 30)}</span><div class="nm"><b>${esc(o.name)}${isC ? ' <span class="tag ty">CLÁSSICO</span>' : ''}</b><small>${esc(compName(f.c))} · ${esc(fixPhase(f))}</small></div><div class="hv">${DS3[d.wd]} ${String(d.d).padStart(2, '0')}/${String(d.m + 1).padStart(2, '0')}<small>${f.h === c.id ? esc(c.stadium || 'Casa') : 'Fora de casa'}</small></div></div>`; }).join('') || '<div class="fx"><small>Sem jogos marcados.</small></div>';
  // finanças
  const wk7 = window.WAGES ? window.WAGES(G, c.id) : 0; const f0 = c.fin || {}; const last = ((f0.tv || 0) + (f0.tick || 0) + (f0.spon || 0) + (f0.prize || 0) + (f0.tin || 0)) - ((f0.wages || 0) + (f0.tout || 0) + (f0.other || 0));
  // situação
  const mor = Math.round(sq.reduce((a, p) => a + (p.mor ?? 60), 0) / (sq.length || 1)); const fit = Math.round(sq.reduce((a, p) => a + (p.fit ?? 100), 0) / (sq.length || 1)); const finV = clamp(Math.round(50 + (c.money || 0) / Math.max(1e6, wk7 * 30) * 20), 3, 99);
  const B = [['🙂', 'Moral do elenco', mor, '47,224,138', '#1f9d5c,#2fe08a', 'sq'], ['💰', 'Finanças', finV, '244,197,66', '#c78c00,#f4c542', 'clube'], ['💪', 'Condição física', fit, '76,201,240', '#1b7fb0,#4cc9f0', 'sq'], youth ? ['⭐', 'Sua reputação', Math.round(me.rep), '179,107,255', '#7b3fd0,#b36bff', 'carreira'] : ['🏛️', 'Confiança da diretoria', Math.round(c.board.conf), '255,90,90', '#b23b3b,#ff7a7a', 'carreira']];
  const comp = lg; let tb = '';
  if (comp?.table?.[c.id]) { const gi = Math.max(0, (comp.groups || []).findIndex((g) => g.includes(c.id))); const tab = standings(G, comp, gi); const my = tab.indexOf(c.id); let rows = tab.slice(0, 8); if (my >= 8) rows = tab.slice(0, 7).concat([c.id]); const L = tab.length; const up = comp.up || (comp.tier === 1 ? 4 : 4); const dn = comp.down || 4; const last2 = tab[L - 1];
    if (!rows.includes(last2) && L > 9) rows.push(last2);
    tb = rows.map((id) => { const r = comp.table[id]; const pos = tab.indexOf(id) + 1; const cl = G.clubs[id]; return `<tr class="${pos <= up ? 'up4' : pos > L - dn ? 'dn4' : ''} ${id === c.id ? 'me' : ''}" data-a="club" data-v="${id}"><td>${pos}</td><td><span class="dot" style="background:${cl.c1}"></span>${esc(cl.short && cl.name.length > 13 ? cl.short : cl.name)}</td><td>${r.p}</td><td>${r.gf - r.ga > 0 ? '+' : r.gf - r.ga < 0 ? '−' : ''}${Math.abs(r.gf - r.ga)}</td><td class="p">${r.pts}</td></tr>`; }).join(''); }
  const fm = (comp?.table?.[c.id]?.form || '').slice(-5).split('').filter(Boolean);
  return `<div class="cv-bg"></div><div class="cv">
${cvTop(G, 'home')}
<div class="grid">
  <div class="col">
    <div class="card" data-a="tab" data-v="mk"><div class="mk"><div class="ico"><svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg></div><div><b class="h" style="font-size:19px">Mercado</b><div style="margin-top:3px">${W ? `<span class="tag ${W.open ? 'tg' : 'tr'}">${W.open ? `JANELA ABERTA · ${(W.left + 1) * 7} DIAS` : `JANELA FECHADA · ABRE EM ${W.next}`}</span>` : ''}</div></div></div>
      <div class="mkt">${decs.length ? `<b style="color:#ffd970">${decs.length} decisão(ões)</b> esperando você · ` : ''}${offers ? `<b style="color:#fff">${offers} proposta(s)</b> na mesa` : 'Nenhuma proposta nova'}${scouts ? ` · ${scouts} relatório(s) de olheiro` : ''}</div></div>
    <div class="tiles"><div class="card tile" data-a="tab" data-v="sq"><div class="l">IDADE MÉDIA</div><div class="n">${avgAge}<small>anos</small></div><div class="s">${u21} com até 21</div></div><div class="card tile" data-a="tab" data-v="sq"><div class="l">ELENCO</div><div class="n">${sq.length}<small>jog.</small></div><div class="s">Overall médio ${avgOvr}</div></div></div>
    ${best ? `<div class="card star" data-a="player" data-v="${best.id}" style="--k1:${kit.f}">${shirt(best)}<div class="cvovr"><small>OVR</small><b>${best.ovr}</b></div><div class="who"><small>★ DESTAQUE DO ELENCO</small><b class="h" ${shortName(best.n).length > 11 ? 'style="font-size:21px"' : ''}>${FLAG[best.nat] ? FLAG[best.nat].replace('width="16" height="11"', 'width="24" height="16"') : ''} ${esc(shortName(best.n).toUpperCase())}</b><span>${{ GOL: 'Goleiro', LD: 'Lateral', LE: 'Lateral', ZAG: 'Zagueiro', VOL: 'Volante', MC: 'Meia', MEI: 'Meia', PE: 'Ponta', PD: 'Ponta', ATA: 'Atacante' }[best.pos] || best.pos} · ${best.age} anos · ${best.st?.g || 0} gols</span></div></div>` : ''}
    <div class="card" style="flex:1" data-a="tab" data-v="jg"><div class="kh">Agenda · ${MESN[D.m]}<a data-a="tab" data-v="jg">Ver tudo ›</a></div><div class="cal">${cal}</div><div class="cvleg"><span><i style="background:rgba(47,224,138,.5)"></i>Casa</span><span><i style="background:rgba(255,255,255,.25)"></i>Fora</span><span><i style="background:#f4c542"></i>Clássico</span></div></div>
  </div>
  <div class="col">
    <div class="card" style="padding:12px"><div class="kh" style="margin-bottom:10px" data-a="newsgo">Notícias<a data-a="newsgo">Abrir jornal ›</a></div><div class="dots" data-a="newsgo"><i class="on"></i><i></i><i></i></div><div class="news">${newsH}</div></div>
    <div class="row2">
      <div class="card"><div class="kh" data-a="tab" data-v="jg">Próximas partidas<a data-a="tab" data-v="jg">Calendário ›</a></div>${fxH}<div class="btnw" data-a="tab" data-v="jg">Ver calendário completo</div></div>
      <div class="card fin" data-a="tab" data-v="clube"><div class="kh">Finanças<a>Balanço ›</a></div><small>Saldo do clube</small><div class="big ${c.money < 0 ? 'dn' : ''}">${money(c.money)}</div>
        <div class="fl"><i>⇄</i>Teto da folha<span class="up">${money(window.WAGEB ? window.WAGEB(G, c) : 0)}</span></div><div class="fl"><i>👥</i>Folha salarial / semana<span>${money(wk7)}</span></div><div class="fl"><i>📈</i>Resultado da temporada<span class="${last >= 0 ? 'up' : 'dn'}">${last >= 0 ? '+ ' : '− '}${money(Math.abs(last))}</span></div></div>
    </div>
  </div>
  <div class="col">
    <div class="card"><div class="kh" data-a="tab" data-v="clube">Situação do clube</div>${B.map(([ic, l, v, rgb, gr, tb2]) => `<div class="cvbar" data-a="tab" data-v="${tb2}"><div class="ic" style="background:rgba(${rgb},.18)">${ic}</div><div class="t">${l}<div><i style="width:${v}%;background:linear-gradient(90deg,${gr})"></i></div></div><b>${v}</b></div>`).join('')}
      <div class="cvmeta" data-a="tab" data-v="carreira"><small>META DA TEMPORADA</small><b>${esc(me.obj?.text || (youth ? 'Revelar talentos' : '—'))}</b></div>
      <div data-a="tab" data-v="jg" style="display:flex;align-items:center;margin-top:10px;font:700 11.5px system-ui;color:#b9cbc4">Forma atual<div class="cvform">${fm.length ? fm.map((x) => `<i class="${x}">${x}</i>`).join('') : '<span style="color:#8fa59d">—</span>'}</div></div></div>
    <div class="card" style="flex:1"><div class="kh" data-a="tab" data-v="jg">${esc(comp?.short || 'Liga')} · Classificação<a data-a="tab" data-v="jg">Tabela ›</a></div><table><tr><th>#</th><th>CLUBE</th><th>J</th><th>SG</th><th>PTS</th></tr>${tb}</table><div class="cvleg"><span><i style="background:#2fe08a"></i>${comp?.tier === 1 ? 'Libertadores/Champions' : 'Acesso'}</span><span><i style="background:#ff5a5a"></i>Rebaixamento</span></div></div>
  </div>
</div></div>`;
};
