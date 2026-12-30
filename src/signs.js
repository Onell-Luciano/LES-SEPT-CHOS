// Les mains, dessinées : quatre signes, et rien d'autre à apprendre.
const skin = '#8a5638';
const dark = '#4a2a1a';
const line = (d, w) => `<path d="${d}" stroke="${dark}" stroke-width="${w + 7}"/><path d="${d}" stroke="${skin}" stroke-width="${w}"/>`;
const palm = (x, y, w, h, r = 16) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="${w + 7}" height="${h + 7}" rx="${r + 3}" fill="${dark}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${skin}"/>`;
const cover = (x, y, w, h, r = 14) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${skin}"/>`;
const HANDS = {
  ok: () => `${line('M112 104L118 34', 17)}${line('M131 108L145 40', 16)}${line('M147 118L168 60', 14)}${palm(92, 96, 66, 62)}${line('M100 108C96 66 54 58 48 88', 17)}${line('M98 140C70 142 44 122 48 90', 18)}${cover(96, 102, 58, 52)}<circle cx="72" cy="97" r="14" class="gleam"/>`,
  look: () => `<g class="eyes"><path d="M38 38Q56 20 74 38Q56 56 38 38Z"/><circle cx="56" cy="38" r="7"/><path d="M112 38Q130 20 148 38Q130 56 112 38Z"/><circle cx="130" cy="38" r="7"/></g>${line('M84 122L64 68', 17)}${line('M104 118L116 66', 17)}${palm(70, 112, 58, 52)}${line('M118 126L92 134', 15)}${line('M116 144L92 148', 14)}${cover(74, 116, 26, 44)}<path d="M62 60L58 50M118 58L124 49" class="ray"/>`,
  slow: () => `${palm(28, 66, 66, 40)}${line('M90 74L158 72', 13)}${line('M90 85L166 85', 13)}${line('M90 97L160 99', 13)}${line('M58 98L84 122', 14)}${cover(32, 70, 62, 32)}<path d="M66 134V160M54 150L66 163L78 150M124 124V150M112 140L124 153L136 140" class="arrow"/>`,
  up: () => `${line('M84 98L78 42', 21)}${palm(62, 90, 76, 66, 20)}${line('M96 104H134', 13)}${line('M98 119H137', 13)}${line('M98 134H135', 13)}${cover(66, 94, 34, 58)}<path d="M136 70V34M122 48L136 32L150 48" class="arrow"/>`,
};
export const handSVG = (id) => `<svg viewBox="0 0 190 176" class="hand h-${id}" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${HANDS[id]()}</g></svg>`;
