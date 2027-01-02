// The recorder to try on the home page, the choice of theme, the kind of licence, and the number of downloads.
// Every page works without this file.

const all = (what, where = document) => [...where.querySelectorAll(what)];

// ── the recorder to try ──────────────────────────────────────────────────
// The sentences are the ones DocWeave itself writes for these clicks.
const screens = [
  { file: 'try-1', spots: { 'Enter the value in "Find a supplier"': [.189, .179, .25, .053], 'Click "New supplier"': [.535, .179, .1, .053, 1] } },
  { file: 'try-2', spots: { 'Enter the value in "Name"': [.212, .246, .689, .053], 'Enter the value in "VAT number"': [.212, .357, .334, .053], 'Select a value in "Payment terms"': [.567, .357, .334, .053], 'Click "Save"': [.212, .662, .055, .053, 3] } },
  { file: 'try-4', spots: { 'Click "New supplier"': [.535, .24, .1, .053, 1] } },
];
const windowed = document.querySelector('.window');
if (windowed) {
  const picture = windowed.querySelector('img'), list = document.querySelector('.steps'), done = [];
  const order = ['Click "New supplier"', 'Enter the value in "Name"', 'Select a value in "Payment terms"', 'Click "Save"'];
  const crop = (file, [x, y, w, h]) => {
    const zoom = 2.6, at = v => Math.max(0, Math.min(1, (v * zoom - .5) / (zoom - 1))), left = at(x + Math.min(w, .3) / 2), top = Math.max(0, Math.min(1, ((y + h / 2) * 1.52 * zoom - .5 * .42) / (1.52 * zoom - .42)));
    const box = document.createElement('div'), mark = document.createElement('i');
    box.className = 'crop'; box.style.cssText = `background-image:url(images/screens/${file}.webp);background-size:${zoom * 100}% auto;background-position:${left * 100}% ${top * 100}%`;
    box.append(mark);
    requestAnimationFrame(() => {   // the box, where the click was
      const W = box.clientWidth, H = box.clientHeight, bw = W * zoom, bh = bw * 760 / 1280;
      mark.style.cssText = `left:${x * bw - left * (bw - W) - 4}px;top:${y * bh - top * (bh - H) - 4}px;width:${w * bw + 8}px;height:${h * bh + 8}px`;
    });
    return box;
  };
  const show = at => {
    const { file, spots } = screens[at];
    picture.src = `images/screens/${file}.webp`;
    all('.spot', windowed).forEach(s => s.remove());
    const wanted = order.find(o => !done.includes(o));
    for (const [words, place] of Object.entries(spots)) {
      const spot = document.createElement('button');
      spot.type = 'button'; spot.className = 'spot' + (words === wanted ? ' next' : ''); spot.setAttribute('aria-label', words);
      spot.style.cssText = ['left', 'top', 'width', 'height'].map((s, i) => `${s}:${place[i] * 100}%`).join(';');
      spot.onclick = () => {
        if (done.length === 4) { done.length = 0; list.replaceChildren(); }
        done.push(words);
        if (done.length === 1) list.replaceChildren();
        const item = document.createElement('li'), text = document.createElement('p'), number = document.createElement('b');
        item.className = 'new'; number.textContent = done.length; text.append(number, words); item.append(crop(file, place), text);
        const empty = list.querySelector('.empty'); empty ? empty.replaceWith(item) : list.append(item);
        while (list.children.length < 4) { const e = document.createElement('li'); e.className = 'empty'; list.append(e); }
        show(place[4] === undefined ? at : place[4] === 3 ? 2 : place[4]);
        windowed.querySelector('.next')?.focus({ preventScroll: true });
      };
      windowed.append(spot);
    }
  };
  for (const s of screens) new Image().src = `images/screens/${s.file}.webp`;
  list.setAttribute('aria-live', 'polite');
  show(0);
}

// ── themes ───────────────────────────────────────────────────────────────
const pages = document.querySelector('.pages');
all('.pick button').forEach(button => button.onclick = () => {
  all('.pick button').forEach(b => b.setAttribute('aria-pressed', b === button));
  const id = button.dataset.theme, name = button.querySelector('strong').textContent;
  pages.classList.toggle('wide', id === 'presentation' || id === 'classic');
  all('img', pages).forEach((img, i) => { img.src = `images/themes/${id}-${i + 1}.webp`; img.alt = `${i ? 'A page with steps' : 'The first page'} in the theme ${name}`; });
});

// ── lifetime or yearly ───────────────────────────────────────────────────
all('[data-pay]').forEach(button => button.onclick = () => {
  all('[data-pay]').forEach(b => b.setAttribute('aria-pressed', b === button));
  document.body.classList.toggle('annual', button.dataset.pay === 'year');
});

// ── how often it was downloaded ──────────────────────────────────────────
// GitHub's public count of the installers. Asked for once an hour at most; the line stays hidden without it.
const count = document.getElementById('downloads');
if (count) (async () => {
  try {
    let kept = JSON.parse(localStorage.getItem('dw_dl_count') || 'null');
    if (!kept || Date.now() - kept.t > 3600e3) {
      const releases = await (await fetch('https://api.github.com/repos/milin202020-bot/doc-weave-site/releases?per_page=100')).json();
      kept = { t: Date.now(), n: releases.flatMap(r => r.assets).filter(a => /DocWeave-Setup/i.test(a.name)).reduce((n, a) => n + a.download_count, 0) };
      localStorage.setItem('dw_dl_count', JSON.stringify(kept));
    }
    if (kept.n) { count.textContent = `Downloaded ${kept.n.toLocaleString('en-GB')} times`; count.hidden = false; }
  } catch { /* offline, or GitHub is busy */ }
})();

// ── rupees or dollars ────────────────────────────────────────────────────
// India pays in rupees, everybody else in dollars, both with Razorpay. The clock of the visitor's PC says which to show first;
// nothing is asked of any server, and the buttons on the price page change it.
const money = kind => { document.body.classList.toggle('rupees', kind === 'inr'); all('[data-money]').forEach(b => b.setAttribute('aria-pressed', b.dataset.money === kind)); };
money(/^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'inr' : 'usd');
all('[data-money]').forEach(b => b.addEventListener('click', () => money(b.dataset.money)));
