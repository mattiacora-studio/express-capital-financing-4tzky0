/* Closed deals and Where we lend: page behavior. Loads after site.js (uses window.ECF when present).
   1. Closed-deals explorer: program, state, loan-amount filters and sort; the grid re-sorts with FLIP.
   2. Where we lend: the state map drives a detail panel. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 639.98px)');
  const kit = window.ECF || {};
  const usd = kit.usd || ((n) => '$' + Math.round(n).toLocaleString('en-US'));
  const whole = (n) => String(Math.round(n));
  const roll = (el, to, format) => {
    if (kit.roll) kit.roll(el, to, format); else el.textContent = format(to);
  };

  /* Motion tokens come from site.css, so the two never drift apart. */
  const css = getComputedStyle(document.documentElement);
  const ms = (name, fallback) => parseFloat(css.getPropertyValue(name)) || fallback;
  const str = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  const T_UI = ms('--t-ui', 240);
  const T_PANEL = ms('--t-panel', 320);
  const EASE = str('--ease', 'cubic-bezier(0.2, 0, 0, 1)');
  const EASE_ENTER = str('--ease-enter', 'cubic-bezier(0.05, 0.7, 0.1, 1)');

  const params = () => { try { return new URLSearchParams(window.location.search); } catch (e) { return new URLSearchParams(''); } };
  const setParams = (pairs) => {
    try {
      const query = Object.keys(pairs).filter((key) => pairs[key]).map((key) => key + '=' + encodeURIComponent(pairs[key])).join('&');
      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
    } catch (e) { /* file:// in some browsers: the address simply stays as it is */ }
  };

  /* ---- 1. Closed-deals explorer ----------------------------------------- */
  const AMOUNTS = {
    all: { test: () => true, label: '' },
    'under-150k': { test: (n) => n < 150000, label: 'under $150K' },
    '150k-500k': { test: (n) => n >= 150000 && n <= 500000, label: '$150K–$500K' },
    'over-500k': { test: (n) => n > 500000, label: 'over $500K' }
  };
  const PROGRAMS = { all: '', 'fix-and-flip': 'Fix & Flip', dscr: 'DSCR', 'ground-up': 'Ground-Up', bridge: 'Bridge', commercial: 'Commercial' };
  const SOON = ['ground-up', 'bridge', 'commercial'];

  function initExplorer() {
    const grid = $('[data-xp-grid]');
    if (!grid) return;
    const deals = $$(':scope > li', grid).map((li) => ({
      li, st: li.dataset.st, loan: Number(li.dataset.loan), prog: li.dataset.prog, date: li.dataset.date
    }));
    const stateName = {};
    const stateSelect = $('#xp-state');
    $$('option', stateSelect).forEach((option) => { stateName[option.value] = option.textContent.replace(/\s*\(\d+\)$/, ''); });
    const sortSelect = $('#xp-sort');
    const stateButtons = $$('[data-xp-state]');
    const map = $('[data-xp-map]');
    const titleEl = $('[data-xp-title]');
    const countEl = $('[data-xp-n]');
    const wordEl = $('[data-xp-word]');
    const sumEl = $('[data-xp-sum]');
    const status = $('[data-xp-status]');
    const empty = $('[data-xp-empty]');
    const emptyTitle = $('[data-xp-empty-title]');
    const emptyText = $('[data-xp-empty-text]');
    const clearButtons = $$('[data-xp-clear]');
    const radios = (name) => $$('input[name="' + name + '"]');
    const checked = (name) => (radios(name).find((input) => input.checked) || { value: 'all' }).value;
    const check = (name, value) => { const input = radios(name).find((item) => item.value === value); if (input) input.checked = true; return Boolean(input); };

    // Filter chips count the published deals; a chip that would match none is hidden.
    const tally = { 'xp-program': (value, deal) => value === 'all' || deal.prog === value, 'xp-amount': (value, deal) => AMOUNTS[value].test(deal.loan) };
    Object.keys(tally).forEach((name) => {
      radios(name).forEach((input) => {
        const n = deals.filter((deal) => tally[name](input.value, deal)).length;
        const chip = input.closest('.fchip');
        const num = chip && $('.fchip__n', chip);
        const sr = chip && $('.fchip__face > .sr-only', chip);
        if (num) num.textContent = n;
        if (sr) sr.textContent = ', ' + n + (n === 1 ? ' deal' : ' deals');
        if (chip && n === 0 && !input.checked) chip.hidden = true;
      });
    });

    const state = { program: 'all', st: 'all', amount: 'all', sort: 'newest' };
    const sorters = {
      newest: (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.loan - a.loan),
      largest: (a, b) => b.loan - a.loan
    };
    const sumOf = (list) => list.reduce((total, deal) => total + deal.loan, 0);

    const describe = () => {
      const parts = [];
      if (state.program !== 'all') parts.push(PROGRAMS[state.program]);
      if (state.amount !== 'all') parts.push(AMOUNTS[state.amount].label);
      let text = parts.join(', ');
      if (state.st !== 'all') text += (text ? ' in ' : 'Closed in ') + stateName[state.st];
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'All closed deals';
    };

    function render(animate) {
      const first = new Map();
      const canMove = animate && !reducedMotion.matches && typeof grid.animate === 'function';
      if (canMove) {
        deals.forEach((deal) => { if (!deal.li.hidden) first.set(deal, deal.li.getBoundingClientRect()); });
        deals.forEach((deal) => deal.li.getAnimations().forEach((animation) => animation.cancel()));
      }

      const shown = deals
        .filter((deal) => (state.program === 'all' || deal.prog === state.program) &&
          (state.st === 'all' || deal.st === state.st) && AMOUNTS[state.amount].test(deal.loan))
        .sort(sorters[state.sort]);
      deals.forEach((deal) => { deal.li.hidden = !shown.includes(deal); });
      shown.forEach((deal) => grid.appendChild(deal.li));

      // FLIP: each card that stays slides from where it was; new cards fade up.
      if (canMove) {
        let entering = 0;
        shown.forEach((deal) => {
          const from = first.get(deal);
          const to = deal.li.getBoundingClientRect();
          if (from) {
            const dx = from.left - to.left;
            const dy = from.top - to.top;
            if (dx || dy) {
              deal.li.animate(
                [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }],
                { duration: T_PANEL, easing: EASE }
              );
            }
          } else {
            deal.li.animate(
              [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
              { duration: T_UI, delay: Math.min(entering, 5) * 40, easing: EASE_ENTER, fill: 'backwards' }
            );
            entering += 1;
          }
        });
      }

      const filtered = state.program !== 'all' || state.st !== 'all' || state.amount !== 'all';
      const none = shown.length === 0;
      grid.hidden = none;
      empty.hidden = !none;
      if (none) {
        const soon = SOON.includes(state.program);
        emptyTitle.textContent = soon ? PROGRAMS[state.program] + ' stories are coming soon' : 'No published deal matches these filters';
        emptyText.textContent = soon
          ? 'Talk to a loan officer about recent closings. The 11 published case studies are Fix & Flip and DSCR loans.'
          : 'The 11 published case studies cover 9 states. Try another state or a wider loan amount, or talk to a loan officer about recent closings.';
      }
      titleEl.textContent = describe();
      roll(countEl, shown.length, whole);
      wordEl.textContent = shown.length === 1 ? 'deal' : 'deals';
      roll(sumEl, sumOf(shown), usd);
      clearButtons.forEach((button) => { if (!button.closest('[data-xp-empty]')) button.hidden = !filtered; });
      stateButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.xpState === state.st)));
      stateSelect.value = state.st;
      sortSelect.value = state.sort;

      if (animate) {
        status.textContent = none
          ? 'No deals match. ' + emptyTitle.textContent + '.'
          : 'Showing ' + shown.length + ' of ' + deals.length + ' closed deals, ' + usd(sumOf(shown)) + ' in loans. ' +
            (filtered ? describe() + '. ' : '') + 'Sorted by ' + (state.sort === 'newest' ? 'newest' : 'largest loan') + '.';
        setParams({
          program: state.program === 'all' ? '' : state.program,
          state: state.st === 'all' ? '' : state.st,
          amount: state.amount === 'all' ? '' : state.amount,
          sort: state.sort === 'newest' ? '' : state.sort
        });
      }
    }

    ['xp-program', 'xp-amount'].forEach((name) => {
      radios(name).forEach((input) => input.addEventListener('change', () => {
        state.program = checked('xp-program');
        state.amount = checked('xp-amount');
        render(true);
      }));
    });
    stateSelect.addEventListener('change', () => { state.st = stateSelect.value; render(true); });
    sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; render(true); });
    stateButtons.forEach((button) => button.addEventListener('click', () => {
      state.st = state.st === button.dataset.xpState ? 'all' : button.dataset.xpState;
      render(true);
    }));
    clearButtons.forEach((button) => button.addEventListener('click', () => {
      state.program = 'all'; state.st = 'all'; state.amount = 'all';
      check('xp-program', 'all');
      check('xp-amount', 'all');
      render(true);
      // The button that was pressed is hidden now: hand focus to the first filter.
      const firstFilter = radios('xp-program')[0];
      if (firstFilter) firstFilter.focus();
    }));

    // Under 640px the tiles are too small to tap: the state chips and the State menu take over.
    if (map) {
      const syncMap = () => { map.inert = small.matches; };
      small.addEventListener('change', syncMap);
      syncMap();
    }

    // Links such as closed-deals/index.html?state=NY open already filtered.
    const query = params();
    const wanted = { program: query.get('program'), st: (query.get('state') || '').toUpperCase(), amount: query.get('amount'), sort: query.get('sort') };
    if (wanted.program && check('xp-program', wanted.program)) state.program = wanted.program;
    if (wanted.amount && check('xp-amount', wanted.amount)) state.amount = wanted.amount;
    if (wanted.st && stateName[wanted.st]) state.st = wanted.st;
    if (wanted.sort && sorters[wanted.sort]) state.sort = wanted.sort;
    // A link to an empty filter still shows its chip, so it can be switched off.
    $$('.fchip[hidden] input:checked').forEach((input) => { input.closest('.fchip').hidden = false; });
    render(false);
  }

  /* ---- 2. Where we lend: map and panel ------------------------------------ */
  function initLendMap() {
    const map = $('[data-lend-map]');
    const panel = $('[data-lend-panel]');
    const dataEl = $('#lend-data');
    if (!map || !panel || !dataEl) return;
    let data;
    try { data = JSON.parse(dataEl.textContent); } catch (e) { return; }
    const tiles = $$('[data-lend-state]', map);
    const select = $('#lend-select');
    const status = $('[data-lend-status]');
    const intro = $('[data-lend-intro]', panel);
    const body = $('[data-lend-body]', panel);
    const applyHref = (kit.applyUrl ? kit.applyUrl() : '../apply/index.html');
    let selected = '';

    const el = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const icon = (id, size) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#' + id);
      svg.appendChild(use);
      return svg;
    };

    function build(code) {
      const info = data.states[code];
      const frag = document.createDocumentFragment();
      frag.appendChild(el('p', 'lpanel__eyebrow', 'Selected state'));
      frag.appendChild(el('h3', 'lpanel__name', info.name));
      const lends = el('p', 'lpanel__status');
      lends.appendChild(icon('i-check', 16));
      lends.appendChild(document.createTextNode('ECF lends in ' + info.name));
      frag.appendChild(lends);
      frag.appendChild(el('p', 'lpanel__text', 'State rules vary by program. Your loan officer confirms which programs fit a deal in ' + info.name + '.'));
      if (info.note) frag.appendChild(el('p', 'lpanel__text lpanel__note', info.note));
      if (info.office) frag.appendChild(el('p', 'lpanel__text', info.office));

      if (info.deals.length) {
        frag.appendChild(el('h4', 'lpanel__sub', info.deals.length === 1 ? '1 published closed deal' : info.deals.length + ' published closed deals'));
        const list = el('ul', 'lpanel__deals');
        info.deals.forEach((deal) => {
          const item = el('li');
          const link = el('a');
          link.href = deal.href;
          link.appendChild(el('span', '', deal.city));
          link.appendChild(el('span', '', deal.amount + ' · ' + deal.program));
          item.appendChild(link);
          list.appendChild(item);
        });
        frag.appendChild(list);
      } else {
        frag.appendChild(el('p', 'lpanel__text', 'No case study from ' + info.name + ' is published yet. Your loan officer can talk you through recent closings.'));
      }

      const actions = el('div', 'lpanel__actions');
      const apply = el('a', 'btn btn--primary btn--sm', 'Get my terms');
      apply.href = applyHref;
      apply.setAttribute('data-apply', '');
      actions.appendChild(apply);
      if (info.page) {
        const page = el('a', 'u u--light', 'DSCR loans in ' + info.name);
        page.href = info.page;
        actions.appendChild(page);
      }
      frag.appendChild(actions);
      return frag;
    }

    function choose(code, fromUser) {
      selected = data.states[code] ? code : '';
      tiles.forEach((tile) => tile.setAttribute('aria-pressed', String(tile.dataset.lendState === selected)));
      if (select) select.value = selected;
      intro.hidden = Boolean(selected);
      body.hidden = !selected;
      body.textContent = '';
      if (selected) {
        body.appendChild(build(selected));
        if (fromUser && !reducedMotion.matches && body.animate) {
          body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: T_UI, easing: EASE_ENTER });
        }
      }
      if (fromUser) {
        const info = data.states[selected];
        status.textContent = info
          ? info.name + ': ECF lends here. ' + (info.deals.length ? info.deals.length + (info.deals.length === 1 ? ' published closed deal.' : ' published closed deals.') : 'No published case study yet.')
          : 'No state selected.';
        setParams({ state: selected });
      }
    }

    tiles.forEach((tile) => tile.addEventListener('click', () => choose(tile.dataset.lendState === selected ? '' : tile.dataset.lendState, true)));
    if (select) select.addEventListener('change', () => choose(select.value, true));

    // One tab stop for the whole map; the arrow keys walk the tiles by row and column.
    const at = (tile) => ({ r: Number(tile.dataset.r), c: Number(tile.dataset.c) });
    const setStop = (tile) => tiles.forEach((item) => { item.tabIndex = item === tile ? 0 : -1; });
    setStop(tiles.find((tile) => tile.dataset.lendState === 'NY') || tiles[0]);
    map.addEventListener('focusin', (event) => { const tile = event.target.closest('[data-lend-state]'); if (tile) setStop(tile); });
    map.addEventListener('keydown', (event) => {
      const tile = event.target.closest('[data-lend-state]');
      const step = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[event.key];
      if (!tile || (!step && event.key !== 'Home' && event.key !== 'End')) return;
      event.preventDefault();
      let next = null;
      if (event.key === 'Home') next = tiles[0];
      else if (event.key === 'End') next = tiles[tiles.length - 1];
      else {
        // Nearest tile in that direction: straight ahead first, then the closest one off-axis.
        const here = at(tile);
        let best = Infinity;
        tiles.forEach((other) => {
          if (other === tile) return;
          const pos = at(other);
          const along = (pos.r - here.r) * step[0] + (pos.c - here.c) * step[1];
          const across = Math.abs((pos.r - here.r) * step[1]) + Math.abs((pos.c - here.c) * step[0]);
          if (along <= 0) return;
          const cost = along + across * 3;
          if (cost < best) { best = cost; next = other; }
        });
      }
      if (next) { setStop(next); next.focus(); }
    });

    // Under 640px the tiles are too small to tap: the State menu and the list below take over.
    const syncMap = () => { map.inert = small.matches; };
    small.addEventListener('change', syncMap);
    syncMap();

    const wanted = (params().get('state') || '').toUpperCase();
    choose(data.states[wanted] ? wanted : '', false);
  }

  function start() {
    [initExplorer, initLendMap].forEach((fn) => {
      try { fn(); } catch (error) { if (window.console) console.warn('ECF deals:', fn.name, error); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
