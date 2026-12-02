// Carreira de Jogador — telas
import { S, H, PAGES, toast, openSheet, closeSheet, replaceSheet, save, render, wk } from './app.js';
import { esc, money, clamp } from '../util.js';
import { crest } from './art.js';
import { ARCH, ORIG, PERSONAS, PERK_FX, TRAIN, peneira, createPc, pcStep, pcFixNow, pcNext, me, calcOvr, potRange, lvlNeed, attrList, attrCost, spend, acceptOffer, rejectOffer, askTransfer, setDream, negotiate, retire, toCoach, sync, pcPerf } from '../engine/pc.js';
import { lineupFor } from '../engine/game.js';
import { standings } from '../engine/season.js';
import { setupPc, launchLive } from './live.js';
import { kitOf } from '../data/kits.js';
import { NATIONS } from '../data/nations.js';
import { SET } from '../settings.js';
import { flagSvg } from './flags.js';
window.__PERK = PERK_FX; window.__PCPERF = pcPerf; window.__S = S; window.__H = H;

const app = () => document.getElementById('app');
const NATS = ['BR', 'AR', 'UY', 'CO', 'PT', 'ES', 'FR', 'IT', 'DE', 'EN', 'NL'];
const ALLN = [...new Set(NATS.concat(Object.keys(NATIONS)))].filter((c) => NATIONS[c]);
const natChips = (w) => { const q = (w.natQ || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return ALLN.filter((c) => !q || (NATIONS[c].name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)).map((c) => `<span class="${w.nat === c ? 'on' : ''}" data-a="pcwset" data-v="nat:${c}">${flag(c)} ${esc(NATIONS[c]?.name || c)}</span>`).join('') || '<small class="pc-mut">Nenhum país com esse nome.</small>'; };
const POSN = { GOL: 'Goleiro', ZAG: 'Zagueiro', LD: 'Lateral dir.', LE: 'Lateral esq.', VOL: 'Volante', MC: 'Meio-campo', MEI: 'Meia', PE: 'Ponta esq.', PD: 'Ponta dir.', ATA: 'Atacante' };
const flag = (c) => flagSvg(c, 18);
const fmtM = (v) => money(v);

// ===================== camisa =====================
function shirt(pc, size = 150) {
  const c = S.G?.clubs?.[pc.cid]; const k = c ? kitOf(c) : { p: 0, f: '#1c2a25', f2: '#2fe08a', f3: '#2fe08a', s: '#fff' };
  const id = 'sh' + Math.random().toString(36).slice(2, 7); let pat = '';
  if (k.p === 1) pat = [1, 3, 5].map((i) => `<rect x="${i * 17}" width="17" height="120" fill="${k.f2}"/>`).join('');
  else if (k.p === 2) pat = [1, 3, 5, 7].map((i) => `<rect y="${i * 14}" width="120" height="14" fill="${k.f2}"/>`).join('');
  else if (k.p === 3) pat = `<polygon points="14,8 36,8 108,104 86,104" fill="${k.f2}"/>`;
  else if (k.p === 4) pat = `<rect x="60" width="60" height="120" fill="${k.f2}"/>`;
  else if (k.p === 5) pat = `<rect x="47" width="26" height="120" fill="${k.f2}"/>`;
  else if (k.p === 6) pat = `<rect y="38" width="120" height="15" fill="${k.f2}"/>`;
  else if (k.p === 7) pat = `<polygon points="28,12 60,46 92,12 92,26 60,60 28,26" fill="${k.f2}"/>`;
  else if (k.p === 8) pat = [1, 2, 4, 5].map((i) => `<rect x="${i * 13}" width="13" height="120" fill="${i % 3 === 1 ? k.f2 : k.f3}"/>`).join('');
  // corpo largo e curto, mangas abertas, gola em V — proporção de camisa de verdade
  const P = 'M40 6 Q60 18 80 6 L98 11 Q108 15 116 32 L102 44 L94 38 L95 104 Q60 110 25 104 L26 38 L18 44 L4 32 Q12 15 22 11 Z';
  const tc = /^#(f|e|d)/i.test(k.f) && k.p !== 1 ? '#0b1210' : '#ffffff';
  return `<svg width="${size}" height="${Math.round(size * 0.95)}" viewBox="0 0 120 114"><defs><clipPath id="${id}"><path d="${P}"/></clipPath><linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs><g clip-path="url(#${id})"><rect width="120" height="120" fill="${k.f}"/>${pat}<rect width="120" height="120" fill="url(#${id}g)"/><path d="M40 6 Q60 18 80 6 L76 6 Q60 24 44 6 Z" fill="${k.s || '#fff'}" opacity=".85"/><path d="M4 32 L18 44 M116 32 L102 44" stroke="${k.s || '#fff'}" stroke-width="3" opacity=".7"/></g><path d="${P}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.4"/>
  <text x="60" y="40" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="10" letter-spacing=".5" fill="${tc}" stroke="#000" stroke-width=".4">${esc(pc.short)}</text><text x="60" y="80" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="36" fill="${tc}" stroke="#000" stroke-width="1.2">${pc.num}</text></svg>`;
}

// ===================== criação =====================
H.pcnew = () => { S.pcw = { step: 1, name: '', short: '', nat: 'BR', num: 29, pos: 'ATA', foot: 'dir', h: 'medio', hcm: 178, natQ: '', arch: 'velocista', origin: 'zero', diff: 1, lances: 1, view: SET.view3d || '3d' }; wiz(); };
function wiz() {
  const w = S.pcw; const steps = ['Identidade', 'Estilo de jogo', 'Origem e peneira', 'Configurações'];
  const prevAt = {}; { const A = ARCH[w.arch]; for (const [k] of (w.pos === 'GOL' ? [['ref'], ['pos'], ['mao']] : [['vel'], ['fin'], ['dri']])) prevAt[k] = 55 + (A?.a[k] || 0); }
  let body = '';
  if (w.step === 1) body = `
    <div class="pcw-f"><label>NOME COMPLETO</label><input id="pcwn" maxlength="24" value="${esc(w.name)}" placeholder="Ex.: Davi Rocha" data-in="pcwname"></div>
    <div class="pcw-f"><label>NOME NA CAMISA</label><input id="pcws" maxlength="12" value="${esc(w.short)}" placeholder="Ex.: ROCHA" data-in="pcwshort" style="text-transform:uppercase"></div>
    <div class="pcw-f"><label>NÚMERO DA CAMISA (1 A 99)</label><div class="pcw-num"><button data-a="pcwnum" data-v="-1">−</button><input id="pcwnumi" type="number" min="1" max="99" inputmode="numeric" value="${w.num}" data-in="pcwnumin"><button data-a="pcwnum" data-v="1">+</button></div></div>
    <div class="pcw-f"><label>NACIONALIDADE · ${ALLN.length} PAÍSES</label><input class="pcw-q" placeholder="Buscar país…" value="${esc(w.natQ || '')}" data-in="pcwnatq"><div class="pcw-chips pcw-nats" id="pcwnats">${natChips(w)}</div></div>`;
  else if (w.step === 2) { const arcs = Object.entries(ARCH).filter(([, a]) => a.pos.includes(w.pos)); if (!arcs.some(([k]) => k === w.arch)) w.arch = arcs[0]?.[0];
    body = `<div class="pcw-f"><label>POSIÇÃO</label><div class="pcw-pos">${Object.entries(POSN).map(([k, n]) => `<div class="${w.pos === k ? 'on' : ''}" data-a="pcwset" data-v="pos:${k}"><b>${k}</b><small>${n}</small></div>`).join('')}</div></div>
    <div class="pcw-row"><div class="pcw-f"><label>PERNA BOA</label><div class="pcw-chips">${[['dir', 'Destro'], ['esq', 'Canhoto'], ['amb', 'Ambidestro']].map(([k, n]) => `<span class="${w.foot === k ? 'on' : ''}" data-a="pcwset" data-v="foot:${k}">${n}</span>`).join('')}</div></div>
    <div class="pcw-f"><label>ALTURA</label><div class="pcw-h"><input type="range" min="160" max="205" value="${w.hcm}" data-in="pcwh"><b id="pcwhv">${(w.hcm / 100).toFixed(2).replace('.', ',')} m</b></div><small class="pc-mut" id="pcwhd">${w.hcm >= 188 ? 'Alto: mais força e jogo aéreo, menos agilidade' : w.hcm <= 170 ? 'Baixo: mais drible e arrancada, menos força' : 'Altura equilibrada'}</small></div></div>
    <div class="pcw-f"><label>ARQUÉTIPO (DEFINE ATRIBUTOS E HABILIDADES)</label><div class="pcw-arch">${arcs.map(([k, a]) => `<div class="${w.arch === k ? 'on' : ''}" data-a="pcwset" data-v="arch:${k}"><b>${a.ic} ${a.n}</b><small>${a.d}</small><em>${a.perks.slice(0, 2).join(' · ')}</em></div>`).join('')}</div></div>`; }
  else if (w.step === 3) body = w.clubs ? `<div class="pcw-f"><label>PENEIRA · ESTES CLUBES QUEREM VOCÊ</label><div class="pcw-clubs">${w.clubs.map((id) => { const c = w.G.clubs[id]; const lg = w.G.comps[c.league]; const ch = clamp(Math.round(90 - (c.rep - 30) * 0.9), 10, 90); return `<div class="${w.club === id ? 'on' : ''}" data-a="pcwset" data-v="club:${id}">${crest(c, 40)}<div><b>${esc(c.name)}</b><small>${esc(lg?.name || '')}</small><em>Chance de jogar: <i style="color:${ch > 60 ? '#7dffc0' : ch > 35 ? '#ffd970' : '#ff8f8f'}">${ch > 60 ? 'alta' : ch > 35 ? 'média' : 'baixa'}</i></em></div></div>`; }).join('')}</div><button class="pcw-link" data-a="pcwrepen">↺ Fazer outra peneira</button></div>`
    : `<div class="pcw-f"><label>HISTÓRIA DE ORIGEM</label><div class="pcw-arch">${Object.entries(ORIG).map(([k, o]) => `<div class="${w.origin === k ? 'on' : ''}" data-a="pcwset" data-v="origin:${k}"><b>${o.ic} ${o.n}</b><small>${o.d}</small></div>`).join('')}</div></div>`;
  else body = `<div class="pcw-f"><label>DIFICULDADE</label><div class="pcw-chips">${['Fácil', 'Normal', 'Difícil'].map((n, i) => `<span class="${w.diff === i ? 'on' : ''}" data-a="pcwset" data-v="diff:${i}">${n}</span>`).join('')}</div></div>
    <div class="pcw-f"><label>LANCES DECISIVOS POR JOGO</label><div class="pcw-chips">${['Poucos (2)', 'Normal (4)', 'Muitos (6)'].map((n, i) => `<span class="${w.lances === i ? 'on' : ''}" data-a="pcwset" data-v="lances:${i}">${n}</span>`).join('')}</div></div>
    <div class="pcw-f"><label>PARTIDA</label><div class="pcw-chips">${[['3d', '3D'], ['2d', '2D']].map(([k, n]) => `<span class="${w.view === k ? 'on' : ''}" data-a="pcwset" data-v="view:${k}">${n}</span>`).join('')}</div></div>
    <div class="pcw-note">Na partida, o jogo pausa nos seus momentos: você escolhe o que fazer e acerta o tempo do lance.</div>`;
  const pcPrev = { short: (w.short || 'NOME').toUpperCase(), num: w.num, cid: w.club };
  const btn = w.step < 3 ? `<button class="pcw-go" data-a="pcwnext">PRÓXIMO ›</button>` : w.step === 3 ? (w.clubs ? `<button class="pcw-go" data-a="pcwnext" ${w.club == null ? 'disabled' : ''}>PRÓXIMO ›</button>` : `<button class="pcw-go" data-a="pcwpen">FAZER A PENEIRA ›</button>`) : `<button class="pcw-go" data-a="pcwstart">COMEÇAR CARREIRA ›</button>`;
  app().innerHTML = `<div class="pcw"><div class="pcw-l"><div class="pcw-h"><b>CARREIRA DE JOGADOR</b><span>Crie sua lenda a partir dos 16 anos</span><button class="pcw-x" data-a="pcwback">${w.step > 1 ? '‹ Voltar' : '✕ Sair'}</button></div>
    <div class="pcw-steps">${steps.map((t, i) => `<span class="${i + 1 < w.step ? 'ok' : i + 1 === w.step ? 'on' : ''}">${i + 1} · ${t}${i + 1 < w.step ? ' ✔' : ''}</span>`).join('')}</div><div class="pcw-body">${body}</div></div>
    <div class="pcw-r"><div class="pcw-ovr">${w.pos === 'GOL' ? 54 : 55}<small>${w.pos} · ${{ dir: 'DESTRO', esq: 'CANHOTO', amb: 'AMBIDESTRO' }[w.foot]}</small></div><div class="pcw-pot">POTENCIAL<b>??</b>descubra jogando</div>
    ${w.G && w.club != null ? (S.G = w.G, shirt({ ...pcPrev, cid: w.club }, 130)) : shirt({ ...pcPrev, cid: null }, 130)}<b class="pcw-nm">${esc(w.name || 'Seu nome')}</b><small>${flag(w.nat)} ${ARCH[w.arch]?.ic || ''} ${ARCH[w.arch]?.n || ''} · ${ORIG[w.origin].n}</small>
    <div class="pcw-at">${Object.entries(prevAt).map(([k, v]) => `<div><b>${v}</b><small>${k.toUpperCase()}</small></div>`).join('')}</div>${btn}</div></div>`;
  if (!(w.G && w.club != null)) S.G = null;
}
H.pcwname = (v) => { S.pcw.name = v; if (!S.pcw.shortT) { S.pcw.short = (v.trim().split(/\s+/).slice(-1)[0] || '').toUpperCase().slice(0, 12); const e = document.getElementById('pcws'); if (e) e.value = S.pcw.short; } document.querySelector('.pcw-nm').textContent = v || 'Seu nome'; };
H.pcwnatq = (v) => { S.pcw.natQ = v; const e = document.getElementById('pcwnats'); if (e) e.innerHTML = natChips(S.pcw); };
H.pcwnumin = (v, el) => { let n = Math.round(+v); if (!n) return; n = clamp(n, 1, 99); S.pcw.num = n; const t = document.querySelector('.pcw-r svg text:last-of-type'); if (t) t.textContent = n; if (+el.value !== n && el.value !== '') el.value = n; };
H.pcwnum = (v) => { S.pcw.num = clamp((S.pcw.num || 1) + +v, 1, 99); wiz(); };
H.pcwh = (v) => { const w = S.pcw; w.hcm = +v; w.h = w.hcm >= 188 ? 'alto' : w.hcm <= 170 ? 'baixo' : 'medio'; const b = document.getElementById('pcwhv'); if (b) b.textContent = (w.hcm / 100).toFixed(2).replace('.', ',') + ' m'; const d = document.getElementById('pcwhd'); if (d) d.textContent = w.hcm >= 188 ? 'Alto: mais força e jogo aéreo, menos agilidade' : w.hcm <= 170 ? 'Baixo: mais drible e arrancada, menos força' : 'Altura equilibrada'; };
H.pcwshort = (v) => { S.pcw.short = v.toUpperCase(); S.pcw.shortT = true; };
H.pcwset = (v) => { const i = v.indexOf(':'); const k = v.slice(0, i), x = v.slice(i + 1); S.pcw[k] = ['num', 'diff', 'lances', 'club'].includes(k) ? +x : x; if (k === 'pos') S.pcw.arch = null; wiz(); };
H.pcwback = () => { const w = S.pcw; if (w.step === 3 && w.clubs) { w.clubs = null; w.club = null; w.G = null; return wiz(); } if (w.step > 1) { w.step--; return wiz(); } S.pcw = null; location.reload(); };
H.pcwnext = () => { const w = S.pcw; if (w.step === 1 && (w.name.trim().length < 3 || !w.short.trim())) { toast('Escreva o nome e o nome na camisa.'); return; } if (w.step === 3 && w.club == null) return; w.step++; wiz(); };
H.pcwpen = () => { const w = S.pcw; app().querySelector('.pcw-go').textContent = 'Montando o mundo…'; setTimeout(() => { const r = peneira({ ct: ['BR', 'AR', 'PT', 'ES', 'FR', 'IT', 'DE', 'EN', 'NL', 'BE', 'TR'].includes(w.nat) ? w.nat : 'BR', origin: w.origin }); w.G = r.G; w.clubs = r.clubs; w.club = null; wiz(); }, 40); };
H.pcwrepen = () => { S.pcw.clubs = null; S.pcw.G = null; H.pcwpen(); };
H.pcwstart = () => {
  const w = S.pcw; const G = w.G; SET.view3d = w.view;
  try { createPc(G, { name: w.name.trim(), short: w.short.trim(), nat: w.nat, num: w.num, pos: w.pos, foot: w.foot, h: w.h, hcm: w.hcm, arch: w.arch, origin: w.origin, club: w.club, diff: w.diff, lances: w.lances }); }
  catch (e) { console.error(e); toast('Erro ao criar: ' + e.message); return; }
  S.G = G; S.pcw = null; S.pcTab = 'home'; save(true); render();
  setTimeout(() => moment('✍️', 'CONTRATO ASSINADO!', `${esc(G.pc.name)} é jogador do ${esc(G.clubs[G.pc.cid].name)}. Agora é com você.`), 300);
};

// ===================== central =====================
const TABS = [['home', 'Início', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'], ['treino', 'Treino', 'M6 12h12M4 9v6M20 9v6M2 11v2M22 11v2'], ['evo', 'Evolução', 'M3 17l6-6 4 4 8-8M14 7h7v7'], ['mercado', 'Mercado', 'M7 7h11l-3-3M17 17H6l3 3'], ['carreira', 'Carreira', 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z'], ['vida', 'Vida', 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z'], ['sel', 'Seleção', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18']];
PAGES.__pc = pcRender;
export function pcRender() {
  const G = S.G, pc = G.pc; if (!pc) return; sync(G); const p = me(G); const c = G.clubs[pc.cid];
  const unread = G.inbox.filter((m) => !m.read).length; const nx = pcNext(G)[0];
  const tab = S.pcTab || 'home'; let body = '';
  try { body = ({ home: vHome, treino: vTreino, evo: vEvo, mercado: vMercado, carreira: vCarreira, vida: vVida, sel: vSel }[tab] || vHome)(G); } catch (e) { console.error(e); body = `<div class="card">Erro: ${esc(e.message)}</div>`; }
  const nxo = nx ? G.clubs[nx.h === pc.cid ? nx.a : nx.h] : null;
  app().innerHTML = `<div class="pc"><div class="pc-top">
    <div class="pc-club">${crest(c, 40)}<div><b>${esc(pc.name.toUpperCase())}</b><small>${POSN[pc.pos]} · ${esc(c.name)} · ${p.age} anos</small></div></div>
    <div class="pc-date"><small>${G.year}</small><b>${wk(G.week)}</b></div>
    <nav class="pc-nav">${TABS.map(([k, n, d]) => `<button class="${tab === k ? 'on' : ''}" data-a="pctab" data-v="${k}" title="${n}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${tab === k ? `<span>${n}</span>` : ''}${k === 'evo' && pc.pts ? '<em></em>' : ''}${k === 'mercado' && pc.offers.length ? '<em></em>' : ''}</button>`).join('')}</nav>
    <button class="pc-ib" data-a="pcinbox"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>${unread ? `<em>${unread}</em>` : ''}</button>
    <button class="pc-ib" data-a="pcmenu" title="Menu"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button>
    <button class="pc-cont" data-a="pcont"><div><b>CONTINUAR</b><small>${pcFixNow(G) ? 'DIA DE JOGO' : nxo ? `${wk(nx.w)} · ${esc(nxo.short || nxo.name)}` : 'AVANÇAR'}</small></div><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div><div class="pc-body">${body}</div></div>`;
}
H.pctab = (v) => { S.pcTab = v; pcRender(); };
H.pcmenu = () => openSheet(`<h2>Menu</h2><div class="list"><div class="li tap" data-a="tomenu">🏠 Voltar para a tela inicial (salva)</div>${me(S.G).age >= 33 ? '<div class="li tap" data-a="pcretask">👋 Encerrar a carreira</div>' : ''}<div class="li tap" data-a="pcsetx">⚙️ Lances por jogo, dificuldade e simulação</div></div>`);
H.pcsetx = () => { const pc = S.G.pc; replaceSheet(`<h2>Configurações</h2><div class="pcw-f"><label>LANCES DECISIVOS</label><div class="pcw-chips">${['Poucos', 'Normal', 'Muitos'].map((n, i) => `<span class="${pc.set.lances === i ? 'on' : ''}" data-a="pcsetv" data-v="lances:${i}">${n}</span>`).join('')}</div></div><div class="pcw-f"><label>DIFICULDADE</label><div class="pcw-chips">${['Fácil', 'Normal', 'Difícil'].map((n, i) => `<span class="${pc.set.diff === i ? 'on' : ''}" data-a="pcsetv" data-v="diff:${i}">${n}</span>`).join('')}</div></div><div class="pcw-f"><label>PARTIDA</label><div class="pcw-chips">${[['3d', '3D'], ['2d', '2D']].map(([k, n]) => `<span class="${(SET.view3d || '3d') === k ? 'on' : ''}" data-a="pcsetv" data-v="view:${k}">${n}</span>`).join('')}</div></div><div class="pcw-f"><label>JOGOS</label><div class="pcw-chips"><span class="${!pc.set.auto ? 'on' : ''}" data-a="pcsetv" data-v="auto:0">Perguntar antes (jogar ou simular)</span><span class="${pc.set.auto ? 'on' : ''}" data-a="pcsetv" data-v="auto:1">Simular sempre</span></div></div>`); };
H.pcsetv = (v) => { const [k, x] = v.split(':'); if (k === 'view') SET.view3d = x; else if (k === 'auto') S.G.pc.set.auto = x === '1'; else S.G.pc.set[k] = +x; save(); H.pcsetx(); };

function card(pc, p, G) {
  const [lo, hi] = potRange(G); const up = new Set((pc.trainUp || []).filter((x) => x.w >= G.week - 3).map((x) => x.k));
  return `<div class="pc-card"><div class="pc-ct"><div class="pc-ovr">${p.ovr}<small>${pc.pos} · ${{ dir: 'DESTRO', esq: 'CANHOTO', amb: 'AMBIDESTRO' }[pc.foot]}</small></div><div class="pc-pot"><small>POTENCIAL</small><b>${lo}–${hi}</b><small>${flag(pc.nat)} ${esc(NATIONS[pc.nat]?.name || '')}</small></div></div>
  <div class="pc-shirt">${shirt(pc, 140)}</div><div class="pc-nm"><b>${esc(pc.name.toUpperCase())}</b><span>${ARCH[pc.arch].ic} ${ARCH[pc.arch].n} · ${pc.role}</span></div>
  <div class="pc-at">${attrList(pc).map(([k, n]) => `<div class="${up.has(k) ? 'up' : ''}"><b>${pc.at[k]}</b><small>${n.slice(0, 3).toUpperCase()}${up.has(k) ? ' ▲' : ''}</small></div>`).join('')}</div>
  <div class="pc-xp"><div><span>Nível ${pc.lvl}</span><span>${pc.xp} / ${lvlNeed(pc)} XP</span></div><i><b style="width:${Math.round(pc.xp / lvlNeed(pc) * 100)}%"></b></i></div>
  ${pc.pts ? `<button class="pc-pts" data-a="pctab" data-v="evo">⭐ ${pc.pts} pontos para evoluir</button>` : ''}</div>`;
}
function vHome(G) {
  const pc = G.pc, p = me(G); const s = pc.season; const avg = s.j ? s.ns / s.j : 0; const nx = pcNext(G).slice(0, 3);
  const trustTxt = pc.role === 'Titular' ? 'Você é titular. Mantenha as boas notas para não perder a vaga.' : pc.trust >= 55 ? 'O técnico confia em você: mais 1 ou 2 boas notas e você vira titular.' : pc.trust >= 35 ? 'Você está na briga. Treine forte e aproveite os minutos que entrar.' : 'O técnico ainda não confia em você. Treine e espere sua chance.';
  const lg = G.comps[G.clubs[pc.cid].league]; let tb = '';
  try { let gi = 0; if (lg.groups) gi = Math.max(0, lg.groups.findIndex((g) => g.includes(pc.cid))); const st = standings(G, lg, gi); const i = st.indexOf(pc.cid); const rows = st.slice(0, 5); if (i >= 5) rows.push(pc.cid); tb = rows.map((id) => { const r = lg.table[id] || {}; return `<tr class="${id === pc.cid ? 'me' : ''}"><td>${st.indexOf(id) + 1}</td><td>${esc(G.clubs[id].short || G.clubs[id].name)}</td><td>${r.p ?? 0}</td><td class="p">${r.pts ?? 0}</td></tr>`; }).join(''); } catch (e) { console.warn(e); }
  const agentMsg = G.inbox.find((m) => m.kind === 'pc');
  const myNews = G.news.filter((n) => n.txt.includes(pc.name) || (pc.short && n.txt.includes(pc.short))).slice(0, 3);
  return `<div class="pc-g3"><div class="pc-col">${card(pc, p, G)}</div>
  <div class="pc-col">
    <div class="pc-box"><div class="pc-kh">Temporada ${G.year}<a data-a="pctab" data-v="carreira">Estatísticas ›</a></div><div class="pc-st"><div><b>${s.j}</b><small>JOGOS</small></div><div><b style="color:#7dffc0">${s.g}</b><small>GOLS</small></div><div><b>${s.a}</b><small>ASSIST.</small></div><div><b style="color:#ffd970">${avg ? avg.toFixed(1).replace('.', ',') : '–'}</b><small>NOTA MÉDIA</small></div></div>
      <div class="pc-role"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="21" class="bg"/><circle cx="26" cy="26" r="21" class="fg" style="stroke-dashoffset:${132 - 132 * pc.trust / 100}"/><text x="26" y="31" text-anchor="middle">${Math.round(pc.trust)}</text></svg><div><b>${pc.role}</b><span>${trustTxt}</span></div></div></div>
    <div class="pc-box"><div class="pc-kh">Próximos jogos<a data-a="pcont">Continuar ›</a></div>${nx.map((f) => { const o = G.clubs[f.h === pc.cid ? f.a : f.h]; return `<div class="pc-fx">${crest(o, 26)}<div><b>${esc(o.name)}</b><small>${esc(G.comps[f.c]?.name || '')} · ${f.h === pc.cid ? 'Casa' : 'Fora'}</small></div><span>${wk(f.w)}</span></div>`; }).join('') || '<div class="pc-mut">Sem jogos marcados.</div>'}
      ${pc.mobj ? `<div class="pc-obj">🎯 Objetivo do técnico no próximo jogo: <b>${esc(pc.mobj.t)}</b></div>` : ''}</div>
    <div class="pc-box"><div class="pc-kh">Metas da temporada</div>${(pc.sobj || []).map((o) => { const v = o.k === 'g' ? s.g : o.k === 'a' ? s.a : o.k === 'j' ? s.j : avg; const pct = Math.min(100, Math.round(v / o.v * 100)); return `<div class="pc-goal"><span>${esc(o.t)}</span><i><b style="width:${pct}%"></b></i><em>${o.k === 'nota' ? (v ? v.toFixed(1) : '–') : v}/${o.v}</em></div>`; }).join('')}</div>
  </div>
  <div class="pc-col">
    <div class="pc-box"><div class="pc-kh">Seu empresário</div><div class="pc-ag"><div class="pc-av">${pc.agent.n.split(' ').map((x) => x[0]).join('')}</div><div><b>${esc(pc.agent.n)}</b><small>${pc.agent.dream ? `Interesse do clube dos sonhos: ${pc.agent.inter}%` : 'Ainda não sabe o seu clube dos sonhos'}</small></div></div>
      <div class="pc-quote">“${esc(agentMsg ? agentMsg.body.slice(0, 150) : 'Jogue bem que as portas se abrem.')}”</div>${pc.offers.length ? `<button class="pc-btn pri" data-a="pctab" data-v="mercado">📨 ${pc.offers.length} proposta(s) na mesa</button>` : ''}</div>
    <div class="pc-box"><div class="pc-kh">${esc(lg?.name || 'Liga')}</div><table class="pc-tb"><tr><th>#</th><th>CLUBE</th><th>J</th><th>PTS</th></tr>${tb}</table></div>
    <div class="pc-box"><div class="pc-kh">Na imprensa</div>${myNews.length ? myNews.map((n) => `<div class="pc-news">${esc(n.txt)}</div>`).join('') : `<div class="pc-mut">${pc.last ? `Última partida: nota ${pc.last.nota ?? '–'} contra o ${esc(pc.last.vs)}.` : 'Ninguém fala de você ainda. Mude isso em campo.'}</div>`}</div>
  </div></div>`;
}
function vTreino(G) {
  const pc = G.pc; const t = pc.train; const p = me(G);
  const opts = Object.entries(TRAIN).filter(([k]) => (pc.pos === 'GOL' ? ['gk', 'fis', 'equilibrado', 'descanso'] : ['fin', 'pas', 'dri', 'fis', 'def', 'equilibrado', 'descanso']).includes(k));
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">Foco do treino da semana</div><div class="pc-tr">${opts.map(([k, [ic, n, at]]) => `<div class="${t.foco === k ? 'on' : ''}" data-a="pctrain" data-v="foco:${k}"><i>${ic}</i><b>${n}</b><small>${k === 'descanso' ? 'recupera o físico' : at.length ? '+' + at.map((x) => x.toUpperCase()).join(' +') : 'XP geral'}</small></div>`).join('')}</div>
    <div class="pc-kh" style="margin-top:12px">Intensidade</div><div class="pcw-chips">${['Leve', 'Normal', 'Intenso'].map((n, i) => `<span class="${t.int === i ? 'on' : ''}" data-a="pctrain" data-v="int:${i}">${n}</span>`).join('')}</div>
    <div class="pc-mut" style="margin-top:8px">Intenso dá mais XP e chance de subir atributo, mas cansa e pode lesionar (físico atual: ${Math.round(p.fit)}%).</div></div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh">Desafio de treino</div><div class="pc-mut">Acerte o alvo no tempo certo e ganhe bônus nos lances decisivos do próximo jogo.</div>${t.done ? `<div class="pc-obj">✅ Feito esta semana · bônus de ${Math.round((t.bonus || 0) * 100)}% no próximo jogo</div>` : '<button class="pc-btn pri" data-a="pcdrill">🎯 Fazer o desafio</button>'}</div>
  <div class="pc-box"><div class="pc-kh">Últimos treinos</div>${(pc.trainLog || []).slice(0, 6).map((x) => `<div class="pc-fx"><div><b>${esc(x.foco)}</b><small>${wk(x.w)}</small></div><span>+${x.xp} XP</span></div>`).join('') || '<div class="pc-mut">Ainda sem treinos.</div>'}${(pc.trainUp || []).slice(0, 3).map((x) => `<div class="pc-obj">▲ ${x.k.toUpperCase()} subiu no treino</div>`).join('')}</div></div></div>`;
}
H.pctrain = (v) => { const [k, x] = v.split(':'); S.G.pc.train[k] = k === 'int' ? +x : x; save(); pcRender(); };
H.pcdrill = () => {
  const el = document.createElement('div'); el.className = 'pcl drill'; document.body.appendChild(el); let hits = 0, n = 0;
  const round = () => { if (n >= 3) { const b = hits / 3 * 0.08; S.G.pc.train.done = true; S.G.pc.train.bonus = b; el.innerHTML = `<div class="pcl-res ${hits >= 2 ? 'ok' : 'bad'}"><b>${hits}/3 ACERTOS</b><small>Bônus de ${Math.round(b * 100)}% nos lances do próximo jogo.</small></div>`; setTimeout(() => { el.remove(); save(); pcRender(); }, 1600); return; }
    n++; const z0 = 20 + Math.random() * 55, zw = 12;
    el.innerHTML = `<div class="pcl-top"><small>DESAFIO DE TREINO · ${n}/3</small><b>ACERTE O ALVO!</b><span>Toque quando o marcador estiver no verde.</span></div><div class="pcl-acts"><div class="pcl-bar"><div class="pcl-zg" style="left:${z0}%;width:${zw}%"></div><i id="dmk"></i></div><button class="pcl-tap" id="dtap">🎯 CHUTAR</button></div>`;
    const t0 = performance.now(), per = 900; let raf; const pos = () => { const t = (performance.now() - t0) % (per * 2); return t < per ? t / per * 100 : 200 - t / per * 100; };
    const an = () => { const m = document.getElementById('dmk'); if (m) m.style.left = pos() + '%'; raf = requestAnimationFrame(an); }; an();
    document.getElementById('dtap').onclick = () => { cancelAnimationFrame(raf); const x = pos(); if (x >= z0 && x <= z0 + zw) hits++; setTimeout(round, 350); };
  }; round();
};
function vEvo(G) {
  const pc = G.pc; const A = ARCH[pc.arch]; const pickN = pc.perkPick && A.perks.some((k) => !pc.perks.includes(k));
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">Atributos<a>${pc.pts} ponto(s)</a></div>${attrList(pc).map(([k, n]) => { const v = pc.at[k]; const c = attrCost(v); return `<div class="pc-attr"><span>${n}</span><i><b style="width:${v}%"></b></i><em>${v}</em><button class="pc-plus" ${pc.pts >= c ? '' : 'disabled'} data-a="pcspend" data-v="${k}">+1 <small>(${c} pt)</small></button></div>`; }).join('')}
    <div class="pc-mut" style="margin-top:6px">Overall atual: <b>${calcOvr(pc)}</b>. Cada nível dá 3 pontos; atributos altos custam mais. O potencial limita até onde dá para chegar.</div></div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh"><span>Habilidades · ${A.ic} ${A.n}</span></div>${A.perks.map((k, i) => { const has = pc.perks.includes(k); const fx = PERK_FX[k] || {}; return `<div class="pc-perk ${has ? 'on' : ''}"><b>${has ? '✔' : '🔒'} ${esc(k)}</b><small>${Object.entries(fx).map(([a, v]) => `+${Math.round(v * 100)}% ${a === 'all' ? 'em tudo' : a}`).join(' · ')}</small>${!has && pickN ? `<button class="pc-btn sm pri" data-a="pcperk" data-v="${esc(k)}">Liberar</button>` : !has ? `<small class="pc-mut">Libera no nível ${(Math.floor(pc.lvl / 4) + 1) * 4}</small>` : ''}</div>`; }).join('')}</div>
    <div class="pc-box"><div class="pc-kh">Personalidade</div>${Object.entries(PERSONAS).map(([k, P]) => `<div class="pc-goal"><span>${P.ic} ${P.n}<small> · ${P.d}</small></span><i><b style="width:${pc.persona[k]}%"></b></i><em>${Math.round(pc.persona[k])}</em></div>`).join('')}<div class="pc-mut">Muda com suas escolhas nos lances (driblar e chamar a responsabilidade, tocar e defender pelo time, jogadas de efeito). No 100 libera uma habilidade especial: Decisivo, Capitão ou Magia.</div></div></div></div>`;
}
H.pcspend = (k) => { const e = spend(S.G, k); if (e) toast(e); save(); pcRender(); };
H.pcperk = (k) => { const pc = S.G.pc; if (!pc.perkPick) return; pc.perks.push(k); pc.perkPick = ARCH[pc.arch].perks.filter((x) => !pc.perks.includes(x)).length > 0 && pc.lvl >= (pc.perks.length + 1) * 4; save(); pcRender(); moment('✨', 'HABILIDADE LIBERADA', esc(k)); };
function vMercado(G) {
  const pc = G.pc, p = me(G), c = G.clubs[pc.cid]; const d = pc.agent.dream;
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">Propostas${pc.free ? ' · você está livre' : ''}</div>${pc.offers.length ? pc.offers.map((o) => { const oc = G.clubs[o.cid]; return `<div class="pc-off">${crest(oc, 32)}<div><b>${esc(oc.name)}</b><small>${o.type === 'emprestimo' ? 'Empréstimo 1 temporada' : `Transferência${o.fee ? ' · ' + fmtM(o.fee) : ''}`} · papel: ${o.role}</small><small>${fmtM(o.wage)}/mês · ${o.years} ano(s) · ${esc(o.why)}</small></div><div class="pc-offb"><button class="pc-btn sm pri" data-a="pcacc" data-v="${o.id}">Aceitar</button><button class="pc-btn sm" data-a="pcrej" data-v="${o.id}">Recusar</button></div></div>`; }).join('') : '<div class="pc-mut">Nenhuma proposta agora. Elas chegam nas janelas de transferência, conforme você joga e o que o empresário consegue.</div>'}
    ${!pc.listed ? '<button class="pc-btn" data-a="pcask">📢 Pedir para ser negociado</button>' : '<div class="pc-obj">📢 Você pediu para sair: o clube está ouvindo propostas.</div>'}</div>
    <div class="pc-box"><div class="pc-kh">Contrato com o ${esc(c.name)}</div><div class="pc-fx"><div><b>Salário</b></div><span>${fmtM(pc.wage)}/mês</span></div><div class="pc-fx"><div><b>Vence em</b></div><span>${pc.con}</span></div>${pc.clause ? `<div class="pc-fx"><div><b>Multa rescisória</b></div><span>${fmtM(pc.clause)}</span></div>` : ''}${pc.bonusG ? `<div class="pc-fx"><div><b>Bônus por gol</b></div><span>${fmtM(pc.bonusG)}</span></div>` : ''}
      ${pc.renew ? renewHtml(pc) : pc.noRenew ? '<div class="pc-obj">O clube não vai renovar. No fim do contrato você fica livre.</div>' : ''}</div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh">Empresário · ${esc(pc.agent.n)}</div>
    <div class="pc-mut">Diga o que você quer. Ele passa objetivos, e cumprindo você aumenta a chance da proposta certa.</div>
    <div class="pcw-f"><label>CLUBE DOS SONHOS</label><div class="pcw-chips">${[['', 'Qualquer'], ['BR', 'Brasil'], ['EN', 'Inglaterra'], ['ES', 'Espanha'], ['IT', 'Itália'], ['DE', 'Alemanha'], ['FR', 'França'], ['PT', 'Portugal'], ['AR', 'Argentina']].map(([k, n]) => `<span class="${(d?.ct || '') === k && d ? 'on' : ''}" data-a="pcdream" data-v="ct:${k}">${n}</span>`).join('')}</div></div>
    <div class="pcw-chips"><span class="${d?.big ? 'on' : ''}" data-a="pcdream" data-v="big:${d?.big ? 0 : 1}">⭐ Só clube grande</span></div>
    ${d ? `<div class="pc-kh" style="margin-top:10px">Objetivos · interesse ${pc.agent.inter}%</div>${pc.agent.objs.map((o) => `<div class="pc-obj">${o.done ? '✅' : '⬜'} ${esc(o.t)}</div>`).join('') || '<div class="pc-mut">Novos objetivos na próxima semana.</div>'}<i class="pc-bar"><b style="width:${pc.agent.inter}%"></b></i>` : ''}</div></div></div>`;
}
function renewHtml(pc) { const R = pc.renew; S.neg ||= { wage: R.wage, luvas: R.luvas, bonusG: R.bonusG, clause: R.clause };
  const N = S.neg; const row = (k, n, mn, mx, st) => `<div class="pc-neg"><span>${n}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${N[k]}" data-in="pcneg" data-k="${k}"><b id="ng_${k}">${fmtM(N[k])}</b></div>`;
  return `<div class="pc-kh" style="margin-top:10px">Proposta de renovação (${R.years} anos)</div>${row('wage', 'Salário', Math.round(R.wage * 0.8), Math.round(R.wage * 2), 100)}${row('luvas', 'Luvas', 0, Math.round(R.luvas * 3) || 10000, 1000)}${row('bonusG', 'Bônus/gol', 0, Math.round(R.bonusG * 4) || 1000, 100)}${row('clause', 'Multa', Math.round(R.clause * 0.3), Math.round(R.clause * 2), 100000)}<button class="pc-btn pri" data-a="pcnego">Enviar contraproposta</button>`; }
H.pcneg = (v, el) => { S.neg[el.dataset.k] = +v; const b = document.getElementById('ng_' + el.dataset.k); if (b) b.textContent = fmtM(+v); };
H.pcnego = () => { const r = negotiate(S.G, S.neg); toast(r.txt, 2600); if (r.ok || !S.G.pc.renew) S.neg = null; save(); pcRender(); };
H.pcacc = (v) => { const G = S.G; const o = G.pc.offers.find((x) => x.id === +v); const e = acceptOffer(G, +v); if (e) { toast(e, 2600); return; } save(); pcRender(); moment('✍️', o.type === 'emprestimo' ? 'EMPRESTADO!' : 'NOVO CLUBE!', `Bem-vindo ao ${esc(G.clubs[o.cid].name)}.`); };
H.pcrej = (v) => { rejectOffer(S.G, +v); save(); pcRender(); };
H.pcask = () => { askTransfer(S.G); save(); pcRender(); toast('Pedido feito. A confiança do técnico caiu um pouco.'); };
H.pcdream = (v) => { const pc = S.G.pc; const [k, x] = v.split(':'); const d = { ...(pc.agent.dream || {}) }; if (k === 'ct') d.ct = x || null; else d.big = x === '1'; setDream(S.G, d); save(); pcRender(); };
function vCarreira(G) {
  const pc = G.pc; const C = pc.career;
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">Números da carreira</div><div class="pc-st"><div><b>${C.j}</b><small>JOGOS</small></div><div><b style="color:#7dffc0">${C.g}</b><small>GOLS</small></div><div><b>${C.a}</b><small>ASSIST.</small></div><div><b style="color:#ffd970">${C.titles.length}</b><small>TÍTULOS</small></div></div>
    <table class="pc-tb"><tr><th>ANO</th><th>CLUBE</th><th>J</th><th>G</th><th>A</th><th>NOTA</th><th>OVR</th></tr>${pc.hist.map((h) => `<tr><td>${h.y}</td><td>${esc(h.club)}</td><td>${h.j}</td><td>${h.g}</td><td>${h.a}</td><td>${h.nota || '–'}</td><td>${h.ovr}</td></tr>`).join('') || '<tr><td colspan="7" class="pc-mut">A primeira temporada ainda está rolando.</td></tr>'}</table></div>
    <div class="pc-box"><div class="pc-kh">Sala de troféus</div><div class="pc-troph">${C.titles.map((t) => `<div><i>🏆</i><small>${esc(t.c)}<br>${t.y}</small></div>`).join('')}${C.awards.map((t) => `<div><i>🏅</i><small>${esc(t.k)}<br>${t.y}</small></div>`).join('') || (C.titles.length ? '' : '<div class="pc-mut">Vazia por enquanto.</div>')}</div></div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh">Linha do tempo</div><div class="pc-tl">${pc.tl.map((x) => `<div><i>${x.ic}</i><span>${esc(x.txt)}</span><small>${x.y}</small></div>`).join('')}</div></div></div></div>`;
}
const BUYS = [['casa1', '🏠', 'Apartamento perto do CT', 250000, 0, 3, 'Menos cansaço na rotina (+moral)'], ['carro1', '🚗', 'Carro popular zero', 90000, 0, 1, 'Chega no horário (+confiança)'], ['casa2', '🏡', 'Casa com piscina', 2500000, 8000, 8, 'Status (+fama)'], ['carro2', '🏎️', 'Esportivo importado', 1200000, 3000, 6, 'Chama atenção (+seguidores)'], ['relogio', '⌚', 'Relógio de luxo', 300000, 0, 4, 'Para as fotos (+fama)'], ['mae', '💐', 'Casa para a família', 600000, 0, 10, 'O melhor presente (+moral)']];
function vVida(G) {
  const pc = G.pc;
  const posts = [pc.last ? `${pc.last.g ? '⚽ Gol' : '💪 Jogo'} contra o ${pc.last.vs}: nota ${pc.last.nota ?? '–'}. ${pc.last.nota >= 7 ? 'Torcida pede mais minutos para o garoto.' : 'Dá para melhorar, mas a vontade está aí.'}` : null, pc.fame > 30 ? `🔥 Camisa ${pc.num} de ${pc.short} entre as mais vendidas do clube.` : null, pc.career.caps ? '🇧🇷 Convocação rende milhares de novos seguidores.' : null].filter(Boolean);
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">Fora de campo</div><div class="pc-st"><div><b>${fmtM(pc.money)}</b><small>DINHEIRO</small></div><div><b>${fmtM(pc.wage)}</b><small>SALÁRIO/MÊS</small></div><div><b>${Math.round(pc.fame)}</b><small>FAMA</small></div><div><b>${pc.followers >= 1e6 ? (pc.followers / 1e6).toFixed(1) + ' mi' : Math.round(pc.followers / 1000) + ' mil'}</b><small>SEGUIDORES</small></div></div><div class="pc-mut">O empresário fica com ${pc.agent.cut}% do salário.</div></div>
    <div class="pc-box"><div class="pc-kh">Redes sociais</div>${posts.map((x) => `<div class="pc-news">${esc(x)}</div>`).join('') || '<div class="pc-mut">Ninguém te segue ainda… jogue e isso muda.</div>'}</div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh">Compras</div>${BUYS.map(([k, ic, n, pr, keep, fx, d]) => { const has = pc.buys.some((b) => b.k === k); return `<div class="pc-off"><i style="font-size:24px;font-style:normal">${ic}</i><div><b>${n}</b><small>${d}${keep ? ` · manutenção ${fmtM(keep)}/mês` : ''}</small></div><div class="pc-offb">${has ? '<span class="pc-tag">✔ Seu</span>' : `<button class="pc-btn sm ${pc.money >= pr ? 'pri' : ''}" ${pc.money >= pr ? '' : 'disabled'} data-a="pcbuy" data-v="${k}">${fmtM(pr)}</button>`}</div></div>`; }).join('')}</div></div></div>`;
}
H.pcbuy = (k) => { const pc = S.G.pc, p = me(S.G); const b = BUYS.find((x) => x[0] === k); if (!b || pc.money < b[3]) return; pc.money -= b[3]; pc.buys.push({ k, keep: b[4] }); pc.fame = clamp(pc.fame + b[5] * 0.5, 0, 100); p.mor = clamp(p.mor + b[5], 0, 100); pc.followers += b[5] * 800; if (k === 'carro1') pc.trust = clamp(pc.trust + 2, 0, 100); save(); pcRender(); toast(`${b[1]} ${b[2]} comprado!`); };
function vSel(G) {
  const pc = G.pc, p = me(G); const T = G.nat?.teams?.[pc.nat]; const C = pc.career;
  const fx = (G.nat?.fix || []).filter((f) => (f.h === pc.nat || f.a === pc.nat) && f.hg == null).slice(0, 4);
  const need = T ? Math.max(0, Math.round(T.base + 4 - p.ovr)) : 0;
  return `<div class="pc-g2"><div class="pc-col"><div class="pc-box"><div class="pc-kh">${flag(pc.nat)} ${esc(T?.name || '')}</div><div class="pc-st"><div><b>${C.caps}</b><small>CONVOCAÇÕES</small></div><div><b>${C.yc || 0}</b><small>BASE</small></div><div><b>${T?.rep ?? '–'}</b><small>FORÇA</small></div><div><b>${pc.inSq ? '✔' : '–'}</b><small>NA LISTA</small></div></div>
    <div class="pc-mut">${pc.inSq ? 'Você está na lista atual da seleção principal!' : need > 0 ? `Para brigar por vaga na principal, chegue perto de ${p.ovr + need} de overall e jogue bem num clube forte. Até os 20 anos você pode ser chamado para a base (sub-17 / sub-20).` : 'Você já tem nível de seleção: jogue bem e a convocação vem.'}</div></div></div>
  <div class="pc-col"><div class="pc-box"><div class="pc-kh">Próximos jogos da seleção</div>${fx.map((f) => `<div class="pc-fx"><div><b>${flag(f.h)} ${esc(G.nat.teams[f.h]?.name || f.h)} x ${esc(G.nat.teams[f.a]?.name || f.a)} ${flag(f.a)}</b><small>${esc(G.nat.tours?.[f.comp]?.name || 'Eliminatórias / amistoso')}</small></div><span>${wk(f.w)}</span></div>`).join('') || '<div class="pc-mut">Sem jogos marcados.</div>'}</div></div></div>`;
}
H.pcinbox = () => { const G = S.G; for (const m of G.inbox) m.read = true; openSheet(`<h2>Mensagens</h2><div class="list">${G.inbox.slice(0, 30).map((m) => `<div class="li"><div class="grow"><b>${esc(m.title)}</b><div class="xs mut">${esc(m.from || '')} · ${wk(m.w ?? G.week)}</div><div class="sm" style="margin-top:3px">${esc(m.body || '')}</div></div></div>`).join('') || '<div class="empty">Sem mensagens.</div>'}</div>`); save(); };

// ===================== avançar / partida =====================
H.pcont = () => {
  const G = S.G, pc = G.pc;
  if (pc.retired) return retireScreen();
  if (pc.recap && !pc.recap.done) return recapScreen();
  if (pc.callNow) { const c = pc.callNow; pc.callNow = null; save(); return tvCall(c); }
  const f = pcFixNow(G); if (f) { if (pc.set.auto) return H.pcsim(f.i); return preMatch(f); }
  let n = 0; let rep = null;
  while (n < 8) { rep = pcStep(G); n++; if (pcFixNow(G) || pc.callNow || (pc.recap && !pc.recap.done) || G.inbox.some((m) => !m.read && m.kind === 'pc') || pc.mustRetire) break; }
  save(); pcRender();
  if (pc.mustRetire && !pc.retired) { retire(G); return retireScreen(true); }
  if (pc.callNow) { const c = pc.callNow; pc.callNow = null; tvCall(c); }
  else if (pc.recap && !pc.recap.done) recapScreen();
  void rep;
};
function preMatch(f) {
  const G = S.G, pc = G.pc, p = me(G); const side = f.h === pc.cid ? 0 : 1; const c = G.clubs[pc.cid]; const o = G.clubs[side ? f.h : f.a];
  const lu = lineupFor(G, c, false); const st = lu.xi.includes(pc.id) ? 'tit' : lu.bench.includes(pc.id) ? 'banco' : 'fora';
  const txt = { tit: ['TITULAR', 'Você começa jogando!', '#2fe08a'], banco: ['NO BANCO', 'Você pode entrar no segundo tempo.', '#ffd970'], fora: ['FORA DOS RELACIONADOS', p.inj > 0 ? `Lesionado (${p.inj} sem.).` : 'O técnico não te relacionou desta vez.', '#ff8f8f'] }[st];
  openSheet(`<div class="pc-pre"><small>${esc(G.comps[f.c]?.name || '')} · ${wk(f.w)}</small><div class="pc-prev">${crest(G.clubs[f.h], 52)}<b>x</b>${crest(G.clubs[f.a], 52)}</div><div class="pc-prenm">${esc(G.clubs[f.h].name)} x ${esc(G.clubs[f.a].name)}</div>
    <div class="pc-status" style="--c:${txt[2]}"><b>${txt[0]}</b><span>${txt[1]}</span></div>${pc.mobj ? `<div class="pc-obj">🎯 Objetivo: <b>${esc(pc.mobj.t)}</b></div>` : ''}
    <div class="pc-preb">${st !== 'fora' ? `<button class="pc-btn pri big" data-a="pcplay" data-v="${f.i}">⚽ Jogar ao vivo</button>` : ''}<button class="pc-btn big" data-a="pcsim" data-v="${f.i}">⏩ Simular</button></div><label class="pc-chk"><input type="checkbox" data-in="pcautochk" ${pc.set.auto ? 'checked' : ''}> Simular todos os jogos daqui pra frente (você muda no menu ⋯)</label><div class="pc-mut" style="text-align:center">Contra: ${esc(o.name)} · força ${Math.round(o.rep)}</div></div>`);
}
H.pcautochk = (v, el) => { S.G.pc.set.auto = el.checked; save(); };
H.pcplay = (v) => { const G = S.G; const f = G.fix[+v]; closeSheet(true); const { m, side } = setupPc(f); launchLive(f, m, side, G.clubs[f.h], G.clubs[f.a], (ff, res) => { const rep = pcStep(G, res); save(); pcRender(); report(rep); }); };
H.pcsim = (v) => { const G = S.G; closeSheet(true); const rep = pcStep(G); save(); pcRender(); report(rep); };
function report(rep) {
  if (!rep) return; const G = S.G, pc = G.pc; const f = rep.f;
  const sitN = { '1x1': 'Cara a cara', chute: 'Finalização', drible: 'Drible', area: 'Bola na área', falta: 'Falta', passe: 'Passe', cruz: 'Cruzamento', cabof: 'Cabeceio', desarme: 'Desarme', intercept: 'Interceptação', cabdef: 'Bola aérea', defesa: 'Defesa', saida: 'Saída do gol', cruzdef: 'Cruzamento' };
  openSheet(`<div class="pc-rep"><small>${esc(G.comps[f.c]?.name || '')}</small><div class="pc-prev">${crest(G.clubs[f.h], 44)}<b>${f.hg} – ${f.ag}</b>${crest(G.clubs[f.a], 44)}</div>
    ${rep.played ? `<div class="pc-nota" style="--c:${rep.nota >= 7.5 ? '#2fe08a' : rep.nota >= 6.3 ? '#ffd970' : '#ff6b6b'}"><b>${rep.nota.toFixed(1).replace('.', ',')}</b><small>SUA NOTA</small></div>
    <div class="pc-st"><div><b>${rep.g}</b><small>GOLS</small></div><div><b>${rep.a}</b><small>ASSIST.</small></div><div><b>+${rep.xp}</b><small>XP</small></div><div><b style="color:${rep.trust >= 0 ? '#7dffc0' : '#ff8f8f'}">${rep.trust >= 0 ? '+' : ''}${rep.trust}</b><small>CONFIANÇA</small></div></div>
    ${rep.auto ? `<div class="pc-kh" style="margin-top:10px">Como você jogou</div><div class="pc-auto">${G.pc.pos === 'GOL' ? `<span><b>${rep.auto.def}</b> defesas</span><span><b>${rep.auto.pas}</b> passes</span>` : `<span><b>${rep.auto.pasOk}/${rep.auto.pas}</b> passes certos</span><span><b>${rep.auto.dri}</b> dribles</span><span><b>${rep.auto.fin}</b> finalizações</span><span><b>${rep.auto.des}</b> desarmes</span>`}</div>` : ''}
    ${rep.log.length ? `<div class="pc-kh" style="margin-top:10px">Seus lances</div>${rep.log.map((x) => `<div class="pc-fx"><div><b>${x.ok ? '✅' : '❌'} ${sitN[x.sit] || x.sit}</b><small>${x.m}' · escolheu ${esc(x.act)}</small></div></div>`).join('')}` : ''}
    ${rep.objs.map(([t, ok]) => `<div class="pc-obj">${ok ? '✅' : '❌'} Objetivo: ${esc(t)}</div>`).join('')}` : `<div class="pc-mut" style="text-align:center;margin:10px 0">Você não entrou em campo.</div>`}
    <button class="pc-btn pri big" data-a="pcrepok">Continuar</button></div>`);
  S.pcMom = rep.moments || [];
}
H.pcrepok = () => { closeSheet(true); const q = S.pcMom || []; S.pcMom = []; const next = () => { const m = q.shift(); if (m) moment(m[0], m[1], m[2], next); }; next(); };
export function moment(ic, t, txt, done) {
  const el = document.createElement('div'); el.className = 'pc-mom'; el.innerHTML = `<div class="pc-momb"><i>${ic}</i><b>${t}</b><span>${txt}</span><button class="pc-btn pri" id="momok">Continuar</button></div>${'<em></em>'.repeat(24)}`;
  document.body.appendChild(el); el.querySelectorAll('em').forEach((e, i) => { e.style.left = Math.random() * 100 + '%'; e.style.animationDelay = (i * 0.07) + 's'; e.style.background = ['#2fe08a', '#ffd970', '#fff', '#4cc9f0'][i % 4]; });
  el.querySelector('#momok').onclick = () => { el.remove(); done?.(); };
}
function tvCall(c) {
  const G = S.G, pc = G.pc; const T = G.nat?.teams?.[c.code];
  const el = document.createElement('div'); el.className = 'pc-tv'; el.innerHTML = `<div class="pc-tvb"><div class="pc-tvt"><span>● AO VIVO</span>${flag(c.code)} SELEÇÃO ${esc((T?.name || '').toUpperCase())}${c.lvl !== 'principal' ? ' ' + c.lvl.toUpperCase() : ''}</div><small>CONVOCAÇÃO OFICIAL</small><div class="pc-tvn">${esc(pc.name.toUpperCase())}</div><span>${POSN[pc.pos]} · ${esc(G.clubs[pc.cid].name)}</span><button class="pc-btn pri" id="tvok">Que orgulho! Continuar</button></div>`;
  document.body.appendChild(el); el.querySelector('#tvok').onclick = () => { el.remove(); pcRender(); };
}
function recapScreen() {
  const G = S.G, pc = G.pc, R = pc.recap; R.done = true; save();
  const bo = (R.ballon || []).slice(0, 5);
  openSheet(`<div class="pc-rep"><small>FIM DA TEMPORADA ${R.y}</small><b class="pc-big">SUA TEMPORADA</b>
    <div class="pc-st"><div><b>${R.s.j}</b><small>JOGOS</small></div><div><b>${R.s.g}</b><small>GOLS</small></div><div><b>${R.s.a}</b><small>ASSIST.</small></div><div><b>${R.s.avg ? R.s.avg.toFixed(1).replace('.', ',') : '–'}</b><small>NOTA</small></div></div>
    ${R.titles.map((t) => `<div class="pc-obj">🏆 Campeão: <b>${esc(t)}</b></div>`).join('')}${R.aw.map((t) => `<div class="pc-obj">🏅 ${esc(t)}</div>`).join('')}
    <div class="pc-kh" style="margin-top:10px">🏆 Bola de Ouro ${R.y} · indicados</div>${bo.map((x, i) => `<div class="pc-fx ${x.id === pc.id ? 'me' : ''}"><div><b>${i + 1}. ${esc(x.n)}</b><small>${esc(x.club || '')} · ${x.g} gols · nota ${x.nota.toFixed(2)}</small></div>${i === 0 ? '<span>🏆</span>' : ''}</div>`).join('')}
    ${R.myPos > 5 ? `<div class="pc-mut">Você ficou em ${R.myPos}º no ranking da Bola de Ouro.</div>` : ''}
    <button class="pc-btn pri big" data-a="pcrecapok">Começar a temporada ${G.year}</button></div>`);
}
H.pcrecapok = () => { closeSheet(true); const G = S.G, pc = G.pc; const R = pc.hist[0]; if (R && R.aw.includes('Bola de Ouro')) moment('🏆', 'BOLA DE OURO!', 'Você é o melhor jogador do mundo.'); else if (R && R.titles.length) moment('🏆', 'CAMPEÃO!', esc(R.titles.join(' · '))); pcRender(); };
H.pcretask = () => { replaceSheet(`<h2>Encerrar a carreira?</h2><p class="sm">Você vai pendurar as chuteiras aos ${me(S.G).age} anos. Depois pode começar como técnico no mesmo mundo.</p><button class="pc-btn pri big" data-a="pcretok">Sim, encerrar</button>`); };
H.pcretok = () => { closeSheet(true); retire(S.G); save(); retireScreen(); };
function retireScreen(forced) {
  const G = S.G, pc = G.pc; const C = pc.career;
  openSheet(`<div class="pc-rep"><small>${forced ? 'O CORPO PEDIU' : 'FIM DE UMA ERA'}</small><b class="pc-big">OBRIGADO, ${esc(pc.short)}!</b><div class="pc-st"><div><b>${C.j}</b><small>JOGOS</small></div><div><b>${C.g}</b><small>GOLS</small></div><div><b>${C.titles.length}</b><small>TÍTULOS</small></div><div><b>${C.caps}</b><small>SELEÇÃO</small></div></div>
    <div class="pc-tl" style="max-height:30vh">${pc.tl.slice(0, 10).map((x) => `<div><i>${x.ic}</i><span>${esc(x.txt)}</span><small>${x.y}</small></div>`).join('')}</div>
    <button class="pc-btn pri big" data-a="pccoach">🧑‍💼 Virar técnico no mesmo mundo</button><button class="pc-btn big" data-a="tomenu">Voltar ao início</button></div>`, true);
}
H.pccoach = () => { closeSheet(true); toCoach(S.G); save(true); S.tab = 'home'; render(); };
