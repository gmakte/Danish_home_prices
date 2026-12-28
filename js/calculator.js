import { svg, html, number, millions, shift } from './format.js';

// Every area and home type is scored by how far (price per m² × size) is from the budget.
export function findMatches(areas, budget, size, kind, count = 6) {
  if (!(budget > 0 && size > 0)) return { message: 'Enter a budget and a size to see matches.', matches: [] };
  const all = [];
  for (const area of areas)
    for (const type of ['house', 'flat'])
      if (area[type] && (kind === 'both' || kind === type)) all.push({ area, type, price: area[type] * size, buys: budget / area[type] });
  all.sort((a, b) => Math.abs(a.price - budget) - Math.abs(b.price - budget));
  const message = all.every((m) => m.price > budget)
    ? 'Nothing this size fits that budget. These come closest:'
    : all.every((m) => m.price < budget * 0.98)
      ? 'You can afford this size anywhere. These cost the most:'
      : `Closest matches for ${number(size)} m² at ${millions(budget)}`;
  return { message, matches: all.slice(0, count) };
}

// Pushes pins apart so that neighbouring areas stay readable.
function placePins(matches) {
  const pins = matches.map(({ area, type }, i) => {
    const [dx, dy] = area.shift ?? [0, 0];
    const ox = area.centre[0] + dx, oy = area.centre[1] + dy;
    return { type, ox, oy, x: ox + i * 0.7, y: oy + (i % 2 ? 0.9 : -0.9) };
  });
  for (let round = 0; round < 120; round++)
    for (let i = 0; i < pins.length; i++)
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i], b = pins[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d < 45) {
          const m = (45 - d) / 2 / d;
          a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m;
        }
        for (const p of [a, b]) { p.x = Math.max(24, Math.min(576, p.x)); p.y = Math.max(24, Math.min(711, p.y)); }
      }
  return pins;
}

export function createCalculator({ message, list, map }, areas) {
  const regions = areas.map((area) => {
    const path = svg('path', { d: area.path, transform: shift(area), stroke: '#fff', 'stroke-width': 1.2 });
    map.append(path);
    return { area, path };
  });
  const pinLayer = svg('g');
  map.append(pinLayer);

  return function update({ budget, size, kind }) {
    const result = findMatches(areas, budget, size, kind);
    message.textContent = result.message;
    list.replaceChildren(...result.matches.map(({ area, type, price, buys }, i) => {
      const difference = price - budget;
      const item = html('li');
      const name = html('div'), cost = html('div');
      name.append(html('b', '', area.name), html('small', '', `${type === 'house' ? 'House' : 'Flat'}. Your budget buys ${number(buys)} m²`));
      cost.append(html('b', '', millions(price)), html('small', '', Math.abs(difference) < 5000 ? 'On budget' : `${number(Math.round(Math.abs(difference) / 1e4) * 1e4)} kr. ${difference < 0 ? 'under' : 'over'}`));
      item.append(html('span', `pin ${type}`, i + 1), name, cost);
      return item;
    }));
    const hit = new Map();
    result.matches.forEach(({ area, type }) => hit.has(area) || hit.set(area, type));
    for (const { area, path } of regions) path.setAttribute('fill', { house: '#E28E75', flat: '#80ACD5' }[hit.get(area)] ?? '#D9E2E6');
    pinLayer.replaceChildren(...placePins(result.matches).flatMap((p, i) => [
      svg('path', { d: `M${p.ox} ${p.oy}L${p.x.toFixed(1)} ${p.y.toFixed(1)}`, stroke: '#14303F', 'stroke-width': 2 }),
      svg('circle', { cx: p.x, cy: p.y, r: 20, fill: p.type === 'house' ? '#A33820' : '#174F8F', stroke: '#fff', 'stroke-width': 3 }),
      svg('text', { x: p.x, y: p.y + 8, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: '#fff' }, i + 1),
    ]));
  };
}
