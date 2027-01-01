// Tải dist/<trang> lên Object Storage: node tai-len.mjs <id|tw> [--don] [--thu]
// Lấy danh sách file trong bucket (mỗi lượt 1000 file, kèm mã MD5), so với dist rồi chỉ gửi file mới hoặc đã đổi; không hỏi HEAD từng file.
// --don: xóa file trong bucket không còn trong dist. --thu: chỉ in việc sẽ làm.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import sites from './config.mjs';

const KHO = process.env.S3_URL ?? 'https://storage.yandexcloud.net';
const LUAT = '.luat-cache.json'; // luật cache của lần tải trước; luật đổi thì chỉ gửi lại các file bị ảnh hưởng
export const luatCache = [ // luật đầu tiên khớp được dùng
  ['-[0-9a-f]{8}\\.(webp|jpg|png|css|js|woff2)$', 'public, max-age=31536000, immutable'], // tên có mã nội dung
  ['\\.(png|svg|jpg|webp|woff2|css|js)$', 'public, max-age=86400'], // địa chỉ cố định
  ['', 'public, max-age=600'], // HTML, sitemap, RSS, dữ liệu tìm kiếm
];
const LUAT_CU = [['^i/', 'public, max-age=31536000, immutable'], ['\\.html$', 'no-cache'], ['', 'public, max-age=3600']]; // trước khi có file này
export const cache = (key, luat = luatCache) => luat.find(([re]) => new RegExp(re).test(key))[1];
const KIEU = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', txt: 'text/plain; charset=utf-8', json: 'application/json', xml: 'application/xml', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const md5 = (b, k = 'hex') => createHash('md5').update(b).digest(k);
const cho = (ms) => new Promise((r) => setTimeout(r, ms * (process.env.S3_URL ? 0.001 : 1)));
const bo = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(lt|gt|quot|apos|amp));/gi, (_, d, h, x) => (x ? { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[x] : String.fromCodePoint(d ? +d : parseInt(h, 16))));

let token;
async function dangNhap() {
  if (process.env.YC_IAM_TOKEN) return process.env.YC_IAM_TOKEN;
  const { YC_SA_ID, ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: khoa } = process.env;
  if (!YC_SA_ID || !url) throw new Error('Thiếu YC_SA_ID hoặc quyền id-token của GitHub Actions');
  const a = await fetch(url, { headers: { authorization: `bearer ${khoa}` } });
  if (!a.ok) throw new Error(`GitHub không cấp token: ${a.status}`);
  const b = await fetch('https://auth.yandex.cloud/oauth/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange', requested_token_type: 'urn:ietf:params:oauth:token-type:access_token', audience: YC_SA_ID, subject_token: (await a.json()).value, subject_token_type: 'urn:ietf:params:oauth:token-type:id_token' }) });
  if (!b.ok) throw new Error(`Yandex từ chối đăng nhập: ${b.status}`);
  return (await b.json()).access_token;
}
// Lỗi mạng, 401, 403, 429 và 5xx thường chỉ trong chốc lát: thử lại, đăng nhập lại khi cần. Lỗi khác thì dừng.
async function goi(duong, { method = 'GET', headers, body, ok = [200, 204] } = {}) {
  for (let lan = 0; ; lan++) {
    let r, loi;
    try {
      token ??= dangNhap();
      r = await fetch(`${KHO}/${duong}`, { method, body, headers: { ...headers, 'X-YaCloud-SubjectToken': await token }, signal: AbortSignal.timeout(120_000) });
      if (ok.includes(r.status)) return { status: r.status, text: await r.text() };
      loi = new Error(`${method} ${duong.split('?')[0]}: ${r.status} ${(await r.text()).match(/<Code>(.*?)</)?.[1] ?? ''}`);
      if (r.status === 401 || r.status === 403) token = undefined;
      else if (r.status < 500 && r.status !== 429) throw Object.assign(loi, { dung: true });
    } catch (e) { if (e.dung) throw e; if (!r) token = undefined; loi = e; }
    if (lan >= 5) throw loi;
    await cho([1e3, 5e3, 15e3, 30e3, 90e3][lan]);
  }
}
const ma = (key) => key.split('/').map(encodeURIComponent).join('/');
async function lietKe(bucket) {
  const co = new Map();
  for (let tiep = ''; ;) {
    const { text } = await goi(`${bucket}?list-type=2&max-keys=1000${tiep && `&continuation-token=${encodeURIComponent(tiep)}`}`);
    if (!text.includes('<ListBucketResult')) throw new Error('Danh sách file trả về không đúng dạng');
    for (const [, x] of text.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) co.set(bo(x.match(/<Key>([\s\S]*?)<\/Key>/)[1]), bo(x.match(/<ETag>(.*?)<\/ETag>/)?.[1] ?? '').match(/[0-9a-f]{32}/i)?.[0].toLowerCase());
    if (!/<IsTruncated>true</.test(text)) {
      // Không đọc được mã nào nghĩa là dạng trả về đã đổi; dừng để không âm thầm gửi lại cả website.
      if (co.size && ![...co.values()].some(Boolean)) throw new Error(`Không đọc được mã MD5 trong danh sách: ${text.match(/<ETag>.*?<\/ETag>/)?.[0] ?? 'thiếu ETag'}`);
      return co;
    }
    const moi = bo(text.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1] ?? '');
    if (!moi || moi === tiep) throw new Error('Danh sách file bị đứt giữa chừng');
    tiep = moi;
  }
}
async function song(viec, lam, n = 24) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < viec.length) await lam(viec[i++]); })); }

