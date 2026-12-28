import { svg, html, number, percent, DENMARK } from './format.js';

const LEFT = 62, WIDTH = 684, TOP = 30, BOTTOM = 370;
const ROWS = [-36, -18, 0]; // heights for the event labels
const COLOUR = { house: '#C4472B', flat: '#1F5FA8' };
const DARK = { house: '#A33820', flat: '#174F8F' };
const TYPES = ['flat', 'house'];

// Round axis steps that fit the data, from the smallest that gives at most six lines.
function axis(values, growth) {
  const high = Math.max(...values), low = Math.min(...values);
  for (const step of growth ? [20, 50, 100, 200, 500] : [5000, 10000, 20000, 50000]) {
    const from = growth ? (low < 95 ? Math.floor(low / step) * step : 100) : 0;
    const to = Math.max(from + step, Math.ceil(high / step) * step);
    if ((to - from) / step > 5) continue;
    const ticks = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
    return { min: growth ? from - step / 2 : 0, max: to, ticks };
  }
}

export function createChart(root, title, readout, quarters, events) {
  const last = quarters.length - 1;
  const firstYear = +quarters[0].slice(0, 4);
  const x = (i) => LEFT + (i * WIDTH) / last;
  // Quarter averages sit in the middle of their quarter, so a date is placed the same way.
  const position = (iso) => {
    const date = new Date(iso + 'T00:00:00Z');
    const start = Date.UTC(date.getUTCFullYear(), 0, 1), end = Date.UTC(date.getUTCFullYear() + 1, 0, 1);
    return (date.getUTCFullYear() - firstYear + (date - start) / (end - start)) * 4 - 0.5;
  };
  let view = null, active = last;

  function draw() {
    const { name, series, scale } = view;
    const national = name === DENMARK, growth = scale === 'growth';
    const data = {};
    for (const key of TYPES) {
      const base = series[key].find((v) => v);
      data[key] = series[key].map((v) => (v ? (growth ? (v / base) * 100 : v) : null));
    }
    const known = [...data.house, ...data.flat].filter((v) => v != null);
    root.replaceChildren();
    title.textContent = national ? 'Flats have pulled away from houses' : `Prices in ${name}`;
    root.setAttribute('aria-label', `Line chart of house and flat prices per square metre, ${name}, 2018 to 2026.`);
    if (!known.length) { readout.textContent = 'Too few sales to publish any prices here.'; return; }

    const { min, max, ticks } = axis(known, growth);
    const y = (v) => BOTTOM - ((v - min) / (max - min)) * (BOTTOM - TOP);
    const show = (v) => (v == null ? 'too few sales' : growth ? percent(v - 100) : number(v) + ' kr.');

    for (const t of ticks) root.append(
      svg('path', { d: `M56 ${y(t)}H754`, stroke: '#D5DEE2' }),
      svg('text', { x: 0, y: y(t) + 5 }, growth ? percent(t - 100).replace('.0', '') : number(t)));
    for (let i = 0; i <= last; i += 4)
      root.append(svg('text', { x: x(i) + (i + 3 > last ? 14 : 22), y: 394, 'text-anchor': 'middle' }, firstYear + i / 4));

    if (national) {
      const peak = quarters.indexOf('2022-Q2');
      root.append(svg('rect', { x: x(peak), y: 20, width: x(peak + 3) - x(peak), height: BOTTOM - 20, fill: '#F3E3BF', opacity: 0.6 }));
    }
    for (const e of events) {
      const ex = x(position(e.date)), ty = ROWS[e.row];
      const nudge = { end: 4, start: -4, middle: 0 }[e.anchor];
      root.append(
        svg('path', { d: `M${ex.toFixed(1)} ${ty + 6}V${BOTTOM}`, stroke: '#4A606C', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }),
        svg('text', { class: 'mark', x: ex + nudge, y: ty, 'text-anchor': e.anchor }, e.title));
    }

    root.append(svg('path', { d: `M${x(active)} 20V${BOTTOM}`, stroke: '#14303F', 'stroke-width': 1.2 }));
    for (const key of TYPES) {
      const values = data[key];
      let d = '';
      values.forEach((v, i) => {
        if (v == null) return;
        const start = values[i - 1] == null;
        d += `${start ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
        // A quarter with no neighbours cannot form a line, so it gets a dot.
        if (start && values[i + 1] == null) root.append(svg('circle', { cx: x(i), cy: y(v), r: 3.5, fill: COLOUR[key] }));
      });
      root.append(svg('path', { d: d || 'M0 0', fill: 'none', stroke: COLOUR[key], 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      if (values[active] != null)
        root.append(svg('circle', { cx: x(active), cy: y(values[active]), r: 6.5, fill: COLOUR[key], stroke: '#fff', 'stroke-width': 2 }));
    }

    // Name each line near its right end: the higher one above, the lower one below.
    const spots = TYPES.map((key) => {
      const near = [27, 28, 29].filter((i) => data[key][i] != null);
      const at = near.length ? near : [data[key].findLastIndex((v) => v != null)].filter((i) => i >= 0);
      return at.length ? { key, i: near.length ? 28 : Math.max(2, at[0]), values: at.map((i) => data[key][i]) } : null;
    }).filter(Boolean).sort((a, b) => Math.max(...b.values) - Math.max(...a.values));
    spots.forEach((spot, order) => {
      const above = order === 0;
      const ly = above ? y(Math.max(...spot.values)) - 16 : y(Math.min(...spot.values)) + 32;
      const node = svg('text', { class: 'series', x: x(spot.i), y: Math.min(BOTTOM - 6, ly), 'text-anchor': 'middle' }, spot.key === 'flat' ? 'Flats' : 'Houses');
      node.style.fill = DARK[spot.key];
      root.append(node);
    });

    const [year, quarter] = quarters[active].split('-');
    const late = growth && TYPES.some((key) => data[key].some((v) => v != null) && data[key][0] == null);
    readout.replaceChildren(
      html('strong', '', `${quarter} ${year}: `),
      html('strong', 'house', `houses ${show(data.house[active])}`), ', ',
      html('strong', 'flat', `flats ${show(data.flat[active])}`),
      national ? ' (shaded: prices fell)' : late ? ' (growth since the first published quarter)' : '');
  }

  const move = (event) => {
    const box = root.getBoundingClientRect();
    const i = Math.round((((event.clientX - box.left) / box.width) * 760 - LEFT) / (WIDTH / last));
    const next = Math.max(0, Math.min(last, i));
    if (next !== active) { active = next; draw(); }
  };
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerdown', move);
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { active = last; draw(); } });
  return (next) => { view = next; draw(); };
}
