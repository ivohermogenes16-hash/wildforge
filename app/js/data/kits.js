// 6.3: estilo das camisas reais (sem escudos nem marcas): padrão + cores
// p: 0 lisa · 1 listras verticais · 2 listras horizontais (aros) · 3 faixa diagonal · 4 metades
//    5 faixa vertical central · 6 faixa no peito · 7 V no peito · 8 listras tricolores
// [p, camisa, cor 2, cor 3, calção]
const K = {
  'Juventus': [1, '#ffffff', '#111111', 0, '#ffffff'], 'Inter': [1, '#0a3d91', '#111111', 0, '#111111'], 'Milan': [1, '#c8102e', '#111111', 0, '#ffffff'],
  'Atlético de Madrid': [1, '#cb3524', '#ffffff', 0, '#1b2a55'], 'Barcelona': [1, '#004d98', '#a50044', 0, '#004d98'], 'Athletic Club': [1, '#ee2523', '#ffffff', 0, '#111111'],
  'Athletic': [1, '#ee2523', '#ffffff', 0, '#111111'], 'Newcastle': [1, '#111111', '#ffffff', 0, '#111111'], 'Botafogo': [1, '#111111', '#ffffff', 0, '#111111'],
  'Atlético-MG': [1, '#111111', '#ffffff', 0, '#111111'], 'Grêmio': [8, '#0d80bf', '#111111', '#ffffff', '#111111'], 'Fluminense': [8, '#7a0f2a', '#00613c', '#ffffff', '#ffffff'],
  'Vasco': [3, '#111111', '#ffffff', 0, '#111111'], 'Flamengo': [2, '#c8102e', '#111111', 0, '#ffffff'], 'São Paulo': [6, '#ffffff', '#c8102e', 0, '#ffffff'],
  'Sporting CP': [2, '#00805a', '#ffffff', 0, '#111111'], 'Boca Juniors': [6, '#103f79', '#f3b229', 0, '#103f79'], 'River Plate': [3, '#ffffff', '#e30613', 0, '#111111'],
  'Estudiantes de La Plata': [1, '#e30613', '#ffffff', 0, '#111111'], 'Racing Club': [1, '#6ab2e7', '#ffffff', 0, '#111111'], 'San Lorenzo': [1, '#1d2e5f', '#c8102e', 0, '#1d2e5f'],
  'Peñarol': [1, '#f5c400', '#111111', 0, '#111111'], 'Vélez Sarsfield': [7, '#ffffff', '#1d4e9e', 0, '#1d4e9e'], 'PSV Eindhoven': [1, '#e30613', '#ffffff', 0, '#111111'],
  'Ajax': [5, '#ffffff', '#d2122e', 0, '#ffffff'], 'Feyenoord': [4, '#e30613', '#ffffff', 0, '#111111'], 'FC Porto': [1, '#ffffff', '#1d4f9c', 0, '#1d4f9c'],
  'Atalanta': [1, '#1e71b8', '#111111', 0, '#111111'], 'Udinese': [1, '#ffffff', '#111111', 0, '#ffffff'], 'Brentford': [1, '#e30613', '#ffffff', 0, '#111111'],
  'Fortaleza': [2, '#c8102e', '#004b93', 0, '#ffffff'], 'Ceará': [1, '#111111', '#ffffff', 0, '#111111'], 'Sport': [2, '#c8102e', '#111111', 0, '#111111'],
  'Vitória': [2, '#c8102e', '#111111', 0, '#ffffff'], 'Coritiba': [6, '#ffffff', '#00613c', 0, '#111111'], 'Athletico-PR': [1, '#c8102e', '#111111', 0, '#111111'],
  'Ponte Preta': [3, '#ffffff', '#111111', 0, '#111111'], 'Figueirense': [1, '#111111', '#ffffff', 0, '#111111'], 'Avaí': [1, '#0055a5', '#ffffff', 0, '#ffffff'],
  'Juventude': [1, '#00613c', '#ffffff', 0, '#ffffff'], 'Criciúma': [1, '#f5c400', '#111111', 0, '#111111'], 'Paysandu': [1, '#4ab2e8', '#ffffff', 0, '#4ab2e8'],
  'Náutico': [1, '#c8102e', '#ffffff', 0, '#ffffff'], 'Santa Cruz': [2, '#ffffff', '#c8102e', 0, '#111111'], 'Real Betis': [1, '#00954c', '#ffffff', 0, '#ffffff'],
  'Real Sociedad': [1, '#0067b1', '#ffffff', 0, '#ffffff'], 'Genoa': [4, '#a6192e', '#001f5b', 0, '#ffffff'], 'Sampdoria': [6, '#1c58a6', '#ffffff', 0, '#ffffff'],
  'Bologna': [1, '#a6192e', '#1a2f5a', 0, '#ffffff'], 'VfB Stuttgart': [6, '#ffffff', '#e30613', 0, '#ffffff'], 'Paris Saint-Germain': [5, '#0b2a5b', '#e30613', 0, '#0b2a5b'],
  'Crystal Palace': [1, '#1b458f', '#c4122e', 0, '#1b458f'], 'Southampton': [1, '#d71920', '#ffffff', 0, '#111111'], 'Sunderland': [1, '#eb172b', '#ffffff', 0, '#111111'],
  'Monterrey': [1, '#002d72', '#ffffff', 0, '#002d72'], 'Atlético Nacional': [1, '#00613c', '#ffffff', 0, '#ffffff'], 'Junior': [1, '#c8102e', '#ffffff', 0, '#111111'],
  'Rosario Central': [1, '#003c8f', '#f5c400', 0, '#003c8f'], "Newell's Old Boys": [4, '#c8102e', '#111111', 0, '#111111'], 'Talleres': [1, '#0d2a5c', '#ffffff', 0, '#0d2a5c'],
  'Godoy Cruz': [1, '#1d4fa0', '#ffffff', 0, '#1d4fa0'], 'Banfield': [1, '#00613c', '#ffffff', 0, '#ffffff'], 'Gimnasia La Plata': [6, '#ffffff', '#0d2a5c', 0, '#ffffff'],
  'Tigre': [6, '#0d2a5c', '#c8102e', 0, '#0d2a5c'], 'Unión': [1, '#c8102e', '#ffffff', 0, '#111111'], 'Chacarita Juniors': [1, '#c8102e', '#111111', 0, '#111111'],
  'Celtic': [2, '#018749', '#ffffff', 0, '#ffffff'], 'Club Brugge': [1, '#0067b1', '#111111', 0, '#111111'], 'Bahia': [6, '#ffffff', '#004b93', 0, '#004b93'],
};
export const KIT_PATS = ['Lisa', 'Listras verticais', 'Listras horizontais', 'Faixa diagonal', 'Metades', 'Faixa central', 'Faixa no peito', 'V no peito', 'Listras tricolores'];
// kit de um clube: o do dono (editado) > o real conhecido > cores do clube, lisa
export function kitOf(c) {
  if (!c) return { p: 0, f: '#1b8f4e', f2: '#ffffff', f3: '#ffffff', s: '#ffffff' };
  if (c.kit) return { p: c.kit.p | 0, f: c.kit.f || c.c1, f2: c.kit.f2 || c.c2, f3: c.kit.f3 || c.kit.f2 || c.c2, s: c.kit.s || c.c2 };
  const k = K[c.name];
  if (k) return { p: k[0], f: k[1], f2: k[2], f3: k[3] || k[2], s: k[4] || c.c2 };
  return { p: 0, f: c.c1, f2: c.c2, f3: c.c2, s: c.c2 === c.c1 ? '#ffffff' : c.c2 };
}
