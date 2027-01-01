// Gói dữ kiện của một chủ đề: tất cả những gì người viết hoặc AI được phép dựa vào.
import seo from '../seo-id.mjs';
import { baca, muatGame } from './data.mjs';
import { ngayThreads } from './chude.mjs';
let D;
const muat = () => (D ??= { G: muatGame(), P: new Map(baca('them/blog-id.json').map((b) => [b.game, b])), A: new Map(), T: baca('blog/data/threads.json') });
export function faktaGame(slug, panjang) {
  const { G, P, T } = muat(), g = G.get(slug); if (!g) return;
  const p = P.get(slug), th = T.game[slug];
  return { slug, nama: g.name, pembuat: g.developer, genre: g.category, perangkat: g.platforms, usia_perkiraan: g.usia, main_di_situs_ini: !!g.embed, situs: g.play ? new URL(g.play).host : 'belum rilis', ditambahkan: g.addedAt?.slice(0, 10), ringkas: g.excerpt, tentang: g.about, cara: g.how, catatan: p && (panjang ? p.body : p.body.filter((x) => !x.startsWith('## '))).join(panjang ? '\n' : ' ').slice(0, panjang ? 9000 : 1100), tanya: p?.faq?.slice(0, panjang ? 9 : 2).map((f) => `${f.q} ${f.a}`), threads: th && { likes_unggahan: th.likes || undefined, bersama: th.bersama, tgl: ngayThreads(th.url), akun: th.url.match(/@[\w.]+/)?.[0] } };
}
export function gaun(t) {
  const { T } = muat(), satu = t.game_ids.length < 3; // ít game thì đưa trọn bài viết của game
  const g = t.game_ids.map((s) => faktaGame(s, satu)).filter(Boolean);
  const hub = Object.entries(seo.cats).filter(([c]) => g.some((x) => x.genre === c)).map(([, h]) => [`/category/${h.slug}/`, h.h1]);
  return { id: t.id, type: t.type, judul_kerja: t.title, angle: t.angle, focus_saran: t.focus, data_threads_dikumpulkan: t.category === 'viral-on-threads' || t.id.includes('sinyal') ? T.collected_at : undefined, min_game: t.min_games || undefined, tautan: [...hub, ['/category/main-langsung/', 'Main langsung di browser'], ['/semua-game/', 'Daftar semua game']].slice(0, 7), game: g };
}
