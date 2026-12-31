// Hình vẽ của 3 giao diện.
export const tally = (c = 'currentColor') => `<svg viewBox="0 0 100 100" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" aria-hidden="true"><path d="M23 20V80M41 20V80M59 20V80M77 20V80M10 68L90 32"/></svg>`;
let n = 0;
export const jar = (level, line = 'currentColor', fill = 'var(--acc)', w = 6) => {
  const id = 'j' + n++, h = Math.max(0, Math.min(1, level)) * 66;
  const body = 'M34 12V22C34 28 18 32 18 48V76C18 86 25 92 34 92H66C75 92 82 86 82 76V48C82 32 66 28 66 22V12';
  return `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><clipPath id="${id}"><path d="${body}Z"/></clipPath><rect x="10" y="${92 - h}" width="80" height="${h}" fill="${fill}" clip-path="url(#${id})"/><path d="M30 12H70${body}" stroke="${line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
export const coin = (a = '#FFCB3D', hole = '#fff', b = '#35205E') => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="42" cy="42" r="34" fill="${a}"/><rect x="31" y="31" width="22" height="22" rx="3" fill="${hole}"/><circle cx="79" cy="79" r="15" fill="${b}"/></svg>`;
const i = d => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const icon = {
  card: i('M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM2 9h20M6 15h3'),
  person: i('M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 1 1 16 0Z'),
  wallet: i('M19 8V3L5 6q-2 .4-2 3v9q0 3 3 3h15V8H5M17 14h1'),
  pen: i('M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-6 2ZM15 5l4 4'),
  out: i('M5 19 19 5M6 5h13v13'), food: i('M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 3-4 11h4'),
  bag: i('M4 7h16l1 14H3ZM9 9V5a3 3 0 0 1 6 0v4'),
  close: i('M6 6l12 12M18 6L6 18'), left: i('M15 5l-7 7 7 7'), right: i('M9 5l7 7-7 7'), plus: i('M12 5v14M5 12h14'),
  stat: i('M5 20v-9M12 20V4M19 20v-6'), find: i('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20'),
  home: i('M4 11l8-7 8 7v9H4z'), list: i('M5 6h14M5 12h14M5 18h9'),
  set: i('M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5v5M8 13.5v5'), del: i('M9 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7zM12 9.5l5 5M17 9.5l-5 5'),
};

export const logo = `<svg aria-hidden="true" viewBox="0 0 100 100" fill="none"><g transform="rotate(-10 50 50)"><rect x="12" y="14" width="84" height="54" rx="9" fill="#0B6B3A"/><rect x="4" y="26" width="88" height="59" rx="9" fill="#1FA45B"/><circle cx="48" cy="55.5" r="23" fill="#fff"/><path d="M50 86C21 65 7 50 7 32C7 18 17 9 29.500 9C38.500 9 46 14 50 21.500C54 14 61.500 9 70.500 9C83 9 93 18 93 32C93 50 79 65 50 86Z" transform="translate(48 57) scale(.36) translate(-50 -47)" fill="#E8344E"/><circle cx="14.500" cy="55.500" r="4" fill="#8FE0B0"/><circle cx="81.500" cy="55.500" r="4" fill="#8FE0B0"/></g></svg>`;

// Xếp đồng xu chi tiêu xuống đáy ví tròn bán kính R, diện tích theo tỷ trọng tiền ra.
export function pile(vals, total, R) {
  for (let k = R * .98 / Math.sqrt(Math.max(total, 1)); ; k *= .93) {
    const out = [];
    for (const v of vals) {
      const r = Math.max(9, Math.sqrt(v) * k); let b;
      for (let x = -R; x <= R; x += 3) for (let y = -R + r; y <= R - r; y += 3) {
        if (Math.hypot(x, y) > R - r - 6 || out.some(q => Math.hypot(q.x - x, q.y - y) < q.r + r + 3)) continue;
        const s = y - Math.abs(x) * .05;
        if (!b || s > b.s) b = { s, x, y, r };
      }
      if (!b) break;
      out.push(b);
    }
    if (out.length === vals.length || k * Math.sqrt(vals[0]) < 9) return out;
  }
}
