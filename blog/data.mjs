// Gộp mọi nguồn game của trang Indonesia thành một danh sách, giống build.mjs: nguồn trước thắng, lengkap-id chỉ điền chỗ trống.
// Bộ tạo chủ đề, trang quản trị, kiểm tra chất lượng và tác vụ định kỳ đều đọc game từ đây.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sites from '../config.mjs';

export const akar = path.resolve(import.meta.dirname, '..');
export const baca = (f, kosong) => (kosong !== undefined && !existsSync(path.resolve(akar, f)) ? kosong : JSON.parse(readFileSync(path.resolve(akar, f), 'utf8')));
export const sumberDir = () => [process.env.NGUON, 'nguon', '../lapakgim/lapakgim'].filter(Boolean).map((d) => path.resolve(akar, d)).find((d) => existsSync(path.join(d, 'data/content.json')));

export function muatGame() {
  const dir = sumberDir();
  if (!dir) throw new Error('Không thấy dữ liệu lapakgim. Đặt biến NGUON, xem README.md.');
  const cfg = sites.id, peta = new Map();
  const tambah = (l) => { for (const g of l) if (!peta.has(g.slug)) peta.set(g.slug, { ...g }); };
  tambah(baca(path.join(dir, 'data/own.json')));
  tambah(baca(path.join(dir, 'data/content.json')).games);
  tambah(baca('them/games.json').id);
  for (const f of cfg.poster.tambahan) tambah(baca(f));
  for (const [s, x] of Object.entries(cfg.ganti)) if (peta.has(s)) Object.assign(peta.get(s), x);
  for (const [s, x] of Object.entries(baca(cfg.poster.lengkap))) { const g = peta.get(s); if (g) for (const k in x) if (!g[k]?.length) g[k] = x[k]; }
  for (const g of peta.values()) if (/belum dikenal/i.test(g.developer ?? '')) delete g.developer;
  return peta;
}
