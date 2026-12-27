// The site's own dropdown. Every <select> on the page gets one automatically.
// The <select> stays underneath and holds the value, so the rest of the code reads it and listens for "change" as usual.
const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text || '' });
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
const live = new Set(), known = new WeakSet();
let open = null, typed = '', typedAt = 0;

function upgrade(select) {
  known.add(select); let button = select.parentElement.querySelector(':scope > .ddb'); // the ones in index.html come with their button
  if (!button) {
    const wrap = make('span', 'dd'); button = make('button', 'ddb');
    button.type = 'button'; button.append(make('span', '')); button.insertAdjacentHTML('beforeend', CHEVRON);
    for (const [k, v] of Object.entries({ role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' })) button.setAttribute(k, v);
    select.replaceWith(wrap); wrap.append(button, select);
  }
  const d = { select, button, name: select.getAttribute('aria-label') || select.closest('label')?.querySelector('span')?.textContent || '' };
  button.addEventListener('click', () => open?.d === d ? close() : show(d));
  button.addEventListener('keydown', e => keys(d, e));
  button.addEventListener('blur', () => { if (open?.d === d) close(); });
  select.addEventListener('change', () => sync(d));
  live.add(d); sync(d);
}

function sync(d) {
  const text = d.select.selectedOptions[0]?.textContent || '', label = d.button.firstChild;
  if (label.textContent !== text) { label.textContent = text; label.className = text.length > 34 ? 'wordy' : ''; }
  d.button.setAttribute('aria-label', [d.name, text].filter(Boolean).join(', '));
}

export function syncDropdown(select) { for (const d of live) if (d.select === select) sync(d); }

function show(d) {
  close();
  const list = make('div', 'ddlist'), rows = []; list.id = 'ddlist'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', d.name);
  const add = (o, into) => {
    const row = make('div', 'ddo'); row.id = 'ddo' + rows.length; row.setAttribute('role', 'option'); row.setAttribute('aria-selected', o.selected); row.append(make('span', '', o.textContent)); row.insertAdjacentHTML('beforeend', TICK);
    const i = rows.length; row.addEventListener('pointermove', () => mark(i, false)); row.addEventListener('click', () => pick(i)); rows.push({ row, o }); into.append(row);
  };
  for (const c of d.select.children) {
    if (c.tagName !== 'OPTGROUP') { add(c, list); continue; }
    const g = make('div', 'ddg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', c.label); g.append(make('p', '', c.label)); for (const o of c.children) add(o, g); list.append(g);
  }
  list.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') e.preventDefault(); }); list.addEventListener('mousedown', e => e.preventDefault());
  (d.button.closest('dialog') || document.body).append(list);
  open = { d, list, rows, i: -1 }; place(); d.button.focus({ preventScroll: true });
  d.button.setAttribute('aria-expanded', 'true'); d.button.setAttribute('aria-controls', 'ddlist'); mark(Math.max(0, d.select.selectedIndex), true);
}

// Under the button, or above it when there is more room there. On a phone with two screens it stays on the button's screen.
function place() {
  const { d, list } = open, b = d.button.getBoundingClientRect(), gap = 6, edge = 10, at = list.scrollTop;
  const screen = [...(window.viewport?.segments || window.visualViewport?.segments || [])].find(s => b.left >= s.left - 1 && b.right <= s.right + 1 && b.top >= s.top - 1 && b.bottom <= s.bottom + 1) || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const under = screen.bottom - b.bottom - gap - edge, over = b.top - screen.top - gap - edge;
  list.style.minWidth = b.width + 'px'; list.style.maxWidth = screen.right - screen.left - edge * 2 + 'px'; list.style.maxHeight = '';
  const up = under < Math.min(list.offsetHeight, 260) && over > under; list.style.maxHeight = Math.min(400, up ? over : under) + 'px'; list.classList.toggle('up', up);
  list.style.left = Math.max(screen.left + edge, Math.min(b.left, screen.right - edge - list.offsetWidth)) + 'px'; list.style.top = (up ? b.top - gap - list.offsetHeight : b.bottom + gap) + 'px'; list.scrollTop = at;
}
// When the page moves or the keyboard slides away, stay with the button. Close only once the button is out of sight.
function follow() {
  if (!open) return; const b = open.d.button.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  if (top && (open.d.button.contains(top) || open.list.contains(top))) place(); else close();
}

function mark(i, scroll) {
  const { d, list, rows } = open; if (!rows[i]) return;
  rows[open.i]?.row.classList.remove('on'); open.i = i; const { row } = rows[i]; row.classList.add('on'); d.button.setAttribute('aria-activedescendant', row.id);
  if (!scroll) return;
  const top = i ? row : list.firstElementChild, l = list.getBoundingClientRect(), a = top.getBoundingClientRect(), z = row.getBoundingClientRect();
  if (a.top < l.top + 6) list.scrollTop += a.top - l.top - 6; else if (z.bottom > l.bottom - 6) list.scrollTop += z.bottom - l.bottom + 6;
}

function pick(i) {
  const { d, rows } = open, { o } = rows[i], { set } = d.select.dataset; close();
  if (o.selected) return;
  o.selected = true; d.select.dispatchEvent(new Event('change', { bubbles: true }));
  // Changing a setting can redraw the panel: keep the keyboard on the same menu.
  if (!d.button.isConnected && set) requestAnimationFrame(() => document.querySelector(`[data-set="${set}"]`)?.parentElement.querySelector('.ddb')?.focus({ preventScroll: true }));
}

function close() {
  if (!open) return; const { d, list } = open; open = null; list.id = ''; list.classList.add('out');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) list.remove(); else { const a = list.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' }); a.onfinish = a.oncancel = () => list.remove(); }
  d.button.setAttribute('aria-expanded', 'false'); d.button.removeAttribute('aria-activedescendant'); d.button.removeAttribute('aria-controls');
}

function keys(d, e) {
  const k = e.key, is = open?.d === d; if (e.metaKey || e.ctrlKey || e.altKey) return;
  const letter = k.length === 1 && (k !== ' ' || (typed && Date.now() - typedAt < 700));
  if (k === 'Tab') { close(); return; }
  if (k === 'Escape' && !is) return;
  if (!letter && !['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp', 'Enter', ' ', 'Escape'].includes(k)) return;
  e.preventDefault(); e.stopPropagation();
  if (k === 'Escape') { close(); return; }
  if (!is) { show(d); if (!letter) return; }
  const { rows, i } = open, last = rows.length - 1;
  if (letter) {
    typed = Date.now() - typedAt < 700 ? typed + k.toLowerCase() : k.toLowerCase(); typedAt = Date.now();
    const from = typed.length === 1 ? i + 1 : i, hit = rows.map((_, n) => (from + n) % rows.length).find(n => rows[n].o.textContent.toLowerCase().startsWith(typed)); if (hit !== undefined) mark(hit, true);
  } else if (k === 'Enter' || k === ' ') pick(i);
  else mark({ ArrowDown: Math.min(last, i + 1), ArrowUp: Math.max(0, i - 1), PageDown: Math.min(last, i + 8), PageUp: Math.max(0, i - 8), Home: 0, End: last }[k], true);
}

document.addEventListener('pointerdown', e => { if (open && !open.list.contains(e.target) && !open.d.button.contains(e.target)) close(); }, true);
document.addEventListener('scroll', e => { if (open && e.target !== open.list) follow(); }, true);
addEventListener('resize', follow); window.visualViewport?.addEventListener('resize', follow);

function scan() {
  for (const s of document.querySelectorAll('select')) if (!known.has(s)) upgrade(s);
  for (const d of live) if (d.button.isConnected) sync(d); else { if (open?.d === d) close(); live.delete(d); }
}
new MutationObserver(l => { if (l.some(r => !(r.target instanceof SVGElement))) scan(); }).observe(document.body, { childList: true, subtree: true });
scan();
