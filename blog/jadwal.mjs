// In dấu vân tay của các bài đang lên trang, để lịch hằng giờ biết có bài hẹn giờ vừa tới lúc đăng.
import { createHash } from 'node:crypto';
import { semua, settings, tayang } from './kho.mjs';
console.log(settings().publik ? createHash('sha1').update(semua().filter((p) => tayang(p)).map((p) => p.id).sort().join()).digest('hex').slice(0, 12) : 'tat');
