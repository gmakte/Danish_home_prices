import { svg } from './format.js';

// Draws the row of townhouses and apartment blocks in the header.
const COLOURS = ['#C4472B', '#E3A32F', '#F6F2E8', '#1F5FA8', '#D98A6A', '#2F7774', '#F0CF86', '#8C2F1A'];
const LIGHT = new Set(['#F6F2E8', '#F0CF86', '#E3A32F']);
const GROUND = 162;

export function drawStreet(root) {
  for (let x = -6, i = 0; x < 1440; i++) {
    const block = i % 5 === 3;
    const w = block ? 118 : [54, 62, 50, 70][i % 4];
    const h = block ? [122, 134][i % 2] : [88, 104, 78, 96, 112][(i * 3) % 5];
    const y = GROUND - h;
    const fill = COLOURS[(i * 3 + (i >> 3)) % 8];
    const stepped = !block && i % 3 === 1;
    const roof = block
      ? `M${x - 2} ${y - 6}h${w + 4}v7h${-w - 4}z`
      : stepped
        ? `M${x} ${y + 1}v-10h10v-9h10v-8h${w - 40}v8h10v9h10v10z`
        : `M${x} ${y + 1}L${x + w / 2} ${y - 26}L${x + w} ${y + 1}z`;
    const columns = block ? 5 : w > 58 ? 3 : 2;
    const space = (w - columns * 10) / (columns + 1);
    let windows = '';
    for (let row = 0; row < Math.floor((h - 34) / 22); row++)
      for (let c = 0; c < columns; c++) windows += `M${(x + space + c * (10 + space)).toFixed(1)} ${y + 10 + row * 22}h10v13h-10z`;
    root.append(
      svg('path', { d: roof, fill: stepped ? fill : fill === '#8C2F1A' ? '#5A1D10' : '#8C2F1A' }),
      svg('path', { d: `M${x} ${y}h${w}V${GROUND}H${x}z`, fill }),
      svg('path', { d: windows, fill: LIGHT.has(fill) ? '#2B5A78' : '#FBE7B8' }),
      svg('path', { d: `M${x + w / 2 - 6} ${GROUND}v-20h12v20z`, fill: '#14303F' }),
    );
    x += w + (i % 6 === 5 ? 14 : 0);
  }
  root.append(svg('rect', { x: 0, y: GROUND, width: 1440, height: 8, fill: '#14303F' }));
}
