// Nhập bài từ file .md (định dạng trong HUONG-DAN-VIET.md): node blog/impor.mjs <thư mục> [--ganti]
// Bài đã có thì bỏ qua, trừ khi thêm --ganti. Chủ đề chưa đủ dữ liệu được tạo thành bài "Needs Review" kèm danh sách thiếu.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { cekTeks, dariFile } from './cekteks.mjs';
import { baca, muatGame } from './data.mjs';
import { gaun } from './fakta.mjs';
import { pecah } from './md.mjs';
import * as kho from './kho.mjs';

export function sumberArtikel(p, t) { // nguồn: trang chính thức và bài Threads của game có trong bài
  const G = muatGame(), T = baca('blog/data/threads.json'), r = [];
  const kartu = p.game_ids?.length ? p.game_ids : pecah(p.content).filter((b) => b.t === 'game').map((b) => b.slug);
  for (const s of kartu.length ? kartu : t?.game_ids ?? []) {
    const g = G.get(s); if (!g) continue;
    const u = g.play ?? g.info; if (u) r.push({ title: `Halaman resmi ${g.name}`, url: u, type: 'official', verified_at: g.addedAt?.slice(0, 10) ?? null });
    const th = T.game[s]?.url ?? g.sumber; if (th && /threads\.(com|net)/.test(th)) r.push({ title: `Unggahan Threads tentang ${g.name}`, url: th, type: 'threads', verified_at: null, collected_at: T.collected_at });
  }
  return r.filter((x, i, a) => a.findIndex((y) => y.url === x.url) === i);
}
export function dariTopik(t, isi = {}) {
  const satu = t.type === 'guide' && t.game_ids.length === 1;
  return { id: t.id, language: 'id', category: t.category, article_type: t.type, title: t.title, slug: '', game_ids: t.game_ids, ...(satu && { replaces: `cara-main-${t.game_ids[0]}` }), ...isi };
}
if (process.argv[1]?.endsWith('impor.mjs')) {
  const d = path.resolve(process.argv[2] ?? '.'), ganti = process.argv.includes('--ganti');
  const files = new Map(readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), f]));
  const n = { masuk: 0, lewati: 0, tinjau: 0 };
  const T = kho.daftar('topics'); let ubah = false;
  for (const t of T) {
    const cu = kho.ambil(t.id);
    if (cu?.content && !ganti) { n.lewati++; continue; }
    const f = files.get(t.id);
    if (!f) {
      const th = path.join(d, `${t.id}.thieu.txt`), kurang = [...t.missing, ...(existsSync(th) ? readFileSync(th, 'utf8').split('\n').map((x) => x.replace(/^[-*\d. ]+/, '').trim()).filter(Boolean) : [])];
      if (!cu) kho.simpan({ ...dariTopik(t), status: 'Needs Review', missing_info: kurang.length ? kurang : ['Isi artikel belum ditulis'], focus_keyword: t.focus });
      if (kurang.length && !t.missing.length) { t.missing = kurang; t.status = 'Needs Review'; ubah = true; }
      n.tinjau++; continue;
    }
    const p = dariFile(readFileSync(path.join(d, f), 'utf8'));
    const loi = cekTeks(p, { type: t.type, kandidat: t.game_ids, fakta: JSON.stringify(gaun(t)) + (t.type === 'device' ? ' 1 Januari 2027' : ''), min: t.min_games });
    const x = dariTopik(t, { ...p, created_at: cu?.created_at ?? null, status: loi.length ? 'Needs Review' : 'Draft', missing_info: loi });
    const g = kho.rapikan(x), nama = g.game_ids.map((s) => muatGame().get(s)?.name).filter(Boolean);
    x.featured_image_alt = nama.length > 1 ? `Kolase sampul ${nama.slice(0, 4).join(', ')}` : `Gambar game ${nama[0] ?? ''}`.trim();
    x.sources = sumberArtikel(g, t);
    kho.simpan(x); n.masuk++; if (loi.length) n.tinjau++;
  }
  if (ubah) kho.simpanDaftar('topics', T);
  console.log(`Nhập ${n.masuk} bài, giữ nguyên ${n.lewati}, cần xem lại ${n.tinjau}.`);
}
