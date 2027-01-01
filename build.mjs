// Dựng trang tĩnh vào dist/<mã>/. "node build.mjs" dựng cả hai, "node build.mjs id" dựng một trang.
// Game, bài viết, ảnh và chữ dịch lấy từ repo lapakgim: thư mục nguon/, hoặc đường dẫn trong biến NGUON.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { luuAnh } from './luu-anh.mjs';
import { tetap } from './tetap.mjs';
import sites, { chu } from './config.mjs';
import posterView from './poster.mjs';
import * as blogWeb from './blog/web.mjs';

const src = path.resolve(process.env.NGUON || 'nguon');
if (!existsSync(path.join(src, 'locales.mjs'))) throw new Error(`Không thấy mã nguồn lapakgim ở ${src}. Xem README.md, mục "Chạy thử trên máy".`);
const load = async (f) => (await import(pathToFileURL(path.join(src, f)).href));
const read = async (f) => JSON.parse(await readFile(path.join(src, 'data', f), 'utf8'));
const locales = (await load('locales.mjs')).default;
const extra = JSON.parse(await readFile('them/games.json', 'utf8'));
// Bài viết chỉ có ở trang Yandex: them/articles.json, cùng cấu trúc với bài của lapakgim, body là mảng đoạn văn.
const extraPosts = JSON.parse(await readFile('them/articles.json', 'utf8'));
const base = await load('config.mjs');

const e = (s = '') => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hue = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const safe = (u) => /^(https?:\/\/|\/(?!\/))/.test(u ?? '');
const icon = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  games: '<path d="M7 8h10a4 4 0 0 1 4 4.5l-.5 3.5a2.5 2.5 0 0 1-4.5 1L14.5 15h-5L8 17a2.5 2.5 0 0 1-4.5-1L3 12.5A4 4 0 0 1 7 8zM8 10.5v3M6.5 12h3M16 12h.01"/>',
  find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  read: '<path d="M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
};

