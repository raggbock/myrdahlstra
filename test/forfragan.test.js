'use strict';

/*
 * Varje förfrågan sparas i D1 innan mejlet skickas, så att den finns kvar
 * även om Resend inte svarar. Databasen får aldrig stoppa själva mejlet.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { fejkD1 } = require('./hjalp/d1.js');

const fil = path.join(__dirname, '../functions/api/bestallning.js');
const source = fs.readFileSync(fil, 'utf8').replace(/'\.\.\/\.\.\/lib\/([\w-]+\.mjs)'/g, (_, namn) =>
  JSON.stringify(pathToFileURL(path.join(__dirname, '../lib', namn)).href));
const endpoint = import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const SCHEMA = path.join(__dirname, '../db/forfragan.sql');

const form = (extra = {}) => new URLSearchParams({
  Namn: 'Test', 'Mejl eller telefon': 'test@example.invalid',
  _subject: 'Förfrågan: bräda efter mått', Storlek: '45 × 30 cm', ...extra
});

async function skicka(t, { body = form(), db = fejkD1(SCHEMA), resendOk = true } = {}) {
  const brev = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    brev.push(JSON.parse(options.body));
    return resendOk ? new Response('{}') : new Response('nere', { status: 500 });
  });
  t.mock.method(console, 'error', () => {});
  const request = new Request('https://example.invalid/api/bestallning', { method: 'POST', body });
  const env = { RESEND_API_KEY: 'endast-simulerade-utskick', KLICK: db };
  const svar = await (await endpoint).onRequestPost({ request, env });
  return { svar, brev, rader: db.db ? db.db.prepare('SELECT * FROM forfragan').all() : [] };
}

test('förfrågan sparas med alla fält och markeras mejlad när notisen gått fram', async (t) => {
  const { svar, brev, rader } = await skicka(t);
  assert.equal(svar.status, 303);
  assert.equal(brev.length, 2);
  assert.equal(rader.length, 1);
  assert.equal(rader[0].status, 'mejlad');
  assert.equal(rader[0].amne, 'Förfrågan: bräda efter mått');
  assert.match(rader[0].tid, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/);
  const falt = JSON.parse(rader[0].falt);
  assert.equal(falt.Namn, 'Test');
  assert.equal(falt['Mejl eller telefon'], 'test@example.invalid');
  assert.equal(falt.Storlek, '45 × 30 cm');
});

test('förfrågan finns kvar som misslyckad när mejlet inte går fram', async (t) => {
  const { svar, rader } = await skicka(t, { resendOk: false });
  assert.equal(svar.status, 502);
  assert.equal(rader.length, 1);
  assert.equal(rader[0].status, 'misslyckad');
  assert.equal(JSON.parse(rader[0].falt).Namn, 'Test');
});

test('en trasig databas stoppar inte mejlet', async (t) => {
  const trasig = { prepare() { throw new Error('D1 nere'); } };
  const { svar, brev } = await skicka(t, { db: trasig });
  assert.equal(svar.status, 303);
  assert.equal(brev.length, 2);
});

test('utan databasbindning skickas mejlet som förut', async (t) => {
  const brev = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { brev.push(options.body); return new Response('{}'); });
  const request = new Request('https://example.invalid/api/bestallning', { method: 'POST', body: form() });
  const svar = await (await endpoint).onRequestPost({ request, env: { RESEND_API_KEY: 'x' } });
  assert.equal(svar.status, 303);
  assert.equal(brev.length, 2);
});

test('bottar i honungsfällan sparas inte', async (t) => {
  const { svar, brev, rader } = await skicka(t, { body: form({ _gotcha: 'spam' }) });
  assert.equal(svar.status, 303);
  assert.equal(brev.length, 0);
  assert.equal(rader.length, 0);
});

test('förfrågan utan namn eller kontakt sparas inte', async (t) => {
  const { svar, rader } = await skicka(t, { body: new URLSearchParams({ Namn: 'Test' }) });
  assert.equal(svar.status, 400);
  assert.equal(rader.length, 0);
});
