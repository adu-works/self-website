/** Shared, local-only book presentation for home and /books.
 * Callers: home-content.mjs and books.mjs; lifecycle owned by personal.js.
 * A cover is presentation, never publication evidence. Only the first demo has a reading URL.
 * CSS owns transforms; JS changes semantic state and CSS variables, so hover cannot overwrite layout.
 * Follow along: learn/P01.md (data → markup → state → cleanup).
 */
export const shelfBooks = [
  { id: 'independent-site', title: '从想法到自己的小站', lines: ['从想法', '到自己的', '小站'], subtitle: '表达、内容与独立实践', theme: 'cobalt', label: '示例书稿 · 可试读', note: '从一个想法出发，为文字和实践搭建自己的空间。这份公开示例包含引言与两章正文，可以连续阅读，也可以提议修改。', href: '#/book/independent-site/introduction' },
  { id: 'future-question', title: '下一个值得深写的问题', lines: ['下一个', '值得深写的', '问题。'], subtitle: '给思考多一点篇幅', theme: 'mist', label: '未来书稿占位 · 非真实书籍', note: '这里只演示下一本书在书架里的位置。真实书名、内容与写作计划待本人提供，暂未开放阅读。', href: null },
  { id: 'future-page', title: '给还没写下的想法留一页', lines: ['给还没', '写下的想法，', '留一页。'], subtitle: '有些想法，值得慢慢展开', theme: 'slate', label: '未来书稿占位 · 非真实书籍', note: '这是用于评审版式与交互的封面占位，不代表已经出版、正在写作或销售中的书籍。', href: null },
];

/** Normalize a remembered selection. Invalid browser state must still show a real cover. */
export function shelfIndex(value, count = shelfBooks.length) {
  return count > 0 && Number.isInteger(value) ? Math.max(0, Math.min(count - 1, value)) : 0;
}

/** Deterministic display positions. No DOM reads, timers or changes to book data. */
export function coverPose(index, active, count = shelfBooks.length) {
  let offset = (index - shelfIndex(active, count) + count) % count;
  if (offset > count / 2) offset -= count;
  return { x: offset * 200, z: -Math.abs(offset) * 110, angle: -Math.sign(offset) * 28, layer: count - Math.abs(offset) };
}

// All strings below are authored demo data, not visitor input or imported Markdown.
export function bookCover(item, { miniature = false } = {}) {
  return `<span class="book-object cover-${item.theme}${miniature ? ' book-miniature' : ''}" aria-hidden="true">
    <span class="book-cover-face"><span class="cover-edition">${item.href ? '独立写作 / 示例书稿' : '未写完的书架 / 占位'}</span>
      <span class="cover-title">${item.lines.join('<br>')}</span><span class="cover-subtitle">${item.subtitle}</span>
      <span class="cover-rule"></span><span class="cover-footer"><span>${item.href ? '黄凌波' : '书名与内容待定'}</span><span>${item.href ? '公开阅读' : '非真实书籍'}</span></span>
    </span></span>`;
}

export function shelfMarkup(mode = 'home') {
  const focus = mode === 'focus';
  return `<div class="book-display ${focus ? 'coverflow' : 'home-shelf'}" data-book-display="${mode}" data-active="0">
    <div class="shelf-track" tabindex="0" role="group" aria-label="${focus ? '选择书封，左右方向键切换' : '书架，可左右滑动浏览'}">
      ${shelfBooks.map((item, index) => `<div class="shelf-item${index === 0 ? ' is-active' : ''}" data-book-index="${index}" style="--offset-x:${coverPose(index, 0).x}px;--offset-z:${coverPose(index, 0).z}px;--angle:${coverPose(index, 0).angle}deg;--layer:${coverPose(index, 0).layer}">
        ${focus ? `<button class="book-action" type="button" data-select-book="${index}" aria-label="选择：${item.title}，${item.label}" aria-pressed="${index === 0}">${bookCover(item)}</button>` : item.href ? `<a class="book-action" href="${item.href}" aria-label="开始阅读：${item.title}，示例书稿">${bookCover(item)}</a>` : `<div class="book-action" tabindex="0" aria-label="${item.title}，${item.label}">${bookCover(item)}</div>`}
        <div class="shelf-caption"><span>${item.label}</span>${!focus && item.href ? `<a href="${item.href}">开始阅读 ↗</a>` : ''}</div>
      </div>`).join('')}
    </div>
    <div class="shelf-toolbar"><p>${focus ? '选择一本，慢慢读。' : '一份示例书稿，两个留给未来的位置。'}</p>
      <div class="shelf-controls"><button type="button" data-shelf-step="-1" aria-label="${focus ? '选择前一本' : '向前浏览书籍'}">←</button><span data-shelf-count aria-live="polite" aria-atomic="true">1 / 3</span><button type="button" data-shelf-step="1" aria-label="${focus ? '选择后一本' : '向后浏览书籍'}">→</button></div>
    </div>
    ${focus ? `<div class="selected-book" aria-live="polite" aria-atomic="true">${selectedMarkup(0)}</div>` : ''}
  </div>`;
}

function selectedMarkup(index) {
  const item = shelfBooks[index];
  return `<div><span class="selected-status">${item.label}</span><h2>${item.title}</h2><p>${item.note}</p></div>
    <div class="selected-action">${item.href ? `<a class="button" href="${item.href}">开始阅读 ↗</a><a class="text-link" href="#book-directory" data-section="book-directory">查看目录 ↓</a>` : '<span class="unavailable-reading">尚未开放阅读</span>'}</div>`;
}

