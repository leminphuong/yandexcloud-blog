// Tìm trong Blog: chỉ tải chỉ mục khi người dùng gõ.
(() => {
  const f = document.querySelector('#bl-cari'); if (!f) return;
  const q = f.querySelector('input'), ul = document.querySelector('#bl-hasil'), isi = document.querySelector('#bl-isi'); let data;
  const rapi = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cari = async () => {
    const k = rapi(q.value).split(/\s+/).filter(Boolean);
    if (!k.length) { ul.hidden = true; isi.hidden = false; return; }
    data ??= fetch(f.dataset.src).then((r) => r.json());
    const d = await data, kini = rapi(q.value).split(/\s+/).filter(Boolean);
    if (!kini.length) return;
    const ada = d.filter((x) => kini.every((w) => rapi(x.join(' ')).includes(w))).slice(0, 40);
    ul.replaceChildren(...(ada.length ? ada : [null]).map((x) => {
      const li = document.createElement('li'); if (!x) { li.textContent = 'Belum ada artikel yang cocok. Coba kata lain.'; return li; }
      const a = document.createElement('a'), s = document.createElement('strong'), t = document.createElement('small'); a.href = x[1]; s.textContent = x[0]; t.textContent = x[2]; a.append(s, t); li.append(a); return li;
    }));
    ul.hidden = false; isi.hidden = true;
  };
  q.addEventListener('input', () => cari().catch(() => { data = undefined; }));
  f.addEventListener('submit', (ev) => { ev.preventDefault(); cari(); });
  const awal = new URLSearchParams(location.search).get('q'); if (awal) { q.value = awal; cari(); }
})();
document.querySelectorAll('[data-salin]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.salin); b.textContent = 'Tautan disalin'; } catch { prompt('Salin tautan ini:', b.dataset.salin); } }));
