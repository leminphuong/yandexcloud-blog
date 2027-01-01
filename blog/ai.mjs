// Bộ tạo bài bằng Claude API. Khóa chỉ nằm ở phía máy chủ (biến ANTHROPIC_API_KEY hoặc đăng nhập "ant auth login"), không bao giờ gửi ra trình duyệt.
// Hàng đợi ghi xuống blog/.antrean/ sau mỗi bước nên tắt máy giữa chừng vẫn chạy tiếp được.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { JENIS } from './aturan.mjs';
import { cekTeks } from './cekteks.mjs';
import { akar, muatGame } from './data.mjs';
import { faktaGame, gaun } from './fakta.mjs';
import { dariTopik, sumberArtikel } from './impor.mjs';
import * as kho from './kho.mjs';
import { terbitkan } from './qc.mjs';

// Giá USD cho 1 triệu token: vào, ra, đọc cache, ghi cache. Xem lại ở trang giá của Anthropic khi đổi mô hình.
export const MODEL = {
  'claude-opus-5-6': { nama: 'Claude Opus 5.6', harga: [4, 20, 0.2, 5] },
  'claude-sonnet-5-6': { nama: 'Claude Sonnet 5.6', harga: [2, 10, 0.1, 2.5] },
  'claude-haiku-5-5': { nama: 'Claude Haiku 5.5', harga: [0.1, 0.5, 0.01, 0.125], tanpaCadangan: true },
};
let klien;
export const pasangKlien = (k) => { klien = k; }; // cho kiểm thử
async function ambilKlien() { if (!klien) { const { default: Anthropic } = await import('@anthropic-ai/sdk'); klien = new Anthropic({ maxRetries: 4 }); } return klien; }
export const biaya = (model, u = {}, diskon = 1) => { const [i, o, r, w] = MODEL[model].harga; return diskon * ((u.input_tokens ?? 0) * i + (u.output_tokens ?? 0) * o + (u.cache_read_input_tokens ?? 0) * r + (u.cache_creation_input_tokens ?? 0) * w) / 1e6; };

const str = { type: 'string' }, obj = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), arr = (items) => ({ type: 'array', items });
const FAQ = arr(obj({ question: str, answer: str }));
const SEO = { seo_title: str, seo_description: str, excerpt: str, focus_keyword: str, secondary_keywords: arr(str), tags: arr(str), slug: str };
export const SKEMA = {
  artikel: obj({ title: str, ...SEO, content: str, faq: FAQ }),
  seo: obj(SEO), faq: obj({ faq: FAQ }), bagian: obj({ content: str }),
  kerangka: obj({ title: str, outline: arr(obj({ heading: str, points: arr(str) })) }),
  ide: obj({ ideas: arr(obj({ title: str, angle: str, focus_keyword: str, game_ids: arr(str), missing: arr(str) })) }),
};
const aturan = () => `${readFileSync(path.join(akar, 'blog/HUONG-DAN-VIET.md'), 'utf8')}\n\nTrả lời theo JSON schema được yêu cầu. Trường "content" là phần thân bài (giữa hai dòng ===) theo cú pháp ở trên, không chứa front matter hay FAQ. Số từ tự viết tối thiểu theo loại bài: ${Object.entries(JENIS).map(([k, j]) => `${k} ${j.tulis}`).join(', ')}.`;

