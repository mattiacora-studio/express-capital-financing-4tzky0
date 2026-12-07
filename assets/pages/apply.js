/* Express Capital Financing · apply flow and thank-you page. Loads after site.js.
   Nothing here makes a network request: answers live in sessionStorage for this tab only. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const KEY = 'ecf-apply';
  const DONE_KEY = 'ecf-apply-done';

  /* Published figures, word for word from the rate table ("Rates as of November 2026"). */
  const PROGRAMS = {
    'fix-and-flip': {
      name: 'Fix & Flip', rate: 9.99, min: 75e3, max: 5e6, size: '$75K–$5M', cap: 0.9, pay: 'io',
      leverage: 'Up to 90% of purchase, 100% of rehab', capLabel: '90% of the purchase price', points: 2, pointsText: '2+',
      term: '12–36 months', fico: '600 (lower case by case)',
      line: 'Fix & Flip · $75K–$5M · up to 90% of purchase, 100% of rehab · close in 5–7 days',
      priceHelp: 'The purchase price. Rehab is funded on top, up to 100%.',
      extras: ['No prepayment penalty', 'Close in 5–7 days'],
      experience: 'No experience required for Fix & Flip.'
    },
    'ground-up': {
      name: 'Ground-Up Construction', rate: 9.99, min: 250e3, max: 10e6, size: '$250K–$10M', cap: 0.9, pay: 'io',
      leverage: 'Up to 90% LTC; land up to 75%; 100% of construction', capLabel: '90% of total cost', points: 2, pointsText: '2+',
      term: '12–36 months', fico: '680',
      line: 'Ground-Up · $250K–$10M · up to 90% LTC · interest only on drawn funds',
      priceHelp: 'Your total project cost: land plus construction.',
      extras: ['Interest only on drawn funds', 'No prepayment penalty']
    },
    'bridge': {
      name: 'Multifamily & Mixed-Use Bridge', rate: 10.5, min: 250e3, max: 10e6, size: '$250K–$10M', cap: 0.75, pay: 'io',
      leverage: '75% acquisition, 100% renovation', capLabel: '75% of the acquisition price', points: 2, pointsText: '2+',
      term: '12–36 months', fico: '680',
      line: 'Bridge · $250K–$10M · 75% acquisition, 100% renovation · 5+ units and mixed use',
      priceHelp: 'The acquisition price. Renovation is funded on top, up to 100%.',
      extras: ['DSCR 1.1x', 'No prepayment penalty']
    },
    'dscr-rental': {
      name: 'DSCR Rental', rate: 6.25, min: 50e3, max: 3e6, size: '$50K–$3M', cap: 0.85, pay: 'amort',
      leverage: 'Up to 85% purchase (80% rate/term refi, 75% cash-out)', capLabel: '85% of the purchase price', points: 1.5, pointsText: '1.5+',
      term: '5/30, 7/30, 10/30 ARM; 30-yr fixed', fico: '650',
      line: 'DSCR Rental · $50K–$3M · up to 85% of purchase · no W-2s or tax returns',
      priceHelp: 'The purchase price, or today’s value if you’re refinancing.',
      extras: ['No W-2s or tax returns', 'Qualify on rent']
    },
    'dscr-portfolio': {
      name: 'DSCR Portfolio', rate: 6.0, min: 250e3, max: 2e6, size: '$250K–$2M', cap: 0.8, pay: 'amort',
      leverage: 'Up to 80% (75% cash-out)', capLabel: '80% of value', points: 1.5, pointsText: '1.5+',
      term: '5/30; 30-yr fixed', fico: '660',
      line: 'DSCR Portfolio · $250K–$2M · up to 80% · 2–10 properties, one loan',
      priceHelp: 'The combined price or value of the properties.',
      extras: ['2–10 properties, one loan, one closing, one payment', 'Same state']
    },
    'lite-doc': {
      name: 'Lite-Doc Commercial', rate: 8.0, min: 100e3, max: 10e6, size: '$100K–$10M', cap: 0.8, pay: 'amort',
      leverage: 'Up to 80%', capLabel: '80% of price or value', points: 2, pointsText: '2+',
      term: '5/7/10/15/30 yr', fico: '650',
      line: 'Lite-Doc Commercial · $100K–$10M · up to 80% · bank statements, not tax returns',
      extras: ['Bank statements, not tax returns', 'DSCR 1.2x']
    },
    'full-doc': {
      name: 'Full-Doc Commercial', rate: 7.5, min: 100e3, max: 75e6, size: '$100K–$75M', cap: 0.75, pay: 'amort',
      leverage: 'Up to 75%', capLabel: '75% of price or value', points: 2, pointsText: '2+',
      term: '3–25 yr, 30-yr amortization', fico: '650',
      line: 'Full-Doc Commercial · $100K–$75M · up to 75% · DSCR 1.25x',
      extras: ['DSCR 1.25x', 'No cap on number of loans']
    },
    'unsure': { name: 'Not sure yet', line: 'No problem. Your loan officer recommends the program once they know the deal.' }
  };
  /* Fix & Flip is not offered in these states (other programs are). */
  const FLIP_OUT = { NV: 'Nevada', AZ: 'Arizona' };
  const OFFICERS = {
    'abe-labaton': 'Abe Labaton', 'ben-shrara': 'Ben Shrara', 'david-kishk': 'David Kishk', 'isaac-antar': 'Isaac Antar',
    'joey-missry': 'Joey Missry', 'john-sotiropoulos': 'John Sotiropoulos', 'morris-dweck': 'Morris Dweck', 'ryan-lo': 'Ryan Lo',
    'simon-rishty': 'Simon Rishty', 'steven-scorsone': 'Steven Scorsone'
  };
  const DEFAULT_PRICE_HELP = 'What you’re paying, or what it’s worth today if you already own it.';
  const pct = (n) => n.toFixed(2) + '%';

  function store(key, value) {
    try {
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* private mode: the form still works, it just won't survive a reload */ }
  }
  function load(key) {
    try { return JSON.parse(sessionStorage.getItem(key)) || null; } catch (e) { return null; }
  }
  const digits = (text) => String(text || '').replace(/\D/g, '');
  const groupDigits = (text) => { const d = digits(text).replace(/^0+/, ''); return d ? Number(d).toLocaleString('en-US') : ''; };
  function formatPhone(text) {
    let d = digits(text);
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(text || '').trim();
  }

  /* ======================================================================
     Apply flow
     ====================================================================== */
  function initApply() {
    const card = $('#apply-card');
    if (!card) return;

    const panels = $$('.apply__panel', card);
    const loader = $('#apply-loader');
    const bars = $$('#apply-bars li');
    const stepN = $('#apply-step-n');
    const stepLeft = $('#apply-step-left');
    const LEFT = { 1: 'About 3 minutes left', 2: 'About 2 minutes left', 3: 'Under a minute left' };
    const fields = {
      program: { group: $('#f-program'), err: $('#f-program-err') },
      state: { el: $('#f-state'), err: $('#f-state-err'), help: $('#f-state-help') },
      price: { el: $('#f-price'), err: $('#f-price-err'), help: $('#f-price-help') },
      loan: { el: $('#f-loan'), err: $('#f-loan-err'), help: $('#f-loan-help') },
      timeline: { group: $('#f-timeline'), err: $('#f-timeline-err') },
      name: { el: $('#f-name'), err: $('#f-name-err') },
      email: { el: $('#f-email'), err: $('#f-email-err'), help: $('#f-email-help') },
      phone: { el: $('#f-phone'), err: $('#f-phone-err'), help: $('#f-phone-help') },
      experience: { group: $('#f-experience'), err: $('#f-experience-err'), help: $('#f-experience-help') }
    };
    const STEP_FIELDS = { 1: ['program', 'state', 'price', 'loan', 'timeline'], 2: ['name', 'email', 'phone', 'experience'] };
    const consent = $('#f-consent');
    let current = 1;
    let busy = false;
    let sent = false;        // after Send, nothing is written back to sessionStorage
    let fromReview = false;  // Edit on the review step: the next Continue returns straight to the review

    /* ---- Read and write ------------------------------------------------- */
    function value(name) {
      const f = fields[name];
      if (f.group) { const on = $('input:checked', f.group); return on ? on.value : ''; }
      return f.el.value.trim();
    }
    function setValue(name, v) {
      const f = fields[name];
      if (v === undefined || v === null) return;
      if (f.group) $$('input', f.group).forEach((input) => { input.checked = input.value === v; });
      else f.el.value = v;
    }
    function snapshot() {
      const data = { consent: consent.checked, step: current };
      Object.keys(fields).forEach((name) => { data[name] = value(name); });
      return data;
    }
    const save = () => { if (!sent) store(KEY, snapshot()); };

    /* ---- Validation ----------------------------------------------------- */
    const RULES = {
      program: (v) => (v ? '' : 'Choose what you’re funding. Pick “Not sure yet” if you’d like help.'),
      state: (v) => (v ? '' : 'Choose the state the property is in.'),
      price: (v) => {
        const n = Number(digits(v));
        if (!n) return 'Enter the purchase price or current value, for example 400,000.';
        return n < 10000 ? 'That looks too low. Enter the full amount in dollars, for example 400,000.' : '';
      },
      loan: (v) => {
        const n = Number(digits(v));
        if (!n) return 'Enter the loan amount you need, for example 300,000. A rough figure is fine.';
        return n < 10000 ? 'That looks too low. Enter the full amount in dollars, for example 300,000.' : '';
      },
      timeline: (v) => (v ? '' : 'Choose when you need to close.'),
      name: (v) => (v.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 2 ? '' : 'Enter your full name.'),
      email: (v) => {
        if (!v) return 'Enter your email address.';
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.';
      },
      phone: (v) => {
        let d = digits(v);
        if (d.length === 11 && d[0] === '1') d = d.slice(1);
        if (!d) return 'Enter your mobile number.';
        return d.length === 10 ? '' : 'Enter a 10-digit US mobile number, for example (718) 555-0142.';
      },
      experience: (v) => (v ? '' : 'Choose how many deals you’ve closed. “None yet” is fine.')
    };

    function describe(name, withError) {
      const f = fields[name];
      const target = f.group || f.el;
      const ids = [];
      if (name === 'program') ids.push('f-program-line');
      if (f.help) ids.push(f.help.id);
      if (withError) ids.push(f.err.id);
      if (ids.length) target.setAttribute('aria-describedby', ids.join(' '));
      else target.removeAttribute('aria-describedby');
    }
    function check(name) {
      const f = fields[name];
      const message = RULES[name](value(name));
      const target = f.group || f.el;
      if (message) {
        f.err.textContent = message;
        f.err.hidden = false;
        target.setAttribute('aria-invalid', 'true');
      } else {
        f.err.hidden = true;
        f.err.textContent = '';
        target.removeAttribute('aria-invalid');
      }
      describe(name, Boolean(message));
      return !message;
    }
    function validStep(n, quiet) {
      const names = STEP_FIELDS[n] || [];
      if (quiet) return names.every((name) => !RULES[name](value(name)));
      const bad = names.filter((name) => !check(name));
      const summary = $('#summary-' + n);
      if (summary) {
        summary.hidden = bad.length === 0;
        summary.textContent = bad.length ? (bad.length === 1 ? 'One answer needs a look before you continue.' : bad.length + ' answers need a look before you continue.') : '';
      }
      if (bad.length) {
        const f = fields[bad[0]];
        const target = f.group ? ($('input:checked', f.group) || $('input', f.group)) : f.el;
        target.focus();
      }
      return bad.length === 0;
    }

    /* ---- Live hints that never block ------------------------------------ */
    function hints() {
      const program = PROGRAMS[value('program')];
      const line = $('#f-program-line');
      line.textContent = program ? program.line : 'Pick the closest fit. Your loan officer can change it later.';
      fields.price.help.textContent = (program && program.priceHelp) || DEFAULT_PRICE_HELP;

      const loan = Number(digits(value('loan')));
      let loanHelp = 'A rough figure is fine.';
      if (program && program.size) {
        loanHelp = program.name + ' loans run ' + program.size + '.';
        if (loan && (loan < program.min || loan > program.max)) loanHelp += ' Yours is outside that range, so your loan officer will suggest the best fit.';
      }
      fields.loan.help.textContent = loanHelp;

      const st = value('state');
      fields.state.help.textContent = (st === 'ND' || st === 'SD')
        ? 'ECF lends nationwide except North Dakota and South Dakota. You can still send this, or call (888) 565-9477 to talk it through.'
        : (FLIP_OUT[st] && value('program') === 'fix-and-flip')
          ? 'Fix & Flip is not offered in ' + FLIP_OUT[st] + '. DSCR and other programs are, and your loan officer confirms state rules.'
          : 'Only the state for now. No street address needed.';

      fields.experience.help.textContent = (program && program.experience && value('experience') === 'None yet')
        ? program.experience
        : 'Flips, builds or rentals all count.';
    }

    /* ---- Review --------------------------------------------------------- */
    function out(key, text) { const el = $('[data-out="' + key + '"]', card); if (el) el.textContent = text; return el; }
    function payment(program, loan) {
      const r = program.rate / 100 / 12;
      return program.pay === 'io' ? loan * r : (loan * r) / (1 - Math.pow(1 + r, -360));
    }
    function renderReview() {
      const data = snapshot();
      const slug = data.program;
      const program = PROGRAMS[slug] || PROGRAMS.unsure;
      const price = Number(digits(data.price));
      const loan = Number(digits(data.loan));
      const stateOption = fields.state.el.selectedOptions[0];

      out('program', program.name);
      out('state', stateOption ? stateOption.textContent : '');
      out('price', usd(price));
      out('loan', usd(loan));
      out('timeline', data.timeline);
      out('name', data.name);
      out('email', data.email);
      out('phone', formatPhone(data.phone));
      out('experience', data.experience);
      out('consent', data.consent ? 'Yes, call or text me' : 'Email only');

      const list = $('[data-out="terms-list"]', card);
      const flag = $('[data-out="terms-flag"]', card);
      const lead = $('.iterms__lead', card);
      const row = (dt, dd) => '<div><dt>' + dt + '</dt><dd>' + dd + '</dd></div>';
      flag.hidden = true;

      if (!program.rate) {
        out('terms-title', 'Your loan officer recommends the program');
        lead.hidden = true;
        list.innerHTML = row('Programs', 'Seven, from Fix &amp; Flip to Full-Doc Commercial') +
          row('Rates', 'From 6.00%, depending on the program') +
          row('Decision', 'Approval in 24–48 hours');
        return;
      }

      lead.hidden = false;
      out('terms-title', program.name + ': indicative terms');
      out('terms-rate', 'from ' + pct(program.rate));
      out('terms-rate-note', 'Rate, as of November 2026');
      out('terms-pay', usd(payment(program, loan)) + '/mo');
      out('terms-pay-note', slug === 'ground-up'
        ? 'Interest only at ' + pct(program.rate) + ', once the full ' + usd(loan) + ' is drawn'
        : program.pay === 'io'
        ? 'Interest only on ' + usd(loan) + ' at ' + pct(program.rate)
        : 'Principal and interest on ' + usd(loan) + ', 30-yr amortization at ' + pct(program.rate));

      const atCap = program.cap * price;
      list.innerHTML =
        row('Published maximum', program.leverage) +
        row(program.capLabel.charAt(0).toUpperCase() + program.capLabel.slice(1), usd(atCap) + ' on ' + usd(price)) +
        row('Loan size', program.size) +
        row('Points', program.pointsText + ' (about ' + usd(loan * program.points / 100) + ' at ' + program.points + ')') +
        row('Term', program.term) +
        row('Minimum FICO', program.fico) +
        row('Also', program.extras.join(' · '));

      const notes = [];
      if (loan > atCap * 1.001) {
        notes.push((slug === 'fix-and-flip' || slug === 'bridge')
          ? 'You asked for more than ' + program.capLabel + '. That can work when rehab or renovation funds are part of the loan; your loan officer sizes it with you.'
          : 'You asked for more than ' + program.capLabel + ' (' + usd(atCap) + '). Your loan officer will talk through the options.');
      }
      if (loan < program.min || loan > program.max) notes.push(program.name + ' loans run ' + program.size + ', so your loan officer may suggest a different program.');
      if (data.state === 'ND' || data.state === 'SD') notes.push('ECF lends nationwide except North Dakota and South Dakota.');
      if (FLIP_OUT[data.state] && slug === 'fix-and-flip') notes.push('Fix & Flip is not offered in ' + FLIP_OUT[data.state] + '; your loan officer confirms state rules and the other programs.');
      if (notes.length) { flag.textContent = notes.join(' '); flag.hidden = false; }
    }

    /* ---- Moving between steps -------------------------------------------- */
    function paint(n) {
      current = n;
      panels.forEach((panel) => { panel.hidden = Number(panel.dataset.step) !== n; });
      bars.forEach((bar, i) => {
        bar.classList.toggle('is-done', i + 1 < n);
        if (i + 1 === n) bar.setAttribute('aria-current', 'step'); else bar.removeAttribute('aria-current');
      });
      stepN.textContent = 'Step ' + n + ' of 3';
      stepLeft.textContent = LEFT[n];
      if (n === 3) { renderReview(); fromReview = false; }
      save();
    }
    /* The card is shorter while the cube shows: bring its top into view first, so the cube and then the
       next step's heading are on screen. Instant, because the page height has just changed. */
    function toTop() {
      const headerH = window.innerWidth >= 640 ? $('#header').offsetHeight : 0;
      const top = $('.apply__progress').getBoundingClientRect().top + window.scrollY - 12 - headerH;
      if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    }
    function show(n, focus) {
      if (busy) return;
      if (n === current) return;
      busy = true;
      save();
      panels.forEach((panel) => { panel.hidden = true; });
      loader.hidden = false;
      loader.innerHTML = window.ECF.cube('md', 'Loading step ' + n + ' of 3') + '<span class="apply__loader-text" aria-hidden="true">One moment</span>';
      toTop();
      setTimeout(() => {
        loader.hidden = true;
        loader.innerHTML = '';
        busy = false;
        paint(n);
        const panel = panels[n - 1];
        panel.classList.remove('is-in');
        void panel.offsetWidth;
        panel.classList.add('is-in');
        if (focus !== false) $('.apply__h', panel).focus({ preventScroll: true });
        // If the address moved again while the cube was showing (a quick Back), follow it.
        const want = allowed(hashStep());
        if (want !== current) show(want);
      }, reduced.matches ? 250 : 500);
    }
    /* The address carries the step, so the browser's own Back button steps back instead of leaving. */
    const hashStep = () => { const m = /^#step-([123])$/.exec(window.location.hash); return m ? Number(m[1]) : 1; };
    function allowed(n) {
      if (n >= 2 && !validStep(1, true)) return 1;
      if (n >= 3 && !validStep(2, true)) return 2;
      return n;
    }
    function goTo(n) {
      if (busy) return;
      if (hashStep() === n) show(n);
      else window.location.hash = 'step-' + n;   // hashchange does the rest
    }
    window.addEventListener('hashchange', () => {
      const want = hashStep();
      const ok = allowed(want);
      if (ok !== want) { window.location.replace('#step-' + ok); return; }
      show(ok);
    });

    /* ---- Events --------------------------------------------------------- */
    card.addEventListener('click', (event) => {
      const next = event.target.closest('[data-next]');
      const back = event.target.closest('[data-back]');
      if (next) {
        const n = Number(next.dataset.next);
        if (validStep(n - 1)) goTo(fromReview && validStep(2, true) ? 3 : n);
      } else if (back) {
        fromReview = current === 3 && back.classList.contains('review__edit');
        goTo(Number(back.dataset.back));
      }
    });
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || !event.target.matches('input:not([type="checkbox"]):not([type="radio"])')) return;
      event.preventDefault();
      const next = $('[data-next]', panels[current - 1]);
      if (next) next.click();
    });

    Object.keys(fields).forEach((name) => {
      const f = fields[name];
      if (f.group) {
        f.group.addEventListener('change', () => { check(name); hints(); save(); });
        return;
      }
      f.el.addEventListener('blur', () => {
        if (name === 'phone') f.el.value = formatPhone(f.el.value);
        if (f.el.value.trim() || f.el.getAttribute('aria-invalid')) check(name);
        hints();
        save();
      });
      f.el.addEventListener(f.el.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (name === 'price' || name === 'loan') f.el.value = groupDigits(f.el.value);
        if (f.el.getAttribute('aria-invalid')) check(name);
        if (f.el.tagName === 'SELECT') { check(name); hints(); save(); }
      });
    });
    consent.addEventListener('change', save);
    window.addEventListener('pagehide', save);

    /* ---- Send: the cube, then the thank-you page. Nothing is transmitted. */
    const send = $('#apply-send');
    send.addEventListener('click', () => {
      if (busy) return;
      if (!validStep(1, true)) { goTo(1); return; }
      if (!validStep(2, true)) { goTo(2); return; }
      busy = true;
      const data = snapshot();
      sent = true;
      panels.forEach((panel) => { panel.hidden = true; });
      loader.hidden = false;
      loader.innerHTML = window.ECF.cube('lg', 'Preparing your confirmation') + '<span class="apply__loader-text" aria-hidden="true">Preparing your confirmation</span>';
      toTop();
      store(DONE_KEY, { first: data.name.split(/\s+/)[0], program: data.program, consent: data.consent });
      store(KEY, null);
      setTimeout(() => {
        const slug = data.program && data.program !== 'unsure' ? '?program=' + encodeURIComponent(data.program) : '';
        window.location.href = 'thank-you.html' + slug;
      }, 900);
    });
    // Coming back with the Back button from the thank-you page: show a clean first step.
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      busy = false;
      sent = false;
      loader.hidden = true;
      loader.innerHTML = '';
      paint(allowed(current));
    });

    /* ---- Start: saved answers first, then ?program=&amount= from the address */
    const saved = load(KEY) || {};
    Object.keys(fields).forEach((name) => setValue(name, saved[name]));
    consent.checked = saved.consent === true;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('program');
    if (slug && PROGRAMS[slug]) setValue('program', slug);
    const amount = Number(digits(params.get('amount')));
    if (amount > 0) fields.loan.el.value = groupDigits(amount);
    // Calculators also send the price and, from Fix & Flip, the track record.
    const price = Number(digits(params.get('price')));
    if (price > 0) fields.price.el.value = groupDigits(price);
    const exp = { first: 'None yet', some: '1–4 deals', many: '5 or more' }[params.get('experience')];
    if (exp) setValue('experience', exp);
    // From an officer's profile: name the officer at the top of the form.
    const officer = OFFICERS[params.get('officer')];
    const officerNote = $('#apply-officer');
    if (officer && officerNote) { officerNote.textContent = 'Your loan officer: ' + officer; officerNote.hidden = false; }

    hints();
    const start = allowed(hashStep());
    if (start !== hashStep()) { try { window.history.replaceState(null, '', window.location.pathname + window.location.search + (start > 1 ? '#step-' + start : '')); } catch (e) { /* file:// in some browsers */ } }
    paint(start);
  }

  /* ======================================================================
     Thank-you page
     ====================================================================== */
  const DOC_GROUP = {
    'fix-and-flip': 'flip', 'ground-up': 'flip', 'dscr-rental': 'rent', 'dscr-portfolio': 'rent',
    'bridge': 'commercial', 'lite-doc': 'commercial', 'full-doc': 'commercial'
  };
  const DOC_NOTE = {
    'fix-and-flip': 'Fix & Flip needs no income documents.',
    'dscr-rental': 'DSCR Rental needs no W-2s or tax returns: you qualify on rent.',
    'lite-doc': 'Lite-Doc Commercial uses bank statements, not tax returns.'
  };

  function initThanks() {
    const page = $('[data-thanks]');
    if (!page) return;
    const done = load(DONE_KEY) || {};
    const params = new URLSearchParams(window.location.search);
    const slug = PROGRAMS[params.get('program')] && params.get('program') !== 'unsure' ? params.get('program') : (PROGRAMS[done.program] && done.program !== 'unsure' ? done.program : '');
    const program = PROGRAMS[slug];

    const hello = $('[data-ty-hello]');
    if (hello && done.first) hello.textContent = 'Thanks, ' + done.first + '.';
    if (program) {
      $$('[data-ty-program]').forEach((el) => { el.textContent = 'Your ' + program.name + ' request'; });
      const speed = $('[data-ty-speed]');
      if (speed) {
        speed.textContent = (slug === 'fix-and-flip' || slug === 'ground-up')
          ? program.name + ' loans close in as little as 5–7 days.'
          : 'Timing depends on the deal; your loan officer gives you the dates.';
      }
    }
    if (done.consent === false) {
      const reach = $('[data-ty-reach]');
      if (reach) reach.textContent = 'You chose email only, so your loan officer replies by email. Prefer to talk now? Call the new-loans line.';
    }

    // Documents: open the tab that matches the program.
    const group = DOC_GROUP[slug];
    if (group) {
      const tab = $('#tab-docs-' + group);
      if (tab && window.ECF && window.ECF.activateTab) window.ECF.activateTab(tab);
      const note = $('[data-ty-docnote]');
      if (note && DOC_NOTE[slug]) { note.textContent = DOC_NOTE[slug]; note.hidden = false; }
    }

    // Feedback belongs here, not in a popup on the application.
    const rate = $('[data-ty-rate]');
    if (rate) {
      rate.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-score]');
        if (!btn) return;
        $$('button[data-score]', rate).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        const status = $('[data-ty-rate-status]');
        if (status) status.textContent = 'Thanks. You rated the form ' + btn.dataset.score + ' out of 5. Concept: nothing was sent.';
      });
    }
  }

  [initApply, initThanks].forEach((start) => {
    try { start(); } catch (error) { if (window.console) console.warn('ECF apply:', start.name, error); }
  });
})();
