// 7.0 — bandeiras em SVG (simplificadas, sem depender de emoji)
import { NATIONS } from '../data/nations.js';
const H = (...c) => ({ h: c }); const V = (...c) => ({ v: c });
// sobreposições: c = círculo [cor, cx, cy, r]; s = estrela [cor, cx, cy, r]; x = cruz nórdica [cor, (cor interna)]; t = triângulo esquerdo [cor]; k = cruz grega [cor]; d = losango [cor]
const F = {
  BR: { ...H('#009c3b'), d: '#ffdf00', c: ['#002776', 15, 10, 4.2] }, AR: { ...H('#74acdf', '#fff', '#74acdf'), c: ['#f6b40e', 15, 10, 1.8] }, UY: { ...H('#fff', '#0038a8', '#fff', '#0038a8', '#fff'), q: ['#fff', 10, 10], c: ['#fcd116', 5, 5, 2.6] },
  CO: { h: ['#fcd116', '#fcd116', '#003893', '#ce1126'] }, EC: { h: ['#ffd100', '#ffd100', '#034ea2', '#ed1c24'], c: ['#8a6d3b', 15, 10, 2] }, CL: { ...H('#fff', '#d52b1e'), q: ['#0039a6', 10, 10], s: ['#fff', 5, 5, 2.4] },
  PY: { ...H('#d52b1e', '#fff', '#0038a8'), c: ['#ffd100', 15, 10, 1.6] }, PE: V('#d91023', '#fff', '#d91023'), VE: { ...H('#ffcc00', '#00247d', '#cf142b') }, BO: H('#d52b1e', '#f9e300', '#007934'), MX: { ...V('#006847', '#fff', '#ce1126'), c: ['#8a5a2b', 15, 10, 2] },
  US: { h: ['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'], q: ['#3c3b6e', 13, 11] }, CA: { ...V('#d52b1e', '#fff', '#fff', '#d52b1e'), s: ['#d52b1e', 15, 10, 3.6] },
  FR: V('#0055a4', '#fff', '#ef4135'), ES: { h: ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b'] }, EN: { ...H('#fff'), k: '#ce1124' }, DE: H('#000', '#dd0000', '#ffce00'), PT: { v: ['#006600', '#006600', '#ff0000', '#ff0000', '#ff0000'], c: ['#ffcc00', 12, 10, 3.2] },
  IT: V('#009246', '#fff', '#ce2b37'), NL: H('#ae1c28', '#fff', '#21468b'), BE: V('#000', '#fae042', '#ed2939'), HR: { ...H('#ff0000', '#fff', '#171796'), c: ['#ff0000', 15, 10, 2.4] }, NO: { ...H('#ba0c2f'), x: ['#fff', '#00205b'] },
  CH: { ...H('#ff0000'), k2: '#fff' }, DK: { ...H('#c8102e'), x: ['#fff'] }, AT: H('#ed2939', '#fff', '#ed2939'), TR: { ...H('#e30a17'), c: ['#fff', 12, 10, 4.4], c2: ['#e30a17', 13.2, 10, 3.6], s: ['#fff', 18, 10, 1.6] }, PL: H('#fff', '#dc143c'),
  RS: { ...H('#c6363c', '#0c4076', '#fff'), c: ['#c6363c', 11, 9, 2.4] }, SE: { ...H('#006aa7'), x: ['#fecc00'] }, UA: H('#0057b7', '#ffd700'), CZ: { ...H('#fff', '#d7141a'), t: '#11457e' }, SC: { ...H('#0065bd'), sx: '#fff' }, WL: { ...H('#fff', '#00b140'), c: ['#c8102e', 15, 10, 3.6] },
  HU: H('#ce2939', '#fff', '#477050'), NG: V('#008751', '#fff', '#008751'), CI: V('#f77f00', '#fff', '#009e60'), EG: { ...H('#ce1126', '#fff', '#000'), c: ['#c09300', 15, 10, 1.6] }, DZ: { ...V('#006233', '#fff'), c: ['#d21034', 15, 10, 3.6], c2: ['#fff', 16.2, 10, 3] },
  CM: { ...V('#007a5e', '#ce1126', '#fcd116'), s: ['#fcd116', 15, 10, 2.2] }, GH: { ...H('#ce1126', '#fcd116', '#006b3f'), s: ['#000', 15, 10, 2.2] }, TN: { ...H('#e70013'), c: ['#fff', 15, 10, 4.4], c2: ['#e70013', 15.8, 10, 3] }, ZA: { ...H('#e03c31', '#fff', '#007749', '#fff', '#001489'), t: '#000' },
  MA: { ...H('#c1272d'), s: ['#006233', 15, 10, 3.6] }, SN: { ...V('#00853f', '#fdef42', '#e31b23'), s: ['#00853f', 15, 10, 2.4] }, JP: { ...H('#fff'), c: ['#bc002d', 15, 10, 5.4] }, KR: { ...H('#fff'), c: ['#cd2e3a', 15, 10, 4.2], c2: ['#0047a0', 15, 11.6, 2.6] },
  AU: { ...H('#00008b'), q: ['#012169', 13, 10], s: ['#fff', 22, 12, 2.4] }, IR: { ...H('#239f40', '#fff', '#da0000'), c: ['#da0000', 15, 10, 1.6] }, SA: { ...H('#006c35'), r: ['#fff', 8, 12, 14, 1.4] }, UZ: H('#0099b5', '#fff', '#1eb53a'), QA: { ...V('#fff', '#8a1538', '#8a1538', '#8a1538') },
  IQ: { ...H('#ce1126', '#fff', '#000'), r: ['#007a3d', 11, 9.4, 8, 1.2] }, AE: { ...H('#00732f', '#fff', '#000'), t2: '#ff0000' }, PA: { ...H('#fff', '#fff'), qs: 1 }, CR: H('#002b7f', '#fff', '#ce1126', '#ce1126', '#fff', '#002b7f'), JM: { ...H('#009b3a'), sx: '#fed100', tri: '#000' },
  HN: { ...H('#0073cf', '#fff', '#0073cf'), s: ['#0073cf', 15, 10, 1.6] }, HT: { ...H('#00209f', '#d21034'), c: ['#fff', 15, 10, 2.4] }, RU: H('#fff', '#0039a6', '#d52b1e'), GR: { h: ['#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf'], q: ['#0d5eaf', 11, 11], k3: '#fff' },
  IE: V('#169b62', '#fff', '#ff883e'), RO: V('#002b7f', '#fcd116', '#ce1126'), BG: H('#fff', '#00966e', '#d62612'), SK: { ...H('#fff', '#0b4ea2', '#ee1c25'), c: ['#ee1c25', 10, 10, 2.6] }, SI: { ...H('#fff', '#005da4', '#ed1c24') }, BA: { ...H('#002395'), t3: '#fecb00' },
  GE: { ...H('#fff'), k: '#ff0000' }, AL: { ...H('#e41e20'), s: ['#000', 15, 10, 3] }, IS: { ...H('#02529c'), x: ['#fff', '#dc1e35'] }, FI: { ...H('#fff'), x: ['#002f6c'] }, CN: { ...H('#de2910'), s: ['#ffde00', 6, 6, 2.6] }, IN: { ...H('#ff9933', '#fff', '#138808'), c: ['#000080', 15, 10, 1.4] },
  NZ: { ...H('#00247d'), q: ['#012169', 13, 10], s: ['#cc142b', 22, 10, 1.6] }, ML: V('#14b53a', '#fcd116', '#ce1126'), GN: V('#ce1126', '#fcd116', '#009460'), CD: { ...H('#007fff'), tri: '#ce1021' }, AO: { ...H('#cc092f', '#000'), c: ['#ffcb00', 15, 10, 2] }, CV: { ...H('#003893', '#003893', '#fff', '#cf2027', '#fff', '#003893', '#003893') },
  GA: H('#009e60', '#fcd116', '#3a75c4'), BF: { ...H('#ef2b2d', '#009e49'), s: ['#fcd116', 15, 10, 2] }, KE: H('#000', '#fff', '#bb0000', '#fff', '#006600'), IL: { ...H('#fff', '#0038b8', '#fff', '#fff', '#fff', '#0038b8', '#fff') }, VN: { ...H('#da251d'), s: ['#ffff00', 15, 10, 3.4] }, TH: H('#a51931', '#f4f5f8', '#2d2a4a', '#2d2a4a', '#f4f5f8', '#a51931'),
  BY: H('#c8313e', '#c8313e', '#4aa657'), LU: H('#ed2939', '#fff', '#00a1de'), AM: H('#d90012', '#0033a0', '#f2a800'), AZ: { ...H('#00b5e2', '#ef3340', '#509e2f'), c: ['#fff', 14.6, 10, 1.8] }, KZ: { ...H('#00afca'), c: ['#fec50c', 15, 10, 2.8] }, CY: { ...H('#fff'), c: ['#d57800', 15, 9, 3] },
  MK: { ...H('#d20000'), c: ['#ffe600', 15, 10, 3.4] }, ME: { ...H('#c40308'), c: ['#d3ae3b', 15, 10, 3] }, XK: { ...H('#244aa5'), c: ['#d0a650', 15, 10.6, 3] }, MT: V('#fff', '#cf142b'), EE: H('#0072ce', '#000', '#fff'), LV: H('#9e3039', '#9e3039', '#fff', '#9e3039', '#9e3039'), LT: H('#fdb913', '#006a44', '#c1272d'),
  GT: V('#4997d0', '#fff', '#4997d0'), SV: H('#0047ab', '#fff', '#0047ab'), NI: H('#0067c6', '#fff', '#0067c6'), CU: { ...H('#002a8f', '#fff', '#002a8f', '#fff', '#002a8f'), tri: '#cf142b' }, DO: { ...H('#002d62', '#ce1126'), k: '#fff' }, TT: { ...H('#ce1126'), sx2: '#000' }, SR: H('#377e3f', '#fff', '#b40a2d', '#b40a2d', '#fff', '#377e3f'),
};
const ALIAS = { GB: 'EN', ENG: 'EN', UK: 'EN', SCO: 'SC', WAL: 'WL', GER: 'DE', BRA: 'BR', ARG: 'AR', POR: 'PT', ESP: 'ES', FRA: 'FR', ITA: 'IT', NED: 'NL', HOL: 'NL', BEL: 'BE', TUR: 'TR' };
const cache = {};
export function flagSvg(code, w = 18) {
  code = String(code || '').toUpperCase(); code = ALIAS[code] || code;
  const k = code + ':' + w; if (cache[k]) return cache[k];
  let f = F[code]; const N = NATIONS[code];
  if (!f) f = N ? { h: [N.c1 || '#888', N.c2 || '#444'] } : { h: ['#5b6b66', '#3c4744'] };
  let g = '';
  if (f.h) { const n = f.h.length; f.h.forEach((c, i) => { g += `<rect y="${(i * 20 / n).toFixed(2)}" width="30" height="${(20 / n + 0.05).toFixed(2)}" fill="${c}"/>`; }); }
  if (f.v) { const n = f.v.length; f.v.forEach((c, i) => { g += `<rect x="${(i * 30 / n).toFixed(2)}" width="${(30 / n + 0.05).toFixed(2)}" height="20" fill="${c}"/>`; }); }
  if (f.q) g += `<rect width="${f.q[1]}" height="${f.q[2]}" fill="${f.q[0]}"/>`;
  if (f.qs) g += '<rect width="15" height="10" fill="#fff"/><rect x="15" width="15" height="10" fill="#da121a"/><rect y="10" width="15" height="10" fill="#072357"/><rect x="15" y="10" width="15" height="10" fill="#fff"/>';
  if (f.d) g += `<path d="M15 2.5L27.5 10 15 17.5 2.5 10z" fill="${f.d}"/>`;
  if (f.t) g += `<path d="M0 0L13 10 0 20z" fill="${f.t}"/>`;
  if (f.tri) g += `<path d="M0 0L11 10 0 20z" fill="${f.tri}"/>`;
  if (f.t2) g += `<rect width="8" height="20" fill="${f.t2}"/>`;
  if (f.t3) g += `<path d="M9 0h10v20z" fill="${f.t3}"/>`;
  if (f.k) g += `<rect x="12.5" width="5" height="20" fill="${f.k}"/><rect y="7.5" width="30" height="5" fill="${f.k}"/>`;
  if (f.k2) g += `<rect x="13" y="4" width="4" height="12" fill="${f.k2}"/><rect x="9" y="8" width="12" height="4" fill="${f.k2}"/>`;
  if (f.k3) g += `<rect x="4" width="3" height="11" fill="${f.k3}"/><rect y="4" width="11" height="3" fill="${f.k3}"/>`;
  if (f.x) { g += `<rect x="8" width="5" height="20" fill="${f.x[0]}"/><rect y="7.5" width="30" height="5" fill="${f.x[0]}"/>`; if (f.x[1]) g += `<rect x="9.2" width="2.6" height="20" fill="${f.x[1]}"/><rect y="8.7" width="30" height="2.6" fill="${f.x[1]}"/>`; }
  if (f.sx) g += `<path d="M0 0L30 20M30 0L0 20" stroke="${f.sx}" stroke-width="3.5"/>`;
  if (f.sx2) g += `<path d="M0 0L30 20" stroke="#fff" stroke-width="7"/><path d="M0 0L30 20" stroke="${f.sx2}" stroke-width="4.5"/>`;
  if (f.r) g += `<rect x="${f.r[1]}" y="${f.r[2]}" width="${f.r[3]}" height="${f.r[4]}" fill="${f.r[0]}"/>`;
  if (f.c) g += `<circle cx="${f.c[1]}" cy="${f.c[2]}" r="${f.c[3]}" fill="${f.c[0]}"/>`;
  if (f.c2) g += `<circle cx="${f.c2[1]}" cy="${f.c2[2]}" r="${f.c2[3]}" fill="${f.c2[0]}"/>`;
  if (f.s) { const [c, x, y, r] = f.s; let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(2) + ' ' + (y + rr * Math.sin(a)).toFixed(2); } g += `<path d="${d}z" fill="${c}"/>`; }
  const h = Math.round(w * 2 / 3);
  return (cache[k] = `<svg class="flg" width="${w}" height="${h}" viewBox="0 0 30 20" aria-label="${N?.name || code}"><title>${N?.name || code}</title>${g}<rect width="30" height="20" rx="2" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/></svg>`);
}
window.FLAG = flagSvg;
