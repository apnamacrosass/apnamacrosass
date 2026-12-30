// Makes a photo small enough to be kept with a piece of clothing. It is drawn again on a canvas, so that the place and the time that
// a camera writes into the file are gone. The photo never leaves the device.
import { w } from '../words.js';
const MOST = 150000, trouble = why => Object.assign(new Error(why), { why, field: 'photo' });
export async function shrink(file) {
  if (!file || !/^image\//.test(file.type)) throw trouble(w('Please choose a picture.')); if (file.size > 60e6) throw trouble(w('This picture is too large.'));
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw trouble(w('This picture cannot be opened here. JPEG and PNG work in every browser.')); }
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), type = (() => { canvas.width = canvas.height = 1; return canvas.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'; })();
  for (const side of [640, 520, 420, 320, 240]) { const f = Math.min(1, side / Math.max(bmp.width, bmp.height)); canvas.width = Math.max(1, Math.round(bmp.width * f)); canvas.height = Math.max(1, Math.round(bmp.height * f)); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const fine of [0.82, 0.68, 0.52]) { const url = canvas.toDataURL(type, fine); if (url.length <= MOST) { const tone = middle(pen, canvas); bmp.close?.(); return { url, tone, width: canvas.width, height: canvas.height }; } } }
  throw trouble(w('This picture is too large.'));
}
// The colour in the middle of the picture, as a proposal for the colour of the piece
function middle(pen, c) { const s = Math.max(1, Math.round(Math.min(c.width, c.height) * 0.3)), d = pen.getImageData(Math.round((c.width - s) / 2), Math.round((c.height - s) / 2), s, s).data, sum = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k]; return '#' + sum.map(v => Math.round(v / (d.length / 4)).toString(16).padStart(2, '0')).join(''); }
