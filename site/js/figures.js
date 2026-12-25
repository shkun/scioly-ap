// Drawings. `s` is the active body system: r, d, i or t (all).
export function body(s) {
  const on = k => s === k || s === 't';
  const f = k => on(k) ? `var(--${k}2)` : 'var(--line)';
  const lung = 'M139 122C122 98 95 126 85 176C80 206 90 218 110 212C131 206 141 196 141 178Z';
  return `<svg class="body" viewBox="26 0 248 352" role="img" aria-label="Drawing of the organs in the chest and abdomen">
<path d="M126 0V42C124 64 72 62 50 82C32 100 36 150 58 164C70 200 67 240 63 290C61 318 62 338 64 352H236C238 338 239 318 237 290C233 240 230 200 242 164C264 150 268 100 250 82C228 62 176 64 174 42V0Z" fill="var(--card)"/>
<path d="M150 40V232" stroke="${f('d')}" stroke-width="8" fill="none"/>
<g fill="${f('r')}"><path d="${lung}"/><path d="${lung}" transform="matrix(-1 0 0 1 300 0)"/></g>
<path d="M150 34V120M150 116L118 146M150 116L182 146" stroke="var(--card)" stroke-width="19" stroke-linecap="round" fill="none"/>
<path d="M150 34V120M150 116L118 146M150 116L182 146" stroke="${f('r')}" stroke-width="11" stroke-linecap="round" fill="none"/>
<g fill="none" stroke="${f('d')}" stroke-linecap="round" stroke-linejoin="round"><path d="M100 332V286H200V334" stroke-width="15"/><path d="M122 306H176a7 7 0 0 1 0 14H126a7 7 0 0 0 0 14H174" stroke-width="8"/></g>
<path d="M152 226C184 212 214 224 208 250C202 274 170 276 154 264C172 256 170 240 152 238Z" fill="${f('d')}"/>
<path d="M84 230C106 214 158 214 178 226C168 248 128 266 94 260C80 254 78 238 84 230Z" fill="${f('d')}" stroke="var(--card)" stroke-width="3"/>
<g fill="${f('i')}" stroke="var(--card)" stroke-width="3"><path d="M150 128C138 118 134 134 138 152C142 162 148 156 150 150C152 156 158 162 162 152C166 134 162 118 150 128Z"/><ellipse cx="219" cy="240" rx="10" ry="17"/>${[[130, 52], [170, 52], [66, 134], [234, 134], [80, 336], [220, 336]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join('')}</g></svg>`;
}
// A small cell with a face, for the light-hearted lines.
export const cell = () => `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><path d="M32 4C44 3 58 12 60 28S50 60 34 60S5 50 4 34S18 5 32 4Z" fill="var(--ink)"/><circle cx="23" cy="28" r="7" fill="var(--bg)"/><circle cx="42" cy="28" r="7" fill="var(--bg)"/><circle cx="25" cy="29" r="3.2" fill="var(--ink)"/><circle cx="44" cy="29" r="3.2" fill="var(--ink)"/><path d="M23 43C29 50 38 49 43 41" stroke="var(--bg)" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>`;
const grid = (n, y0, step) => Array.from({ length: n }, (_, k) => `<path d="M58 ${y0 + k * step}H470" stroke="var(--line)"/>`).join('');
const tx = (x, y, t, a = 'start', extra = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="15" ${extra}>${t}</text>`;
const dot = (x, y, t, ty = y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--ink)"/><path d="M${x} ${y}L400 ${ty}" stroke="var(--ink)" stroke-width="2"/><text x="410" y="${ty + 6}" font-weight="600" style="font-size:18px">${t}</text>`;
const draw = (label, inside) => `<svg viewBox="0 0 700 300" role="img" aria-label="${label}">${inside}</svg>`;

// Parts to name on the body drawing: [x, y, answer]
export const parts = {
  r: [[150, 56, 'Trachea'], [181, 145, 'Left main bronchus'], [108, 185, 'Right lung'], [196, 190, 'Left lung']],
  d: [[150, 205, 'Esophagus'], [112, 238, 'Liver'], [188, 246, 'Stomach'], [150, 320, 'Small intestine'], [100, 300, 'Large intestine']],
  i: [[130, 52, 'Lymph node'], [150, 142, 'Thymus'], [219, 240, 'Spleen']],
};
export const labelBody = s => body(s).replace('</svg>', parts[s].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="10" fill="var(--ink)"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" style="fill:var(--bg)">${k + 1}</text>`).join('') + '</svg>');

export const figures = {
  // Unlabeled versions for tests.
  quizSpiro: () => {
    const y = v => 340 - v / 20, arrow = (x, a, b, t) => `<path d="M${x} ${y(a) + 3}V${y(b) - 3}M${x - 6} ${y(a) + 11}L${x} ${y(a) + 3}L${x + 6} ${y(a) + 11}M${x - 6} ${y(b) - 11}L${x} ${y(b) - 3}L${x + 6} ${y(b) - 11}" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="${x + 9}" y="${(y(a) + y(b)) / 2 + 6}" font-weight="800" style="font-size:19px">${t}</text>`;
    return `<svg viewBox="0 0 790 400" role="img" aria-label="Spirogram for the test, volume in mL against time in seconds">${Array.from({ length: 13 }, (_, k) => `<path d="M80 ${40 + k * 25}H680" stroke="var(--line)"/>`).join('')}${Array.from({ length: 16 }, (_, k) => `<path d="M${80 + k * 40} 40V340" stroke="var(--line)"/>`).join('')}<path d="M380 90H770M80 215H720M80 240H720M480 290H770M680 340H720" stroke="var(--ink)" stroke-opacity=".5" stroke-dasharray="4 4"/><path d="M80 240C95 240 105 215 120 215S145 240 160 240S185 215 200 215S225 240 240 240S265 215 280 215S305 240 320 240C345 240 350 90 380 90C415 90 430 290 480 290C510 290 515 215 540 215S565 240 580 240S605 215 620 215S645 240 660 240" fill="none" stroke="var(--r2)" stroke-width="3.5"/>
${arrow(700, 5000, 2500, 'A')}${arrow(700, 2000, 1000, 'B')}${arrow(700, 1000, 0, 'C')}${arrow(748, 5000, 1000, 'D')}${[0, 1000, 2000, 3000, 4000, 5000, 6000].map(v => tx(72, y(v) + 5, v.toLocaleString('en-US'), 'end')).join('')}${[0, 4, 8, 12, 16, 20, 24, 28].map(t => tx(80 + t * 20, 362, t, 'middle')).join('')}${tx(380, 388, 'Time (seconds)', 'middle')}${tx(80, 24, 'Lung volume (mL)', 'middle')}</svg>`;
  },
  quizCurve: () => {
    const line = h => Array.from({ length: 51 }, (_, k) => { const r = Math.pow(k * 2 / h, 2.7); return `${k ? 'L' : 'M'}${80 + k * 12} ${(340 - 300 * r / (1 + r)).toFixed(1)}`; }).join('');
    return `<svg viewBox="0 0 730 400" role="img" aria-label="Two oxygen dissociation curves, X and Y">${Array.from({ length: 11 }, (_, k) => `<path d="M80 ${40 + k * 30}H680M${80 + k * 60} 40V340" stroke="var(--line)"/>`).join('')}<path d="${line(27)}" fill="none" stroke="var(--ink)" stroke-width="3.5"/><path d="${line(36)}" fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-dasharray="9 6"/><text x="190" y="200" font-weight="800" style="font-size:20px">X</text><text x="340" y="194" font-weight="800" style="font-size:20px">Y</text>${[0, 20, 40, 60, 80, 100].map(v => tx(72, 345 - v * 3, v, 'end') + tx(80 + v * 6, 362, v, 'middle')).join('')}${tx(380, 388, 'Oxygen partial pressure (mmHg)', 'middle')}${tx(80, 24, 'Saturation (%)', 'middle')}</svg>`;
  },
  quizWall: () => figures.wall().replace('Cross-section with the four wall layers labeled', 'Cross-section of the canal wall, layers A to D').replace('>Serosa<', '>C<').replace('>Muscularis externa<', '>A<').replace('>Submucosa<', '>D<').replace('>Mucosa<', '>B<'),
  alveolus: () => draw('One alveolus beside a capillary, showing gas exchange', `<circle cx="190" cy="125" r="100" fill="var(--bg)" stroke="var(--r2)" stroke-width="9"/><path d="M165 0V34M215 0V34" stroke="var(--r2)" stroke-width="9"/><path d="M170 6H210V40H170Z" fill="var(--bg)"/>${[[104, 78], [277, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="var(--r2)"/>`).join('')}
<path d="M40 215C110 285 270 285 340 215" fill="none" stroke="var(--i2)" stroke-opacity=".3" stroke-width="42"/>${[[90, 246], [160, 266], [235, 264], [300, 240]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="10" fill="var(--i2)"/>`).join('')}
<path d="M165 150V244M158 234L165 246L172 234" fill="none" stroke="var(--ink)" stroke-width="3"/><path d="M215 246V152M208 162L215 150L222 162" fill="none" stroke="var(--ink)" stroke-width="3"/>${tx(152, 142, 'O₂', 'middle', 'font-weight="800"')}${tx(230, 142, 'CO₂', 'middle', 'font-weight="800"')}
${dot(279, 78, 'Type II cell: surfactant', 60)}${dot(290, 130, 'Type I cell: thin wall', 130)}${dot(302, 240, 'Red blood cell', 200)}${dot(268, 268, 'Capillary', 262)}`),
  stomach: () => draw('The regions of the stomach', `<path d="M230 0V66C250 46 332 40 342 112C352 200 300 262 230 264C170 266 130 236 90 232V196C130 196 160 214 184 196C208 178 194 120 194 66V0Z" fill="var(--d2)" fill-opacity=".45" stroke="var(--ink)" stroke-width="2.5"/><path d="M262 90C290 130 280 190 240 230M292 90C322 140 306 200 262 240M232 110C250 150 240 180 212 214" fill="none" stroke="var(--d2)" stroke-width="4"/><path d="M194 58H230M104 192V238" stroke="var(--ink)" stroke-width="7"/>
${dot(226, 58, 'Esophageal sphincter', 22)}${dot(214, 88, 'Cardia', 96)}${dot(312, 72, 'Fundus', 60)}${dot(318, 150, 'Body', 135)}${dot(286, 190, 'Rugae (folds)', 176)}${dot(152, 226, 'Pylorus', 222)}${dot(104, 238, 'Pyloric sphincter', 276)}`),
  villus: () => draw('One villus with its blood and lymph vessels', `<path d="M20 292H110V110a80 80 0 0 1 160 0V292H360" fill="var(--d2)" fill-opacity=".3" stroke="var(--ink)" stroke-width="2.5"/><path d="M134 292V112a56 56 0 0 1 112 0V292" fill="var(--bg)" stroke="var(--d2)" stroke-width="2"/>${[130, 160, 190, 220, 250].map(y => `<path d="M110 ${y}H134M246 ${y}H270" stroke="var(--d2)" stroke-width="2"/>`).join('')}<path d="M110 270V110a80 80 0 0 1 160 0V270" fill="none" stroke="var(--ink)" stroke-width="6" stroke-dasharray="2 3"/><ellipse cx="258" cy="205" rx="9" ry="13" fill="var(--c)" stroke="var(--ink)" stroke-width="1.5"/><path d="M190 292V122" stroke="var(--m)" stroke-width="22" stroke-linecap="round"/><path d="M156 292V116a34 34 0 0 1 68 0V292M156 160H172M156 210H172M208 160H224M208 210H224" fill="none" stroke="var(--i2)" stroke-width="5"/>
${dot(268, 96, 'Microvilli (brush border)', 60)}${dot(258, 145, 'Lining cell', 112)}${dot(258, 205, 'Goblet cell', 164)}${dot(224, 230, 'Blood capillaries', 214)}${dot(190, 262, 'Lacteal: fats', 262)}`),
  antibody: () => draw('The parts of an antibody', `<g fill="none" stroke-width="16" stroke-linecap="round"><path d="M180 280V166L122 82M212 280V166L270 82" stroke="var(--i2)"/><path d="M144 156L100 92M248 156L292 92" stroke="var(--r2)"/><path d="M122 82L104 56M270 82L288 56M100 92L82 66M292 92L310 66" stroke="var(--d2)"/></g><path d="M188 186H204M188 204H204M152 146L160 139M240 146L232 139" stroke="var(--ink)" stroke-width="4"/>
${dot(306, 60, 'Variable, binding tip', 40)}${dot(272, 126, 'Light chain', 104)}${dot(214, 196, 'Disulfide bonds', 170)}${dot(212, 250, 'Heavy chain stem (Fc)', 244)}`),
  spiro: () => `<svg viewBox="0 0 700 310" role="img" aria-label="Labeled spirogram showing tidal, reserve and residual volumes">${grid(7, 30, 40)}
<path d="M58 174C68 174 76 154 86 154S104 174 114 174S132 154 142 154S160 174 170 174C188 174 194 30 218 30C246 30 254 222 296 222C318 222 322 154 342 154S360 174 370 174S388 154 398 154S416 174 426 174S444 154 454 154" fill="none" stroke="var(--r2)" stroke-width="4"/>
${[[30, 154, 'Inspiratory reserve'], [154, 174, 'Tidal volume'], [174, 222, 'Expiratory reserve'], [222, 270, 'Residual volume']].map(([a, b, t]) => `<path d="M482 ${a + 2}V${b - 2}M476 ${a + 2}H488M476 ${b - 2}H488" stroke="var(--ink)" stroke-width="2"/>${tx(496, (a + b) / 2 + 5, t, 'start', 'font-weight="600"')}`).join('')}
${tx(50, 35, '6 L', 'end')}${tx(50, 115, '4 L', 'end')}${tx(50, 195, '2 L', 'end')}${tx(50, 275, '0', 'end')}${tx(264, 298, 'Time', 'middle')}</svg>`,
  curve: () => {
    const y = (p, half) => { const q = Math.pow(p / half, 2.7); return 255 - 225 * q / (1 + q); };
    const line = h => Array.from({ length: 51 }, (_, k) => `${k ? 'L' : 'M'}${58 + k * 8.24} ${y(k * 2, h).toFixed(1)}`).join('');
    return `<svg viewBox="0 0 700 310" role="img" aria-label="Oxygen dissociation curve with a right shift">${grid(6, 30, 45)}<path d="${line(27)}" fill="none" stroke="var(--r2)" stroke-width="4"/><path d="${line(36)}" fill="none" stroke="var(--d2)" stroke-width="4" stroke-dasharray="9 6"/>
${tx(482, 32, 'Normal', 'start', 'font-weight="600"')}${tx(482, 56, 'Right shift', 'start', 'font-weight="600"')}${tx(482, 75, '(warm, acidic muscle)')}${tx(50, 35, '100%', 'end')}${tx(50, 147, '50%', 'end')}${tx(50, 260, '0', 'end')}${tx(58, 276, '0', 'middle')}${tx(223, 276, '40', 'middle')}${tx(470, 276, '100', 'middle')}${tx(264, 300, 'Oxygen partial pressure (mmHg)', 'middle')}</svg>`;
  },
  wall: () => `<svg viewBox="0 0 700 300" role="img" aria-label="Cross-section with the four wall layers labeled">${[[140, .75], [124, .25], [90, .5], [60, .12]].map(([r, o]) => `<circle cx="180" cy="150" r="${r}" fill="var(--bg)"/><circle cx="180" cy="150" r="${r}" fill="var(--d2)" fill-opacity="${o}" stroke="var(--ink)" stroke-width="2"/>`).join('')}<circle cx="180" cy="150" r="32" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>${tx(180, 155, 'Lumen', 'middle')}
${[[264, 48, 'Serosa'], [284, 122, 'Muscularis externa'], [254, 164, 'Submucosa'], [204, 190, 'Mucosa']].map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--ink)"/><path d="M${x} ${y}H400" stroke="var(--ink)" stroke-width="2"/>${tx(410, y + 6, t, 'start', 'font-weight="600" style="font-size:18px"')}`).join('')}</svg>`,
};
