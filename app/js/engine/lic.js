// 8.0: Licenças de treinador (C, B, A, Pro). Ligadas no início de carreira, desligadas no modo livre.
// Cada licença libera clubes até uma certa reputação. Para subir, faça o curso: custa dinheiro do seu bolso,
// leva algumas semanas e exige experiência (jogos como técnico).
export const LIC = [
  { k: 'C', n: 'Licença C', max: 58, d: 'Clubes pequenos e divisões de acesso' },
  { k: 'B', n: 'Licença B', max: 70, d: 'Clubes médios da primeira divisão' },
  { k: 'A', n: 'Licença A', max: 82, d: 'Clubes grandes do país' },
  { k: 'Pro', n: 'Licença Pro', max: 999, d: 'Qualquer clube do mundo, inclusive gigantes da Europa' },
];
// curso para chegar no nível i (1..3): [custo, semanas, jogos como técnico]
export const COURSE = [null, [60000, 6, 15], [180000, 9, 50], [450000, 12, 110]];

export function licOn(G) { return !!G.me?.licOn; }
export function licLv(G) { return G.me?.lic ?? 0; }
export function licMax(G) { return licOn(G) ? LIC[licLv(G)].max : 999; }
export function licNeedFor(rep) { return LIC.findIndex((l) => rep <= l.max); }
// o clube está acima da sua licença?
export function licBlocks(G, c) { return licOn(G) && c && c.rep > licMax(G); }
export function licInit(G, on, clubRep) { G.me.licOn = !!on; if (!on) return; G.me.lic = Math.max(0, licNeedFor(clubRep || 0)); }

export function courseInfo(G) {
  const lv = licLv(G); if (lv >= 3) return null; const [cost, wk, jg] = COURSE[lv + 1];
  const j = G.me.stats?.j || 0; return { to: lv + 1, cost, wk, jg, have: j, okJ: j >= jg, okM: (G.me.money || 0) >= cost };
}
export function startCourse(G) {
  const ci = courseInfo(G); if (!ci) return { ok: false, why: 'Você já tem a Licença Pro.' };
  if (G.me.course) return { ok: false, why: 'Você já está fazendo um curso.' };
  if (!ci.okJ) return { ok: false, why: `Precisa de ${ci.jg} jogos como técnico (você tem ${ci.have}).` };
  if (!ci.okM) return { ok: false, why: 'Dinheiro insuficiente no seu bolso.' };
  G.me.money -= ci.cost; G.me.course = { to: ci.to, left: ci.wk, wk: ci.wk };
  return { ok: true };
}
// chamado toda semana
export function licWeek(G, msg) {
  const c = G.me?.course; if (!c || !licOn(G)) return;
  c.left--; if (c.left > 0) return;
  G.me.lic = Math.max(licLv(G), c.to); G.me.course = null; G.me.rep = Math.min(99, (G.me.rep || 0) + 1.5);
  msg(G, 'Federação', `🎓 Você tirou a ${LIC[G.me.lic].n}!`, `Parabéns! Curso concluído. Agora você pode treinar: ${LIC[G.me.lic].d.toLowerCase()}.${G.me.lic < 3 ? `\n\nPróximo passo: ${LIC[G.me.lic + 1].n}.` : ''}`);
}
