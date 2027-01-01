
// ===== Giao diện poster (poster.mjs), nối sau app.js: dùng lại $, store, input, slug =====
const all = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const saved = {
  get() { try { return JSON.parse(localStorage.getItem('simpan')) || []; } catch { return []; } },
  flip(s) { const x = this.get(); try { localStorage.setItem('simpan', JSON.stringify(x.includes(s) ? x.filter((y) => y !== s) : [s, ...x])); } catch {} },
};
const toast = (m) => {
  $('#toast')?.remove();
  const d = document.createElement('div');
  d.id = 'toast'; d.role = 'status'; d.textContent = m;
  document.body.append(d);
  setTimeout(() => d.remove(), 2200);
};
const hearts = () => { const x = saved.get(); all('[data-heart]').forEach((b) => b.setAttribute('aria-pressed', x.includes(b.dataset.heart))); };
let redraw = () => {};
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-heart],[data-step],[data-share],[data-zoom],[data-play]');
  if (!b) return;
  const d = b.dataset;
  if (d.heart) { saved.flip(d.heart); hearts(); redraw(); toast(saved.get().includes(d.heart) ? 'Disimpan' : 'Dihapus dari simpanan'); }
  if (d.step) { const u = b.closest('section').querySelector('.shelf'); u.scrollBy({ left: d.step * u.clientWidth * 0.85, behavior: calm ? 'auto' : 'smooth' }); }
  if (d.play !== undefined && d.slug) store.add(d.slug);
  if (d.zoom) {
    const box = document.createElement('dialog');
    box.innerHTML = '<img alt=""><button class="circle" aria-label="Tutup">✕</button>';
    $('img', box).src = d.zoom;
    box.addEventListener('click', () => box.close());
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  }
  if (d.share !== undefined) {
    const x = { title: document.title, url: location.origin + location.pathname };
    try { if (navigator.share) await navigator.share(x); else { await navigator.clipboard.writeText(x.url); toast('Tautan disalin'); } } catch {}
  }
});
$('[data-buka]')?.addEventListener('click', (ev) => { $('.posts.short').classList.remove('short'); ev.target.remove(); });
hearts();
addEventListener('pageshow', hearts);
addEventListener('keydown', (ev) => { if (ev.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { ev.preventDefault(); input.focus(); } });

const spot = $('#spot');
if (spot) {
  const slides = all('.slide', spot), dots = all('[data-go]', spot), pause = $('#pause');
  let at = 0, stop = calm, busy = false, timer;
  const go = (n) => {
    at = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('on', k === at); s.inert = k !== at; });
    dots.forEach((s, k) => (k === at ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current')));
    $('.num b', spot).textContent = String(at + 1).padStart(2, '0');
    plan();
  };
  const plan = () => { clearTimeout(timer); if (!stop && !busy && !document.hidden) timer = setTimeout(() => go(at + 1), 6500); };
  const mark = () => { pause.setAttribute('aria-pressed', stop); pause.setAttribute('aria-label', stop ? 'Putar' : 'Jeda'); plan(); };
  pause.addEventListener('click', () => { stop = !stop; mark(); });
  dots.forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));
  all('[data-turn]', spot).forEach((b) => b.addEventListener('click', () => go(at + +b.dataset.turn)));
  for (const [on, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) spot.addEventListener(on, (ev) => { if (ev.pointerType !== 'touch') { busy = v; plan(); } });
  let x0 = null;
  spot.addEventListener('touchstart', (ev) => { x0 = [ev.touches[0].clientX, ev.touches[0].clientY]; }, { passive: true });
  spot.addEventListener('touchend', (ev) => { const t = ev.changedTouches[0], dx = t.clientX - x0[0]; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - x0[1]) * 1.5) go(at + (dx < 0 ? 1 : -1)); });
  document.addEventListener('visibilitychange', plan);
  mark();
}
all('[data-in]').forEach((b) => b.addEventListener('click', () => all('.in').forEach((s, k) => { s.hidden = k !== +b.dataset.in; })));

