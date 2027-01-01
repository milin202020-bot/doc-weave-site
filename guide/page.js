'use strict';
(() => {
const all = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
const player = document.querySelector('.player'), where = player.querySelector('span');

// ── a step lights up its place on the picture ───────────────────────────
function light(block, index) {
  const steps = all('.step', block), step = steps[index];
  steps.forEach(s => s.classList.toggle('on', s === step));
  if (presenting()) step?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const shot = step?.closest('[role=tabpanel],.block')?.querySelector('.shot');
  all('.shot', block).forEach(s => { if (s !== shot || !step) s.classList.remove('lit'); });
  if (!shot || !step) return;
  const name = step.querySelector('.num').textContent, mark = all('.frame>.num', shot).find(n => n.textContent === name);
  all('.frame>.num', shot).forEach(n => n.classList.toggle('on', n === mark));
  shot.classList.toggle('lit', !!mark);
  if (mark) { const [left, top, width, height] = mark.dataset.box.split(' '); Object.assign(shot.querySelector('.light').style, { left, top, width, height }); }
}
all('.step').forEach(step => {
  const block = step.closest('.block'), index = () => all('.step', block).indexOf(step);
  step.addEventListener('click', e => { if (!e.target.closest('a')) light(block, step.classList.contains('on') ? -1 : index()); });
  if (matchMedia('(hover:hover)').matches) { step.addEventListener('mouseenter', () => { if (!body.classList.contains('present')) light(block, index()); }); step.closest('.steps').addEventListener('mouseleave', () => { if (!body.classList.contains('present')) light(block, -1); }); }
});

// ── where you are ────────────────────────────────────────────────────────
const links = new Map(all('.side a').map(a => [a.hash.slice(1), a.parentElement]));
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  const item = links.get(e.target.id);
  if (!item) return;
  all('.side .now').forEach(n => n.classList.remove('now'));
  item.classList.add('now');
}), { rootMargin: '-12% 0px -76% 0px' });
all('.chapter,.block').forEach(b => seen.observe(b));

// ── a plan or timeline draws itself when it is first seen, and each time while presenting ──
all('.time').forEach(t => all('li', t).forEach((li, i) => li.style.setProperty('--i', i)));
const drawn = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) e.target.classList.add('seen'); else if (presenting()) e.target.classList.remove('seen'); }), { threshold: .2 });
all('.time,.gantt').forEach(t => drawn.observe(t));

// ── a film that starts or stops part of the way through ─────────────────
all('.film video').forEach(v => {
  const from = Number(v.dataset.from), to = Number(v.dataset.to);
  if (from > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = from; }, { once: true });
  if (to > from) v.addEventListener('timeupdate', () => { if (v.currentTime >= to && v.currentTime < to + 1) v.pause(); });
});

