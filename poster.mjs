// Giao diện "poster" (bìa dọc, băng chuyền nổi bật, kệ game). Bật cho một trang bằng poster: {...} trong config.mjs.
const svg = (d, x = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${x}>${d}</svg>`;
export const ic = {
  star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.300L12 17.2 6.4 20.300l1.2-6.300L3 9.600l6.3-.8z"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 1.5 2C10 9 10 6 12 3z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.500V12l3 2"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  pad: '<path d="M7 8h10a4 4 0 0 1 4 4.500l-.5 3.500a2.5 2.5 0 0 1-4.5 1L14.5 15h-5L8 17a2.5 2.5 0 0 1-4.5-1L3 12.500A4 4 0 0 1 7 8zM8 10.500v3M6.5 12h3M16 12h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.3 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  Mobile: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  PC: '<rect x="3.5" y="4.5" width="17" height="12" rx="1.5"/><path d="M9 20h6M12 16.500V20"/>',
  Web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c5 5 5 12 0 17c-5-5-5-12 0-17z"/>',
  Roblox: '<path d="M7 3.500L20.5 7 17 20.5 3.5 17zM10.5 10l3.5 1-1 3.5-3.5-1z"/>',
  left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', out: '<path d="M7 17L17 7M9 7h8v8"/>',
  mix: '<path d="M4 7h3.500l9 10H20M4 17h3.500l2.5-2.800M14 9.800L16.5 7H20M17.5 4.500L20 7l-2.5 2.500M17.5 14.500L20 17l-2.5 2.5"/>',
  share: '<path d="M12 14V4M8.5 7L12 3.5 15.5 7M7 11H5.500v9h13v-9H17"/>',
  read: '<path d="M5 4h14v16H5zM8.5 8.500h7M8.5 12h7M8.5 15.500h4"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
};
const i = (n) => svg(ic[n]);
const label = { Mobile: 'HP', PC: 'PC', Web: 'Web', Roblox: 'Roblox' };
export const platforms = (g) => g.platforms ?? (/play\.google|apps\.apple/.test(g.play ?? '') ? ['Mobile'] : /roblox\.com/.test(g.play ?? '') ? ['Roblox'] : ['Web']);

export default ({ e, L, t, cfg, conf, games, articles, gameUrl, catUrl, catCount, post, hue, S, hubs, hubLinks }) => {
  const by = (g) => g.developer || g.category;
  const plats = (g) => `<span class="plats">${platforms(g).map((p) => `<i title="${label[p] ?? p}">${i(p)}</i>`).join('')}</span>`;
  const art = (g, eager, alt = '') => `<span class="cover" style="--h:${hue(g.slug)}"><b aria-hidden="true">${e(g.name)}</b>${g.k ? `<img src="${e(g.k)}" alt="${e(alt)}" ${eager ? '' : 'loading="lazy" '}decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
  const heart = (g) => `<button class="heart" data-heart="${g.slug}" aria-pressed="false" aria-label="Simpan ${e(g.name)}">${i('heart')}</button>`;
  const tile = (g, n) => `<li data-slug="${g.slug}" data-cat="${e(g.category)}" data-plat="${platforms(g).join(' ')}" data-at="${Date.parse(g.addedAt) || 0}" data-name="${e(`${g.name} ${g.slug.replaceAll('-', ' ')} ${g.developer ?? ''} ${g.category}`)}"><a class="card" href="${gameUrl(g)}">${art(g, n < 3)}${n >= 0 ? `<em aria-hidden="true">${n + 1}</em>` : ''}<strong>${e(g.name)}</strong><small><span>${e(by(g))}</span>${plats(g)}</small></a>${heart(g)}</li>`;
  const list = (gs) => gs.map((g) => tile(g)).join('');
  const steps = `<span class="steps"><button class="circle" data-step="-1" aria-label="Geser ke kiri">${i('left')}</button><button class="circle" data-step="1" aria-label="Geser ke kanan">${i('right')}</button></span>`;
  const head = (icon, title, extra = '') => `<div class="sec"><h2>${i(icon)}${title}</h2><span class="side-tools">${extra}</span></div>`;
  const play = (g, cls = '') => (g.embed ? `<a class="btn big${cls}" href="${gameUrl(g)}#main">${L.play}</a>` : `<a class="btn big${cls}" data-play data-slug="${g.slug}" href="${e(g.play)}" target="_blank" rel="noopener">${L.play}</a>`);

  const hero = () => {
    const gs = conf.pilihan.map((s) => games.find((g) => g.slug === s && g.wide)).filter(Boolean);
    return `<section class="wrap spot" id="spot" aria-roledescription="carousel" aria-label="Game pilihan"><div class="slides">${gs.map((g, n) => `<article class="slide${n ? '' : ' on'}"${n ? ' inert' : ''} style="--b:url('${g.wide.back}')"><img src="${g.wide.art}" alt="" ${n ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"><div class="say"><p class="kick">${i('star')}Game pilihan</p><h2>${e(g.name)}</h2><p class="lead">${e(g.excerpt)}</p><p class="meta"><span>${e(by(g))}</span>${g.developer ? `<span>${e(g.category)}</span>` : ''}${plats(g)}</p><div class="do">${play(g)}<a class="btn alt" href="${gameUrl(g)}">Detail</a>${heart(g)}</div></div></article>`).join('')}</div>
<div class="ctl"><span class="dots">${gs.map((g, n) => `<button data-go="${n}" aria-label="${e(g.name)}"${n ? '' : ' aria-current="true"'}></button>`).join('')}</span><button id="pause" aria-label="Jeda" aria-pressed="false"></button><span class="num"><b>01</b> / ${String(gs.length).padStart(2, '0')}</span><button class="circle" data-turn="-1" aria-label="Sebelumnya">${i('left')}</button><button class="circle" data-turn="1" aria-label="Berikutnya">${i('right')}</button></div></section>`;
  };

  // Game có nhiều người vào đứng trước, phần còn lại giữ thứ tự mới nhất.
  const rank = new Map(conf.populer.map((s, n) => [s, n]));
  const ramai = [...games].sort((a, b) => (rank.get(a.slug) ?? 1e6) - (rank.get(b.slug) ?? 1e6));

  const home = () => {
    const genres = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
    const cover = new Set();
    const makers = Object.entries(Object.groupBy(games.filter((g) => g.developer && g.k), (g) => g.developer)).filter(([, gs]) => gs.length > 2).sort((a, b) => b[1].length - a[1].length).slice(0, 10);
    const inside = ramai.filter((g) => g.shotUrls?.length > 2 && g.landscape).slice(0, 4);
    return `<h1 class="vh">${L.hero}</h1>${hero()}
<section class="wrap" id="recent" hidden>${head('clock', L.recent)}<ul class="shelf"></ul></section>
<section class="wrap">${head('flame', 'Paling banyak dimainkan', steps)}<ul class="shelf top">${ramai.slice(0, 12).map(tile).join('')}</ul></section>
<section class="wrap">${head('clock', 'Baru ditambahkan', `<a href="/?s=baru#game">Semua</a>${steps}`)}<ul class="shelf">${list(games.slice(0, 14))}</ul></section>
<section class="wrap">${head('grid', 'Jelajahi genre', '<a href="#game" id="allgenre">Semua genre</a>')}<ul class="genres">${genres.slice(0, 8).map(([c, n], k) => {
    const g = ramai.find((x) => x.category === c && x.k && !cover.has(x.slug));
    cover.add(g?.slug);
    return `<li><a href="${catUrl(c)}" style="--c:${[12, 226, 92, 34, 338, 168, 262, 204][k]}">${g ? `<img src="${e(g.k)}" alt="" loading="lazy" decoding="async">` : ''}<strong>${e(c)}</strong><small>${n} game</small>${i('out')}</a></li>`;
  }).join('')}</ul></section>
${inside.length ? `<section class="wrap" id="inside">${inside.map((g, n) => `<article class="in"${n ? ' hidden' : ''}><ul class="shots">${g.shotUrls.map((s, k) => `<li><img src="${s.u}" alt="${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></li>`).join('')}</ul><div><p class="kick">${i('pad')}Di dalam game</p><h2>${e(g.name)}</h2><p>${e(by(g))} · ${e(g.category)}</p><div class="do">${play(g)}<a class="btn alt" href="${gameUrl(g)}">Detail</a>${heart(g)}</div><div class="pickers">${inside.map((x, k) => `<button data-in="${k}" aria-label="${e(x.name)}"${k === n ? ' aria-current="true"' : ''}><img src="${e(x.k)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div></article>`).join('')}</section>` : ''}
${makers.length ? `<section class="wrap">${head('user', 'Kenali pembuatnya', steps)}<ul class="shelf makers">${makers.map(([d, gs]) => `<li><a href="/?q=${encodeURIComponent(d)}" data-q="${e(d)}"><span class="fan">${gs.slice(0, 3).map((g) => `<img src="${e(g.k)}" alt="" loading="lazy" decoding="async">`).join('')}</span><strong>${e(d)}</strong><small>${gs.length} game</small></a></li>`).join('')}</ul></section>` : ''}
<section class="wrap" id="game">${head('pad', `<span id="kt">${L.allGames}</span> <mark id="jml" aria-live="polite">${games.length}</mark>`, `<button class="link" data-acak>${i('mix')}Pilihkan untuk saya</button>`)}
<div class="bar2"><div class="seg" role="group" aria-label="Platform"><button data-p="" aria-pressed="true">${L.all}</button>${['Mobile', 'PC', 'Web', 'Roblox'].map((p) => `<button data-p="${p}" aria-pressed="false">${i(p)}${label[p]}</button>`).join('')}<button data-p="simpan" aria-pressed="false">${i('heart')}Disimpan</button></div><div class="sel"><select id="genre" aria-label="${L.category}"><option value="">Semua genre</option>${genres.map(([c, n]) => `<option value="${e(c)}">${e(c)} (${n})</option>`).join('')}</select><select id="urut" aria-label="Urutkan"><option value="">Disarankan</option><option value="baru">Terbaru</option><option value="az">Nama A–Z</option></select></div></div>
<ul class="wall short" id="katalog">${list(ramai)}</ul><button class="more" id="semua">${t(L.more, { n: games.length })}</button><p id="kosong" hidden></p></section>
<section class="wrap">${head('read', L.latest, `<a href="${L.article}">${L.allArticles}</a>`)}<ul class="posts">${articles.slice(0, 4).map(post).join('')}</ul></section>${S ? `
<section class="wrap prose"><h2>${S.introTitle}</h2>${S.intro.map((p) => `<p>${e(t(p, { n: games.length }))}</p>`).join('')}<ul class="links">${hubLinks(hubs)}</ul>${S.faq.map(([q, x]) => `<h3>${e(q)}</h3><p>${e(x)}</p>`).join('')}</section>` : ''}`;
  };

  const shots = (g) => (g.shotUrls?.length ? `<div class="grup"><ul class="shelf pics">${g.shotUrls.map((s, k) => `<li><button data-zoom="${s.u}" aria-label="Perbesar gambar ${k + 1}"><img src="${s.u}" width="${s.w}" height="${s.h}" alt="Tampilan game ${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></button></li>`).join('')}</ul></div>` : '');

  const game = (g, { crumb, stage, reads, guide }) => {
    const mine = g.developer ? games.filter((x) => x !== g && x.developer === g.developer).slice(0, 12) : [];
    const same = games.filter((x) => x !== g && x.category === g.category && !mine.includes(x)).slice(0, 12);
    const host = g.play && !g.dalam ? new URL(g.play).host.replace(/^www\./, '') : '';
    const info = `<div class="det">${g.embed ? '' : `<div class="big-art">${art(g, true, `Sampul game ${g.name}`)}</div>`}<div><p class="kick">${e(g.category)}</p><h1>${e(g.name)}</h1>${g.developer ? `<p class="dev">${i('user')}<a href="/?q=${encodeURIComponent(g.developer)}#game">${e(g.developer)}</a></p>` : ''}<p class="tags">${platforms(g).map((p) => `<span>${i(p)}${label[p] ?? e(p)}</span>`).join('')}</p><div class="do">${g.embed ? '' : g.play ? play(g) : ''}${heart(g)}<button class="heart" data-share aria-label="Bagikan">${i('share')}</button></div>${host ? `<p class="host"><a data-play href="${e(g.play)}" target="_blank" rel="noopener">${i('out')}${e(host)}</a></p>` : ''}</div></div>`;
    return `<div class="wrap gp">${crumb}${g.embed ? stage : ''}${info}
<div class="info">${g.excerpt ? `<p>${e(g.excerpt)}</p>` : ''}${g.about ? g.about.split('\n\n').map((p) => `<p>${e(p)}</p>`).join('') : ''}${g.how ? `<h2>${L.how}</h2><ol>${g.how.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : ''}${guide ? `<p class="pandu"><a href="${L.article}${guide.slug}/">${i('read')}<span>${e(guide.title)}</span></a></p>` : ''}${hubs.some((x) => x.games.includes(g)) ? `<ul class="links">${hubLinks(hubs.filter((x) => x.games.includes(g)))}</ul>` : ''}</div>
${g.shotUrls?.length ? `<section>${head('pad', 'Di dalam game', g.shotUrls.length > 2 ? steps : '')}<ul class="shelf pics">${g.shotUrls.map((s, k) => `<li><button data-zoom="${s.u}" aria-label="Perbesar gambar ${k + 1}"><img src="${s.u}" width="${s.w}" height="${s.h}" alt="${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></button></li>`).join('')}</ul></section>` : ''}
${mine.length ? `<section>${head('user', 'Lainnya dari pembuat ini', mine.length > 5 ? steps : '')}<ul class="shelf">${list(mine)}</ul></section>` : ''}
${same.length ? `<section>${head('grid', L.similar, same.length > 5 ? steps : '')}<ul class="shelf">${list(same)}</ul></section>` : ''}
<section>${head('read', L.readAlso)}<ul class="posts">${reads}</ul></section></div>`;
  };

  const header = (cur) => `<header><div class="wrap mast"><a class="brand" href="/"><img src="/icon.svg" width="38" height="38" alt=""><span>${e(cfg.name)}<small>${e(cfg.tagline)}</small></span></a>
<nav class="top" aria-label="${L.nav}"><a href="/"${cur('/')}>${L.home}</a><a href="/#game"${cur('/#game')}>Katalog</a><a href="${L.article}"${cur(L.article)}>${L.articles}</a></nav>
<form action="/" role="search">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input type="search" name="q" placeholder="Cari game, pembuat, atau genre" aria-label="${L.search}" autocomplete="off" enterkeyhint="search"><kbd>/</kbd><ul id="saran" hidden></ul></form>
<a class="circle fav" href="/?p=simpan#game" aria-label="Disimpan">${i('heart')}</a><a class="btn acak" href="/?acak=1" data-acak>${i('mix')}<span>Acak</span></a></div></header>`;
  const tabs = (cur) => `<nav class="tabs" aria-label="${L.nav}">${[['/', 'home', L.home], ['/#game', 'grid', 'Katalog'], [L.article, 'read', L.articles], ['/?p=simpan#game', 'heart', 'Disimpan']].map(([h, n, x]) => `<a href="${h}"${cur(h)}>${i(n)}${x}</a>`).join('')}</nav>`;
  return { home, game, header, tabs, tile, shots, platforms };
};
