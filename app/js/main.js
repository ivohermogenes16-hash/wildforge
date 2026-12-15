import { esc, money } from './util.js';
import { S, H, render, toast, openSheet, closeSheet, replaceSheet, save, stars, starsH, clubStars, centerNote } from './ui/app.js';
import { licInit } from './engine/lic.js';
import './ui/pages.js';
import './ui/live.js';
import './ui/editor.js';
import './ui/base.js';
import './ui/life.js';
import { migrate } from './engine/life.js';
import './ui/nations.js';
import './ui/universe.js';
import './ui/nego.js';
import { afterRender, applyTheme } from './ui/extra.js';
import './ui/picker.js';
import './ui/tatica.js';
import './ui/simular.js';
import './ui/presidente.js';
import './ui/pc.js';
import { musicOn, musicOff } from './ui/audio.js';
import { firstCommunity, howFirst, videoCard, videoFirstTime } from './ui/comunidade.js';
import { checkUpdate } from './ui/pacotes.js';
import { pfChip, dailyCheck, pixPending, adPreload, turboUse, myLook, eq, shopIsNew, promoOn, promoCard } from './ui/loja.js';
import { avatar as cav } from './ui/cosmetics.js';
import './ui/eventos.js';
import './ui/online.js';
import './ui/liga.js';
import { contaPrompt, logged as gLogged } from './ui/conta.js';
import { startIcons, stripEmoji } from './ui/icons.js';
import { initUniverse } from './engine/universe.js';
import { initBiz } from './engine/business.js';
import { initNations, natSetupYear } from './engine/nations.js';
import { setupU17 } from './engine/season.js';
import { ensureU17 } from './engine/world.js';
import { ensureBase } from './engine/youth.js';
import { crest } from './ui/art.js';
import { loadGame, deleteGame, loadImages, listSlots, getSlot, setSlot, SLOTS, saveGame } from './store.js';
import { SET, DEF, saveSet, applySet, ACCENTS, askNotif, notifSupported, planReminders, cancelAll } from './settings.js';
import { newGame } from './engine/game.js';
import { LEAGUES, CLUBS, COUNTRIES } from './data/leagues.js';

const app = document.getElementById('app');
let hasSave = false;

