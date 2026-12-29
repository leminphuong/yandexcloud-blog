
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
  redraw = () => {
    const words = flat(input.value).split(/\s+/).filter(Boolean), keep = saved.get();
    let n = 0;
    for (const li of cards) {
      const d = li.dataset, name = flat(d.name);
      const ok = (!genre.value || d.cat === genre.value) && (!p || (p === 'simpan' ? keep.includes(d.slug) : d.plat.split(' ').includes(p))) && words.every((w) => name.includes(w));
      li.hidden = !ok; n += ok;
    }
    const busy = genre.value || p || words.length;
    wall.classList.toggle('short', !open && !busy);
    more.hidden = open || !!busy;
    plat.forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === p));
    $('#jml').textContent = n;
    none.hidden = n > 0;
    none.textContent = p === 'simpan' && !keep.length ? 'Belum ada game yang disimpan. Ketuk ikon hati di sampul game.' : 'Tidak ada game yang cocok. Coba kata lain atau pilih Semua.';
  };
  const sort = () => { wall.append(...(order.value === 'baru' ? [...base].sort((a, b) => b.dataset.at - a.dataset.at) : order.value === 'az' ? [...base].sort((a, b) => a.dataset.name.localeCompare(b.dataset.name)) : base)); };
  plat.forEach((b) => b.addEventListener('click', () => { p = b.dataset.p; redraw(); }));
  genre.addEventListener('change', () => redraw());
  order.addEventListener('change', sort);
  more.addEventListener('click', () => { const next = cards.find((li) => !li.offsetParent); open = true; redraw(); $('a', next)?.focus({ preventScroll: true }); });
  all('[data-g]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); p = ''; input.value = ''; genre.value = a.dataset.g; redraw(); jump(); }));
  all('[data-q]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); p = genre.value = ''; input.value = a.dataset.q; redraw(); jump(); }));
  all('a[href="/?p=simpan#game"]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); genre.value = input.value = ''; p = 'simpan'; redraw(); jump(); }));
  $('#allgenre').addEventListener('click', () => { genre.value = input.value = p = ''; redraw(); });
  const lucky = () => { const x = cards.filter((li) => !li.hidden); const li = (x.length ? x : cards)[Math.floor(Math.random() * (x.length || cards.length))]; location.href = $('a', li).href; };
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
  input.addEventListener('focus', suggest);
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
  if (q0.has('acak')) lucky();
  else if (genre.value || input.value || p || order.value) jump();
  const seen = store.get().map((s) => base.find((li) => li.dataset.slug === s)).filter(Boolean);
  if (seen.length) { $('ul', recent).append(...seen.map((li) => { const c = li.cloneNode(true); c.hidden = false; return c; })); recent.hidden = false; }
}