async function build(site) {
  const L = { ...locales[site], ...chu[site], ...sites[site].seo?.text };
  const from = site === 'id' ? base.default : base.sites[site];
  const cfg = { ...sites[site], name: sites[site].name || from.name, tagline: sites[site].tagline || from.tagline };
  const t = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k === 'name' ? v?.name ?? cfg.name : v?.[k] ?? m));
  const S = cfg.seo; // phần SEO riêng của trang, khai báo ở config.mjs; không có thì trang giữ khung cơ bản
  const day = (d) => (Number.isNaN(Date.parse(d)) ? '' : new Date(d).toLocaleDateString(L.date, { day: 'numeric', month: 'long', year: 'numeric', timeZone: L.zone }));

  const { updatedAt, games: synced, articles: posts } = await read(site === 'id' ? 'content.json' : `${site}.json`);
  const own = site === 'id' ? await read('own.json') : [];
  const ownPosts = site === 'id' ? await read('own-articles.json') : [];
  const games = [...own, ...synced.filter((g) => !own.some((o) => o.slug === g.slug))];
  // Game thêm bằng them.mjs: chèn theo ngày; lapakgim có cùng game thì dùng bản của lapakgim.
  for (const g of [...extra[site], ...(await Promise.all((cfg.poster?.tambahan ?? []).map(async (f) => JSON.parse(await readFile(f, 'utf8'))))).flat()].filter((x) => !games.some((o) => o.slug === x.slug))) {
    const at = games.findIndex((o) => Date.parse(o.addedAt) <= Date.parse(g.addedAt));
    games.splice(at < 0 ? games.length : at, 0, { ...g });
  }
  for (const [slug, moi] of Object.entries(cfg.ganti ?? {})) {
    const g = games.findIndex((x) => x.slug === slug);
    if (g < 0) console.warn(`${site}: ganti không thấy game ${slug}`);
    else games[g] = { ...games[g], ...moi };
  }
  // Thông tin bổ sung cho game đã có: chỉ điền vào chỗ còn trống, không ghi đè.
  if (cfg.poster?.lengkap) {
    const lengkap = JSON.parse(await readFile(cfg.poster.lengkap, 'utf8'));
    for (const g of games) for (const [k, v] of Object.entries(lengkap[g.slug] ?? {})) if (!g[k]?.length) g[k] = v;
  }
  const gameUrl = (g) => `/game/${g.slug}/`;
  let P = cfg.poster; // giao diện poster, khai báo ở config.mjs
  if (P) {
    const populer = JSON.parse(await readFile(P.populer, 'utf8')).filter((s) => games.some((g) => g.slug === s));
    P = { ...P, populer, pilihan: populer.slice(0, 5) };
    // Bản chơi riêng trên chatgpt.site: mọi nút đều mở game ngay trong trang, không sang tab mới. Game nhúng khác vẫn có thêm link sang trang gốc.
    for (const g of games) g.dalam = !!g.embed && /\.chatgpt\.site$/.test(new URL(g.embed).host);
  }
  if (P?.blog && existsSync(P.blog)) {
    for (const b of JSON.parse(await readFile(P.blog, 'utf8'))) {
      const g = games.find((x) => x.slug === b.game);
      if (g) ownPosts.push({ ...b, slug: `cara-main-${g.slug}`, image: g.image, links: [{ text: `Halaman ${g.name}`, url: gameUrl(g) }, ...(g.dalam ? [{ text: `Main ${g.name}`, url: `${gameUrl(g)}#main` }] : g.play ? [{ text: `Situs resmi ${g.name}`, url: g.play }] : [])] });
    }
  }
  const basePosts = [...ownPosts, ...posts.filter((a) => !ownPosts.some((o) => o.slug === a.slug))];
  const articles = [...basePosts, ...(extraPosts[site] ?? []).filter((a) => !basePosts.some((o) => o.slug === a.slug))]
    .map((a) => ({ ...a, image: a.image || games.find((g) => g.image && a.links?.some((l) => l.url === g.play || l.url === gameUrl(g)))?.image }))
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  // Blog /blog/: null khi chưa bật trong blog/settings.json.
  const blog = cfg.poster && await blogWeb.siapkan({ games });
  if (blog) for (const a of articles) { const p = blog.ganti.get(a.slug); if (p) Object.assign(a, { title: p.title, excerpt: p.excerpt }); }
  for (const x of [...games, ...articles]) if (!/^[a-z0-9-]+$/.test(x.slug)) throw new Error(`${site}: slug sai "${x.slug}"`);

  const out = path.resolve('dist', site);
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, 'i'), { recursive: true });
  const hash = {};
  // CSS, JS và font có mã nội dung trong tên: trình duyệt giữ 1 năm, đổi nội dung là đổi địa chỉ.
  const coMa = async (f, buf) => { const { name, ext } = path.parse(f), n = `/${name}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}${ext}`; await writeFile(path.join(out, n), buf); hash[f] = n; };
  await coMa('font.woff2', await readFile('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'));
  if (P) await coMa('judul.woff2', await readFile('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'));
  for (const f of ['app.js', 'style.css']) {
    let text = await readFile(path.join('static', f), 'utf8');
    if (P) text += await readFile(path.join('static', f === 'app.js' ? 'poster.js' : 'poster.css'), 'utf8');
    if (f === 'style.css') text += `:root{--font:"Plus Jakarta Sans",${L.font ? `"${L.font}",` : ''}system-ui,"Segoe UI",Roboto,sans-serif}${{ th: 'h1,h2,h3{letter-spacing:0;line-height:1.5}strong,.btn,.go{line-height:1.55!important}', id: '' }[site] ?? 'h1,h2,h3{letter-spacing:0;line-height:1.4}'}\n`;
    if (f === 'style.css' && S) text += '.note{margin:0 0 20px;max-width:44em}.article ol{padding-left:24px}.article ol li{margin-bottom:6px}.prose h3{margin:20px 0 4px;font-size:18px}.prose .links,.info .links{display:flex;flex-wrap:wrap;gap:4px 20px}\n';
    await coMa(f, text.replace(/url\(\/((?:font|judul)\.woff2)\)/g, (_, x) => `url(${hash[x]})`));
  }
  await copyFile(path.join(src, 'static/icon.svg'), path.join(out, 'icon.svg'));

  // Ảnh thu nhỏ webp đúng cỡ hiển thị. Tên có mã nội dung nên trình duyệt giữ lâu được.
  const jobs = new Map();
  const pic = async (image, w, h) => {
    if (!image) return '';
    if (/^https:\/\//.test(image)) return image;
    const file = /^\/(anh|lg)\//.test(image) ? path.join('them', image) : path.join(src, 'static', image.split('?')[0]);
    if (!existsSync(file)) return '';
    const key = `${image}|${w}|${h}`;
    if (!jobs.has(key)) {
      jobs.set(key, (async () => {
        const buf = await luuAnh(file, `pic ${w} ${h} ${!!P}`, async () => {
          const { width, height } = P && w > h ? await sharp(file).metadata() : {};
          return width < height * 1.25 // poster dọc hay vuông vào khung ngang: giữ nguyên ảnh, hai bên là chính ảnh làm mờ
          ? await sharp(await sharp(await sharp(file).resize(w >> 3, h >> 3, { fit: 'cover' }).blur(2.5).modulate({ brightness: 0.6 }).png().toBuffer()).resize(w, h, { fit: 'fill' }).png({ compressionLevel: 0 }).toBuffer()).composite([{ input: await sharp(file).resize(w, h, { fit: 'inside' }).png({ compressionLevel: 0 }).toBuffer() }]).webp({ quality: 76 }).toBuffer()
          : await sharp(file).resize(w, h, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
        });
        const name = `/i/${path.parse(file).name}-${w}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
        await writeFile(path.join(out, name), buf);
        return name;
      })());
    }
    return jobs.get(key);
  };
  for (const g of games) [g.s, g.m] = await Promise.all([pic(g.image, 320, 320), pic(g.image, 512, 512)]);
  if (P) {
    const put = async (buf, name) => {
      const n = `/i/${name}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
      await writeFile(path.join(out, n), buf);
      return n;
    };
    const local = (x) => [/^\/(anh|lg)\//.test(x) ? path.join('them', x) : path.join(src, 'static', x.split('?')[0])].find((f) => existsSync(f));
    await Promise.all(games.map(async (g) => {
      if (/^https:/.test(g.image ?? '')) { g.k = g.image; return; }
      const file = g.image && local(g.image);
      if (!file) return;
      // Bìa 4:5. Poster dọc thì cắt vừa khung; ảnh vuông hoặc ngang giữ nguyên, phần thừa lấp bằng chính ảnh đó làm mờ.
      const W = 400, H = 500, img = sharp(file), { width, height } = await img.metadata(), r = width / height;
      const poster = async () => {
        // Phần thừa là chính mép ảnh soi gương rồi làm mờ, mép ảnh tan dần vào đó nên không lộ đường ghép.
        const wide = r > W / H, z = r > 0.95 && r < 1.05 ? 1.06 : 1;
        const w = Math.round((wide ? W : H * r) * z), h = Math.round((wide ? W / r : H) * z);
        let front = await sharp(file).resize(w, h, { fit: 'fill' }).flatten({ background: '#111' }).toBuffer();
        const cw = Math.min(w, W), ch = Math.min(h, H);
        front = await sharp(front).extract({ left: (w - cw) >> 1, top: (h - ch) >> 1, width: cw, height: ch }).png({ compressionLevel: 0 }).toBuffer();
        const x = W - cw, y = H - ch, l = x >> 1, u = y >> 1;
        const mirror = Math.max(l, x - l) <= cw && Math.max(u, y - u) <= ch;
        const back = mirror ? await sharp(front).extend({ top: u, bottom: y - u, left: l, right: x - l, extendWith: 'mirror' }).png({ compressionLevel: 0 }).toBuffer() : await sharp(file).resize(W, H, { fit: 'cover' }).png({ compressionLevel: 0 }).toBuffer();
        const blurred = await sharp(back).blur(mirror ? 9 : 22).modulate({ brightness: 0.88 }).png({ compressionLevel: 0 }).toBuffer();
        const f = 26, across = y > x, len = across ? ch : cw;
        const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}"><linearGradient id="a" x2="${across ? 0 : 1}" y2="${across ? 1 : 0}"><stop stop-opacity="0"/><stop offset="${f / len}"/><stop offset="${1 - f / len}"/><stop offset="1" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#a)"/></svg>`);
        const soft = await sharp(front).ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]).png({ compressionLevel: 0 }).toBuffer();
        return sharp(blurred).composite([{ input: soft, left: l, top: u }]).webp({ quality: 78 }).toBuffer();
      };
      const buf = await luuAnh(file, 'bia', async () => r > 0.6 && r < 0.92 ? img.resize(W, H, { fit: 'cover' }).webp({ quality: 76 }).toBuffer() : poster());
      g.k = await put(buf, `${g.slug}-k`);
      const shots = (g.shots ?? []).map(local).filter(Boolean);
      if (shots.length) {
        const meta = await Promise.all(shots.map((f) => sharp(f).metadata()));
        g.landscape = meta.every((m) => m.width > m.height * 1.2);
        g.shotUrls = await Promise.all(shots.map(async (f, n) => ({ u: await put(await readFile(f), `${g.slug}-${n + 1}`), w: meta[n].width, h: meta[n].height })));
      }
      if (P.pilihan.includes(g.slug)) {
        const og = [g.og && path.join('them', g.og), path.join(src, 'static/og', `${g.slug}.jpg`)].find((f) => f && existsSync(f));
        // Ảnh ngang có logo bên trái: chỉ lấy nửa phải làm nền, vì tên game đã có ở phần chữ.
        const right = P.kanan.includes(g.slug) && og;
        const art = right ? sharp(og).extract({ left: 470, top: 0, width: 730, height: 630 }) : sharp(file);
        g.wide = { art: await put(await art.webp({ quality: 80 }).toBuffer(), `${g.slug}-w`), back: await put(await sharp(file).resize(160, 90, { fit: 'cover' }).blur(8).webp({ quality: 60 }).toBuffer(), `${g.slug}-b`) };
      }
    }));
  }
  if (P) await Promise.all(games.map(async (g) => { g.l = await pic(g.shots?.[0] && g.landscape ? g.shots[0] : g.image, 1080, 608); }));
  await Promise.all(articles.map(async (a) => { [a.s, a.m] = await Promise.all([pic(a.image, 480, 300), pic(a.image, 1080, 608)]); }));
  for (const a of articles) if (a.game) a.m = games.find((g) => g.slug === a.game).l || a.m;
  for (const s of [180, 192, 512]) await sharp(path.join(src, 'static/icon.svg'), { density: 1200 }).resize(s).flatten({ background: '#ffc83d' }).png().toFile(path.join(out, `icon-${s}.png`));
  await writeFile(path.join(out, 'app.webmanifest'), JSON.stringify({ name: cfg.name, short_name: cfg.name, lang: L.lang, start_url: '/', display: 'standalone', background_color: '#15131c', theme_color: '#15131c', icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }));

  const shared = new Set(); // giao diện poster: bài và game dùng chung ảnh chia sẻ, làm sẵn song song
  if (P && S) {
    const own = (g) => g.og || [`${g.slug}-${site}`, g.slug].some((n) => existsSync(path.join(src, 'static/og', `${n}.jpg`)));
    const need = new Set([...games.filter((g) => !own(g)).map((g) => g.l || g.m), ...articles.map((a) => a.m)].filter((x) => x && !/^https:/.test(x)));
    await mkdir(path.join(out, 'og'), { recursive: true });
    await Promise.all([...need].map((x) => luuAnh(`#${x}`, 'og', () => sharp(path.join(out, x)).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer()).then((b) => writeFile(path.join(out, 'og', `${path.parse(x).name}.jpg`), b)).then(() => shared.add(x))));
  }
  const share = async (p, image, og) => {
    if (!image && !og) og = S?.og;
    const slug = p.startsWith('/game/') && p.split('/')[2];
    if (og) await mkdir(path.join(out, 'og'), { recursive: true }).then(() => copyFile(path.join('them', og), path.join(out, 'og', path.basename(og))));
    const jpg = og ? path.basename(og, '.jpg') : [slug && `${slug}-${site}`, slug && slug, !image && `home-${site}`].find((n) => n && existsSync(path.join(src, 'static/og', `${n}.jpg`)));
    if (S && !jpg && image && !/^https:/.test(image)) { // mạng xã hội cần jpg 1200x630, không phải webp
      const name = P ? `/og/${path.parse(image).name}.jpg` : `/og/${p.split('/').filter(Boolean).join('-')}.jpg`;
      await mkdir(path.join(out, 'og'), { recursive: true });
      if (!P || !shared.has(image)) await writeFile(path.join(out, name), await luuAnh(`#${image}`, 'og nhỏ', () => sharp(path.join(out, image)).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer()));
      return `<meta property="og:image" content="${cfg.siteUrl}${name}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
    }
    if (jpg) {
      await mkdir(path.join(out, 'og'), { recursive: true });
      if (!og) await copyFile(path.join(src, 'static/og', `${jpg}.jpg`), path.join(out, 'og', `${jpg}.jpg`));
      return `<meta property="og:image" content="${cfg.siteUrl}/og/${jpg}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
    }
    return image ? `<meta property="og:image" content="${e(new URL(image, cfg.siteUrl).href)}">` : '';
  };

  const cover = (slug, label, image, eager, alt = '') =>
    `<span class="cover" style="--h:${hue(slug)}"><b aria-hidden="true">${e(label)}</b>${image ? `<img src="${e(image)}" alt="${e(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
  const tile = (g) =>
    `<li data-slug="${g.slug}" data-cat="${e(g.category)}" data-name="${e(`${g.name} ${g.slug.replaceAll('-', ' ')}`)}"><a class="tile" href="${gameUrl(g)}">${cover(g.slug, g.name, g.s)}<strong>${e(g.name)}</strong><small>${e(g.category)}</small></a></li>`;
  const feat = (g, i) =>
    `<li><a href="${gameUrl(g)}${g.embed ? '#main' : ''}">${cover(g.slug, g.name, g.m, i < 2)}<span class="cap"><span><strong>${e(g.name)}</strong><small>${e(g.category)}</small></span><span class="go">${L.go}</span></span></a></li>`;
  const post = (a) =>
    `<li><a class="post" href="${L.article}${a.slug}/">${cover(a.slug, a.title, a.s)}<time datetime="${e(a.date)}">${day(a.date)}</time><strong>${e(a.title)}</strong></a></li>`;
  const crumb = (...x) => `<nav class="crumb" aria-label="Breadcrumb"><a href="/">${L.home}</a>${x.map(([n, h]) => ` › ${h ? `<a href="${e(h)}">${e(n)}</a>` : `<span aria-current="page">${e(n)}</span>`}`).join('')}</nav>`;
  const cats = [...new Set(games.map((g) => g.category))];
  // Trang thể loại có địa chỉ riêng để công cụ tìm kiếm lập chỉ mục; thể loại quá ít game thì vẫn dùng bộ lọc trang chủ.
  const inCat = (c) => games.filter((g) => g.category === c);
  const keys = S ? Object.keys(S.cats) : []; // thứ tự cố định, thêm game không làm đổi chân trang của mọi trang
  const hubs = !S ? [] : [...cats.filter((c) => S.cats[c]).map((c) => ({ ...S.cats[c], cat: c, games: inCat(c) })).sort((a, b) => keys.indexOf(a.cat) - keys.indexOf(b.cat)), ...S.topics.map((x) => ({ ...x, games: games.filter((g) => (x.pilih ? x.pilih(g) : x.games.includes(g.slug))) }))]
    .filter((x) => x.games.length >= 3).map((x) => ({ ...x, url: `/category/${x.slug}/` }));
  const catUrl = (c) => hubs.find((x) => x.cat === c)?.url ?? `/?k=${encodeURIComponent(c)}`;
  const hubLinks = (list) => list.map((x) => `<li><a href="${x.url}">${e(x.h1)}</a></li>`).join('');
  const abs = (u) => new URL(u, cfg.siteUrl).href;
  const iso = (d) => (Number.isNaN(Date.parse(d)) ? undefined : d);
  const newest = (list, k) => list.map((x) => iso(x[k])).filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const org = { '@type': 'Organization', '@id': `${cfg.siteUrl}/#org`, name: cfg.name, url: `${cfg.siteUrl}/`, logo: `${cfg.siteUrl}/icon-512.png` };
  const trail = (...x) => ({ '@type': 'BreadcrumbList', itemListElement: [[L.home, '/'], ...x].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(u) })) });
  const list = (items, url, name) => ({ '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(url(x)), name: x[name] })) });
  const postUrl = (a) => `${L.article}${a.slug}/`;

  const analytics = cfg.analyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.analyticsId}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${cfg.analyticsId}');</script>` : '';
  // Công cụ tìm kiếm cắt tiêu đề quá khoảng 60 ký tự: bài dài thì bỏ tên trang ở cuối.
  const short = (x) => (P && x.length > 60 ? x.replace(` | ${cfg.name}`, '') : x);
  const page = async ({ path: p, title, desc, nav, body, image, game, og, ld, date, kepala = '', noindex, canonical }) => {
    const cur = (h) => (nav === h ? ' aria-current="page"' : '');
    const tab = (h, i, n, x = '') => `<a href="${h}"${cur(h)}${x}><svg viewBox="0 0 24 24" aria-hidden="true">${icon[i]}</svg>${n}</a>`;
    const more = S && p !== '/404' ? `
<meta name="robots" content="${noindex ? 'noindex,follow' : 'max-image-preview:large'}"><meta property="og:locale" content="${S.locale}"><meta property="og:image:alt" content="${e(title)}">${date ? `<meta property="article:published_time" content="${e(date)}">` : ''}${ld ? `
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : ''}` : '';
    return `<!doctype html>
<html lang="${L.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${analytics}
<title>${e(short(title))}</title><meta name="description" content="${e(desc)}">${p === '/404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(canonical || cfg.siteUrl + p)}">`}<meta name="theme-color" content="#15131c">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="${S && date ? 'article' : 'website'}"><meta property="og:site_name" content="${e(cfg.name)}"><meta property="og:url" content="${cfg.siteUrl}${p}">${await share(p, image, og)}${more}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/app.webmanifest"><link rel="preload" href="${hash['font.woff2']}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${hash['style.css']}">${kepala}</head>
<body${game ? ` data-game="${game}"` : ''}><a class="skip" href="#isi">${L.skip}</a>
${view ? view.header(cur) : `<header><div class="wrap bar"><a class="brand" href="/"><img src="/icon.svg" width="36" height="36" alt=""><span>${e(cfg.name)}<small>${e(cfg.tagline)}</small></span></a>
<form action="/" role="search"><input type="search" name="q" placeholder="${L.search}…" aria-label="${L.search}" autocomplete="off" enterkeyhint="search"></form>
<nav class="top" aria-label="${L.nav}"><a href="/"${cur('/')}>${L.home}</a><a href="/#game"${cur('/#game')}>${L.games}</a><a href="${L.article}"${cur(L.article)}>${L.articles}</a></nav></div></header>`}
<main id="isi">${body}</main>
${view ? view.footer(p === '/' && day(updatedAt)) : `<footer><div class="wrap"><div class="cols"><div><h2><img src="/icon.svg" width="42" height="42" alt="">${e(cfg.name)}</h2><p>${t(L.footer)}</p></div>
<div><h2>${L.games}</h2><ul>${S ? hubLinks(hubs) : (P ? [...cats].sort((a, b) => inCat(b).length - inCat(a).length).slice(0, 6) : cats).map((c) => `<li><a href="${catUrl(c)}">${e(c)}</a></li>`).join('')}</ul></div>
<div><h2>${L.info}</h2><ul><li><a href="${L.article}">${L.allArticles}</a></li>${blog ? '<li><a href="/blog/">Blog</a></li>' : ''}<li><a href="${L.about}">${L.aboutNav}</a></li><li><a href="/sitemap.xml">${L.sitemap}</a></li></ul></div></div>
<p class="copy">${p === '/' ? t(L.copy, { date: day(updatedAt) }) : tanpaTgl}</p></div></footer>`}
${view ? view.tabs(cur) : `<nav class="tabs" aria-label="${L.nav}">${tab('/', 'home', L.home)}${tab('/#game', 'games', L.games)}${tab('/?q=', 'find', L.searchTab ?? L.search, ' id="find"')}${tab(L.article, 'read', L.articles)}</nav>`}
<script src="${hash['app.js']}" defer></script></body></html>`;
  };
  const tanpaTgl = t(L.copy, { date: '#' }).replace(/^[^.。]*#[.。] ?/, ''); // ngày cập nhật chỉ ghi ở trang chủ
  const view = P && posterView({ e, L, t, cfg, conf: P, games, articles, gameUrl, catUrl, catCount: Object.fromEntries(cats.map((c) => [c, inCat(c).length])), post, hue, S, hubs, hubLinks, blog: !!blog });
  const urls = [];
  const write = async (p) => {
    const dir = path.join(out, p.path);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), await page(p));
    if (!p.noindex) urls.push({ u: p.path, mod: p.mod, image: p.image, peta: p.peta });
  };

  const blogAlat = blog && await blogWeb.bangun(blog, { write, cfg, L, crumb, trail, org, abs, cover, day, hubs, catUrl, gameUrl, view, out });
  const blogDi = (g) => { const l = blog?.tentang(g) ?? []; return l.length ? `<section class="wrap"><div class="head"><h2>${e(g.name)} di Blog</h2><a href="/blog/">Semua artikel</a></div>${blogAlat.ulPos(l)}</section>` : ''; };

  if (view) {
    const sisa = view.sisa();
    P.ver = createHash('sha1').update(sisa).digest('hex').slice(0, 8);
    await writeFile(path.join(out, 'katalog.txt'), sisa);
  }
  await write({
    path: '/', nav: '/', title: S ? `${S.homeTitle} | ${cfg.name}` : `${cfg.name} | ${cfg.tagline}`, desc: t(L.homeDesc, { n: games.length }), mod: newest([...games.map((g) => ({ d: g.addedAt })), ...articles.map((a) => ({ d: a.date }))], 'd'),
    ld: S && [{ '@type': 'WebSite', '@id': `${cfg.siteUrl}/#site`, name: cfg.name, alternateName: cfg.tagline, url: `${cfg.siteUrl}/`, inLanguage: L.lang, publisher: { '@id': org['@id'] } }, org, list(P ? games.slice(0, 50) : games, gameUrl, 'name')],
    body: view ? view.home() + (blog ? `<section class="wrap"><div class="head"><h2>Dari Blog</h2><a href="/blog/">Semua artikel</a></div>${blogAlat.ulPos(blog.posts.slice(0, 4))}</section>` : '') : `<section class="wrap first"><h1>${L.hero}</h1><ul class="row feat" aria-label="${L.fresh2}">${games.slice(0, 5).map(feat).join('')}</ul></section>
<section class="wrap" id="recent" hidden><div class="head"><h2>${L.recent}</h2></div><ul class="row"></ul></section>
<section class="wrap" id="game"><div class="head"><h2>${L.allGames}</h2><span id="count" data-t="${L.count}" aria-live="polite">${t(L.count, { n: games.length })}</span></div>
<div class="row chips" role="group" aria-label="${L.category}"><button aria-pressed="true" data-f="">${L.all}</button>${cats.map((c) => `<button aria-pressed="false" data-f="${e(c)}">${e(c)}</button>`).join('')}</div>
<ul class="grid${games.length > 18 ? ' short' : ''}" id="grid">${[...games.slice(5), ...games.slice(0, 5)].map(tile).join('')}</ul><button class="more" id="more"${games.length > 18 ? '' : ' hidden'}>${t(L.more, { n: games.length })}</button><p id="none" hidden>${L.none}</p></section>
<section class="wrap"><div class="head"><h2>${L.latest}</h2><a href="${L.article}">${L.allArticles}</a></div><ul class="posts">${articles.slice(0, 4).map(post).join('')}</ul></section>${S ? `
<section class="wrap prose"><h2>${S.introTitle}</h2>${S.intro.map((p) => `<p>${e(t(p, { n: games.length }))}</p>`).join('')}<ul class="links">${hubLinks(hubs)}</ul>${S.faq.map(([q, x]) => `<h3>${e(q)}</h3><p>${e(x)}</p>`).join('')}</section>` : ''}`,
  });
  await write({
    path: L.article, nav: L.article, title: `${L.listTitle} | ${cfg.name}`, desc: L.listDesc, mod: newest(articles, 'date'),
    ld: S && [trail([L.articles, L.article]), list(P ? articles.slice(0, 50) : articles, postUrl, 'title')],
    body: `<section class="wrap"><div class="head"><h1>${L.latest}</h1><span>${t(L.articleCount, { n: articles.length })}</span></div><ul class="posts${view ? ' short' : ''}">${articles.slice(0, view ? 72 : undefined).map(post).join('')}</ul>${view ? `<button class="more" data-buka>Tampilkan lebih banyak</button><div class="az-list"><h2>Panduan lainnya</h2><ul>${articles.slice(72).map((a) => `<li><a href="${postUrl(a)}">${e(a.title)}</a></li>`).join('')}</ul></div>` : ''}</section>`,
  });
  await write({
    path: L.about, nav: L.about, title: `${L.aboutNav} | ${cfg.name}`, desc: t(L.aboutDesc), ld: S && [org, trail([L.aboutNav, L.about])],
    body: `<section class="wrap prose"><h1>${t(L.aboutTitle)}</h1>${L.aboutText.map((p) => `<p>${t(p)}</p>`).join('')}</section>`,
  });

  for (const x of hubs) {
    const own = x.games, slugs = new Set(own.map(gameUrl));
    const reads = articles.filter((a) => slugs.has(a.links?.find((l) => l.url.startsWith('/game/'))?.url)).slice(0, 6);
    await write({
      path: x.url, nav: '/#game', title: `${x.title} | ${cfg.name}`, desc: t(x.desc, { n: own.length }), mod: newest(own, 'addedAt'),
      ld: [{ '@type': 'CollectionPage', name: x.h1, url: abs(x.url), inLanguage: L.lang, isPartOf: { '@id': `${cfg.siteUrl}/#site` } }, trail([x.h1, x.url]), list(own, gameUrl, 'name')],
      body: `<section class="wrap">${crumb([x.h1])}<div class="head"><h1>${e(x.h1)}</h1><span>${t(L.count, { n: own.length })}</span></div><p class="note">${e(x.text)}</p><ul class="${view ? 'wall' : 'grid'}">${own.map((g) => (view ? view.tile(g) : tile(g))).join('')}</ul></section>${reads.length ? `
<section class="wrap"><div class="head"><h2>${L.readAlso}</h2><a href="${L.article}">${L.allArticles}</a></div><ul class="posts">${reads.map(post).join('')}</ul></section>` : ''}
<section class="wrap prose"><h2>${L.category}</h2><ul class="links">${hubLinks(hubs.filter((y) => y !== x))}</ul></section>`,
    });
  }

  // Bài cùng thể loại lên trước, bắt đầu từ vị trí khác nhau theo từng game để bài nào cũng được dẫn tới.
  const genre = new Map(articles.map((a) => [a, games.find((g) => a.links?.some((l) => l.url === gameUrl(g)))?.category]));
  const near = (g, list) => { const kin = list.filter((a) => g && genre.get(a) === g.category); return [...tetap(g?.slug ?? '', kin), ...tetap(g?.slug ?? '', list.filter((a) => !kin.includes(a)))]; };

  const out_ = 'target="_blank" rel="noopener"';
  const visit = (g) => `<a class="btn alt" data-play href="${e(g.play)}" ${out_}>${t(L.visit, { host: e(new URL(g.play).host) })}</a>`;
  const stage = (g) => {
    if (view) return view.stage(g);
    const art = `${g.m ? ` style="--p:url('${e(g.m)}')"` : ''}>${cover(g.slug, g.name, g.m, true, S && t(S.coverAlt, g))}`;
    if (!g.embed) return g.play ? `<div class="stage"><div class="poster"${art}<a class="btn big" data-play href="${e(g.play)}" ${out_}>${L.play}</a><p>${t(L.opens, { host: e(new URL(g.play).host) })}${g.note ? `<br><strong>${e(g.note)}</strong>` : ''}</p></div></div>` : `<div class="stage"><div class="poster"${art}</div></div>`;
    return `<div class="stage frame"><div class="poster"${art}<a class="btn big" id="main" href="${e(g.play)}"${g.dalam ? '' : ` ${out_}`}>${L.play}</a></div><iframe id="play" hidden data-src="${e(g.embed)}" title="${e(g.name)}" allow="autoplay; fullscreen; gamepad; screen-wake-lock${g.camera ? '; camera' : ''}" allowfullscreen></iframe><div class="under"><strong>${e(g.name)}</strong><button class="btn" id="full" hidden data-x="${L.exit}">${L.full}</button></div></div>`;
  };
  for (const g of games) {
    for (const u of [g.play, g.embed]) if (u && !/^https:\/\//.test(u)) throw new Error(`${site}: link game phải là https: ${g.slug}`);
    const about = (a) => a.links?.some((l) => l.url === gameUrl(g));
    const same = [...tetap(g.slug, games.filter((x) => x !== g && x.category === g.category)), ...tetap(g.slug, games.filter((x) => x.category !== g.category))].slice(0, 8);
    await write({
      path: gameUrl(g), nav: '/#game', game: g.slug, title: `${S ? t(g.name.length > 20 ? S.longTitle : g.embed ? S.freeTitle : S.gameTitle, { name: g.name, kw: S.cats[g.category]?.h1 ?? `${g.category}${S.kw}` }) : g.name} | ${cfg.name}`, mod: iso(g.addedAt),
      ld: S && [{ '@type': 'VideoGame', name: g.name, url: abs(gameUrl(g)), description: g.excerpt, image: g.m ? abs(g.m) : undefined, genre: g.category, gamePlatform: P ? view.platforms(g).map((p) => ({ Web: 'Web browser', Mobile: 'Mobile device' })[p] ?? p) : 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any', sameAs: g.play, author: g.developer ? { '@type': 'Organization', name: g.developer } : undefined, offers: g.embed ? { '@type': 'Offer', price: '0', priceCurrency: S.currency, availability: 'https://schema.org/InStock' } : undefined }, trail([g.category, catUrl(g.category)], [g.name, gameUrl(g)])],
      desc: g.excerpt || t(L.gameDesc, { name: g.name, cat: g.category.toLowerCase() }), image: P && !/^https:/.test(g.m) ? g.l || g.m : g.m, og: g.og,
      body: view ? view.game(g, { crumb: crumb([g.category, catUrl(g.category)], [g.name]), stage: stage(g), guide: articles.find(about), reads: [...articles.filter(about), ...near(g, articles.filter((a) => !about(a)))].slice(0, 4).map(post).join('') }) + blogDi(g) : `<div class="wrap layout"><div>${crumb([g.category, catUrl(g.category)], [g.name])}
${stage(g)}
<div class="info"><h1>${e(g.name)}</h1>${g.excerpt ? `<p>${e(g.excerpt)}</p>` : ''}${g.embed ? `<p>${visit(g)}</p>` : ''}${g.about ? g.about.split('\n\n').map((p) => `<p>${e(p)}</p>`).join('') : ''}${g.how ? `<h2>${L.how}</h2><ol>${g.how.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : ''}${g.developer ? `<h2>${L.maker}</h2><p>${t(L.madeBy, { dev: e(g.developer) })}</p>` : ''}${hubs.some((x) => x.games.includes(g)) ? `<h2>${S.moreTitle}</h2><ul class="links">${hubLinks(hubs.filter((x) => x.games.includes(g)))}</ul>` : ''}</div>
<h2>${L.readAlso}</h2><ul class="posts">${[...articles.filter(about), ...tetap(g.slug, articles.filter((a) => !about(a)))].slice(0, 2).map(post).join('')}</ul></div>
<aside><h2>${L.similar}</h2><ul class="side">${same.map(tile).join('')}</ul></aside></div>`,
    });
  }

  const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const gameOf = (a) => a.links?.map((l) => games.find((g) => l.url === gameUrl(g))).find(Boolean) ?? games.find((g) => new RegExp(`(^| )${plain(g.name)}(?! \\d)( |$)`, 'u').test(plain(a.title)));
  const para = (p) => { const [, h, x] = p.match(/^(##|###) (.+)$/) ?? []; return h ? `<h${h.length}>${e(x)}</h${h.length}>` : `<p>${e(p)}</p>`; };
  // Các dòng "1. ", "2. " liền nhau thành danh sách có thứ tự.
  const prose = (body) => {
    if (!S) return body.map(para).join('');
    const html = [];
    for (let i = 0; i < body.length;) {
      const steps = [];
      while (i < body.length && body[i].startsWith(`${steps.length + 1}. `)) steps.push(body[i++].replace(/^\d+\. /, ''));
      html.push(steps.length ? `<ol>${steps.map((x) => `<li>${e(x)}</li>`).join('')}</ol>` : para(body[i++]));
    }
    return html.join('');
  };
  if (view) {
    const az = Object.entries(Object.groupBy([...games].sort((a, b) => a.name.localeCompare(b.name, L.lang)), (g) => { const c = g.name.normalize('NFD')[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; })).sort(([a], [b]) => a.localeCompare(b));
    await write({
      path: '/semua-game/', title: `Daftar Semua Game A–Z | ${cfg.name}`, desc: `Daftar lengkap ${games.length} game Indonesia dan Malaysia dari A sampai Z: simulator, tycoon, horor, memasak, balapan, dan edukasi. Pilih huruf lalu langsung main.`, mod: games.map((g) => iso(g.addedAt)).sort().at(-1),
      ld: [trail(['Semua game', '/semua-game/'])],
      body: `<section class="wrap az-list">${crumb(['Semua game'])}<h1>Semua game A–Z</h1><p class="links">${az.map(([c]) => `<a href="#h-${c === '#' ? '0' : c}">${c}</a>`).join(' ')}</p>${az.map(([c, gs]) => `<h2 id="h-${c === '#' ? '0' : c}">${c}</h2><ul>${gs.map((g) => `<li><a href="${gameUrl(g)}">${e(g.name)}</a> <small>${e(g.category)}</small></li>`).join('')}</ul>`).join('')}</section>`,
    });
  }
  for (const a of articles) {
    if (blog?.ganti.has(a.slug)) continue; // đã được bài Blog nâng cấp ngay tại địa chỉ này
    const g = gameOf(a);
    const links = (a.links ?? []).filter((l) => safe(l.url));
    await write({
      path: `${L.article}${a.slug}/`, nav: L.article, title: S ? `${a.title.replace(/（[\x20-\x7e]+）$/, '')} | ${cfg.name}` : `${a.title} | ${cfg.name}`, desc: a.excerpt, image: a.m, date: iso(a.date), mod: iso(a.date),
      ld: S && [{ '@type': 'BlogPosting', headline: a.title, description: a.excerpt, image: a.m ? abs(a.m) : undefined, datePublished: iso(a.date), inLanguage: L.lang, mainEntityOfPage: abs(postUrl(a)), author: org, publisher: org, about: g ? { '@type': 'VideoGame', name: g.name, url: abs(gameUrl(g)) } : undefined }, trail([L.articles, L.article], [a.title, postUrl(a)]), ...(a.faq ? [{ '@type': 'FAQPage', mainEntity: a.faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : [])],
      body: `<article class="wrap article">${crumb([L.articles, L.article], [a.title])}<h1>${e(a.title)}</h1><time datetime="${e(a.date)}">${day(a.date)}</time>${a.m ? cover(a.slug, a.title, a.m, true, S && a.title) : ''}${a.excerpt ? `<p class="lead">${e(a.excerpt)}</p>` : ''}${prose(a.body ?? [])}${view && g ? view.shots(g) : ''}${a.faq ? `<h2>Pertanyaan umum</h2>${a.faq.map((x) => `<h3>${e(x.q)}</h3><p>${e(x.a)}</p>`).join('')}` : ''}${links.length ? `<h2>${L.links}</h2><ul class="links">${links.map((l) => `<li><a href="${e(l.url)}"${l.url.startsWith('/') ? '' : ` ${out_}`}>${e(l.text)}</a></li>`).join('')}</ul>` : ''}<div class="acts">${g?.play ? `<a class="btn big" href="${gameUrl(g)}${g.embed ? '#main' : ''}">${e(t(L.heroPlay, g))}</a>` : ''}${view && g ? view.threads(g, postUrl(a)) : ''}<a class="btn alt" href="/#game">${L.seeGames}</a></div>${view && g ? view.komentar(g) : ''}</article>
<section class="wrap"><div class="head"><h2>${L.otherArticles}</h2><a href="${L.article}">${L.allArticles}</a></div><ul class="posts">${(P ? near(g, articles.filter((x) => x !== a)).slice(0, 4) : tetap(a.slug, articles.filter((x) => x !== a)).slice(0, 3)).map(post).join('')}</ul></section>`,
    });
  }

  await writeFile(path.join(out, '404.html'), await page({ path: '/404', title: `${L.lost} | ${cfg.name}`, desc: '', body: `<section class="wrap prose"><h1>${L.lost}</h1><p>${L.lostText} <a href="/">${L.seeGames}</a></p></section>` }));
  const urlset = (l) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${S ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>${l.map(({ u, mod, image }) => `<url><loc>${cfg.siteUrl}${u}</loc>${S && mod ? `<lastmod>${e(mod)}</lastmod>` : ''}${S && image ? `<image:image><image:loc>${e(abs(image))}</image:loc></image:image>` : ''}</url>`).join('')}</urlset>\n`;
  const petaBlog = urls.filter((x) => x.peta === 'blog');
  if (petaBlog.length) { // có Blog thì sitemap.xml là mục lục, trỏ tới hai sitemap con
    const con = { 'sitemap-utama.xml': urls.filter((x) => !x.peta), 'sitemap-blog.xml': petaBlog };
    for (const [f, l] of Object.entries(con)) await writeFile(path.join(out, f), urlset(l));
    await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.entries(con).map(([f, l]) => `<sitemap><loc>${cfg.siteUrl}/${f}</loc><lastmod>${e(newest(l, 'mod') ?? new Date().toISOString())}</lastmod></sitemap>`).join('')}</sitemapindex>\n`);
  } else await writeFile(path.join(out, 'sitemap.xml'), urlset(urls));
  await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${cfg.siteUrl}/sitemap.xml\n`);
  console.log(`${Math.round(performance.now() / 1000)}s ${site}: ${games.length} game, ${articles.length} bài,${blog ? ` ${blog.posts.length} bài Blog,` : ''} ${urls.length} trang, ${jobs.size} ảnh`);
}

const pick = process.argv.slice(2);
for (const s of pick) if (!sites[s]) throw new Error(`Không có trang "${s}". Chọn: ${Object.keys(sites).join(', ')}`);
await Promise.all((pick.length ? pick : Object.keys(sites)).map(build));