// ── presenting ───────────────────────────────────────────────────────────
const slides = all('.slide').filter(s => s.matches('.cover,.chapter-head') || s.children.length);
let at = 0, stage = -1;
const presenting = () => body.classList.contains('present');
/** Everything of a slide in one view: long tables smaller, a few words larger. A picture has its own way to fit. */
function fit(slide) {
  if (!slide.matches('.block') || slide.querySelector('.shot,.film')) return;
  const parts = [...slide.children].filter(p => p.tagName !== 'H3');
  const over = () => slide.scrollHeight > slide.clientHeight || slide.scrollWidth > slide.clientWidth || all('.scroll,.columns,.cards', slide).some(s => s.scrollWidth > s.clientWidth + 1);
  for (const size of [1.35, 1.2, 1.1, 1, .92, .85, .78, .7, .62, .55, .48]) { parts.forEach(p => { p.style.zoom = size; }); if (!over()) return; }
}
addEventListener('resize', () => { if (presenting()) fit(slides[at]); });
// Where every step has a picture of its own there is nothing to show before the first of them.
const least = slide => slide.matches('.lesson') && !slide.querySelector(':scope>.shot') ? 0 : -1;
function show(next, last = false) {
  if (next < 0 || next >= slides.length) return;
  body.classList.toggle('back', next < at);
  slides[at].classList.remove('at'); light(slides[at], -1);
  at = next; slides[at].classList.add('at'); fit(slides[at]); slides[at].scrollTop = 0;
  stage = last ? all('.step', slides[at]).length - 1 : least(slides[at]);
  if (stage >= 0) light(slides[at], stage);
  where.textContent = `${at + 1} / ${slides.length}`;
}
function move(by) {
  const steps = all('.step', slides[at]).length;
  if (steps && stage + by >= least(slides[at]) && stage + by < steps) { stage += by; light(slides[at], stage); return; }
  show(at + by, by < 0);
}
function present() {
  const middle = slides.findIndex(s => s.getBoundingClientRect().bottom > innerHeight / 3);
  body.classList.add('present'); player.hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
  show(Math.max(0, middle));
}
function stop() {
  if (presenting()) { const slide = slides[at]; slide.classList.remove('at'); light(slide, -1); slides.forEach(s => [...s.children].forEach(c => { c.style.zoom = ''; })); body.classList.remove('present', 'back'); if (document.fullscreenElement) document.exitFullscreen(); slide.scrollIntoView({ behavior: 'instant' }); }
  speaking = false; speechSynthesis?.cancel(); all('.reading').forEach(r => r.classList.remove('reading'));
  player.hidden = true;
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && presenting()) stop(); });
addEventListener('keydown', e => {
  if (e.target.matches?.('input') || player.hidden) return;
  const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (e.key === 'Escape') stop();
  else if (by && presenting() && !(e.key === ' ' && e.target.closest?.('button'))) { e.preventDefault(); move(by); }
});

// ── reading aloud, with the voices already on the device ────────────────
let speaking = false, line = 0;
const lines = all('.cover-main h1,.cover-main>p,.chapter-head,.block>h3,.prose>*,.step,.callout,.points li,.stages li,.time li,.terms>div,.questions details,.record,.shot figcaption');
function speak() {
  if (!speaking || line >= lines.length) return stop();
  const el = lines[line], words = new SpeechSynthesisUtterance((el.innerText || el.textContent).trim());
  words.lang = document.documentElement.lang;
  all('.reading').forEach(r => r.classList.remove('reading')); el.classList.add('reading');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  where.textContent = `${line + 1} / ${lines.length}`;
  words.onend = () => { if (speaking) { line++; speak(); } };
  words.onerror = e => { if (!['interrupted', 'canceled'].includes(e.error)) stop(); };
  speechSynthesis.speak(words);
}
function listen() { if (!('speechSynthesis' in window)) return; speaking = true; line = 0; player.hidden = false; speechSynthesis.cancel(); speak(); }
function skip(by) { speechSynthesis.cancel(); line = Math.max(0, Math.min(lines.length - 1, line + by)); setTimeout(speak, 60); }

