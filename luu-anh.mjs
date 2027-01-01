// Giữ lại ảnh đã xử lý giữa các lần dựng trên máy. Xóa thư mục này lúc nào cũng được.
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const THU_MUC = 'node_modules/.cache/anh', BAN = 1; // đổi cách xử lý ảnh trong mã thì tăng BAN
mkdirSync(THU_MUC, { recursive: true });
let so = 0;
/** Ảnh gốc (đường dẫn file) hoặc mã nội dung bắt đầu bằng '#', cùng cách xử lý thì lấy lại kết quả cũ. */
export async function luuAnh(nguon, cach, lam) {
  const dau = await Promise.all([nguon].flat().map(async (f) => { if (f.startsWith('#')) return f; const s = await stat(f); return `${f}:${s.size}:${s.mtimeMs}`; }));
  const file = path.join(THU_MUC, createHash('sha256').update([BAN, cach, ...dau].join('|')).digest('hex').slice(0, 32));
  try { return await readFile(file); } catch { /* chưa có */ }
  const buf = await lam(), tam = `${file}.${process.pid}.${so++}`;
  await writeFile(tam, buf);
  await rename(tam, file).catch(() => {});
  return buf;
}
