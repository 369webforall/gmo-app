import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uploadSupplierMediaWithRecovery } from './upload-recovery';

test('failed supplier media upload attempts cleanup and records failure', async () => {
  const uploadError = new Error('Storage rejected upload.');
  const recoveryError = new Error('Storage cleanup failed.');
  const calls: string[] = [];
  const recoveryErrors: string[] = [];
  let markedFailed = false;

  await assert.rejects(
    uploadSupplierMediaWithRecovery({
      upload: async () => {
        calls.push('upload');
        throw uploadError;
      },
      cleanup: async () => {
        calls.push('cleanup');
        throw recoveryError;
      },
      markFailed: async () => {
        calls.push('mark-failed');
        markedFailed = true;
      },
      onRecoveryError: (phase, error) => {
        assert.equal(error, recoveryError);
        recoveryErrors.push(phase);
      }
    }),
    (error) => error === uploadError
  );

  assert.deepEqual(calls, ['upload', 'cleanup', 'mark-failed']);
  assert.deepEqual(recoveryErrors, ['cleanup']);
  assert.equal(markedFailed, true);
});
