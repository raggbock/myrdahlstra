'use strict';

/*
 * Den 20 november 2026 valde en besökare mönster och träslag i byggaren och
 * tryckte "Skicka förfrågan" utan att ha fyllt i namn och kontakt. Ingenting
 * nådde servern: webbläsarens egen lilla bubbla var allt som sa vad som
 * saknades, och besökaren försvann. Sidan säger nu själv, i klartext och
 * intill knappen, vilka fält som saknas.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const U = require('../assets/uppgifter.js');

const ROT = path.join(__dirname, '..');

test('saknade ger de obligatoriska fält som är tomma eller bara blanksteg', () => {
  const falt = [
    { name: 'Namn', value: '  ', required: true },
    { name: 'Mejl eller telefon', value: 'a@b.se', required: true },
    { name: 'Meddelande', value: '', required: false },
    { name: 'Storlek', value: '', required: true }
  ];
  assert.deepEqual(U.saknade(falt).map((f) => f.name), ['Namn', 'Storlek']);
});

test('saknasText räknar upp fälten i klartext', () => {
  assert.equal(U.saknasText(['Namn']), 'Fyll i namn, så kan jag svara dig.');
  assert.equal(U.saknasText(['Namn', 'Mejl eller telefon']),
    'Fyll i namn och mejl eller telefon, så kan jag svara dig.');
  assert.equal(U.saknasText(['Namn', 'Mejl eller telefon', 'Meddelande']),
    'Fyll i namn, mejl eller telefon och meddelande, så kan jag svara dig.');
});

let sida;
async function bestallning() {
  if (sida) return sida;
  const mod = await import('@11ty/eleventy');
  const Eleventy = mod.Eleventy || mod.default;
  const elev = new Eleventy(path.join(ROT, 'src'), path.join(ROT, '_site'), {
    configPath: path.join(ROT, '.eleventy.js'), quietMode: true
  });
  sida = (await elev.toJSON()).find((s) => s.url === '/bestallning/').content;
  return sida;
}

function formular(html, klass) {
  const start = html.indexOf(`<form class="${klass}"`);
  return html.slice(start, html.indexOf('</form>', start));
}

test('skriptet kopieras med till sajten', () => {
  const konfig = require('node:fs').readFileSync(path.join(ROT, '.eleventy.js'), 'utf8');
  assert.match(konfig, /addPassthroughCopy\('assets\/uppgifter\.js'\)/);
});

test('beställningssidan laddar skriptet', async () => {
  assert.match(await bestallning(), /<script[^>]*src="\/assets\/uppgifter\.js[^"]*"/);
});

test('byggaren har en ruta för saknade fält vid fälten och vid panelens knapp', async () => {
  const form = formular(await bestallning(), 'bestall');
  const steg5 = form.slice(form.indexOf('Dina uppgifter'), form.indexOf('class="miniraden"'));
  assert.match(steg5, /data-saknas[^>]*role="alert"/);
  const fot = form.slice(form.indexOf('class="summering__skicka"'));
  assert.ok(fot.indexOf('data-saknas') > -1 && fot.indexOf('data-saknas') < fot.indexOf('Skicka förfrågan'),
    'rutan ska stå ovanför panelens knapp');
});

test('meddelandeformuläret har en ruta för saknade fält ovanför knappen', async () => {
  const form = formular(await bestallning(), 'fraga');
  const ruta = form.indexOf('data-saknas');
  assert.ok(ruta > -1 && ruta < form.indexOf('Skicka meddelande'));
});
