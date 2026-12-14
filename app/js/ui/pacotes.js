// Pacotes: instalar (arquivo ou link), exportar e assistente de escudos. Tudo fica só no aparelho de quem instala.
import { esc } from '../util.js';
import { S, H, render, toast, openSheet, closeSheet, replaceSheet, save, PAGES, PAGES_T, PAGES_BACK } from './app.js';
import { crest } from './art.js';
import { setImage, fileToDataUrl, IMG, loadGame } from '../store.js';
import { LEAGUES, COUNTRIES, CLUBS } from '../data/leagues.js';
let PKW = null;
function GG() { if (S.G) return S.G; if (!PKW) { const clubs = []; let id = 0; for (const L of LEAGUES) for (const r of CLUBS[L.id]) clubs.push({ id: id++, key: r[0], name: r[0], short: r[1], city: r[2], c1: r[3], c2: r[4], rep: r[5], league: L.id }); PKW = { clubs, players: [] }; } return PKW; }
const rerender = () => { if (S.G) render(); else replaceSheet(PAGES.pacotes()); };
H.tpack = () => openSheet(PAGES.pacotes());
// 7.0: o editor completo também abre pela tela inicial (carrega a carreira atual)
H.tpackedit = async () => {
  if (!S.G) { let g = null; try { g = await loadGame(); } catch {} if (!g) { toast('Crie ou abra uma carreira primeiro: o editor muda os clubes do seu save.', 3200); return; } closeSheet(true); await H.loadsave(); }
  else closeSheet(true);
  if (!S.G || S.G.pc) return; S.page = 'editor'; render();
};
import { unzip, crestIndex } from './editor.js';

const PKEY = 'prancheta.packs';
const packs = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch { return []; } };
const setPacks = (a) => { try { localStorage.setItem(PKEY, JSON.stringify(a.slice(-30))); } catch {} };
const blobToDataUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });

