// Kiểm tra chất lượng trước khi đăng. error = chặn đăng, warn = nên xem lại.
import { existsSync } from 'node:fs';
import path from 'node:path';
import seo from '../seo-id.mjs';
import { JENIS } from './aturan.mjs';
import { cekTeks } from './cekteks.mjs';
import { akar, baca, muatGame } from './data.mjs';
import { faktaGame, gaun } from './fakta.mjs';
import * as kho from './kho.mjs';
import { hitungKata, html, pecah, teks } from './md.mjs';

// Tên game từ hai chữ trở lên được nhắc trong chữ của bài nhưng không có trong dữ kiện của bài: thường là do nhớ nhầm.
const lepas = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gameAsing = (isi, fakta, G) => { const f = ` ${norm(fakta)} `; return [...G.values()].filter((g) => { const n = norm(g.name); return n.includes(' ') && n.length > 7 && isi.includes(g.name) && !f.includes(` ${n} `) && new RegExp(`(?<!\\p{L})${lepas(g.name)}(?!\\p{L})`, 'u').test(isi); }).map((g) => g.name); };
const norm = (s) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const MIRIP_ERROR = 0.2, MIRIP_WARN = 0.1, N = 5;
const potongan = (p) => { const w = norm(teks(pecah(p.content))).split(' '), s = new Set(); for (let i = 0; i + N <= w.length; i++) s.add(w.slice(i, i + N).join(' ')); return s; };
// Tỉ lệ cụm 5 từ dùng chung, tính trên bài ngắn hơn. Cụm xuất hiện ở quá nhiều bài vẫn được tính, vì đó chính là câu lặp khuôn.
export function kemiripan(posts) {
  const S = posts.map(potongan), idx = new Map(), c = new Map(), out = [];
  S.forEach((s, i) => { for (const k of s) { const l = idx.get(k); if (l) l.push(i); else idx.set(k, [i]); } });
  for (const l of idx.values()) if (l.length > 1) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const k = l[a] * 1e5 + l[b]; c.set(k, (c.get(k) ?? 0) + 1); }
  for (const [k, n] of c) { const a = Math.floor(k / 1e5), b = k % 1e5, skor = n / Math.max(40, Math.min(S[a].size, S[b].size)); if (skor >= MIRIP_WARN) out.push({ a: posts[a].id, b: posts[b].id, skor: +skor.toFixed(2) }); }
  return out.sort((x, y) => y.skor - x.skor);
}
const hubKat = () => new Set([...Object.values(seo.cats), ...seo.topics].map((h) => h.slug));
const tagHtml = (h) => { const st = [], kosong = new Set(['img', 'br', 'hr']); for (const [, d, t] of h.matchAll(/<(\/?)([a-z0-9]+)[^>]*>/g)) { if (kosong.has(t)) continue; if (!d) st.push(t); else if (st.pop() !== t) return false; } return !st.length; };

