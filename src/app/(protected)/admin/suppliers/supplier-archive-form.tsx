'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { SupplierActionState } from '@/features/suppliers/action-state';
import {
  archiveSupplierAction,
  restoreSupplierAction
} from './actions';

const initialState: SupplierActionState = { status: 'idle' };

export function SupplierArchiveForm({
  supplierId,
  mode
}: {
  supplierId: string;
  mode: 'archive' | 'restore';
}) {
  const action =
    mode === 'archive' ? archiveSupplierAction : restoreSupplierAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const reasonId = `${mode}-reason-${supplierId}`;
  const isArchive = mode === 'archive';

  return (
    <form action={formAction} className='space-y-3'>
      <input type='hidden' name='supplierId' value={supplierId} />
      <div className='space-y-2'>
        <label htmlFor={reasonId} className='text-sm font-medium'>
          {isArchive ? 'Archive reason' : 'Restore reason'}
        </label>
        <Textarea
          id={reasonId}
          name='reason'
          required
          minLength={5}
          maxLength={500}
          rows={isArchive ? 3 : 2}
          placeholder={
            isArchive
              ? 'Why should this supplier be removed from active use?'
              : 'Why should this supplier record be restored?'
          }
        />
      </div>
      {state.message && (
        <p
          aria-live='polite'
          role={state.status === 'error' ? 'alert' : 'status'}
          className={
            state.status === 'error'
              ? 'text-destructive text-sm'
              : 'text-primary text-sm'
          }
        >
          {state.message}
        </p>
      )}
      <Button
        type='submit'
        variant={isArchive ? 'destructive' : 'default'}
        disabled={pending}
      >
        {pending
          ? isArchive
            ? 'Archiving supplier…'
            : 'Restoring supplier…'
          : isArchive
            ? 'Archive supplier'
            : 'Restore as private draft'}
      </Button>
    </form>
  );
}
