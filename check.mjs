// "node check.mjs [mã...]" kiểm tra dist/ trước khi đăng: trang trống, mã thô, link và ảnh hỏng. Có lỗi thì thoát mã 1, workflow dừng, trang cũ giữ nguyên.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import sites from './config.mjs';

let bad = 0;
const pick = process.argv.slice(2);
for (const [site, cfg] of Object.entries(sites).filter(([s]) => !pick.length || pick.includes(s))) {
  const root = `dist/${site}`;
  const errors = new Set();
  const pages = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
  if (pages.filter((f) => f.startsWith('game')).length < 10) errors.add('có dưới 10 game, dữ liệu nguồn có thể đã hỏng');
  for (const f of pages) {
    const h = readFileSync(`${root}/${f}`, 'utf8').replace(/ data-t="[^"]*"/, ''); // mẫu đếm cho app.js
    if (/\$\{|>undefined<|"undefined"|\bNaN\b|Invalid Date|\{(name|date|host|dev|cat|n)\}/.test(h)) errors.add(`mã thô: ${f}`);
    if (f !== '404.html' && !h.includes(`rel="canonical" href="${cfg.siteUrl.replace(/[&<>"']/g, '')}/`)) errors.add(`sai canonical: ${f}`);
    for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const p = root + decodeURIComponent(u.split(/[?#]/)[0]);
      if (!existsSync(p) || (statSync(p).isDirectory() && !existsSync(`${p}/index.html`))) errors.add(`link hỏng: ${f} -> ${u}`);
    }
  }
  console.log(`${site}: ${pages.length} trang, ${errors.size ? `${errors.size} lỗi` : 'đạt'}`);
  if (errors.size) console.error([...errors].slice(0, 30).join('\n'));
  bad += errors.size;
}
process.exit(bad ? 1 : 0);
