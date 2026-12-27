// Updates part of the page in place instead of rebuilding it, so focus, scrolling and transitions carry on.
import { syncDropdown } from './dropdown.js';

const menu = n => n.nodeType === 1 && n.classList.contains('dd'); // a dropdown stands where its <select> was
const real = n => menu(n) ? n.querySelector('select') : n;
const key = n => { const e = real(n), d = e.dataset || {}; return e.id || d.key || [d.act, d.v, d.id, d.live, d.set, d.bar].filter(Boolean).join('|'); };
const alike = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (real(a).nodeName === b.nodeName && key(a) === key(b)));

function patch(old, now) {
  if (old.nodeType !== 1) { if (old.nodeValue !== now.nodeValue) old.nodeValue = now.nodeValue; return; }
  const e = real(old); if (e.dataset?.keep !== undefined) return; // looked after by the code that made it
  for (const { name, value } of [...now.attributes]) if (e.getAttribute(name) !== value) e.setAttribute(name, value);
  for (const { name } of [...e.attributes]) if (!now.hasAttribute(name)) e.removeAttribute(name);
  if (e.nodeName === 'INPUT') { if (e.type === 'checkbox') e.checked = now.checked; else if (e.value !== now.value) e.value = now.value; return; }
  if (e.nodeName === 'TEXTAREA') { if (e.value !== now.value) e.value = now.value; return; }
  if (e.nodeName === 'svg' && e.isEqualNode(now)) return;
  children(e, now);
  if (e.nodeName === 'SELECT') { e.value = now.value; if (menu(old)) syncDropdown(e); }
}
function children(box, now) {
  let at = box.firstChild;
  for (const want of [...now.childNodes]) {
    let hit = at && alike(at, want) ? at : null;
    if (!hit && at && want.nodeType === 1 && key(want)) for (let n = at.nextSibling; n && !hit; n = n.nextSibling) if (alike(n, want)) hit = n;
    if (!hit) { box.insertBefore(want, at); continue; }
    if (hit === at) at = at.nextSibling; else box.insertBefore(hit, at);
    patch(hit, want);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
}
export function morph(box, html) { const t = document.createElement('template'); t.innerHTML = html; children(box, t.content); }