export function periksa(posts = kho.semua(), { hanya } = {}) {
  const G = muatGame(), topik = new Map(kho.daftar('topics').map((t) => [t.id, t])), kat = new Set(kho.kategori().map((c) => c.slug)), hub = hubKat();
  const alamat = new Set(posts.filter((p) => p.status !== 'Archived').map(kho.alamat)), artikel = new Set(baca('them/blog-id.json').map((b) => `cara-main-${b.game}`));
  const hasil = Object.fromEntries(posts.map((p) => [p.id, { error: [], warn: [] }])), aktif = posts.filter((p) => p.status !== 'Archived' && p.content);
  const E = (p, x) => hasil[p.id].error.push(x), W = (p, x) => hasil[p.id].warn.push(x);
  for (const [k, nama] of [['title', 'Trùng tiêu đề'], ['slug', 'Trùng slug'], ['seo_title', 'Trùng SEO title'], ['seo_description', 'Trùng meta description']]) {
    const m = new Map();
    for (const p of aktif) { const v = norm(p[k]); if (!v) continue; if (m.has(v)) { E(p, `${nama} với "${m.get(v).id}"`); E(m.get(v), `${nama} với "${p.id}"`); } else m.set(v, p); }
  }
  // Cùng từ khóa chính và gần như cùng bộ game là hai trang cạnh tranh cùng một ý định tìm kiếm.
  const fk = Map.groupBy(aktif, (p) => norm(p.focus_keyword));
  for (const [k, l] of fk) if (k && l.length > 1) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const A = new Set(l[i].game_ids), B = new Set(l[j].game_ids), s = [...A].filter((x) => B.has(x)).length / (new Set([...A, ...B]).size || 1);
    const f = s >= 0.6 && l[i].article_type === l[j].article_type ? E : W, t = `Trùng từ khóa chính "${l[i].focus_keyword}"`; f(l[i], `${t} với "${l[j].id}"`); f(l[j], `${t} với "${l[i].id}"`);
  }
  const mirip = kemiripan(aktif);
  const byId = new Map(posts.map((p) => [p.id, p]));
  for (const d of mirip) { const f = d.skor >= MIRIP_ERROR ? E : W, t = `Nội dung giống ${Math.round(d.skor * 100)}% với`; f(byId.get(d.a), `${t} "${d.b}"`); f(byId.get(d.b), `${t} "${d.a}"`); }
  for (const p of posts) {
    if (hanya && !hanya.has(p.id)) continue;
    if (!p.content) { E(p, `Chưa có nội dung${p.missing_info.length ? `; còn thiếu: ${p.missing_info.join('; ')}` : ''}`); continue; }
    if (!kat.has(p.category)) E(p, `Chuyên mục không tồn tại: ${p.category}`);
    if (!JENIS[p.article_type]) { E(p, `Loại bài không hợp lệ: ${p.article_type}`); continue; }
    if (kho.RESERVED.has(p.slug) || kat.has(p.slug)) E(p, `Slug "${p.slug}" trùng đường dẫn hệ thống`);
    if (p.replaces && !artikel.has(p.replaces)) E(p, `Bài hướng dẫn cũ không tồn tại: ${p.replaces}`);
    const t = topik.get(p.id), sesuai = t && t.type === p.article_type;
    const fakta = JSON.stringify([sesuai ? gaun(t) : null, p.game_ids.map((s) => faktaGame(s, true))]) + (p.article_type === 'device' ? ' 2027' : '') + p.fakta_tambahan;
    for (const x of cekTeks(p, { type: p.article_type, fakta, kandidat: sesuai ? [...new Set([...t.game_ids, ...p.game_ids])] : undefined, min: sesuai ? t.min_games : 0 })) E(p, x);
    const asing = gameAsing([p.title, p.excerpt, teks(pecah(p.content)), ...p.faq.flatMap((f) => [f.question, f.answer])].join(' . '), fakta, G);
    if (asing.length) E(p, `Nhắc game ngoài dữ kiện của bài: ${asing.join(', ')}`);
    const gs = p.game_ids.map((s) => [s, G.get(s)]), tamu = gs.filter(([, g]) => !g).map(([s]) => s);
    if (tamu.length) E(p, `Game không có trong dữ liệu: ${tamu.join(', ')}`);
    const belum = gs.filter(([, g]) => g && !g.play).map(([, g]) => g.name);
    if (belum.length && !/belum (rilis|bisa|dirilis|tersedia)|segera|akan rilis/i.test(p.content)) E(p, `Nhắc game chưa phát hành mà không nói rõ: ${belum.join(', ')}`);
    if (!p.featured_image && !gs.some(([, g]) => g && (g.image || g.cover || g.screenshots?.length || g.shots?.length || g.thumb || g.img))) E(p, 'Không có ảnh đại diện và game trong bài cũng không có ảnh');
    if (p.featured_image && !existsSync(path.join(akar, 'them', p.featured_image))) E(p, `Không thấy file ảnh ${p.featured_image}`);
    if (!p.featured_image_alt) W(p, 'Thiếu chữ mô tả ảnh đại diện');
    const th = p.sources.filter((s) => s.type === 'threads');
    if (p.category === 'viral-on-threads') { if (!th.length) E(p, 'Bài Threads không có nguồn Threads'); else if (th.some((s) => !s.collected_at)) E(p, 'Nguồn Threads thiếu ngày thu thập'); }
    if (p.article_type === 'news' && !p.sources.length) E(p, 'Tin tức không có nguồn'); else if (!p.sources.length) W(p, 'Chưa có nguồn');
    for (const s of p.sources) if (!/^(https:\/\/|\/)/.test(s.url)) E(p, `Nguồn không phải địa chỉ https: ${s.url}`);
    for (const [, u] of p.content.matchAll(/\]\((\/[^)]*)\)/g)) {
      const [, j, s] = u.match(/^\/(\w+)\/([a-z0-9-]+)\/$/) ?? [];
      const ok = { game: () => G.has(s), category: () => hub.has(s) || s === 'main-langsung', artikel: () => artikel.has(s), blog: () => alamat.has(u) || kat.has(s) }[j]?.() ?? ['/semua-game/', '/blog/', '/artikel/'].includes(u);
      if (!ok) E(p, `Link nội bộ hỏng: ${u}`);
    }
    if (!tagHtml(html(p.content, { game: (s) => G.get(s), kartu: () => '' }))) E(p, 'HTML lỗi: thẻ đóng mở không khớp');
    const kunci = new Set(norm(`gratis bayar berbayar biaya iklan aplikasi memasang menginstal mengunduh unduh instalasi ponsel laptop komputer browser internet akun login daftar usia umur anak bahasa layar mode teman online offline permainan dimainkan bermain diuji dites semua semuanya sudah perlu perlukah apakah bisakah bagaimana ${p.title} ${p.focus_keyword} ${p.tags.join(' ')} ${gs.map(([, g]) => g?.name).join(' ')} ${teks(pecah(p.content))}`).split(' ').filter((w) => w.length > 3));
    for (const f of p.faq) { const w = norm(f.question).split(' ').filter((x) => x.length > 3); if (w.length && w.filter((x) => kunci.has(x)).length / w.length < 0.34) W(p, `FAQ có vẻ lạc đề: "${f.question}"`); }
    for (const id of p.related_articles) if (!byId.has(id)) E(p, `Bài liên quan không tồn tại: ${id}`);
    if (p.language !== 'id') W(p, 'Trang hiện chỉ dựng bài tiếng Indonesia (id)');
  }
  for (const h of Object.values(hasil)) { h.error = [...new Set(h.error)]; h.warn = [...new Set(h.warn)]; }
  const v = posts.map((p) => hasil[p.id]);
  return { generated_at: new Date().toISOString(), summary: { total: posts.length, with_content: aktif.length, pass: v.filter((h) => !h.error.length).length, blocked: v.filter((h) => h.error.length).length, warnings: v.filter((h) => h.warn.length).length, words: posts.reduce((n, p) => n + hitungKata(teks(pecah(p.content))), 0) }, similar: mirip.slice(0, 200), posts: hasil };
}