let SL = {};
const LBART = {
  on: '<svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="la1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5d7a"/><stop offset="1" stop-color="#4d0b24"/></linearGradient></defs><rect width="120" height="160" fill="url(#la1)"/><g class="spin" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.3"><circle cx="78" cy="52" r="40"/><ellipse cx="78" cy="52" rx="18" ry="40"/><ellipse cx="78" cy="52" rx="40" ry="14"/></g><g fill="#fff"><circle cx="60" cy="30" r="2.6"/><circle cx="98" cy="42" r="2.6"/><circle cx="86" cy="78" r="2.6"/><circle cx="56" cy="66" r="2.6"/></g><path d="M60 30L98 42L86 78L56 66z" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="1"/></svg>',
  ch: '<svg viewBox="0 0 140 180" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="la2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd86b"/><stop offset=".5" stop-color="#d98d0c"/><stop offset="1" stop-color="#3d2300"/></linearGradient><radialGradient id="la2g"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="140" height="180" fill="url(#la2)"/><circle class="pulse" cx="86" cy="58" r="52" fill="url(#la2g)" opacity=".55"/><g transform="translate(58 22)" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"><path d="M8 4h48v24a24 24 0 0 1-48 0z" fill="rgba(255,255,255,.2)"/><path d="M8 10H-4c0 15 7 20 16 20M56 10h12c0 15-7 20-16 20"/><path d="M32 52v12M18 70h28"/></g><path class="tw" d="M26 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff"/><path class="tw b" d="M120 96l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>',
  sh: '<svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="la3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset=".55" stop-color="#5b3bd6"/><stop offset="1" stop-color="#160a3d"/></linearGradient><linearGradient id="la3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#9ff3ff"/><stop offset="1" stop-color="#7b5cff"/></linearGradient></defs><rect width="120" height="160" fill="url(#la3)"/><g class="bob" transform="translate(40 18)"><path d="M10 0h40l11 15-31 40L-1 15z" fill="url(#la3d)"/><path d="M10 0l10 15h20L50 0M-1 15h62M20 15l10 40 10-40" fill="none" stroke="rgba(60,30,140,.45)" stroke-width="1.5"/></g><circle class="tw" cx="96" cy="22" r="2.2" fill="#fff"/><circle class="tw b" cx="28" cy="64" r="1.6" fill="#fff"/></svg>',
  pl: '<svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="la4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5dffb0"/><stop offset=".5" stop-color="#14a35c"/><stop offset="1" stop-color="#03291a"/></linearGradient></defs><rect width="120" height="160" fill="url(#la4)"/><g transform="translate(34 14)"><path d="M14 4 Q26 12 38 4 L50 8 Q56 11 60 21 L52 28 L47 24 L48 64 Q26 68 4 64 L5 24 L0 28 L-8 21 Q-4 11 2 8 Z" fill="rgba(255,255,255,.16)" stroke="#fff" stroke-width="1.6"/><text x="26" y="50" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="24" font-style="italic" fill="#fff">10</text></g><circle class="bob" cx="98" cy="22" r="8" fill="#fff" stroke="#0b3" stroke-width="1"/></svg>'
};
// 8.0 — fundo da tela inicial: vídeo do estádio com loop suave (dois vídeos se cruzando no final)
const BGV = ['https://res.cloudinary.com/gataf59t/video/upload/q_auto,w_1280/v1797271026/prancheta/i2v_76f42d6e44754e5391553b891613afe8.mp4', 'https://res.cloudinary.com/gataf59t/video/upload/v1797271026/prancheta/i2v_76f42d6e44754e5391553b891613afe8.mp4', 'img/lobby.mp4'];
function bgLoop(bg) {
  if (!bg) return; const vs = [...bg.querySelectorAll('.lby-vid')]; if (vs.length < 2) return;
  let src = 0; const XF = 1.4; let cur = 0, fading = false;
  const setSrc = () => { for (const v of vs) { v.src = BGV[src]; v.load(); } };
  vs.forEach((v, i) => { v.muted = true; v.style.opacity = i ? 0 : 1; v.addEventListener('error', () => { if (v !== vs[cur]) return; if (src < BGV.length - 1) { src++; setSrc(); vs[cur].play()?.catch?.(() => {}); } else vs[cur].classList.add('still'); }); });
  setSrc(); vs[0].play()?.catch?.(() => vs[0].classList.add('still'));
  const tick = () => {
    if (!document.body.contains(bg)) return; const a = vs[cur], b = vs[1 - cur];
    if (!fading && a.duration && a.currentTime > a.duration - XF - 0.05) { fading = true; b.currentTime = 0; b.play()?.catch?.(() => {}); b.style.transition = `opacity ${XF}s linear`; a.style.transition = `opacity ${XF}s linear`; b.style.opacity = 1; a.style.opacity = 0; setTimeout(() => { a.pause(); cur = 1 - cur; fading = false; }, XF * 1000 + 60); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
async function title() {
  try { SL = await listSlots(); } catch { SL = {}; }
  const cur = getSlot(); const m = SL[cur];
  hasSave = !!m;
  const build = window.PranchetaNative?.versionCode ? (() => { try { return ' · build ' + window.PranchetaNative.versionCode(); } catch { return ''; } })() : '';
  const M = [
    m ? ['loadsave', 'Continuar', `${esc(m.club)}${m.year ? ' · ' + m.year : ''}`] : null,
    ['tonline', 'Online', 'Ranking, desafio e liga', 'rc-hot-on'],
    ['tloja', 'Loja', 'Molduras, emblemas e mais', 'rc-hot-shop'],
    ['ng', 'Nova carreira', 'Do sub-20 ao topo'],
    ['tslots', 'Carreiras', 'Até 3 salvas'],
    ['tcomu', 'Comunidade', 'Ideias e bugs'],
    ['tset', 'Configurações', 'Som, 3D, moeda'],
    ['tnews', 'Novidades', 'Versão 7.0'],
    ['thelp', 'Como jogar', ''],
    ['tpack', 'Pacotes', 'Escudos e times'],
  ].filter(Boolean);
  const ch = window.PONHOMEDATA?.(); const chLeft = ch ? Math.max(0, ch.end - Date.now()) : 0;
  const kc = (m && m.c1) || '#2fe08a'; const crestM = m && m.club && m.key !== undefined ? crest({ name: m.club, key: m.key, short: m.short, c1: m.c1, c2: m.c2, troph: m.troph }, 84) : '';
  const nx = m?.nxt; const form = (m?.form || '').slice(-5).split('').filter(Boolean);
  const news = ['Partida 3D com jogadores novos e movimentos gravados de verdade', 'Placar de TV com o estilo de cada campeonato', 'Desafio da Semana: um clube, cinco jogos, ranking geral', 'Liga com amigos: crie, chame e dispute', 'Loja com molduras, emblemas e faixas'];
  const chD = ch ? `${Math.floor(chLeft / 864e5) ? Math.floor(chLeft / 864e5) + 'd ' : ''}${Math.floor((chLeft % 864e5) / 36e5)}h` : '';
  const vI = videoCard() ? 1 : 0; const isPc = !!m?.pc;
  const crestN = nx ? crest({ name: nx.name, key: nx.key, short: nx.short, c1: nx.c1, c2: nx.c2, troph: nx.troph }, 30) : '';
  const crestMe = m && m.club && m.key !== undefined ? crest({ name: m.club, key: m.key, short: m.short, c1: m.c1, c2: m.c2, troph: m.troph }, 30) : '';
  const MENU8 = [
    m ? ['loadsave', 'CONTINUAR', `Volte para ${m.club}${m.year ? ', temporada ' + m.year : ''}${nx ? `. Próximo jogo: ${nx.home ? (m.short || m.club) + ' x ' + (nx.short || nx.name) : (nx.short || nx.name) + ' x ' + (m.short || m.club)}.` : '.'}`, '', `${m.club}${m.year ? ' · ' + m.year : ''}`] : ['ng', 'COMEÇAR', 'Crie sua carreira de técnico: do sub-20 ao topo do futebol mundial.', '', ''],
    ['pcnew', 'CARREIRA DE JOGADOR', 'Crie seu craque aos 16 anos e jogue os lances decisivos de cada partida.', '', '', 'NOVO'],
    ['tonline', 'ONLINE', 'Ranking geral, liga com amigos e perfil com molduras e banners.', '', ''],
    ['tonline', 'DESAFIOS', 'Desafio da Semana: um clube, cinco jogos e ranking com todo mundo.', 'desafio', ''],
    ['tloja', 'LOJA', 'Molduras, emblemas, banners e pacotes de Pranfixas.', '', ''],
    m ? ['ng', 'NOVA CARREIRA', 'Comece outra carreira de técnico. Você pode ter até 3 carreiras salvas.', '', ''] : ['tslots', 'CARREIRAS SALVAS', 'Veja e abra suas carreiras salvas.', '', ''],
    m ? ['tslots', 'CARREIRAS SALVAS', 'Troque de carreira ou apague uma carreira salva.', '', ''] : null,
  ].filter(Boolean);
  app.innerHTML = `<div class="lby" style="--kc:${kc}">
  <div class="lby-bg"><video class="lby-vid v1" poster="img/lobby.jpg" muted playsinline preload="auto" disablepictureinpicture></video><video class="lby-vid v2" muted playsinline preload="auto" disablepictureinpicture></video><i class="lbd-shade"></i><i class="lby-grade"></i><i class="lby-flare a"></i><i class="lby-flare b"></i><i class="lby-sheen"></i><div class="lby-dust">${'<i></i>'.repeat(14)}</div></div>
  <header class="lby-top">
    <div class="lby-logo"><i>P</i><div>PRAN<span>CHETA</span></div></div><div class="lby-sp"></div>
    <span id="t2dev"></span>${promoOn() ? '<button class="lby-promo" data-a="tpromo"><b>OFERTA</b> R$ 1,99</button>' : ''}${pfChip()}
    <button class="lby-ic" data-a="tnews" title="Novidades"><svg viewBox="0 0 24 24"><path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z"/></svg></button>
    <button class="lby-ic" data-a="tset" title="Configurações"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg></button>
    <button class="lby-ic" data-a="fs" title="Tela cheia"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>${window.PranchetaNative?.googleSignIn ? `<button class="lby-ic ${gLogged() ? 'ok' : ''}" data-a="gconta" title="Conta Google"><b>G</b></button>` : ''}
    <div class="lby-prof" data-a="tonline" data-v="perfil">${cav({ ...myLook(), n: m?.name || 'T' }, 34)}<div><b>${esc((window.PONNICK?.() || m?.name || 'Técnico'))}</b><small>${m?.rep != null && !m?.legacy ? `REP ${m.rep} · ${m.titles} títulos` : 'Seu perfil'}</small></div></div>
  </header>
  <i class="lbd-streak a"></i><i class="lbd-streak b"></i>
  <nav class="lbd-menu">
    <div class="lbd-k">${m ? (isPc ? 'CARREIRA DE JOGADOR' : 'SUA CARREIRA') + (m.year ? ' · TEMPORADA ' + m.year : '') : 'MANAGER DE FUTEBOL'}</div>
    ${MENU8.map((it, i) => `<button class="lbd-mi ${i === 0 ? 'on' : ''}" data-a="${it[0]}"${it[3] ? ` data-v="${it[3]}"` : ''} data-d="${esc(it[2])}"><span>${it[1]}</span>${it[4] ? `<small>${esc(it[4])}</small>` : ''}${it[5] ? `<em>${it[5]}</em>` : ''}</button>`).join('')}
    <div class="lbd-desc" id="lbddesc">${esc(MENU8[0][2])}</div>
  </nav>
  ${m ? `<section class="lbd-club">${crestM ? `<div class="lbd-crest">${crestM}</div>` : ''}<div class="lbd-cl"><small>${isPc ? 'SEU JOGADOR' : 'SEU CLUBE'}</small><b style="${(() => { const L = (isPc ? (m.pcName || m.name) : m.club || '').length; return L > 18 ? 'font-size:calc(var(--u)*4.6)' : L > 12 ? 'font-size:calc(var(--u)*6)' : ''; })()}">${esc(isPc ? (m.pcName || m.name) : m.club)}</b>
    <span>${[isPc ? `${m.pcPos || ''} · ${m.pcOvr ?? ''} · ${m.club}` : '', m.lg, m.pos ? m.pos + 'º lugar' : '', m.youth ? 'Sub-20' : ''].filter(Boolean).map(esc).join(' · ')}</span>
    ${nx ? `<div class="lbd-nx"><small>PRÓXIMO JOGO${nx.comp ? ' · ' + esc(nx.comp).toUpperCase() : ''}</small><div>${nx.home ? crestMe + `<b>${esc(m.short || m.club)}</b><em>x</em><b>${esc(nx.short || nx.name)}</b>` + crestN : crestN + `<b>${esc(nx.short || nx.name)}</b><em>x</em><b>${esc(m.short || m.club)}</b>` + crestMe}</div>${form.length ? `<div class="lbd-form">${form.map((r) => `<i class="f${r}">${r}</i>`).join('')}</div>` : ''}</div>` : ''}</div></section>` : ''}
  <section class="lbd-tiles">
    <button class="lbd-t on" data-a="tonline"><em class="live">● AO VIVO</em><b>ONLINE</b><small id="rclive">Ranking e liga com amigos</small></button>
    <button class="lbd-t ch" data-a="tonline" data-v="desafio">${ch ? `<em>TERMINA EM ${chD}</em>` : '<em>SEMANAL</em>'}<b>DESAFIO DA SEMANA</b><small>${ch && ch.nick && ch.best ? `Seu recorde: ${ch.best}` : 'Um clube, cinco jogos'}</small><div class="lbd-bar"><i style="width:${ch ? Math.round(100 - chLeft / 6048e3) : 30}%"></i></div></button>
    <button class="lbd-t sh" data-a="tloja">${shopIsNew() ? '<em>NOVO</em>' : '<em>LOJA</em>'}<b>MOLDURAS E BANNERS</b><small>Personalize seu perfil</small></button>
  </section>
  <footer class="lby-foot">${window.PEV?.active?.() ? `<div class="lby-ev">${window.PEV.card()}</div>` : ''}${vI ? '<button data-a="vidopen" class="lby-vbtn">▶ Vídeo da atualização</button>' : ''}<button data-a="tcomu">● Comunidade</button><button data-a="tpack">Pacotes</button><button data-a="thelp">Ajuda</button><span>Lumbra Games · 8.0${build}</span></footer>
  </div>`;
  bgLoop(app.querySelector('.lby-bg'));
  app.querySelectorAll('.lbd-mi').forEach((b) => { const on = () => { app.querySelectorAll('.lbd-mi.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); const d = document.getElementById('lbddesc'); if (d) d.textContent = b.dataset.d || ''; }; b.addEventListener('pointerenter', on); b.addEventListener('focus', on); });
  devChip(); try { window.LumbraAnalytics?.onRemote(() => devChip()); } catch {}
  if (!localStorage.getItem('prancheta.intro61')) { setTimeout(intro, 3700); } else { firstCommunity(); dailyCheck(); howFirst(); }
  setTimeout(contaPrompt, 3500); setTimeout(promoPop, 4300);
  videoFirstTime(); musicOn(); pixPending(); adPreload(); liveCount(); window.PNOTIF?.();
}
// cartão do Desafio da Semana no painel da direita
function rcChallenge() {
  const d = window.PONHOMEDATA?.(); if (!d) return '';
  const left = Math.max(0, d.end - Date.now()); const dd = Math.floor(left / 864e5), hh = Math.floor((left % 864e5) / 36e5);
  return `<div class="rc-ch" data-a="tonline" data-v="desafio" style="--c1:${d.W.club.c1};--c2:${d.W.club.c2}"><div class="rc-ch-k"><span>🎯 DESAFIO DA SEMANA</span><span>termina em ${dd ? dd + 'd ' : ''}${hh}h</span></div><div class="rc-ch-b">${crest(d.W.club, 46)}<div class="grow"><b>${esc(d.W.club.name)}</b><small>${esc(d.W.th.t)} · 5 jogos · prêmio até ${d.prize} Pranfixas</small></div><span class="rc-ch-go">${d.best ? 'Melhorar' : 'Jogar agora'} ›</span></div>
  <div class="rc-ch-f">${window.PCOSCAT ? '' : ''}<span>${d.nick ? `Seu recorde: <b>${d.best}</b>` : 'Entre no Online e apareça no ranking'}</span><span id="rcrank">${d.total ? `${d.total} técnicos no ranking` : ''}</span></div></div>`;
}
async function liveCount() {
  try { const all = await window.LumbraAnalytics?.api('GET', 'pr/prof', undefined, 'shallow=true'); const n = Object.keys(all || {}).length; if (!n) return; const el = document.getElementById('rclive'); if (el) el.textContent = `${n.toLocaleString('pt-BR')} técnicos jogando`; const lb = document.querySelector('.live-badge'); if (lb) lb.innerHTML = `<i class="live-dot"></i> AO VIVO · ${n.toLocaleString('pt-BR')}`; const r = document.getElementById('rcrank'); if (r) r.textContent = `${n.toLocaleString('pt-BR')} técnicos no ranking`; } catch {}
}
// 6.2: painel de desenvolvedor (só para a conta ligada no Lumbra Control)
// 6.3: tela inicial discreta — prancheta tática estática (sem 3D, custo zero)
function heroBoard(m) {
  const lum = (h) => { const x = String(h || '').replace('#', ''); if (x.length < 6) return 0.5; const [r, g, b] = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255); return 0.3 * r + 0.59 * g + 0.11 * b; };
  let k = (m && m.c1) || '#2fe08a'; if (lum(k) < 0.22) k = (m && m.c2 && lum(m.c2) > 0.22) ? m.c2 : '#2fe08a';
  const F = [[50, 90], [18, 72], [39, 75], [61, 75], [82, 72], [30, 52], [50, 56], [70, 52], [22, 30], [50, 24], [78, 30]];
  const dots = F.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i ? 3.1 : 3.4}" fill="${i ? k : '#f4c542'}" stroke="#fff" stroke-width=".7"/>`).join('');
  const arr = '<path d="M30 52 Q 24 40 22 33" /><path d="M70 52 Q 78 42 78 33" /><path d="M50 56 L 50 28" stroke-dasharray="2 2"/>';
  const nm = esc((m && (m.short || m.club)) || 'PRANCHETA').toUpperCase().slice(0, 12);
  return `<div class="t2-board"><div class="t2-bigname">${nm}</div><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <g fill="none" stroke="#ffffff2a" stroke-width=".6"><rect x="4" y="4" width="92" height="92" rx="2"/><line x1="4" y1="4" x2="96" y2="4"/><circle cx="50" cy="4" r="13"/><rect x="26" y="78" width="48" height="18"/><rect x="38" y="89" width="24" height="7"/><path d="M40 78 A 10 10 0 0 1 60 78"/></g>
  <g fill="none" stroke="${k}" stroke-width=".8" opacity=".7" stroke-linecap="round">${arr}</g>${dots}</svg><div class="t2-hud"><i></i>PRANCHETA TÁTICA</div></div>`;
}
// 6.3: oferta de R$ 1,99 bem visível ao entrar (uma vez por dia até comprar)
function promoPop(n = 0) { try { if (!promoOn() || document.querySelector('.promo-ov') || S.G) return; if (document.querySelector('.sheet, .sheet-wrap, .modal-bg, .intro-ov, .tvc, .dld')) { if (n < 60) setTimeout(() => promoPop(n + 1), 1500); return; } const d = new Date().toDateString(); if (localStorage.getItem('prancheta.promo') === d) return; localStorage.setItem('prancheta.promo', d); H.tpromo(); } catch {} }
H.tpromo = () => { if (!promoOn()) return; const el = document.createElement('div'); el.className = 'promo-ov'; el.innerHTML = `<div class="promo-box">${promoCard(true)}<button class="promo-x" data-a="promox">Agora não</button></div>`; el.addEventListener('click', (e) => { if (e.target === el) el.remove(); }); document.body.appendChild(el); try { window.LumbraAnalytics?.event('promo_ver', {}); } catch {} };
H.promox = () => document.querySelector('.promo-ov')?.remove();
function devChip() { const el = document.getElementById('t2dev'); if (!el) return; el.innerHTML = window.PISDEV?.() ? '<button class="t2-dev" data-a="tdev">DEV</button>' : ''; try { document.querySelectorAll('.pf-n').forEach((x) => { if (window.PISDEV?.()) x.textContent = '∞'; }); } catch {} }
H.tdev = () => openSheet(`<h2>🛠️ Modo desenvolvedor</h2><p class="xs mut">Só a sua conta vê isso. Todos os itens da loja estão liberados, Pranfixas infinitas e Sócio ativo.</p>
  <div class="list">${[['dclub', '💰 +R$ 100 milhões no caixa do clube'], ['dme', '👤 +R$ 50 milhões no seu bolso'], ['dfit', '⚡ Elenco 100% descansado e sem lesões'], ['drep', '⭐ +20 de reputação'], ['dchal', '🎯 Zerar tentativas do Desafio da Semana'], ['dshop', '🛍️ Abrir a Loja']].map(([k, t]) => `<button class="li tap" data-a="ddo" data-v="${k}" style="width:100%;text-align:left"><span class="grow">${t}</span>›</button>`).join('')}</div>`);
H.ddo = async (k) => {
  if (k === 'dshop') { closeSheet(); H.tloja('dest'); return; }
  if (k === 'dchal') { try { const o = JSON.parse(localStorage.getItem('prancheta.on') || '{}'); for (const x of Object.keys(o)) if (/^ch|try|tent/i.test(x)) delete o[x]; localStorage.setItem('prancheta.on', JSON.stringify(o)); } catch {} toast('Tentativas do desafio zeradas'); return; }
  if (!S.G) { const m = SL[getSlot()]; if (!m) { toast('Abra uma carreira primeiro'); return; } const g = await loadGame(); if (!g) return; S.G = g; }
  const G = S.G, c = G.me.job ? G.clubs[G.me.job.cid] : null;
  if (k === 'dclub') { if (!c) return toast('Você está sem clube'); c.money += 1e8; }
  if (k === 'dme') G.me.money += 5e7;
  if (k === 'dfit' && c) for (const p of G.players) if (p && p.club === c.id) { p.fit = 100; p.inj = 0; }
  if (k === 'drep') G.me.rep = Math.min(100, G.me.rep + 20);
  await saveGame(G); centerNote('Feito!', 1200); if (document.querySelector('.t2x')) title();
};
// apresentação do Online na primeira vez depois de atualizar
const INTRO = [
  ['🌍', 'Prancheta Online', 'Agora você joga contra todo mundo. Seus títulos da carreira contam no ranking geral, e o mês vira uma temporada com divisões do Bronze à Lenda.', '#2fe08a'],
  ['🎯', 'Desafio da Semana', 'Toda semana, a mesma situação para todos os técnicos: um clube, cinco jogos difíceis. Monte a escalação e a tática e dispute o topo.', '#f4c542'],
  ['🤝', 'Liga com amigos', 'Crie uma liga, mande o código e escolha um clube real. As rodadas acontecem no horário marcado, e tem conversa e mercado entre vocês.', '#4cc9f0'],
];
function intro() {
  let i = 0; const el = document.createElement('div'); el.className = 'intro';
  const draw = () => { const [ic, t, d, c] = INTRO[i]; el.innerHTML = `<div class="intro-box" style="--ic:${c}"><div class="intro-ic">${ic}</div><small>NOVIDADE · ${i + 1}/${INTRO.length}</small><h2>${t}</h2><p>${d}</p><div class="intro-dots">${INTRO.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="row" style="gap:8px">${i < INTRO.length - 1 ? '<button class="btn ghost" data-k="skip">Pular</button><button class="btn pri grow" data-k="next">Próximo ›</button>' : '<button class="btn ghost" data-k="skip">Agora não</button><button class="btn pri grow" data-k="go">Escolher meu apelido</button>'}</div></div>`; };
  draw(); document.body.appendChild(el);
  el.onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; if (k === 'next') { i++; draw(); return; } localStorage.setItem('prancheta.intro61', '1'); el.remove(); if (k === 'go') H.tonline('inicio'); else { firstCommunity(); dailyCheck(); } };
}
const slotName = (s) => 'Espaço ' + s.slice(-1);
H.tslots = () => {
  openSheet(`<h2>Carreiras salvas</h2><div class="list">${SLOTS.map((sl) => { const m = SL[sl]; return `<div class="li"><div class="grow"><b>${slotName(sl)}${sl === getSlot() ? ' · atual' : ''}</b><div class="xs mut">${m ? `${esc(m.name || '')} · ${esc(m.club)}${m.year ? ` · ${m.year}` : ''}` : 'Vazio'}</div></div>${m ? `<button class="btn sm pri" data-a="tslot" data-v="${sl}:load">Jogar</button><button class="btn sm red" data-a="tslot" data-v="${sl}:del">Apagar</button>` : `<button class="btn sm" data-a="tslot" data-v="${sl}:new">Nova aqui</button>`}</div>`; }).join('')}</div><p class="xs mut">Até 3 carreiras diferentes ao mesmo tempo, cada uma no seu espaço.</p>`);
};
H.tslot = async (v) => {
  const [sl, a] = v.split(':');
  if (a === 'del') { if (S.delConf !== sl) { S.delConf = sl; toast('Toque de novo em Apagar para confirmar'); return; } S.delConf = null; await deleteGame(sl); closeSheet(); toast('Carreira apagada'); title(); return; }
  setSlot(sl); closeSheet(); if (a === 'load') H.loadsave(); else { title(); H.ng(); }
};
H.tset = () => openSheet(setHtml());
function setHtml() {
  const seg = (k, opts) => `<div class="seg" style="margin:0">${opts.map(([v, l]) => `<button class="${SET[k] === v ? 'on' : ''}" data-a="setv" data-v="${k}:${typeof v === 'boolean' ? (v ? 1 : 0) : v}">${l}</button>`).join('')}</div>`;
  const me = S.G?.me; const car = me?.job ? `<div class="field"><label>Renovação automática de contratos (desta carreira)</label><div class="seg" style="margin:0">${[[0, 'Desligada'], [1, 'Ligada']].map(([v, l]) => `<button class="${+!!me.autoRen === v ? 'on' : ''}" data-a="setcar" data-v="autoRen:${v}">${l}</button>`).join('')}</div><div class="xs mut">Renova sozinho quem joga, dentro do teto salarial, uns 6 meses antes do fim do contrato. Quem está à venda ou marcado "não renovar" fica de fora.</div></div><div class="field"><label>Licenças de treinador (desta carreira)</label><div class="seg" style="margin:0">${[[1, 'Ligadas'], [0, 'Desligadas']].map(([v, l]) => `<button class="${+!!me.licOn === v ? 'on' : ''}" data-a="setcar" data-v="licOn:${v}">${l}</button>`).join('')}</div></div>` : '';
  return `<h2>Configurações</h2>${car}${window.PranchetaNative?.googleSignIn ? `<button class="gl-row" data-a="gconta"><span>🛡️</span><span class="grow"><b>Conta Google</b><small>${gLogged() ? "Conectada · backup automático ligado" : "Proteja suas carreiras e itens"}</small></span><i>›</i></button>` : ""}
  <div class="field"><label>Moeda do jogo</label>${seg('cur', [['BRL', 'R$ Real'], ['USD', 'US$ Dólar'], ['EUR', '€ Euro']])}</div>
  <div class="field"><label>Efeitos sonoros (menus e botões)</label>${seg('sfx', [[true, 'Ligados'], [false, 'Desligados']])}</div>
  <div class="field"><label>Música do menu</label>${seg('music', [[true, 'Ligada'], [false, 'Desligada']])}</div>
  <div class="field"><label>Som da torcida e do jogo</label>${seg('crowd', [[true, 'Ligado'], [false, 'Desligado']])}</div>
  <div class="field"><label>Voz do narrador</label>${seg('voice', [['celular', 'Ligada'], ['off', 'Desligada']])}<div class="xs mut">Usa a voz do celular. Em breve: narração gravada.</div></div>
  <div class="field"><label>Dia de jogo (só em jogos grandes)</label>${seg('matchday', [[true, 'Ligado'], [false, 'Desligado']])}</div>
  <div class="field"><label>Redes sociais do jogo</label>${seg('social', [[true, 'Ligadas'], [false, 'Desligadas']])}</div>
  <div class="field"><label>Partida ao vivo</label>${seg('view3d', [['3d', '3D'], ['2d', '2D']])}</div>
  <div class="field"><label>Qualidade do 3D</label>${seg('q3d', [[0, 'Leve'], [1, 'Normal'], [2, 'Alta']])}</div>
  <div class="field"><label>Tema</label>${seg('theme', [['escuro', 'Escuro'], ['claro', 'Claro']])}</div>
  <div class="field"><label>Cores do seu clube na interface</label>${seg('clubTheme', [[true, 'Ligado'], [false, 'Desligado']])}</div>
  <div class="field"><label>Interface</label>${seg('simple', [[false, 'Completa'], [true, 'Simplificada']])}</div>
  <div class="field"><label>Velocidade inicial da partida ao vivo</label>${seg('speed', [[1, '1x'], [2, '2x'], [4, '4x'], [8, '8x']])}</div>
  <div class="field"><label>Replays dos gols</label>${seg('replays', [[true, 'Ligados'], [false, 'Desligados']])}</div>
  <div class="field"><label>Narrador</label>${seg('narrador', [['empolgado', 'Empolgado'], ['classico', 'Clássico'], ['resenha', 'Resenha']])}</div>
  <div class="field"><label>Legenda de narração no campo</label>${seg('narr', [[true, 'Mostrar'], [false, 'Esconder']])}</div>
  <div class="field"><label>Vibração nos gols</label>${seg('vib', [[true, 'Ligada'], [false, 'Desligada']])}</div>
  <div class="field"><label>Notificações (lembretes de jogos, propostas e empresas)</label>${seg('notif', [[true, 'Ligadas'], [false, 'Desligadas']])}${notifSupported() ? '<button class="btn sm" style="margin-top:6px" data-a="setnotif">🔔 Permitir notificações</button>' : '<div class="xs mut">Este navegador não suporta notificações; no APK elas funcionam.</div>'}</div>
  <div class="field"><label>Cor de destaque</label><div class="row" style="gap:8px">${Object.entries(ACCENTS).map(([k, [c]]) => `<button class="swatch ${SET.accent === k ? 'on' : ''}" style="background:${c}" data-a="setv" data-v="accent:${k}"></button>`).join('')}</div></div>
  <div class="field"><label>Tamanho do texto</label>${seg('size', [['pequeno', 'Pequeno'], ['normal', 'Normal'], ['grande', 'Grande']])}</div>
  <div class="field"><label>Efeitos visuais do menu</label>${seg('fx', [['auto', 'Automático'], ['lo', 'Leves (mais rápido)'], ['hi', 'Completos']])}</div>
  <div class="field"><label>Ao clicar em Continuar com jogo do seu time</label>${seg('fast', [[false, 'Abrir pré-jogo'], [true, 'Resultado rápido direto']])}</div>`;
}
H.setv = (v) => { const [k, x] = v.split(':'); SET[k] = typeof DEFV[k] === 'boolean' ? x === '1' : typeof DEFV[k] === 'number' ? +x : x; saveSet(); if (k === 'music') { if (SET.music && !S.G) musicOn(); else musicOff(); } if (k === 'voice' && SET.voice !== 'off') { import('./ui/audio.js').then((a) => a.say('Narração ligada. Bola rolando!', 'teste', true)); } replaceSheet(setHtml()); applyTheme(); if (k === 'fx') { try { localStorage.removeItem('prancheta.fxlo'); } catch {} perfProbe(); } if (S.G) render(); };
const DEFV = DEF;
H.setcar = (v) => { const [k, x] = v.split(':'); const G = S.G; if (!G?.me) return; if (k === 'licOn') { if (+x && !G.me.licOn) licInit(G, true, G.me.job ? G.clubs[G.me.job.cid]?.rep : 0); else G.me.licOn = !!+x; } else G.me[k] = !!+x; save(); if (document.querySelector('.modal-bg .sheet')) replaceSheet(setHtml()); else render(); };
H.setnotif = async () => { const ok = await askNotif(); toast(ok ? '🔔 Notificações liberadas' : 'Permissão negada ou indisponível'); };
H.tnews = () => openSheet(`<h2>🆕 Novidades da versão 8.0</h2><div class="list">${[
  ['🏟️', 'Tela inicial nova no estilo dos grandes jogos de futebol, com vídeo de estádio ao fundo'],
  ['⚽', 'Modo jogador: acertar o verde agora dá de 55% a 75% de chance de gol, a chance aparece antes do chute e são 3 lances por jogo'],
  ['📄', 'Renovação automática de contratos (liga e desliga na criação da carreira e em Configurações)'],
  ['🎓', 'Licenças de treinador C, B, A e Pro: faça os cursos para treinar clubes maiores'],
  ['🧱', 'Formação sem a bola e força da marcação (leve, normal ou forte)'],
  ['🌐', 'Datapacks da comunidade: publique e instale escudos e elencos com um toque'],
  ['🎟️', 'Códigos de resgate na Loja'],
  ['🔥', 'Clássicos com nome de verdade: Fla-Flu, Gre-Nal, Majestoso, El Clásico, Superclásico e muitos outros'],
  ['🚪', 'Vestiário com personalidades: líderes, padrinhos de jovens, temperamentais e individualistas'],
  ['🧑‍💼', 'Momentos do técnico ao vivo: decida na beira do campo nas horas quentes do jogo'],
  ['🔢', 'Número das costas certinho na partida 3D (de 1 a 99)'],
  ['🐞', 'Várzea com jogos já no ano da fundação e pacotes sem extensão instalando normal'],
  ['🌍', '8.0.1: filtro de país na busca de jogadores, mais países nas outras bases e olheiros em 17 regiões do mundo'],
  ['⚙️', '8.0.1: renovação automática e licenças agora dá para ligar e desligar em Mais → Opções, dentro da carreira'],
  ['🖼️', '8.0.1: ícone novo do jogo'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 7.0</h3><div class="list">${[
  ['⚽', 'Carreira de Jogador: crie seu jogador aos 16 anos, faça a peneira, treine, evolua e decida os lances na partida 3D'],
  ['🏟️', 'Tela inicial nova com o estádio em vídeo, e uma central da carreira muito mais bonita'],
  ['🇧🇪', 'Novas ligas: Bélgica e Turquia'],
  ['🏆', 'Formatos reais: Série B com playoff de acesso (3º x 6º e 4º x 5º), Champions e Liga Europa com fase de liga de 36 clubes, Copa do Mundo com 48 seleções'],
  ['🚩', 'Bandeira do país nos jogadores'],
  ['💎', 'Faixas novas e brilhantes no perfil: Diamante, Holográfico, Galáxia, Aurora e mais'],
  ['🪙', 'Pacotes de Pranfixas muito maiores (R$ 4,90 = 300 Pranfixas)'],
  ['⬇️', 'Atualizar o jogo agora baixa e instala a versão certa por dentro do app'],
  ['🎬', 'Abertura da Lumbra Games nova e partida 3D mais leve'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 6.3</h3><div class="list">${[
  ['⚡', 'Jogo mais leve: o celular é medido sozinho e os efeitos pesados desligam quando precisa (ou escolha em Configurações)'],
  ['🎬', 'Abertura nova com os refletores da Lumbra Games e tela inicial mais limpa'],
  ['⏩', 'Simular só para no que é muito importante e diz o motivo; a pré-temporada é escolhida sozinha'],
  ['🌍', 'Mundial de Clubes todo ano com os campeões continentais'],
  ['🏆', 'Seleções: Copa com 32, Copa Africana, Copa da Ásia, Copa Ouro, Liga das Nações, Finalíssima, Sub-20 e Olimpíadas'],
  ['📺', 'Convocação estilo TV, calendário único clube + seleção e sala de troféus da seleção'],
  ['⏰', 'Dia de fechamento da janela ao vivo'],
  ['👕', 'Camisas com listras, faixas e metades como as reais; dono do clube pode editar o uniforme'],
  ['📋', 'Elencos com as grandes transferências do meio de 2026 (carreiras novas)'],
  ['🏟️', 'Torcida com humor: faixas de protesto quando vai mal, festa quando vai bem; mosaico só em fase ruim ou final'],
  ['🛡️', 'Divisões com níveis: Bronze 3, 2, 1 até a Lenda, e prêmio maior a cada nível'],
  ['📣', 'Chame um amigo, oferta de boas-vindas com moldura exclusiva e botão de limpar a caixa de entrada'],
  ['🐞', 'Correções: árbitro preso na entrada, pontos do ranking, erro ao criar liga com o motivo, e mais'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 6.2</h3><div class="list">${[
  ['⚽', 'Partida 3D com jogadores novos, movimentos gravados de pessoas reais e corpos diferentes'],
  ['👕', 'Uniformes com escudo no peito, número nas costas e patrocinadores de cada clube'],
  ['📺', 'Partida em tela cheia, placar de TV no estilo de cada campeonato e painel de dados'],
  ['🎺', 'Entrada pelo túnel, câmeras diferentes, hino e jogadores correndo para as posições'],
  ['🏟️', 'Festa na arquibancada: mosaico, bandeirões e cantos da torcida'],
  ['🧠', 'Os atributos da carta valem no jogo: velocidade, finalização, passe e defesa'],
  ['🎨', 'Tela inicial e carreira com visual novo, tudo cabendo na tela'],
  ['🛍️', 'Loja nova, mais leve, com emblemas e molduras redesenhados e preços menores'],
  ['🏆', 'Online com pódio no ranking e visual novo'],
  ['🛡️', 'Entre com o Google e nunca perca sua carreira'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 6.1</h3><div class="list">${[
  ['🌍', 'Online com tela própria: início com mural, ranking geral, temporada mensal e Desafio da Semana'],
  ['🛡️', 'Divisões do Bronze à Lenda, com selo no perfil no fim de cada temporada'],
  ['🎯', 'Desafio da Semana com lances animados, campeões da semana passada e histórico'],
  ['🤝', 'Liga com amigos: conversa, resumo e placares animados de cada rodada'],
  ['🎨', 'Seu visual: molduras animadas, emblemas, faixas e títulos, com tela de coleção'],
  ['🏅', 'Conquistas online e sala de troféus no perfil'],
  ['🎁', 'Eventos com missões e itens exclusivos'],
  ['🎆', 'Comemoração de gol especial na partida 3D e temas para a tela inicial'],
  ['🔔', 'Lembretes no celular do Desafio e da rodada da liga'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 6.0</h3><div class="list">${[
  ['🌐', 'Prancheta Online: ranking geral, perfil e card para compartilhar'], ['🤝', 'Liga com amigos com rodadas em horário fixo'], ['🎉', 'Premiação de fim de temporada nova'], ['🇷🇺', 'Novas ligas: Rússia e Ucrânia'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 5.1</h3><div class="list">${[
  ['🏆', 'Final com taça: ela aparece no pedestal na entrada e o campeão levanta e comemora'],
  ['🎺', 'No 3D os times entram em campo e ficam perfilados para o hino'],
  ['👔', 'Dono de clube: propostas de patrocínio, preço do ingresso com público estimado e jogos do clube'],
  ['🌱', 'Sub-20 de qualquer clube do jogo'],
  ['📊', 'A tabela da tela inicial mostra o campeonato do próximo jogo'],
  ['💸', 'Custo de vida acompanha seu patrimônio e a marca própria ficou bem mais difícil'],
  ['🐞', 'Corrigidos: tela preta no pênalti, "R$ NaN" nas finanças, empréstimo travado na 1ª semana e travamento no fim da temporada'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div><h3 style="margin-top:14px">Versão 5.0</h3><div class="list">${[
  ['📋', 'Tática nova estilo EA FC: campo em perspectiva, abas Elenco/Táticas/Atribuições, reservas em grade e trocas sugeridas'],
  ['🎚️', 'Estilo de jogo com controles deslizantes — e o time realmente joga diferente no 3D e no 2D'],
  ['✏️', 'Prancheta ao vivo: pause, desenhe setas e o time obedece; substituições com o campo na tela'],
  ['🚩', 'Jogadas ensaiadas de escanteio e falta, com cobradores definidos'],
  ['🧑‍💼', 'Auxiliar técnico que analisa o adversário de verdade e sugere ajustes (dá vantagem real)'],
  ['💬', 'Conversas individuais com os jogadores: elogiar, cobrar, prometer vaga…'],
  ['⚽', '3D melhor: marcação, atacantes acompanhados, gol que entra conta como gol, textos discretos'],
  ['💰', 'Economia realista: salários, valores e premiações por fase, título e acesso; escolha Real, Dólar ou Euro'],
  ['⏩', 'Simular período (X jogos, até uma data, até a janela) com botão PARAR'],
  ['👔', 'Painel do Presidente: administre o clube que é seu enquanto treina outro'],
  ['🔊', 'Sons em tudo: menus, torcida, apito, gol e narração por voz'],
  ['📱', 'Redes sociais do jogo, dia de jogo nos jogos grandes e coletivas só nos jogos importantes'],
  ['🏟️', 'Tela inicial nova, escolha de modo com estrelas e ajustes antes de começar a carreira'],
  ['🤝', 'Comunidade no WhatsApp direto do jogo para mandar ideias e bugs'],
].map(([i, t]) => `<div class="li"><span style="font-size:20px">${i}</span><span class="grow">${t}</span></div>`).join('')}</div>`);
H.thelp = () => openSheet(`<h2>Como jogar</h2><div class="list">${[
  ['▶ Continuar', 'Avança o calendário. Nos jogos do seu time você escolhe jogar ao vivo ou ver só o resultado.'],
  ['📋 Tática', 'Escolha formação, instruções e escalação. Toque numa posição e depois no jogador. Salve táticas para trocar rápido.'],
  ['🌱 Base', 'Sub-20, Sub-17, olheiros e jovens de outras bases.'],
  ['💰 Mercado', 'Propostas, empréstimos, rede de olheiros e notícias do mercado.'],
  ['🏟️ Clube', 'Diretoria, finanças, estrutura, torcida, academias e comissão técnica.'],
  ['💼 Negócios', 'Seu patrimônio, empresas, patrocínios e clubes que você possui.'],
  ['🌍 Mundo', 'Jornal, temporadas, rivalidades, seleções, federações e história.'],
].map(([t, d]) => `<div class="li"><div class="grow"><b>${t}</b><div class="xs mut">${d}</div></div></div>`).join('')}</div>`);

// ---------- tela inicial nova: partículas e brilhos ----------
function t2Fx() {
  const cv = document.getElementById('t2fx'); if (!cv) return; const g = cv.getContext('2d'); const dpr = Math.min(1.5, devicePixelRatio || 1);
  const P = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, s: Math.random() }));
  let w = 0, h = 0; const fit = () => { w = cv.width = Math.round(cv.clientWidth * dpr); h = cv.height = Math.round(cv.clientHeight * dpr); }; fit(); addEventListener('resize', fit);
  const step = (t) => { if (!cv.isConnected) return; g.clearRect(0, 0, w, h);
    for (const p of P) { p.y -= 0.00025 * p.z; p.x += Math.sin(t / 3000 + p.s * 9) * 0.0002; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const a = (0.25 + 0.5 * Math.abs(Math.sin(t / 900 + p.s * 20))) * p.z; g.fillStyle = p.s < 0.6 ? `rgba(120,255,200,${a})` : p.s < 0.85 ? `rgba(255,255,255,${a})` : `rgba(255,214,102,${a})`; const r = (0.6 + p.z * 1.6) * dpr; g.beginPath(); g.arc(p.x * w, p.y * h, r, 0, 6.283); g.fill(); }
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// ---------- fundo animado: estádio à noite ----------
let bgRaf = 0;
function startBg() {
  cancelAnimationFrame(bgRaf);
  const cv = document.getElementById('bgcv'); if (!cv) return; const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const crowd = Array.from({ length: 900 }, () => [Math.random(), Math.random(), Math.random()]);
  let flashes = [];
  const frame = (t) => {
    if (!document.getElementById('bgcv')) return;
    const W = cv.width = Math.round(innerWidth * dpr), H2 = cv.height = Math.round(innerHeight * dpr);
    const sky = ctx.createLinearGradient(0, 0, 0, H2); sky.addColorStop(0, '#02060a'); sky.addColorStop(0.5, '#071812'); sky.addColorStop(1, '#03100a'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H2);
    // arquibancada
    const top = H2 * 0.18, base = H2 * 0.55;
    ctx.fillStyle = '#0a1512'; ctx.beginPath(); ctx.moveTo(0, base); ctx.lineTo(0, top + H2 * 0.08); ctx.quadraticCurveTo(W / 2, top - H2 * 0.05, W, top + H2 * 0.08); ctx.lineTo(W, base); ctx.fill();
    for (const [x, y, k] of crowd) { const yy = top + H2 * 0.06 + y * (base - top - H2 * 0.06) - Math.sin(x * Math.PI) * H2 * 0.05; const tw = 0.25 + 0.35 * Math.abs(Math.sin(t / 900 + k * 40)); ctx.fillStyle = `rgba(${k < 0.33 ? '255,255,255' : k < 0.66 ? '47,224,138' : '244,197,66'},${tw * 0.5})`; ctx.fillRect(x * W, yy, 2 * dpr, 2 * dpr); }
    // gramado em perspectiva
    const gy = base; const g = ctx.createLinearGradient(0, gy, 0, H2); g.addColorStop(0, '#0f4a2b'); g.addColorStop(1, '#16683c'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(W * 0.08, gy); ctx.lineTo(W * 0.92, gy); ctx.lineTo(W * 1.2, H2); ctx.lineTo(-W * 0.2, H2); ctx.fill();
    for (let i = 0; i < 9; i++) { if (i % 2) continue; const a = i / 9, b2 = (i + 1) / 9; ctx.fillStyle = 'rgba(255,255,255,.03)'; ctx.beginPath(); ctx.moveTo(W * (0.08 + 0.84 * a), gy); ctx.lineTo(W * (0.08 + 0.84 * b2), gy); ctx.lineTo(W * (-0.2 + 1.4 * b2), H2); ctx.lineTo(W * (-0.2 + 1.4 * a), H2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.moveTo(W / 2, gy); ctx.lineTo(W / 2, H2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(W / 2, gy + (H2 - gy) * 0.45, W * 0.12, (H2 - gy) * 0.16, 0, 0, 7); ctx.stroke();
    // refletores e fachos
    for (const [lx, dir] of [[0.12, 1], [0.88, -1]]) {
      const x = W * lx, y = H2 * 0.08; const sw = Math.sin(t / 2600 + lx * 5) * 0.12;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, H2 * 0.5); gr.addColorStop(0, 'rgba(255,255,230,.35)'); gr.addColorStop(1, 'rgba(255,255,230,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H2);
      ctx.fillStyle = 'rgba(255,255,220,.06)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(W * (0.5 + dir * (-0.05 + sw)), H2); ctx.lineTo(W * (0.5 + dir * (0.25 + sw)), H2); ctx.fill();
      ctx.fillStyle = '#fffbe6'; for (let k = 0; k < 6; k++) ctx.fillRect(x - 15 * dpr + (k % 3) * 11 * dpr, y - 6 * dpr + Math.floor(k / 3) * 7 * dpr, 8 * dpr, 5 * dpr);
    }
    // flashes de câmera na torcida
    if (Math.random() < 0.15) flashes.push([Math.random() * W, top + Math.random() * (base - top) * 0.8, 1]);
    flashes = flashes.filter((f) => (f[2] -= 0.08) > 0); for (const [x, y, a] of flashes) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 3 * dpr * a, 0, 7); ctx.fill(); }
    // vinheta
    const v = ctx.createRadialGradient(W / 2, H2 / 2, H2 * 0.3, W / 2, H2 / 2, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H2);
    bgRaf = requestAnimationFrame(frame);
  };
  bgRaf = requestAnimationFrame(frame);
}
H.fs = () => goFull();
async function goFull() {
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {}
  try { await screen.orientation?.lock?.('landscape'); } catch {}
}
H.loadsave = async () => { goFull(); musicOff(); const G = await loadGame(); if (!G) { toast('Nenhum jogo salvo'); return; } S.G = G; migrate(G); if (!G.nat) { initNations(G); natSetupYear(G); G.nat.fix.forEach((f) => { if (f.w < G.week) f.skip = true; }); G.nat.fix = G.nat.fix.filter((f) => !f.skip); G.nat.fix.forEach((f, i) => (f.i = i)); for (const T of Object.values(G.nat.tours)) T.ko = []; } else initNations(G); G.me.cd ||= {}; initUniverse(G); initBiz(G); if (!G.comps.U17) { if (G.week < 24) setupU17(G, G.week + 1); else ensureU17(G); } if (G.me.job) ensureBase(G, G.me.job.cid); S.tab = 'home'; S.page = null; render(); };
H.ng = () => { goFull(); S.ng = { step: 0, name: '', age: 32, mode: 'sub20', lg: 'BRA', club: null, nat: 'BR', style: 'equil', origin: 'exjog', color: 'esmeralda' }; wiz(); };

const MODES = {
  sub20: { ic: '🌱', k: 'CARREIRA', t: 'Começar no Sub-20', d: 'Você assume a base de qualquer clube do jogo. Revele garotos, ganhe nome e suba até o profissional.', dif: 3.5, din: 1, fam: 0.5, rec: true, g: ['#16a34a', '#064e3b'], p: ['Base, Sub-17 e olheiros', 'Propostas do profissional ao se destacar', 'Junte dinheiro e vire dono de clube'] },
  baixo: { ic: '🧗', k: 'CARREIRA', t: 'Técnico em início de carreira', d: 'Assuma o time principal de qualquer clube do mundo, de qualquer divisão, sem fama e sem dinheiro.', dif: 4, din: 1.5, fam: 1, g: ['#2563eb', '#1e1b4b'], p: ['Qualquer país e divisão', 'Diretoria exigente, pouca verba', 'Do pior ao topo'] },
  livre: { ic: '🌍', k: 'SEM AMARRAS', t: 'Modo livre', d: 'Escolha qualquer clube já como técnico experiente e com dinheiro no bolso para investir.', dif: 2, din: 4.5, fam: 4, g: ['#ca8a04', '#422006'], p: ['Fama e dinheiro desde o início', 'Ideal para montar um império', 'Compre clubes e empresas cedo'] },
};
const DIFS = [
  { n: 'Fácil', st: 1.5, d: 'Seu time rende um pouco acima, diretoria paciente e mais dinheiro no bolso.', bon: 1.5, money: 1.6, conf: 10 },
  { n: 'Normal', st: 3, d: 'O jogo como foi pensado: equilibrado.', bon: 0, money: 1, conf: 0 },
  { n: 'Difícil', st: 4, d: 'Adversários mais fortes contra você e diretoria cobrando mais.', bon: -1, money: 0.8, conf: -8 },
  { n: 'Lenda', st: 5, d: 'Para quem quer sofrer: tudo contra, menos dinheiro e paciência curta.', bon: -2, money: 0.6, conf: -15 },
];
const CSTYLE = { ofens: ['⚔️', 'Ofensivo', 'Time pra frente, muitos gols'], equil: ['⚖️', 'Equilibrado', 'Nem tanto ao ataque, nem à defesa'], defens: ['🛡️', 'Defensivo', 'Primeiro não sofrer gols'], posse: ['🎯', 'Posse de bola', 'Toque curto e paciência'], contra: ['⚡', 'Contra-ataque', 'Espera e mata em velocidade'] };
const CORIG = { exjog: ['👟', 'Ex-jogador', 'Respeito no vestiário'], analista: ['📊', 'Analista', 'Leitura tática apurada'], professor: ['📚', 'Professor', 'Começou dando aula de Educação Física'], base: ['🌱', 'Formador', 'Anos revelando garotos na base'] };
const CCOL = { esmeralda: ['#2fe08a', '#0e5a37'], ouro: ['#f4c542', '#6b4e0b'], gelo: ['#7fd6ff', '#164a66'], rubi: ['#ff5d73', '#5e1020'], ametista: ['#b38cff', '#3a1f6b'], grafite: ['#e9f2ee', '#2b3532'] };
const CNATS = ['BR', 'AR', 'UY', 'PT', 'ES', 'IT', 'EN', 'DE', 'FR', 'NL', 'CO', 'MX', 'US', 'JP'];
function coachCard(n) {
  const [c1, c2] = CCOL[n.color] || CCOL.esmeralda; const st = CSTYLE[n.style], og = CORIG[n.origin];
  const ini = (n.name || 'Seu Nome').split(/\s+/).filter(Boolean).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  const lv = Math.max(1, Math.min(5, Math.round((n.age - 22) / 9)));
  return `<div class="cc-card" style="--c1:${c1};--c2:${c2}"><div class="cc-holo"></div><div class="cc-top"><span class="cc-tag">TÉCNICO</span><span class="cc-flag">${COUNTRIES[n.nat]?.flag || '🏳️'}</span></div>
    <div class="cc-av"><svg viewBox="0 0 100 100"><defs><linearGradient id="ccg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient></defs><circle cx="50" cy="34" r="17" fill="url(#ccg)"/><path d="M16 96c3-24 17-36 34-36s31 12 34 36z" fill="url(#ccg)"/><path d="M42 62l8 14 8-14" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/></svg><b>${esc(ini || '?')}</b></div>
    <div class="cc-name" id="ccname">${esc(n.name || 'Seu nome')}</div>
    <div class="cc-sub"><span id="ccage">${n.age} anos</span> · ${esc(COUNTRIES[n.nat]?.name || '')}</div>
    <div class="cc-badges"><span>${st[0]} ${st[1]}</span><span>${og[0]} ${og[1]}</span></div>
    <div class="cc-exp"><small>Experiência</small><i>${'★'.repeat(lv)}<u>${'★'.repeat(5 - lv)}</u></i></div></div>`;
}
function wizSteps(i) { return `<div class="wz-steps">${['Treinador', 'Modo', 'Clube', 'Ajustes'].map((l, k) => `<div class="${k < i ? 'ok' : k === i ? 'on' : ''}"><span>${k < i ? '✓' : k + 1}</span>${l}</div>`).join('<i></i>')}</div>`; }
function wiz() {
  const n = S.ng;
  let h = `<div class="wiz"><div class="wz-top"><button class="btn sm" data-a="wback">‹ Voltar</button>${wizSteps(n.step)}<span style="width:70px"></span></div><div class="body">`;
  if (n.step === 0) {
    h += `<div class="cc-wrap"><div class="cc-left">${coachCard(n)}</div><div class="cc-form">
      <div class="cc-f"><label>Nome do técnico</label><input id="ngname" value="${esc(n.name)}" placeholder="Ex.: Carlos Andrade" maxlength="30" data-in="wname" autocomplete="off"></div>
      <div class="cc-row"><div class="cc-f"><label>Idade</label><div class="cc-age"><button class="btn sm" data-a="wage" data-v="-1">−</button><b id="ngage2">${n.age}</b><button class="btn sm" data-a="wage" data-v="1">+</button></div></div>
        <div class="cc-f grow"><label>Nacionalidade</label><select data-ch="wnat" data-title="Nacionalidade">${CNATS.filter((k) => COUNTRIES[k]).map((k) => `<option value="${k}" ${n.nat === k ? 'selected' : ''}>${COUNTRIES[k].flag} ${esc(COUNTRIES[k].name)}</option>`).join('')}</select></div></div>
      <div class="cc-f"><label>Estilo de jogo</label><div class="cc-opts">${Object.entries(CSTYLE).map(([k, [i, t, d]]) => `<button class="cc-o ${n.style === k ? 'on' : ''}" data-a="wsty" data-v="${k}" title="${esc(d)}"><span>${i}</span>${t}</button>`).join('')}</div><div class="xs mut" style="margin-top:3px">${esc(CSTYLE[n.style][2])} · vira a tática inicial do seu time.</div></div>
      <div class="cc-f"><label>Origem</label><div class="cc-opts">${Object.entries(CORIG).map(([k, [i, t, d]]) => `<button class="cc-o ${n.origin === k ? 'on' : ''}" data-a="wori" data-v="${k}" title="${esc(d)}"><span>${i}</span>${t}</button>`).join('')}</div><div class="xs mut" style="margin-top:3px">${esc(CORIG[n.origin][2])}.</div></div>
      <div class="cc-f"><label>Cor do seu cartão</label><div class="cc-cols">${Object.entries(CCOL).map(([k, [a, b2]]) => `<button class="cc-sw ${n.color === k ? 'on' : ''}" style="background:linear-gradient(135deg,${a},${b2})" data-a="wcol" data-v="${k}"></button>`).join('')}</div></div>
      <button class="btn pri big blk" data-a="w1">Continuar ›</button></div></div>`;
  } else if (n.step === 1) {
    h += `<div class="md-modes">${Object.entries(MODES).map(([k, M], i) => `<button class="md-card ${n.mode === k ? 'on' : ''}" data-a="wmode" data-v="${k}" style="--d:${i * 0.08}s;--g1:${M.g[0]};--g2:${M.g[1]}">
      ${M.rec ? '<span class="md-rib">RECOMENDADO</span>' : ''}<div class="md-art"><span>${M.ic}</span></div>
      <div class="md-body"><small>${M.k}</small><b>${M.t}</b><p>${M.d}</p>
      <div class="md-rows"><div><span>Dificuldade</span>${starsH(M.dif)}</div><div><span>Dinheiro inicial</span>${starsH(M.din)}</div><div><span>Fama inicial</span>${starsH(M.fam)}</div></div>
      <ul>${M.p.map((x) => `<li>${x}</li>`).join('')}</ul></div>${n.mode === k ? '<span class="md-check">✓</span>' : ''}</button>`).join('')}</div>
    <button class="btn pri big blk" style="max-width:420px;margin:10px auto 0" data-a="w2">Próximo ›</button>`;
  } else if (n.step === 2) {
    const lgs = LEAGUES; // 5.1: sub-20 de qualquer clube do jogo
    const clubs = S.preview.clubs.filter((c) => c.league === n.lg).sort((a, b) => b.rep - a.rep);
    const sel = clubs.find((c) => c.id === n.club);
    h += `<div class="hint" style="margin-bottom:10px">${n.mode === 'sub20' ? 'Escolha o clube onde você vai treinar o Sub-20 — pode ser qualquer clube do jogo.' : 'Escolha seu clube. As estrelas mostram a força do elenco.'}</div>`;
    { const cts = [...new Set(LEAGUES.map((l) => l.country))]; const ct = n.ct || LEAGUES.find((l) => l.id === n.lg)?.country || 'BR';
      h += `<div class="chips" style="margin-bottom:8px">${cts.map((k) => `<span class="chip ${ct === k ? 'on' : ''}" data-a="wct" data-v="${k}">${COUNTRIES[k]?.flag || ''} ${esc(COUNTRIES[k]?.name || k)}</span>`).join('')}</div>`;
      h += `<div class="seg" style="margin:0 0 10px">${lgs.filter((l) => l.country === ct).map((l) => `<button class="${n.lg === l.id ? 'on' : ''}" data-a="wlg" data-v="${l.id}">${esc(l.short || l.name)}</button>`).join('')}</div>`; }
    h += `<div class="clubgrid">${clubs.map((c) => `<div class="li tap ${n.club === c.id ? 'sel' : ''}" data-a="wclub" data-v="${c.id}">${crest(c, 34)}<div class="grow"><div class="b ell">${esc(c.name)}</div><div class="xs ell">${starsH(clubStars(c.rep))}</div></div></div>`).join('')}</div></div>
    <div class="wz-foot">${sel ? `<div class="wz-sel">${crest(sel, 30)}<div><b>${esc(sel.name)}</b><div class="xs">${starsH(clubStars(sel.rep))} <span class="mut">· ${esc(LEAGUES.find((l) => l.id === sel.league)?.short || '')}</span></div></div></div>` : '<div class="xs mut">Toque num clube para escolher</div>'}<button class="btn pri big" data-a="w3a" ${n.club == null ? 'disabled' : ''}>Próximo ›</button></div>`;
    app.innerHTML = h + '</div>'; return;
  } else {
    const o = n.opt; const seg = (k, opts) => `<div class="seg" style="margin:0">${opts.map(([v, l]) => `<button class="${o[k] === v ? 'on' : ''}" data-a="wopt" data-v="${k}:${typeof v === 'boolean' ? (v ? 1 : 0) : v}">${l}</button>`).join('')}</div>`;
    const D = DIFS[o.dif];
    h += `<div class="wz-set"><div class="ws-col">
      <div class="ws-card"><h3>🎚️ Dificuldade</h3><div class="ws-difs">${DIFS.map((d, i) => `<button class="ws-dif ${o.dif === i ? 'on' : ''}" data-a="wopt" data-v="dif:${i}"><b>${d.n}</b>${starsH(d.st)}</button>`).join('')}</div><div class="xs mut" style="margin-top:6px">${D.d}</div></div>
      <div class="ws-card"><h3>⚽ Partida ao vivo</h3><div class="ws-f"><label>Visão</label>${seg('view3d', [['3d', '3D'], ['2d', '2D']])}</div><div class="ws-f"><label>Qualidade do 3D</label>${seg('q3d', [[0, 'Leve'], [1, 'Normal'], [2, 'Alta']])}</div><div class="ws-f"><label>Velocidade inicial</label>${seg('speed', [[1, '1x'], [2, '2x'], [4, '4x']])}</div></div>
    </div><div class="ws-col">
      <div class="ws-card"><h3>🌐 Mundo e carreira</h3><div class="ws-f"><label>Renovação automática de contratos</label>${seg('autoRen', [[false, 'Desligada'], [true, 'Ligada']])}</div><div class="ws-f"><label>Licenças de treinador (C, B, A, Pro)</label>${seg('lic', [[true, 'Ligadas'], [false, 'Desligadas']])}</div><div class="ws-f"><label>Moeda</label>${seg('cur', [['BRL', 'R$'], ['USD', 'US$'], ['EUR', '€']])}</div><div class="ws-f"><label>Coletivas de imprensa</label>${seg('press', [[true, 'Jogos importantes'], [false, 'Desligadas']])}</div><div class="ws-f"><label>Dia de jogo (jogos grandes)</label>${seg('matchday', [[true, 'Ligado'], [false, 'Desligado']])}</div><div class="ws-f"><label>Redes sociais</label>${seg('social', [[true, 'Ligadas'], [false, 'Desligadas']])}</div><div class="ws-f"><label>Narração por voz</label>${seg('voice', [['celular', 'Ligada'], ['off', 'Desligada']])}</div></div>
      <div class="ws-sum">${n.club != null ? crest(S.preview.clubs[n.club], 36) : ''}<div class="grow"><b>${esc(n.name)}</b><div class="xs mut">${esc(MODES[n.mode].t)} · ${esc(S.preview.clubs[n.club]?.name || '')} · ${D.n}</div></div></div>
      <button class="btn pri big blk" data-a="w3">Começar carreira ⚽</button>
    </div></div>`;
  }
  app.innerHTML = h + '</div></div>';
}
H.wback = () => { if (S.ng.step === 0) title(); else { S.ng.step--; wiz(); } };
H.w1 = () => { const n = S.ng; n.name = document.getElementById('ngname').value.trim(); if (n.name.length < 2) { const i = document.getElementById('ngname'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); i.focus(); toast('Digite o nome do seu técnico'); return; } n.step = 1; wiz(); };
H.wname = (v) => { S.ng.name = v; const e = document.getElementById('ccname'); if (e) e.textContent = v.trim() || 'Seu nome'; const av = document.querySelector('.cc-av b'); if (av) av.textContent = (v.trim().split(/\s+/).filter(Boolean).map((x) => x[0]).slice(0, 2).join('') || '?').toUpperCase(); };
const wre = () => { const nm = document.getElementById('ngname')?.value; if (nm != null) S.ng.name = nm; wiz(); const c = document.querySelector('.cc-card'); if (c) { c.classList.add('pop'); } };
H.wage = (v) => { S.ng.age = Math.max(25, Math.min(70, S.ng.age + +v)); wre(); };
H.wnat = (v) => { S.ng.nat = v; wre(); }; H.wsty = (v) => { S.ng.style = v; wre(); }; H.wori = (v) => { S.ng.origin = v; wre(); }; H.wcol = (v) => { S.ng.color = v; wre(); };
H.wmode = (v) => { S.ng.mode = v; wiz(); };
H.w2 = () => {
  // pré-visualização simples dos clubes (sem gerar o mundo ainda)
  const clubs = []; let id = 0;
  for (const L of LEAGUES) for (const r of CLUBS[L.id]) clubs.push({ id: id++, key: r[0], name: r[0], short: r[1], city: r[2], c1: r[3], c2: r[4], rep: r[5], league: L.id });
  S.preview = { clubs }; S.ng.step = 2; S.ng.club = null; window.scrollTo(0, 0); wiz();
};
H.wlg = (v) => { S.ng.lg = v; S.ng.club = null; wiz(); };
H.wct = (v) => { S.ng.ct = v; S.ng.lg = LEAGUES.find((l) => l.country === v)?.id; S.ng.club = null; wiz(); };
H.wclub = (v) => { S.ng.club = +v; const sc = document.querySelector('.wiz .body')?.scrollTop || 0; wiz(); const b = document.querySelector('.wiz .body'); if (b) b.scrollTop = sc; };
H.w3a = () => { const n = S.ng; if (n.club == null) return; n.opt ||= { autoRen: false, lic: n.mode !== 'livre', dif: 1, view3d: SET.view3d, q3d: SET.q3d, speed: SET.speed, cur: SET.cur, press: true, matchday: SET.matchday !== false, social: SET.social !== false, voice: SET.voice }; n.step = 3; wiz(); };
H.wopt = (v) => { const [k, x] = v.split(':'); const o = S.ng.opt; const d = { dif: 1, q3d: 1, speed: 2 }; o[k] = k in d ? +x : (x === '1' ? true : x === '0' ? false : x); wiz(); };
H.w3 = () => {
  const n = S.ng; const o = n.opt || {};
  for (const k of ['view3d', 'q3d', 'speed', 'cur', 'matchday', 'social', 'voice']) if (o[k] != null) SET[k] = o[k]; saveSet(); applySet(); musicOff();
  app.innerHTML = `<div class="title-screen" style="align-items:center;text-align:center"><div style="font-size:48px">⚽</div><div class="xb">Montando o mundo do futebol…</div><div class="mut sm">12 divisões, copas nacionais, Libertadores e Champions</div></div>`;
  setTimeout(async () => {
    S.G = newGame({ name: n.name, age: n.age, mode: n.mode, club: n.club });
    S.G.me.bio = { nat: n.nat, style: n.style, origin: n.origin, color: n.color };
    S.G.me.diff = o.dif ?? 1; if (o.press === false) S.G.me.pressOn = false;
    S.G.me.autoRen = !!o.autoRen; licInit(S.G, o.lic ?? n.mode !== 'livre', S.G.clubs[S.G.me.job.cid]?.rep);
    { const D = DIFS[S.G.me.diff]; S.G.me.money = Math.round(S.G.me.money * D.money); const jc = S.G.clubs[S.G.me.job.cid]; jc.board.conf = Math.max(20, Math.min(95, jc.board.conf + D.conf)); }
    if (n.origin === 'exjog') S.G.me.rep = Math.min(99, S.G.me.rep + 2);
    { const tb = turboUse(); if (tb) { S.G.me.money += tb.money; S.G.me.rep = Math.min(99, S.G.me.rep + tb.rep); S.G.news.unshift({ t: 0, txt: '🚀 Começo turbinado: +R$ 500 mil e mais reputação.' }); } }
    { const jc = S.G.clubs[S.G.me.job.cid]; const t = S.G.me.job.youth ? (S.G.me.u20tact ||= { ...jc.tact }) : jc.tact; const M = { ofens: { ment: 2, press: 2 }, equil: { ment: 1, press: 1 }, defens: { ment: 0, press: 1 }, posse: { ment: 1, press: 1, tempo: 0 }, contra: { ment: 0, press: 0, tempo: 2 } }[n.style]; if (M) Object.assign(t, M); }
    S.tab = 'home'; S.page = null; S.comp = null;
    await save(true); hasSave = true;
    render();
    toast(`Bem-vindo, ${n.name}!`, 2500);
  }, 50);
};
H.newcareer2 = async () => { closeSheet(true); await deleteGame(); S.G = null; hasSave = false; title(); };
H.tomenu = async () => { closeSheet(true); if (S.G) await save(true); S.G = null; title(); };
let lastPlan = 0;
S.onSave = (G) => { if (Date.now() - lastPlan > 30e3) { lastPlan = Date.now(); planReminders(G); } };
document.addEventListener('visibilitychange', () => { if (document.hidden && S.G) { lastPlan = 0; save(true); } });

window.PRANCHETA = S;
const rot = document.createElement('div'); rot.className = 'rotate'; rot.innerHTML = '<div class="ph"></div><div class="xb" style="font-size:20px">Gire o celular</div><div class="mut">O Prancheta é jogado na horizontal.</div>'; document.body.appendChild(rot);
applySet();
S.afterRender = afterRender; applyTheme();
startIcons();
try { if (window.PranchetaNative && SET.notif && !localStorage.getItem('prancheta.askedNotif')) { localStorage.setItem('prancheta.askedNotif', '1'); setTimeout(() => askNotif(), 2500); } } catch {}
// 6.3: desempenho automático — mede o aparelho e desliga efeitos decorativos se ele for fraco ou travar
function perfProbe() {
  const H = document.documentElement; const set = (on) => H.classList.toggle('fx-lo', !!on);
  let saved = null; try { saved = localStorage.getItem('prancheta.fxlo'); } catch {}
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  set(false); if (SET.fx === 'lo') return set(true); if (SET.fx === 'hi') return set(false);
  if (saved === '1' || (saved == null && weak)) set(true);
  let n = 0, slow = 0, last = performance.now();
  const f = (t) => { const d = t - last; last = t; if (n > 5 && d > 34) slow++; if (++n < 150) requestAnimationFrame(f); else { const lo = slow > 25; if (lo) set(true); try { if (lo) localStorage.setItem('prancheta.fxlo', '1'); else if (saved == null && !weak) localStorage.setItem('prancheta.fxlo', '0'); } catch {} } };
  setTimeout(() => requestAnimationFrame(f), 1500);
  if (!window.__fxv) { window.__fxv = 1; document.addEventListener('visibilitychange', () => H.classList.toggle('fx-hid', document.hidden)); }
}
(async function boot() {
  perfProbe();
  try { await loadImages(); } catch (e) { console.warn(e); }
  title();
  checkUpdate();
})();
window.addEventListener('error', (e) => { toast('Erro: ' + e.message, 4000); });
