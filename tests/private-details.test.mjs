import test from 'node:test';
import assert from 'node:assert/strict';
import { privateDetails } from '../scripts/private-details.mjs';

const found = (text) => privateDetails.filter(([, rule]) => rule.test(text)).map(([label]) => label);

// Invented examples: numbers that Ofcom reserves for fiction, a public building, example addresses.
test('private details are recognised by their shape', () => {
  for (const [text, label] of [
    ['Call 07700 900123', 'a phone number'], ['0770 090 0123', 'a phone number'], ['+44 7700 900123', 'a phone number'], ['tel:00447700900123', 'a phone number'],
    ['London SW1A 1AA', 'a UK postcode'], ['someone@example.com', 'an e-mail address other than the public one'],
    ['20000 元', 'a sum of pay'], ['14薪', 'a sum of pay'], ['£50,000', 'a sum of pay'], ['€60k', 'a sum of pay'],
  ]) assert.deepEqual(found(text), [label], text);
});

test('dates, papers, patents and the public address pass', () => {
  for (const text of ['Jun 2024–Sep 2026', 'GT2024-121507', '10.1115/GT2020-14000', 'CN205876240U', 'mailto:sgyliu@gmail.com', '2016–2021', '#0066cc', '1440 × 1000']) assert.deepEqual(found(text), [], text);
});