const wall = $('#katalog');
if (wall) {
  const flat = (s) => s.normalize('NFKC').toLowerCase().trim();
  const cards = [...wall.children], base = [...cards], more = $('#semua'), genre = $('#genre'), order = $('#urut'), plat = all('[data-p]'), none = $('#kosong'), recent = $('#recent');
  const q0 = new URLSearchParams(location.search);
  input.value = q0.get('q') || '';
  genre.value = q0.get('k') || ''; if (genre.selectedIndex < 0) genre.value = '';
  order.value = q0.get('s') || ''; if (order.selectedIndex < 0) order.value = '';
  let p = plat.some((b) => b.dataset.p === q0.get('p')) ? q0.get('p') : '', open = false;
  const jump = () => $('#game').scrollIntoView();
  // Phần danh mục chưa có trong trang, tải một lần khi cần.
  let sisa = wall.dataset.sisa;
  const total = $('#jml').textContent;
  const penuh = () => (sisa ? (penuh.p ??= fetch(sisa).then((r) => (r.ok ? r.text() : Promise.reject())).then((h) => {
    const t = document.createElement('template');
    t.innerHTML = h;
    const x = [...t.content.children];
    cards.push(...x); base.push(...x); sisa = ''; sort(); hearts();
  }).catch(() => { penuh.p = null; toast('Sebagian game belum termuat. Coba lagi.'); })) : Promise.resolve());
  redraw = () => {
    const words = flat(input.value).split(/\s+/).filter(Boolean), keep = saved.get();
    let n = 0;
    for (const li of cards) {
      const d = li.dataset, name = flat(d.name);
      const ok = (!genre.value || d.cat === genre.value) && (!p || (p === 'simpan' ? keep.includes(d.slug) : d.plat.split(' ').includes(p))) && words.every((w) => name.includes(w));
      li.hidden = !ok; n += ok;
    }
    const busy = genre.value || p || words.length;
    if (sisa && busy) penuh().then(() => { if (!sisa) { redraw(); if (document.activeElement === input) suggest(); } });
    tulisPilih();
    wall.classList.toggle('short', !open && !busy);
    more.hidden = open || !!busy;
    plat.forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === p));
    $('#jml').textContent = sisa ? (busy ? '…' : total) : n;
    none.hidden = n > 0 || !!sisa;
    none.textContent = p === 'simpan' && !keep.length ? 'Belum ada game yang disimpan. Ketuk ikon hati di sampul game.' : 'Tidak ada game yang cocok. Coba kata lain atau pilih Semua.';
  };
  // Điện thoại: thay hộp chọn của hệ điều hành bằng tấm chọn trượt từ dưới lên. Không có JS thì <select> vẫn dùng được.
  const label = (o) => o.textContent.match(/^(.*?)(?: \((\d+)\))?$/);
  const pilih = [genre, order].map((sel) => {
    const box = sel.parentElement, b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); sel.after(b);
    b.addEventListener('click', () => {
      const d = document.createElement('dialog'), h = document.createElement('header'), h2 = document.createElement('h2'), x = document.createElement('button'), ul = document.createElement('ul');
      const ikon = (n) => { const t = document.createElement('template'); t.innerHTML = `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`; return t.content; };
      d.className = 'lembar'; h2.id = 'judul-lembar'; h2.textContent = box.dataset.judul; d.setAttribute('aria-labelledby', h2.id);
      x.className = 'circle'; x.type = 'button'; x.setAttribute('aria-label', 'Tutup'); x.append(ikon('x')); h.append(h2, x);
      if (sel.length > 6) ul.className = 'dua';
      for (const o of sel.options) {
        const li = document.createElement('li'), y = document.createElement('button'), s = document.createElement('span'), [, nama, n] = label(o), on = o.selected;
        y.type = 'button'; y.setAttribute('aria-pressed', on); s.textContent = nama; y.append(s);
        if (on) y.append(ikon('check')); else if (n) { const m = document.createElement('small'); m.textContent = n; y.append(m); }
        y.addEventListener('click', () => { sel.value = o.value; d.close(); sel.dispatchEvent(new Event('change')); });
        li.append(y); ul.append(li);
      }
      d.append(h, ul);
      x.addEventListener('click', () => d.close());
      d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
      d.addEventListener('close', () => { d.remove(); b.focus({ preventScroll: true }); });
      document.body.append(d); d.showModal(); $('[aria-pressed=true]', d)?.focus();
    });
    return () => { const o = sel.options[sel.selectedIndex]; b.textContent = label(o)[1]; b.setAttribute('aria-label', `${box.dataset.judul}: ${b.textContent}`); [b, sel].forEach((y) => y.classList.toggle('aktif', !!sel.value)); };
  });
  const tulisPilih = () => pilih.forEach((f) => f());
  const sort = () => { wall.append(...(order.value === 'baru' ? [...base].sort((a, b) => b.dataset.at - a.dataset.at) : order.value === 'az' ? [...base].sort((a, b) => a.dataset.name.localeCompare(b.dataset.name)) : base)); };
  plat.forEach((b) => b.addEventListener('click', () => { p = b.dataset.p; redraw(); }));
  genre.addEventListener('change', () => redraw());
  order.addEventListener('change', async () => { tulisPilih(); await penuh(); sort(); });
  more.addEventListener('click', async () => { more.disabled = true; await penuh(); more.disabled = false; const next = cards.find((li) => !li.offsetParent); open = true; redraw(); $('a', next)?.focus({ preventScroll: true }); });
  all('[data-q]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); p = genre.value = ''; input.value = a.dataset.q; redraw(); jump(); }));
  all('a[href^="/?p="]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); genre.value = input.value = ''; p = new URL(a.href).searchParams.get('p'); redraw(); jump(); }));
  $('#allgenre').addEventListener('click', () => { genre.value = input.value = p = ''; redraw(); });
  const lucky = async () => { await penuh(); const x = cards.filter((li) => !li.hidden); const li = (x.length ? x : cards)[Math.floor(Math.random() * (x.length || cards.length))]; location.href = $('a', li).href; };
  all('[data-acak]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); lucky(); }));

  const hint = $('#saran');
  const suggest = () => {
    const words = flat(input.value).split(/\s+/).filter(Boolean);
    const hit = words.length ? base.filter((li) => words.every((w) => flat(li.dataset.name).includes(w))).slice(0, 6) : [];
    hint.replaceChildren(...hit.map((li) => {
      const x = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span'), m = document.createElement('small'), c = $('.cover', li).cloneNode(true);
      a.href = $('a', li).href; m.textContent = $('small span', li).textContent; s.append($('strong', li).textContent, m); a.append(c, s); x.append(a);
      return x;
    }));
    hint.hidden = !hit.length;
  };
  input.addEventListener('input', () => { suggest(); redraw(); });
  input.addEventListener('focus', () => { penuh(); suggest(); });
  input.form.addEventListener('submit', (ev) => { ev.preventDefault(); hint.hidden = true; redraw(); jump(); input.blur(); });
  document.addEventListener('pointerdown', (ev) => { if (!input.form.contains(ev.target)) hint.hidden = true; });
  input.form.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') hint.hidden = true;
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && !hint.hidden) {
      ev.preventDefault();
      const x = [input, ...all('a', hint)];
      x[(x.indexOf(document.activeElement) + (ev.key === 'ArrowDown' ? 1 : -1) + x.length) % x.length].focus();
    }
  });

  sort(); redraw();
  if (order.value) penuh().then(redraw);
  if (q0.has('acak')) lucky();
  else if (genre.value || input.value || p || order.value) jump();
  const seen = () => store.get().map((s) => base.find((li) => li.dataset.slug === s)).filter(Boolean);
  const lihat = () => { const x = seen(); if (x.length) { $('ul', recent).replaceChildren(...x.map((li) => { const c = li.cloneNode(true); c.hidden = false; return c; })); recent.hidden = false; } };
  lihat();
  if (sisa && seen().length < store.get().length) penuh().then(lihat);
}

