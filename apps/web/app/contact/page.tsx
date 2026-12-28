'use client';
import { useState } from 'react';
import Link from 'next/link';

const EMAIL = 'hello@trycar.com';

type Status = 'idle' | 'preparing' | 'success' | 'error';

export default function ContactPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const subject = String(data.get('subject') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (!name || !email || !subject || !message) {
      setStatus('error');
      setError('Please fill in your name, email, subject and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('error');
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setStatus('preparing');
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      data.get('phone') ? `Phone: ${data.get('phone')}` : '',
      '',
      message,
    ].filter(Boolean).join('\n');
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.setTimeout(() => setStatus('success'), 400);
  };

  return (
    <>
      <section className="relative overflow-hidden bg-forest pt-[var(--header-height)] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(200,255,25,0.16), transparent 45%), radial-gradient(circle at 5% 95%, rgba(76,175,80,0.2), transparent 45%)',
          }}
        />
        <div className="container-main relative py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-lime">Home</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-white/90">Contact</span>
          </nav>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">Get in Touch</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70 md:text-base">
            Questions about a car, availability or the next step? Send us a
            note and our team will get back to you by email.
          </p>
        </div>
      </section>

      <div className="container-main py-10 md:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_1fr]">
          <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-primary-border bg-white p-6 md:p-8">
            <h2 className="text-xl font-bold text-primary-text">Send an enquiry</h2>
            <p className="mt-2 text-sm text-primary-muted">
              Tell us a little about what you are looking for. Fields marked *
              are required.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-primary-text">
                Name *
                <input name="name" type="text" autoComplete="name" required className="input-field mt-2" placeholder="Your full name" />
              </label>
              <label className="block text-sm font-medium text-primary-text">
                Email *
                <input name="email" type="email" autoComplete="email" required className="input-field mt-2" placeholder="you@example.com" />
              </label>
              <label className="block text-sm font-medium text-primary-text">
                Phone <span className="font-normal text-primary-muted">(optional)</span>
                <input name="phone" type="tel" autoComplete="tel" className="input-field mt-2" placeholder="+91" />
              </label>
              <label className="block text-sm font-medium text-primary-text">
                Subject *
                <input name="subject" type="text" required className="input-field mt-2" placeholder="How can we help?" />
              </label>
            </div>

            <label className="mt-4 block text-sm font-medium text-primary-text">
              Message *
              <textarea
                name="message"
                rows={6}
                required
                className="input-field mt-2 resize-y"
                placeholder="Include the car you are interested in, if relevant."
              />
            </label>

            {status === 'error' && error && (
              <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {status === 'success' && (
              <p role="status" className="mt-4 rounded-xl bg-primary-surface px-4 py-3 text-sm text-primary-accent">
                Your email draft is ready. If your email app did not open, write to{' '}
                <a href={`mailto:${EMAIL}`} className="font-semibold underline">{EMAIL}</a>.
              </p>
            )}

            <button type="submit" disabled={status === 'preparing'} className="btn-lime mt-6 w-full disabled:cursor-wait disabled:opacity-70">
              {status === 'preparing' ? 'Preparing your email…' : 'Send enquiry'}
              {status !== 'preparing' && <span aria-hidden="true">→</span>}
            </button>
            <p className="mt-3 text-xs text-primary-muted">
              Opens your email app with the message ready to send. Nothing is
              sent until you send it there.
            </p>
          </form>

          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl bg-forest p-7 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(200,255,25,0.18), transparent 45%)' }}
              />
              <div className="relative">
                <p className="eyebrow-light">Email the team</p>
                <a href={`mailto:${EMAIL}`} className="mt-3 block break-all text-lg font-bold text-lime hover:text-lime-300">
                  {EMAIL}
                </a>
                <p className="mt-3 text-sm leading-6 text-white/70">
                  The quickest way to reach us. Include the car you are
                  interested in so we can reply with the right details.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-primary-border bg-white p-7">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-primary-muted">Vehicle enquiries</h2>
              <p className="mt-3 text-sm leading-6 text-primary-muted">
                Looking at a specific car? Start from its listing to see
                availability, variants and pricing first.
              </p>
              <Link href="/vehicles" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-accent hover:text-forest">
                Browse cars <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="rounded-2xl border border-primary-border bg-primary-surface p-7">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-primary-muted">Before you write</h2>
              <p className="mt-3 text-sm leading-6 text-primary-muted">
                Many common questions are answered in our FAQs.
              </p>
              <Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-accent hover:text-forest">
                Read FAQs <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