export class GagalAI extends Error { constructor(m, { usage, tetap = false } = {}) { super(m); this.usage = usage; this.tetap = tetap; } }
const params = (o, skema, messages) => ({ model: o.model, max_tokens: o.maks_token, system: [{ type: 'text', text: aturan(), cache_control: { type: 'ephemeral' } }], output_config: { effort: o.effort, format: { type: 'json_schema', schema: SKEMA[skema] } }, messages });
function baca(msg) {
  const usage = msg.usage;
  if (msg.stop_reason === 'refusal') throw new GagalAI('Mô hình từ chối viết nội dung này', { usage, tetap: true });
  if (msg.stop_reason !== 'end_turn') throw new GagalAI(`Câu trả lời bị dừng giữa chừng (${msg.stop_reason})`, { usage });
  const t = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try { return JSON.parse(t); } catch { throw new GagalAI('Câu trả lời không phải JSON hợp lệ', { usage }); }
}
const opsi = (o = {}) => { const d = kho.settings().ai ?? {}, r = { model: 'claude-opus-5-6', effort: 'medium', maks_token: 32000, coba_ulang: 3, paralel: 3, batas_biaya_usd: 20, ...d, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null)) }; if (!MODEL[r.model]) throw new Error(`Mô hình không có trong danh sách: ${r.model}`); return r; };
async function tanya(o, skema, messages) {
  const k = await ambilKlien(), p = params(o, skema, messages);
  // Dùng mô hình dự phòng phía máy chủ khi bộ lọc an toàn từ chối nhầm; Haiku không hỗ trợ.
  const s = MODEL[o.model].tanpaCadangan ? k.messages.stream(p) : k.beta.messages.stream({ ...p, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  return s.finalMessage();
}
const user = (x) => ({ role: 'user', content: x });
const permintaan = (t, o) => `Viết trọn bài này.\n${[o.bahasa && o.bahasa !== 'id' && `Ngôn ngữ bài viết: ${o.bahasa === 'ms' ? 'tiếng Melayu' : 'tiếng Anh'}.`, o.nada && `Giọng văn: ${o.nada}.`, o.panjang && `Độ dài mong muốn: khoảng ${o.panjang} từ.`, o.jumlah_faq && `Số câu FAQ: ${o.jumlah_faq}.`, o.kata_kunci && `Từ khóa chính: ${o.kata_kunci}.`, o.tautan === false && 'Không chèn liên kết nội bộ.', o.kerangka && `Theo dàn ý: ${JSON.stringify(o.kerangka)}`].filter(Boolean).join('\n')}\n<du_kien>\n${JSON.stringify(gaun(t))}\n</du_kien>`;
const cek = (t, p) => cekTeks(p, { type: t.type, kandidat: t.game_ids, fakta: JSON.stringify(gaun(t)) + (t.type === 'device' ? ' 2027' : ''), min: t.min_games });

// Viết một bài, tự sửa theo lỗi kiểm tra tối đa coba_ulang lần. catat(usage) được gọi sau mỗi lượt để tính tiền ngay cả khi lượt đó hỏng.
export async function artikel(t, o0, catat = () => {}) {
  const o = opsi(o0), messages = [user(permintaan(t, o))]; let p, loi = [], galat;
  for (let n = 0; n < o.coba_ulang; n++) {
    let msg; msg = await tanya(o, 'artikel', messages); catat(msg.usage);
    try { p = baca(msg); } catch (err) { if (err.tetap) throw err; galat = err; continue; }
    loi = cek(t, p); if (!loi.length) break;
    messages.push({ role: 'assistant', content: msg.content }, user(`Kiểm tra tự động báo lỗi:\n- ${loi.join('\n- ')}\nSửa các lỗi này và trả lại trọn bài theo đúng schema. Không thêm thông tin ngoài dữ kiện.`));
  }
  if (!p) throw galat;
  return { ...p, loi };
}
export function simpanArtikel(t, p, { ganti, ai } = {}) {
  const cu = kho.ambil(t.id);
  if (cu?.content && !ganti) throw new GagalAI('Bài đã có. Chọn "Tạo lại" nếu muốn thay.', { tetap: true });
  const { loi = [], ...isi } = p;
  const x = kho.rapikan({ ...(cu ?? dariTopik(t)), ...isi, status: loi.length ? 'Needs Review' : 'Draft', missing_info: loi, ai_model: ai });
  if (cu?.content && ['Published', 'Scheduled'].includes(cu.status)) { x.slug = cu.slug; x.published_at = cu.published_at; } // giữ nguyên địa chỉ của bài đang có
  const nama = x.game_ids.map((s) => muatGame().get(s)?.name).filter(Boolean);
  x.featured_image_alt ||= nama.length > 1 ? `Kolase sampul ${nama.slice(0, 4).join(', ')}` : `Gambar game ${nama[0] ?? ''}`.trim();
  x.sources = sumberArtikel(x, t);
  return kho.simpan(x);
}
const satu = async (skema, isi, o0) => { const o = opsi(o0), m = await tanya(o, skema, [user(isi)]); return { hasil: baca(m), usage: m.usage, biaya: biaya(o.model, m.usage) }; };
const gaunPos = (p) => JSON.stringify({ judul: p.title, loai: p.article_type, noi_dung: p.content, game: p.game_ids.map((s) => faktaGame(s, p.game_ids.length === 1)) });
export const buatSeo = (p, o) => satu('seo', `Viết lại bộ thông tin SEO cho bài dưới đây, đúng giới hạn ký tự.\n<bai>\n${gaunPos(p)}\n</bai>`, o);
export const buatFaq = (p, o) => satu('faq', `Viết ${o?.jumlah_faq || 5} câu hỏi thường gặp cho bài dưới đây. Chỉ trả lời điều có trong dữ kiện.\n<bai>\n${gaunPos(p)}\n</bai>`, o);
export const buatKerangka = (t, o) => satu('kerangka', `Lập dàn ý cho chủ đề này, chưa viết bài.\n<du_kien>\n${JSON.stringify(gaun(t))}\n</du_kien>`, o);
export const buatBagian = (p, judul, arahan, o) => satu('bagian', `Viết lại duy nhất mục "## ${judul}" của bài dưới đây, kể cả dòng tiêu đề "## ". Giữ nguyên các khối ::game nếu mục có. ${arahan ?? ''}\n<bai>\n${gaunPos(p)}\n</bai>`, o);
export function buatIde(o) {
  const G = [...muatGame().values()].filter((g) => !o.game_ids?.length || o.game_ids.includes(g.slug)).filter((g) => !o.genre || g.category === o.genre).slice(0, 250), ada = kho.daftar('topics').filter((t) => !o.category || t.category === o.category).map((t) => t.title);
  return satu('ide', `Đề xuất ${Math.min(30, o.jumlah || 10)} chủ đề bài Blog mới cho chuyên mục "${o.category}", loại bài "${o.type}"${o.kata_kunci ? `, quanh từ khóa "${o.kata_kunci}"` : ''}. Không trùng ý định tìm kiếm với chủ đề đã có. game_ids chỉ dùng slug trong danh sách. Nếu chủ đề cần thông tin chưa có, ghi vào "missing".\n<da_co>\n${ada.join('\n')}\n</da_co>\n<game>\n${G.map((g) => `${g.slug} | ${g.name} | ${g.category} | ${g.excerpt}`).join('\n')}\n</game>`, o);
}
export function simpanIde(ideas, { category, type }) {
  const T = kho.daftar('topics'), G = muatGame(), ada = new Set(T.map((t) => t.id)), baru = [];
  for (const x of ideas) {
    const dasar = `${category}-${x.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean).slice(0, 8).join('-')}`.slice(0, 80).replace(/-$/, '');
    const g = x.game_ids.filter((s) => G.has(s)), missing = [...x.missing]; if (g.length < Math.min(3, JENIS[type].kartu)) missing.push('Chưa đủ game phù hợp trong dữ liệu');
    if (ada.has(dasar)) continue; ada.add(dasar);
    baru.push({ id: dasar, category, type, title: x.title, angle: x.angle, focus: x.focus_keyword, game_ids: g, missing, min_games: 0, status: missing.length ? 'Needs Review' : 'Ready' });
  }
  kho.simpanDaftar('topics', [...T, ...baru]); return baru;
}

// ---- Hàng đợi ----
const DQ = () => path.join(kho.dir, '.antrean'), F = () => path.join(DQ(), 'antrean.json'), LOG = () => path.join(DQ(), 'nhat-ky.log');
const simpanQ = (q) => { mkdirSync(DQ(), { recursive: true }); writeFileSync(`${F()}.tmp`, JSON.stringify(q, null, 1)); renameSync(`${F()}.tmp`, F()); return q; };
export const antrean = () => (existsSync(F()) ? JSON.parse(readFileSync(F(), 'utf8')) : null);
const log = (x) => { mkdirSync(DQ(), { recursive: true }); appendFileSync(LOG(), `${new Date().toISOString()} ${x}\n`); };
export const nhatKy = (n = 100) => (existsSync(LOG()) ? readFileSync(LOG(), 'utf8').trim().split('\n').slice(-n) : []);
export function buatAntrean(ids, o = {}) {
  if (jalan) throw new Error('Đang có một đợt chạy. Dừng đợt đó trước.');
  const T = new Map(kho.daftar('topics').map((t) => [t.id, t])); opsi(o);
  const items = ids.map((id) => { const t = T.get(id), ada = kho.ambil(id)?.content; if (!t) return { id, status: 'loi', error: 'Không có chủ đề này' }; if (t.missing.length || t.status === 'Needs Review') return { id, status: 'bo-qua', error: `Chưa đủ dữ liệu: ${t.missing.join('; ')}` }; if (ada && !o.ganti) return { id, status: 'bo-qua', error: 'Bài đã có; không tạo lại' }; return { id, status: 'cho' }; });
  return simpanQ({ id: `q${Date.now()}`, opsi: o, dibuat: new Date().toISOString(), status: 'cho', items, usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, biaya: 0 });
}
let jalan = null, minta = false;
export const sedangJalan = () => !!jalan;
export const hentikan = () => { minta = true; };
const tambah = (q, o, u, diskon) => { for (const k in q.usage) q.usage[k] += u?.[k] ?? 0; q.biaya += biaya(o.model, u, diskon); simpanQ(q); };
const pesan = (err) => (err?.status ? `API ${err.status}: ${err.error?.error?.message ?? err.message}` : err.message);
export function jalankan({ ulangGagal = false } = {}) {
  if (jalan) return jalan;
  const q = antrean(); if (!q) throw new Error('Chưa có hàng đợi');
  const o = opsi(q.opsi), T = new Map(kho.daftar('topics').map((t) => [t.id, t])); minta = false;
  for (const x of q.items) if (x.status === 'dang-chay' || (ulangGagal && x.status === 'loi' && T.has(x.id))) { x.status = 'cho'; delete x.error; }
  q.status = 'dang-chay'; delete q.error; simpanQ(q);
  const selesai = (x, p) => { const s = simpanArtikel(T.get(x.id), p, { ganti: o.ganti, ai: o.model }); x.status = p.loi.length ? 'can-xem' : 'xong'; x.error = p.loi.join('; ') || undefined; if (o.terbit && !p.loi.length) { const r = terbitkan([s.id]); if (r.tolak[s.id]) { x.status = 'can-xem'; x.error = r.tolak[s.id].join('; '); } } log(`${x.id} ${x.status}`); simpanQ(q); };
  const gagal = (x, err) => { x.status = 'loi'; x.error = pesan(err); log(`${x.id} LỖI ${x.error}`); simpanQ(q); if ([401, 403].includes(err.status) || /authentication|api.?key|credit balance/i.test(err.message)) { minta = true; q.error = x.error; } };
  const langsung = async () => {
    await Promise.all(Array.from({ length: Math.min(8, Math.max(1, o.paralel)) }, async () => {
      for (;;) {
        if (minta) return; if (q.biaya >= o.batas_biaya_usd) { q.error = `Đã tới giới hạn chi phí ${o.batas_biaya_usd} USD`; return; }
        const x = q.items.find((y) => y.status === 'cho'); if (!x) return;
        x.status = 'dang-chay'; x.kali = (x.kali ?? 0) + 1; simpanQ(q);
        try { selesai(x, await artikel(T.get(x.id), o, (u) => tambah(q, o, u))); } catch (err) { gagal(x, err); }
      }
    }));
  };
  // Chế độ batch: giá một nửa, chờ tối đa 24 giờ, không tự sửa lỗi nên bài chưa đạt chuyển sang "cần xem".
  const batch = async () => {
    const k = await ambilKlien();
    if (!q.batch) { const l = q.items.filter((x) => x.status === 'cho'); if (!l.length) return; const b = await k.messages.batches.create({ requests: l.map((x) => ({ custom_id: `a${q.items.indexOf(x)}`, params: params(o, 'artikel', [user(permintaan(T.get(x.id), o))]) })) }); q.batch = b.id; for (const x of l) x.status = 'dang-chay'; simpanQ(q); log(`gửi batch ${b.id}: ${l.length} bài`); }
    for (;;) { const b = await k.messages.batches.retrieve(q.batch); if (b.processing_status === 'ended') break; if (minta) return; await new Promise((r) => setTimeout(r, o.jeda_batch ?? 30000)); }
    for await (const r of await k.messages.batches.results(q.batch)) { const x = q.items[+r.custom_id.slice(1)]; if (r.result.type !== 'succeeded') { gagal(x, new Error(`batch: ${r.result.type}`)); continue; } tambah(q, o, r.result.message.usage, 0.5); try { const p = baca(r.result.message); selesai(x, { ...p, loi: cek(T.get(x.id), p) }); } catch (err) { gagal(x, err); } }
    delete q.batch;
  };
  jalan = (o.batch ? batch() : langsung()).catch((err) => { q.error = pesan(err); log(`LỖI đợt: ${q.error}`); }).finally(() => { q.status = q.items.some((x) => ['cho', 'dang-chay'].includes(x.status)) ? 'tam-dung' : 'xong'; simpanQ(q); jalan = null; }).then(() => q);
  return jalan;
}
if (process.argv[1]?.endsWith('ai.mjs')) {
  const a = process.argv.slice(2), v = (k) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; };
  if (a[0] === 'viet') buatAntrean(v('--id') ? v('--id').split(',') : kho.daftar('topics').filter((t) => t.status === 'Ready' && !kho.ambil(t.id)?.content && (!v('--loai') || t.type === v('--loai'))).slice(0, +(v('--so') ?? 5)).map((t) => t.id), { model: v('--model'), batch: a.includes('--batch'), ganti: a.includes('--ganti') });
  else if (a[0] !== 'tiep') { console.log('node blog/ai.mjs viet [--so 5] [--loai best] [--id a,b] [--model claude-sonnet-5-6] [--batch] [--ganti]\nnode blog/ai.mjs tiep'); process.exit(); }
  const q = await jalankan({ ulangGagal: a[0] === 'tiep' }); for (const x of q.items) console.log(x.status, x.id, x.error ?? ''); console.log(`${q.biaya.toFixed(3)} USD`, q.error ?? '');
  if (q.error) process.exitCode = 1;
}
