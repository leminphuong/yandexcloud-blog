// Bộ tải lên với một Object Storage giả: node --test blog/tes/tai-len.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const kho = new Map(), log = []; let loi = [], nhay = '&#34;';
const md5 = (b) => createHash('md5').update(b).digest('hex');
const sv = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), key = decodeURIComponent(u.pathname.split('/').slice(2).join('/')), body = Buffer.concat(await q.toArray());
  log.push(`${q.method} ${key}`);
  if (loi.length) { r.writeHead(loi.shift()); return r.end('<Error><Code>Loi</Code></Error>'); }
  if (q.method === 'PUT') { assert.equal(q.headers['content-md5'], createHash('md5').update(body).digest('base64')); kho.set(key, { body, cc: q.headers['cache-control'], ct: q.headers['content-type'] }); return r.end(); }
  if (q.method === 'DELETE') { kho.delete(key); r.writeHead(204); return r.end(); }
  if (key) { r.writeHead(kho.has(key) ? 200 : 404); return r.end(kho.get(key)?.body); }
  const k = [...kho.keys()].sort(), i = +(u.searchParams.get('continuation-token') ?? 0), n = 2; // hai file mỗi lượt để thử chia trang
  r.end(`<ListBucketResult><IsTruncated>${i + n < k.length}</IsTruncated>${i + n < k.length ? `<NextContinuationToken>${i + n}</NextContinuationToken>` : ''}${k.slice(i, i + n).map((x) => `<Contents><Key>${x.replaceAll('&', '&amp;')}</Key><ETag>${nhay}${md5(kho.get(x).body)}${nhay}</ETag></Contents>`).join('')}</ListBucketResult>`);
});
await new Promise((ok) => sv.listen(0, '127.0.0.1', ok));
process.env.S3_URL = `http://127.0.0.1:${sv.address().port}`; process.env.YC_IAM_TOKEN = 'x';
const { cache, taiLen } = await import('../../tai-len.mjs');
const goc = mkdtempSync(path.join(tmpdir(), 'tai-len-')), ghi = (f, s) => { mkdirSync(path.dirname(path.join(goc, f)), { recursive: true }); writeFileSync(path.join(goc, f), s); };
after(() => { sv.close(); rmSync(goc, { recursive: true }); });
const chay = async (o) => { log.length = 0; const r = await taiLen({ bucket: 'b', goc, ...o }); return { ...r, put: log.filter((x) => x.startsWith('PUT')).map((x) => x.slice(4)) }; };

test('Luật cache: có mã 1 năm, HTML 10 phút', () => {
  for (const f of ['i/a-480-0ffa9586.webp', 'og/x-0ea89933.jpg', 'style-3e0f6e07.css', 'app-757004c5.js', 'font-a272675c.woff2']) assert.match(cache(f), /max-age=31536000, immutable/);
  for (const f of ['index.html', 'game/a/index.html', 'sitemap.xml', 'blog/cari.json']) assert.equal(cache(f), 'public, max-age=600');
  for (const f of ['icon.svg', 'icon-180.png', 'og/bakso.jpg']) assert.equal(cache(f), 'public, max-age=86400');
});
test('Lần đầu: ảnh cũ trong i/ giữ nguyên, HTML cũ gửi lại vì đổi luật cache', async () => {
  for (const [f, s] of [['index.html', 'nha'], ['i/a-480-0ffa9586.webp', 'anh'], ['i/b&c-480-0ffa9586.webp', 'anh2'], ['style-3e0f6e07.css', 'css']]) ghi(f, s);
  for (const f of ['index.html', 'i/a-480-0ffa9586.webp', 'i/b&c-480-0ffa9586.webp']) kho.set(f, { body: Buffer.from({ i: 'nha', a: 'anh', b: 'anh2' }[f.startsWith('i/') ? f[2] : 'i']) });
  kho.set('cu.html', { body: Buffer.from('cu') });
  const r = await chay(); assert.deepEqual(r.put, ['style-3e0f6e07.css', 'index.html', '.luat-cache.json']); assert.equal(kho.get('index.html').cc, 'public, max-age=600'); assert.ok(kho.has('cu.html')); assert.equal(r.thua, 1);
});
test('Không đổi thì không gửi gì và không có lệnh HEAD; đổi một file thì gửi đúng file đó', async () => {
  let r = await chay(); assert.deepEqual(r.put, []); assert.ok(!log.some((x) => x.startsWith('HEAD')));
  ghi('game/a/index.html', 'moi'); r = await chay(); assert.deepEqual(r.put, ['game/a/index.html']); assert.equal(r.moi, 1);
});
test('Đọc được mọi cách viết dấu ngoặc của ETag', async () => { for (nhay of ['"', '&quot;', '&#34;', '&#x22;', '']) assert.deepEqual((await chay()).put, []); nhay = '&#34;'; });
test('Lỗi chốc lát thì thử lại; lỗi kéo dài thì dừng, không coi bucket là trống', async () => {
  loi = [403, 503]; ghi('index.html', 'nha2'); const r = await chay(); assert.deepEqual(r.put, ['index.html']);
  loi = Array(6).fill(403); await assert.rejects(chay(), /403/); assert.deepEqual(log.filter((x) => x.startsWith('PUT')), []);
});
test('--don chỉ xóa file không còn dùng', async () => { await chay({ don: true }); assert.ok(!kho.has('cu.html')); assert.ok(kho.has('.luat-cache.json')); assert.equal(kho.size, 6); });