// Bình luận: tên ngẫu nhiên giữ trong máy, không cần đăng nhập. Chữ của người khác chỉ đưa vào bằng textContent.
const komen = $('#komentar');
if (komen) {
  const A = 'Kucing Musang Badak Komodo Elang Rusa Kancil Lele Panda Bebek Tupai Gajah Harimau Merpati Kelinci Cendrawasih Belut Kura Landak Beruang'.split(' ');
  const B = 'Santai Gesit Ceria Kalem Sakti Jenaka Berani Ngantuk Lapar Lincah Bijak Kocak Hebat Riang Tangguh Cerdik'.split(' ');
  const ask = (x) => x[Math.floor(Math.random() * x.length)];
  const form = $('form', komen), list = $('ul', komen), say = $('.kirim small', komen), send = $('.kirim .btn', komen), sum = $('mark', komen), hint = say.textContent;
  const api = komen.dataset.api, game = komen.dataset.game;
  const hueOf = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const face = (el, n) => { el.textContent = n[0]; el.style.setProperty('--h', hueOf(n)); };
  let nama = '';
  const name = (n) => { nama = n; try { localStorage.setItem('nama', n); } catch {} $('.siapa b', komen).textContent = n; face($('.ava', komen), n); };
  const roll = () => name(`${ask(A)} ${ask(B)} ${Math.floor(Math.random() * 99) + 1}`);
  try { const n = localStorage.getItem('nama'); if (n) name(n); else roll(); } catch { roll(); }
  $('.siapa button', komen).addEventListener('click', roll);
  const ago = (d) => { const m = Math.max(0, (Date.now() - Date.parse(d)) / 6e4), f = new Intl.RelativeTimeFormat('id', { numeric: 'auto' }); return m < 1 ? 'baru saja' : m < 60 ? f.format(-Math.floor(m), 'minute') : m < 1440 ? f.format(-Math.floor(m / 60), 'hour') : m < 43200 ? f.format(-Math.floor(m / 1440), 'day') : new Date(d).toLocaleDateString('id', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const row = (c) => {
    const li = document.createElement('li'), a = document.createElement('i'), d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('time'), p = document.createElement('p');
    a.className = 'ava'; face(a, c.nama); b.textContent = c.nama; t.dateTime = c.at; t.textContent = ago(c.at); p.textContent = c.teks;
    d.append(b, t, p); li.append(a, d);
    return li;
  };
  const note = (s) => { const li = document.createElement('li'); li.className = 'kosong'; li.textContent = s; list.replaceChildren(li); };
  const tally = (n) => { sum.textContent = n; sum.hidden = !n; };
  let n = 0;
  const load = async () => {
    try {
      const r = await fetch(`${api}?game=${game}`);
      if (!r.ok) throw 0;
      const { items } = await r.json();
      n = items.length; tally(n);
      if (n) list.replaceChildren(...items.map(row)); else note('Belum ada komentar. Jadi yang pertama!');
    } catch { note('Komentar belum bisa dimuat. Coba muat ulang halaman.'); }
  };
  new IntersectionObserver((x, o) => { if (x.some((v) => v.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '400px' }).observe(komen);
  const why = { cepat: 'Tunggu sebentar sebelum mengirim lagi.', tautan: 'Komentar tidak boleh berisi tautan atau nomor HP.', kata: 'Ada kata yang tidak diizinkan. Coba ubah kalimatnya.', sama: 'Komentar yang sama sudah ada.', panjang: 'Tulis 2 sampai 500 huruf.' };
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    send.disabled = true; say.textContent = 'Mengirim...'; say.className = '';
    try {
      // text/plain để trình duyệt không phải hỏi trước (preflight)
      const r = await fetch(api, { method: 'POST', body: JSON.stringify({ game, nama, teks: form.teks.value, situs: form.situs.value }) });
      const x = await r.json();
      if (!r.ok) throw x.error;
      if (x.item) { $('.kosong', list)?.remove(); list.prepend(row(x.item)); tally(++n); }
      form.teks.value = ''; say.textContent = 'Terkirim. Terima kasih!';
      setTimeout(() => { say.textContent = hint; }, 4000);
    } catch (err) { say.className = 'salah'; say.textContent = why[err] ?? 'Gagal terkirim. Coba lagi sebentar lagi.'; }
    send.disabled = false;
  });
}
