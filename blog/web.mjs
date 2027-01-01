// Dựng các trang /blog/ trong build.mjs. Chỉ chạy khi settings.publik = true, hoặc BLOG_PRATINJAU=1 để xem thử (mọi trang noindex, kèm bản nháp).
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { luuAnh } from '../luu-anh.mjs';
import { akar } from './data.mjs';
import * as kho from './kho.mjs';
import { e, hitungKata, html, label, slugify } from './md.mjs';

const MIN_TAG = 4;
export async function siapkan({ games }) {
  const set = kho.settings(), pratinjau = process.env.BLOG_PRATINJAU === '1';
  if (!set.publik && !pratinjau) return null;
  const bySlug = new Map(games.map((g) => [g.slug, g]));
  const posts = kho.semua().filter((p) => p.language === set.bahasa && p.content && (pratinjau ? p.status !== 'Archived' : kho.tayang(p)))
    .map((p) => ({ ...p, date: p.published_at ?? p.updated_at, url: kho.alamat(p), game_ids: p.game_ids.filter((s) => bySlug.has(s)) }))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id));
  if (!posts.length) return null;
  const perGame = new Map();
  for (const p of posts) for (const s of p.game_ids) perGame.set(s, [...(perGame.get(s) ?? []), p]);
  const urut = { guide: 0, overview: 1, tips: 2, news: 3, viral: 4, best: 5, genre: 6, device: 7 };
  const tentang = (g, n = 4) => [...(perGame.get(g.slug) ?? [])].sort((a, b) => a.game_ids.length - b.game_ids.length || urut[a.article_type] - urut[b.article_type]).slice(0, n);
  return { set, pratinjau, posts, bySlug, perGame, tentang, ganti: new Map(posts.filter((p) => p.replaces).map((p) => [p.replaces, p])) };
}

// Ảnh đại diện riêng của từng bài: một game thì dùng ảnh ngang của game, nhiều game thì ghép bốn bìa đầu.
async function gambar(B, out) {
  await mkdir(path.join(out, 'i'), { recursive: true });
  const simpan = async (buf, n) => { const f = `/i/${n}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`; await writeFile(path.join(out, f), buf); return f; };
  const antre = [...B.posts];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p; (p = antre.pop());) {
      const gs = p.game_ids.map((s) => B.bySlug.get(s)), lokal = (u) => u && !/^https:/.test(u) && path.join(out, u);
      let buf;
      if (p.featured_image?.startsWith('/anh/')) buf = await sharp(path.join(akar, 'them', p.featured_image)).resize(1080, 608, { fit: 'cover' }).webp({ quality: 74 }).toBuffer();
      else if (gs.length < 3) { const f = lokal(gs[0]?.l || gs[0]?.m); if (f) buf = await luuAnh(`#${path.basename(f)}`, 'blog', () => sharp(f).resize(1080, 608, { fit: 'cover' }).webp({ quality: 74 }).toBuffer()); } else {
        const k = gs.map((g) => lokal(g.k)).filter(Boolean).slice(0, 4), w = Math.ceil(1080 / k.length);
        if (k.length) buf = await luuAnh(`#${k.map((f) => path.basename(f))}`, 'blog ghép', async () => {
        const potong = await Promise.all(k.map(async (f, i) => ({ input: await sharp(f).resize(w - (i ? 4 : 0), 608, { fit: 'cover' }).toBuffer(), left: i * w + (i ? 4 : 0), top: 0 })));
          return sharp({ create: { width: w * k.length, height: 608, channels: 3, background: '#0c0d11' } }).composite(potong).webp({ quality: 74 }).toBuffer();
        });
      }
      if (!buf) continue;
      p.m = await simpan(buf, `blog-${p.id.slice(0, 60)}`);
      p.s = await simpan(await luuAnh(`#${p.m}`, 'blog-s', () => sharp(buf).resize(480, 270, { fit: 'cover' }).webp({ quality: 70 }).toBuffer()), `blog-${p.id.slice(0, 60)}-s`);
    }
  }));
}

