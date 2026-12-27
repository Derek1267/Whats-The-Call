// A small PDF writer. Each page is one picture, kept as sharp as it was drawn. Nothing leaves the browser.
const squeeze = async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
// The colours of a page, each row written as what changed from the row above. A page is mostly white, so that squeezes down to very little.
function rowsOf(c) {
  const { width: w, height: h } = c, px = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Uint8Array((w * 3 + 1) * h); let o = 0;
  for (let y = 0; y < h; y++) { out[o++] = y ? 2 : 0; let i = y * w * 4; const up = y ? w * 4 : 0; for (let x = 0; x < w; x++, i += 4) { out[o++] = px[i] - (up && px[i - up]); out[o++] = px[i + 1] - (up && px[i + 1 - up]); out[o++] = px[i + 2] - (up && px[i + 2 - up]); } }
  return out;
}
const jpeg = c => new Promise((ok, no) => c.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error('Could not make the page.')), 'image/jpeg', .93));

// pages: [{ canvas, w, h, links }], w and h in points (72 to an inch), links: [{ x, y, w, h, url }] in the canvas's own pixels.
export async function pdf(pages, title) {
  const parts = [], at = []; let size = 0; const enc = new TextEncoder(), add = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); size += b.length; };
  const obj = (n, head, body) => { at[n] = size; add(`${n} 0 obj\n${head}`); if (body) { add('\nstream\n'); add(body); add('\nendstream'); } add('\nendobj\n'); }, text = s => '<FEFF' + [...s].flatMap(c => c.codePointAt(0) > 65535 ? [] : [c.charCodeAt(0).toString(16).padStart(4, '0')]).join('') + '>';
  add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10])); const first = 4, each = 3; let n = first + pages.length * each; const kids = pages.map((_, i) => `${first + i * each} 0 R`).join(' ');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${kids}]>>`); obj(3, `<</Title ${text(title)}/Creator ${text("What's the call?")}>>`);
  for (const [i, p] of pages.entries()) {
    const k = first + i * each, { canvas: c, w, h } = p, sx = w / c.width, sy = h / c.height, links = (p.links || []).map(l => { const id = n++; obj(id, `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[l.x * sx, h - (l.y + l.h) * sy, (l.x + l.w) * sx, h - l.y * sy].map(v => v.toFixed(2)).join(' ')}]/A<</S/URI/URI(${l.url.replace(/[()\\]/g, '\\$&')})>>>>`); return `${id} 0 R`; });
    obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents ${k + 1} 0 R/Resources<</XObject<</P ${k + 2} 0 R>>>>${links.length ? `/Annots[${links.join(' ')}]` : ''}>>`); const draw = enc.encode(`q ${w} 0 0 ${h} 0 0 cm /P Do Q`); obj(k + 1, `<</Length ${draw.length}>>`, draw);
    const flat = 'CompressionStream' in window, body = flat ? await squeeze(rowsOf(c)) : await jpeg(c);
    obj(k + 2, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/${flat ? `FlateDecode/DecodeParms<</Predictor 15/Colors 3/Columns ${c.width}>>` : 'DCTDecode'}/Length ${body.length}>>`, body);
  }
  const start = size; add(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) add(`${String(at[i]).padStart(10, '0')} 00000 n \n`); add(`trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
// The same pages straight to the printer.
export async function printOut(pages) {
  document.querySelector('#paper')?.remove(); const box = document.createElement('div'), { w, h } = pages[0]; box.id = 'paper'; box.innerHTML = `<style>@page { size: ${w / 72}in ${h / 72}in; margin: 0; } #paper img { width: ${w / 72}in; height: ${h / 72 - .01}in; }</style>`;
  for (const p of pages) { const i = new Image(); i.src = p.canvas.toDataURL('image/png'); await i.decode(); box.append(i); } document.body.append(box); document.body.classList.add('printing');
  addEventListener('afterprint', () => { box.remove(); document.body.classList.remove('printing'); }, { once: true }); window.print();
}
