export type SupplierMediaRecoveryPhase = 'cleanup' | 'mark-failed';

export async function uploadSupplierMediaWithRecovery({
  upload,
  cleanup,
  markFailed,
  onRecoveryError
}: {
  upload: () => Promise<void>;
  cleanup: () => Promise<void>;
  markFailed: () => Promise<void>;
  onRecoveryError: (
    phase: SupplierMediaRecoveryPhase,
    error: unknown
  ) => void;
}) {
  try {
    await upload();
  } catch (uploadError) {
    try {
      await cleanup();
    } catch (cleanupError) {
      onRecoveryError('cleanup', cleanupError);
    }

    try {
      await markFailed();
    } catch (markFailedError) {
      onRecoveryError('mark-failed', markFailedError);
    }

    throw uploadError;
  }
}
