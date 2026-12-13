import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chatLeadDetailsSchema, extractChatContact } from './lead';

describe('chat contact capture', () => {
  it('extracts and normalizes synthetic email and South African phone', () => {
    assert.deepEqual(
      extractChatContact('Contact me at TEST@example.invalid or 082 000 0001'),
      { email: 'test@example.invalid', phone: '+27820000001' }
    );
  });

  it('ignores a short number and does not mistake an email for a phone', () => {
    assert.deepEqual(
      extractChatContact('test123@example.invalid, budget 5000'),
      {
        email: 'test123@example.invalid',
        phone: undefined
      }
    );
  });

  it('does not capture an unlabelled large budget as a phone', () => {
    assert.equal(extractChatContact('My budget is 100000000').phone, undefined);
  });

  it('captures a number-only reply to a phone question', () => {
    assert.equal(
      extractChatContact('442071234567', 'What is your phone number?').phone,
      '442071234567'
    );
    assert.equal(extractChatContact('442071234567').phone, undefined);
  });

  it('rejects invalid visitor types and oversized model output', () => {
    assert.equal(
      chatLeadDetailsSchema.safeParse({ visitorType: 'ADMIN' }).success,
      false
    );
    assert.equal(
      chatLeadDetailsSchema.safeParse({ summary: 'x'.repeat(501) }).success,
      false
    );
  });
});
