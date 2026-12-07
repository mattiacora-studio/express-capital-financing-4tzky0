/* The studio name: set it here once. It fills every "Concept by" label and the diagonal watermark. */
var STUDIO_NAME = 'Mattia';
(function () {
  function apply() {
    document.querySelectorAll('[data-studio-name]').forEach(function (el) { el.textContent = STUDIO_NAME; });
    if (document.querySelector('.studio-mark')) return;
    var text = ('Concept by ' + STUDIO_NAME).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260"><text x="210" y="130" text-anchor="middle" ' +
      'transform="rotate(-28 210 130)" font-family="Hanken Grotesk, Arial, sans-serif" font-size="22" font-weight="600" ' +
      'letter-spacing="2" fill="#1F3242" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="0.8">' + text + '</text></svg>';
    var mark = document.createElement('div');
    mark.className = 'studio-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.style.backgroundImage = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
    document.body.appendChild(mark);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, { once: true }); else apply();
})();
/* ECF cube loader. ECFLoader.cube(size) returns cube markup; ECFLoader.intro() plays the
   first-visit intro once per browser session and never holds the page longer than ~1.6s. */
(function () {
  function faces() {
    var tiles = '<i></i><i></i><i></i><i></i>';
    return '' +
      '<div class="ecf-cube__face ecf-cube__face--front ecf-cube__face--green">' + tiles + '</div>' +
      '<div class="ecf-cube__face ecf-cube__face--right ecf-cube__face--gold">' + tiles + '</div>' +
      '<div class="ecf-cube__face ecf-cube__face--back ecf-cube__face--green">' + tiles + '</div>' +
      '<div class="ecf-cube__face ecf-cube__face--left ecf-cube__face--gold">' + tiles + '</div>' +
      '<div class="ecf-cube__face ecf-cube__face--top"><b><span>$</span></b></div>' +
      '<div class="ecf-cube__face ecf-cube__face--bottom ecf-cube__face--green">' + tiles + '</div>';
  }
  function cube(size, label) {
    return '<span class="ecf-spin ecf-spin--' + (size || 'md') + '" role="status" aria-label="' + (label || 'Loading') + '">' +
      '<span class="ecf-cube" aria-hidden="true">' + faces() + '</span></span>';
  }
  function intro(opts) {
    opts = opts || {};
    var key = 'ecf-intro-seen';
    if (!opts.force) { try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) {} }
    var el = document.createElement('div');
    el.className = 'ecf-intro' + (opts.navy ? ' ecf-intro--navy' : '');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="ecf-intro__lockup"><div class="ecf-cube">' + faces() +
      '</div><div class="ecf-intro__word"><span></span></div></div>';
    document.body.appendChild(el);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hold = reduce ? 300 : 2900;
    var start = performance.now();
    function finish() {
      var wait = Math.max(0, hold - (performance.now() - start));
      setTimeout(function () {
        el.classList.add('is-done');
        setTimeout(function () { el.remove(); }, 500);
      }, wait);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', finish, { once: true });
    else finish();
  }
  window.ECFLoader = { cube: cube, intro: intro };
})();

/* Express Capital Financing · site kit
   Vanilla JS, no dependencies. Nothing here sends data anywhere.
   Every part starts only if its markup is on the page, so one file serves every page.
   Public helpers are on window.ECF (see KIT.md). */
