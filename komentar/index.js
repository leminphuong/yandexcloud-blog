// Cloud Function lưu bình luận của trang Indonesia. Dán nguyên file này vào Yandex Cloud, không cần thư viện. Cách cài: README.md, mục "Bình luận".
// GET ?game=<slug> trả danh sách; POST { game, nama, teks } thêm một bình luận. Mỗi game một file JSON trong bucket riêng, xóa bình luận thì sửa file đó.
const SITE = process.env.SITE || 'https://crazygames-id.website.yandexcloud.net';
const BUCKET = process.env.BUCKET || 'crazygames-id-komentar';
const MAX = 300; // giữ chừng này bình luận mới nhất cho mỗi game
const S3 = 'https://storage.yandexcloud.net';
const KOTOR = /\b(anjing|anjg|bangsat|kontol|memek|ngentot|jembut|pepek|pukimak|puki|babi|lancau|pantek|slot\s*gacor|judi|togel|maxwin|bokep|porn)\b|gacor/i;
const TAUTAN = /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|id|my|xyz|me|io|link|site|online|shop|ly|cc|vip)\b|t\.me|@\w{3,}|(\+?62|\b0)8[\d\s-]{7,}/i;
const akhir = new Map();

const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Cache-Control': 'no-store', Vary: 'Origin' },
  body: JSON.stringify(body),
});

const s3 = (token, path, init = {}) => fetch(`${S3}/${BUCKET}${path}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(4000) });

async function baca(token, game) {
  const r = await s3(token, `/${game}.json`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`baca ${r.status}`);
  return r.json();
}

async function tulis(token, game, items) {
  const put = () => s3(token, `/${game}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(items) });
  let r = await put();
  if (r.status === 404) { // lần đầu: tạo bucket riêng, không công khai
    const b = await s3(token, '', { method: 'PUT' });
    if (!b.ok && b.status !== 409) throw new Error(`bucket ${b.status}`);
    r = await put();
  }
  if (!r.ok) throw new Error(`tulis ${r.status}`);
}

module.exports.handler = async (event, context) => {
  const method = event.httpMethod;
  if (method === 'OPTIONS') return reply(200, {});
  try {
    const token = context.token.access_token;
    if (method === 'GET') {
      const game = event.queryStringParameters?.game ?? '';
      if (!/^[a-z0-9-]{1,90}$/.test(game)) return reply(400, { error: 'game' });
      return reply(200, { items: (await baca(token, game)) ?? [] });
    }
    if (method !== 'POST') return reply(405, { error: 'method' });
    const origin = Object.entries(event.headers ?? {}).find(([k]) => k.toLowerCase() === 'origin')?.[1];
    if (origin !== SITE) return reply(403, { error: 'origin' });

    let x;
    try { x = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body); } catch { return reply(400, { error: 'json' }); }
    const game = String(x?.game ?? ''), nama = String(x?.nama ?? '').trim();
    const teks = String(x?.teks ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
    if (x?.situs) return reply(200, { item: null }); // ô ẩn, chỉ bot mới điền
    if (!/^[a-z0-9-]{1,90}$/.test(game) || !/^[A-Z][a-z]{2,11} [A-Z][a-z]{2,11} \d{1,3}$/.test(nama)) return reply(400, { error: 'data' });
    if (teks.length < 2 || teks.length > 500) return reply(400, { error: 'panjang' });
    if (TAUTAN.test(teks)) return reply(400, { error: 'tautan' });
    if (KOTOR.test(teks) || KOTOR.test(nama)) return reply(400, { error: 'kata' });

    const ip = event.requestContext?.identity?.sourceIp ?? '', now = Date.now();
    if (now - (akhir.get(ip) ?? 0) < 20000) return reply(429, { error: 'cepat' });
    if (akhir.size > 5000) akhir.clear();
    akhir.set(ip, now);

    let items = await baca(token, game);
    if (!items) { // game lần đầu có bình luận: kiểm tra trang game có thật, để không ai tạo file rác
      const r = await fetch(`${SITE}/game/${game}/`, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
      if (!r.ok) return reply(404, { error: 'game' });
      items = [];
    }
    if (items.some((i) => i.teks === teks)) return reply(409, { error: 'sama' });
    const item = { id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, nama, teks, at: new Date(now).toISOString() };
    for (let n = 0; n < 3; n++) { // hai người gửi cùng lúc thì người sau có thể đè người trước: đọc lại rồi ghi bù
      await tulis(token, game, [item, ...items.filter((i) => i.id !== item.id)].slice(0, MAX));
      items = (await baca(token, game)) ?? [];
      if (items.some((i) => i.id === item.id)) break;
    }
    return reply(200, { item });
  } catch (err) {
    console.error(err);
    return reply(500, { error: 'server' });
  }
};
