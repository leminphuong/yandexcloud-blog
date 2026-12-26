// Thêm game của mình bằng link: node them.mjs [--simulasi] https://ten-game.pages.dev/ ...
// Đọc bốn bản id, ja, th, zh-tw của trang game, lấy tên, mô tả, cách chơi, logo và ảnh, rồi ghi vào them/.
// Game đã có ở lapakgim thì bỏ qua. Chạy lại với link cũ thì cập nhật, giữ nguyên ngày thêm.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const langs = { id: '', jp: 'ja/', th: 'th/', tw: 'zh-tw/' };
const cats = {
  masak: { id: 'Memasak', jp: '料理', th: 'ทำอาหาร', tw: '料理' },
  simulasi: { id: 'Simulasi', jp: 'シミュレーション', th: 'จำลอง', tw: '模擬' },
};
const args = process.argv.slice(2);
const kind = args.includes('--simulasi') ? 'simulasi' : 'masak';
const urls = [...new Set(args.filter((a) => !a.startsWith('--')).map((u) => new URL(u).origin + '/'))];
if (!urls.length) throw new Error('Cần ít nhất một link game.');

const src = path.resolve(process.env.NGUON || 'nguon');
const read = async (f) => JSON.parse(await readFile(f, 'utf8'));
const known = new Set([...await read(path.join(src, 'data/own.json')), ...(await read(path.join(src, 'data/content.json'))).games].map((g) => g.slug));
const file = 'them/games.json';
const data = existsSync(file) ? await read(file) : { id: [], jp: [], th: [], tw: [] };

// Tên theo nước: them/ten.json (đặt tay) > tên trong trang > tên phụ (alternateName) viết bằng chữ nước đó.
const fixed = existsSync('them/ten.json') ? await read('them/ten.json') : {};
const script = { jp: /[ぁ-んァ-ヶ]/, th: /[ก-๙]/, tw: /^[^ぁ-んァ-ヶ]*[一-鿿][^ぁ-んァ-ヶ]*$/ };
const localName = (site, slug, graph, name) => {
  if (fixed[slug]?.[site]) return fixed[slug][site];
  if (site === 'id') return name;
  const found = [name, ...graph.flatMap((x) => x.alternateName ?? [])].find((n) => script[site].test(n));
  return found ? found.replace(/^[A-Z][\w ]* Simulator(?: 3D)? | [A-Z][\w ]* Simulator(?: 3D)?$/g, '').trim() : name;
};
const get = async (u) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  return r;
};
const buf = async (u) => Buffer.from(await (await get(u)).arrayBuffer());
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&#x([\da-f]+);/gi, (m, c) => String.fromCodePoint(parseInt(c, 16))).replace(/&#(\d+);/g, (m, c) => String.fromCodePoint(c))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();
const need = (v, what, u) => { if (!v?.length) throw new Error(`${u}: không tìm thấy ${what}`); return v; };

