// Dựng bai-viet/*.md thành trang web tĩnh trong dist/. Mọi link đều tương đối,
// nên chạy được ở cả <bucket>.website.yandexcloud.net lẫn website.yandexcloud.net/<bucket>/.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { marked } from 'marked'

const NGUON = 'bai-viet'
const RA = 'dist'
const cauHinh = JSON.parse(await readFile('cau-hinh.json', 'utf8'))

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function docBai(file, raw) {
  const m = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/)
  if (!m) throw new Error(`${file}: thiếu phần đầu bài nằm giữa hai dòng ---`)
  const dau = {}
  for (const dong of m[1].split('\n')) {
    const i = dong.indexOf(':')
    if (i > 0) dau[dong.slice(0, i).trim()] = dong.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, '$2')
  }
  if (!dau.title) throw new Error(`${file}: thiếu title`)
  const ngay = new Date(`${dau.date}T00:00:00Z`)
  if (Number.isNaN(+ngay) || ngay.toISOString().slice(0, 10) !== dau.date) {
    throw new Error(`${file}: date phải là ngày có thật, dạng 2026-12-31`)
  }
  const slug = path.basename(file, '.md')
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${file}: tên file chỉ dùng a-z, 0-9 và dấu -`)
  return { slug, title: dau.title, date: dau.date, description: dau.description ?? '', html: marked.parse(m[2]) }
}

const ngayHien = d => new Intl.DateTimeFormat(cauHinh.ngonNgu, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(d))

const trang = ({ title, moTa, goc, noiDung }) => `<!doctype html>
<html lang="${esc(cauHinh.ngonNgu)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(moTa)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(moTa)}">
<link rel="stylesheet" href="${goc}style.css">
</head>
<body>
${noiDung}
</body>
</html>
`

const files = (await readdir(NGUON)).filter(f => f.endsWith('.md') && !f.startsWith('_'))
const bai = await Promise.all(files.map(async f => docBai(f, await readFile(path.join(NGUON, f), 'utf8'))))
bai.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))

await rm(RA, { recursive: true, force: true })
await mkdir(path.join(RA, 'bai'), { recursive: true })
await cp('static', RA, { recursive: true })
// Ảnh nằm cạnh bài viết giữ nguyên đường dẫn tương đối.
await cp(NGUON, path.join(RA, 'bai'), { recursive: true, filter: s => !s.endsWith('.md') && !s.endsWith('.gitkeep') })

for (const b of bai) {
  await writeFile(path.join(RA, 'bai', `${b.slug}.html`), trang({
    title: `${b.title} | ${cauHinh.tenTrang}`,
    moTa: b.description,
    goc: '../',
    noiDung: `<header><a href="../index.html">${esc(cauHinh.tenTrang)}</a></header>
<main><article>
<h1>${esc(b.title)}</h1>
<time datetime="${b.date}">${ngayHien(b.date)}</time>
${b.html}</article></main>`
  }))
}

const ds = bai.map(b => `<li><h2><a href="bai/${b.slug}.html">${esc(b.title)}</a></h2>
<time datetime="${b.date}">${ngayHien(b.date)}</time>
${b.description ? `<p>${esc(b.description)}</p>` : ''}</li>`).join('\n')

await writeFile(path.join(RA, 'index.html'), trang({
  title: cauHinh.tenTrang,
  moTa: cauHinh.moTa,
  goc: '',
  noiDung: `<header><h1>${esc(cauHinh.tenTrang)}</h1><p class="mo-ta">${esc(cauHinh.moTa)}</p></header>
<main>${ds ? `<ul class="ds">\n${ds}\n</ul>` : '<p>Chưa có bài viết nào.</p>'}</main>`
}))

console.log(`Đã dựng ${bai.length} bài vào ${RA}/`)
