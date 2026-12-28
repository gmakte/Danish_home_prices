import { DENMARK, number, percent, millions, words, svg, html, press } from './format.js';
import { drawStreet } from './street.js';
import { createMap } from './map.js';
import { createChart } from './chart.js';
import { createCalculator } from './calculator.js';

const $ = (id) => document.getElementById(id);
const FLAT_SIZE = { 1: 40, 2: 60, 3: 80, 4: 105 }; // assumed m² by number of rooms
const PLAN_BUDGET = 3_000_000;
const MONTHS = { Q1: 'January to March', Q2: 'April to June', Q3: 'July to September', Q4: 'October to December' };
const PLAN_CITIES = ['Frederiksberg', 'København', 'Aarhus', 'Odense', 'Aalborg', 'Esbjerg'];
const state = { type: 'house', area: 'København', size: 150, rooms: 2, kind: 'both', scope: 'denmark', scale: 'price' };

const load = async (name) => {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  return response.json();
};

function drawPrices(areas, national) {
  const latest = national.quarters.at(-1);
  const area = state.area === DENMARK ? latest : areas.find((a) => a.name === state.area);
  const where = state.area === DENMARK ? 'across Denmark' : `in ${state.area}`;
  const flatSize = FLAT_SIZE[state.rooms];
  const fill = (type, size) => {
    $(`${type}-price`).textContent = area[type] ? millions(area[type] * size) : 'No price';
    $(`${type}-note`).textContent = area[type] ? where[0].toUpperCase() + where.slice(1) : `Too few sales ${where}`;
  };
  fill('house', state.size);
  fill('flat', flatSize);
  $('house-label').textContent = `House, ${state.size} m²`;
  $('flat-label').textContent = `${state.rooms}-room flat, about ${flatSize} m²`;
  $('size-value').textContent = `${state.size} m²`;
}

function drawPlans(areas) {
  const metre = 8; // 1 metre = 8 units in every plan
  $('plans').replaceChildren(...PLAN_CITIES.map((name) => {
    const size = PLAN_BUDGET / areas.find((a) => a.name === name)[state.type];
    const side = Math.sqrt(size) * metre, left = 1.5, bottom = 182.5, top = bottom - side;
    const px = (v) => (left + side * v).toFixed(1), py = (v) => (top + side * v).toFixed(1);
    const plan = svg('svg', { viewBox: '0 54 184 130', 'aria-hidden': 'true' });
    plan.append(
      svg('path', { d: `M${px(0)} ${py(0)}H${px(1)}V${py(1)}H${px(0)}z`, fill: '#245B8C', stroke: '#fff', 'stroke-width': 3 }),
      svg('path', { d: `M${px(.55)} ${py(0)}V${py(.3)}M${px(.55)} ${py(.45)}V${py(.55)}M${px(0)} ${py(.55)}H${px(.35)}M${px(.5)} ${py(.55)}H${px(1)}`, fill: 'none', stroke: '#fff', 'stroke-width': 2 }),
      svg('rect', { x: left + 4, y: top + 4, width: 1.4 * metre, height: 2 * metre, fill: '#E3A32F' }),
      svg('rect', { x: left + 5.5, y: top + 5.5, width: 1.4 * metre - 3, height: 3.5, fill: '#fff' }));
    const item = html('div');
    item.append(plan, html('strong', '', `${number(size)} m²`), html('span', '', name));
    return item;
  }));
}

// Fills the info tips with the quarters the figures use, and opens them on click or tap.
function setUpInfo(latest) {
  const [year, quarter] = latest.split('-');
  const period = (y) => `${MONTHS[quarter]} ${y}`;
  const latestText = `Average price per m² in ${period(year)}, the latest quarter with published prices.`;
  $('map-info').textContent = latestText;
  $('prices-info').textContent = `Estimated from the average price per m² in ${period(year)}, the latest quarter with published prices, times the size of the home.`;
  $('rank-info').textContent = latestText;
  $('moves-info').textContent = `Change in average price per m² from ${period(year - 1)} to ${period(year)}.`;
  const infos = [...document.querySelectorAll('.info')];
  const setOpen = (info, open) => {
    info.classList.toggle('open', open);
    info.querySelector('button').setAttribute('aria-expanded', String(open));
  };
  for (const info of infos)
    info.querySelector('button').addEventListener('click', () => {
      const open = !info.classList.contains('open');
      infos.forEach((other) => setOpen(other, false));
      setOpen(info, open);
    });
  document.addEventListener('click', (e) => infos.forEach((info) => info.contains(e.target) || setOpen(info, false)));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && infos.forEach((info) => setOpen(info, false)));
}

