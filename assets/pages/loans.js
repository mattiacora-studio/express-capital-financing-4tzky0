/* Express Capital Financing · Loans and Calculators pages.
   Loads after site.js and uses its helpers (window.ECF). Nothing here sends data anywhere.
   1 Help me choose (loans overview)   2 Ground-Up and DSCR Portfolio estimators
   3 Full-page calculators: breakdown and "Continue with these numbers" */
(() => {
  'use strict';

  const ECF = window.ECF;
  if (!ECF) return;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const usd = ECF.usd;
  const pct1 = (v) => v.toFixed(1) + '%';
  const two = (v) => v.toFixed(2);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- 1 Help me choose: three questions, the match written out and marked on its card ---- */
  function recommend(strategy, property, experience) {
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
    const quiz = $('#lq');
    if (!quiz) return;
    const status = $('#lq-status');
    const match = $('#lq-match');
    const checked = (name) => { const input = $('input[name="' + name + '"]:checked', quiz); return input ? input.value : ''; };
    const spec = (card, label) => {
      const row = $$('.prog__specs > div', card).find((div) => $('dt', div).textContent.trim() === label);
      return row ? $('dd', row).textContent : '';
    };

    quiz.addEventListener('change', () => {
      const strategy = checked('strategy');
      if (!strategy) return;
      const { key, reason } = recommend(strategy, checked('property'), checked('experience'));
      const card = $('.prog[data-prog="' + key + '"]');
      if (!card) return;

      $$('.prog.is-match').forEach((el) => {
        el.classList.remove('is-match');
        $('.prog__match', el).hidden = true;
      });
      card.classList.add('is-match');
      const tag = $('.prog__match', card);
      $('[data-reason]', tag).textContent = reason;
      tag.hidden = false;

      const wasHidden = match.hidden;
      $('[data-lq="name"]', match).textContent = card.dataset.name;
      $('[data-lq="reason"]', match).textContent = reason;
      $('[data-lq="rate"]', match).textContent = $('.prog__v', card).textContent;
      $('[data-lq="size"]', match).textContent = spec(card, 'Loan size');
      $('[data-lq="leverage"]', match).textContent = spec(card, 'Max leverage');
      $('[data-lq="fico"]', match).textContent = spec(card, 'Min FICO');
      const apply = $('[data-lq="apply"]', match);
      apply.href = ECF.applyUrl(card.dataset.slug);
      apply.textContent = 'Start with ' + card.dataset.name;
      const view = $('[data-lq="view"]', match);
      view.href = card.dataset.slug + '.html';
      view.textContent = 'View ' + card.dataset.name;
      const jump = $('[data-lq="jump"]', match);
      jump.href = '#' + card.id;
      match.hidden = false;
      if (wasHidden && !reducedMotion.matches && match.animate) {
        match.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)' });
      }
      status.textContent = 'Best match: ' + card.dataset.name + '. ' + reason;
    });
  }

  /* ---- 2 Estimators the kit does not have: Ground-Up and DSCR Portfolio --------------------
     Markup: a root with data-ltool="ground|portfolio"; inputs carry data-in="key", their value
     labels data-val="key", results data-out="key". Same look as the kit's estimators. */
  const payment = (loan, annualRate, months) => {
    const r = annualRate / 12;
    return (loan * r) / (1 - Math.pow(1 + r, -months));
  };

  const TOOLS = {
    // Published caps: land up to 75%, 100% of construction, total up to 90% of cost. Rate from 9.99%.
    ground: {
      slug: 'ground-up',
      label: () => usd,
      compute(v) {
        const cost = v.land + v.build;
        const byParts = 0.75 * v.land + v.build;
        const byCost = 0.9 * cost;
        const loan = Math.min(byParts, byCost);
        const landLoan = clamp(loan - v.build, 0, 0.75 * v.land);
        const inRange = loan >= 250e3 && loan <= 10e6;
        return {
          amount: loan,
          inRange,
          bar: clamp(loan / byCost, 0, 1),
          figures: {
            landLoan: [landLoan, usd],
            buildFund: [loan - landLoan, usd],
            total: [loan, usd],
            cash: [cost - loan, usd],
            pct: [(loan / cost) * 100, pct1],
            monthly: [(loan * 0.0999) / 12, usd],
            points: [0.02 * loan, usd]
          },
          rangeNote: ECF.loanRangeNote('Ground-Up', loan, 250e3, 10e6, '$250K', '$10M'),
          sized: !inRange
            ? ECF.loanRangeNote('Ground-Up', loan, 250e3, 10e6, '$250K', '$10M')
            : byCost < byParts
              ? 'Sized by the 90% loan-to-cost limit.'
              : 'Sized by 75% of the land and 100% of construction.',
          status: (f) => 'Loan amount ' + usd(f.total[0]) + ', cash into the deal about ' + usd(f.cash[0]) +
            ', about ' + usd(f.monthly[0]) + ' a month in interest once fully drawn.'
        };
      }
    },
    // Published terms: up to 80% (75% cash-out), $250K–$2M, 30-yr fixed, rate from 6.00%.
    portfolio: {
      slug: 'dscr-portfolio',
      label: (key) => (key === 'down' ? (v) => ECF.trim2(v) + '%' : key === 'count' ? (v) => v + ' properties' : usd),
      compute(v) {
        const loan = v.value * (1 - v.down / 100);
        const pi = payment(loan, 0.06, 360);
        const inRange = loan >= 250e3 && loan <= 2e6;
        return {
          amount: loan,
          inRange,
          figures: {
            loan: [loan, usd],
            pi: [pi, usd],
            ratio: [v.rent / (pi + v.ti), two],
            cash: [v.value - loan, usd],
            each: [loan / v.count, usd]
          },
          rangeNote: ECF.loanRangeNote('DSCR Portfolio', loan, 250e3, 2e6, '$250K', '$2M'),
          sized: inRange
            ? v.count + ' properties, one loan and one payment, at ' + ECF.trim2(100 - v.down) + '% of their combined value.'
            : ECF.loanRangeNote('DSCR Portfolio', loan, 250e3, 2e6, '$250K', '$2M'),
          status: (f) => 'Loan amount ' + usd(f.loan[0]) + ', estimated payment ' + usd(f.pi[0]) +
            ' a month, DSCR ' + two(f.ratio[0]) + '.'
        };
      }
    }
  };

  function initTool(rootEl) {
    const tool = TOOLS[rootEl.dataset.ltool];
    if (!tool) return;
    const inputs = {};
    $$('[data-in]', rootEl).forEach((el) => { inputs[el.dataset.in] = el; });
    const vals = {};
    $$('[data-val]', rootEl).forEach((el) => { vals[el.dataset.val] = el; });
    const outs = {};
    $$('[data-out]', rootEl).forEach((el) => { outs[el.dataset.out] = el; });
    const bar = $('[data-bar]', rootEl);
    const sized = $('[data-sized]', rootEl);
    const status = $('[data-status]', rootEl);
    const apply = $('[data-tool-apply]', rootEl);

    const read = () => {
      const v = {};
      Object.keys(inputs).forEach((key) => { v[key] = Number(inputs[key].value); });
      return tool.compute(v);
    };
    const syncSlider = (key) => {
      const input = inputs[key];
      const value = Number(input.value);
      const text = tool.label(key)(value);
      input.style.setProperty('--r', ((value - Number(input.min)) / (Number(input.max) - Number(input.min))).toFixed(4));
      input.setAttribute('aria-valuetext', text);
      if (vals[key]) vals[key].textContent = text;
    };
    const render = () => {
      const result = read();
      Object.keys(result.figures).forEach((key) => {
        if (outs[key]) ECF.roll(outs[key], result.figures[key][0], result.figures[key][1]);
      });
      if (bar) bar.style.transform = 'scaleX(' + result.bar.toFixed(4) + ')';
      if (sized) sized.textContent = result.sized;
      if (apply) apply.href = ECF.applyUrl(tool.slug, result.amount);
      ECF.setRangeNote(Object.keys(inputs).map((key) => inputs[key]), result.rangeNote);
    };

    Object.keys(inputs).forEach((key) => {
      syncSlider(key);
      inputs[key].addEventListener('input', () => { syncSlider(key); render(); });
      inputs[key].addEventListener('change', () => {
        const result = read();
        if (status) status.textContent = result.status(result.figures);
      });
    });
    render();
  }

  /* ---- 3 Full-page calculators -----------------------------------------------------------
     The kit runs the sliders and the headline figures (#est-flip, #est-dscr). This adds the
     line-by-line breakdown ([data-fx] / [data-dx]) and carries every input to the apply page. */
  const withParams = (url, params) => url + (url.indexOf('?') < 0 ? '?' : '&') +
    Object.keys(params).filter((key) => params[key] !== '' && params[key] != null)
      .map((key) => key + '=' + encodeURIComponent(params[key])).join('&');

  function initFlipCalc() {
    const page = $('[data-calc="flip"]');
    const inputs = { price: $('#est-price'), rehab: $('#est-rehab'), arv: $('#est-arv') };
    if (!page || !inputs.price) return;
    const outs = {};
    $$('[data-fx]', page).forEach((el) => { outs[el.dataset.fx] = el; });
    const apply = $('#calc-apply');
    const verdict = $('#calc-verdict');
    const expNote = $('#calc-exp-note');
    const EXP = {
      first: 'First flip: no experience required. The figures are the same on a first deal.',
      some: 'ECF publishes no experience tiers, so these figures do not change with your track record.',
      many: 'ECF publishes no experience tiers. Tell your loan officer about your track record when you talk terms.'
    };
    const experience = () => { const input = $('input[name="calc-exp"]:checked', page); return input ? input.value : ''; };
    const set = (key, value, format) => { if (outs[key]) ECF.roll(outs[key], value, format); };

    const render = () => {
      const price = Number(inputs.price.value);
      const rehab = Number(inputs.rehab.value);
      const arv = Number(inputs.arv.value);
      const r = ECF.estimateFlip(price, rehab, arv);
      set('price', price, usd);
      set('purchaseLoan', r.purchaseLoan, usd);
      set('purchasePct', price ? (r.purchaseLoan / price) * 100 : 0, pct1);
      set('down', price - r.purchaseLoan, usd);
      set('rehab', rehab, usd);
      set('total', r.total, usd);
      set('ltc', (r.total / (price + rehab)) * 100, pct1);
      set('ltarv', r.pct, pct1);
      set('arvLimit', 0.7 * arv, usd);
      set('points', 0.02 * r.total, usd);
      set('closing', 0.02 * price, usd);
      set('cash', r.cash, usd);
      set('monthly', r.monthly, usd);
      set('yearly', r.monthly * 12, usd);
      if (verdict) verdict.textContent = r.sizedBy;
      if (apply) {
        apply.href = withParams(ECF.applyUrl('fix-and-flip', r.total), { price, rehab, arv, experience: experience() });
      }
    };
    Object.keys(inputs).forEach((key) => inputs[key].addEventListener('input', render));
    page.addEventListener('change', (event) => {
      if (event.target.name !== 'calc-exp') return;
      if (expNote) expNote.textContent = EXP[event.target.value] || '';
      render();
    });
    render();
  }

  function initDscrCalc() {
    const page = $('[data-calc="dscr"]');
    const inputs = { price: $('#dscr-price'), rent: $('#dscr-rent'), down: $('#dscr-down'), ti: $('#dscr-ti') };
    if (!page || !inputs.price) return;
    const outs = {};
    $$('[data-dx]', page).forEach((el) => { outs[el.dataset.dx] = el; });
    const apply = $('#calc-apply');
    const verdict = $('#calc-verdict');
    const set = (key, value, format) => { if (outs[key]) ECF.roll(outs[key], value, format); };
    const whole = (v) => ECF.trim2(v) + '%';
    // A shortfall reads "−$120", never "$-120".
    const signed = (v) => (Math.round(v) < 0 ? '−' + usd(-v) : usd(v));

    const render = () => {
      const price = Number(inputs.price.value);
      const rent = Number(inputs.rent.value);
      const down = Number(inputs.down.value);
      const ti = Number(inputs.ti.value);
      const r = ECF.estimateDscr(price, rent, down, ti);
      const total = r.payment + ti;
      set('price', price, usd);
      set('downPct', down, whole);
      set('cash', r.cash, usd);
      set('ltv', 100 - down, whole);
      set('loan', r.loan, usd);
      set('points', 0.015 * r.loan, usd);
      set('pi', r.payment, usd);
      set('ti', ti, usd);
      set('total', total, usd);
      set('rent', rent, usd);
      set('left', rent - total, signed);
      set('ratio', r.ratio, two);
      if (verdict) {
        verdict.textContent = !r.inRange
          ? r.rangeNote
          : r.ratio >= 1
            ? 'At these numbers the rent covers the payment, taxes and insurance ' + two(r.ratio) + ' times.'
            : 'At these numbers the rent does not cover the payment, taxes and insurance. A larger down payment raises the DSCR.';
      }
      if (apply) apply.href = withParams(ECF.applyUrl('dscr-rental', r.loan), { price, rent, down, ti });
    };
    Object.keys(inputs).forEach((key) => inputs[key].addEventListener('input', render));
    render();
  }

  [initChooser, () => $$('[data-ltool]').forEach(initTool), initFlipCalc, initDscrCalc].forEach((start) => {
    try { start(); } catch (error) { if (window.console) console.warn('ECF loans:', error); }
  });
})();
