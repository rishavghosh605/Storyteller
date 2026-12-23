// Run with: node --test tests/markup.test.mjs  (the /new route)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../docs/js/markup.js';
import { parseBatch, claudeInstruction } from '../docs/js/format.js';
import { displayWords } from '../docs/js/voice.js';
import { matchingLine } from '../docs/js/words.js';

test('spoken text keeps the words of additions and only drops the marks', () => {
  assert.equal(M.forVoice('[[Ach ja.]] Da steht sie.', false), 'Ach ja. Da steht sie.');
  assert.equal(M.forVoice('<sigh> Da steht sie.'), 'Da steht sie.');
  assert.equal(M.forVoice('Wir gehen [[, mein Schatz,]] zurück. [wait]', false), 'Wir gehen, mein Schatz, zurück. [wait]');
});
test('the cloud and word lists show words only', () => {
  assert.equal(M.forEye('<breath> [[Hmm.]] Die Theater. [wait]'), 'Hmm. Die Theater.');
  assert.deepEqual(displayWords('<sigh> Da [[steht]] sie. [wait]'), ['Da', 'steht', 'sie.']);
});
test('study view removes additions and tags, so only the book is left', () => {
  assert.equal(M.forStudy('[[Ahh, yes.]] We go far, far back[[, my dear]].'), 'We go far, far back.');
  assert.equal(M.forStudy('<sigh> [[Ach ja.]] Wir gehen weit zurück.'), 'Wir gehen weit zurück.');
  assert.equal(M.forStudy('[[Oh, I can almost smell the spices.]]'), '');
  assert.equal(M.forStudy('[[But what is that?]] [wait]'), '');
  assert.equal(M.forStudy('Plain line.'), 'Plain line.');
});
test('full reading keeps the added words and drops old sound tags', () => {
  assert.deepEqual(M.pieces('<sigh> [[Ach ja.]] Wir gehen.', false), [{ w: 'Ach' }, { w: 'ja.' }, { w: 'Wir' }, { w: 'gehen.' }]);
  assert.deepEqual(M.pieces('<sigh> [[Ach ja.]] Wir gehen.', true).map(x => x.w), ['Wir', 'gehen.']);
});
test('a line with an unclosed mark does not break', () => {
  assert.equal(M.forStudy('Das ist [[ein Test.'), 'Das ist [[ein Test.');
  assert.equal(M.forEye('Das ist [[ein Test.'), 'Das ist ein Test.');
});
test('the marked sample parses and the study view matches line for line in size', () => {
  const r = parseBatch(readFileSync(new URL('../docs/samples/momo-texts-001-003.md', import.meta.url), 'utf8'));
  assert.deepEqual(r.warnings, []);
  const s = r.sequences[0];
  assert.ok(s.de.some(l => /\[\[/.test(l)) && s.en.some(l => /\[\[/.test(l)));
  const study = ls => ls.filter(Boolean).map(M.forStudy).filter(Boolean);
  assert.ok(Math.abs(study(s.de).length - study(s.en).length) <= 1, 'after study view German and English have about the same number of lines');
  assert.ok(study(s.de).every(l => !/[<>\[\]]/.test(l)) && study(s.en).every(l => !/[<>\[\]]/.test(l)));
});
test('the dictionary fallback shows the study text of the other language', () => {
  const seq = { de: ['[[Ach ja.]] Wir gehen weit zurück.'], en: ['[[Ahh, yes.]] We go far back.'] };
  assert.equal(matchingLine(seq, 'de', 0), 'We go far back.');
});
test('the instruction teaches the marks and asks for no sound tags', () => {
  const t = claudeInstruction();
  for (const k of ['[[', 'Study view', 'Use no tags', 'gets its own [[ ]] extras']) assert.ok(t.includes(k), k);
  assert.ok(!t.includes('three sound tags'));
});
test('study rows pair line with line and keep the pauses', () => {
  const de = ['[[Ach.]]', 'Eins.', 'Zwei.', '', 'Drei.'], en = ['One.', '[[Oh.]]', 'Two.', '', 'Three.'];
  assert.deepEqual(M.pairRows(de, en), [[[1], [0]], [[2], [2]], [[], []], [[4], [4]]]);
});
test('a sentence told as two sits beside both, and the rows after it stay level', () => {
  const de = ['Sie hat einen wilden, pechschwarzen Lockenkopf.', 'Der kennt keinen Kamm und keine Schere.', 'Ihre Augen sind sehr groß und wunderschön.', 'Auch sie sind pechschwarz.'];
  const en = ['She has a wild head of black curls.', 'Black as pitch, they are.', 'They have never met a comb or scissors.', 'Her eyes are big and beautiful.', 'Her eyes are black as pitch too.'];
  assert.deepEqual(M.pairRows(de, en), [[[0], [0, 1]], [[1], [2]], [[2], [3]], [[3], [4]]]);
});
test('a batch is checked for broken or missing marks, and lists are cleaned', () => {
  const head = '=== GRANDMA BATCH ===\njourney: x\n=== SEQUENCE 1 ===\ntitle_en: [[Oh]] a title\n';
  const bad = parseBatch(head + '--- DE ---\n[[Ach.\n--- EN ---\n<sigh> Ah.\n--- RECAP ---\n[[Well,]] she sat.\n');
  assert.equal(bad.sequences[0].title.en, 'Oh a title');
  assert.equal(bad.sequences[0].recap, 'Well, she sat.');
  assert.ok(bad.warnings.some(w => w.includes('not closed')));
  const plain = parseBatch(head + '--- DE ---\nAch.\n--- EN ---\nAh.\n');
  assert.ok(plain.warnings.some(w => w.includes('no [[ ]] marks')));
});
test('the archived first version also reads the marks cleanly', async () => {
  const v = await import('../docs/archive/js/voice.js'), f = await import('../docs/archive/js/format.js');
  assert.deepEqual(v.displayWords('[[Ach ja.]] <sigh> Wir.'), ['Ach', 'ja.', 'Wir.']);
  assert.equal(v.sayable('[[Ach ja.]] Wir.', 'de'), v.sayable('Ach ja. Wir.', 'de'));
  const r = f.parseBatch(readFileSync(new URL('../docs/samples/momo-texts-001-003.md', import.meta.url), 'utf8'));
  assert.deepEqual(r.warnings, []);
});
test('texts written line for line are paired by number, and only when the counts agree', () => {
  const head = '=== GRANDMA BATCH ===\njourney: x\n=== SEQUENCE 1 ===\nlines: paired\n--- DE ---\n';
  const good = parseBatch(head + 'Ja.\nDas ist ein sehr, sehr langer deutscher Satz.\n\n[[Hmm.]]\nNein.\n--- EN ---\nYes, this first one is told at great length here.\n[[Oh my.]]\nShort.\n\nNo.\n');
  const s = good.sequences[0];
  assert.equal(s.paired, true);
  assert.deepEqual(M.pairRows(s.de, s.en, { paired: s.paired }), [[[0], [0]], [[1], [2]], [[], []], [[4], [4]]]);
  const bad = parseBatch(head + 'Eins.\nZwei.\n--- EN ---\nOne.\n');
  assert.ok(!bad.sequences[0].paired);
  assert.ok(bad.warnings.some(w => w.includes('line for line')));
});