(() => {
  'use strict';

  // Site root, worked out from this file's own address, so links built here work from any folder and from file://.
  const SCRIPT = document.currentScript;
  const ROOT = SCRIPT && SCRIPT.src ? SCRIPT.src.replace(/assets\/site\.js.*$/, '') : '';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const SOON = 'Concept: this part is not built yet.';
  const APPLY = ROOT + 'apply/index.html';
  const T_HOVER = 150;
  const T_UI = 240;
  const STAGGER = 60;
  const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
  const EASE_ENTER = 'cubic-bezier(0.05, 0.7, 0.1, 1)';

  const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');

  /* Runs onFrame(progress 0..1) on requestAnimationFrame; returns a cancel function. */
  function tween(duration, onFrame, onDone) {
    let raf = 0;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      onFrame(t);
      if (t < 1) raf = requestAnimationFrame(step);
      else if (onDone) onDone();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }

  /* Rolls a figure from whatever it shows now to a new value. Tabular digits keep the width steady. */
  const rolls = new WeakMap();
  function roll(el, to, format, duration = T_UI) {
    const state = rolls.get(el) || { shown: to, cancel: null };
    rolls.set(el, state);
    if (state.cancel) state.cancel();
    const from = state.shown;
    if (reducedMotion.matches || from === to) {
      state.shown = to;
      el.textContent = format(to);
      return;
    }
    state.cancel = tween(duration, (t) => {
      state.shown = t === 1 ? to : from + (to - from) * easeOutQuart(t);
      el.textContent = format(state.shown);
    });
  }
  const primeRoll = (el, value) => rolls.set(el, { shown: value, cancel: null });

  function swapText(el, text) {
    if ((el.dataset.value || el.textContent) === text) return;
    el.dataset.value = text;
    if (reducedMotion.matches) { el.textContent = text; return; }
    el.classList.add('is-out');
    setTimeout(() => {
      el.textContent = el.dataset.value;
      el.classList.remove('is-out');
    }, T_HOVER);
  }

  /* ---- Apply links: program and amount ride along as query params -------- */
  function applyUrl(program, amount) {
    const params = [];
    if (program) params.push('program=' + encodeURIComponent(program));
    if (amount > 0) params.push('amount=' + Math.round(amount));
    return APPLY + (params.length ? '?' + params.join('&') : '');
  }

  /* "Get my terms" shows the small cube for a moment, then goes to the apply page. */
  function initApply() {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[data-apply]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!window.ECFLoader || link.dataset.busy) return;
      event.preventDefault();
      link.dataset.busy = '1';
      link.style.minWidth = link.offsetWidth + 'px';
      link.classList.add('btn-busy');
      link.insertAdjacentHTML('afterbegin', window.ECFLoader.cube('sm', 'Loading your terms'));
      setTimeout(() => { window.location.href = link.href; }, 600);
    });
    // Coming back with the back button restores a clean button.
    window.addEventListener('pageshow', () => {
      $$('a[data-busy]').forEach((link) => {
        delete link.dataset.busy;
        link.classList.remove('btn-busy');
        link.style.minWidth = '';
        const cube = $('.ecf-spin', link);
        if (cube) cube.remove();
      });
    });
  }

  /* ---- Hero terms card --------------------------------------------------- */
  const TERMS = {
    'fix-and-flip': { line: 'Fix & Flip from 9.99% · up to 90% of purchase, 100% of rehab · close in 5–7 days', min: 75e3, max: 5e6, hint: 'Fix & Flip loans run $75K–$5M.' },
    'dscr-rental': { line: 'DSCR Rental from 6.25% · up to 85% of purchase · no W-2s or tax returns', min: 50e3, max: 3e6, hint: 'DSCR Rental loans run $50K–$3M.' },
    'full-doc': { line: 'Full-Doc from 7.50% · Lite-Doc from 8.00% · Bridge from 10.50% · $100K–$75M', min: 100e3, max: 75e6, hint: 'Commercial loans run $100K–$75M.' }
  };

  function initTerms() {
    const card = $('#terms-card');
    if (!card) return;
    const amount = $('#terms-amount');
    const line = $('#terms-line');
    const hint = $('#terms-hint');
    const go = $('#terms-go');
    const program = () => $('input[name="terms-program"]:checked', card).value;
    const value = () => Number(amount.value.replace(/[^0-9]/g, '')) || 0;

    const sync = () => {
      const terms = TERMS[program()];
      const n = value();
      line.textContent = terms.line;
      const off = n > 0 && (n < terms.min || n > terms.max);
      hint.hidden = !off;
      hint.textContent = off ? terms.hint + ' You can still ask: a loan officer will look at it.' : '';
      // Commercial covers Bridge, Lite-Doc and Full-Doc; only Full-Doc goes above $10M, so smaller amounts let the apply page ask.
      const slug = program() === 'full-doc' && n <= 10e6 ? '' : program();
      go.href = applyUrl(slug, n);
    };
    amount.addEventListener('input', () => {
      // Live thousands separators; the caret stays the same number of digits from the end.
      const fromEnd = amount.value.length - amount.selectionStart;
      const n = value();
      amount.value = n ? n.toLocaleString('en-US') : '';
      const caret = Math.max(0, amount.value.length - fromEnd);
      amount.setSelectionRange(caret, caret);
      sync();
    });
    amount.addEventListener('keydown', (event) => { if (event.key === 'Enter') go.click(); });
    card.addEventListener('change', sync);
    sync();
  }

  /* ---- First-visit intro: the cube, once per session, never with reduced motion ---- */
  function initIntro() {
    if (!root.classList.contains('intro')) return;
    if (window.ECFLoader && !reducedMotion.matches) {
      window.ECFLoader.intro();
      // Cap the overlay: the cube turns for ~2s, the wordmark lands at ~2.4s, it lifts at 2.9s.
      const overlay = $('.ecf-intro');
      if (overlay) setTimeout(() => overlay.classList.add('is-done'), 2900);
    }
    root.classList.remove('intro');
  }

  /* ---- Toast ------------------------------------------------------------ */
  let toastTimer = 0;
  function showToast(message) {
    let toast = $('#toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.id = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
      void toast.offsetWidth;
    }
    toast.textContent = message;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 3400);
  }

  function initSoonLinks() {
    document.addEventListener('click', (event) => {
      const custom = event.target.closest('[data-toast]');
      if (custom) showToast(custom.dataset.toast);
      else if (event.target.closest('[data-soon]')) showToast(SOON);
    });
  }

  /* ---- Hero load choreography ------------------------------------------- */
  function initLoad() {
    const start = () => root.classList.add('is-loaded');
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 300))]).then(() => requestAnimationFrame(start));
  }

  /* ---- Count-ups -------------------------------------------------------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const finalText = el.dataset.final || el.textContent;
    if (reducedMotion.matches) { el.textContent = finalText; return; }

    const factor = Math.pow(10, decimals);
    const format = (value) => value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    el.textContent = finalText;
    el.style.width = el.offsetWidth + 'px'; // hold the final width so nothing around it moves
    tween(900, (t) => {
      const value = Math.floor(target * easeOutQuad(t) * factor) / factor;
      el.textContent = t < 1 ? prefix + format(value) + suffix : finalText;
    }, () => { el.style.width = ''; });
  }

  function initCountUps() {
    const items = $$('[data-count]');
    if (!items.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        countUp(entry.target);
      });
    }, { threshold: 0.6 });
    items.forEach((el) => io.observe(el));
  }

  /* ---- Scroll reveals --------------------------------------------------- */
  function settle(el) {
    el.removeAttribute('data-reveal');
    el.classList.remove('is-in');
    el.style.removeProperty('--i');
  }

  function reveal(el) {
    el.classList.add('is-in');
    if (el.dataset.reveal === 'rule') return;
    // Once the entrance has played, hand the element back to its own hover transitions.
    const done = (event) => {
      if (event.target !== el || event.propertyName !== 'opacity') return;
      el.removeEventListener('transitionend', done);
      settle(el);
    };
    el.addEventListener('transitionend', done);
  }

  function initReveals() {
    const groups = $$('[data-reveal-group]');
    const grouped = new Set();
    groups.forEach((group) => {
      $$('[data-reveal]', group).forEach((el, i) => {
        el.style.setProperty('--i', i);
        grouped.add(el);
      });
    });
    const singles = $$('[data-reveal]').filter((el) => !grouped.has(el));

    if (!('IntersectionObserver' in window)) {
      $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        if (entry.target.hasAttribute('data-reveal-group')) $$('[data-reveal]', entry.target).forEach(reveal);
        else reveal(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    groups.concat(singles).forEach((el) => io.observe(el));
  }

  /* ---- Header: condense on scroll, Loans panel -------------------------- */
  function initHeader() {
    const header = $('#header');
    const topbar = $('#topbar');
    if (!header || !topbar || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-condensed', !entry.isIntersecting);
    }).observe(topbar);
  }

  /* Dropdown menus: a button with data-menu and aria-controls opens its panel. One open at a time. */
  function initMenus() {
    const toggles = $$('[data-menu]');
    if (!toggles.length) return;
    const panelOf = (toggle) => document.getElementById(toggle.getAttribute('aria-controls'));
    const isOpen = (toggle) => toggle.getAttribute('aria-expanded') === 'true';
    const setOpen = (toggle, open) => {
      toggle.setAttribute('aria-expanded', String(open));
      panelOf(toggle).classList.toggle('is-open', open);
    };
    const closeAll = (except) => toggles.forEach((toggle) => { if (toggle !== except && isOpen(toggle)) setOpen(toggle, false); });

    toggles.forEach((toggle) => {
      const panel = panelOf(toggle);
      if (!panel) return;
      const inline = toggle.parentElement.contains(panel);
      const scope = inline ? toggle.parentElement : panel;
      toggle.addEventListener('click', () => { closeAll(toggle); setOpen(toggle, !isOpen(toggle)); });
      panel.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(toggle, false); });
      if (!inline) {
        // A panel that sits after the nav in the DOM: route Tab from the button straight into it, and back.
        toggle.addEventListener('keydown', (event) => {
          if (event.key === 'Tab' && !event.shiftKey && isOpen(toggle)) { event.preventDefault(); $('a', panel).focus(); }
        });
        panel.addEventListener('keydown', (event) => {
          if (event.key === 'Tab' && event.shiftKey && document.activeElement === $('a', panel)) { event.preventDefault(); toggle.focus(); }
        });
      }
      scope.addEventListener('focusout', (event) => {
        if (isOpen(toggle) && event.relatedTarget && !scope.contains(event.relatedTarget) && event.relatedTarget !== toggle) setOpen(toggle, false);
      });
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('[data-menu], .menu, .loans')) closeAll();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const open = toggles.find(isOpen);
      if (open) { setOpen(open, false); open.focus(); }
    });
  }

  /* Marks the link to the page you are on, in the header, the menu and the footer. */
  function initCurrent() {
    const here = window.location.href.split('#')[0].replace(/index\.html$/, '');
    $$('.nav a, .menu a, .loans a, .mnav__list a, .footer__cols a').forEach((link) => {
      if (link.protocol === window.location.protocol && link.href.split('#')[0].replace(/index\.html$/, '') === here && !link.hash) {
        link.setAttribute('aria-current', 'page');
      }
    });
    const current = $('.mnav__sub a[aria-current="page"]');
    if (current) current.closest('details').open = true;
  }

  /* ---- Mobile navigation: focus trap, Esc, focus return ----------------- */
  function trapFocus(container, event) {
    if (event.key !== 'Tab') return;
    const items = $$(FOCUSABLE, container).filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  function initMobileNav() {
    const nav = $('#mobile-nav');
    const openBtn = $('#menu-toggle');
    const closeBtn = $('#menu-close');
    if (!nav || !openBtn || !closeBtn) return;
    const desktop = window.matchMedia('(min-width: 1100px)');
    const isOpen = () => nav.classList.contains('is-open');

    const close = (returnFocus = true) => {
      if (!isOpen()) return;
      nav.classList.remove('is-open');
      root.classList.remove('has-overlay');
      openBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) openBtn.focus();
    };
    const open = () => {
      nav.classList.add('is-open');
      root.classList.add('has-overlay');
      openBtn.setAttribute('aria-expanded', 'true');
      closeBtn.focus();
    };

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', () => close());
    nav.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.stopPropagation(); close(); }
      else trapFocus(nav, event);
    });
    // In-page links close the panel and let the browser scroll to the target.
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a[href^="#"]')) close(false);
    });
    desktop.addEventListener('change', (event) => { if (event.matches) close(false); });
  }

  /* ---- Help me choose: three questions mark the matching program card ---- */
  const MATCH_TAB = { flip: 'tab-flip', ground: 'tab-flip', dscr: 'tab-rent', portfolio: 'tab-rent', bridge: 'tab-commercial', lite: 'tab-commercial', full: 'tab-commercial' };

  function recommend({ strategy, property, experience }) {
    const small = !property || property === 'small';
    const key = {
      flip: small ? 'flip' : 'bridge',
      build: 'ground',
      // Five or more deals usually means several rentals: one loan for all of them.
      rent: small ? (experience === 'many' ? 'portfolio' : 'dscr') : 'lite',
      bridge: 'bridge',
      commercial: property === 'commercial' ? 'full' : 'lite'
    }[strategy];
    const reason = {
      flip: experience === 'first'
        ? 'No experience required. Approval in 24–48 hrs.'
        : 'Close in as little as 5–7 days. No prepayment penalty.',
      ground: 'Up to 90% LTC and 100% of construction, with interest only on drawn funds.',
      dscr: 'Qualify on rent, with no W-2s or tax returns.',
      portfolio: '2–10 rentals in one loan, one closing and one payment, from 6.00%.',
      bridge: 'For 5+ units and mixed use: 75% of acquisition, 100% of renovation.',
      lite: 'Bank statements, not tax returns. For larger loans, Full-Doc Commercial goes up to $75M.',
      full: 'Retail, self-storage, warehouse and light industrial, $100K–$75M, from 7.50%.'
    }[key];
    return { key, reason };
  }

  function initChooser() {
    const toggle = $('#quiz-toggle');
    const quiz = $('#quiz');
    if (!toggle || !quiz) return;
    const result = $('#quiz-result');
    const wide = window.matchMedia('(min-width: 900px)');
    const behavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
    const checked = (name) => { const input = $('input[name="' + name + '"]:checked', quiz); return input ? input.value : ''; };

    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      quiz.hidden = !open;
      if (!open) return;
      activateTab($('#tab-strategy'));
      if (!reducedMotion.matches && quiz.animate) {
        quiz.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: T_UI, easing: EASE_ENTER });
      }
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', (event) => { if (event.target.closest('[data-quiz-open]')) setOpen(true); });

    const mark = (card, reason) => {
      $$('.prog.is-match').forEach((el) => {
        el.classList.remove('is-match');
        $('.prog__match', el).hidden = true;
      });
      card.classList.add('is-match');
      const tag = $('.prog__match', card);
      $('[data-reason]', tag).textContent = reason;
      tag.hidden = false;
    };

    quiz.addEventListener('change', () => {
      const strategy = checked('strategy');
      if (!strategy) { result.textContent = 'Pick a strategy and the matching loan is marked above.'; return; }
      const { key, reason } = recommend({ strategy, property: checked('property'), experience: checked('experience') });
      const card = $('[data-prog="' + key + '"]');
      activateTab($('#tab-strategy'));
      activateTab(document.getElementById(MATCH_TAB[key]));
      mark(card, reason);
      result.textContent = 'Best match: ' + card.dataset.name + '. ' + reason;
      const apply = $('#quiz-apply');
      if (apply) {
        apply.href = applyUrl(card.dataset.slug);
        apply.textContent = 'Start with ' + card.dataset.name;
        apply.hidden = false;
      }
      if (wide.matches) {
        card.scrollIntoView({ block: 'nearest', behavior: behavior() });
      } else {
        // Phones: bring the card into its swipe row without moving the page away from the questions.
        const row = card.parentElement;
        row.scrollTo({ left: card.offsetLeft - row.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft), behavior: behavior() });
      }
    });
  }


  /* ---- Typed values for sliders -------------------------------------------
     Every .field that pairs a .field__value with a .range gets this: the value becomes a
     button; click, Enter or Space swaps it for a text box in the same place. Enter or leaving
     the box commits, Esc cancels. "$450,000", "450000", "450k", "1.2m" and "6.5%" all parse.
     A typed value may sit outside the slider's track (the thumb pins at that end) up to the
     limits in data-type-min / data-type-max; past those it is held at the limit and the field
     says so (data-type-min-note / data-type-max-note). The slider takes its own range and
     step back the moment it is dragged or keyed. Estimators report "outside what the program
     lends" with setRangeNote(inputs, text); the field that was typed into repeats it. */
  const trim2 = (n) => String(Math.round(n * 100) / 100);
  const rangeNotes = new WeakMap();
  function setRangeNote(inputs, text) { inputs.forEach((input) => { if (input) rangeNotes.set(input, text || ''); }); }
  function loanRangeNote(name, loan, min, max, minLabel, maxLabel) {
    if (loan > max) return name + ' loans go up to ' + maxLabel + '; your loan officer can talk through larger deals.';
    if (loan < min) return name + ' loans start at ' + minLabel + '; your loan officer can talk through smaller deals.';
    return '';
  }

  function parseTyped(text, unit) {
    let s = String(text).trim().toLowerCase().replace(/[$,\s]/g, '');
    if (unit === 'pct') s = s.replace(/%$/, '').replace(/percent$/, '');
    if (unit === 'count') s = s.replace(/[a-z]+$/, '');
    const m = /^(\d*\.?\d+|\d+\.)(k|m|mm|b)?$/.exec(s);
    if (!m || (m[2] && unit !== 'usd')) return NaN;
    const n = parseFloat(m[1]) * ({ k: 1e3, m: 1e6, mm: 1e6, b: 1e9 }[m[2]] || 1);
    return unit === 'usd' ? Math.round(n) : unit === 'count' ? Math.round(n) : Math.round(n * 100) / 100;
  }

  function initTypeable() {
    const notes = [];   // one note at a time: the field typed into last speaks
    $$('.field').forEach((field, index) => {
      const range = $('.range', field);
      const span = $('.field__value', field);
      const row = $('.field__row', field);
      if (!range || !span || !row || span.tagName === 'BUTTON') return;
      const text0 = span.textContent.trim();
      const unit = range.dataset.unit || (text0.charAt(0) === '$' ? 'usd' : /%$/.test(text0) ? 'pct' : 'count');
      const orig = { min: range.min, max: range.max, step: range.step || '1' };
      const hardMin = range.dataset.typeMin != null ? Number(range.dataset.typeMin) : Number(orig.min);
      const hardMax = range.dataset.typeMax != null ? Number(range.dataset.typeMax) : Number(orig.max);
      const show = (n) => (unit === 'usd' ? usd(n) : unit === 'pct' ? trim2(n) + '%' : String(n));
      const id = range.id || 'field-' + index;
      const label = $('label', row);
      const name = label ? label.textContent.trim() : 'Value';
      if (label && !label.id) label.id = id + '-label';

      // The value becomes a real button; data-* hooks move with it, so the estimators still write to it.
      const btn = document.createElement('button');
      btn.type = 'button';
      Array.from(span.attributes).forEach((attr) => btn.setAttribute(attr.name, attr.value));
      btn.classList.add('field__edit');
      btn.id = id + '-value';
      btn.textContent = span.textContent;
      btn.title = 'Type an exact ' + (unit === 'usd' ? 'amount' : 'number');
      if (label) btn.setAttribute('aria-labelledby', label.id + ' ' + btn.id);
      const hint = document.createElement('span');
      hint.className = 'sr-only';
      hint.id = id + '-hint';
      hint.textContent = 'Press Enter to type an exact ' + (unit === 'usd' ? 'amount' : 'number') + '.';
      btn.setAttribute('aria-describedby', hint.id);
      span.replaceWith(btn);
      row.appendChild(hint);

      const note = document.createElement('p');
      note.className = 'field__note';
      note.id = id + '-note';
      note.setAttribute('role', 'status');
      note.hidden = true;
      field.appendChild(note);
      const say = (text) => { note.textContent = text || ''; note.hidden = !text; };
      notes.push(say);

      let box = null;
      let synthetic = false;
      let widened = false;
      const fire = () => {
        synthetic = true;
        range.dispatchEvent(new Event('input', { bubbles: true }));
        range.dispatchEvent(new Event('change', { bubbles: true }));
        synthetic = false;
      };
      // Give the slider its own range and step back (it snaps to the nearest stop).
      const restore = () => {
        if (!widened) return;
        widened = false;
        range.step = orig.step; range.min = orig.min; range.max = orig.max;
        say('');
        fire();
      };
      range.addEventListener('pointerdown', restore);
      range.addEventListener('keydown', (event) => {
        if (/^(Arrow|Page|Home|End)/.test(event.key)) restore();
      });
      range.addEventListener('input', () => { if (!synthetic) say(''); });

      const close = (refocus) => {
        if (!box) return;
        const old = box;
        box = null;
        old.remove();
        btn.classList.remove('is-editing');
        btn.removeAttribute('aria-hidden');
        btn.tabIndex = 0;
        if (refocus) btn.focus();
      };
      const commit = (refocus) => {
        if (!box) return;
        const typed = parseTyped(box.value, unit);
        if (box.value.trim() === '' || box.value.trim() === btn.textContent.trim()) { close(refocus); return; }
        if (isNaN(typed)) {
          if (refocus) {   // Enter: keep the box open and say what works
            box.setAttribute('aria-invalid', 'true');
            say(unit === 'usd' ? 'Enter a dollar amount, like 450,000 or 450k.' : unit === 'pct' ? 'Enter a percentage, like 20 or 22.5.' : 'Enter a whole number.');
            return;
          }
          close(false);
          return;
        }
        const value = clamp(typed, hardMin, hardMax);
        let message = '';
        if (typed > hardMax) message = range.dataset.typeMaxNote || name + ' goes up to ' + show(hardMax) + ' here. For more, talk to a loan officer.';
        if (typed < hardMin) message = range.dataset.typeMinNote || name + ' starts at ' + show(hardMin) + ' here.';
        widened = true;
        range.step = 'any';
        range.min = String(Math.min(Number(orig.min), value));
        range.max = String(Math.max(Number(orig.max), value));
        range.value = String(value);
        close(refocus);
        fire();
        notes.forEach((clear) => clear(''));
        say(message || rangeNotes.get(range) || '');
      };
      const open = () => {
        if (box) return;
        say('');
        box = document.createElement('input');
        box.type = 'text';
        box.className = 'field__input';
        box.inputMode = unit === 'count' ? 'numeric' : 'decimal';
        box.setAttribute('inputmode', box.inputMode);
        box.autocomplete = 'off';
        box.spellcheck = false;
        box.enterKeyHint = 'done';
        box.setAttribute('aria-label', name + ', exact ' + (unit === 'usd' ? 'amount' : 'number'));
        box.setAttribute('aria-describedby', note.id);
        box.value = unit === 'count' ? String(Number(range.value)) : btn.textContent.trim();
        btn.classList.add('is-editing');
        btn.setAttribute('aria-hidden', 'true');
        btn.tabIndex = -1;
        row.appendChild(box);
        box.focus();
        box.select();
        box.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') { event.preventDefault(); commit(true); }
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); say(''); close(true); }
        });
        box.addEventListener('input', () => box.removeAttribute('aria-invalid'));
        box.addEventListener('blur', () => commit(false));
      };
      btn.addEventListener('click', open);
    });
  }

  /* ---- Estimator (Fix & Flip math from ECF's published caps) ------------ */
  const RATE = 0.0999;

  function estimate(price, rehab, arv) {
    const byArv = 0.7 * arv - rehab;
    const byPrice = 0.9 * price;
    const purchaseLoan = Math.max(0, Math.min(byPrice, byArv));
    const total = purchaseLoan + rehab;
    const note = loanRangeNote('Fix & Flip', total, 75e3, 5e6, '$75K', '$5M');
    return {
      purchaseLoan,
      total,
      cash: price - purchaseLoan + 0.02 * total + 0.02 * price,
      monthly: (total * RATE) / 12,
      pct: (total / arv) * 100,
      ratio: clamp(total / (0.7 * arv), 0, 1),
      rangeNote: note,
      sizedBy: byArv < 0
        ? 'Rehab alone is above the 70% of ARV limit. Talk to a loan officer about this one.'
        : note || (byArv < byPrice
          ? 'Sized by the 70% of ARV limit.'
          : 'Sized by 90% of the purchase price.')
    };
  }

  function initEstimator() {
    const inputs = { price: $('#est-price'), rehab: $('#est-rehab'), arv: $('#est-arv') };
    if (!inputs.price) return;
    const out = {};
    $$('[data-est]').forEach((el) => { out[el.dataset.est] = el; });
    const bar = $('#est-bar');
    const sized = $('#est-sized');
    const status = $('#est-status');
    const pct = (v) => v.toFixed(1) + '%';
    const read = () => estimate(Number(inputs.price.value), Number(inputs.rehab.value), Number(inputs.arv.value));

    const syncSlider = (key) => {
      const input = inputs[key];
      const value = Number(input.value);
      const span = Number(input.max) - Number(input.min);
      input.style.setProperty('--r', ((value - Number(input.min)) / span).toFixed(4));
      input.setAttribute('aria-valuetext', usd(value));
      out[key].textContent = usd(value);
    };

    const render = () => {
      const result = read();
      roll(out.purchaseLoan, result.purchaseLoan, usd);
      roll(out.rehabFund, Number(inputs.rehab.value), usd);
      roll(out.total, result.total, usd);
      roll(out.cash, result.cash, usd);
      roll(out.monthly, result.monthly, usd);
      roll(out.pct, result.pct, pct);
      bar.style.transform = 'scaleX(' + result.ratio.toFixed(4) + ')';
      sized.textContent = result.sizedBy;
      setRangeNote(Object.values(inputs), result.rangeNote);
      const apply = $('#est-apply');
      if (apply) apply.href = applyUrl('fix-and-flip', result.total);
    };

    // Seed each figure with the value already in the markup, so the first roll starts from it.
    const first = read();
    primeRoll(out.purchaseLoan, first.purchaseLoan);
    primeRoll(out.rehabFund, Number(inputs.rehab.value));
    primeRoll(out.total, first.total);
    primeRoll(out.cash, first.cash);
    primeRoll(out.monthly, first.monthly);
    primeRoll(out.pct, first.pct);

    Object.keys(inputs).forEach((key) => {
      syncSlider(key);
      inputs[key].addEventListener('input', () => { syncSlider(key); render(); });
      inputs[key].addEventListener('change', () => {
        const result = read();
        status.textContent = 'Loan amount ' + usd(result.total) + ', cash to close about ' + usd(result.cash) +
          ', about ' + usd(result.monthly) + ' a month, interest-only.';
      });
    });
    render();
  }

  /* ---- DSCR Rental estimator: 30-yr fixed at the published rate from ----- */
  const DSCR_RATE = 0.0625;

  function estimateDscr(price, rent, downPct, taxesInsurance) {
    const loan = price * (1 - downPct / 100);
    const r = DSCR_RATE / 12;
    const payment = (loan * r) / (1 - Math.pow(1 + r, -360));
    return {
      loan,
      payment,
      cash: price - loan,
      ratio: rent / (payment + taxesInsurance),
      inRange: loan >= 50e3 && loan <= 3e6,
      rangeNote: loanRangeNote('DSCR Rental', loan, 50e3, 3e6, '$50K', '$3M')
    };
  }

  function initDscr() {
    const inputs = { price: $('#dscr-price'), rent: $('#dscr-rent'), down: $('#dscr-down'), ti: $('#dscr-ti') };
    if (!inputs.price) return;
    const out = {};
    $$('[data-dscr]').forEach((el) => { out[el.dataset.dscr] = el; });
    const sized = $('#dscr-sized');
    const status = $('#dscr-status');
    const two = (v) => v.toFixed(2);
    const label = (key, value) => (key === 'down' ? trim2(value) + '%' : usd(value));
    const read = () => estimateDscr(Number(inputs.price.value), Number(inputs.rent.value), Number(inputs.down.value), Number(inputs.ti.value));

    const syncSlider = (key) => {
      const input = inputs[key];
      const value = Number(input.value);
      const span = Number(input.max) - Number(input.min);
      input.style.setProperty('--r', ((value - Number(input.min)) / span).toFixed(4));
      input.setAttribute('aria-valuetext', label(key, value));
      out[key].textContent = label(key, value);
    };

    const render = () => {
      const result = read();
      roll(out.loan, result.loan, usd);
      roll(out.pi, result.payment, usd);
      roll(out.cash, result.cash, usd);
      roll(out.ratio, result.ratio, two);
      const apply = $('#dscr-apply');
      if (apply) apply.href = applyUrl('dscr-rental', result.loan);
      sized.textContent = result.rangeNote ||
        'Within the $50K–$3M DSCR Rental range, at ' + trim2(100 - Number(inputs.down.value)) + '% of purchase.';
      setRangeNote(Object.values(inputs), result.rangeNote);
    };

    const first = read();
    primeRoll(out.loan, first.loan);
    primeRoll(out.pi, first.payment);
    primeRoll(out.cash, first.cash);
    primeRoll(out.ratio, first.ratio);

    Object.keys(inputs).forEach((key) => {
      syncSlider(key);
      inputs[key].addEventListener('input', () => { syncSlider(key); render(); });
      inputs[key].addEventListener('change', () => {
        const result = read();
        status.textContent = 'Loan amount ' + usd(result.loan) + ', estimated payment ' + usd(result.payment) +
          ' a month, DSCR ' + two(result.ratio) + '.';
      });
    });
    render();
  }

  /* ---- Tabs: tools and programs ----------------------------------------- */
  function activateTab(tab, focus) {
    const tabs = $$('[role="tab"]', tab.closest('[role="tablist"]'));
    tabs.forEach((item) => {
      const on = item === tab;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      const wasHidden = panel.hidden;
      item.setAttribute('aria-selected', String(on));
      item.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on && wasHidden && !reducedMotion.matches && panel.animate) {
        panel.animate(
          [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
          { duration: T_UI, easing: EASE_ENTER }
        );
      }
    });
    if (focus) tab.focus();
  }

  function initTabs() {
    $$('[role="tablist"]').forEach((list) => {
      const tabs = $$('[role="tab"]', list);
      activateTab(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
      list.addEventListener('click', (event) => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) activateTab(tab);
      });
      list.addEventListener('keydown', (event) => {
        const index = tabs.indexOf(document.activeElement);
        if (index < 0) return;
        const next = {
          ArrowRight: (index + 1) % tabs.length,
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        activateTab(tabs[next], true);
      });
    });
    // Links into a tab panel open that tab first, so the browser has something to scroll to.
    document.addEventListener('click', (event) => {
      const link = event.target.closest('[data-tab]');
      if (link) link.dataset.tab.split(' ').forEach((id) => { const tab = document.getElementById(id); if (tab) activateTab(tab); });
    });
  }

  /* ---- Closed deals: the state map filters one scrolling row of cards --- */
  const STATE_NAMES = { NY: 'New York', NJ: 'New Jersey', FL: 'Florida', GA: 'Georgia', PA: 'Pennsylvania', IN: 'Indiana', IL: 'Illinois', CT: 'Connecticut', MA: 'Massachusetts' };

  function initDeals() {
    const map = $('[data-map]');
    const row = $('[data-deals]');
    if (!map || !row) return;
    const title = $('[data-deals-title]');
    const countEl = $('[data-deals-n]');
    const wordEl = $('[data-deals-word]');
    const sumEl = $('[data-deals-sum]');
    const clearBtn = $('[data-state-clear]');
    const prevBtn = $('[data-deals-prev]');
    const nextBtn = $('[data-deals-next]');
    const status = $('[data-deals-status]');
    const stateButtons = $$('[data-state]');
    const small = window.matchMedia('(max-width: 639.98px)');
    const deals = $$('li', row).map((li) => ({ li, st: li.dataset.st, loan: Number(li.dataset.loan) }));
    const sumOf = (list) => list.reduce((total, deal) => total + deal.loan, 0);
    const whole = (v) => String(Math.round(v));

    let selected = null;
    primeRoll(countEl, deals.length);
    primeRoll(sumEl, sumOf(deals));

    // Arrow state comes from an observer on the row, not from scroll events.
    const inView = new Set();
    const syncArrows = () => {
      const shown = deals.filter((deal) => !deal.li.hidden);
      prevBtn.setAttribute('aria-disabled', String(inView.has(shown[0].li)));
      nextBtn.setAttribute('aria-disabled', String(inView.has(shown[shown.length - 1].li)));
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inView.add(entry.target);
          else inView.delete(entry.target);
        });
        syncArrows();
      }, { root: row, threshold: 0.9 });
      deals.forEach((deal) => io.observe(deal.li));
    }
    const page = (direction) => {
      row.scrollBy({ left: direction * row.clientWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    };
    prevBtn.addEventListener('click', () => { if (prevBtn.getAttribute('aria-disabled') !== 'true') page(-1); });
    nextBtn.addEventListener('click', () => { if (nextBtn.getAttribute('aria-disabled') !== 'true') page(1); });

    const select = (st) => {
      selected = selected === st ? null : st;
      const shown = deals.filter((deal) => !selected || deal.st === selected);
      deals.forEach((deal) => { deal.li.hidden = !shown.includes(deal); });
      row.scrollLeft = 0;
      if (!reducedMotion.matches && row.animate) {
        shown.slice(0, 4).forEach((deal, index) => {
          deal.li.animate(
            [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
            { duration: T_UI, delay: index * STAGGER, easing: EASE_ENTER, fill: 'backwards' }
          );
        });
      }
      stateButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.state === selected)));
      clearBtn.hidden = !selected;
      swapText(title, selected ? 'Closed in ' + STATE_NAMES[selected] : 'All closed deals');
      roll(countEl, shown.length, whole);
      wordEl.textContent = shown.length === 1 ? 'deal' : 'deals';
      roll(sumEl, sumOf(shown), usd);
      status.textContent = selected
        ? 'Showing ' + shown.length + (shown.length === 1 ? ' closed deal in ' : ' closed deals in ') + STATE_NAMES[selected] + '.'
        : 'Showing all ' + deals.length + ' closed deals.';
    };

    stateButtons.forEach((btn) => btn.addEventListener('click', () => select(btn.dataset.state)));
    clearBtn.addEventListener('click', () => {
      const origin = stateButtons.find((btn) => btn.dataset.state === selected && btn.offsetParent && !btn.closest('[inert]'));
      select(selected);
      if (origin) origin.focus();
    });

    // Under 640px the tiles are too small to tap: the state chips take over.
    const syncMap = () => { map.inert = small.matches; };
    small.addEventListener('change', syncMap);
    syncMap();
  }

  /* ---- Footer: link lists collapse under 640px -------------------------- */
  function initFooter() {
    const small = window.matchMedia('(max-width: 639.98px)');
    const lists = $$('.footer__col');
    const sync = () => {
      lists.forEach((details) => {
        const summary = $('summary', details);
        details.open = !small.matches;
        if (small.matches) summary.removeAttribute('tabindex');
        else summary.tabIndex = -1;
      });
    };
    lists.forEach((details) => {
      $('summary', details).addEventListener('click', (event) => { if (!small.matches) event.preventDefault(); });
    });
    small.addEventListener('change', sync);
    sync();
  }

  /* ---- Ask ECF: scripted assistant -------------------------------------- */
  const FALLBACK = 'Good question for a loan officer. They can confirm it on a quick call.';
  const ANSWERS = [
    { keys: ['balance-sheet', 'balance sheet', 'direct lender', 'own capital', 'middlem'],
      text: 'A balance-sheet lender lends its own capital. ECF is a direct lender that lends from its own balance sheet, first lien only, with one loan officer from application to close.' },
    { keys: ['limits', 'rates and', 'rate sheet', 'parameters', 'compare'],
      text: 'Rate from, and loan size: Fix & Flip 9.99%, $75K–$5M. Ground-Up 9.99%, $250K–$10M. Bridge 10.50%, $250K–$10M. DSCR Rental 6.25%, $50K–$3M. DSCR Portfolio 6.00%, $250K–$2M. Lite-Doc 8.00%, $100K–$10M. Full-Doc 7.50%, $100K–$75M. Rates as of November 2026. For leverage, points, terms and FICO, see Compare all loans in the Loans menu.' },
    { keys: ['fico', 'credit', 'score'],
      text: 'Fix & Flip starts at a 600 FICO, with lower scores reviewed case by case. No income docs and no experience required.' },
    { keys: ['state', 'nationwide', 'where do you', 'lend in', 'location'],
      text: 'ECF lends nationwide except North Dakota and South Dakota. Your loan officer confirms state rules for each program.' },
    { keys: ['fast', 'quick', 'how long', 'close', 'speed', 'days', 'timeline'],
      text: 'Approval takes 24–48 hours. Fix & Flip and Ground-Up can close in as little as 5–7 days.' },
    { keys: ['dscr', 'rental', 'rent', 'tax return', 'w-2'],
      text: 'DSCR Rental qualifies on the property’s rent: no W-2s or tax returns. From 6.25%, $50K–$3M, up to 85% of purchase, 650 minimum FICO. Short-term rentals, LLCs and foreign nationals are OK.' },
    { keys: ['first', 'beginner', 'experience', 'new investor', 'never'],
      text: 'Yes. Fix & Flip requires no experience and no income docs, and one loan officer stays with you from application to close.' },
    { keys: ['size', 'amount', 'minimum loan', 'maximum', 'largest', 'smallest', 'borrow', 'how big'],
      text: 'From $50K on a DSCR Rental up to $75M on Full-Doc Commercial. Fix & Flip runs $75K–$5M; Ground-Up and Bridge run $250K–$10M.' },
    { keys: ['leverage', 'ltv', 'ltc', 'arv', 'down payment', 'percent', 'how much'],
      text: 'Fix & Flip: up to 90% of purchase and 100% of rehab. Ground-Up: up to 90% LTC and 100% of construction. DSCR Rental: up to 85% of purchase.' },
    { keys: ['apply', 'application', 'start', 'process', 'how do i', 'sign up'],
      text: 'Apply online in about 3 minutes with no credit impact. Your loan officer structures the deal, approval comes in 24–48 hours, then you close and fund.' },
    { keys: ['rate', 'interest', 'pricing', 'points'],
      text: 'Rates as of November 2026 start from 6.00% on DSCR Portfolio, 6.25% on DSCR Rental and 9.99% on Fix & Flip and Ground-Up. A loan officer confirms your rate.' }
  ];

  function findAnswer(question) {
    const text = question.toLowerCase();
    let best = null;
    let bestHits = 0;
    ANSWERS.forEach((answer) => {
      const hits = answer.keys.filter((key) => text.includes(key)).length;
      if (hits > bestHits) { best = answer; bestHits = hits; }
    });
    return best;
  }

  // Keyboard-aware layout: publish the visible area (above the on-screen keyboard) as CSS vars,
  // and flag .kb-open while a text field has focus and the keyboard takes space.
  const coarse = window.matchMedia('(pointer: coarse)');
  function initKeyboard() {
    const vv = window.visualViewport;
    const root = document.documentElement;
    if (!vv) return;
    const isField = (el) => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|file|reset|image|color)$/.test(el.type)) || el.isContentEditable);
    const sync = () => {
      root.style.setProperty('--vv-h', vv.height + 'px');
      root.style.setProperty('--vv-top', vv.offsetTop + 'px');
      const kb = isField(document.activeElement) && vv.height < window.innerHeight * 0.85;
      root.classList.toggle('kb-open', kb);
      const log = document.getElementById('chat-log');
      if (kb && log) log.scrollTop = log.scrollHeight;
    };
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    document.addEventListener('focusin', (event) => {
      sync();
      // In-page fields (forms, calculators): once the keyboard is up, keep the field in view.
      if (isField(event.target) && !event.target.closest('.chat')) {
        setTimeout(() => event.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);
      }
    });
    document.addEventListener('focusout', () => setTimeout(sync, 50));
    sync();
  }

  function initChat() {
    const chat = $('#chat');
    if (!chat) return;
    const panel = $('#chat-panel');
    const launcher = $('#chat-launcher');
    const log = $('#chat-log');
    const input = $('#chat-input');
    let opener = launcher;
    let busy = false;

    const isOpen = () => chat.classList.contains('is-open');
    const open = (from) => {
      opener = from || launcher;
      chat.classList.add('is-open');
      launcher.setAttribute('aria-expanded', 'true');
      // On touch phones, don't pop the keyboard on open: show the suggested questions first.
      if (!coarse.matches) input.focus({ preventScroll: true });
    };
    const close = (returnFocus = true) => {
      if (!isOpen()) return;
      chat.classList.remove('is-open');
      launcher.setAttribute('aria-expanded', 'false');
      if (returnFocus) (opener.offsetParent !== null ? opener : launcher).focus({ preventScroll: true });
    };

    const addMessage = (role, text, withCall) => {
      const msg = document.createElement('p');
      msg.className = 'msg msg--' + role;
      msg.textContent = text;
      if (withCall) {
        const call = document.createElement('a');
        call.href = 'tel:+18885659477';
        call.textContent = 'Call (888) 565-9477';
        msg.append(' ', call);
      }
      log.append(msg);
      log.scrollTop = log.scrollHeight;
    };

    const ask = (question) => {
      const text = question.trim();
      if (!text || busy) return;
      busy = true;
      chat.classList.add('is-busy');
      addMessage('user', text);

      const typing = document.createElement('p');
      typing.className = 'msg msg--bot msg--typing';
      if (window.ECFLoader) typing.innerHTML = window.ECFLoader.cube('sm', 'Assistant is typing');
      else typing.textContent = '…';
      log.append(typing);
      log.scrollTop = log.scrollHeight;

      setTimeout(() => {
        typing.remove();
        const answer = findAnswer(text);
        addMessage('bot', answer ? answer.text : FALLBACK, !answer);
        busy = false;
        chat.classList.remove('is-busy');
      }, reducedMotion.matches ? 400 : 1100);
    };

    const send = () => {
      if (busy) return;
      ask(input.value);
      input.value = '';
    };

    launcher.addEventListener('click', () => (isOpen() ? close() : open(launcher)));
    $('#chat-close').addEventListener('click', () => close());
    const ask2 = $('#mbar-ask');
    if (ask2) ask2.addEventListener('click', (event) => open(event.currentTarget));
    $$('[data-ask]').forEach((btn) => btn.addEventListener('click', (event) => open(event.currentTarget)));
    $('#chat-chips').addEventListener('click', (event) => {
      const chip = event.target.closest('.qchip');
      if (chip) ask(chip.textContent);
    });
    $('#chat-send').addEventListener('click', send);
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter') send(); });
    $('#chat-terms').addEventListener('click', () => close(false));
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.stopPropagation(); close(); }
    });
  }

  /* ---- Reviews: shuffle on load, rotate the featured quote ---- */
  const ROTATE_MS = 7000;

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function initReviews() {
    const lead = $('[data-rotator]');
    const row = $('.quotes');
    if (!lead || !row) return;
    const smalls = $$('.quote', row);
    const read = (fig) => ({ quote: $('blockquote', fig).textContent, by: $('figcaption', fig).textContent });
    const reviews = shuffle([lead, ...smalls].map(read));
    const toggle = $('[data-rotator-toggle]');
    const bar = $('[data-rotator-bar]');
    const count = $('[data-rotator-count]');
    let barAnim = null;
    let current = 0;
    let timer = 0;
    let userPaused = false;
    const holds = new Set();

    const fill = (fig, r) => {
      $('blockquote', fig).textContent = r.quote;
      $('figcaption', fig).textContent = r.by;
    };
    const paint = (i) => {
      fill(lead, reviews[i]);
      smalls.forEach((fig, k) => fill(fig, reviews[(i + 1 + k) % reviews.length]));
      if (count) count.textContent = `${i + 1} / ${reviews.length}`;
    };

    // Reserve the tallest layout so the page below never jumps as quotes change.
    const reserve = () => {
      lead.style.minHeight = '';
      row.style.minHeight = '';
      let leadH = 0;
      let rowH = 0;
      reviews.forEach((_, i) => {
        paint(i);
        leadH = Math.max(leadH, lead.offsetHeight);
        rowH = Math.max(rowH, row.offsetHeight);
      });
      lead.style.minHeight = leadH + 'px';
      row.style.minHeight = rowH + 'px';
      paint(current);
    };

    const show = (i, announce) => {
      current = (i + reviews.length) % reviews.length;
      lead.setAttribute('aria-live', announce ? 'polite' : 'off');
      const targets = [lead, ...smalls];
      if (reducedMotion.matches || !lead.animate) { paint(current); return; }
      const fade = (opacity) => targets.map((el) => el.animate(
        [{ opacity: 1 - opacity }, { opacity }], { duration: T_HOVER, easing: EASE, fill: 'forwards' }
      ));
      Promise.all(fade(0).map((a) => a.finished)).then(() => {
        paint(current);
        fade(1).forEach((a) => a.finished.then(() => a.cancel()));
      });
    };

    const running = () => !userPaused && holds.size === 0 && !reducedMotion.matches;
    const schedule = () => {
      clearInterval(timer);
      if (barAnim) { barAnim.cancel(); barAnim = null; }
      if (running()) {
        timer = setInterval(() => { show(current + 1, false); restartBar(); }, ROTATE_MS);
        restartBar();
      }
    };
    function restartBar() {
      if (!bar || !bar.animate) return;
      if (barAnim) barAnim.cancel();
      barAnim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ROTATE_MS, easing: 'linear', fill: 'forwards' });
    }
    const hold = (reason, on) => { if (on) holds.add(reason); else holds.delete(reason); schedule(); };

    const step = (d) => { show(current + d, true); schedule(); };
    $('[data-rotator-prev]').addEventListener('click', () => step(-1));
    $('[data-rotator-next]').addEventListener('click', () => step(1));

    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      toggle.setAttribute('aria-pressed', String(userPaused));
      const label = userPaused ? 'Play reviews' : 'Pause reviews';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
      schedule();
    });

    const voices = $('#reviews');
    voices.addEventListener('mouseenter', () => hold('hover', true));
    voices.addEventListener('mouseleave', () => hold('hover', false));
    voices.addEventListener('focusin', () => hold('focus', true));
    voices.addEventListener('focusout', (e) => { if (!voices.contains(e.relatedTarget)) hold('focus', false); });
    document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
    if ('IntersectionObserver' in window) {
      hold('offscreen', true);
      new IntersectionObserver(([entry]) => hold('offscreen', !entry.isIntersecting), { threshold: 0.25 }).observe(voices);
    }
    reducedMotion.addEventListener?.('change', schedule);

    $('[data-rotator-controls]').hidden = false;
    toggle.hidden = reducedMotion.matches; // no auto-rotation then; the dots still let people browse

    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(reserve, 200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve); else reserve();
    paint(current);
    schedule();
  }

  /* ---- Mobile action bar: hide while the hero card, closing CTA or footer shows ---- */
  function initMobileBar() {
    if (!('IntersectionObserver' in window)) return;
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      root.classList.toggle('bar-off', visible.size > 0);
    });
    [$('#terms-card'), $('#final-cta'), $('#footer'), ...$$('[data-bar-off]'), ...$$('main a.btn--primary')].forEach((el) => { if (el) io.observe(el); });
  }

  // Each part runs on its own, so a page that lacks one part's markup never stops the others.
  [initIntro, initSoonLinks, initApply, initTerms, initLoad, initReveals, initCountUps, initHeader, initMenus, initCurrent,
    initMobileNav, initChooser, initTypeable, initEstimator, initDscr, initTabs, initDeals, initFooter, initKeyboard, initChat, initReviews, initMobileBar
  ].forEach((start) => {
    try { start(); } catch (error) { if (window.console) console.warn('ECF kit:', start.name, error); }
  });

  window.ECF = {
    root: ROOT,
    applyUrl,                 // applyUrl('fix-and-flip', 400000) -> address of the apply page with params
    toast: showToast,         // toast('Message')
    estimateFlip: estimate,   // estimateFlip(price, rehab, arv) -> { purchaseLoan, total, cash, monthly, pct, ratio, sizedBy }
    estimateDscr,             // estimateDscr(price, rent, downPct, taxesInsurance) -> { loan, payment, cash, ratio, inRange }
    activateTab,              // activateTab(tabElement)
    roll,                     // roll(el, toNumber, formatFn) rolls a figure to a new value
    usd,                      // usd(1234.5) -> "$1,235"
    loanRangeNote,            // loanRangeNote('Fix & Flip', loan, 75e3, 5e6, '$75K', '$5M') -> note or ''
    setRangeNote,             // setRangeNote([inputs], note): the typed field repeats the note
    trim2,                    // trim2(6.5) -> "6.5"
    cube: (size, label) => window.ECFLoader.cube(size, label)
  };
})();
