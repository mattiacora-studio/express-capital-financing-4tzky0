/* Partners and About pages: the filter chips (team roles, review themes) and the
   contact block. Loads after site.js. Nothing here sends anything anywhere. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var toast = function (text) {
    if (window.ECF && typeof window.ECF.toast === 'function') window.ECF.toast(text);
  };

  /* Filter chips ------------------------------------------------------------
     <div data-filter="#scope-id"> holds buttons with data-filter-value.
     Inside the scope, items carry data-tags="a b"; a [data-filter-section]
     hides itself when none of its items are showing. */
  function initFilter(bar) {
    var scope = document.querySelector(bar.getAttribute('data-filter'));
    if (!scope) return;
    var chips = Array.prototype.slice.call(bar.querySelectorAll('[data-filter-value]'));
    var items = Array.prototype.slice.call(scope.querySelectorAll('[data-tags]'));
    var sections = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-section]'));
    var status = document.querySelector('[data-filter-status]');
    var noun = bar.getAttribute('data-filter-noun') || 'item';

    function apply(value, label) {
      var shown = 0;
      items.forEach(function (item) {
        var on = value === 'all' || item.getAttribute('data-tags').split(' ').indexOf(value) !== -1;
        item.hidden = !on;
        if (!on) return;
        shown += 1;
        if (!reduced.matches && item.animate) {
          item.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 240, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)' }
          );
        }
      });
      sections.forEach(function (section) {
        section.hidden = !section.querySelector('[data-tags]:not([hidden])');
      });
      chips.forEach(function (chip) {
        chip.setAttribute('aria-pressed', chip.getAttribute('data-filter-value') === value ? 'true' : 'false');
      });
      if (status) status.textContent = 'Showing ' + shown + ' ' + noun + (shown === 1 ? '' : 's') + (value === 'all' ? '' : ': ' + label);
    }

    bar.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-filter-value]');
      if (!chip) return;
      apply(chip.getAttribute('data-filter-value'), chip.getAttribute('data-filter-label') || '');
    });
  }

  /* Contact block -----------------------------------------------------------
     Checks the two things a person at ECF would need, then shows a note.
     Nothing is sent or stored. */
  function initContact(box) {
    var button = box.querySelector('[data-contact-send]');
    var sent = box.querySelector('[data-contact-sent]');
    if (!button) return;
    var name = box.querySelector('#c-name');
    var email = box.querySelector('#c-email');
    var checks = [
      { field: name, ok: function (v) { return v.trim().length > 1; } },
      { field: email, ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); } }
    ];

    function mark(check) {
      var good = check.ok(check.field.value);
      var error = box.querySelector('#' + check.field.id + '-error');
      var help = check.field.getAttribute('data-help');
      check.field.setAttribute('aria-invalid', good ? 'false' : 'true');
      if (error) {
        error.hidden = good;
        check.field.setAttribute('aria-describedby', good ? (help || '') : error.id + (help ? ' ' + help : ''));
        if (good && !help) check.field.removeAttribute('aria-describedby');
      }
      return good;
    }

    checks.forEach(function (check) {
      check.field.addEventListener('input', function () {
        if (check.field.getAttribute('aria-invalid') === 'true') mark(check);
      });
    });

    button.addEventListener('click', function () {
      var bad = checks.filter(function (check) { return !mark(check); });
      if (bad.length) {
        if (sent) sent.hidden = true;
        bad[0].field.focus();
        return;
      }
      if (sent) sent.hidden = false;
      toast('Concept: nothing was sent. At launch this message goes to ECF’s team.');
    });
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), initFilter);
    Array.prototype.forEach.call(document.querySelectorAll('[data-contact]'), initContact);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
