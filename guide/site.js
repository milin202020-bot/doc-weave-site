'use strict';
(() => {
const body = document.body, open = document.querySelector('.open-side');
open?.addEventListener('click', () => { const on = body.classList.toggle('open'); open.setAttribute('aria-expanded', String(on)); if (on) scrollTo(0, 0); });
document.querySelector('.side')?.addEventListener('click', e => { if (e.target.closest('a')) { body.classList.remove('open'); open?.setAttribute('aria-expanded', 'false'); } });
const here = document.querySelector('.side .here'), side = document.querySelector('.side');
if (here && side && side.scrollHeight > side.clientHeight) side.scrollTop = here.offsetTop - side.clientHeight / 3;

// ── finding ──────────────────────────────────────────────────────────────
const input = document.querySelector('.search input'), hits = document.querySelector('.hits');
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pages = (window.PAGES ?? []).map(p => ({ ...p, ft: flat(p.t), fh: flat(p.h), fx: flat(p.x) }));
let on = -1;
/** Every word has to be there. One in a title counts more than one in the text, and a whole word more than a part of one. */
function rank(p, words) {
  let sum = 0;
  for (const w of words) { const whole = new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[^\p{L}\p{N}]/gu, '\\$&'), 'u'); const one = (whole.test(p.ft) ? 9 : p.ft.includes(w) ? 3 : 0) + (whole.test(p.fh) ? 7 : p.fh.includes(w) ? 2 : 0) + (whole.test(p.fx) ? 2 : p.fx.includes(w) ? 1 : 0); if (!one) return 0; sum += one; }
  return sum;
}
function piece(p, words) {
  const at = Math.max(0, Math.min(...words.map(w => { const i = p.fx.indexOf(w); return i < 0 ? 1e9 : i; }))), from = at > 1e8 ? 0 : Math.max(0, p.x.lastIndexOf(' ', Math.max(0, at - 50)));
  const span = document.createElement('span'), text = (from > 0 ? '\u2026 ' : '') + p.x.slice(from, from + 170).trim() + (p.x.length > from + 170 ? ' \u2026' : ''); let rest = text;
  while (rest) { const low = flat(rest), next = words.map(w => [low.length === rest.length ? low.indexOf(w) : -1, w.length]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0])[0]; if (!next) { span.append(rest); break; } const mark = document.createElement('mark'); mark.textContent = rest.slice(next[0], next[0] + next[1]); span.append(rest.slice(0, next[0]), mark); rest = rest.slice(next[0] + next[1]); }
  return span;
}
function find() {
  const words = flat(input.value).split(/\s+/).filter(Boolean); on = -1; hits.replaceChildren(); hits.hidden = !words.length; if (!words.length) return;
  const all = pages.map(p => [rank(p, words), p]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 12);
  if (!all.length) { const p = document.createElement('p'); p.textContent = input.dataset.none; hits.append(p); return; }
  for (const [, p] of all) { const a = document.createElement('a'), strong = document.createElement('strong'); a.href = p.p + '#' + p.a; strong.textContent = p.h && p.h !== p.t ? p.h : p.t; a.append(strong); if (p.h && p.h !== p.t) { const small = document.createElement('small'); small.textContent = p.t; a.append(small); } a.append(piece(p, words)); hits.append(a); }
}
input?.addEventListener('input', find); input?.addEventListener('focus', () => { if (input.value) find(); });
input?.addEventListener('keydown', e => {
  const all = [...hits.querySelectorAll('a')], by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (by && all.length) { e.preventDefault(); all[on]?.classList.remove('on'); on = (on + by + all.length) % all.length; all[on].classList.add('on'); all[on].scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter' && all.length) { e.preventDefault(); all[Math.max(0, on)].click(); }
  if (e.key === 'Escape') { hits.hidden = true; input.blur(); }
});
document.addEventListener('click', e => { if (hits && !e.target.closest('.search') || e.target.closest('.hits a')) hits.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input, textarea') && input && !body.classList.contains('present')) { e.preventDefault(); input.focus(); } });
})();
