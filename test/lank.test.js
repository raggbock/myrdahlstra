'use strict';

const test = require('node:test');
const assert = require('node:assert');

const Konfigurator = require('../assets/konfigurator.js');

/* Brädan kan sparas och delas som en länk: valen ligger i adressen, så den
   som öppnar länken får samma bräda uppritad. */

test('länken bär mönster, de träslag mönstret använder, mått och saftränna', () => {
  const lank = Konfigurator.tillLank({
    monster: 'mursten',
    traA: 'ek',
    traB: 'lonn',
    traC: 'valnot',
    storlek: '5032',
    ranna: 'ja'
  });
  assert.equal(lank, '?monster=mursten&tra=ek-lonn-valnot&matt=5032&ranna=ja');
});

test('länken tar bara med så många träslag som mönstret har platser', () => {
  const val = { traA: 'ask', traB: 'valnot', traC: 'lonn', storlek: '4026', ranna: 'nej' };
  assert.equal(
    Konfigurator.tillLank({ ...val, monster: 'hel' }),
    '?monster=hel&tra=ask&matt=4026&ranna=nej'
  );
  assert.equal(
    Konfigurator.tillLank({ ...val, monster: 'naturlig' }),
    '?monster=naturlig&matt=4026&ranna=nej'
  );
});

test('en länk läses tillbaka till samma val', () => {
  const val = { monster: 'rander', traA: 'lonn', traB: 'valnot', traC: 'ek', storlek: '6032', ranna: 'ja' };
  const tillbaka = Konfigurator.franLank(Konfigurator.tillLank(val));
  assert.equal(Konfigurator.tillLank(tillbaka), Konfigurator.tillLank(val));
  assert.equal(Konfigurator.berakna(tillbaka), Konfigurator.berakna(val));
});

test('okända eller saknade värden faller tillbaka på standardvalet', () => {
  const std = Konfigurator.DEFINITIONER.standard;
  const val = Konfigurator.franLank('?monster=spiral&tra=ek-teak&matt=999');
  assert.equal(val.monster, std.monster);
  assert.equal(val.traA, 'ek');
  assert.equal(val.traB, std.traB);
  assert.equal(val.storlek, std.storlek);
  assert.equal(val.ranna, std.ranna ? 'ja' : 'nej');
});

test('en adress utan brädval ger inget val alls', () => {
  assert.equal(Konfigurator.franLank(''), null);
  assert.equal(Konfigurator.franLank('?utm_source=instagram'), null);
});