function drawBars(root, rows, width, colour, label) {
  root.replaceChildren(...rows.map((area, i) => {
    const row = html('div', i === 5 ? 'bar gap' : 'bar'), bar = html('i');
    bar.style.cssText = `width:${Math.max(2, width(area) * 100)}%;background:${colour(area)}`;
    row.append(html('span', '', area.name), bar, html('b', '', label(area)));
    return row;
  }));
}

function drawRankings(areas) {
  const { type } = state, change = `${type}Change`;
  const ends = (key) => {
    const sorted = areas.filter((a) => a[key] != null).sort((a, b) => b[key] - a[key]);
    return [...sorted.slice(0, 5), ...sorted.slice(-5)];
  };
  const dear = ends(type), moved = ends(change);
  drawBars($('rank'), dear, (a) => a[type] / dear[0][type], () => (type === 'house' ? '#C4472B' : '#1F5FA8'), (a) => number(a[type]));
  drawBars($('moves'), moved, (a) => Math.abs(a[change]) / moved[0][change], (a) => (a[change] >= 0 ? '#2F7774' : '#B87A12'), (a) => percent(a[change]));
  document.querySelectorAll('.type-word').forEach((n) => { n.textContent = words[type]; });
}

async function start() {
  drawStreet($('street'));
  const [areas, national, history, events] = await Promise.all(['municipalities', 'national', 'history', 'events'].map(load));

  const names = [DENMARK, ...areas.map((a) => a.name).sort((a, b) => a.localeCompare(b, 'da'))];
  $('area').append(...names.map((name) => new Option(name, name)));
  $('events').append(...events.map((e) => {
    const item = html('li'), time = html('time', '', e.label);
    time.dateTime = e.date;
    item.append(time, html('h3', '', e.title), html('p', '', e.note));
    return item;
  }));

  setUpInfo(history.quarters.at(-1));
  const updateMap = createMap($('map'), $('legend'), areas, (name) => { state.scope = 'area'; pickArea(name); });
  const quarters = national.quarters.map((q) => q.quarter);
  const updateChart = createChart($('chart'), $('chart-title'), $('readout'), quarters, events);
  const from = history.quarters.indexOf(quarters[0]);
  const drawChart = () => {
    const local = state.scope === 'area' && state.area !== DENMARK;
    const series = (type) => (local ? history.areas[state.area][type].slice(from, from + quarters.length) : national.quarters.map((q) => q[type]));
    press($('scope-toggle'), 'scope', local ? 'area' : 'denmark');
    press($('scale-toggle'), 'scale', state.scale);
    $('scope-area').textContent = state.area;
    $('scope-area').hidden = state.area === DENMARK;
    updateChart({ name: local ? state.area : DENMARK, series: { house: series('house'), flat: series('flat') }, scale: state.scale });
  };
  const updateCalculator = createCalculator({ message: $('calc-message'), list: $('calc-results'), map: $('calc-map') }, areas);

  const pickArea = (name) => {
    state.area = name;
    $('area').value = name;
    $('area').style.width = `calc(${name.length}ch + 64px)`;
    updateMap(state);
    drawPrices(areas, national);
    drawChart();
  };
  const pickType = (type) => {
    state.type = type;
    press($('type-toggle'), 'type', type);
    updateMap(state);
    drawPlans(areas);
    drawRankings(areas);
  };
  const calculate = () => {
    const read = (id) => parseFloat($(id).value.replace(',', '.'));
    press($('calc-type'), 'kind', state.kind);
    updateCalculator({ budget: read('calc-budget') * 1e6, size: read('calc-size'), kind: state.kind });
  };
  const onButtons = (group, key, act) => group.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) act(button.dataset[key]);
  });

  $('area').addEventListener('change', (e) => { state.scope = 'area'; pickArea(e.target.value); });
  $('size').value = state.size;
  $('size').addEventListener('input', (e) => { state.size = +e.target.value; drawPrices(areas, national); });
  onButtons($('type-toggle'), 'type', pickType);
  onButtons($('rooms'), 'rooms', (rooms) => { state.rooms = +rooms; press($('rooms'), 'rooms', rooms); drawPrices(areas, national); });
  onButtons($('scale-toggle'), 'scale', (scale) => { state.scale = scale; drawChart(); });
  onButtons($('scope-toggle'), 'scope', (scope) => { state.scope = scope; drawChart(); });
  onButtons($('calc-type'), 'kind', (kind) => { state.kind = kind; calculate(); });
  $('calc-form').addEventListener('input', calculate);
  $('calc-form').addEventListener('submit', (e) => e.preventDefault());

  press($('rooms'), 'rooms', state.rooms);
  pickType(state.type);
  pickArea(state.area);
  calculate();
}

start().catch((error) => {
  console.error(error);
  $('notice').hidden = false;
  $('notice').textContent = 'The price data could not be loaded. Try reloading the page.';
});
