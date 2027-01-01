// Xuất 7 file JSON vào blog/ekspor/ (không commit): node blog/ekspor.mjs [thư mục]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { muatGame } from './data.mjs';
import * as kho from './kho.mjs';
import { e, html, slugify } from './md.mjs';
import { periksa } from './qc.mjs';

// HTML độc lập với trang: thẻ game rút gọn, dùng được khi chuyển sang hệ thống khác.
const G0 = () => muatGame();
export const isiHtml = (p, G = G0()) => html(p.content, { game: (s) => G.get(s), kartu: (g, b) => `<section class="game-card" data-game="${g.slug}"><h3><a href="/game/${g.slug}/">${e(g.name)}</a></h3>${b.isi.map((x) => `<p>${e(x)}</p>`).join('')}${b.sorotan.length ? `<ul>${b.sorotan.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}</section>` });
export function ekspor() {
  const posts = kho.semua(), T = kho.daftar('topics'), G = G0(), byId = new Map(posts.map((p) => [p.id, p])), link = [], tags = new Map();
  for (const p of posts) {
    const dari = kho.alamat(p); if (!p.content) continue;
    for (const s of p.game_ids) link.push({ from: dari, to: `/game/${s}/`, type: 'article-game' }, { from: `/game/${s}/`, to: dari, type: 'game-article' });
    link.push({ from: dari, to: `/blog/${p.category}/`, type: 'article-category' });
    for (const [, x, u] of p.content.matchAll(/\[([^\]]+)\]\((\/[^)]*)\)/g)) link.push({ from: dari, to: u, type: 'inline', anchor: x });
    for (const t of p.tags) { const s = slugify(t), x = tags.get(s) ?? { slug: s, name: t, count: 0 }; x.count++; tags.set(s, x); }
  }
  return {
    'blog-categories': kho.kategori().map((c) => ({ ...c, url: `/blog/${c.slug}/`, count: posts.filter((p) => p.category === c.slug && p.content).length })),
    'blog-topics': T.map((t) => ({ ...t, post_status: byId.get(t.id)?.status ?? null })),
    'blog-posts': posts.map((p) => ({ ...p, content_html: p.content ? isiHtml(p, G) : '', canonical_url: p.canonical_url || kho.alamat({ ...p, slug: p.slug || p.id }) })),
    'blog-tags': [...tags.values()].sort((a, b) => b.count - a.count),
    'blog-internal-links': link,
    'blog-content-calendar': kho.daftar('calendar'),
    'blog-quality-report': periksa(posts),
  };
}
// Nhập lại từ blog-posts.json (mảng bài). Bài đã có chỉ bị thay khi ganti = true. Bài nhập vào không tự lên trang: cần bấm đăng để qua kiểm tra.
export function imporJson(data, { ganti = false } = {}) {
  const l = Array.isArray(data) ? data : data?.posts; if (!Array.isArray(l)) throw new Error('Cần một mảng bài viết');
  const r = { masuk: 0, lewati: 0, galat: [] };
  for (const p of l) { try { const cu = kho.ambil(p.id); if (cu && !ganti) { r.lewati++; continue; } const tayang = ['Published', 'Scheduled'].includes(p.status) && !(cu && cu.status === p.status && cu.content === p.content); if (!p.canonical_url?.startsWith('https:')) p.canonical_url = ''; kho.simpan({ ...p, ...(tayang && { status: 'Draft', published_at: null }) }); r.masuk++; } catch (err) { r.galat.push(`${p?.id}: ${err.message}`); } }
  return r;
}
if (process.argv[1]?.endsWith('ekspor.mjs')) { const d = path.resolve(process.argv[2] ?? path.join(kho.dir, 'ekspor')); mkdirSync(d, { recursive: true }); for (const [n, x] of Object.entries(ekspor())) { writeFileSync(path.join(d, `${n}.json`), `${JSON.stringify(x, null, 1)}\n`); console.log(n, Array.isArray(x) ? x.length : x.summary); } }
