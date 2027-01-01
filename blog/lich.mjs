// Lịch đăng: node blog/lich.mjs [--so 10] [--mulai 2027-01-04]   chỉ lập blog/data/calendar.json
//            thêm --pasang để hẹn giờ đúng theo lịch (bài không đạt kiểm tra sẽ bị bỏ lại).
import * as kho from './kho.mjs';
import { terbitkan } from './qc.mjs';
export function lapLich({ so = 10, mulai }) {
  const T = kho.semua().filter((p) => p.status === 'Draft' && p.content), C = Object.groupBy(T, (p) => p.category);
  // Tin tức và bài Threads mất giá trị theo thời gian nên đi trước; các chuyên mục còn lại xen kẽ theo tỉ lệ.
  const urut = Object.entries(C).flatMap(([c, l]) => l.sort((a, b) => a.id.localeCompare(b.id)).map((p, i) => ({ p, k: ((i + 0.5) / l.length) * (c === 'news' ? 0.15 : c === 'viral-on-threads' ? 0.5 : 1) }))).sort((a, b) => a.k - b.k);
  const d0 = Date.parse(`${mulai ?? new Date(Date.now() + 864e5).toISOString().slice(0, 10)}T01:00:00Z`);
  return urut.map(({ p }, i) => ({ date: new Date(d0 + Math.floor(i / so) * 864e5 + (i % so) * Math.floor((12 * 36e5) / so)).toISOString(), post_id: p.id, title: p.title, category: p.category, type: p.article_type }));
}
if (process.argv[1]?.endsWith('lich.mjs')) {
  const v = (k) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1]; }, l = lapLich({ so: +(v('--so') ?? 10), mulai: v('--mulai') });
  kho.simpanDaftar('calendar', l); console.log(`${l.length} bài, từ ${l[0]?.date.slice(0, 10)} đến ${l.at(-1)?.date.slice(0, 10)}`);
  if (process.argv.includes('--pasang')) { const t = new Date(); let ok = 0; for (const x of l) { const r = terbitkan([x.post_id], { at: x.date }); if (r.ok.length) ok++; else console.log('bỏ lại', x.post_id, r.tolak[x.post_id]); } console.log(`Đã hẹn giờ ${ok} bài (${Math.round((Date.now() - t) / 1000)} giây).`); }
}