// Bìa vuông: ảnh món ăn ở dưới, nền mờ cùng tông, logo đúng ngôn ngữ ở trên.
async function cover(logo, dish) {
  const N = 640, H = 400;
  const back = await sharp(dish).resize(N, N, { fit: 'cover' }).blur(28).modulate({ brightness: 0.55, saturation: 1.2 }).toBuffer();
  const fade = Buffer.from(`<svg width="${N}" height="${H}"><defs><linearGradient id="a" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/></linearGradient></defs><rect width="${N}" height="${H}" fill="url(#a)"/></svg>`);
  const food = await sharp(dish).resize(N, H, { fit: 'cover' }).ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
  const top = await sharp(logo).trim().resize(600, 350, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
  return sharp(back).composite([{ input: food, left: 0, top: N - H }, { input: top.data, left: Math.round((N - top.info.width) / 2), top: Math.max(14, Math.round((370 - top.info.height) / 2)) }]).webp({ quality: 86 }).toBuffer();
}

await mkdir('them/anh', { recursive: true });
const results = await Promise.all(urls.map(async (base) => {
  const slug = new URL(base).hostname.split('.')[0];
  if (known.has(slug)) return { slug, skip: true };
  const pages = await Promise.all(Object.entries(langs).map(async ([site, dir]) => {
    // Bản id có thể nằm ở /play/, khi trang gốc đã 301 về trang giới thiệu.
    const moved = site === 'id' && (await fetch(base, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(20000) })).status === 301;
    const u = base + (moved ? 'play/' : dir);
    const h = await (await get(u)).text();
    const abs = (s) => new URL(s, h.match(/<base href="([^"]+)"/)?.[1] ? new URL(h.match(/<base href="([^"]+)"/)[1], u) : u).href;
    const graph = JSON.parse(need(h.match(/application\/ld\+json[^>]*>([\s\S]*?)<\/script>/)?.[1], 'dữ liệu JSON-LD', u));
    const game = need((graph['@graph'] ?? [graph]).filter((x) => [x['@type']].flat().includes('VideoGame')), 'VideoGame', u)[0];
    const about = need(h.match(/<section id="about"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? h.slice(h.search(/<h2/) - 3000), 'phần giới thiệu', u);
    const intro = [...about.split(/<h2/)[0].matchAll(/<p(?![^>]*lead)[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1])).filter(Boolean);
    const how = [...(about.match(/<ol[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
    const logo = need(h.match(/<h1[^>]*>\s*<img src="([^"]+)"/)?.[1] ?? h.match(/<img src="([^"]*art\/logo[^"]+)"/)?.[1], 'logo', u);
    const dish = need(about.match(/<img src="([^"]+)"/)?.[1], 'ảnh món', u);
    const og = need(h.match(/property="og:image" content="([^"]+)"/)?.[1], 'og:image', u);
    return { site, u, logo: abs(logo), dish: abs(dish), og: abs(og), entry: { slug, name: localName(site, slug, graph['@graph'] ?? [graph], text(need(game.name, 'tên', u))), category: cats[kind][site], play: u, embed: u, excerpt: text(need(game.description, 'mô tả', u)), about: need(intro, 'đoạn giới thiệu', u).join('\n\n'), how: need(how, 'cách chơi', u) } };
  }));
  const cache = {};
  const once = (u) => (cache[u] ??= buf(u));
  for (const p of pages) {
    const id = pages.find((q) => q.site === 'id');
    const same = p.site !== 'id' && p.logo === id.logo;
    const name = same || p.site === 'id' ? slug : `${slug}-${p.site}`;
    if (!same) await writeFile(`them/anh/${name}.webp`, await cover(await once(p.logo), await once(p.dish)));
    p.entry.image = `/anh/${name}.webp`;
    const og = p.site !== 'id' && p.og === id.og ? slug : name;
    if (og === name && !(same && p.og !== id.og)) await writeFile(`them/anh/${og}.jpg`, await sharp(await once(p.og)).resize(1200, 630).jpeg({ quality: 80, mozjpeg: true }).toBuffer());
    p.entry.og = `/anh/${og}.jpg`;
  }
  return { slug, pages };
}));

const now = Date.now();
results.forEach(({ slug, skip, pages }, i) => {
  if (skip) return console.log(`bỏ qua ${slug}: đã có ở lapakgim`);
  for (const { site, entry } of pages) {
    const at = data[site].findIndex((g) => g.slug === slug);
    entry.addedAt = data[site][at]?.addedAt ?? new Date(now - i * 1000).toISOString();
    if (at >= 0) data[site][at] = entry; else data[site].push(entry);
  }
  console.log(`đã thêm ${slug}: ${pages.map((p) => p.entry.name).join(' | ')}`);
});
for (const s of Object.keys(data)) data[s].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
await writeFile(file, JSON.stringify(data, null, 1) + '\n');