/** Snapshot belongs to the existing history entry, not storage or a new history item. */
export function readShelfView(root) {
  const region = root.querySelector('[data-book-display]');
  return region ? { active: Number(region.dataset.active), scroll: region.querySelector('.shelf-track').scrollLeft } : null;
}

/** Mount listeners after markup. Returns one disposer; navigation calls it before replacing DOM.
 * Inputs: rendered page root and optional history snapshot. No requests or writes outside this DOM.
 * matchMedia and AbortController are browser APIs, not TypeScript syntax (learn/P01.md).
 */
export function mountBookDisplay(root, remembered) {
  const region = root.querySelector('[data-book-display]');
  if (!region) return () => {};
  const track = region.querySelector('.shelf-track');
  const cards = [...track.querySelectorAll('.shelf-item')];
  const focus = region.dataset.bookDisplay === 'focus';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 700px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let active = shelfIndex(remembered?.active, cards.length);
  let frame = 0;
  const flat = () => !focus || compact.matches || reduced.matches;

  function markActive() {
    region.dataset.active = String(active);
    cards.forEach((card, index) => {
      card.classList.toggle('is-active', index === active);
      const pose = coverPose(index, active, cards.length);
      card.style.setProperty('--offset-x', `${pose.x}px`);
      card.style.setProperty('--offset-z', `${pose.z}px`);
      card.style.setProperty('--angle', `${pose.angle}deg`);
      card.style.setProperty('--layer', String(pose.layer));
      card.querySelector('button')?.setAttribute('aria-pressed', String(index === active));
    });
    const detail = region.querySelector('.selected-book');
    // Do not replace the focused reading link while nothing changed.
    if (detail && detail.dataset.book !== String(active)) {
      detail.innerHTML = selectedMarkup(active);
      detail.dataset.book = String(active);
    }
    region.querySelector('[data-shelf-count]').textContent = `${active + 1} / ${cards.length}`;
    updateControls();
  }

  function updateControls() {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    for (const button of region.querySelectorAll('[data-shelf-step]')) {
      const previous = Number(button.dataset.shelfStep) < 0;
      button.disabled = focus ? cards.length < 2 : previous ? track.scrollLeft < 2 : track.scrollLeft >= max - 2;
    }
    // A full desktop home shelf needs no inert arrows. Coverflow controls always select a book.
    region.querySelector('.shelf-controls').hidden = !focus && max < 2;
  }

  function select(index, { scroll = true } = {}) {
    active = focus ? (index + cards.length) % cards.length : shelfIndex(index, cards.length);
    markActive();
    if (scroll && flat()) {
      const card = cards[active];
      const left = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
      // scrollTo the track only: scrollIntoView can unexpectedly move the whole page.
      track.scrollTo({ left, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }

  function clearLift() {
    for (const card of cards) { card.classList.remove('is-lifted'); card.style.setProperty('--nudge', '0px'); }
  }
  function lift(index) {
    clearLift();
    if (focus || compact.matches || reduced.matches || !fine.matches) return;
    cards.forEach((card, i) => {
      card.classList.toggle('is-lifted', i === index);
      card.style.setProperty('--nudge', `${i === index ? 0 : Math.sign(i - index) * 16}px`);
    });
  }

  track.addEventListener('pointerover', event => {
    const card = event.target.closest('.shelf-item');
    if (card) lift(Number(card.dataset.bookIndex));
  }, options);
  track.addEventListener('pointerleave', clearLift, options);
  track.addEventListener('focusin', event => {
    const card = event.target.closest('.shelf-item');
    if (!card) return;
    const index = Number(card.dataset.bookIndex);
    if (focus) select(index); else { active = index; markActive(); lift(index); }
  }, options);
  track.addEventListener('focusout', event => { if (!track.contains(event.relatedTarget)) clearLift(); }, options);
  region.addEventListener('click', event => {
    const choose = event.target.closest('[data-select-book]');
    const step = event.target.closest('[data-shelf-step]');
    if (choose) select(Number(choose.dataset.selectBook));
    if (step) select(active + Number(step.dataset.shelfStep));
  }, options);
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : active + (event.key === 'ArrowRight' ? 1 : -1);
    select(next);
    cards[active].querySelector('.book-action').focus({ preventScroll: true });
  }, options);
  track.addEventListener('scroll', () => {
    if (frame || !flat()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const center = track.scrollLeft + track.clientWidth / 2;
      const nearest = cards.reduce((best, card, index) => Math.abs(card.offsetLeft + card.offsetWidth / 2 - center) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - center) ? index : best, 0);
      if (nearest !== active) { active = nearest; markActive(); }
      else updateControls();
    });
  }, { ...options, passive: true });

  function reflow() { clearLift(); select(active, { scroll: false }); if (focus && flat()) track.scrollLeft = cards[active].offsetLeft - (track.clientWidth - cards[active].offsetWidth) / 2; }
  window.addEventListener('resize', reflow, options);
  reduced.addEventListener('change', reflow, options);
  compact.addEventListener('change', reflow, options);
  fine.addEventListener('change', reflow, options);
  markActive();
  if (flat() && Number.isFinite(remembered?.scroll)) track.scrollLeft = remembered.scroll;
  return () => { controller.abort(); cancelAnimationFrame(frame); };
}
