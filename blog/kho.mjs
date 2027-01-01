// Kho dữ liệu Blog: đọc, ghi, chuẩn hóa. Mỗi bài một file blog/posts/<id>.json để dễ xem thay đổi và tránh xung đột git.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { STATUS } from './aturan.mjs';
import { akar, baca } from './data.mjs';
import { daftarIsi, hitungKata, pecah, teks } from './md.mjs';

export const SKEMA = 1;
export const dir = process.env.BLOG_DIR ? path.resolve(process.env.BLOG_DIR) : path.join(akar, 'blog');
export const RESERVED = new Set(['tag', 'halaman', 'rss', 'cari']);
const J = (f, kosong) => baca(path.join(dir, f), kosong);
const tulis = (f, x) => { const p = path.join(dir, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(`${p}.tmp`, `${JSON.stringify(x, null, 1)}\n`); renameSync(`${p}.tmp`, p); };
export const settings = () => J('settings.json', {});
export const simpanSettings = (x) => tulis('settings.json', x);
export const daftar = (n) => J(`data/${n}.json`, []);
export const simpanDaftar = (n, x) => tulis(`data/${n}.json`, x);
export const kategori = () => daftar('categories');

const KOSONG = { id: '', title: '', slug: '', language: 'id', category: '', article_type: '', seo_title: '', seo_description: '', focus_keyword: '', secondary_keywords: [], excerpt: '', featured_image: '', featured_image_alt: '', content: '', table_of_contents: [], game_ids: [], related_articles: [], related_games: [], tags: [], faq: [], sources: [], author: 'redaksi', reading_time: 0, word_count: 0, canonical_url: '', replaces: '', missing_info: [], fakta_tambahan: '', status: 'Draft', featured: false, trending: false, views: null, published_at: null, updated_at: null, created_at: null };
const idOk = (id) => /^[a-z0-9-]{3,90}$/.test(id ?? '');
// Điền trường thiếu và tính lại các trường suy ra. Đây cũng là bước nâng cấp dữ liệu cũ lên cấu trúc mới.
export function rapikan(p) {
  const x = { ...structuredClone(KOSONG), ...p };
  if (!idOk(x.id)) throw new Error(`id không hợp lệ: "${x.id}"`);
  if (!STATUS.includes(x.status)) throw new Error(`trạng thái không hợp lệ: "${x.status}"`);
  delete x.content_html; // luôn sinh từ content, không lưu hai bản
  const b = pecah(x.content);
  x.table_of_contents = daftarIsi(b).filter((h) => h.level < 4);
  const kartu = b.filter((k) => k.t === 'game').map((k) => k.slug);
  x.game_ids = [...new Set([...kartu, ...(kartu.length ? [] : x.game_ids)])];
  x.word_count = hitungKata(teks(b)) + x.faq.reduce((n, f) => n + hitungKata(`${f.question} ${f.answer}`), 0);
  x.reading_time = Math.max(1, Math.round(x.word_count / 200));
  const now = new Date().toISOString();
  x.created_at ??= now; x.updated_at ??= x.created_at;
  return x;
}
export const semua = () => (existsSync(path.join(dir, 'posts')) ? readdirSync(path.join(dir, 'posts')).filter((f) => f.endsWith('.json')).map((f) => rapikan(JSON.parse(readFileSync(path.join(dir, 'posts', f), 'utf8')))) : []);
export const ambil = (id) => { if (!idOk(id)) throw new Error('id không hợp lệ'); const f = `posts/${id}.json`; return existsSync(path.join(dir, f)) ? rapikan(J(f)) : undefined; };
export function simpan(p, { sentuh = true } = {}) { const x = rapikan(p); if (sentuh) x.updated_at = new Date().toISOString(); tulis(`posts/${x.id}.json`, x); return x; }
export function hapus(id) { if (!ambil(id)) return false; unlinkSync(path.join(dir, `posts/${id}.json`)); return true; }

// Bài đang lên trang: Published, hoặc Scheduled đã tới giờ.
export const tayang = (p, kini = Date.now()) => (p.status === 'Published' || p.status === 'Scheduled') && Date.parse(p.published_at) <= kini;
// Bài nâng cấp bài hướng dẫn cũ thì giữ nguyên địa chỉ cũ, không tạo trang thứ hai cùng mục đích.
export const alamat = (p) => (p.replaces ? `/artikel/${p.replaces}/` : `/blog/${p.slug}/`);