export async function bangun(B, { write, cfg, L, crumb, trail, org, abs, cover, day, hubs, catUrl, gameUrl, view, out }) {
  const { posts, set, bySlug } = B, cats = kho.kategori(), penulis = new Map(kho.daftar('authors').map((a) => [a.id, a])), P = set.per_halaman;
  await gambar(B, out);
  const aset = {};
  for (const f of ['blog.css', 'blog.js']) { const t = await readFile(path.join(akar, 'blog/static', f)); aset[f] = `/${f}?v=${createHash('sha256').update(t).digest('hex').slice(0, 8)}`; await writeFile(path.join(out, f), t); }
  const kepala = `<link rel="stylesheet" href="${aset['blog.css']}"><link rel="alternate" type="application/rss+xml" title="${e(cfg.name)} Blog" href="/blog/rss.xml"><script src="${aset['blog.js']}" defer></script>`;
  const cat = new Map(cats.map((c) => [c.slug, c])), isi = (c) => posts.filter((p) => p.category === c), ada = cats.filter((c) => isi(c.slug).length);
  const hitung = new Map(); for (const p of posts) for (const t of p.tags) hitung.set(slugify(t), { n: (hitung.get(slugify(t))?.n ?? 0) + 1, t });
  const tags = [...hitung].filter(([, x]) => x.n >= MIN_TAG).sort((a, b) => b[1].n - a[1].n), tagAda = new Set(tags.map(([s]) => s));
  const tagUl = (l) => (l.length ? `<ul class="bl-tag">${l.map(([s, x]) => `<li><a href="/blog/tag/${s}/">${e(x.t)}</a></li>`).join('')}</ul>` : '');
  const kartuPos = (p) => `<li><a class="post" href="${p.url}">${cover(p.slug, p.title, p.s, false)}<span class="bl-kat">${e(cat.get(p.category)?.name ?? '')}</span><time datetime="${e(p.date)}">${day(p.date)} · ${p.reading_time} menit baca</time><strong>${e(p.title)}</strong></a></li>`;
  const ulPos = (l) => `<ul class="posts">${l.map(kartuPos).join('')}</ul>`;
  const nav = (kini) => `<ul class="bl-nav"><li><a href="/blog/"${kini === '' ? ' aria-current="page"' : ''}>Semua</a></li>${ada.map((c) => `<li><a href="/blog/${c.slug}/"${kini === c.slug ? ' aria-current="page"' : ''}>${e(c.nav)}</a></li>`).join('')}</ul>`;
  const hal = (dasar, n, N) => (N < 2 ? '' : `<nav class="bl-hal" aria-label="Halaman">${n > 1 ? `<a href="${n === 2 ? dasar : `${dasar}halaman/${n - 1}/`}" rel="prev" aria-label="Halaman sebelumnya">‹</a>` : ''}${Array.from({ length: N }, (_, i) => i + 1).filter((i) => i === 1 || i === N || Math.abs(i - n) < 2).map((i, k, a) => `${k && i - a[k - 1] > 1 ? '<span>…</span>' : ''}${i === n ? `<span aria-current="page">${i}</span>` : `<a href="${i === 1 ? dasar : `${dasar}halaman/${i}/`}">${i}</a>`}`).join('')}${n < N ? `<a href="${dasar}halaman/${n + 1}/" rel="next" aria-label="Halaman berikutnya">›</a>` : ''}</nav>`);
  const pra = B.pratinjau ? '<p class="bl-pra">PRATINJAU: halaman ini belum terbit.</p>' : '';
  const ld = (l) => ({ '@type': 'ItemList', numberOfItems: l.length, itemListElement: l.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(p.url), name: p.title })) });
  const tulis = (x) => write({ nav: '/blog/', kepala, noindex: B.pratinjau, peta: 'blog', ...x });
  const potong = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

  // Trang danh sách có phân trang
  const berhalaman = async (dasar, semua, { h1, title, desc, teks, jejak, kini, awal = '', noindex }) => {
    const N = Math.ceil(semua.length / P);
    for (let n = 1; n <= N; n++) {
      const l = semua.slice((n - 1) * P, n * P), u = n === 1 ? dasar : `${dasar}halaman/${n}/`, akhir = n > 1 ? `, halaman ${n}` : '';
      await tulis({ path: u, title: `${title}${akhir}`, desc: n > 1 ? potong(`Halaman ${n} dari ${N}. ${desc}`, 160) : desc, image: l.find((p) => p.m)?.m, mod: l[0].date, noindex: B.pratinjau || noindex,
        ld: [{ '@type': 'CollectionPage', name: h1, url: abs(u), inLanguage: L.lang, isPartOf: { '@id': `${cfg.siteUrl}/#site` } }, trail(...jejak), ld(l)],
        body: `<section class="wrap bl">${pra}${crumb(...jejak.map((x, i) => (i === jejak.length - 1 ? [x[0]] : x)))}<h1>${e(h1)}${akhir}</h1><p class="note">${e(teks)}</p>${nav(kini)}${n === 1 ? awal : ''}${ulPos(l)}${hal(dasar, n, N)}</section>` });
    }
  };
  for (const c of ada) await berhalaman(`/blog/${c.slug}/`, isi(c.slug), { h1: c.name, title: c.seo_title, desc: c.seo_description, teks: c.text, jejak: [['Blog', '/blog/'], [c.name, `/blog/${c.slug}/`]], kini: c.slug });
  for (const [s, x] of tags) { const l = posts.filter((p) => p.tags.some((t) => slugify(t) === s)); await berhalaman(`/blog/tag/${s}/`, l, { h1: `Artikel tentang ${x.t}`, title: `${x.t[0].toUpperCase()}${x.t.slice(1)}: ${l.length} Artikel Game`, desc: potong(`${l.length} artikel tentang ${x.t}: ${l.slice(0, 3).map((p) => p.title).join('; ')}.`, 158), teks: `Semua artikel Blog dengan label ${x.t}.`, jejak: [['Blog', '/blog/'], [x.t, `/blog/tag/${s}/`]], noindex: l.length < 6 }); }

  // Trang chủ Blog, rồi danh sách "terbaru" phân trang ở /blog/halaman/n/
  const utama = posts.find((p) => p.featured) ?? posts[0], sisa = posts.filter((p) => p !== utama), tren = sisa.filter((p) => p.trending).slice(0, 4);
  const blok = (j, l, u) => (l.length ? `<div class="head"><h2>${e(j)}</h2>${u ? `<a href="${u}">Semua</a>` : ''}</div>${ulPos(l)}` : '');
  const N = Math.ceil(posts.length / P), deskripsi = 'Blog game Indonesia dan Malaysia: game dari Threads, rekomendasi per genre, panduan cara main, gambaran game, tips, dan kabar game baru.';
  await tulis({ path: '/blog/', title: 'Blog Game: Rekomendasi, Panduan, Tips, dan Kabar', desc: deskripsi, image: utama.m, mod: posts[0].date,
    ld: [{ '@type': 'Blog', '@id': `${cfg.siteUrl}/blog/#blog`, name: `Blog ${cfg.name}`, url: abs('/blog/'), inLanguage: L.lang, publisher: { '@id': org['@id'] } }, org, trail(['Blog', '/blog/']), ld(posts.slice(0, P))],
    body: `<section class="wrap bl">${pra}<h1>Blog game</h1><form class="bl-cari" id="bl-cari" role="search" data-src="/blog/cari.json" action="/blog/"><input type="search" name="q" placeholder="Cari artikel…" aria-label="Cari artikel" autocomplete="off"></form>${nav('')}<ul id="bl-hasil" hidden aria-live="polite"></ul><div id="bl-isi">
<div class="bl-hero"><a href="${utama.url}" aria-hidden="true" tabindex="-1">${cover(utama.slug, utama.title, utama.m, true)}</a><a href="${utama.url}"><span class="bl-kat">${e(cat.get(utama.category)?.name ?? '')}</span><h2>${e(utama.title)}</h2><p>${e(utama.excerpt)}</p></a></div>
${blok('Sedang disorot', tren)}${blok('Terbaru', sisa.slice(0, 4), N > 1 ? '/blog/halaman/2/' : '')}${ada.map((c) => blok(c.name, isi(c.slug).filter((p) => p !== utama).slice(0, 4), `/blog/${c.slug}/`)).join('')}
${tags.length ? `<div class="head"><h2>Label populer</h2></div>${tagUl(tags.slice(0, 24))}` : ''}</div></section>` });
  for (let n = 2; n <= N; n++) { const l = posts.slice((n - 1) * P, n * P), u = `/blog/halaman/${n}/`; await tulis({ path: u, title: `Semua Artikel Blog Game, Halaman ${n}`, desc: potong(`Halaman ${n} dari ${N} artikel Blog: ${l.slice(0, 3).map((p) => p.title).join('; ')}.`, 158), image: l.find((p) => p.m)?.m, mod: l[0].date, ld: [trail(['Blog', '/blog/'], [`Halaman ${n}`, u]), ld(l)], body: `<section class="wrap bl">${pra}${crumb(['Blog', '/blog/'], [`Halaman ${n}`])}<h1>Semua artikel, halaman ${n}</h1>${nav('')}${ulPos(l)}${hal('/blog/', n, N)}</section>` }); }

  // Bài cùng game và cùng nhãn lên trước; cộng thêm chút cho bài còn ít link trỏ tới để bài nào cũng được dẫn.
  const masuk = new Map();
  const terkait = (p) => {
    const G = new Set(p.game_ids), T = new Set(p.tags), pilihan = p.related_articles.map((id) => posts.find((x) => x.id === id)).filter(Boolean);
    const l = posts.filter((x) => x !== p && !pilihan.includes(x)).map((x) => ({ x, s: x.game_ids.filter((s) => G.has(s)).length * 2 / Math.sqrt(x.game_ids.length || 1) + x.tags.filter((t) => T.has(t)).length * 1.5 + (x.category === p.category ? 0.5 : 0) - (masuk.get(x.id) ?? 0) * 0.15 })).sort((a, b) => b.s - a.s);
    const r = [...pilihan, ...l.map((y) => y.x)].slice(0, 6); for (const x of r) masuk.set(x.id, (masuk.get(x.id) ?? 0) + 1); return r;
  };
  const plat = (g) => view.platforms(g).map((p) => label[p] ?? p).join(', ');
  const kartu = (g, b, n) => `<section class="bl-g" id="game-${g.slug}">${cover(g.slug, g.name, g.k, false, `Sampul ${g.name}`)}<div><h3>${n + 1}. <a href="${gameUrl(g)}">${e(g.name)}</a></h3><p class="m">${g.developer ? `Pembuat: <a href="/?q=${encodeURIComponent(g.developer)}#game">${e(g.developer)}</a><br>` : ''}Genre: <a href="${catUrl(g.category)}">${e(g.category)}</a><br>Perangkat: ${e(plat(g))}${g.usia ? `<br>Perkiraan usia: ${e(g.usia)}` : ''}</p></div><div class="k">${b.isi.map((x) => `<p>${e(x).replace(/\[([^\]]+)\]\((\/[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*+/g, '')}</p>`).join('')}${b.sorotan.length ? `<ul>${b.sorotan.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}<div class="acts">${g.embed ? `<a class="btn" href="${gameUrl(g)}#main">Main sekarang</a>` : g.play ? `<a class="btn" data-play href="${e(g.play)}" target="_blank" rel="noopener">Main sekarang</a>` : ''}<a class="btn alt" href="${gameUrl(g)}">Lihat detail</a></div></div></section>`;
  for (const p of posts) {
    const c = cat.get(p.category), gs = p.game_ids.map((s) => bySlug.get(s)), a = penulis.get(p.author) ?? penulis.values().next().value;
    const H = new Set(p.related_games), Gk = new Set(gs.map((g) => g.category)), pas = [...bySlug.values()].filter((g) => !p.game_ids.includes(g.slug) && g.play && (H.has(g.slug) || Gk.has(g.category)));
    const geser = pas.length ? Number.parseInt(createHash('sha1').update(p.id).digest('hex').slice(0, 6), 16) % pas.length : 0;
    const rg = [...pas.filter((g) => H.has(g.slug)), ...[...pas.slice(geser), ...pas.slice(0, geser)].filter((g) => !H.has(g.slug))].slice(0, 8);
    const sama = isi(p.category), di = sama.indexOf(p), sebelum = sama[di + 1], sesudah = sama[di - 1];
    const badan = html(p.content, { game: (s) => bySlug.get(s), kartu });
    const daftarIsi = `<ol>${p.table_of_contents.map((h) => `<li${h.level > 2 ? ' class="s"' : ''}><a href="#${h.id}">${e(h.text)}</a></li>`).join('')}${p.faq.length ? '<li><a href="#faq">Pertanyaan umum</a></li>' : ''}</ol>`;
    const u = abs(p.url), noindex = B.pratinjau, kata = hitungKata(badan.replace(/<[^>]+>/g, ' '));
    const jenis = p.article_type === 'news' ? 'NewsArticle' : 'BlogPosting', oleh = { '@type': a.type ?? 'Organization', name: a.type === 'Person' ? a.name : `${a.name} ${cfg.name}`, url: abs(L.about) };
    await tulis({ path: p.url, title: p.seo_title, desc: p.seo_description, image: p.m, date: p.date, mod: Date.parse(p.updated_at) > Date.parse(p.date) ? p.updated_at : p.date, noindex, canonical: p.canonical_url || undefined,
      ld: [{ '@type': jenis, headline: p.title, description: p.seo_description, image: p.m ? abs(p.m) : undefined, datePublished: p.date, dateModified: p.updated_at, inLanguage: L.lang, mainEntityOfPage: u, author: oleh, publisher: org, articleSection: c?.name, keywords: [p.focus_keyword, ...p.secondary_keywords].filter(Boolean).join(', '), wordCount: kata, about: gs.length === 1 ? { '@type': 'VideoGame', name: gs[0].name, url: abs(gameUrl(gs[0])) } : undefined, citation: p.sources.filter((s) => /^https:/.test(s.url)).map((s) => s.url).slice(0, 20) },
        trail(['Blog', '/blog/'], [c.name, `/blog/${c.slug}/`], [p.title, p.url]),
        ...(gs.length > 1 ? [{ '@type': 'ItemList', numberOfItems: gs.length, itemListElement: gs.map((g, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'VideoGame', name: g.name, url: abs(gameUrl(g)), genre: g.category, image: g.k ? abs(g.k) : undefined } })) }] : []),
        ...(p.faq.length ? [{ '@type': 'FAQPage', mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }] : [])],
      body: `<article class="wrap article bl">${pra}${crumb(['Blog', '/blog/'], [c.name, `/blog/${c.slug}/`], [p.title])}<h1>${e(p.title)}</h1><p class="bl-info"><span>${e(a.name)}</span><span>Terbit <time datetime="${e(p.date)}">${day(p.date)}</time></span>${day(p.updated_at) !== day(p.date) ? `<span>Diperbarui <time datetime="${e(p.updated_at)}">${day(p.updated_at)}</time></span>` : ''}<span>${Math.max(1, Math.round(kata / 200))} menit baca</span></p>
<div class="bl-dua"><div class="bl-isi">${p.m ? `<img class="bl-foto" src="${p.m}" alt="${e(p.featured_image_alt || p.title)}" width="1080" height="608" fetchpriority="high" decoding="async">` : ''}<p class="lead">${e(p.excerpt)}</p><details class="bl-daftar"><summary>Daftar isi</summary>${daftarIsi}</details>
${badan}
${p.faq.length ? `<div class="bl-faq"><h2 id="faq">Pertanyaan umum</h2>${p.faq.map((f) => `<details><summary>${e(f.question)}</summary><p>${e(f.answer)}</p></details>`).join('')}</div>` : ''}
${tagUl(p.tags.map(slugify).filter((s, i, x) => tagAda.has(s) && x.indexOf(s) === i).map((s) => [s, hitung.get(s)]))}
<div class="bl-bagi"><a class="btn utas" href="https://www.threads.com/intent/post?${e(new URLSearchParams({ text: p.title, url: u }))}" target="_blank" rel="noopener">Threads</a><a class="btn alt" href="https://wa.me/?${e(new URLSearchParams({ text: `${p.title} ${u}` }))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn alt" href="https://www.facebook.com/sharer/sharer.php?${e(new URLSearchParams({ u }))}" target="_blank" rel="noopener">Facebook</a><button class="btn alt" data-salin="${e(u)}">Salin tautan</button></div>
<div class="bl-cat">${e(set.catatan)}${p.sources.length ? `<details><summary>Sumber (${p.sources.length})</summary><ul>${p.sources.map((s) => `<li><a href="${e(s.url)}"${s.url.startsWith('/') ? '' : ' target="_blank" rel="noopener nofollow"'}>${e(s.title || s.url)}</a>${s.verified_at ? `, dicek ${day(s.verified_at)}` : ''}</li>`).join('')}</ul></details>` : ''}</div>
<nav class="bl-pn" aria-label="Artikel lain">${sebelum ? `<a href="${sebelum.url}" rel="prev"><small>Sebelumnya</small>${e(sebelum.title)}</a>` : ''}${sesudah ? `<a href="${sesudah.url}" rel="next"><small>Berikutnya</small>${e(sesudah.title)}</a>` : ''}</nav></div>
<aside><strong>Daftar isi</strong><div class="bl-daftar">${daftarIsi}</div></aside></div></article>
${rg.length ? `<section class="wrap"><div class="head"><h2>Game terkait</h2><a href="${catUrl(gs[0]?.category ?? rg[0].category)}">Semua</a></div><ul class="wall">${rg.map((g) => view.tile(g)).join('')}</ul></section>` : ''}
<section class="wrap bl"><div class="head"><h2>Artikel terkait</h2><a href="/blog/${c.slug}/">${e(c.name)}</a></div>${ulPos(terkait(p))}</section>` });
  }

  await writeFile(path.join(out, 'blog/cari.json'), JSON.stringify(posts.map((p) => [p.title, p.url, cat.get(p.category)?.name ?? '', p.focus_keyword, p.tags.join(' '), p.game_ids.map((s) => bySlug.get(s).name).join(' ')])));
  await writeFile(path.join(out, 'blog/rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${e(`Blog ${cfg.name}`)}</title><link>${abs('/blog/')}</link><description>${e(deskripsi)}</description><language>${L.lang}</language><atom:link href="${abs('/blog/rss.xml')}" rel="self" type="application/rss+xml"/>${posts.slice(0, 50).map((p) => `<item><title>${e(p.title)}</title><link>${abs(p.url)}</link><guid isPermaLink="true">${abs(p.url)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><category>${e(cat.get(p.category)?.name ?? '')}</category><description>${e(p.excerpt)}</description></item>`).join('')}</channel></rss>\n`);
  return { kartuPos, ulPos };
}
