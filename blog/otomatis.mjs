// Việc định kỳ: node blog/otomatis.mjs harian|mingguan|bulanan|<tên việc>. Mỗi việc bật/tắt trong blog/settings.json.
// Các việc này chỉ ghi đề xuất và báo cáo vào blog/data/; không việc nào tự đăng bài. Viết bài bằng AI chỉ chạy khi bật "tulis_dengan_ai" và có khóa API.
import config from '../config.mjs';
import { baca, muatGame } from './data.mjs';
import * as kho from './kho.mjs';
import { periksa } from './qc.mjs';

const populer = () => baca(config.id.poster.populer);
const hari = () => new Date().toISOString().slice(0, 10), umur = (d) => (Date.now() - Date.parse(d)) / 864e5;
const aktif = () => kho.semua().filter((p) => p.content && p.status !== 'Archived');
function usul(task, l) { // một đề xuất chỉ ghi một lần; thay danh sách cũ của chính việc đó
  const d = kho.daftar('proposals').filter((x) => x.task !== task), cu = new Map(kho.daftar('proposals').filter((x) => x.task === task).map((x) => [x.key, x]));
  kho.simpanDaftar('proposals', [...d, ...l.map((x) => ({ task, ...x, found_at: cu.get(x.key)?.found_at ?? hari() }))]); return l.length;
}
export async function cekUrl(urls, { paralel = 8, tunggu = 12000, ambil = fetch } = {}) {
  const antre = [...new Set(urls)], r = {};
  await Promise.all(Array.from({ length: paralel }, async () => { for (let u; (u = antre.pop());) { try { const x = await ambil(u, { redirect: 'follow', signal: AbortSignal.timeout(tunggu), headers: { 'user-agent': 'Mozilla/5.0 (compatible; LinkCheck/1.0)' } }); await x.body?.cancel?.(); r[u] = x.status; } catch { r[u] = 0; } } }));
  return r;
}
export const tugas = {
  harian_game_baru() {
    const G = muatGame(), lama = new Set(kho.daftar('known-games')), baru = [...G.keys()].filter((s) => !lama.has(s)); kho.simpanDaftar('known-games', [...G.keys()].sort());
    if (!lama.size) return 'ghi nhận danh sách game ban đầu';
    const cu = kho.daftar('proposals').filter((x) => x.task === 'harian_game_baru'); // cộng dồn đến khi bài tổng hợp tuần dùng tới
    usul('harian_game_baru', [...cu.filter((x) => umur(x.found_at) < 30).map(({ task, found_at, ...x }) => x), ...baru.map((s) => ({ key: s, action: 'new-game', game_ids: [s], note: `Game mới: ${G.get(s).name}` }))]);
    return `${baru.length} game mới`;
  },
  harian_topik_baru() {
    const posts = aktif(), dipakai = new Set(posts.flatMap((p) => p.game_ids)), n = Map.groupBy([...muatGame().values()].filter((g) => !dipakai.has(g.slug) && g.play), (g) => g.category);
    // Ưu tiên cập nhật bài đã có cùng ý định; chỉ đề xuất bài mới khi chưa có bài thể loại đó.
    return usul('harian_topik_baru', [...n].filter(([, l]) => l.length >= 3).map(([c, l]) => { const ada = posts.find((p) => p.article_type === 'genre' && p.game_ids.length && p.tags.some((t) => c.toLowerCase().includes(t))); return { key: c, action: ada ? 'update' : 'new-topic', post_id: ada?.id, game_ids: l.slice(0, 15).map((g) => g.slug), note: `${l.length} game ${c} chưa có trong bài nào` }; }));
  },
  async harian_url_rusak(o = {}) {
    // Mỗi ngày kiểm một phần tư số địa chỉ. 403/429 thường là chặn máy tự động nên không tính là hỏng.
    const G = muatGame(), semua = [...new Set(aktif().flatMap((p) => [...p.game_ids.map((s) => G.get(s)?.play), ...p.sources.map((s) => s.url)]))].filter((u) => /^https:/.test(u ?? '') && !/threads\.(com|net)/.test(u)).sort(), d = Math.floor(Date.now() / 864e5) % 4;
    const r = await cekUrl(semua.filter((_, i) => i % 4 === d), o), cu = Object.fromEntries(kho.daftar('proposals').filter((x) => x.task === 'harian_url_rusak' && !(x.key in r)).map((x) => [x.key, x]));
    const rusak = Object.entries(r).filter(([, s]) => s === 0 || s === 404 || s === 410 || s >= 500).map(([u, s]) => ({ key: u, action: 'broken-url', status: s, post_ids: aktif().filter((p) => p.sources.some((x) => x.url === u) || p.game_ids.some((g) => G.get(g)?.play === u)).map((p) => p.id), note: `${s || 'không phản hồi'}: ${u}` }));
    usul('harian_url_rusak', [...Object.values(cu).map(({ task, found_at, ...x }) => x), ...rusak]); return `kiểm ${Object.keys(r).length}, hỏng ${rusak.length}`;
  },
  async harian_sumber(o = {}) { // chỉ đọc RSS/Atom của các nguồn người quản trị tự khai báo; chỉ lấy tiêu đề và link, không chép nội dung
    const l = []; for (const s of kho.settings().sumber_dipantau ?? []) { if (!/^https:\/\//.test(s.url)) continue; try { const x = await (await (o.ambil ?? fetch)(s.url, { signal: AbortSignal.timeout(15000) })).text(); for (const [it] of [...x.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].slice(0, 15)) { const t = it.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1]?.trim(), u = it.match(/<link>([^<]+)<\/link>/)?.[1] ?? it.match(/<link[^>]+href="([^"]+)"/)?.[1]; if (t && /^https?:/.test(u ?? '')) l.push({ key: u, action: 'news-lead', note: `${s.name ?? new URL(s.url).host}: ${t.slice(0, 200)}` }); } } catch (err) { l.push({ key: s.url, action: 'source-error', note: `Không đọc được nguồn: ${err.message}` }); } }
    return usul('harian_sumber', l);
  },
  mingguan_rangkuman() {
    const baru = [...muatGame().values()].filter((g) => umur(g.addedAt) <= 7 && g.play), dipakai = new Set(aktif().filter((p) => p.article_type === 'news').flatMap((p) => p.game_ids)), l = baru.filter((g) => !dipakai.has(g.slug)); if (l.length < 4) return usul('mingguan_rangkuman', []);
    const id = `news-mingguan-${hari()}`, T = kho.daftar('topics');
    if (!T.some((t) => t.id === id)) kho.simpanDaftar('topics', [...T, { id, category: 'news', type: 'news', title: `Game baru di katalog, pekan ${hari()}`, angle: 'Berita situs: fakta hanya dari data kami. Sebut tanggal ditambahkan ke situs, jangan sebut sebagai tanggal rilis.', focus: 'game baru', game_ids: l.slice(0, 12).map((g) => g.slug), missing: [], min_games: 4, status: 'Ready' }]);
    return usul('mingguan_rangkuman', [{ key: id, action: 'new-topic', topic_id: id, game_ids: l.map((g) => g.slug), note: `${l.length} game mới trong tuần` }]);
  },
  mingguan_trending() { // căn cứ: thứ tự lượt vào từ Analytics (them/populer-id.json) và likes đã ghi nhận ở Threads
    const pop = new Map(populer().map((s, i) => [s, i])), T = baca('blog/data/threads.json', { game: {} }).game, skor = (p) => p.game_ids.reduce((n, s) => n + (pop.has(s) ? 1 / (1 + pop.get(s) / 10) : 0) + Math.min(1, (T[s]?.likes ?? 0) / 5000), 0) / Math.sqrt(p.game_ids.length || 1);
    const l = aktif().filter((p) => kho.tayang(p)).sort((a, b) => skor(b) - skor(a)).slice(0, 8).filter((p) => skor(p) > 0), id = new Set(l.map((p) => p.id)); let n = 0;
    for (const p of aktif()) if (p.trending !== id.has(p.id)) { kho.simpan({ ...p, trending: id.has(p.id) }, { sentuh: false }); n++; } return `${id.size} bài nổi bật, đổi ${n}`;
  },
  mingguan_terkait() { const ada = new Set(aktif().map((p) => p.id)), G = muatGame(); let n = 0; for (const p of aktif()) { const a = p.related_articles.filter((x) => ada.has(x)), g = p.related_games.filter((x) => G.has(x)); if (a.length !== p.related_articles.length || g.length !== p.related_games.length) { kho.simpan({ ...p, related_articles: a, related_games: g }, { sentuh: false }); n++; } } return `gỡ liên kết cũ ở ${n} bài; phần còn lại tự tính khi dựng trang`; },
  mingguan_usulan() { const posts = aktif(), pandu = new Set(posts.filter((p) => ['guide', 'tips'].includes(p.article_type)).flatMap((p) => p.game_ids)); return usul('mingguan_usulan', populer().filter((s) => !pandu.has(s) && muatGame().get(s)?.how?.length).slice(0, 15).map((s) => ({ key: s, action: 'guide-or-tips', game_ids: [s], note: `${muatGame().get(s).name}: nhiều người vào nhưng chưa có bài hướng dẫn hay mẹo` }))); },
  bulanan_best() { const G = [...muatGame().values()]; return usul('bulanan_best', aktif().filter((p) => ['best', 'genre'].includes(p.article_type)).map((p) => { const m = new Set(p.game_ids), k = Object.entries(Object.groupBy(p.game_ids.map((s) => muatGame().get(s)?.category).filter(Boolean), (x) => x)).sort((a, b) => b[1].length - a[1].length)[0]?.[0], l = G.filter((g) => g.category === k && !m.has(g.slug) && Date.parse(g.addedAt) > Date.parse(p.updated_at)); return { key: p.id, action: 'update', post_id: p.id, game_ids: l.slice(0, 10).map((g) => g.slug), note: `${l.length} game ${k} thêm sau lần sửa cuối` }; }).filter((x) => x.game_ids.length >= 2)); },
  bulanan_usang() { const batas = { news: 30, viral: 60 }; return usul('bulanan_usang', aktif().filter((p) => umur(p.updated_at) > (batas[p.article_type] ?? 180)).map((p) => ({ key: p.id, action: 'outdated', post_id: p.id, note: `Chưa cập nhật ${Math.round(umur(p.updated_at))} ngày` }))); },
  bulanan_duplikat() { return usul('bulanan_duplikat', periksa().similar.map((d) => ({ key: `${d.a}|${d.b}`, action: 'duplicate', post_ids: [d.a, d.b], note: `Giống ${Math.round(d.skor * 100)}%` }))); },
  async tulis_dengan_ai() { const ai = await import('./ai.mjs'), l = kho.daftar('topics').filter((t) => t.status === 'Ready' && !kho.ambil(t.id)?.content).slice(0, 5); if (!l.length) return 'không có chủ đề chờ'; ai.buatAntrean(l.map((t) => t.id)); const q = await ai.jalankan(); return `${q.items.filter((x) => x.status === 'xong').length} bài nháp, ${q.biaya.toFixed(2)} USD${q.error ? `; ${q.error}` : ''}`; },
};
export async function jalankanTugas(nama, o) { const t = Date.now(); let hasil, ok = true; try { hasil = await tugas[nama](o); } catch (err) { ok = false; hasil = err.message; } const l = { task: nama, at: new Date().toISOString(), ok, result: String(hasil), ms: Date.now() - t }; kho.simpanDaftar('task-log', [...kho.daftar('task-log'), l].slice(-200)); return l; }
if (process.argv[1]?.endsWith('otomatis.mjs')) {
  const k = process.argv[2], set = kho.settings().tugas, l = tugas[k] ? [k] : Object.keys(tugas).filter((n) => (n.startsWith(`${k}_`) || (k === 'harian' && n === 'tulis_dengan_ai')) && set[n]);
  if (!l.length) { console.log('Không có việc nào:', k); process.exit(tugas[k] || ['harian', 'mingguan', 'bulanan'].includes(k) ? 0 : 1); }
  for (const n of l) { const r = await jalankanTugas(n); console.log(r.ok ? 'OK ' : 'LỖI', n, r.result); if (!r.ok) process.exitCode = 1; }
}
