import type { Metadata } from 'next';
import Link from 'next/link';
import { RedirectIfAuthenticated } from '@/components/shared/redirect-if-authenticated';
import { Suspense } from 'react';
import { SignupForm } from './signup-form';

export const metadata: Metadata = {
  title: 'Create your account',
  description:
    'Create a GrowMeOnline customer account to manage your details and track enquiries.'
};

export default function SignUpPage() {
  return (
    <div className='bg-background relative flex min-h-screen w-full flex-col overflow-x-hidden'>
      <div className='flex h-full grow flex-col items-center justify-center p-4'>
        <div className='w-full'>
          <SignupForm />
          <p className='text-muted-foreground mt-5 text-center text-sm'>
            Are you a business?{' '}
            <Link
              href='/supplier/join'
              className='text-primary font-semibold hover:underline'
            >
              List your business
            </Link>
          </p>
        </div>
      </div>
      <Suspense>
        <RedirectIfAuthenticated />
      </Suspense>
    </div>
  );
}