export async function taiLen({ bucket, goc, don = false, thu = false }) {
  const file = readdirSync(goc, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => statSync(`${goc}/${f}`).isFile());
  if (!file.includes('index.html')) throw new Error(`${goc} chưa được dựng`);
  const co = await lietKe(bucket);
  const luat = co.has(LUAT) ? JSON.parse((await goi(`${bucket}/${LUAT}`)).text) : LUAT_CU;
  const gui = file.filter((f) => co.get(f) !== md5(readFileSync(`${goc}/${f}`)) || cache(f) !== cache(f, luat));
  const thua = [...co.keys()].filter((k) => k !== LUAT && !file.includes(k));
  const kq = { tong: file.length, gui: gui.length, moi: gui.filter((f) => !co.has(f)).length, giu: file.length - gui.length, xoa: don ? thua.length : 0, thua: thua.length };
  if (thu) return { ...kq, danhSach: gui };
  const dat = async (f, body = readFileSync(`${goc}/${f}`)) => { await goi(`${bucket}/${ma(f)}`, { method: 'PUT', body, headers: { 'content-type': KIEU[f.split('.').at(-1)] ?? 'application/octet-stream', 'cache-control': cache(f), 'content-md5': md5(body, 'base64') } }); };
  // Ảnh, CSS, JS lên trước, HTML lên sau: trang mới không bao giờ trỏ tới file chưa có.
  await song(gui.filter((f) => !f.endsWith('.html')), (f) => dat(f));
  await song(gui.filter((f) => f.endsWith('.html')), (f) => dat(f));
  if (JSON.stringify(luat) !== JSON.stringify(luatCache) || !co.has(LUAT)) await dat(LUAT, Buffer.from(JSON.stringify(luatCache)));
  if (don) await song(thua, (k) => goi(`${bucket}/${ma(k)}`, { method: 'DELETE' }));
  return kq;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const site = process.argv[2];
  if (!sites[site] || !existsSync(`dist/${site}`)) { console.error('Dùng: node tai-len.mjs <id|tw> [--don] [--thu]'); process.exit(1); }
  const { danhSach, ...r } = await taiLen({ bucket: sites[site].bucket, goc: `dist/${site}`, don: process.argv.includes('--don'), thu: process.argv.includes('--thu') });
  if (danhSach) console.log(danhSach.slice(0, 50).join('\n'));
  console.log(`${site}: ${r.tong} file, gửi ${r.gui} (${r.moi} file mới), giữ nguyên ${r.giu}, xóa ${r.xoa}. Trong bucket có ${r.thua} file cũ không còn dùng.`);
}
