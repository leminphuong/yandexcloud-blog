// Markdown của bài Blog -> HTML. Cú pháp riêng:
//   ::game slug          thẻ game lấy từ dữ liệu; các dòng sau là nhận xét riêng của bài, dòng "Sorotan: a; b; c" là điểm nổi bật; kết thúc bằng ::
//   ::tabel              bảng so sánh tự dựng từ các game có thẻ trong bài
//   ::video <mã YouTube> | tên video
//   ::html ... ::        HTML thuần, chỉ giữ thẻ an toàn
export const e = (s = '') => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const aman = (u) => /^(https:\/\/|\/(?!\/)|#)/.test(u);
export const inline = (s) => e(s)
  .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => (aman(u) ? `<img src="${u}" alt="${a}" loading="lazy" decoding="async">` : a))
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => (aman(u) ? `<a href="${u}"${u.startsWith('https') ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : t))
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');

const THE = new Set('p,h2,h3,h4,ul,ol,li,a,strong,em,b,i,br,table,thead,tbody,tr,th,td,img,figure,figcaption,blockquote,code,pre,hr'.split(','));
export const sach = (h) => h.replace(/<(script|style|iframe|object|svg|form)[\s\S]*?(<\/\1>|$)/gi, '').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(\/?)([a-zA-Z0-9]+)((?:[^>"']|"[^"]*"|'[^']*')*)>/g, (m, dong, t, a) => {
    t = t.toLowerCase();
    if (!THE.has(t)) return '';
    if (dong) return `</${t}>`;
    const giu = [...a.matchAll(/([a-z]+)\s*=\s*("([^"]*)"|'([^']*)')/gi)].map(([, k, , x, y]) => [k.toLowerCase(), x ?? y]).filter(([k, v]) => ({ href: t === 'a' && aman(v), src: t === 'img' && aman(v), alt: t === 'img', width: t === 'img' && /^\d+$/.test(v), height: t === 'img' && /^\d+$/.test(v) })[k]);
    return `<${t}${giu.map(([k, v]) => ` ${k}="${v.replace(/[<>"]/g, '')}"`).join('')}${t === 'img' ? ' loading="lazy"' : ''}>`;
  }).replace(/<(?![/a-zA-Z])/g, '&lt;');

// Tách thành khối để dựng HTML, đếm từ và kiểm tra dùng chung một cách hiểu.
export function pecah(md) {
  const L = String(md).replace(/\r/g, '').split('\n'), out = [];
  for (let i = 0; i < L.length;) {
    const l = L[i].trim();
    if (!l) { i++; continue; }
    let m;
    if ((m = l.match(/^::game\s+([a-z0-9-]+)$/))) {
      const isi = []; let sorotan = []; i++;
      while (i < L.length && L[i].trim() !== '::') { if (/^(::game|## )/.test(L[i])) { out.push({ t: 'galat', x: `thẻ game ${m[1]} thiếu dòng ::` }); break; } const s = L[i].match(/^\s*Sorotan:\s*(.+)$/); if (s) sorotan = s[1].split(';').map((x) => x.trim()).filter(Boolean); else if (L[i].trim()) isi.push(L[i].trim()); i++; }
      if (L[i]?.trim() === '::') i++;
      out.push({ t: 'game', slug: m[1], isi, sorotan });
    } else if (l === '::tabel') { out.push({ t: 'tabel' }); i++; } else if ((m = l.match(/^::video\s+([\w-]{11})\s*(?:\|\s*(.+))?$/))) { out.push({ t: 'video', id: m[1], x: m[2] ?? 'Video' }); i++; } else if (l === '::html') {
      const isi = []; i++;
      while (i < L.length && L[i].trim() !== '::') isi.push(L[i++]);
      i++; out.push({ t: 'html', x: sach(isi.join('\n')) });
    } else if (l.startsWith('::')) { out.push({ t: 'galat', x: `lệnh lạ "${l.slice(0, 40)}"` }); i++; } else if ((m = l.match(/^(#{2,4}) (.+)$/))) { out.push({ t: 'h', n: m[1].length, x: m[2].trim() }); i++; } else if (/^\|/.test(l)) {
      const r = []; while (i < L.length && /^\|/.test(L[i].trim())) r.push(L[i++].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      out.push({ t: 'table', r: r.filter((x) => !x.every((c) => /^:?-+:?$/.test(c))) });
    } else if ((m = l.match(/^(\d+\.|[-*]) /))) {
      const so = /\d/.test(m[1]), r = [], re = so ? /^\d+\. / : /^[-*] /;
      while (i < L.length && re.test(L[i].trim())) r.push(L[i++].trim().replace(re, ''));
      out.push({ t: so ? 'ol' : 'ul', r });
    } else if (l.startsWith('> ')) { out.push({ t: 'quote', x: l.slice(2) }); i++; } else {
      const r = [l]; i++;
      while (i < L.length && L[i].trim() && !/^(#{2,4} |::|\||\d+\. |[-*] |> )/.test(L[i].trim())) r.push(L[i++].trim());
      out.push({ t: 'p', x: r.join(' ') });
    }
  }
  return out;
}

const polos = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*]/g, '');
// Chữ do người viết (kể cả nhận xét trong thẻ game), không tính dữ liệu tự chèn.
export const teks = (blok) => blok.flatMap((b) => (b.t === 'game' ? [...b.isi, ...b.sorotan] : b.r ? b.r.flat() : b.t === 'html' ? [b.x.replace(/<[^>]+>/g, ' ')] : b.x && b.t !== 'galat' ? [b.x] : [])).map(polos).join('\n');
export const hitungKata = (s) => (String(s).match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
export const daftarIsi = (blok) => { const ada = new Map(); return blok.filter((b) => b.t === 'h').map((b) => { let id = slugify(polos(b.x)) || 'bagian'; const n = ada.get(id) ?? 0; ada.set(id, n + 1); if (n) id += `-${n + 1}`; b.id = id; return { id, text: polos(b.x), level: b.n }; }); };

export const label = { Web: 'Browser', Mobile: 'HP', PC: 'PC', Roblox: 'Roblox' };
// ctx: { game(slug) -> dữ liệu game hoặc undefined, kartu(g, blok, i) -> HTML thẻ game }
export function html(md, ctx) {
  const blok = pecah(md); daftarIsi(blok);
  const kartu = blok.filter((b) => b.t === 'game').map((b) => ctx.game(b.slug)).filter(Boolean);
  let n = 0;
  return blok.map((b) => {
    switch (b.t) {
      case 'h': return `<h${b.n} id="${b.id}">${inline(b.x)}</h${b.n}>`;
      case 'p': return `<p>${inline(b.x)}</p>`;
      case 'quote': return `<blockquote><p>${inline(b.x)}</p></blockquote>`;
      case 'ol': case 'ul': return `<${b.t}>${b.r.map((x) => `<li>${inline(x)}</li>`).join('')}</${b.t}>`;
      case 'table': return `<div class="tb"><table><thead><tr>${b.r[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.r.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'tabel': return kartu.length < 2 ? '' : `<div class="tb"><table><thead><tr><th>Game</th><th>Genre</th><th>Perangkat</th><th>Perkiraan usia</th><th>Main di sini</th></tr></thead><tbody>${kartu.map((g) => `<tr><td><a href="/game/${g.slug}/">${e(g.name)}</a></td><td>${e(g.category)}</td><td>${e((g.platforms?.length ? g.platforms : ['Web']).map((p) => label[p] ?? p).join(', '))}</td><td>${e(g.usia ?? 'Belum ada data')}</td><td>${g.embed ? 'Ya' : g.play ? 'Buka situs resmi' : 'Belum rilis'}</td></tr>`).join('')}</tbody></table></div>`;
      case 'game': { const g = ctx.game(b.slug); return g ? ctx.kartu(g, b, n++) : ''; }
      case 'video': return `<p class="vid"><a class="btn alt" href="https://www.youtube.com/watch?v=${b.id}" target="_blank" rel="noopener">${e(b.x)} (YouTube)</a></p>`;
      case 'html': return b.x;
      default: return '';
    }
  }).join('\n');
}