// ---------- aplicar um pacote (.json ou .zip com imagens + pacote.json) ----------
async function applyPack(G, data, imgs, name) {
  const find = crestIndex(G); let crests = 0, clubs = 0, players = 0; const miss = [];
  const byKey = new Map(G.clubs.filter(Boolean).map((c) => [c.key, c]));
  const clubOf = (k) => byKey.get(k) || find(k + '.png');
  for (const [k, url] of Object.entries(data?.crests || {})) { const c = clubOf(k); if (!c) { miss.push(k); continue; } await setImage('c:' + c.key, url); crests++; }
  for (const it of imgs || []) { if (/(^|\/)pacote\.json$/i.test(it.name)) continue; const c = find(it.name); if (!c) { miss.push(it.name.replace(/^.*\//, '')); continue; } try { await setImage('c:' + c.key, await fileToDataUrl(it.blob, 160)); crests++; } catch { miss.push(it.name); } }
  for (const [k, o] of Object.entries(data?.clubs || {})) { const c = clubOf(k); if (!c) continue; if (o.name) c.name = o.name; if (o.short) c.short = o.short; if (o.c1) c.c1 = o.c1; if (o.c2) c.c2 = o.c2; if (o.stad) c.stad = o.stad; clubs++; }
  if (data?.players?.length && G) { const by = {}; for (const r of data.players) (by[r.club] ||= []).push(r);
    for (const [k, rows] of Object.entries(by)) { const c = clubOf(k); if (!c) continue; const sq = G.players.filter((p) => p && p.club === c.id && !p.u20).sort((a, b) => b.ovr - a.ovr);
      rows.forEach((r, i) => { const p = sq[i]; if (!p) return; if (r.n) p.n = r.n; if (r.pos) p.pos = r.pos; if (+r.age) p.age = +r.age; if (+r.ovr) { p.ovr = +r.ovr; p.pot = Math.max(p.pot, p.ovr); p.s0 = p.ovr; } p.real = true; players++; }); c.lineup = null; } }
  const list = packs(); list.push({ name: name || data?.name || 'Pacote', by: data?.author || '', at: Date.now(), crests, clubs, players }); setPacks(list);
  if (S.G) save(true);
  return { crests, clubs, players, miss };
}
async function readFiles(files) {
  let data = {}, imgs = [], bad = 0;
  for (const f of files) {
    // 8.0: o celular às vezes entrega o arquivo sem extensão ("Documento de …"): descobre o tipo pelo conteúdo
    let kind = /\.zip$/i.test(f.name) || f.type.includes('zip') ? 'zip' : /\.json$/i.test(f.name) || f.type.includes('json') ? 'json' : f.type.startsWith('image/') ? 'img' : '';
    if (!kind) { try { const h = new Uint8Array(await f.slice(0, 8).arrayBuffer()); const t = String.fromCharCode(...h).trimStart();
      kind = h[0] === 0x50 && h[1] === 0x4b ? 'zip' : t[0] === '{' || t[0] === '[' ? 'json' : (h[0] === 0x89 && h[1] === 0x50) || (h[0] === 0xff && h[1] === 0xd8) || t.startsWith('RIFF') ? 'img' : ''; } catch {} }
    if (kind === 'zip') { const all = await unzipAll(f); imgs = imgs.concat(all.imgs); if (all.json) data = mergeData(data, all.json); }
    else if (kind === 'json') { try { data = mergeData(data, JSON.parse(await f.text())); } catch { bad++; } }
    else if (kind === 'img') imgs.push({ name: f.name, blob: f });
    else bad++;
  }
  return { data, imgs, bad };
}
H.packfile = async (v, el) => {
  const files = [...(el.files || [])]; if (!files.length) return; el.value = ''; toast('Instalando pacote…');
  const { data, imgs, bad } = await readFiles(files);
  if (!imgs.length && !Object.keys(data).length) { toast(bad ? 'Esse arquivo não é um pacote do Prancheta (.json ou .zip).' : 'Nada para instalar nesse arquivo.', 3200); return; }
  const r = await applyPack(GG(), data, imgs, (typeof data.name === 'string' && data.name.trim()) || files[0].name.replace(/\.[a-z0-9]+$/i, ''));
  S.packRep = r; toast(`✅ Pacote instalado: ${r.crests} escudos, ${r.clubs} clubes, ${r.players} jogadores`, 3200); rerender();
};
const mergeData = (a, b) => ({ name: b.name || a.name, author: b.author || a.author, crests: { ...(a.crests || {}), ...(b.crests || {}) }, clubs: { ...(a.clubs || {}), ...(b.clubs || {}) }, players: (a.players || []).concat(b.players || []) });
async function unzipAll(blob) {
  const imgs = await unzip(blob); let json = null;
  try { // procura um pacote.json dentro do zip (arquivo sem compressão ou deflate)
    const buf = new Uint8Array(await blob.arrayBuffer()); const txt = new TextDecoder().decode(buf); const i = txt.indexOf('pacote.json'); if (i >= 0) { const s = txt.indexOf('{', i); const e = txt.lastIndexOf('}'); if (s > 0 && e > s) { try { json = JSON.parse(txt.slice(s, e + 1)); } catch {} } }
  } catch {}
  return { imgs, json };
}
H.packlink = async () => {
  const url = (document.getElementById('pkurl')?.value || '').trim(); if (!/^https?:\/\//i.test(url)) { toast('Cole um link que comece com https://'); return; }
  toast('Baixando pacote…');
  try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const b = await r.blob(); let data = {}, imgs = [];
    if (/zip/.test(b.type) || /\.zip(\?|$)/i.test(url)) { const all = await unzipAll(b); imgs = all.imgs; data = all.json || {}; } else data = JSON.parse(await b.text());
    const rep = await applyPack(GG(), data, imgs, url.replace(/^.*\//, '').replace(/\?.*$/, '')); S.packRep = rep; toast(`✅ Pacote instalado: ${rep.crests} escudos`, 3000); rerender();
  } catch (e) { toast('Não consegui baixar esse link. Baixe o arquivo e use "Instalar de um arquivo".', 3800); }
};
// ---------- exportar ----------
function buildLocal() {
  const G = S.G; const crests = {}; for (const [k, v] of IMG) if (k.startsWith('c:')) crests[k.slice(2)] = v;
  const clubs = {}; const players = [];
  if (G) for (const c of G.clubs) { if (!c || !c.league) continue; clubs[c.key] = { name: c.name, short: c.short, c1: c.c1, c2: c.c2, stad: c.stad };
    const real = G.players.filter((p) => p && p.club === c.id && p.real && !p.u20); for (const p of real) players.push({ club: c.key, n: p.n, pos: p.pos, age: p.age, ovr: p.ovr }); }
  return { format: 'prancheta-pacote', v: 1, name: `Pacote de ${G?.me?.name || 'Prancheta'}`, author: G?.me?.name || '', crests, clubs, players };
}
H.packexport = async () => {
  const G = S.G; const data = buildLocal(); const crests = data.crests;
  const json = JSON.stringify(data); const name = `prancheta-pacote-${new Date().toISOString().slice(0, 10)}.json`;
  if (window.PranchetaNative?.saveFile) { const b64 = btoa(unescape(encodeURIComponent(json))); const where = window.PranchetaNative.saveFile(name, b64, 'application/json'); toast(where ? `💾 Salvo em ${where}` : 'Não consegui salvar o arquivo', 3500); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  toast(`💾 Pacote exportado: ${Object.keys(crests).length} escudos`, 3000);
};
H.packdel = (v) => { const l = packs(); l.splice(+v, 1); setPacks(l); rerender(); };

// ---------- assistente de escudos ----------
H.crestwiz = (v) => { S.cw = { lg: v || S.cw?.lg || 'BRA', i: 0 }; openSheet(cwHtml()); };
function cwList() { const G = GG(); return G.clubs.filter((c) => c && c.league === S.cw.lg).sort((a, b) => b.rep - a.rep); }
function cwHtml() {
  const G = GG(); const L = cwList(); const done = L.filter((c) => IMG.has('c:' + c.key)).length; const todo = L.filter((c) => !IMG.has('c:' + c.key) && !(S.cw.skip || []).includes(c.id)); const c = todo[0];
  return `<h2>🪄 Assistente de escudos</h2><select data-ch="cwlg" style="margin-bottom:8px">${LEAGUES.map((l) => `<option value="${l.id}" ${S.cw.lg === l.id ? 'selected' : ''}>${COUNTRIES[l.country]?.flag || ''} ${esc(l.name)}</option>`).join('')}</select>
  <div class="row xs"><span class="grow mut">Progresso desta liga</span><b>${done}/${L.length}</b></div><div class="bar" style="margin-bottom:10px"><i style="width:${L.length ? done / L.length * 100 : 0}%"></i></div>
  ${c ? `<div class="cw-step"><div class="row" style="gap:12px;align-items:center">${crest(c, 64)}<div class="grow"><div class="xb" style="font-size:18px">${esc(c.name)}</div><div class="xs mut">${esc(c.city || '')}</div></div></div>
    <ol class="cw-ol"><li>Toque em <b>Procurar imagem</b>: abre a busca no navegador já com o nome do clube.</li><li>Salve a imagem do escudo no celular (toque e segure → baixar imagem).</li><li>Volte aqui e toque em <b>Escolher a imagem</b>.</li></ol>
    <div class="row" style="gap:8px"><button class="btn grow" data-a="cwsearch" data-v="${c.id}">🔎 Procurar imagem</button><label class="btn pri grow">📂 Escolher a imagem<input type="file" accept="image/*" hidden data-ch="cwpick" data-id="${c.id}"></label></div>
    <button class="btn sm ghost blk" style="margin-top:6px" data-a="cwskip" data-v="${c.id}">Pular este clube</button></div>` : '<div class="hint">🎉 Todos os clubes desta liga já têm escudo!</div>'}
  <div class="xs mut" style="margin-top:8px">As imagens ficam só no seu aparelho. Para passar para outra pessoa, use Exportar pacote.</div>`;
}
H.cwlg = (v) => { S.cw.lg = v; replaceSheet(cwHtml()); };
H.cwsearch = (v) => { const c = GG().clubs[+v]; const url = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent('escudo ' + c.name + ' png')}`; if (window.PranchetaNative?.openUrl) window.PranchetaNative.openUrl(url); else window.open(url, '_blank'); };
H.cwpick = async (v, el) => { const f = el.files?.[0]; const c = GG().clubs[+el.dataset.id]; if (!f || !c) return; try { await setImage('c:' + c.key, await fileToDataUrl(f, 160)); toast(`✅ Escudo do ${c.name} salvo`); } catch { toast('Não consegui ler a imagem'); } replaceSheet(cwHtml()); if (S.G) render(); };
H.cwskip = (v) => { (S.cw.skip ||= []).push(+v); replaceSheet(cwHtml()); };

// ---------- página ----------
PAGES_T.pacotes = 'Pacotes e escudos'; PAGES_BACK.pacotes = null;
PAGES.pacotes = () => {
  const list = packs(); const r = S.packRep;
  return `<div class="cols2"><div class="card"><h3>📦 Instalar pacote</h3><p class="xs mut">Pacotes trocam escudos, nomes, cores e jogadores. Funciona com arquivos <b>.zip</b> (imagens com o nome do clube, ex.: <i>Flamengo.png</i>) ou <b>.json</b> exportados por outro Prancheta.</p>
    <label class="btn pri blk">📂 Instalar de um arquivo<input type="file" multiple hidden data-ch="packfile"></label>
    <div class="row" style="gap:6px;margin-top:8px"><input id="pkurl" placeholder="ou cole o link de um pacote (https://…)" class="grow"><button class="btn" data-a="packlink">Baixar</button></div>
    ${r ? `<div class="hint" style="margin-top:8px">Último pacote: ${r.crests} escudos, ${r.clubs} clubes, ${r.players} jogadores.${r.miss.length ? ` Não reconhecidos: ${r.miss.slice(0, 8).map(esc).join(', ')}${r.miss.length > 8 ? '…' : ''}` : ''}</div>` : ''}
    <h3 style="margin-top:12px">Instalados neste aparelho</h3><div class="list">${list.length ? list.map((p, i) => `<div class="li sm"><span class="grow ell"><b>${esc(p.name)}</b> <span class="xs mut">${new Date(p.at).toLocaleDateString('pt-BR')} · ${p.crests} escudos${p.players ? ` · ${p.players} jogadores` : ''}</span></span><button class="btn sm ghost" data-a="packdel" data-v="${i}">✕</button></div>`).join('') : '<div class="mut sm">Nenhum pacote ainda.</div>'}</div></div>
  <div class="card dp-card"><h3>🌐 Datapacks da comunidade</h3><p class="xs mut">Escudos, nomes e elencos feitos pela galera. Escolha um e instale com um toque, ou publique o seu para todo mundo usar.</p><button class="btn pri blk" data-a="dplist">Ver datapacks da comunidade</button></div>
  <div class="card"><h3>🪄 Assistente de escudos</h3><p class="xs mut">Vai clube por clube: abre a busca da imagem, você salva no celular e escolhe aqui. Rápido e sem precisar de computador.</p><button class="btn pri blk" data-a="crestwiz" data-v="BRA">Começar pelo Brasileirão</button><button class="btn blk" style="margin-top:6px" data-a="crestwiz">Escolher outra liga</button>
    <h3 style="margin-top:12px">💾 Exportar pacote</h3><p class="xs mut">Gera um arquivo com todos os escudos, nomes, cores e jogadores que você editou, para guardar ou mandar para um amigo instalar.</p><button class="btn blk" data-a="packexport">Exportar meu pacote</button>
    <button class="btn sm ghost blk" style="margin-top:6px" data-a="tpackedit">Abrir o editor completo ›</button></div></div>`;
};

// ---------- atualização obrigatória (APK) ----------
const APK_URL = 'https://github.com/lumbragames/prancheta/releases/latest/download/prancheta.apk';
let UPD_URL = '';
const REL_API = 'https://api.github.com/repos/ivohermogenes16-hash/wildforge/releases/tags/prancheta-apk';
export async function checkUpdate() {
  const N = window.PranchetaNative; if (!N?.versionCode) return false;
  let local = 0; try { local = N.versionCode(); } catch {} if (!local) return false;
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(REL_API, { signal: ctl.signal, cache: 'no-store' }); clearTimeout(to); if (!r.ok) return false;
    const j = await r.json(); const m = /vers[aã]o\s*(\d+)/i.exec(j.name || '') || /(\d+)/.exec(j.name || ''); const remote = m ? +m[1] : 0;
    // 7.0: baixa do MESMO lugar onde conferiu a versão
    const asset = (j.assets || []).find((a) => /\.apk$/i.test(a.name || '')); UPD_URL = asset?.browser_download_url || APK_URL;
    if (remote > local) { showUpdate(local, remote); return true; }
  } catch {}
  return false;
}
function showUpdate(local, remote) {
  if (document.getElementById('upd')) return;
  const el = document.createElement('div'); el.id = 'upd'; el.className = 'upd';
  el.innerHTML = `<div class="upd-box"><div class="upd-ic">⬇️</div><div class="logo big">PRAN<span>CHETA</span></div><h2>Nova atualização disponível</h2><p>Para continuar jogando, instale a versão nova. <b>Sua carreira continua salva.</b></p><div class="xs mut">Você tem a versão 1.${local} · nova versão 1.${remote}</div>
  <button class="btn pri big blk" id="updgo">Atualizar o jogo</button><div class="xs mut upd-help">O jogo baixa a versão nova e abre o instalador sozinho: é só tocar em <b>Atualizar</b>. Se o celular pedir, permita instalar apps do Prancheta.</div><button class="btn ghost sm" id="updre">Já atualizei — verificar de novo</button></div>`;
  document.body.appendChild(el);
  el.querySelector('#updgo').onclick = () => {
    const N = window.PranchetaNative; const url = UPD_URL || APK_URL;
    if (N?.installUpdate) {
      if (N.canInstall && !N.canInstall()) { toast('Permita instalar apps do Prancheta e toque em Atualizar de novo.', 4000); N.allowInstall?.(); return; }
      const b = el.querySelector('#updgo'); b.disabled = true; b.textContent = 'Baixando… 0%';
      window.onPranchetaUpd = (pct, st) => { if (pct < 0) { b.disabled = false; b.textContent = 'Tentar de novo'; toast('Não deu para baixar: confira a internet.', 3500); return; } b.textContent = st === 'instalando' ? 'Abrindo o instalador…' : `Baixando… ${pct}%`; const pb = el.querySelector('.upd-pb i'); if (pb) pb.style.width = pct + '%'; if (st === 'instalando') setTimeout(() => { b.disabled = false; b.textContent = 'Instalar de novo'; }, 4000); };
      if (!el.querySelector('.upd-pb')) b.insertAdjacentHTML('afterend', '<div class="upd-pb"><i></i></div>');
      N.installUpdate(url, remote); return;
    }
    if (N?.openUrl) N.openUrl(url); else window.open(url, '_blank');
  };
  el.querySelector('#updre').onclick = async () => { el.remove(); const again = await checkUpdate(); if (!again) toast('Tudo certo, você está na versão mais nova!'); };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });

// ---------- 8.0: datapacks da comunidade (online, para qualquer pessoa usar) ----------
const capi = (m, p, b, q) => (window.LumbraAnalytics?.api ? window.LumbraAnalytics.api(m, p, b, q) : Promise.reject(new Error('offline')));
const myUid = () => window.LumbraAnalytics?.uid || null;
const nick = () => { try { return JSON.parse(localStorage.getItem('prancheta.on') || '{}').nick || S.G?.me?.name || 'Técnico'; } catch { return 'Técnico'; } };
const isAdm = () => { try { const L = window.LumbraAnalytics; const d = L?.remote?.dev; return !!(d && d.on !== false && (d.uids || []).includes(L.uid)); } catch { return false; } };
const DPK = 'prancheta.dpdone';
const dpDone = () => { try { return JSON.parse(localStorage.getItem(DPK) || '{}'); } catch { return {}; } };
const kb = (n) => n > 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
let DPL = null, DPTAB = 'top';
H.dplist = async () => {
  const html = `<div class="dp-sheet"><h2>🌐 Datapacks da comunidade</h2><div id="dpbox"><div class="hint">Carregando…</div></div></div>`;
  const tops = [...document.querySelectorAll('.modal-bg')].pop(); if (tops?.querySelector('.dp-sheet')) replaceSheet(html); else openSheet(html);
  try { const r = await capi('GET', 'pr/dpi'); DPL = Object.entries(r || {}).map(([id, o]) => ({ id, ...o })); } catch { DPL = null; }
  dpDraw();
};
function dpDraw() {
  const box = [...document.querySelectorAll('#dpbox')].pop(); if (!box) return;
  if (!DPL) { box.innerHTML = '<div class="hint">Não consegui carregar agora. Confira a internet e tente de novo.</div><button class="btn blk" data-a="dplist">Tentar de novo</button>'; return; }
  const done = dpDone(); const me = myUid(); const adm = isAdm();
  const tagW = (t) => (t === 'oficial' ? 2 : t === 'destaque' ? 1 : 0);
  const L = DPL.slice().sort(DPTAB === 'new' ? (a, b) => b.t - a.t : (a, b) => tagW(b.tag) - tagW(a.tag) || (b.dl || 0) - (a.dl || 0) || b.t - a.t);
  box.innerHTML = `<div class="seg" style="margin:0 0 8px">${[['top', '⭐ Mais baixados'], ['new', '🆕 Novos']].map(([k, l]) => `<button class="${DPTAB === k ? 'on' : ''}" data-a="dptab" data-v="${k}">${l}</button>`).join('')}</div>
  <button class="btn pri blk" data-a="dppub" style="margin-bottom:8px">📤 Publicar o meu datapack</button>
  <div class="list">${L.length ? L.map((p) => `<div class="li dp-li"><div class="grow"><div class="b ell">${p.tag === 'oficial' ? '<span class="pill dp-of">OFICIAL</span> ' : p.tag === 'destaque' ? '<span class="pill dp-de">DESTAQUE</span> ' : ''}${esc(p.n)}</div>
    <div class="xs mut">por ${esc(p.a || '?')} · ${new Date(p.t).toLocaleDateString('pt-BR')} · ${kb(p.sz || 0)} · ⬇️ ${p.dl || 0}</div>
    <div class="xs mut">${[p.nc ? `${p.nc} escudos` : '', p.ncl ? `${p.ncl} clubes` : '', p.np ? `${p.np} jogadores` : ''].filter(Boolean).join(' · ')}${p.ds ? ` — ${esc(p.ds)}` : ''}</div>
    ${adm ? `<div class="row" style="gap:4px;margin-top:4px">${['oficial', 'destaque', ''].map((t) => `<button class="btn sm ${p.tag === t || (!p.tag && !t) ? 'pri' : ''}" data-a="dptag" data-v="${p.id}:${t}">${t || 'sem selo'}</button>`).join('')}</div>` : ''}</div>
    <div class="col" style="gap:4px;align-items:flex-end"><button class="btn sm ${done[p.id] ? '' : 'pri'}" data-a="dpget" data-v="${p.id}">${done[p.id] ? 'Instalar de novo' : '⬇️ Instalar'}</button>${p.u === me || adm ? `<button class="btn sm red" data-a="dpdel" data-v="${p.id}">Remover</button>` : ''}</div></div>`).join('') : '<div class="hint">Ainda não tem nenhum datapack. Seja o primeiro a publicar!</div>'}</div>
  <div class="xs mut" style="margin-top:8px">Os datapacks são feitos pela comunidade. Eles mudam só o seu jogo, e você pode desinstalar quando quiser apagando os escudos no editor.</div>`;
}
H.dptab = (v) => { DPTAB = v; dpDraw(); };
H.dpget = async (id) => {
  const p = DPL?.find((x) => x.id === id); if (!p) return; toast(`Baixando ${p.n}…`, 2500);
  try {
    const r = await capi('GET', `pr/dpd/${id}`); if (!r?.d) throw new Error('vazio');
    const data = JSON.parse(r.d); const rep = await applyPack(GG(), data, [], p.n);
    const d = dpDone(); const first = !d[id]; d[id] = Date.now(); try { localStorage.setItem(DPK, JSON.stringify(d)); } catch {}
    if (first) { capi('PUT', `pr/dpi/${id}/dl`, { '.sv': { increment: 1 } }).catch(() => {}); p.dl = (p.dl || 0) + 1; }
    try { window.LumbraAnalytics?.event('datapack_baixado', {}); } catch {}
    S.packRep = rep; toast(`✅ ${p.n}: ${rep.crests} escudos, ${rep.clubs} clubes, ${rep.players} jogadores`, 3500); dpDraw(); if (S.G) render();
  } catch (e) { toast('Não consegui baixar agora. Tente de novo.', 3000); }
};
H.dpdel = async (id) => {
  if (S.dpDel !== id) { S.dpDel = id; toast('Toque de novo em Remover para confirmar'); return; } S.dpDel = null;
  try { await capi('DELETE', `pr/dpd/${id}`); await capi('DELETE', `pr/dpi/${id}`); DPL = DPL.filter((x) => x.id !== id); toast('Datapack removido'); dpDraw(); } catch { toast('Não consegui remover agora.'); }
};
H.dptag = async (v) => { const [id, t] = v.split(':'); try { await capi(t ? 'PUT' : 'DELETE', `pr/dpi/${id}/tag`, t || undefined); const p = DPL.find((x) => x.id === id); if (p) { if (t) p.tag = t; else delete p.tag; } dpDraw(); } catch { toast('Só a Lumbra Games pode dar selo.'); } };
// publicar
let PUB = null;
H.dppub = () => {
  if (!myUid()) { toast('Entre no Online uma vez para poder publicar.', 3000); return; }
  const mine = (DPL || []).filter((x) => x.u === myUid()).length; if (mine >= 3) { toast('Você já tem 3 datapacks publicados. Remova um para publicar outro.', 3500); return; }
  PUB = null; replaceSheet(pubHtml());
};
function pubHtml() {
  const loc = buildLocal(); const nLoc = Object.keys(loc.crests).length;
  return `<div class="dp-sheet"><h2>📤 Publicar datapack</h2><p class="sm mut">Seu datapack vai aparecer para todo mundo na lista da comunidade.</p>
  <div class="field"><label>Nome do datapack</label><input id="dpn" maxlength="40" placeholder="Ex.: Escudos do Brasileirão 2026" value="${esc(PUB?.name || '')}"></div>
  <div class="field"><label>Descrição (opcional)</label><input id="dpds" maxlength="200" placeholder="O que tem nele?"></div>
  <div class="field"><label>O que publicar</label>
    <label class="btn blk">📂 Escolher o arquivo do pacote (.json ou .zip)<input type="file" multiple hidden data-ch="dppubf"></label>
    <div class="xs mut" style="margin:6px 0">ou</div><button class="btn blk" data-a="dppubloc">📱 Usar o que está instalado neste aparelho (${nLoc} escudos)</button></div>
  <div id="dppubst" class="hint" style="${PUB ? '' : 'display:none'}">${PUB ? `Pronto: ${PUB.nc} escudos, ${PUB.ncl} clubes, ${PUB.np} jogadores · ${kb(PUB.sz)}` : ''}</div>
  <button class="btn pri big blk" style="margin-top:8px" data-a="dppubgo" ${PUB ? '' : 'disabled'}>Publicar</button><button class="btn sm ghost blk" style="margin-top:6px" data-a="dplist">‹ Voltar</button></div>`;
}
// diminui escudos grandes (128 px, webp) para o datapack caber online
async function shrink(url) {
  if (typeof url !== 'string' || url.length < 14000 || !url.startsWith('data:image')) return url;
  try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 128 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let o = c.toDataURL('image/webp', 0.86); if (!o.startsWith('data:image/webp')) o = c.toDataURL('image/png'); return o.length < url.length ? o : url; } catch { return url; }
}
async function setPub(data) {
  const keep = (o) => o && typeof o === 'object' ? o : {};
  { const st = document.getElementById('dppubst'); if (st) { st.style.display = ''; st.textContent = 'Preparando os escudos…'; } }
  const cr = {}; for (const [k, v] of Object.entries(keep(data.crests))) cr[k] = await shrink(v); data = { ...data, crests: cr };
  const d = { format: 'prancheta-pacote', v: 1, name: data.name || '', author: nick(), crests: keep(data.crests), clubs: keep(data.clubs), players: Array.isArray(data.players) ? data.players : [] };
  const str = JSON.stringify(d); PUB = { data: d, str, sz: str.length, name: d.name, nc: Object.keys(d.crests).length, ncl: Object.keys(d.clubs).length, np: d.players.length };
  const nm = document.getElementById('dpn')?.value; const ds = document.getElementById('dpds')?.value; replaceSheet(pubHtml()); if (nm) document.getElementById('dpn').value = nm; if (ds) document.getElementById('dpds').value = ds;
  if (PUB.sz > 8.5e6) toast('Esse pacote é grande demais (máx. 8 MB). Diminua as imagens ou divida em dois.', 4000);
  else if (!PUB.nc && !PUB.np && !PUB.ncl) toast('Não achei escudos, clubes nem jogadores nesse pacote.', 3500);
}
H.dppubloc = () => setPub(buildLocal());
H.dppubf = async (v, el) => {
  const files = [...(el.files || [])]; if (!files.length) return; el.value = ''; toast('Lendo o pacote…');
  const { data, imgs } = await readFiles(files); const find = crestIndex(GG()); const crests = { ...(data.crests || {}) };
  for (const it of imgs) { if (/(^|\/)pacote\.json$/i.test(it.name)) continue; const c = find(it.name); if (!c) continue; try { crests[c.key] = await fileToDataUrl(it.blob, 160); } catch {} }
  await setPub({ ...data, crests, name: data.name || files[0].name.replace(/\.[a-z0-9]+$/i, '') });
};
H.dppubgo = async () => {
  if (!PUB) return; const n = (document.getElementById('dpn')?.value || '').trim(); const ds = (document.getElementById('dpds')?.value || '').trim().slice(0, 200);
  if (n.length < 2) { toast('Dê um nome para o datapack'); return; }
  if (PUB.sz > 8.5e6 || (!PUB.nc && !PUB.np && !PUB.ncl)) { toast('Esse pacote não pode ser publicado.'); return; }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const uid = myUid();
  const b = document.querySelector('[data-a=dppubgo]'); if (b) { b.disabled = true; b.textContent = 'Enviando…'; }
  PUB.data.name = n; const str = JSON.stringify(PUB.data);
  try {
    await capi('PUT', `pr/dpi/${id}`, { n, a: nick().slice(0, 20), u: uid, t: { '.sv': 'timestamp' }, ds, v: '8.0', nc: PUB.nc, ncl: PUB.ncl, np: PUB.np, sz: str.length });
    try { await capi('PUT', `pr/dpd/${id}`, { u: uid, d: str }); } catch (e) { capi('DELETE', `pr/dpi/${id}`).catch(() => {}); throw e; }
    try { window.LumbraAnalytics?.event('datapack_publicado', {}); } catch {}
    toast('✅ Datapack publicado! Já aparece para todo mundo.', 3500); PUB = null; H.dplist();
  } catch (e) { if (b) { b.disabled = false; b.textContent = 'Publicar'; } toast('Não deu para publicar agora. Confira a internet e tente de novo.', 3500); }
};
