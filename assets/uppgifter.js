/*
 * Säger i klartext vilka fält som saknas när någon trycker på en skicka-knapp
 * på beställningssidan, i stället för webbläsarens lilla bubbla som lätt
 * missas. Den 20 november 2026 räknade en besökare fram en bräda, tryckte
 * "Skicka förfrågan" utan namn och kontakt, och försvann.
 *
 * Utan JavaScript gäller webbläsarens vanliga kontroll (required), så inget
 * formulär kan skickas tomt i något fall. Med skriptet tar sidan över: den
 * markerar de tomma fälten, skriver ut vad som saknas i rutorna med
 * data-saknas och flyttar markören till första tomma fältet.
 */
(function (root) {
  'use strict';

  function saknade(falt) {
    return falt.filter(function (f) {
      return f.required && String(f.value || '').trim() === '';
    });
  }

  function saknasText(namn) {
    var ord = namn.map(function (n) { return n.toLowerCase(); });
    var lista = ord.length > 1
      ? ord.slice(0, -1).join(', ') + ' och ' + ord[ord.length - 1]
      : ord[0];
    return 'Fyll i ' + lista + ', så kan jag svara dig.';
  }

  var api = { saknade: saknade, saknasText: saknasText };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof document === 'undefined') return;

  function koppla(form) {
    var rutor = form.querySelectorAll('[data-saknas]');
    var falt = Array.prototype.slice.call(form.querySelectorAll('input[required], textarea[required]'));

    function visa(tomma) {
      var text = tomma.length ? saknasText(tomma.map(function (f) { return f.name; })) : '';
      Array.prototype.forEach.call(rutor, function (r) {
        r.textContent = text;
        r.hidden = !text;
      });
      falt.forEach(function (f) {
        if (tomma.indexOf(f) > -1) f.setAttribute('aria-invalid', 'true');
        else f.removeAttribute('aria-invalid');
      });
    }

    form.noValidate = true;
    form.addEventListener('submit', function (e) {
      var tomma = saknade(falt);
      visa(tomma);
      if (!tomma.length) return;
      e.preventDefault();
      tomma[0].focus({ preventScroll: true });
      tomma[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    // Rutan försvinner så snart allt är ifyllt, och fälten avmarkeras ett i taget
    form.addEventListener('input', function () {
      if (!form.querySelector('[aria-invalid]')) return;
      visa(saknade(falt).filter(function (f) { return f.hasAttribute('aria-invalid'); }));
    });
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("form.bestall[action], form.fraga[action]"), koppla);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
