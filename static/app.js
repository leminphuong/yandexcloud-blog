const $ = (s, r = document) => r.querySelector(s);
const store = {
  get() { try { return JSON.parse(localStorage.getItem('recent')) || []; } catch { return []; } },
  add(slug) { try { localStorage.setItem('recent', JSON.stringify([slug, ...this.get().filter((s) => s !== slug)].slice(0, 12))); } catch {} },
};

const input = $('input[type=search]');
$('#find')?.addEventListener('click', (ev) => {
  ev.preventDefault();
  input.focus();
  input.select();
});

const grid = $('#grid');
if (grid) {
  const count = $('#count');
  const more = $('#more');
  const chips = [...document.querySelectorAll('[data-f]')];
  const params = new URLSearchParams(location.search);
  const flat = (s) => s.normalize('NFKC').toLowerCase().trim();
  let cat = params.get('k') || '';
  if (!chips.some((c) => c.dataset.f === cat)) cat = '';
  input.value = params.get('q') || '';

  const draw = () => {
    const q = flat(input.value);
    let n = 0;
    for (const li of grid.children) {
      const ok = (!cat || li.dataset.cat === cat) && flat(li.dataset.name).includes(q);
      li.hidden = !ok;
      n += ok;
    }
    if (cat || q) grid.classList.remove('short');
    more.hidden = !grid.classList.contains('short');
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === cat));
    count.textContent = count.dataset.t.replace('{n}', n);
    $('#none').hidden = n > 0;
  };
  const jump = () => $('#game').scrollIntoView();
  chips.forEach((c) => c.addEventListener('click', () => {
    cat = c.dataset.f;
    draw();
    c.scrollIntoView({ inline: 'center', block: 'nearest' });
    if ($('#game').getBoundingClientRect().top < 0) jump();
  }));
  more.addEventListener('click', () => {
    const next = [...grid.children].find((li) => !li.offsetParent);
    grid.classList.remove('short');
    draw();
    $('a', next)?.focus({ preventScroll: true });
  });
  let typed = false;
  input.addEventListener('input', () => {
    draw();
    if (input.value && !typed) jump();
    typed = !!input.value;
  });
  input.form.addEventListener('submit', (ev) => { ev.preventDefault(); draw(); jump(); input.blur(); });
  draw();
  if (cat || input.value) jump();

  const seen = store.get().map((s) => $(`[data-slug="${CSS.escape(s)}"]`, grid)).filter(Boolean);
  if (seen.length) {
    $('#recent ul').append(...seen.map((li) => {
      const copy = li.cloneNode(true);
      copy.hidden = false;
      return copy;
    }));
    $('#recent').hidden = false;
  }
}

const slug = document.body.dataset.game;
if (slug) document.querySelectorAll('[data-play]').forEach((a) => a.addEventListener('click', () => store.add(slug)));

// Game chơi trong trang: khung phủ kín cửa sổ trước, rồi xin toàn màn hình thật. Máy không cho
// (iPhone, trình duyệt trong app) thì vẫn phủ kín. Nút Back của điện thoại thoát game, không rời trang.
const start = $('#main');
if (start) {
  const game = $('#play');
  const full = $('#full');
  const poster = start.parentElement;
  const label = full.textContent;
  const root = document.documentElement;
  // Nút phóng to: giấu hẳn thanh tên game, chỉ chừa một tab nhỏ ở mép trên để mở lại.
  // iPhone không cho web xin toàn màn hình nên đây là cách rộng nhất ở đó.
  const max = document.createElement('button');
  const [besar, kecil] = root.lang.startsWith('zh') ? ['放大', '顯示選單'] : ['Perbesar', 'Tampilkan menu'];
  max.id = 'max';
  max.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/><path d="M5 9l7 7 7-7"/></svg>';
  // iPhone: Safari chỉ thu thanh địa chỉ khi người chơi tự vuốt trang, nên khi xoay ngang hiện lớp mời vuốt lên.
  // Chạm một cái là bỏ qua. Mở từ màn hình chính hoặc thanh đã thu thì không hiện.
  const geser = document.createElement('div');
  geser.id = 'geser';
  geser.hidden = true;
  geser.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7"/></svg><strong>${root.lang.startsWith('zh') ? '向上滑動，隱藏瀏覽器工具列' : 'Geser ke atas untuk menyembunyikan bilah browser'}</strong><span>${root.lang.startsWith('zh') ? '點一下可略過' : 'Ketuk untuk melewati'}</span>`;
  document.body.append(geser);
  let asal = null;
  const ajak = () => {
    const sempit = innerWidth > innerHeight && innerHeight <= 520 && innerHeight < Math.min(screen.width, screen.height) - 20;
    geser.hidden = !(root.classList.contains('penuh') && sempit && !navigator.standalone && !Element.prototype.requestFullscreen);
  };
  const usai = () => { geser.hidden = true; game.focus({ preventScroll: true }); };
  geser.addEventListener('touchend', () => { if (Math.abs(scrollY - asal) > 40) setTimeout(usai, 500); });
  geser.addEventListener('click', usai);
  addEventListener('orientationchange', () => setTimeout(ajak, 500));
  const penuh = (on) => {
    if (on && asal === null) asal = scrollY;
    root.classList.toggle('penuh', on);
    ajak();
    if (!on && asal !== null) { scrollTo({ top: asal, behavior: 'instant' }); asal = null; }
    max.setAttribute('aria-label', on ? kecil : besar);
    max.title = on ? kecil : besar;
  };
  penuh(false);
  full.before(max);
  max.addEventListener('click', () => {
    const on = !root.classList.contains('penuh');
    penuh(on);
    if (on && !document.fullscreenElement) poster.parentElement.requestFullscreen?.().catch(() => {});
    game.focus({ preventScroll: true });
  });
  const fill = (on) => {
    root.classList.toggle('fill', on);
    if (!on) penuh(false);
    full.textContent = on ? full.dataset.x : label;
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const close = () => {
    if (!root.classList.contains('fill')) return;
    if (history.state?.play) history.back();
    else fill(false);
  };
  const open = (ev) => {
    if (!game.src) {
      game.src = game.dataset.src;
      game.hidden = full.hidden = false;
      poster.hidden = true;
    }
    store.add(slug);
    // Giao diện có data-inline: màn hình rộng thì chơi ngay trong khung, bấm nút mới phủ kín.
    if (ev !== full && 'inline' in start.dataset && innerWidth >= 1000) { game.focus(); return; }
    if (!history.state?.play) history.pushState({ play: 1 }, '');
    fill(true);
    game.focus();
    poster.parentElement.requestFullscreen?.().catch(() => {});
  };
  poster.addEventListener('click', (ev) => { ev.preventDefault(); open(); });
  addEventListener('popstate', () => fill(false));
  document.addEventListener('fullscreenchange', () => document.fullscreenElement || close());
  full.addEventListener('click', () => (root.classList.contains('fill') ? close() : open(full)));
  if (history.state?.play) history.replaceState(null, '');
  if (location.hash === '#main') {
    history.replaceState(null, '', location.pathname);
    open();
  }
}
