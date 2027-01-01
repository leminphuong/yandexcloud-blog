// Trang quản trị Blog, chỉ chạy trên máy này: npm run blog -> http://127.0.0.1:4790
// Không có đăng nhập vì chỉ nghe ở 127.0.0.1; chặn trang web khác gọi vào bằng kiểm tra Host, Origin và mã phiên.
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import * as ai from './ai.mjs';
import { JENIS, STATUS } from './aturan.mjs';
import { akar, muatGame } from './data.mjs';
import { ekspor, imporJson, isiHtml } from './ekspor.mjs';
import { dariTopik, sumberArtikel } from './impor.mjs';
import * as kho from './kho.mjs';
import { slugify } from './md.mjs';
import { cekUrl, jalankanTugas, tugas } from './otomatis.mjs';
import { periksa, terbitkan } from './qc.mjs';

const DAFTAR = new Set(['categories', 'authors', 'topics', 'calendar', 'tags']);
class Salah extends Error { constructor(m, kode = 400) { super(m); this.kode = kode; } }
const perlu = (x, m, kode = 404) => { if (!x) throw new Salah(m, kode); return x; };
const ringkas = (p) => ({ id: p.id, title: p.title, slug: p.slug, category: p.category, article_type: p.article_type, status: p.status, language: p.language, author: p.author, tags: p.tags, word_count: p.word_count, featured: p.featured, trending: p.trending, published_at: p.published_at, updated_at: p.updated_at, games: p.game_ids.length, missing: p.missing_info.length, url: kho.alamat(p), isi: !!p.content });
// Không cho đổi trạng thái đăng qua đường sửa bài: phải đi qua terbitkan() để được kiểm tra.
const bersih = (b, cu) => { const p = { ...cu, ...b }; delete p.content_html; p.status = cu?.status ?? 'Draft'; p.published_at = cu?.published_at ?? null; p.created_at = cu?.created_at ?? null; return p; };
const aksi = {
  terbit: (ids, b) => terbitkan(ids, { at: b.at }),
  ubah: (ids, b) => { const boleh = ['category', 'author', 'featured', 'trending', 'language']; perlu(boleh.includes(b.field), 'Trường này không sửa hàng loạt được', 400); return { ok: ids.map((id) => kho.simpan({ ...perlu(kho.ambil(id), `Không có bài ${id}`), [b.field]: b.value }).id) }; },
  tag: (ids, b) => ({ ok: ids.map((id) => { const p = perlu(kho.ambil(id), `Không có bài ${id}`), t = String(b.value).toLowerCase().trim(); return kho.simpan({ ...p, tags: b.hapus ? p.tags.filter((x) => x !== t) : [...new Set([...p.tags, t])] }).id; }) }),
  status: (ids, b) => { perlu(['Draft', 'Needs Review', 'Archived'].includes(b.value), 'Muốn đăng phải dùng nút Đăng', 400); return { ok: ids.map((id) => kho.simpan({ ...perlu(kho.ambil(id), `Không có bài ${id}`), status: b.value }, { sentuh: false }).id) }; },
  hapus: (ids) => ({ ok: ids.filter((id) => kho.hapus(id)) }),
};
export const rute = {
  'GET /api/awal': () => { const G = muatGame(), posts = kho.semua(); return { posts: posts.map(ringkas), topics: kho.daftar('topics').map((t) => ({ ...t, post: undefined })), categories: kho.kategori(), authors: kho.daftar('authors'), calendar: kho.daftar('calendar'), proposals: kho.daftar('proposals'), log: kho.daftar('task-log').slice(-30).reverse(), settings: kho.settings(), tasks: Object.keys(tugas), jenis: JENIS, status: STATUS, model: ai.MODEL, kunci: !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN), games: [...G.values()].map((g) => [g.slug, g.name, g.category, g.developer ?? '', !!g.embed, !!g.play]) }; },
  'GET /api/bai': ({ q }) => { const p = perlu(kho.ambil(q.get('id')), 'Không có bài này'); return { post: p, html: isiHtml(p) }; },
  'POST /api/bai': ({ b }) => { const id = b.id || `${b.category}-${slugify(b.slug || b.title || '')}`.slice(0, 80).replace(/-$/, ''), cu = kho.ambil(id); if (!b.id && cu) throw new Salah('Đã có bài với mã này. Đổi slug.'); const p = bersih({ ...b, id }, cu), g = kho.rapikan(p); if (!p.sources?.length && g.game_ids.length) p.sources = sumberArtikel(g); return { post: kho.simpan(p) }; },
  'POST /api/bai-tu-chu-de': ({ b }) => { const t = perlu(kho.daftar('topics').find((x) => x.id === b.id), 'Không có chủ đề này'); return { post: kho.ambil(t.id) ?? kho.simpan({ ...dariTopik(t), status: 'Draft', focus_keyword: t.focus, missing_info: t.missing }) }; },
  'POST /api/xem': ({ b }) => { const p = kho.rapikan({ ...b, id: b.id || 'pratinjau-baru', status: 'Draft' }); return { html: isiHtml(p), toc: p.table_of_contents, word_count: p.word_count, reading_time: p.reading_time }; },
  'POST /api/hang-loat': ({ b }) => { perlu(Array.isArray(b.ids) && b.ids.length, 'Chưa chọn bài', 400); return perlu(Object.hasOwn(aksi, b.aksi) && aksi[b.aksi], 'Thao tác lạ', 400)(b.ids, b); },
  'GET /api/qc': () => periksa(),
  'GET /api/qc-mot': ({ q }) => periksa(undefined, { hanya: new Set([q.get('id')]) }).posts[q.get('id')] ?? null,
  'POST /api/link': async ({ b }) => { const G = muatGame(), p = perlu(kho.ambil(b.id), 'Không có bài này'); return cekUrl([...p.game_ids.map((s) => G.get(s)?.play), ...p.sources.map((s) => s.url), ...[...p.content.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1])].filter((u) => /^https:/.test(u ?? ''))); },
  'GET /api/xuat': () => ekspor(),
  'POST /api/nhap': ({ b }) => imporJson(b.data, { ganti: !!b.ganti }),
  'PUT /api/daftar': ({ b }) => { perlu(DAFTAR.has(b.nama) && Array.isArray(b.data), 'Danh sách không hợp lệ', 400); if (b.nama === 'categories') { const m = new Set(b.data.map((c) => c.slug)); perlu(b.data.every((c) => /^[a-z0-9-]+$/.test(c.slug) && c.name && c.seo_title && c.seo_description && c.text && c.nav), 'Chuyên mục thiếu trường bắt buộc', 400); const mat = kho.semua().filter((p) => p.status !== 'Archived' && !m.has(p.category)); if (mat.length) throw new Salah(`Còn ${mat.length} bài dùng chuyên mục bị xóa`); } kho.simpanDaftar(b.nama, b.data); return { ok: true }; },
  'POST /api/tag': ({ b }) => { let n = 0; for (const p of kho.semua()) if (p.tags.includes(b.cu)) { kho.simpan({ ...p, tags: [...new Set(p.tags.map((t) => (t === b.cu ? b.moi : t)).filter(Boolean))] }, { sentuh: false }); n++; } return { n }; },
  'PUT /api/cai-dat': ({ b }) => { const s = kho.settings(); for (const k of ['publik', 'catatan', 'per_halaman', 'ai', 'tugas', 'sumber_dipantau', 'penulis']) if (k in b) s[k] = b[k]; perlu(ai.MODEL[s.ai.model], 'Mô hình lạ', 400); kho.simpanSettings(s); return s; },
  'POST /api/viec': ({ b }) => { perlu(Object.hasOwn(tugas, b.ten), 'Không có việc này'); return jalankanTugas(b.ten); },
  'POST /api/anh': ({ b }) => { const d = Buffer.from(b.data, 'base64'), j = d[0] === 0xff && d[1] === 0xd8 ? 'jpg' : d.subarray(1, 4).toString() === 'PNG' ? 'png' : d.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null; perlu(j && d.length < 6e6, 'Chỉ nhận ảnh JPG, PNG, WebP dưới 6 MB', 400); const n = `/anh/blog-${slugify(b.nama || 'anh').slice(0, 50)}-${randomBytes(3).toString('hex')}.${j}`; mkdirSync(path.join(akar, 'them/anh'), { recursive: true }); writeFileSync(path.join(akar, 'them', n), d); return { url: n }; },
  // AI
  'GET /api/ai': () => ({ q: ai.antrean(), jalan: ai.sedangJalan(), log: ai.nhatKy(60) }),
  'POST /api/ai/y-tuong': async ({ b }) => { const r = await ai.buatIde(b); return { ...r, hasil: r.hasil.ideas }; },
  'POST /api/ai/luu-y-tuong': ({ b }) => { perlu(JENIS[b.type] && kho.kategori().some((c) => c.slug === b.category), 'Chuyên mục hoặc loại bài sai', 400); return { baru: ai.simpanIde(b.ideas, b) }; },
  'POST /api/ai/dan-y': ({ b }) => ai.buatKerangka(perlu(kho.daftar('topics').find((t) => t.id === b.id), 'Không có chủ đề này'), b.opsi),
  'POST /api/ai/seo': ({ b }) => ai.buatSeo(perlu(kho.ambil(b.id), 'Không có bài này'), b.opsi),
  'POST /api/ai/faq': ({ b }) => ai.buatFaq(perlu(kho.ambil(b.id), 'Không có bài này'), b.opsi),
  'POST /api/ai/muc': ({ b }) => ai.buatBagian(perlu(kho.ambil(b.id), 'Không có bài này'), b.judul, b.arahan, b.opsi),
  'POST /api/ai/hang-doi': ({ b }) => { const q = ai.buatAntrean(b.ids, b.opsi); ai.jalankan(); return q; },
  'POST /api/ai/tiep': () => { ai.jalankan({ ulangGagal: true }); return { ok: true }; },
  'POST /api/ai/dung': () => { ai.hentikan(); return { ok: true }; },
};
export function buatServer() {
  const kode = randomBytes(18).toString('hex');
  return http.createServer(async (req, res) => {
    const kirim = (s, b, t = 'application/json; charset=utf-8') => { res.writeHead(s, { 'content-type': t, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' }); res.end(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b)); };
    try {
      const host = req.headers.host ?? '', u = new URL(req.url, 'http://x');
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host) || (req.headers.origin && req.headers.origin !== `http://${host}`)) return kirim(403, { error: 'Chỉ dùng được từ máy này' });
      if (req.method === 'GET' && u.pathname === '/') return kirim(200, readFileSync(path.join(import.meta.dirname, 'static/admin.html'), 'utf8').replace('__KODE__', kode), 'text/html; charset=utf-8');
      if (req.method === 'GET' && u.pathname === '/admin.js') return kirim(200, readFileSync(path.join(import.meta.dirname, 'static/admin.js')), 'text/javascript; charset=utf-8');
      if (req.method === 'GET' && /^\/anh\/[\w.-]+$/.test(u.pathname)) return kirim(200, readFileSync(path.join(akar, 'them', u.pathname)), `image/${u.pathname.split('.').pop().replace('jpg', 'jpeg')}`);
      const h = Object.hasOwn(rute, `${req.method} ${u.pathname}`) && rute[`${req.method} ${u.pathname}`];
      if (!h) return kirim(404, { error: 'Không có' });
      if (req.headers['x-kode'] !== kode) return kirim(403, { error: 'Phiên đã cũ. Tải lại trang.' });
      let b = {}; if (req.method !== 'GET') { const c = []; let n = 0; for await (const x of req) { n += x.length; if (n > 64e6) throw new Salah('Dữ liệu quá lớn', 413); c.push(x); } try { b = JSON.parse(Buffer.concat(c).toString() || '{}'); } catch { throw new Salah('JSON lỗi'); } }
      kirim(200, (await h({ q: u.searchParams, b })) ?? null);
    } catch (err) { kirim(err.kode ?? (err.code === 'ENOENT' ? 404 : err.status >= 400 ? 502 : 400), { error: err.status ? `Claude API ${err.status}: ${err.error?.error?.message ?? err.message}` : err.message }); }
  });
}
if (process.argv[1]?.endsWith('admin.mjs')) { const cong = +(process.env.BLOG_PORT ?? 4790); buatServer().listen(cong, '127.0.0.1', () => console.log(`Trang quản trị Blog: http://127.0.0.1:${cong}`)); }
