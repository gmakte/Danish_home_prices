import { svg, html, number, shift } from './format.js';

const SCALE = {
  house: ['#F8DDD3', '#EFB8A5', '#E28E75', '#CC5C41', '#9E3821', '#631D10'],
  flat: ['#DCE8F4', '#B3CEE6', '#80ACD5', '#4583BE', '#1C5799', '#0F3260'],
};
const BREAKS = [10000, 15000, 25000, 40000, 60000];
const LABELS = ['Under 10,000', '10,000 to 15,000', '15,000 to 25,000', '25,000 to 40,000', '40,000 to 60,000', 'Over 60,000 kr.'];
const NO_PRICE = '#D3DADD';
// The part of the map around Copenhagen that is repeated larger, in map units.
const INSET = { x: 524, y: 407, width: 57, height: 87 };

export function createMap(root, legend, areas, onPick) {
  const outline = (attrs) => svg('path', { fill: 'none', stroke: '#14303F', 'stroke-linejoin': 'round', 'pointer-events': 'none', ...attrs });
  const region = (area, width) => {
    const path = svg('path', { d: area.path, class: 'region', 'stroke-width': width });
    path.append(svg('title'));
    path.addEventListener('click', () => onPick(area.name));
    return path;
  };

  root.append(
    svg('rect', { x: 414, y: 274, width: 80, height: 82, rx: 4, fill: 'none', stroke: '#B4C2C9', 'stroke-dasharray': '4 4' }),
    svg('text', { x: 454, y: 267, 'text-anchor': 'middle' }, 'Bornholm'),
  );
  const main = areas.map((area) => {
    const path = region(area, 0.9);
    path.setAttribute('transform', shift(area));
    root.append(path);
    return { area, path };
  });
  const selected = outline({ 'stroke-width': 2 });

  const defs = svg('defs');
  const clip = svg('clipPath', { id: 'inset-clip' });
  clip.append(svg('rect', INSET));
  defs.append(clip);
  const inset = svg('g', { transform: `translate(442 8) scale(2.8) translate(${-INSET.x} ${-INSET.y})` });
  const clipped = svg('g', { 'clip-path': 'url(#inset-clip)' });
  const near = areas.filter(({ centre: c }) => c && c[0] > 495 && c[1] > 365 && c[1] < 510).map((area) => {
    const path = region(area, 0.35);
    clipped.append(path);
    return { area, path };
  });
  const selectedInset = outline({ 'stroke-width': 0.9 });
  clipped.append(selectedInset);
  inset.append(svg('rect', { ...INSET, fill: '#fff' }), clipped, outline({ d: `M${INSET.x} ${INSET.y}h${INSET.width}v${INSET.height}h${-INSET.width}z`, 'stroke-width': 0.5 }));
  root.append(selected, outline({ d: `M${INSET.x} ${INSET.y}h${INSET.width}v${INSET.height}h${-INSET.width}z`, 'stroke-width': 1.2 }), defs, inset,
    svg('text', { x: 602, y: 270, 'text-anchor': 'end' }, 'Copenhagen area'));

  return function update({ type, area: name }) {
    const colours = SCALE[type];
    for (const { area, path } of [...main, ...near]) {
      const price = area[type];
      path.setAttribute('fill', price ? colours[BREAKS.filter((b) => price >= b).length] : NO_PRICE);
      path.firstChild.textContent = `${area.name}: ${price ? number(price) + ' kr. per m²' : 'no published price'}`;
    }
    const pick = areas.find((a) => a.name === name);
    selected.setAttribute('d', pick?.path ?? 'M0 0');
    selected.setAttribute('transform', pick ? shift(pick) : 'translate(0 0)');
    selectedInset.setAttribute('d', pick && !pick.shift ? pick.path : 'M0 0');
    legend.replaceChildren(...[...LABELS, 'No price'].map((label, i) => {
      const item = html('span');
      const swatch = html('i');
      swatch.style.background = colours[i] ?? NO_PRICE;
      item.append(swatch, label);
      return item;
    }));
  };
}
