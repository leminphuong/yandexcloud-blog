// Dựng trang tĩnh vào dist/<mã>/. "node build.mjs" dựng cả bốn, "node build.mjs id jp" dựng vài trang.
// Game, bài viết, ảnh và chữ dịch lấy từ repo lapakgim: thư mục nguon/, hoặc đường dẫn trong biến NGUON.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import sites, { chu } from './config.mjs';

const src = path.resolve(process.env.NGUON || 'nguon');
if (!existsSync(path.join(src, 'locales.mjs'))) throw new Error(`Không thấy mã nguồn lapakgim ở ${src}. Xem README.md, mục "Chạy thử trên máy".`);
const load = async (f) => (await import(pathToFileURL(path.join(src, f)).href));
const read = async (f) => JSON.parse(await readFile(path.join(src, 'data', f), 'utf8'));
const locales = (await load('locales.mjs')).default;
const extra = JSON.parse(await readFile('them/games.json', 'utf8'));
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
  const L = { ...locales[site], ...chu[site] };
  const from = site === 'id' ? base.default : base.sites[site];
  const cfg = { ...sites[site], name: sites[site].name || from.name, tagline: sites[site].tagline || from.tagline };
  const t = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k === 'name' ? v?.name ?? cfg.name : v?.[k] ?? m));
  const day = (d) => (Number.isNaN(Date.parse(d)) ? '' : new Date(d).toLocaleDateString(L.date, { day: 'numeric', month: 'long', year: 'numeric', timeZone: L.zone }));

  const { updatedAt, games: synced, articles: posts } = await read(site === 'id' ? 'content.json' : `${site}.json`);
  const own = site === 'id' ? await read('own.json') : [];
  const ownPosts = site === 'id' ? await read('own-articles.json') : [];
  const games = [...own, ...synced.filter((g) => !own.some((o) => o.slug === g.slug))];
  // Game thêm bằng them.mjs: chèn theo ngày; lapakgim có cùng game thì dùng bản của lapakgim.
  for (const g of extra[site].filter((x) => !games.some((o) => o.slug === x.slug))) {
    const at = games.findIndex((o) => Date.parse(o.addedAt) <= Date.parse(g.addedAt));
    games.splice(at < 0 ? games.length : at, 0, { ...g });
  }
  const gameUrl = (g) => `/game/${g.slug}/`;
  const articles = [...ownPosts, ...posts.filter((a) => !ownPosts.some((o) => o.slug === a.slug))]
    .map((a) => ({ ...a, image: a.image || games.find((g) => g.image && a.links?.some((l) => l.url === g.play || l.url === gameUrl(g)))?.image }))
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  for (const x of [...games, ...articles]) if (!/^[a-z0-9-]+$/.test(x.slug)) throw new Error(`${site}: slug sai "${x.slug}"`);

  const out = path.resolve('dist', site);
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, 'i'), { recursive: true });
  const hash = {};
  for (const f of ['app.js', 'style.css']) {
    let text = await readFile(path.join('static', f), 'utf8');
    if (f === 'style.css') text += `:root{--font:"Plus Jakarta Sans",${L.font ? `"${L.font}",` : ''}system-ui,"Segoe UI",Roboto,sans-serif}${{ th: 'h1,h2,h3{letter-spacing:0;line-height:1.5}strong,.btn,.go{line-height:1.55!important}', id: '' }[site] ?? 'h1,h2,h3{letter-spacing:0;line-height:1.4}'}\n`;
    hash[f] = `/${f}?v=${createHash('sha256').update(text).digest('hex').slice(0, 8)}`;
    await writeFile(path.join(out, f), text);
  }
  await copyFile('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', path.join(out, 'font.woff2'));
  await copyFile(path.join(src, 'static/icon.svg'), path.join(out, 'icon.svg'));

  // Ảnh thu nhỏ webp đúng cỡ hiển thị. Tên có mã nội dung nên trình duyệt giữ lâu được.
  const jobs = new Map();
  const pic = async (image, w, h) => {
    if (!image) return '';
    if (/^https:\/\//.test(image)) return image;
    const file = image.startsWith('/anh/') ? path.join('them', image) : path.join(src, 'static', image.split('?')[0]);
    if (!existsSync(file)) return '';
    const key = `${image}|${w}|${h}`;
    if (!jobs.has(key)) {
      jobs.set(key, (async () => {
        const buf = await sharp(file).resize(w, h, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
        const name = `/i/${path.parse(file).name}-${w}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
        await writeFile(path.join(out, name), buf);
        return name;
      })());
    }
    return jobs.get(key);
  };
  for (const g of games) [g.s, g.m] = await Promise.all([pic(g.image, 320, 320), pic(g.image, 512, 512)]);
  for (const a of articles) [a.s, a.m] = await Promise.all([pic(a.image, 480, 300), pic(a.image, 1080, 608)]);
  for (const s of [180, 192, 512]) await sharp(path.join(src, 'static/icon.svg'), { density: 1200 }).resize(s).flatten({ background: '#ffc83d' }).png().toFile(path.join(out, `icon-${s}.png`));
  await writeFile(path.join(out, 'app.webmanifest'), JSON.stringify({ name: cfg.name, short_name: cfg.name, lang: L.lang, start_url: '/', display: 'standalone', background_color: '#15131c', theme_color: '#15131c', icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }));

  const share = async (p, image, og) => {
    const slug = p.startsWith('/game/') && p.split('/')[2];
    if (og) await mkdir(path.join(out, 'og'), { recursive: true }).then(() => copyFile(path.join('them', og), path.join(out, 'og', path.basename(og))));
    const jpg = og ? path.basename(og, '.jpg') : [slug && `${slug}-${site}`, slug && slug, !image && `home-${site}`].find((n) => n && existsSync(path.join(src, 'static/og', `${n}.jpg`)));
    if (jpg) {
      await mkdir(path.join(out, 'og'), { recursive: true });
      if (!og) await copyFile(path.join(src, 'static/og', `${jpg}.jpg`), path.join(out, 'og', `${jpg}.jpg`));
      return `<meta property="og:image" content="${cfg.siteUrl}/og/${jpg}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
    }
    return image ? `<meta property="og:image" content="${e(new URL(image, cfg.siteUrl).href)}">` : '';
  };

  const cover = (slug, label, image, eager) =>
    `<span class="cover" style="--h:${hue(slug)}"><b aria-hidden="true">${e(label)}</b>${image ? `<img src="${e(image)}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
  const tile = (g) =>
    `<li data-slug="${g.slug}" data-cat="${e(g.category)}" data-name="${e(`${g.name} ${g.slug.replaceAll('-', ' ')}`)}"><a class="tile" href="${gameUrl(g)}">${cover(g.slug, g.name, g.s)}<strong>${e(g.name)}</strong><small>${e(g.category)}</small></a></li>`;
  const feat = (g, i) =>
    `<li><a href="${gameUrl(g)}${g.embed ? '#main' : ''}">${cover(g.slug, g.name, g.m, i < 2)}<span class="cap"><span><strong>${e(g.name)}</strong><small>${e(g.category)}</small></span><span class="go">${L.go}</span></span></a></li>`;
  const post = (a) =>
    `<li><a class="post" href="${L.article}${a.slug}/">${cover(a.slug, a.title, a.s)}<time datetime="${e(a.date)}">${day(a.date)}</time><strong>${e(a.title)}</strong></a></li>`;
  const crumb = (...x) => `<nav class="crumb" aria-label="Breadcrumb"><a href="/">${L.home}</a>${x.map(([n, h]) => ` › ${h ? `<a href="${e(h)}">${e(n)}</a>` : `<span aria-current="page">${e(n)}</span>`}`).join('')}</nav>`;
  const cats = [...new Set(games.map((g) => g.category))];

  const analytics = cfg.analyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.analyticsId}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${cfg.analyticsId}');</script>` : '';
  const page = async ({ path: p, title, desc, nav, body, image, game, og }) => {
    const cur = (h) => (nav === h ? ' aria-current="page"' : '');
    const tab = (h, i, n, x = '') => `<a href="${h}"${cur(h)}${x}><svg viewBox="0 0 24 24" aria-hidden="true">${icon[i]}</svg>${n}</a>`;
    return `<!doctype html>
<html lang="${L.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${analytics}
<title>${e(title)}</title><meta name="description" content="${e(desc)}">${p === '/404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(cfg.siteUrl + p)}">`}<meta name="theme-color" content="#15131c">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="${e(cfg.name)}"><meta property="og:url" content="${cfg.siteUrl}${p}">${await share(p, image, og)}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/app.webmanifest"><link rel="preload" href="/font.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${hash['style.css']}"></head>
<body${game ? ` data-game="${game}"` : ''}><a class="skip" href="#isi">${L.skip}</a>
<header><div class="wrap bar"><a class="brand" href="/"><img src="/icon.svg" width="36" height="36" alt=""><span>${e(cfg.name)}<small>${e(cfg.tagline)}</small></span></a>
<form action="/" role="search"><input type="search" name="q" placeholder="${L.search}…" aria-label="${L.search}" autocomplete="off" enterkeyhint="search"></form>
<nav class="top" aria-label="${L.nav}"><a href="/"${cur('/')}>${L.home}</a><a href="/#game"${cur('/#game')}>${L.games}</a><a href="${L.article}"${cur(L.article)}>${L.articles}</a></nav></div></header>
<main id="isi">${body}</main>
<footer><div class="wrap"><div class="cols"><div><h2>${e(cfg.name)}</h2><p>${t(L.footer)}</p></div>
<div><h2>${L.games}</h2><ul>${cats.map((c) => `<li><a href="/?k=${encodeURIComponent(c)}">${e(c)}</a></li>`).join('')}</ul></div>
<div><h2>${L.info}</h2><ul><li><a href="${L.article}">${L.allArticles}</a></li><li><a href="${L.about}">${L.aboutNav}</a></li><li><a href="/sitemap.xml">${L.sitemap}</a></li></ul></div></div>
<p class="copy">${t(L.copy, { date: day(updatedAt) })}</p></div></footer>
<nav class="tabs" aria-label="${L.nav}">${tab('/', 'home', L.home)}${tab('/#game', 'games', L.games)}${tab('/?q=', 'find', L.searchTab ?? L.search, ' id="find"')}${tab(L.article, 'read', L.articles)}</nav>
<script src="${hash['app.js']}" defer></script></body></html>`;
  };
  const urls = [];
  const write = async (p) => {
    const dir = path.join(out, p.path);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), await page(p));
    urls.push(p.path);
  };

  await write({
    path: '/', nav: '/', title: `${cfg.name} | ${cfg.tagline}`, desc: t(L.homeDesc, { n: games.length }),
    body: `<section class="wrap first"><h1>${L.hero}</h1><ul class="row feat" aria-label="${L.fresh2}">${games.slice(0, 5).map(feat).join('')}</ul></section>
<section class="wrap" id="recent" hidden><div class="head"><h2>${L.recent}</h2></div><ul class="row"></ul></section>
<section class="wrap" id="game"><div class="head"><h2>${L.allGames}</h2><span id="count" data-t="${L.count}" aria-live="polite">${t(L.count, { n: games.length })}</span></div>
<div class="row chips" role="group" aria-label="${L.category}"><button aria-pressed="true" data-f="">${L.all}</button>${cats.map((c) => `<button aria-pressed="false" data-f="${e(c)}">${e(c)}</button>`).join('')}</div>
<ul class="grid${games.length > 18 ? ' short' : ''}" id="grid">${[...games.slice(5), ...games.slice(0, 5)].map(tile).join('')}</ul><button class="more" id="more"${games.length > 18 ? '' : ' hidden'}>${t(L.more, { n: games.length })}</button><p id="none" hidden>${L.none}</p></section>
<section class="wrap"><div class="head"><h2>${L.latest}</h2><a href="${L.article}">${L.allArticles}</a></div><ul class="posts">${articles.slice(0, 4).map(post).join('')}</ul></section>`,
  });
  await write({
    path: L.article, nav: L.article, title: `${L.listTitle} | ${cfg.name}`, desc: L.listDesc,
    body: `<section class="wrap"><div class="head"><h1>${L.latest}</h1><span>${t(L.articleCount, { n: articles.length })}</span></div><ul class="posts">${articles.map(post).join('')}</ul></section>`,
  });
  await write({
    path: L.about, nav: L.about, title: `${L.aboutNav} | ${cfg.name}`, desc: t(L.aboutDesc),
    body: `<section class="wrap prose"><h1>${t(L.aboutTitle)}</h1>${L.aboutText.map((p) => `<p>${t(p)}</p>`).join('')}</section>`,
  });

  const out_ = 'target="_blank" rel="noopener"';
  const visit = (g) => `<a class="btn alt" data-play href="${e(g.play)}" ${out_}>${t(L.visit, { host: e(new URL(g.play).host) })}</a>`;
  const stage = (g) => {
    const art = `${g.m ? ` style="--p:url('${e(g.m)}')"` : ''}>${cover(g.slug, g.name, g.m, true)}`;
    if (!g.embed) return g.play ? `<div class="stage"><div class="poster"${art}<a class="btn big" data-play href="${e(g.play)}" ${out_}>${L.play}</a><p>${t(L.opens, { host: e(new URL(g.play).host) })}</p></div></div>` : `<div class="stage"><div class="poster"${art}</div></div>`;
    return `<div class="stage frame"><div class="poster"${art}<a class="btn big" id="main" href="${e(g.play)}" ${out_}>${L.play}</a></div><iframe id="play" hidden data-src="${e(g.embed)}" title="${e(g.name)}" allow="autoplay; fullscreen; gamepad; screen-wake-lock${g.camera ? '; camera' : ''}" allowfullscreen></iframe><div class="under"><strong>${e(g.name)}</strong><button class="btn" id="full" hidden data-x="${L.exit}">${L.full}</button></div></div>`;
  };
  for (const g of games) {
    for (const u of [g.play, g.embed]) if (u && !/^https:\/\//.test(u)) throw new Error(`${site}: link game phải là https: ${g.slug}`);
    const about = (a) => a.links?.some((l) => l.url === gameUrl(g));
    const same = [...games.filter((x) => x !== g && x.category === g.category), ...games.filter((x) => x.category !== g.category)].slice(0, 8);
    await write({
      path: gameUrl(g), nav: '/#game', game: g.slug, title: `${g.name} | ${cfg.name}`, desc: g.excerpt || t(L.gameDesc, { name: g.name, cat: g.category.toLowerCase() }), image: g.m, og: g.og,
      body: `<div class="wrap layout"><div>${crumb([g.category, `/?k=${encodeURIComponent(g.category)}`], [g.name])}
${stage(g)}
<div class="info"><h1>${e(g.name)}</h1>${g.excerpt ? `<p>${e(g.excerpt)}</p>` : ''}${g.embed ? `<p>${visit(g)}</p>` : ''}${g.about ? g.about.split('\n\n').map((p) => `<p>${e(p)}</p>`).join('') : ''}${g.how ? `<h2>${L.how}</h2><ol>${g.how.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : ''}${g.developer ? `<h2>${L.maker}</h2><p>${t(L.madeBy, { dev: e(g.developer) })}</p>` : ''}</div>
<h2>${L.readAlso}</h2><ul class="posts">${[...articles.filter(about), ...articles.filter((a) => !about(a))].slice(0, 2).map(post).join('')}</ul></div>
<aside><h2>${L.similar}</h2><ul class="side">${same.map(tile).join('')}</ul></aside></div>`,
    });
  }

  const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const gameOf = (a) => a.links?.map((l) => games.find((g) => l.url === gameUrl(g))).find(Boolean) ?? games.find((g) => new RegExp(`(^| )${plain(g.name)}(?! \\d)( |$)`, 'u').test(plain(a.title)));
  const para = (p) => { const [, h, x] = p.match(/^(##|###) (.+)$/) ?? []; return h ? `<h${h.length}>${e(x)}</h${h.length}>` : `<p>${e(p)}</p>`; };
  for (const a of articles) {
    const g = gameOf(a);
    const links = (a.links ?? []).filter((l) => safe(l.url));
    await write({
      path: `${L.article}${a.slug}/`, nav: L.article, title: `${a.title} | ${cfg.name}`, desc: a.excerpt, image: a.m,
      body: `<article class="wrap article">${crumb([L.articles, L.article], [a.title])}<h1>${e(a.title)}</h1><time datetime="${e(a.date)}">${day(a.date)}</time>${a.m ? cover(a.slug, a.title, a.m, true) : ''}${a.excerpt ? `<p class="lead">${e(a.excerpt)}</p>` : ''}${(a.body ?? []).map(para).join('')}${links.length ? `<h2>${L.links}</h2><ul class="links">${links.map((l) => `<li><a href="${e(l.url)}"${l.url.startsWith('/') ? '' : ` ${out_}`}>${e(l.text)}</a></li>`).join('')}</ul>` : ''}<div class="acts">${g?.play ? `<a class="btn big" href="${gameUrl(g)}${g.embed ? '#main' : ''}">${e(t(L.heroPlay, g))}</a>` : ''}<a class="btn alt" href="/#game">${L.seeGames}</a></div></article>
<section class="wrap"><div class="head"><h2>${L.otherArticles}</h2><a href="${L.article}">${L.allArticles}</a></div><ul class="posts">${articles.filter((x) => x !== a).slice(0, 3).map(post).join('')}</ul></section>`,
    });
  }

  await writeFile(path.join(out, '404.html'), await page({ path: '/404', title: `${L.lost} | ${cfg.name}`, desc: '', body: `<section class="wrap prose"><h1>${L.lost}</h1><p>${L.lostText} <a href="/">${L.seeGames}</a></p></section>` }));
  await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${cfg.siteUrl}${u}</loc></url>`).join('')}</urlset>\n`);
  await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${cfg.siteUrl}/sitemap.xml\n`);
  console.log(`${site}: ${games.length} game, ${articles.length} bài, ${urls.length} trang, ${jobs.size} ảnh`);
}

const pick = process.argv.slice(2);
for (const s of pick) if (!sites[s]) throw new Error(`Không có trang "${s}". Chọn: ${Object.keys(sites).join(', ')}`);
await Promise.all((pick.length ? pick : Object.keys(sites)).map(build));
