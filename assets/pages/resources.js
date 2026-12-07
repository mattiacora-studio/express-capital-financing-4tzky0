/* Express Capital Financing · Resources, Legal and 404 pages. Loads after site.js.
   The blog and events indexes read assets/data/*.json; the rest filters what is on the page. Nothing is sent. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const norm = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’'“”"]/g, '').replace(/&/g, 'and').replace(/\s+/g, ' ').trim();
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

  /* ---- Data-driven indexes ------------------------------------------------
     The blog and events indexes read a JSON list (assets/data/blog.json, events.json), so they
     scale to every post and event without touching the page. If the file cannot be read
     (no JavaScript, or the page opened from file://), the cards already in the HTML stay. */
  const ROOT = (window.ECF && window.ECF.root) || '';
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const arrow = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'go'); svg.setAttribute('width', '14'); svg.setAttribute('height', '14'); svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-arrow');
    svg.appendChild(use);
    return svg;
  };
  // Opened straight from disk (file://), browsers block fetch. Each JSON file has a twin,
  // name.data.js, that sets window.ECF_DATA[name]; load that instead. Rebuild the twins
  // whenever a JSON file changes (see KIT.md).
  const loadScript = (src) => new Promise((resolve, reject) => {
    const key = src.split('/').pop();
    const have = () => window.ECF_DATA && window.ECF_DATA[key];
    if (have()) { resolve(have()); return; }
    const tag = document.createElement('script');
    tag.src = src.replace(/\.json$/, '.data.js');
    tag.onload = () => (have() ? resolve(have()) : reject(new Error('no data')));
    tag.onerror = reject;
    document.head.appendChild(tag);
  });
  const load = (src) => (window.fetch && location.protocol !== 'file:'
    ? fetch(src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => loadScript(src))
    : loadScript(src));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const day = (iso) => { const p = String(iso).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const setParams = (values) => {
    try {
      const url = new URL(window.location.href);
      Object.keys(values).forEach((key) => { if (values[key]) url.searchParams.set(key, values[key]); else url.searchParams.delete(key); });
      window.history.replaceState(null, '', url);
    } catch (e) { /* file:// */ }
  };

  /* ---- Blog index: search + topic chips + "show more", over blog.json ----- */
  function initBlog() {
    const root = $('[data-blog]');
    if (!root) return;
    const PAGE = Number(root.dataset.page) || 12;
    const list = $('[data-blog-list]', root);
    const chipBox = $('[data-blog-chips]', root);
    const status = $('[data-blog-status]', root);
    const empty = $('[data-blog-empty]', root);
    const emptyText = $('[data-blog-empty-text]', root);
    const more = $('[data-blog-more]', root);
    const input = $('[data-blog-search]', root);
    const clear = $('[data-blog-clear]', root);
    let posts = [];
    let cats = [];
    let topic = 'all';
    let shown = PAGE;

    // Without the JSON, the cards in the HTML are the list.
    const fromPage = () => {
      cats = $$('[data-filter]', chipBox).filter((c) => c.dataset.filter !== 'all').map((c) => ({ id: c.dataset.filter, label: c.firstChild.textContent.trim() }));
      posts = $$('[data-cat]', list).map((li) => {
        const img = $('img', li);
        return {
          title: $('.post__title', li).textContent, summary: $('.post__text', li).textContent, categories: li.dataset.cat.split(' '),
          link: $('a.card__link', li).getAttribute('href'), src: img && img.getAttribute('src'), imageAlt: img ? img.alt : '', imageW: img && img.width, imageH: img && img.height
        };
      });
    };
    const label = (id) => { const c = cats.find((cat) => cat.id === id); return c ? c.label : id; };
    const when = (post) => {
      const bits = [];
      if (post.date) { const d = day(post.date); bits.push(MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear()); }
      if (post.minutes) bits.push(post.minutes + ' min read');
      return bits.join(' · ');
    };
    const card = (post) => {
      const li = el('li');
      const article = el('article', 'post card card--link');
      const src = post.src || (post.image ? ROOT + post.image : '');
      if (src) {
        const media = el('div', 'post__media card__media');
        const img = el('img');
        img.src = src; img.alt = post.imageAlt || ''; img.loading = 'lazy';
        if (post.imageW) img.width = post.imageW;
        if (post.imageH) img.height = post.imageH;
        media.appendChild(img);
        article.appendChild(media);
      }
      const body = el('div', 'post__body');
      body.appendChild(el('p', 'post__cat', (post.categories || []).map(label).join(' · ')));
      body.appendChild(el('h3', 'post__title', post.title));
      if (post.summary) body.appendChild(el('p', 'post__text', post.summary));
      if (when(post)) body.appendChild(el('p', 'post__meta', when(post)));
      const link = el('a', 'card__link');
      link.href = post.link || ROOT + post.href;
      link.setAttribute('aria-label', 'Read: ' + post.title);
      link.appendChild(el('span', 'card__cue', 'Read the article'));
      link.appendChild(arrow());
      body.appendChild(link);
      article.appendChild(body);
      li.appendChild(article);
      return li;
    };
    const chip = (id, text, n) => {
      const b = el('button', 'chip', text);
      b.type = 'button';
      b.dataset.filter = id;
      b.setAttribute('aria-pressed', String(id === topic));
      b.appendChild(el('span', 'chip__n', String(n)));
      return b;
    };
    const matches = () => {
      const words = norm(input ? input.value : '').split(' ').filter(Boolean);
      return posts.filter((post) => {
        if (topic !== 'all' && (post.categories || []).indexOf(topic) < 0) return false;
        if (!words.length) return true;
        const hay = post.hay || (post.hay = norm(post.title + ' ' + (post.summary || '') + ' ' + (post.categories || []).map(label).join(' ')));
        return words.every((word) => hay.includes(word));
      });
    };
    const paintChips = () => {
      chipBox.textContent = '';
      chipBox.appendChild(chip('all', 'All', posts.length));
      cats.forEach((cat) => {
        const n = posts.filter((post) => (post.categories || []).indexOf(cat.id) >= 0).length;
        if (n) chipBox.appendChild(chip(cat.id, cat.label, n));   // a topic with nothing behind it is not offered
      });
    };
    const paint = (focusFrom) => {
      const hits = matches();
      const q = input ? input.value.trim() : '';
      const page = hits.slice(0, shown);
      list.textContent = '';
      page.forEach((post) => list.appendChild(card(post)));
      list.hidden = hits.length === 0;
      empty.hidden = hits.length > 0;
      if (emptyText) emptyText.textContent = q ? 'No articles match “' + q + '”' + (topic !== 'all' ? ' in ' + label(topic) : '') + '.' : 'No articles on this topic yet.';
      const left = hits.length - page.length;
      more.hidden = left <= 0;
      more.textContent = 'Show ' + Math.min(PAGE, left) + ' more';
      const what = plural(hits.length, 'article') + (topic !== 'all' ? ' on ' + label(topic) : '') + (q ? ' matching “' + q + '”' : '');
      status.textContent = hits.length === 0 ? 'No articles to show' : left > 0 ? 'Showing ' + page.length + ' of ' + what : 'Showing ' + (topic === 'all' && !q ? 'all ' : '') + what;
      if (clear) clear.hidden = !q;
      $$('[data-filter]', chipBox).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === topic)));
      if (focusFrom != null) {
        const next = list.children[focusFrom];
        if (next) $('a', next).focus();
      } else if (!reduced.matches) {
        list.classList.remove('is-swapping');
        void list.offsetWidth;
        list.classList.add('is-swapping');
      }
      setParams({ topic: topic === 'all' ? '' : topic, q });
    };
    const feature = (post) => {
      const box = $('[data-blog-feature]');
      if (!box || !post) return;
      const img = $('img', box);
      // Only swap when the JSON names a different photo: re-setting src restarts the download
      // of the page's largest image after the JSON arrives, which is what made this page slow.
      if (img && post.image && img.getAttribute('src') !== ROOT + post.image) {
        img.removeAttribute('srcset'); img.src = ROOT + post.image; img.alt = post.imageAlt || '';
      }
      $('.post__cat', box).textContent = (post.categories || []).map(label).join(' · ');
      $('.feature__title', box).textContent = post.title;
      $('.feature__text', box).textContent = post.summary || '';
      $('.feature__meta', box).textContent = when(post);
      $('a.card__link', box).href = ROOT + post.href;
    };
    const start = () => {
      let params;
      try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
      if (params && input && params.get('q')) input.value = params.get('q');
      const wanted = params && params.get('topic');
      if (wanted && cats.some((cat) => cat.id === wanted)) topic = wanted;
      paintChips();
      paint();
      chipBox.addEventListener('click', (event) => {
        const c = event.target.closest('[data-filter]');
        if (!c) return;
        topic = c.dataset.filter; shown = PAGE; paint();
      });
      if (input) {
        input.addEventListener('input', () => { shown = PAGE; paint(); });
        input.addEventListener('keydown', (event) => { if (event.key === 'Escape' && input.value) { input.value = ''; shown = PAGE; paint(); } });
      }
      if (clear) clear.addEventListener('click', () => { input.value = ''; shown = PAGE; paint(); input.focus(); });
      more.addEventListener('click', () => { const from = shown; shown += PAGE; paint(from); });
      root.addEventListener('click', (event) => {
        if (!event.target.closest('[data-blog-reset]')) return;
        topic = 'all'; shown = PAGE;
        if (input) input.value = '';
        paint();
        (input || chipBox.firstChild).focus();
      });
    };
    load(root.dataset.src).then((data) => {
      cats = data.categories || [];
      posts = (data.posts || []).slice();
      /* newest first; undated posts keep file order, after the dated ones */
      posts = posts.map((post, i) => [post, i]).sort((x, y) => String(y[0].date || '').localeCompare(String(x[0].date || '')) || x[1] - y[1]).map((pair) => pair[0]);
      feature(posts.find((post) => post.featured));
      start();
    }).catch(() => { fromPage(); start(); });
  }

  /* ---- Events index: upcoming first, then the archive by year, over events.json ---- */
  function initEventsIndex() {
    const root = $('[data-events]');
    if (!root) return;
    const upBox = $('[data-events-upcoming]', root);
    const pastBox = $('[data-events-past]', root);
    const pastNote = $('[data-events-count]', root);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const span = (ev, withYear) => {
      if (!ev.start) return '';
      const a = day(ev.start);
      const b = ev.end ? day(ev.end) : a;
      let text = MONTHS[a.getMonth()] + ' ' + a.getDate();
      if (b > a) text += a.getMonth() === b.getMonth() ? '–' + b.getDate() : ' – ' + MONTHS[b.getMonth()] + ' ' + b.getDate();
      return withYear ? text + ', ' + b.getFullYear() : text;
    };
    const ics = (ev) => {
      const stamp = (d) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      const a = day(ev.start);
      const b = ev.end ? day(ev.end) : a;
      const end = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1);
      const esc = (t) => String(t || '').replace(/([,;\\])/g, '\\$1');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Express Capital Financing//Events//EN', 'BEGIN:VEVENT',
        'UID:' + ev.slug + '@expresscapitalfinancing.com', 'DTSTAMP:' + stamp(today) + 'T000000Z', 'DTSTART;VALUE=DATE:' + stamp(a), 'DTEND;VALUE=DATE:' + stamp(end),
        'SUMMARY:' + esc(ev.title + ' (Express Capital Financing)'), 'LOCATION:' + esc(ev.venue), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
    };
    const row = (ev, withYear) => {
      const li = el('li', 'evrow');
      const date = el('span', 'evrow__date', ev.start ? span(ev, withYear) : 'Date not listed');
      const main = el('span', 'evrow__main');
      const name = el('span', 'evrow__name');
      if (ev.href) { const a = el('a', '', ev.title); a.href = ROOT + ev.href; name.appendChild(a); } else name.textContent = ev.title;
      main.appendChild(name);
      if (ev.venue) main.appendChild(el('span', 'evrow__place', ev.venue));
      li.appendChild(date); li.appendChild(main);
      if (ev.type) li.appendChild(el('span', 'tag evrow__tag', ev.type));
      return li;
    };
    const next = (ev) => {
      const a = day(ev.start);
      const article = el('article', 'evnext');
      const date = el('div', 'evnext__date');
      date.setAttribute('aria-hidden', 'true');
      date.appendChild(el('span', 'evnext__mon', MONTHS[a.getMonth()]));
      date.appendChild(el('span', 'evnext__day', String(a.getDate())));
      date.appendChild(el('span', 'evnext__yr', String(a.getFullYear())));
      const body = el('div', 'evnext__body');
      const kicker = el('p', 'evnext__kicker');
      kicker.appendChild(el('span', 'tag tag--green', 'Next up'));
      const days = Math.round((a - today) / 864e5);
      const away = days <= 0 ? 'on now' : days === 1 ? 'tomorrow' : 'in ' + days + ' days';
      const full = ev.end ? span(ev, true) : DAYS[a.getDay()] + ', ' + MONTHS_LONG[a.getMonth()] + ' ' + a.getDate() + ', ' + a.getFullYear();
      kicker.appendChild(el('span', 'evnext__when', full + ' · ' + away));
      body.appendChild(kicker);
      body.appendChild(el('h3', 'evnext__title', ev.title));
      if (ev.venue) body.appendChild(el('p', 'evnext__place', ev.venue));
      if (ev.summary) body.appendChild(el('p', 'evnext__text', ev.summary));
      const actions = el('div', 'evnext__actions');
      if (ev.href) { const d = el('a', 'btn btn--navy', 'Event details'); d.href = ROOT + ev.href; actions.appendChild(d); }
      const cal = el('a', 'btn btn--outline', 'Add to calendar');
      cal.href = ics(ev); cal.download = ev.slug + '.ics';
      actions.appendChild(cal);
      const meet = el('a', 'u', 'Arrange to meet us there');
      meet.href = ROOT + 'about/contact.html';
      actions.appendChild(meet);
      body.appendChild(actions);
      article.appendChild(date); article.appendChild(body);
      return article;
    };
    load(root.dataset.src).then((data) => {
      const all = data.events || [];
      const last = (ev) => day(ev.end || ev.start);
      const upcoming = all.filter((ev) => ev.start && last(ev) >= today).sort((x, y) => day(x.start) - day(y.start));
      const past = all.filter((ev) => !ev.start || last(ev) < today).sort((x, y) => (y.start ? day(y.start) : 0) - (x.start ? day(x.start) : 0));

      upBox.textContent = '';
      if (upcoming.length) {
        upBox.appendChild(next(upcoming[0]));
        if (upcoming.length > 1) {
          upBox.appendChild(el('h3', 'h4 evmore__title', 'Also coming up'));
          const ul = el('ul', 'evlist');
          upcoming.slice(1).forEach((ev) => ul.appendChild(row(ev, true)));
          upBox.appendChild(ul);
        }
      } else {
        const none = el('div', 'empty');
        none.appendChild(el('p', 'h4', 'No upcoming events are on the calendar right now.'));
        none.appendChild(el('p', 'muted', 'New dates appear here first. The archive below shows where ECF has been.'));
        upBox.appendChild(none);
      }

      const years = [];
      past.forEach((ev) => { const y = ev.start ? String(day(ev.start).getFullYear()) : 'earlier'; if (years.indexOf(y) < 0) years.push(y); });
      let year = years[0];
      if (pastNote) pastNote.textContent = plural(past.length, 'event') + ' from ECF’s calendar, by year. Conferences, expos, local investor meetings and webinars.';
      pastBox.textContent = '';
      const chips = el('div', 'chips evyears');
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Past events by year');
      const title = el('h3', 'h4 evpanel__title');
      const ul = el('ul', 'evlist');
      const status = el('p', 'sr-only');
      status.setAttribute('role', 'status');
      const inYear = (y) => past.filter((ev) => (ev.start ? String(day(ev.start).getFullYear()) : 'earlier') === y);
      const paint = (announce) => {
        const rows = inYear(year);
        $$('button', chips).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.year === year)));
        title.textContent = year === 'earlier' ? 'Earlier events' : year + ' events';
        ul.textContent = '';
        rows.forEach((ev) => ul.appendChild(row(ev, false)));
        if (announce) status.textContent = title.textContent + ': ' + plural(rows.length, 'event');
      };
      years.forEach((y) => {
        const b = el('button', 'chip', y === 'earlier' ? 'Earlier' : y);
        b.type = 'button';
        b.dataset.year = y;
        b.appendChild(el('span', 'chip__n', String(inYear(y).length)));
        chips.appendChild(b);
      });
      chips.addEventListener('click', (event) => { const b = event.target.closest('[data-year]'); if (b) { year = b.dataset.year; paint(true); } });
      pastBox.appendChild(chips); pastBox.appendChild(title); pastBox.appendChild(ul); pastBox.appendChild(status);
      paint(false);
    }).catch(() => { /* the events written into the page stay as they are */ });
  }

  /* ---- FAQ: search as you type ------------------------------------------- */
  function initFaq() {
    const input = $('[data-faq-search]');
    if (!input) return;
    const root = $('[data-faq-root]');
    const groups = $$('[data-faq-group]', root);
    const items = $$('[data-faq]', root).map((el) => ({ el, text: norm(el.textContent), wasOpen: false }));
    const status = $('[data-faq-status]');
    const empty = $('[data-faq-empty]', root);
    const clears = $$('[data-faq-clear]');
    const total = items.length;
    const idle = status.textContent;
    let searching = false;

    function run() {
      const words = norm(input.value).split(' ').filter(Boolean);
      const active = words.length > 0;
      if (active && !searching) items.forEach((item) => { item.wasOpen = item.el.open; });
      let shown = 0;
      items.forEach((item) => {
        const hit = !active || words.every((word) => item.text.includes(word));
        item.el.hidden = !hit;
        if (hit) shown += 1;
        if (active) item.el.open = hit && shown <= 3;      // the first few matches open, so the answer is one glance away
        else if (searching) item.el.open = item.wasOpen;
      });
      groups.forEach((group) => { group.hidden = !$$('[data-faq]', group).some((el) => !el.hidden); });
      searching = active;
      empty.hidden = shown > 0;
      clears[0].hidden = !active;
      status.textContent = !active ? idle : shown === 0 ? 'No questions match “' + input.value.trim() + '”' : plural(shown, 'question') + ' of ' + total + ' match “' + input.value.trim() + '”';
    }
    input.addEventListener('input', run);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && input.value) { input.value = ''; run(); }
      if (event.key === 'Enter') {
        const first = items.find((item) => !item.el.hidden);
        if (first && input.value.trim()) $('summary', first.el).focus();
      }
    });
    clears.forEach((btn) => btn.addEventListener('click', () => { input.value = ''; run(); input.focus(); }));

    // A link straight to a question's topic (faq.html#faq-rates) still works while a search is on.
    window.addEventListener('hashchange', () => {
      if (searching && document.getElementById(window.location.hash.slice(1))) { input.value = ''; run(); }
    });
  }

  /* ---- 404: filter the quick links ---------------------------------------- */
  function initQuick() {
    const input = $('[data-quick-search]');
    if (!input) return;
    const root = $('[data-quick-root]');
    const list = $('[data-quick-list]', root);
    const items = $$('[data-quick]', list);
    const status = $('[data-quick-status]', root);
    const empty = $('[data-quick-empty]', root);
    const idle = status.textContent;

    function run() {
      const words = norm(input.value).split(' ').filter(Boolean);
      let shown = 0;
      items.forEach((item) => {
        const hay = norm(item.dataset.quick + ' ' + item.textContent);
        const hit = words.every((word) => hay.includes(word));
        item.hidden = !hit;
        if (hit) shown += 1;
      });
      empty.hidden = shown > 0;
      list.hidden = shown === 0;
      status.textContent = !words.length ? idle : shown === 0 ? 'No matches' : (shown === 1 ? '1 match' : shown + ' matches');
    }
    input.addEventListener('input', run);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && input.value) { input.value = ''; run(); }
      if (event.key === 'Enter') {
        const first = items.find((item) => !item.hidden);
        if (first && input.value.trim()) $('a', first).focus();
      }
    });
  }

  /* ---- Contents lists: mark the section in view (post, legal) ------------- */
  function initSpy() {
    const nav = $('[data-spy]');
    const root = $('[data-spy-root]');
    if (!nav || !root || !('IntersectionObserver' in window)) return;
    const links = $$('a[href^="#"]', nav);
    const targets = links.map((link) => document.getElementById(link.getAttribute('href').slice(1))).filter(Boolean);
    if (!targets.length) return;
    const seen = new Set();
    const mark = () => {
      const current = targets.filter((t) => seen.has(t)).pop() || null;
      links.forEach((link) => {
        if (current && link.getAttribute('href') === '#' + current.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    // A heading counts as "reached" once it has passed the upper third of the screen.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) seen.add(entry.target);
        else seen.delete(entry.target);
      });
      mark();
    }, { rootMargin: '0px 0px -66% 0px' });
    targets.forEach((target) => io.observe(target));

    // The phone version of the list closes after a tap, so the section is not hidden behind it.
    $$('.toc-m, .legal__toc-m').forEach((box) => {
      box.addEventListener('click', (event) => { if (event.target.closest('a')) box.open = false; });
    });
  }

  /* ---- Blog post: reading progress (transform only) ----------------------- */
  function initReadbar() {
    const fill = $('[data-readbar]');
    const body = $('.post-body');
    if (!fill || !body || reduced.matches) return;
    let queued = false;
    const paint = () => {
      queued = false;
      const rect = body.getBoundingClientRect();
      const span = rect.height - window.innerHeight * 0.6;
      const done = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      fill.style.transform = 'scaleX(' + done.toFixed(4) + ')';
    };
    const ask = () => { if (!queued) { queued = true; window.requestAnimationFrame(paint); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    paint();
  }

  /* ---- Podcast: the Episodes section appears only when podcast.json lists episodes ---- */
  function initPodcast() {
    const root = $('[data-podcast]');
    if (!root) return;
    const list = $('[data-podcast-list]', root);
    load(root.dataset.src).then((data) => {
      const eps = (data.episodes || []).slice().sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')));
      if (!eps.length) return;
      eps.forEach((ep) => {
        const li = el('li', 'evrow');
        const d = ep.date ? day(ep.date) : null;
        li.appendChild(el('span', 'evrow__date', d ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : 'Date not listed'));
        const main = el('span', 'evrow__main');
        const name = el('span', 'evrow__name');
        const a = el('a', '', ep.title);
        a.href = /^https?:/.test(ep.href) ? ep.href : ROOT + ep.href;
        if (/^https?:/.test(ep.href)) { a.target = '_blank'; a.rel = 'noopener'; }
        name.appendChild(a);
        main.appendChild(name);
        main.appendChild(el('span', 'evrow__place', [ep.show, ep.guest ? 'with ' + ep.guest : ''].filter(Boolean).join(' · ')));
        li.appendChild(main);
        list.appendChild(li);
      });
      root.hidden = false;
    }).catch(() => {});
  }

  /* ---- Article share row: real links, built from the page's own address ---- */
  function initShare() {
    const row = $('[data-share]');
    if (!row) return;
    const url = window.location.href.split('#')[0].split('?')[0];
    const title = (document.querySelector('h1') || {}).textContent || document.title;
    $$('[data-share-to]', row).forEach((link) => {
      const to = link.dataset.shareTo;
      if (to === 'email') link.href = 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(url);
      if (to === 'linkedin') link.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
      if (to === 'x') link.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(title) + '&url=' + encodeURIComponent(url);
    });
    const copy = $('[data-share-copy]', row);
    if (copy) copy.addEventListener('click', () => {
      const done = () => window.ECF && window.ECF.toast('Link copied');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => window.prompt('Copy this link', url));
      else window.prompt('Copy this link', url);
    });
  }

  [initBlog, initEventsIndex, initFaq, initQuick, initSpy, initReadbar, initShare, initPodcast].forEach((start) => {
    try { start(); } catch (error) { if (window.console) console.warn('ECF resources:', start.name, error); }
  });
})();
