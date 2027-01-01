// npm test. Mọi kiểm thử ghi vào thư mục tạm, không đụng dữ liệu thật và không gọi mạng.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const asli = path.resolve(import.meta.dirname, '..'), tmp = mkdtempSync(path.join(os.tmpdir(), 'blog-tes-'));
process.env.BLOG_DIR = tmp;
cpSync(path.join(asli, 'data'), path.join(tmp, 'data'), { recursive: true }); cpSync(path.join(asli, 'settings.json'), path.join(tmp, 'settings.json')); mkdirSync(path.join(tmp, 'posts'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const kho = await import('../kho.mjs'), md = await import('../md.mjs'), qc = await import('../qc.mjs'), ai = await import('../ai.mjs'), { ekspor, imporJson } = await import('../ekspor.mjs'), { buatServer } = await import('../admin.mjs'), oto = await import('../otomatis.mjs'), { muatGame } = await import('../data.mjs');
// Một bài thật đã đạt kiểm tra làm mẫu.
const { readFileSync } = await import('node:fs');
const nyata = readdirSync(path.join(asli, 'posts')).map((f) => JSON.parse(readFileSync(path.join(asli, 'posts', f), 'utf8'))).filter((p) => p.content && p.status !== 'Needs Review' && !p.replaces);
const contoh = structuredClone(nyata.find((p) => p.category === 'best-games')), lain = structuredClone(nyata.find((p) => p.category === 'tips-and-tricks'));
for (const p of [contoh, lain]) Object.assign(p, { status: 'Draft', published_at: null });

test('Markdown: thẻ game, bảng, mục lục và chặn mã độc', () => {
  const g = { slug: 'a', name: 'A & B', category: 'X', embed: true }, h = md.html('Mở.\n\n## Satu\n\n## Satu\n\n::game a\nCatatan.\nSorotan: x; y\n::\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n[x](javascript:alert(1)) <script>alert(1)</script>\n\n::html\n<p onclick="x()">ok</p><script>1</script><a href="javascript:1">z</a>\n::', { game: (s) => (s === 'a' ? g : undefined), kartu: (x, b) => `[${x.name}|${b.sorotan.length}]` });
  assert.match(h, /id="satu"/); assert.match(h, /id="satu-2"/); assert.match(h, /\[A & B\|2\]/); assert.match(h, /<td>1<\/td>/);
  assert.doesNotMatch(h, /<script|onclick|href="javascript/);
});
test('Kho: trường suy ra, trạng thái và mã không hợp lệ', () => {
  const p = kho.simpan(contoh); assert.ok(p.word_count > 1000 && p.reading_time > 4 && p.table_of_contents.length > 2 && p.game_ids.length);
  assert.throws(() => kho.simpan({ ...contoh, id: '../x' })); assert.throws(() => kho.simpan({ ...contoh, status: 'Live' })); assert.throws(() => kho.ambil('../settings'));
});
test('Chỉ bài đã đăng và bài hẹn giờ tới hạn mới hiện', () => {
  const j = (s, d) => kho.tayang({ status: s, published_at: d });
  assert.ok(j('Published', '2020-01-01')); assert.ok(j('Scheduled', '2020-01-01')); assert.ok(!j('Scheduled', '2999-01-01')); assert.ok(!j('Draft', '2020-01-01')); assert.ok(!j('Archived', '2020-01-01')); assert.ok(!j('Published', null));
});
test('Kiểm tra chất lượng chặn bài trùng, link hỏng, game lạ, số bịa', () => {
  kho.simpan(contoh); kho.simpan(lain);
  assert.deepEqual(qc.terbitkan([contoh.id]).ok, [contoh.id]);
  kho.simpan({ ...contoh, id: 'tiruan', status: 'Draft' });
  const e = qc.periksa().posts.tiruan.error.join('\n'); for (const x of ['Trùng tiêu đề', 'Trùng slug', 'Trùng SEO title', 'Trùng meta', 'Trùng từ khóa', 'Nội dung giống']) assert.match(e, new RegExp(x));
  kho.simpan({ ...lain, content: `${lain.content}\n\nAda 98765 pemain di [x](/game/tidak-ada/).\n\n::game tidak-ada\nx\n::` });
  const r = qc.terbitkan([lain.id]); assert.deepEqual(r.ok, []); assert.match(r.tolak[lain.id].join(), /98765/); assert.match(r.tolak[lain.id].join(), /Game không có trong dữ liệu/); assert.equal(kho.ambil(lain.id).status, 'Needs Review');
  kho.hapus('tiruan'); kho.simpan(lain);
});
test('Xuất rồi nhập lại giữ nguyên bài; bài nhập không tự đăng', () => {
  const x = ekspor(); assert.equal(Object.keys(x).length, 7); assert.ok(x['blog-posts'].every((p) => 'content_html' in p)); assert.ok(x['blog-internal-links'].some((l) => l.type === 'game-article'));
  const d = structuredClone(x['blog-posts']); kho.hapus(contoh.id); kho.hapus(lain.id);
  assert.equal(imporJson(d).masuk, d.length); assert.equal(kho.ambil(contoh.id).content, contoh.content); assert.equal(kho.ambil(contoh.id).status, 'Draft');
  assert.equal(imporJson(d).lewati, d.length); assert.throws(() => imporJson({}));
});
// Claude giả: trả lời lần lượt theo danh sách
const tiruan = (jawab) => { const minta = [], buat = (p) => { minta.push(structuredClone(p)); const j = jawab.shift(); return { finalMessage: async () => { if (j instanceof Error) throw j; return { stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 2000 }, ...(j.stop_reason ? j : { content: [{ type: 'text', text: JSON.stringify(j) }] }) }; } }; }; return { minta, beta: { messages: { stream: buat } }, messages: { stream: buat } }; };
const isi = (p) => Object.fromEntries(['title', 'seo_title', 'seo_description', 'excerpt', 'focus_keyword', 'secondary_keywords', 'tags', 'slug', 'content', 'faq'].map((k) => [k, p[k]]));
test('AI: tự sửa theo lỗi, tính chi phí, không tạo lại bài đã có', async () => {
  kho.hapus(contoh.id); const k = tiruan([{ ...isi(contoh), seo_title: 'pendek' }, isi(contoh)]); ai.pasangKlien(k);
  ai.buatAntrean([contoh.id]); let q = await ai.jalankan();
  assert.equal(q.items[0].status, 'xong'); assert.equal(k.minta.length, 2); assert.match(k.minta[1].messages.at(-1).content, /seo_title/); assert.equal(k.minta[0].fallbacks, 'default'); assert.equal(q.usage.output_tokens, 4000); assert.ok(Math.abs(q.biaya - 0.088) < 1e-9); assert.equal(kho.ambil(contoh.id).status, 'Draft');
  q = ai.buatAntrean([contoh.id]); assert.equal(q.items[0].status, 'bo-qua');
  const kurang = kho.daftar('topics').find((t) => t.missing.length); assert.equal(ai.buatAntrean([kurang.id]).items[0].status, 'bo-qua');
});
test('AI: lỗi được ghi lại, chạy tiếp thì hoàn tất; từ chối không thử lại', async () => {
  kho.hapus(contoh.id); kho.hapus(lain.id); ai.pasangKlien(tiruan([Object.assign(new Error('quá tải'), { status: 529 }), isi(lain)]));
  ai.buatAntrean([contoh.id, lain.id], { paralel: 1 }); let q = await ai.jalankan(); assert.deepEqual(q.items.map((x) => x.status), ['loi', 'xong']); assert.match(q.items[0].error, /529/);
  ai.pasangKlien(tiruan([isi(contoh)])); q = await ai.jalankan({ ulangGagal: true }); assert.deepEqual(q.items.map((x) => x.status), ['xong', 'xong']);
  kho.hapus(contoh.id); const k = tiruan([{ stop_reason: 'refusal', content: [] }]); ai.pasangKlien(k); ai.buatAntrean([contoh.id]); q = await ai.jalankan(); assert.equal(q.items[0].status, 'loi'); assert.equal(k.minta.length, 1);
  kho.simpan(contoh);
});
test('AI: dừng khi sai khóa hoặc chạm giới hạn chi phí; batch tính nửa giá', async () => {
  kho.hapus(contoh.id); kho.hapus(lain.id); ai.pasangKlien(tiruan([Object.assign(new Error('invalid x-api-key'), { status: 401 })])); ai.buatAntrean([contoh.id, lain.id], { paralel: 1 }); let q = await ai.jalankan(); assert.deepEqual(q.items.map((x) => x.status), ['loi', 'cho']); assert.equal(q.status, 'tam-dung');
  ai.pasangKlien(tiruan([isi(contoh)])); ai.buatAntrean([contoh.id, lain.id], { paralel: 1, batas_biaya_usd: 0.01 }); q = await ai.jalankan(); assert.match(q.error, /giới hạn/); assert.equal(q.items[1].status, 'cho');
  kho.hapus(contoh.id); let req; ai.pasangKlien({ messages: { batches: { create: async (x) => { req = x; return { id: 'b1' }; }, retrieve: async () => ({ processing_status: 'ended' }), results: async function* () { yield { custom_id: 'a1', result: { type: 'succeeded', message: { stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 1e6 }, content: [{ type: 'text', text: JSON.stringify(isi(lain)) }] } } }; yield { custom_id: 'a0', result: { type: 'expired' } }; } } } });
  ai.buatAntrean([contoh.id, lain.id], { batch: true }); q = await ai.jalankan(); assert.deepEqual(q.items.map((x) => x.status), ['loi', 'xong']); assert.equal(q.biaya, 10); assert.ok(!('fallbacks' in req.requests[0].params)); kho.simpan(contoh);
});
test('API quản trị: chặn nguồn lạ, sửa bài không vượt qua bước kiểm tra', async () => {
  const sv = buatServer(); await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const u = `http://127.0.0.1:${sv.address().port}`, kode = (await (await fetch(u)).text()).match(/name="kode" content="(\w+)"/)[1];
  const api = async (m, p, b, h = {}) => { const r = await fetch(`${u}/api/${p}`, { method: m, headers: { 'x-kode': kode, ...h }, body: b && JSON.stringify(b) }); return [r.status, await r.json()]; };
  try {
    assert.equal((await fetch(`${u}/api/awal`)).status, 403); assert.equal((await api('GET', 'awal', undefined, { origin: 'https://evil.example' }))[0], 403);
    const [, d] = await api('GET', 'awal'); assert.ok(d.posts.length >= 2 && d.games.length > 800 && !JSON.stringify(d).includes('sk-ant'));
    let [s, r] = await api('POST', 'bai', { ...contoh, status: 'Published', published_at: '2020-01-01' }); assert.equal(s, 200); assert.equal(r.post.status, 'Draft');
    [, r] = await api('POST', 'hang-loat', { aksi: 'terbit', ids: [contoh.id], at: '2999-01-01' }); assert.equal(kho.ambil(contoh.id).status, 'Scheduled');
    assert.equal((await api('POST', 'hang-loat', { aksi: 'status', ids: [contoh.id], value: 'Published' }))[0], 400); assert.equal((await api('POST', 'hang-loat', { aksi: 'constructor', ids: ['x'] }))[0], 400);
    [s, r] = await api('POST', 'xem', { content: '## Halo\n\nisi' }); assert.match(r.html, /<h2 id="halo">/);
    assert.equal((await api('POST', 'anh', { data: Buffer.from('<svg>').toString('base64'), nama: 'x' }))[0], 400);
    assert.equal((await api('PUT', 'daftar', { nama: 'categories', data: [] }))[0], 400);
    [s, r] = await api('POST', 'bai', { title: 'Baru sekali', category: 'news', article_type: 'news', content: 'x' }); assert.equal(r.post.id, 'news-baru-sekali'); [, r] = await api('POST', 'hang-loat', { aksi: 'hapus', ids: [r.post.id] }); assert.equal(r.ok.length, 1);
  } finally { sv.close(); }
});
test('Việc định kỳ: chạy được, chỉ ghi đề xuất, không tự đăng', async () => {
  const truoc = kho.semua().filter((p) => p.status === 'Published').length;
  for (const n of Object.keys(oto.tugas).filter((x) => !['tulis_dengan_ai'].includes(x))) { const r = await oto.jalankanTugas(n, { ambil: async () => ({ status: 404, text: async () => '<rss><item><title>A</title><link>https://a.example/1</link></item></rss>' }) }); assert.ok(r.ok, `${n}: ${r.result}`); }
  assert.equal(kho.semua().filter((p) => p.status === 'Published').length, truoc); assert.ok(kho.daftar('proposals').some((x) => x.action === 'broken-url'));
  const r = await oto.cekUrl(['https://a/', 'https://b/'], { ambil: async (u) => { if (u.includes('b')) throw new Error(); return { status: 200 }; } }); assert.deepEqual(r, { 'https://a/': 200, 'https://b/': 0 });
});
test('Dữ liệu thật, mỗi chủ đề một bài, game đều tồn tại', () => {
  const T = JSON.parse(readFileSync(path.join(asli, 'data/topics.json'), 'utf8')), G = muatGame(); assert.ok(T.length >= 500); assert.equal(new Set(T.map((t) => t.id)).size, T.length);
  for (const t of T) { for (const s of t.game_ids) assert.ok(G.has(s), s); }
  for (const t of T) assert.ok(existsSync(path.join(asli, 'posts', `${t.id}.json`)), t.id);
});