// Cửa duy nhất để một bài được lên trang: admin, bộ tạo bài và dòng lệnh đều gọi hàm này.
export function terbitkan(ids, { at } = {}) {
  const semua = kho.semua(), pilih = new Set(ids), laporan = periksa(semua, { hanya: pilih }), ok = [], tolak = {};
  for (const p of semua.filter((x) => pilih.has(x.id))) {
    const { error } = laporan.posts[p.id];
    if (error.length) { tolak[p.id] = error; if (p.status === 'Draft') kho.simpan({ ...p, status: 'Needs Review', missing_info: error }, { sentuh: false }); continue; }
    const kapan = at ?? (p.status === 'Published' && p.published_at) ?? null, t = kapan ? new Date(kapan) : new Date();
    kho.simpan({ ...p, status: t > new Date() ? 'Scheduled' : 'Published', published_at: t.toISOString(), missing_info: [] }, { sentuh: false }); ok.push(p.id);
  }
  return { ok, tolak };
}
if (process.argv[1]?.endsWith('qc.mjs')) {
  const r = periksa(); console.log(r.summary);
  for (const [id, h] of Object.entries(r.posts)) if (h.error.length && !h.error[0].startsWith('Chưa có nội dung')) console.log(id, h.error);
  if (process.argv.includes('--ketat') && kho.semua().some((p) => kho.tayang(p) && r.posts[p.id].error.length)) process.exit(1);
}
