// Every icon on the site, drawn on a 24 by 24 grid in the colour of the text around it.
export const I = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
const tilt = d => `<g transform="rotate(-35 12 12)">${d}</g>`;

export const SPORT_ICON = {
  basketball: I('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.700 5.600c3.500 3.600 3.500 9.200 0 12.800M18.300 5.600c-3.500 3.600-3.500 9.200 0 12.800"/>'),
  rugby: I(tilt('<ellipse cx="12" cy="12" rx="10.200" ry="6.500"/><path d="M2.700 9.700c5.200 1.900 13.400 1.900 18.600 0M2.700 14.300c5.200-1.900 13.400-1.900 18.600 0"/>')),
  football: I(tilt('<path d="M1.600 12C5 6.700 8.600 5.300 12 5.300S19 6.700 22.400 12C19 17.300 15.400 18.700 12 18.700S5 17.300 1.600 12z"/><path d="M8 12h8M9.600 10.200v3.600M12 10.200v3.600M14.400 10.200v3.600"/>')),
  hockey: I('<path d="M15.600 2.800 10.400 16.900c-.4 1.200-1.500 2-2.800 2H3.200" stroke-width="2.600"/><ellipse cx="18" cy="18.400" rx="3.600" ry="1.700" fill="currentColor"/>'),
  soccer: I('<circle cx="12" cy="12" r="9"/><path d="M12 8.300l3.500 2.600-1.300 4.100H9.800l-1.300-4.100z" fill="currentColor"/><path d="M12 8.300V3.200M15.500 10.900l4.900-1.600M14.200 15l3 4.200M9.800 15l-3 4.200M8.500 10.900 3.600 9.300"/>'),
};
export const ICON = {
  undo: I('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), redo: I('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  play: I('<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>'), pause: I('<path d="M8 5v14M16 5v14" stroke-width="4"/>'), loop: I('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'),
  back: I('<path d="M6 5v14M19 5v14L9 12z" />'), bin: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'), plus: I('<path d="M12 5v14M5 12h14"/>'), minus: I('<path d="M5 12h14"/>'), water: I('<path d="M12 3c3.700 4.500 5.700 7.600 5.700 10.500a5.700 5.700 0 0 1-11.400 0C6.300 10.600 8.300 7.500 12 3z"/>'), close: I('<path d="M6 6l12 12M18 6 6 18"/>'), turn: I('<path d="M4 12a8 8 0 1 1 3 6.200"/><path d="M4 21v-5h5"/>'), copy: I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>'),
  move: I('<path d="M5 3l14 8-6 1.500L10 19z" fill="currentColor"/>'), solid: I('<path d="M4 20 18 6M9 5h10v10"/>'), zig: I('<path d="M3 19l3-6 4 5 3-8 4 4 4-9"/>'), tee: I('<path d="M4 20 16 8M10 3l11 11"/>'), dots: I('<path d="M4 20 18 6" stroke-dasharray="1 5"/><path d="M11 5h8v8"/>'), twin: I('<path d="M3.500 17.500 14.500 6.500M6.500 20.500 17.500 9.500"/><path d="M10 4h10v10"/>'), hit: I('<path d="M3 21 13 11M12 4l8 8M20 4l-8 8"/>'),
  pass: I('<path d="M3 21 18 6" stroke-dasharray="5 4"/><path d="M10 5h9v9"/>'), high: I('<path d="M3 19C5 8 12 5 19 10" stroke-dasharray="5 4"/><path d="M20 3v8h-8"/>'), goal: I('<circle cx="12" cy="7" r="4"/><path d="M12 21v-6M9 17l3-3 3 3"/>'), hand: I('<circle cx="6" cy="12" r="3.500"/><circle cx="18" cy="12" r="3.500"/><path d="M10 12h4"/>'), snap: I('<path d="M12 4v15M6 13l6 6 6-6"/>'),
  zone: I('<ellipse cx="12" cy="12" rx="9" ry="6.500" stroke-dasharray="4 3"/>'), text: I('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'), cone: I('<path d="M12 4l7 15H5z"/>'), erase: I('<path d="M8 20h12M5 15 14 5l6 6-8 9H9z"/>'),
  up: I('<path d="M12 19V5M5 12l7-7 7 7"/>'), down: I('<path d="M12 5v14M5 12l7 7 7-7"/>'), next: I('<path d="M5 12h14M12 5l7 7-7 7"/>'), check: I('<path d="M5 13l4.500 4.500L19 7"/>'),
  whistle: I('<path d="M3.200 8.200H21v3.600h-5.400a6 6 0 1 1-10.800-2.100"/><circle cx="9.800" cy="14.200" r="2"/><path d="M11.500 4.800V3M15 5l.8-1.600M8 5l-.8-1.600"/>'),
  plan: I('<rect x="4.500" y="4.500" width="15" height="16.500" rx="2.500"/><path d="M9 3h6v3.200H9zM12 10.200v3.600l2.600 1.600"/>'),
  quiz: I('<path d="M8.300 8.600a3.800 3.800 0 1 1 5.400 3.500c-1.100.6-1.700 1.300-1.700 2.600"/><path d="M12 18.700h.01" stroke-width="3"/><circle cx="12" cy="12" r="9.500" stroke-width="1.700"/>'),
  team: I('<circle cx="9" cy="8" r="3.500"/><path d="M2.800 20c.3-3.900 2.700-6 6.200-6s5.900 2.100 6.200 6M15.500 4.900a3.500 3.500 0 0 1 0 6.200M17.500 14.400c2.200.7 3.500 2.600 3.700 5.600"/>'),
  draw: I('<circle cx="6" cy="17.500" r="3.200"/><path d="M9.500 17c6.500-.5 2-9.800 10-10.500"/><path d="M15.500 2.800 19.800 6.500 16 10.800"/>'), mark: I('<path d="M6 3.500h12V20.500l-6-4.500-6 4.500z"/>'), print: I('<path d="M7 8V3h10v5M7 17H4.500A1.500 1.500 0 0 1 3 15.500v-6A1.500 1.500 0 0 1 4.500 8h15A1.500 1.500 0 0 1 21 9.500v6a1.500 1.500 0 0 1-1.500 1.500H17"/><path d="M7 13.500h10V21H7z"/>'),
  open: I('<path d="M3 18.500V6a1.500 1.500 0 0 1 1.500-1.500h4.300L11 7h7.500A1.500 1.500 0 0 1 20 8.500V10"/><path d="M3 18.500 5.800 11.200A1.800 1.800 0 0 1 7.500 10H22l-3 8.500a1.500 1.500 0 0 1-1.400 1H4z"/>'),
  mic: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.200"/>'), stop: I('<rect x="6.500" y="6.500" width="11" height="11" rx="1.500" fill="currentColor"/>'),
  sound: I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.300a8 8 0 0 1 0 11.400"/>'), mute: I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
  share: I('<path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/>'), video: I('<rect x="3" y="6" width="12.500" height="12" rx="2"/><path d="M15.500 11 21 7.500v9L15.500 13"/>'),
};
// The icon for a kind of line, on the tools in the editor and on the front page.
export const lineIcon = a => a.goal ? ICON.goal : a.close ? ICON.hand : a.name === 'Snap' ? ICON.snap : a.ball ? a.name === 'Pass' ? ICON.pass : ICON.high : ICON[a.style];