// ── things to do on the page ─────────────────────────────────────────────
const near = (input) => { const box = input.closest('.blanks'), exact = box.dataset.exact === '1', tidy = s => exact ? s.trim() : s.trim().toLowerCase(); return input.dataset.right.split('|').some(r => r === '' || tidy(r) === tidy(input.value)); };
function mark(inputs, output, right) {
  const good = inputs.filter(right).length;
  inputs.forEach(i => { i.classList.toggle('ok', right(i)); i.classList.toggle('no', !right(i)); });
  output.textContent = `${good} / ${inputs.length}`;
  if (inputs.length) first(output.closest('.quiz') ?? output.closest('.blanks,.sorting'), good === inputs.length);
}
/** The first attempt at each question counts. Trying again is for learning. */
function first(question, right) {
  if (question.dataset.first) return;
  question.dataset.first = right ? '1' : '0';
  tally();
}
const result = document.querySelector('.result'), questions = result ? all('.quiz,.blanks,.sorting').filter(q => !q.parentElement.closest('.quiz') && possible(q)) : [];
/** One without a right answer, such as a card that belongs to no group, would count against everybody. */
function possible(q) { const cards = all('[data-do=pick]', q); return q.matches('.sorting') ? cards.length > 0 && cards.every(c => all('.groups>div', q).some(g => g.dataset.id === c.dataset.group)) : !!q.querySelector('[data-right]'); }
function tally() {
  if (!result) return;
  const done = questions.filter(q => q.dataset.first), right = questions.filter(q => q.dataset.first === '1').length, over = done.length === questions.length, score = result.querySelector('.score'), share = Math.round(100 * right / (questions.length || 1)), pass = Number(result.dataset.pass);
  score.textContent = over ? `${score.dataset.right}: ${right} / ${questions.length} (${share}%)` : `${score.dataset.answered}: ${done.length} / ${questions.length}`;
  const verdict = result.querySelector('.verdict'), good = share >= pass;
  verdict.hidden = !over || !pass; verdict.textContent = good ? verdict.dataset.yes : verdict.dataset.no; verdict.classList.toggle('good', good);
  result.querySelector('.keep').hidden = !over;
}
let picked = null;
function drop(group) { if (!picked) return; group.append(picked); picked.classList.remove('picked', 'ok', 'no'); picked = null; }
const actions = {
  certify() {
    const proof = document.querySelector('.proof'), who = result.querySelector('.who'), put = (name, text) => { proof.querySelector(name).textContent = text; };
    if (!who.value.trim()) return who.focus();
    put('.p-name', who.value.trim()); put('.p-date', new Date().toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' }));
    put('.p-score', result.querySelector('.score').textContent.replace(/^[^:]*: /, '')); put('.p-verdict', result.querySelector('.verdict').hidden ? '' : result.querySelector('.verdict').textContent);
    document.body.classList.add('certify'); print(); document.body.classList.remove('certify');
  },
  present, listen, stop,
  next: () => presenting() ? move(1) : skip(1), back: () => presenting() ? move(-1) : skip(-1),
  tab(b) { const tabs = b.closest('.tabs'); all('[role=tab]', tabs).forEach(t => t.setAttribute('aria-selected', String(t === b))); all(':scope>[role=tabpanel]', tabs).forEach(p => { p.hidden = p.id !== b.getAttribute('aria-controls'); }); },
  answer(b) {
    const right = 'right' in b.dataset, quiz = b.closest('.quiz');
    first(quiz, right);
    b.classList.add(right ? 'right' : 'wrong');
    if (!right) { b.disabled = true; return; }
    all('.answers button', quiz).forEach(x => { x.disabled = true; });
    const why = quiz.querySelector('.why'); if (why) why.hidden = false;
  },
  check(b) { const box = b.closest('.blanks'); mark(all('input', box), box.querySelector('output'), near); },
  pick(b) { all('.picked').forEach(p => p.classList.remove('picked')); picked = picked === b ? null : b; picked?.classList.add('picked'); },
  drop,
  sorted(b) { const box = b.closest('.sorting'), items = all('[data-do=pick]', box); mark(items, box.querySelector('output'), i => i.parentElement.dataset.id === i.dataset.group); },
  copy(b) { const text = b.closest('.code').querySelector('code').textContent; navigator.clipboard?.writeText(text).then(() => { const was = b.textContent; b.textContent = '\u2713'; setTimeout(() => { b.textContent = was; }, 1200); }, () => {}); },
};
tally();
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) actions[b.dataset.do](b); });
all('.groups>div').forEach(g => {
  g.addEventListener('keydown', e => { if (e.target === g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); drop(g); } });
  g.addEventListener('dragover', e => { e.preventDefault(); g.classList.add('over'); });
  g.addEventListener('dragleave', () => g.classList.remove('over'));
  g.addEventListener('drop', e => { e.preventDefault(); g.classList.remove('over'); drop(g); });
});
all('[data-do=pick]').forEach(i => i.addEventListener('dragstart', () => { picked = i; }));
all('.checks').forEach((list, n) => {
  // Ticks are remembered on this device where the browser allows it.
  const key = 'ticks:' + document.title + ':' + n, boxes = all('input', list), bar = list.nextElementSibling?.querySelector('i');
  const store = { get() { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } }, set(v) { try { localStorage.setItem(key, v); } catch { } } };
  const show = () => { if (bar) bar.style.width = 100 * boxes.filter(b => b.checked).length / (boxes.length || 1) + '%'; };
  const was = store.get(); boxes.forEach((b, i) => { b.checked = was[i] === '1'; });
  list.addEventListener('change', () => { store.set(boxes.map(b => b.checked ? 1 : 0).join('')); show(); });
  show();
});

})();
