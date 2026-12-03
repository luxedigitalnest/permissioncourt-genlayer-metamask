import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceSummary, evidenceDisclosure } from '../evidence.js';

test('discloses missing evidence without inventing validator rationale', () => {
  assert.match(evidenceSummary('', 'Buy 40 USD', 'DENY'), /could not be retrieved/);
});

test('preserves pending state without pretending there is a ruling', () => {
  assert.match(evidenceSummary('Only one-off $20', 'Buy $49 monthly', 'OPEN'), /No finalized classification/);
});

test('labels evidence as contract data, not validator explanation', () => {
  assert.match(evidenceSummary('Only one-off $20', 'Buy $49 monthly', 'DENY'), /not a recorded explanation/);
});

test('warns about the missing on-chain signature verification', () => {
  assert.match(evidenceDisclosure(), /does not verify the wallet signature cryptographically/);
});
