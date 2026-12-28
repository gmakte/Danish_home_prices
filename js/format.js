// Number formatting and small SVG helpers shared by every module.
export const DENMARK = 'All of Denmark';
export const number = (n) => Math.round(n).toLocaleString('en-US');
export const percent = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1) + '%';
export const millions = (n) => (n / 1e6).toFixed(2) + ' million kr.';
export const words = { house: 'houses', flat: 'flats' };

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  return node;
}
export function html(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
export const press = (group, key, value) =>
  group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === String(value))));
export const shift = (area) => `translate(${(area.shift ?? [0, 0]).join(' ')})`;
