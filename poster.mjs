import { tetap } from './tetap.mjs';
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
  down: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>', sort: '<path d="M8 5v14M4.5 15.5L8 19l3.500-3.500M16 19V5M12.500 8.500L16 5l3.500 3.500"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
  left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', out: '<path d="M7 17L17 7M9 7h8v8"/>',
  mix: '<path d="M4 7h3.500l9 10H20M4 17h3.500l2.5-2.800M14 9.800L16.5 7H20M17.5 4.500L20 7l-2.5 2.500M17.5 14.500L20 17l-2.5 2.5"/>',
  share: '<path d="M12 14V4M8.5 7L12 3.5 15.5 7M7 11H5.500v9h13v-9H17"/>',
  read: '<path d="M5 4h14v16H5zM8.5 8.500h7M8.5 12h7M8.5 15.500h4"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  chat: '<path d="M4.500 5h15v11H12l-4.500 4v-4h-3z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.600"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>',
  threads: '<path stroke="none" fill="currentColor" d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/>',
};
// Mọi biểu tượng khai báo một lần ở đầu trang, chỗ dùng chỉ trỏ tới: danh mục gần nghìn game nhẹ đi nhiều.
const sprite = `<svg class="vh" aria-hidden="true">${Object.entries(ic).map(([n, d]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`).join('')}</svg>`;
const i = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const label = { Mobile: 'HP', PC: 'PC', Web: 'Web', Roblox: 'Roblox' };
export const platforms = (g) => g.platforms ?? (/play\.google|apps\.apple/.test(g.play ?? '') ? ['Mobile'] : /roblox\.com/.test(g.play ?? '') ? ['Roblox'] : ['Web']);

export default ({ e, L, t, cfg, conf, games, articles, gameUrl, catUrl, catCount, post, hue, S, hubs, hubLinks, blog }) => {
  const by = (g) => g.developer || g.category;
  const plats = (g) => `<span class="plats">${platforms(g).map((p) => `<i title="${label[p] ?? p}">${i(p)}</i>`).join('')}</span>`;
  const art = (g, eager, alt = '') => `<span class="cover" style="--h:${hue(g.slug)}"><b aria-hidden="true">${e(g.name)}</b>${g.k ? `<img src="${e(g.k)}" alt="${e(alt)}" ${eager ? '' : 'loading="lazy" '}decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
  const heart = (g) => `<button class="heart" data-heart="${g.slug}" aria-pressed="false" aria-label="Simpan ${e(g.name)}">${i('heart')}</button>`;
  const tile = (g, n) => `<li data-slug="${g.slug}" data-cat="${e(g.category)}" data-plat="${platforms(g).join(' ')}${g.embed ? ' main' : ''}" data-at="${Date.parse(g.addedAt) || 0}" data-name="${e(`${g.name} ${g.slug.replaceAll('-', ' ')} ${g.developer ?? ''} ${g.category}`)}"><a class="card" href="${gameUrl(g)}">${art(g, n < 3)}${g.embed ? `<span class="sini">${i('play')}Main di sini</span>` : g.play ? '' : '<span class="sini nanti">Segera</span>'}${n >= 0 ? `<em aria-hidden="true">${n + 1}</em>` : ''}<strong>${e(g.name)}</strong><small><span>${e(by(g))}</span>${plats(g)}</small></a>${heart(g)}</li>`;
  const list = (gs) => gs.map((g) => tile(g)).join('');
  const steps = `<span class="steps"><button class="circle" data-step="-1" aria-label="Geser ke kiri">${i('left')}</button><button class="circle" data-step="1" aria-label="Geser ke kanan">${i('right')}</button></span>`;
  const head = (icon, title, extra = '') => `<div class="sec"><h2>${i(icon)}${title}</h2><span class="side-tools">${extra}</span></div>`;
  const play = (g, cls = '') => (!g.embed && !g.play ? `<a class="btn big${cls}" href="${gameUrl(g)}">Lihat info</a>` : g.embed ? `<a class="btn big${cls}" href="${gameUrl(g)}#main">${L.play}</a>` : `<a class="btn big${cls}" data-play data-slug="${g.slug}" href="${e(g.play)}" target="_blank" rel="noopener">${L.play}</a>`);

  const hero = () => {
    const gs = conf.pilihan.map((s) => games.find((g) => g.slug === s && g.wide)).filter(Boolean);
    return `<section class="wrap spot" id="spot" aria-roledescription="carousel" aria-label="Game pilihan"><div class="slides">${gs.map((g, n) => `<article class="slide${n ? '' : ' on'}"${n ? ' inert' : ''} style="--b:url('${g.wide.back}')"><img src="${g.wide.art}" alt="" ${n ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"><div class="say"><p class="kick">${i('star')}Game pilihan</p><h2>${e(g.name)}</h2><p class="lead">${e(g.excerpt)}</p><p class="meta"><span>${e(by(g))}</span>${g.developer ? `<span>${e(g.category)}</span>` : ''}${plats(g)}</p><div class="do">${play(g)}<a class="btn alt" href="${gameUrl(g)}">Detail</a>${heart(g)}</div></div></article>`).join('')}</div>
<div class="ctl"><span class="dots">${gs.map((g, n) => `<button data-go="${n}" aria-label="${e(g.name)}"${n ? '' : ' aria-current="true"'}></button>`).join('')}</span><button id="pause" aria-label="Jeda" aria-pressed="false"></button><span class="num"><b>01</b> / ${String(gs.length).padStart(2, '0')}</span><button class="circle" data-turn="-1" aria-label="Sebelumnya">${i('left')}</button><button class="circle" data-turn="1" aria-label="Berikutnya">${i('right')}</button></div></section>`;
  };

  // Game có nhiều người vào đứng trước, phần còn lại giữ thứ tự mới nhất.
  const rank = new Map(conf.populer.map((s, n) => [s, n]));
  const ramai = [...games].sort((a, b) => (rank.get(a.slug) ?? 1e6) - (rank.get(b.slug) ?? 1e6));

  // Trang chủ chỉ chứa phần đầu danh mục cho nhẹ; poster.js tải phần còn lại khi cần.
  const AWAL = 72;
  const sisa = () => list(ramai.slice(AWAL));

  const home = () => {
    const genres = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
    const cover = new Set();
    const makers = Object.entries(Object.groupBy(games.filter((g) => g.developer && g.k), (g) => g.developer)).filter(([, gs]) => gs.length > 2).sort((a, b) => b[1].length - a[1].length).slice(0, 10);
    const inside = ramai.filter((g) => g.shotUrls?.length > 2 && g.landscape).slice(0, 4);
    const sini = ramai.filter((g) => g.embed);
    return `<h1 class="vh">${L.hero}</h1>${hero()}
<ul class="wrap angka"><li><a href="#game"><b>${games.length}</b> game</a></li><li><a href="/?p=main#game"><b>${sini.length}</b> main langsung di sini</a></li><li><a href="${L.article}"><b>${articles.length}</b> panduan</a></li></ul>
<section class="wrap" id="recent" hidden>${head('clock', L.recent)}<ul class="shelf"></ul></section>
<section class="wrap">${head('flame', 'Paling banyak dimainkan', steps)}<ul class="shelf top">${ramai.slice(0, 12).map(tile).join('')}</ul></section>
${sini.length > 20 ? `<section class="wrap">${head('play', 'Main langsung di sini', `<a href="/?p=main#game">Semua</a>${steps}`)}<ul class="shelf">${list(sini.slice(12, 26))}</ul></section>` : ''}
<section class="wrap">${head('clock', 'Baru ditambahkan', `<a href="/?s=baru#game">Semua</a>${steps}`)}<ul class="shelf">${list(games.slice(0, 14))}</ul></section>
<section class="wrap">${head('grid', 'Jelajahi genre', '<a href="#game" id="allgenre">Semua genre</a>')}<ul class="genres">${genres.slice(0, 8).map(([c, n], k) => {
    const g = ramai.find((x) => x.category === c && x.k && !cover.has(x.slug));
    cover.add(g?.slug);
    return `<li><a href="${catUrl(c)}" style="--c:${[12, 226, 92, 34, 338, 168, 262, 204][k]}">${g ? `<img src="${e(g.k)}" alt="" loading="lazy" decoding="async">` : ''}<strong>${e(c)}</strong><small>${n} game</small>${i('out')}</a></li>`;
  }).join('')}</ul></section>
${inside.length ? `<section class="wrap" id="inside">${inside.map((g, n) => `<article class="in"${n ? ' hidden' : ''}><ul class="shots">${g.shotUrls.map((s, k) => `<li><img src="${s.u}" alt="${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></li>`).join('')}</ul><div><p class="kick">${i('pad')}Di dalam game</p><h2>${e(g.name)}</h2><p>${e(by(g))} · ${e(g.category)}</p><div class="do">${play(g)}<a class="btn alt" href="${gameUrl(g)}">Detail</a>${heart(g)}</div><div class="pickers">${inside.map((x, k) => `<button data-in="${k}" aria-label="${e(x.name)}"${k === n ? ' aria-current="true"' : ''}><img src="${e(x.k)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div></article>`).join('')}</section>` : ''}
${makers.length ? `<section class="wrap">${head('user', 'Kenali pembuatnya', steps)}<ul class="shelf makers">${makers.map(([d, gs]) => `<li><a href="/?q=${encodeURIComponent(d)}" data-q="${e(d)}"><span class="fan">${gs.slice(0, 3).map((g) => `<img src="${e(g.k)}" alt="" loading="lazy" decoding="async">`).join('')}</span><strong>${e(d)}</strong><small>${gs.length} game</small></a></li>`).join('')}</ul></section>` : ''}
<section class="wrap" id="game">${head('pad', `<span id="kt">${L.allGames}</span> <mark id="jml" aria-live="polite">${games.length}</mark>`, `<button class="link" data-acak>${i('mix')}Pilihkan untuk saya</button>`)}
<div class="bar2"><div class="seg" role="group" aria-label="Platform"><button data-p="" aria-pressed="true">${L.all}</button><button data-p="main" aria-pressed="false">${i('play')}Main di sini</button>${['Mobile', 'PC', 'Web', 'Roblox'].map((p) => `<button data-p="${p}" aria-pressed="false">${i(p)}${label[p]}</button>`).join('')}<button data-p="simpan" aria-pressed="false">${i('heart')}Disimpan</button></div><div class="sel"><span class="pilih" data-judul="Pilih genre">${i('grid')}<select id="genre" aria-label="${L.category}"><option value="">Semua genre</option>${genres.map(([c, n]) => `<option value="${e(c)}">${e(c)} (${n})</option>`).join('')}</select>${i('down')}</span><span class="pilih" data-judul="Urutkan">${i('sort')}<select id="urut" aria-label="Urutkan"><option value="">Disarankan</option><option value="baru">Terbaru</option><option value="az">Nama A–Z</option></select>${i('down')}</span></div></div>
<ul class="wall short" id="katalog"${ramai.length > AWAL ? ` data-sisa="/katalog.txt?${conf.ver}"` : ''}>${list(ramai.slice(0, AWAL))}</ul><button class="more" id="semua">${t(L.more, { n: games.length })}</button><p id="kosong" hidden></p><p class="az"><a href="/semua-game/">Daftar semua game A–Z</a></p></section>
<section class="wrap">${head('read', L.latest, `<a href="${L.article}">${L.allArticles}</a>`)}<ul class="posts">${articles.slice(0, 4).map(post).join('')}</ul></section>${S ? `
<section class="wrap prose"><h2>${S.introTitle}</h2>${S.intro.map((p) => `<p>${e(t(p, { n: games.length }))}</p>`).join('')}<ul class="links">${hubLinks(hubs)}</ul>${S.faq.map(([q, x]) => `<h3>${e(q)}</h3><p>${e(x)}</p>`).join('')}</section>` : ''}`;
  };

  const shots = (g) => (g.shotUrls?.length ? `<div class="grup"><ul class="shelf pics">${g.shotUrls.map((s, k) => `<li><button data-zoom="${s.u}" aria-label="Perbesar gambar ${k + 1}"><img src="${s.u}" width="${s.w}" height="${s.h}" alt="Tampilan game ${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></button></li>`).join('')}</ul></div>` : '');

  const host = (g) => new URL(g.play).host.replace(/^www\./, '');
  // Khung chơi: nhúng được thì chơi ngay tại đây, không thì nút mở trang của tác giả ở tab mới. Phần chữ của trang giống nhau nên SEO không đổi.
  const stage = (g) => {
    const inti = `<div class="poster" style="--p:url('${e(g.l || g.k || '')}')">${art(g, true, `Sampul game ${g.name}`)}`;
    if (!g.play && !g.embed) return `<div class="stage">${inti}<strong class="segera">Belum rilis</strong>${g.info ? `<p>${i('out')}<a href="${e(g.info)}" target="_blank" rel="noopener nofollow">Pantau kabarnya di ${e(new URL(g.info).host.replace(/^www\./, ''))}</a></p>` : ''}</div></div>`;
    if (!g.embed) return `<div class="stage">${inti}<a class="btn big" data-play data-slug="${g.slug}" href="${e(g.play)}" target="_blank" rel="noopener">${L.play}</a><p>${i('out')}Dibuka di ${e(host(g))}${g.note ? `<br><strong>${e(g.note)}</strong>` : ''}</p></div></div>`;
    return `<div class="stage frame">${inti}<a class="btn big" id="main" data-inline href="${e(g.play || g.embed)}">${L.play}</a>${g.dalam ? '' : `<p>Dimuat dari ${e(host(g))}</p>`}</div><iframe id="play" hidden data-src="${e(g.embed)}" title="${e(g.name)}" allow="autoplay; fullscreen; gamepad; clipboard-write; accelerometer; gyroscope; screen-wake-lock${g.camera ? '; camera' : ''}" allowfullscreen></iframe><div class="under"><strong>${e(g.name)}</strong>${g.dalam ? '' : `<a href="${e(g.play)}" target="_blank" rel="noopener">Layar kosong? Buka di tab baru</a>`}<button class="btn" id="full" hidden data-x="${L.exit}">${L.full}</button></div></div>`;
  };
  const threads = (g, url) => `<a class="btn utas" href="https://www.threads.com/intent/post?${e(new URLSearchParams({ text: `Lagi main ${g.name}. ${g.excerpt ?? ''}`.trim().slice(0, 400), url: cfg.siteUrl + url }))}" target="_blank" rel="noopener">${i('threads')}Bagikan ke Threads</a>`;
  const komentar = (g) => (conf.komentar ? `<section class="komen" id="komentar" data-api="${e(conf.komentar)}" data-game="${g.slug}">${head('chat', 'Komentar <mark hidden></mark>')}
<form><p class="siapa"><i class="ava" aria-hidden="true"></i><span>Kamu tampil sebagai <b></b></span><button type="button" class="circle" aria-label="Ganti nama acak">${i('dice')}</button></p><label class="vh" for="teks">Komentar</label><textarea id="teks" name="teks" rows="3" minlength="2" maxlength="500" required placeholder="Gimana gamenya? Tulis di sini, tanpa perlu login."></textarea><input class="vh" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="kirim"><small aria-live="polite">Tanpa tautan, maksimal 500 huruf.</small><button class="btn">Kirim</button></div></form><ul aria-live="polite"></ul></section>` : '');

  const game = (g, { crumb, stage, reads, guide }) => {
    const mine = g.developer ? games.filter((x) => x !== g && x.developer === g.developer).slice(0, 12) : [];
    const same = tetap(g.slug, games.filter((x) => x !== g && x.category === g.category && !mine.includes(x))).slice(0, 12);
    const fakta = [['Genre', `<a href="${catUrl(g.category)}">${e(g.category)}</a>`], ['Pembuat', g.developer && `<a href="/?q=${encodeURIComponent(g.developer)}#game">${e(g.developer)}</a>`], ['Platform', platforms(g).map((p) => label[p] ?? e(p)).join(', ')], ['Dimainkan', g.embed ? 'Langsung di halaman ini' : g.play ? `Di ${e(host(g))}` : 'Belum rilis'], ['Usia', g.usia && `${e(g.usia)} <small>(perkiraan)</small>`], ['Kabar game', g.sumber && `<a href="${e(g.sumber)}" target="_blank" rel="noopener nofollow">Postingan di Threads</a>`]].filter(([, v]) => v);
    return `<div class="wrap gp">${crumb}${stage}
<div class="judul"><div><h1>${e(g.name)}</h1><p class="dev">${g.developer ? `${i('user')}<a href="/?q=${encodeURIComponent(g.developer)}#game">${e(g.developer)}</a>` : `<span>${e(g.category)}</span>`}</p></div><div class="do">${heart(g)}${threads(g, gameUrl(g))}<button class="heart" data-share aria-label="Bagikan">${i('share')}</button>${g.embed && !g.dalam ? `<a class="btn alt" data-play href="${e(g.play)}" target="_blank" rel="noopener">${i('out')}Tab baru</a>` : ''}</div></div>
<div class="dua"><div class="info">${g.excerpt ? `<p class="lead">${e(g.excerpt)}</p>` : ''}${g.about ? `<h2>Tentang ${e(g.name)}</h2>${g.about.split('\n\n').map((p) => `<p>${e(p)}</p>`).join('')}` : ''}${g.how ? `<h2>${L.how}</h2><ol>${g.how.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : ''}${guide ? `<p class="pandu"><a href="${L.article}${guide.slug}/">${i('read')}<span>${e(guide.title)}</span></a></p>` : ''}${hubs.some((x) => x.games.includes(g)) ? `<ul class="links">${hubLinks(hubs.filter((x) => x.games.includes(g)))}</ul>` : ''}</div>
<aside class="fakta"><h2>Info game</h2><dl>${fakta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></aside></div>
${g.shotUrls?.length ? `<section>${head('pad', 'Di dalam game', g.shotUrls.length > 2 ? steps : '')}<ul class="shelf pics">${g.shotUrls.map((s, k) => `<li><button data-zoom="${s.u}" aria-label="Perbesar gambar ${k + 1}"><img src="${s.u}" width="${s.w}" height="${s.h}" alt="${e(g.name)}, gambar ${k + 1}" loading="lazy" decoding="async"></button></li>`).join('')}</ul></section>` : ''}
${mine.length ? `<section>${head('user', 'Lainnya dari pembuat ini', mine.length > 5 ? steps : '')}<ul class="shelf">${list(mine)}</ul></section>` : ''}
${same.length ? `<section>${head('grid', L.similar, same.length > 5 ? steps : '')}<ul class="shelf">${list(same)}</ul></section>` : ''}
${komentar(g)}
<section>${head('read', L.readAlso)}<ul class="posts">${reads}</ul></section></div>`;
  };

  const header = (cur) => `${sprite}<header><div class="wrap mast"><a class="brand" href="/"><img src="/icon.svg" width="38" height="38" alt=""><span>${e(cfg.name)}<small>${e(cfg.tagline)}</small></span></a>
<nav class="top" aria-label="${L.nav}"><a href="/"${cur('/')}>${L.home}</a><a href="/#game"${cur('/#game')}>Katalog</a><a href="${L.article}"${cur(L.article)}>${L.articles}</a>${blog ? `<a href="/blog/"${cur('/blog/')}>Blog</a>` : ''}</nav>
<form action="/" role="search">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input type="search" name="q" placeholder="Cari game, pembuat, atau genre" aria-label="${L.search}" autocomplete="off" enterkeyhint="search"><kbd>/</kbd><ul id="saran" hidden></ul></form>
<a class="circle fav" href="/?p=simpan#game" aria-label="Disimpan">${i('heart')}</a><a class="btn acak" href="/?acak=1" data-acak>${i('mix')}<span>Acak</span></a></div></header>`;
  // Chân trang: thể loại và bộ sưu tập là liên kết thật cho người xem lẫn công cụ tìm kiếm; tên rút gọn vì đã có tiêu đề nhóm.
  // Số game và ngày cập nhật đổi liên tục nên chỉ ghi ở trang chủ (có tgl); nhờ vậy thêm một game không phải tải lại mọi trang.
  const footer = (tgl) => {
    const grup = (judul, xs, kelas) => (xs.length ? `<div class="${kelas}"><h2>${judul}</h2><ul>${xs.join('')}</ul></div>` : '');
    const genre = hubs.filter((x) => x.cat), topik = hubs.filter((x) => !x.cat);
    const li = (h, x, n) => `<li><a href="${h}"><span>${e(x)}</span>${n ? `<small>${n}</small>` : ''}</a></li>`;
    const pendek = (x) => x.h1.replace(/^Game (?=\S)/, '');
    return `<footer class="kaki"><div class="wrap"><div class="kaki-isi"><div class="kaki-merek"><a class="brand" href="/"><img src="/icon.svg" width="44" height="44" alt=""><span>${e(cfg.name)}</span></a><p>${t(L.footer)}</p><a class="btn alt" href="/#game">${i('pad')}Lihat ${tgl ? games.length : 'semua'} game</a></div>
${grup('Genre game', genre.map((x) => li(x.url, pendek(x), tgl && x.games.length)), 'kaki-genre')}
${grup('Koleksi', topik.map((x) => li(x.url, pendek(x))), 'kaki-topik')}
${grup('Jelajahi', [li('/semua-game/', 'Game A–Z'), li(L.article, L.allArticles), ...(blog ? [li('/blog/', 'Blog')] : []), li(L.about, L.aboutNav), li('/sitemap.xml', L.sitemap)], 'kaki-info')}</div>
<p class="copy">${tgl ? t(L.copy, { date: tgl }) : t(L.copy, { date: '#' }).replace(/^[^.]*#\. /, '')}</p></div></footer>`;
  };
  const tabs = (cur) => `<nav class="tabs" aria-label="${L.nav}">${[['/', 'home', L.home], ['/#game', 'grid', 'Katalog'], [L.article, 'read', L.articles], ...(blog ? [['/blog/', 'chat', 'Blog']] : []), ['/?p=simpan#game', 'heart', 'Disimpan']].map(([h, n, x]) => `<a href="${h}"${cur(h)}>${i(n)}${x}</a>`).join('')}</nav>`;
  return { home, sisa, game, stage, threads, komentar, header, footer, tabs, tile, shots, platforms };
};
