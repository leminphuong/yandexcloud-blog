// Kiểm tra một bài theo aturan.mjs. Trả về danh sách lỗi (chuỗi). fakta: toàn bộ dữ kiện dạng chữ để soát con số.
import { JENIS, TERLARANG, angka } from './aturan.mjs';
import { hitungKata, pecah, teks } from './md.mjs';
export function cekTeks(p, { type, kandidat, fakta = '', min = 0 }) {
  const r = [], J = JENIS[type], L = (c, w) => { if (c) r.push(w); }, n = (s) => [...(s ?? '')].length;
  const b = pecah(p.content ?? ''), t = teks(b), kartu = b.filter((x) => x.t === 'game');
  L(n(p.title) < 30 || n(p.title) > 78, `title ${n(p.title)} ký tự, cần 35-75`);
  L(n(p.seo_title) < 50 || n(p.seo_title) > 60, `seo_title ${n(p.seo_title)} ký tự, cần 50-60`);
  L(n(p.seo_description) < 140 || n(p.seo_description) > 160, `seo_description ${n(p.seo_description)} ký tự, cần 140-160`);
  L(n(p.excerpt) < 80 || n(p.excerpt) > 210 || p.excerpt === p.seo_description, `excerpt ${n(p.excerpt)} ký tự, cần 90-200 và khác seo_description`);
  L(!/^[a-z0-9]+(-[a-z0-9]+){2,7}$/.test(p.slug ?? '') || /20\d\d/.test(p.slug), `slug "${p.slug}" cần 3-7 từ, không năm`);
  const fk = (p.focus_keyword ?? '').toLowerCase(), awal = b.filter((x) => x.t === 'p').slice(0, 3).map((x) => x.x).join(' ').toLowerCase();
  L(!fk || !`${p.title} ${p.seo_title}`.toLowerCase().includes(fk), 'focus_keyword chưa có trong title/seo_title'); L(fk && !awal.includes(fk), 'focus_keyword chưa có trong 3 đoạn đầu');
  L((p.secondary_keywords?.length ?? 0) < 3, 'cần 3-6 secondary_keywords'); L((p.tags?.length ?? 0) < 2 || p.tags.length > 6, 'cần 2-5 tags');
  for (const x of b.filter((x) => x.t === 'galat')) r.push(x.x);
  const w = hitungKata(t); L(w < J.tulis, `mới ${w} từ tự viết, cần ít nhất ${J.tulis}`); L(w > J.kata[1], `${w} từ, dài quá ${J.kata[1]}`);
  L(b.filter((x) => x.t === 'h' && x.n === 2).length < (type === 'news' ? 2 : 3), 'quá ít mục ##');
  L(b[0]?.t !== 'p', 'phải mở bài bằng đoạn văn');
  const butuh = Math.max(Math.min(J.kartu, kandidat?.length ?? 99), min); L(kartu.length < butuh, `mới ${kartu.length} thẻ game, cần ${butuh}`);
  const s = kartu.map((x) => x.slug); L(new Set(s).size !== s.length, 'thẻ game lặp');
  for (const x of kartu) { L(kandidat && !kandidat.includes(x.slug), `game ngoài gói: ${x.slug}`); const k = hitungKata(x.isi.join(' ')); L(k < (type === 'news' ? 20 : 30), `thẻ ${x.slug} mới ${k} từ`); L(x.sorotan.length < 2, `thẻ ${x.slug} thiếu Sorotan (2-4 điểm)`); }
  const Fq = p.faq ?? [], [fa, fz] = type === 'news' ? [3, 5] : [4, 8]; L(Fq.length < fa || Fq.length > fz || Fq.some((x) => !x.question?.trim() || hitungKata(x.answer) < 8), `FAQ ${Fq.length} câu, cần ${fa}-${fz}, trả lời từ 8 từ`);
  const semua = [p.title, p.seo_title, p.seo_description, p.excerpt, t, ...Fq.flatMap((x) => [x.question, x.answer])].join('\n');
  const tanpaNama = semua.replace(/[\u4e00-\u9fff]+/g, (x) => (fakta.includes(x) ? '' : x)); // tên game chữ Hán có trong dữ kiện thì được phép
  for (const [re, w2] of TERLARANG) { const m = tanpaNama.match(re); if (m) r.push(`${w2}: "${m[0]}"`); }
  L((p.content.match(/\*\*[^*]+\*\*/g) ?? []).length > 4, 'quá nhiều chữ đậm');
  const ada = new Set(angka(fakta)); const asing = [...new Set(angka(semua))].filter((x) => !ada.has(x)); L(fakta && asing.length, `số không có trong dữ kiện: ${asing.slice(0, 8).join(', ')}`);
  for (const [, u] of (p.content ?? '').matchAll(/\]\((\/[^)]*)\)/g)) { const g = u.match(/^\/game\/([a-z0-9-]+)\/$/); L(!/^\/(game|category|artikel|blog)\/[a-z0-9-]+\/([a-z0-9-]+\/)?$/.test(u) || (g && kandidat && !kandidat.includes(g[1])), `liên kết sai: ${u}`); }
  return r;
}
export function dariFile(txt) { // file của người viết -> trường của bài
  const [kepala, isi = ''] = txt.replace(/\r/g, '').split(/^===$/m).length > 1 ? [txt.replace(/\r/g, '').split(/^===$/m)[0], txt.replace(/\r/g, '').split(/^===$/m).slice(1).join('===')] : [txt];
  const m = Object.fromEntries(kepala.split('\n').map((l) => l.match(/^([a-z_]+):\s*(.*)$/)).filter(Boolean).map(([, k, v]) => [k, v.trim()]));
  const [content, f = ''] = isi.split(/^===FAQ===$/m);
  const faq = []; for (const l of f.split('\n')) { const q = l.match(/^Q:\s*(.+)/), a = l.match(/^A:\s*(.+)/); if (q) faq.push({ question: q[1].trim(), answer: '' }); else if (a && faq.length) faq.at(-1).answer = a[1].trim(); else if (l.trim() && faq.length) faq.at(-1).answer += ` ${l.trim()}`; }
  const ds = (s) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  return { title: m.title, seo_title: m.seo_title, seo_description: m.seo_description, excerpt: m.excerpt, slug: m.slug, focus_keyword: m.focus_keyword, secondary_keywords: ds(m.secondary_keywords), tags: ds(m.tags).map((x) => x.toLowerCase()), content: content.trim(), faq };
}
