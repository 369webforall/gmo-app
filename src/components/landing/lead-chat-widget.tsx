'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { MessageCircle, Send, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const starters = [
  'Get More Leads for My Business',
  'Register as a Supplier',
  'Build Website / Online Presence',
  'Talk on WhatsApp'
];

export function LeadChatWidget({ whatsappUrl }: { whatsappUrl: string }) {
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [savingLead, setSavingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hasEngaged = useRef(false);
  const { messages, sendMessage, status, error, clearError } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    onError: () => {
      setStarted(false);
      setAccepted(false);
    }
  });
  const busy =
    starting || savingLead || status === 'submitted' || status === 'streaming';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!hasEngaged.current) setGreeting(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        window.setTimeout(() => triggerRef.current?.focus(), 0);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  async function ensureSession() {
    if (!accepted) {
      setNotice('Please accept the chat privacy notice before sending.');
      return false;
    }
    if (started) return true;
    setStarting(true);
    try {
      const response = await fetch('/api/chat/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accepted: true })
      });
      if (!response.ok) {
        setNotice('Chat is unavailable. Please use WhatsApp instead.');
        return false;
      }
      setStarted(true);
      return true;
    } catch {
      setNotice(
        'Could not start chat. Please check your connection or use WhatsApp.'
      );
      return false;
    } finally {
      setStarting(false);
    }
  }

  async function send(text: string) {
    if (busy || !text.trim()) return;
    setNotice('');
    clearError();
    if (!(await ensureSession())) return;
    setInput('');
    try {
      await sendMessage({ text: text.trim() });
    } catch {
      setNotice('Chat could not respond. Please retry or use WhatsApp.');
    }
  }

  async function submitLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setNotice('');
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!(await ensureSession())) return;
    setSavingLead(true);
    try {
      const response = await fetch('/api/chat/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(data.get('name') || '').trim(),
          email: String(data.get('email') || '').trim(),
          phone: String(data.get('phone') || '').trim(),
          companyOrBusiness: String(data.get('companyOrBusiness') || '').trim(),
          interest: String(data.get('interest') || '').trim(),
          consent: data.get('contactConsent') === 'on'
        })
      });
      if (!response.ok) {
        const result: { error?: string } = await response.json();
        setNotice(
          result.error || 'Could not save your details. Please try again.'
        );
        return;
      }
      form.reset();
      setLeadSaved(true);
      setShowLeadForm(false);
    } catch {
      setNotice(
        'Could not save your details. Please check your connection and retry.'
      );
    } finally {
      setSavingLead(false);
    }
  }

  function close() {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  return (
    <div className='fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6'>
      {open ? (
        <section
          aria-label='Chat with GrowMeOnline'
          className='flex h-[min(620px,calc(100dvh-2rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#d6e7e1] bg-white text-[#102b2a] shadow-2xl'
        >
          <header className='flex items-start justify-between gap-3 bg-[#135858] p-4 text-white'>
            <div>
              <h2 className='font-semibold'>GrowMeOnline Growth Advisor</h2>
              <a
                href={whatsappUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='text-xs underline underline-offset-2'
              >
                Prefer WhatsApp? Chat directly →
              </a>
            </div>
            <button
              type='button'
              onClick={close}
              aria-label='Close chat'
              className='rounded-md p-1 focus-visible:outline-2'
            >
              <X className='size-5' aria-hidden='true' />
            </button>
          </header>
          <div className='flex-1 space-y-3 overflow-y-auto p-4'>
            <p className='rounded-xl bg-[#eef6f3] p-3 text-sm'>
              Hi! Need more customers or want to join as a supplier?
            </p>
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === 'user'
                    ? 'ml-8 rounded-xl bg-[#135858] p-3 text-sm text-white'
                    : 'mr-8 rounded-xl bg-[#eef6f3] p-3 text-sm'
                }
              >
                {message.parts.map((part, index) =>
                  part.type === 'text' ? (
                    <p key={index} className='whitespace-pre-wrap'>
                      {part.text}
                    </p>
                  ) : null
                )}
              </div>
            ))}
            {messages.length === 0 && (
              <div className='flex flex-wrap gap-2'>
                {starters.map((starter) => (
                  <button
                    key={starter}
                    type='button'
                    disabled={busy}
                    onClick={() => void send(starter)}
                    className='rounded-full border border-[#b8d5ca] px-3 py-2 text-left text-xs font-medium hover:bg-[#eef6f3] disabled:opacity-50'
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
            {busy && (
              <p role='status' className='text-xs text-[#526b65]'>
                Advisor is typing…
              </p>
            )}
          </div>
          <div className='border-t border-[#e5ebf0] p-3'>
            {!started && (
              <label className='mb-3 flex items-start gap-2 text-xs leading-5 text-[#526b65]'>
                <input
                  type='checkbox'
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  className='mt-1'
                />
                <span>
                  I agree to the{' '}
                  <Link href='/privacy' className='underline'>
                    privacy notice
                  </Link>
                  . Chat messages are sent to OpenAI; contact details may be
                  saved for follow-up. Please do not share sensitive
                  information.
                </span>
              </label>
            )}
            {(notice || error) && (
              <p role='alert' className='mb-2 text-xs text-red-700'>
                {notice ||
                  'Chat could not respond. Please retry or use WhatsApp.'}
              </p>
            )}
            {leadSaved && (
              <p role='status' className='mb-2 text-xs text-[#135858]'>
                Your details were saved for our team to follow up.
              </p>
            )}
            <button
              type='button'
              onClick={() => setShowLeadForm(!showLeadForm)}
              className='mb-2 text-xs font-semibold text-[#135858] underline'
            >
              {showLeadForm ? 'Close contact form' : 'Request a follow-up'}
            </button>
            {showLeadForm && (
              <form
                onSubmit={submitLead}
                className='mb-3 grid max-h-52 gap-2 overflow-y-auto text-xs'
              >
                <label>
                  Name{' '}
                  <input
                    name='name'
                    required
                    maxLength={100}
                    className='w-full rounded border p-2'
                  />
                </label>
                <label>
                  Email{' '}
                  <input
                    name='email'
                    type='email'
                    maxLength={254}
                    className='w-full rounded border p-2'
                  />
                </label>
                <label>
                  Phone{' '}
                  <input
                    name='phone'
                    type='tel'
                    maxLength={30}
                    className='w-full rounded border p-2'
                  />
                </label>
                <p>Provide an email address or phone number.</p>
                <label>
                  Business name (optional){' '}
                  <input
                    name='companyOrBusiness'
                    maxLength={150}
                    className='w-full rounded border p-2'
                  />
                </label>
                <label>
                  How can we help?{' '}
                  <textarea
                    name='interest'
                    required
                    maxLength={200}
                    className='w-full rounded border p-2'
                  />
                </label>
                <label className='flex gap-2'>
                  <input name='contactConsent' type='checkbox' required /> I
                  agree that GrowMeOnline may contact me about this enquiry.
                </label>
                <button
                  disabled={busy}
                  type='submit'
                  className='rounded bg-[#135858] p-2 text-white disabled:opacity-50'
                >
                  Send details
                </button>
              </form>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
              className='flex gap-2'
            >
              <label htmlFor='lead-chat-input' className='sr-only'>
                Your message
              </label>
              <input
                ref={inputRef}
                id='lead-chat-input'
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={2000}
                disabled={busy}
                placeholder='Type your message…'
                className='min-w-0 flex-1 rounded-xl border border-[#b8d5ca] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#135858]'
              />
              <button
                type='submit'
                disabled={busy || !input.trim()}
                aria-label='Send message'
                className='rounded-xl bg-[#135858] px-3 text-white disabled:opacity-50'
              >
                <Send className='size-4' aria-hidden='true' />
              </button>
            </form>
          </div>
        </section>
      ) : (
        <div className='flex items-center gap-2'>
          {greeting && (
            <div className='flex max-w-56 items-start gap-2 rounded-xl border border-[#d6e7e1] bg-white p-3 text-sm text-[#102b2a] shadow-lg'>
              <span>Need more customers or want to join as a supplier?</span>
              <button
                type='button'
                aria-label='Dismiss greeting'
                onClick={() => setGreeting(false)}
              >
                <X className='size-4' />
              </button>
            </div>
          )}
          <button
            ref={triggerRef}
            type='button'
            aria-label='Open GrowMeOnline chat'
            onClick={() => {
              hasEngaged.current = true;
              setOpen(true);
              setGreeting(false);
            }}
            className='rounded-full bg-[#135858] p-4 text-white shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858]'
          >
            <MessageCircle className='size-6' aria-hidden='true' />
          </button>
        </div>
      )}
    </div>
  );
}
