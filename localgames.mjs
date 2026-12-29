// Lấy danh sách game Malaysia từ localgames.duabitstudio.com cho trang id: node localgames.mjs
// Ghi them/localgames.json và ảnh vào them/lg/. Chạy lại thì cập nhật, ảnh đã có được giữ nguyên.
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const SITE = 'https://localgames.duabitstudio.com';
// Link chết, hoặc đã có sẵn trên trang id (kiểm tra ngày 29/12/2026).
const skip = new Set(['Block C Mamak , Lari hantu kejar!', 'Kempen 222', 'Ed', 'Seram']);
const cats = { Action: 'Aksi', Adventure: 'Petualangan', Casual: 'Kasual', Cozy: 'Santai', Educational: 'Edukasi', Fighting: 'Pertarungan', Horror: 'Horor', Platformer: 'Platformer', Puzzle: 'Asah Otak', RPG: 'RPG', Racing: 'Balapan', Rhythm: 'Ritme', Shooter: 'Tembak-tembakan', Simulation: 'Simulasi', Sports: 'Olahraga', Strategy: 'Strategi', Survival: 'Bertahan Hidup', Tycoon: 'Tycoon' };
const on = { Mobile: 'HP', PC: 'PC', Web: 'browser', Roblox: 'Roblox' };
const and = (a) => (a.length > 2 ? `${a.slice(0, -1).join(', ')}, dan ${a.at(-1)}` : a.join(' dan '));

const get = async (u) => {
  const r = await fetch(new URL(u, SITE), { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  return r;
};
const html = await (await get('/')).text();
const boot = JSON.parse(html.match(/const BOOT = (\{.*\});?\r?\n/)?.[1] ?? '{}');
if (!(boot.games?.length > 50)) throw new Error('Không đọc được danh sách game, trang nguồn có thể đã đổi.');

await mkdir('them/lg', { recursive: true });
const used = new Set();
const games = boot.games.filter((g) => g.status === 'live' && !skip.has(g.t)).map((g) => {
  let slug = g.slug.replace(/-[0-9a-f]{6}$/, '');
  if (used.has(slug)) slug = g.slug;
  used.add(slug);
  const link = new URL(g.link.replace(/^http:/, 'https:'));
  for (const k of ['dari', 'src']) link.searchParams.delete(k);
  const category = cats[g.g] ?? g.g;
  return {
    slug, name: g.t.trim(), category, developer: g.d.trim(), platforms: g.p, play: link.href,
    excerpt: `Main ${g.t.trim()}, game ${category === category.toUpperCase() ? category : category.toLowerCase()} buatan Malaysia oleh ${g.d.trim()} untuk ${and(g.p.map((p) => on[p] ?? p))}.`,
    image: `/lg/${slug}.webp`, shots: g.shots.map((_, i) => `/lg/${slug}-${i + 1}.webp`), addedAt: new Date(g.at).toISOString(),
    from: [g.img, ...g.shots],
  };
});
const jobs = games.flatMap((g) => g.from.map((u, i) => [u, i ? g.shots[i - 1] : g.image, i ? 960 : 640]));
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let j; (j = jobs.shift());) {
    if (existsSync(`them${j[1]}`)) continue;
    const buf = Buffer.from(await (await get(j[0])).arrayBuffer());
    await sharp(buf).rotate().resize({ width: j[2], height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(`them${j[1]}`);
  }
}));
for (const g of games) delete g.from;
games.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
await writeFile('them/localgames.json', JSON.stringify(games, null, 1) + '\n');
console.log(`${games.length} game, ${games.reduce((n, g) => n + g.shots.length, 0)} ảnh chụp`);
