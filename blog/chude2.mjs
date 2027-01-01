// Đợt chủ đề bổ sung: node blog/chude2.mjs [số lượng]  -> nối thêm vào blog/data/topics.json, không sửa chủ đề cũ.
// Ba dạng: "game mirip X" (tìm game thay thế), so sánh đúng hai game, và giao của hai chủ đề hoặc một chủ đề với một điều kiện.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { T } from './chude.mjs';
import { akar, baca, muatGame } from './data.mjs';

const txt = (g) => `${g.name}. ${g.excerpt} ${g.about}`;
export function lapChuDe2(cu, { mirip = 92, duel = 62, gabung = 66 } = {}) {
  const post = new Map(baca('them/blog-id.json').map((b) => [b.game, b])), populer = new Map(baca('them/populer-id.json').map((s, i) => [s, i])), likes = baca('blog/data/threads.json').game;
  const G = [...muatGame().values()].filter((g) => g.play && !/^(17|18|21)/.test(g.usia ?? ''));
  const kaya = new Map(G.map((g) => { const p = post.get(g.slug); return [g.slug, `${txt(g)} ${(g.how ?? []).join(' ')} ${p ? [...p.body, ...p.faq.map((f) => f.q + f.a)].join(' ') : ''}`.split(/\s+/).length]; }));
  const LEBAR = new Set(['tigad', 'tanpaakun', 'santai', 'waktu', 'skor', 'fisika', 'retro', 'hindari', 'ai', 'offline', 'multiplayer', 'harian']);
  const tema = new Map(G.map((g) => [g.slug, Object.keys(T).filter((k) => T[k].r.test(txt(g)))]));
  const df = {}; for (const l of tema.values()) for (const k of l) df[k] = (df[k] ?? 0) + 1;
  const bobot = (k) => (LEBAR.has(k) ? 0.3 : 1) * Math.log(G.length / df[k]);
  const dekat = (a, b) => { const B = new Set(tema.get(b.slug)); return tema.get(a.slug).reduce((n, k) => n + (B.has(k) ? bobot(k) : 0), 0) + (a.category === b.category ? 1.5 : 0); };
  const jac = (a, b) => { const B = new Set(b), n = a.filter((x) => B.has(x)).length; return n / (a.length + b.length - n); };
  const out = [], id = new Set(cu.map((t) => t.id)), pakai = new Map();
  for (const t of cu) for (const s of t.game_ids) pakai.set(s, (pakai.get(s) ?? 0) + 1);
  const lama = cu.filter((t) => t.status === 'Ready' && t.game_ids.length > 3);
  const them = (category, type, k, title, angle, focus, game_ids, min, maks = 0.55) => {
    const t = { id: `${category}-${k}`, category, type, title, angle, focus, game_ids, missing: [], min_games: min, status: 'Ready' };
    if (id.has(t.id) || (game_ids.length > 3 && [...lama, ...out].some((o) => o.game_ids.length > 3 && jac(o.game_ids, game_ids) > maks))) return false;
    id.add(t.id); out.push(t); for (const s of game_ids) pakai.set(s, (pakai.get(s) ?? 0) + 1);
    return true;
  };
  const jarang = (g) => (pakai.get(g.slug) ?? 0) * 0.07;

  const nilai = (g) => (populer.has(g.slug) ? 40 - populer.get(g.slug) : 0) + Math.min((likes[g.slug]?.likes ?? 0) / 100, 25) + (g.embed ? 6 : 0) + Math.min(kaya.get(g.slug), 500) / 50;
  let n = 0;
  for (const g of [...G].sort((a, b) => nilai(b) - nilai(a))) {
    if (n >= mirip) break;
    const l = G.filter((x) => x !== g).map((x) => ({ x, s: dekat(g, x) })).filter((o) => o.s >= 4.5).sort((a, b) => (b.s - jarang(b.x)) - (a.s - jarang(a.x))).slice(0, 11).map((o) => o.x.slug);
    if (l.length >= 7 && them('best-games', 'genre', `mirip-${g.slug}`, `Game mirip ${g.name}`, `Pembaca sudah kenal ${g.name} dan mencari game lain yang serupa. Jelaskan singkat apa ciri ${g.name} (satu kartu, di awal), lalu kelompokkan alternatif menurut ciri mana yang sama: tema, cara main, atau suasana. Untuk tiap alternatif tulis apa yang mirip dan apa yang berbeda. Jangan sebut alternatif "lebih bagus".`, `game mirip ${g.name}`, [g.slug, ...l], 6)) n++;
  }

  const P = G.filter((g) => kaya.get(g.slug) >= 300), pasang = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const s = dekat(P[i], P[j]); if (s >= 5 && P[i].category === P[j].category) pasang.push([s + (nilai(P[i]) + nilai(P[j])) / 40, P[i], P[j]]); }
  const duelPakai = {}; n = 0;
  for (const [, a, b] of pasang.sort((x, y) => y[0] - x[0])) {
    if (n >= duel) break; if (duelPakai[a.slug] || duelPakai[b.slug]) continue;
    if (them('reviews', 'overview', `duel-${a.slug}-${b.slug}`.slice(0, 90), `${a.name} atau ${b.name}: mana yang cocok untukmu?`, 'Perbandingan tepat dua game berdasarkan halaman resmi dan data kami, BUKAN hasil main. Tulis itu di awal. Susun menurut hal yang benar-benar berbeda di data: tujuan, cara main, kontrol, isi, perangkat, bahasa. Akhiri dengan pilihan menurut kebutuhan, tanpa pemenang dan tanpa nilai.', `${a.name} atau ${b.name}`, [a.slug, b.slug], 2)) { duelPakai[a.slug] = duelPakai[b.slug] = 1; n++; }
  }

  const S = { langsung: ['yang bisa dimainkan langsung di browser', (g) => g.embed, 'best'], anak: ['untuk anak', (g) => /^(semua|3|7)/i.test(g.usia ?? ''), 'best'], malaysia: ['dari Malaysia', (g) => /malaysia|melayu/i.test(txt(g)), 'genre'], hp: ['untuk HP', (g) => g.platforms?.includes('Mobile'), 'device'] };
  for (const k of ['multiplayer', 'berdua', 'pesta', 'tanpaakun', 'harian', 'santai', 'tigad', 'retro', 'cerita', 'hantu', 'kucing', 'waktu']) S[k] = [{ multiplayer: 'multiplayer', berdua: 'untuk dua pemain', pesta: 'untuk main ramai-ramai', tanpaakun: 'tanpa akun', harian: 'dengan tantangan harian', santai: 'yang santai', tigad: '3D', retro: 'bergaya retro', cerita: 'dengan cerita bercabang', hantu: 'bernuansa horor', kucing: 'bertema kucing', waktu: 'melawan waktu' }[k], (g) => tema.get(g.slug).includes(k), 'genre'];
  const calon = [];
  for (const k of Object.keys(T)) for (const s of Object.keys(S)) {
    if (k === s || LEBAR.has(k)) continue;
    if (s === 'malaysia' && /kualalumpur|borneo/.test(k)) continue;
    const l = G.filter((g) => T[k].r.test(`${g.name}. ${g.excerpt}`) && S[s][1](g)); // chủ đề phải nằm ngay trong tên hoặc câu tóm tắt
    if (l.length >= 7) calon.push({ k, s, l, u: Math.min(l.length, 14) });
  }
  const kPakai = {}, sPakai = {}; n = 0;
  while (n < gabung && calon.length) {
    calon.sort((a, b) => (b.u - 5 * (kPakai[b.k] ?? 0) - 1.2 * (sPakai[b.s] ?? 0)) - (a.u - 5 * (kPakai[a.k] ?? 0) - 1.2 * (sPakai[a.s] ?? 0)));
    const { k, s, l } = calon.shift(), [frasa, , type] = S[s];
    const games = [...l].sort((a, b) => (Math.min(kaya.get(b.slug), 400) / 200 + (b.embed ? 0.5 : 0) + (T[k].r.test(b.name) ? 2 : 0) - jarang(b) * 3) - (Math.min(kaya.get(a.slug), 400) / 200 + (a.embed ? 0.5 : 0) + (T[k].r.test(a.name) ? 2 : 0) - jarang(a) * 3)).slice(0, 11).map((g) => g.slug);
    const cat = { best: 'best-games', genre: 'genres', device: 'devices' }[type];
    if (them(cat, type, `${k}-${s}`, `Game ${T[k].n} ${frasa}`, `Hanya game yang memenuhi dua syarat sekaligus: bertema ${T[k].n} dan ${frasa}. Jelaskan syarat itu di awal dan tunjukkan buktinya dari data di tiap game.${type === 'device' ? ' Dasarnya data platform dari pembuat; tulis bahwa kami belum menguji di HP fisik. Jangan klaim ringan atau FPS.' : ''}${s === 'anak' ? ' Usia di data hanya perkiraan; orang tua tetap perlu mendampingi.' : ''}`, `game ${T[k].n} ${frasa}`, games, type === 'best' ? 7 : 6, 0.5)) { kPakai[k] = (kPakai[k] ?? 0) + 1; sPakai[s] = (sPakai[s] ?? 0) + 1; n++; }
  }
  return out;
}

if (process.argv[1]?.endsWith('chude2.mjs')) {
  const f = path.join(akar, 'blog/data/topics.json'), cu = baca(f), moi = lapChuDe2(cu);
  if (!process.argv.includes('--xem')) writeFileSync(f, `[\n${[...cu, ...moi].map((t) => JSON.stringify(t)).join(',\n')}\n]\n`);
  const d = {}; for (const t of moi) d[t.category] = (d[t.category] ?? 0) + 1;
  console.log(`Thêm ${moi.length} chủ đề:`, d);
  if (process.argv.includes('--xem')) for (const t of moi) console.log(t.id, '|', t.game_ids.join(' '));
}
