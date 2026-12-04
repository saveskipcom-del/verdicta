'use client';

import { useState } from 'react';
import Link from 'next/link';

const TOPICS = [
  'General Inquiry',
  'Editorial Correction or Re-Test',
  'Business Profile Verification',
  'Privacy or Data Request',
  'Security Disclosure',
  'Press & Media',
] as const;

export function ContactFormClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          websiteUrl: websiteUrl.trim() || undefined,
          message: message.trim(),
          company_fax: honeypot,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send message. Please check your inputs.');
        return;
      }
      setNotice(data.message || 'Message received. Thank you for reaching out.');
      setName('');
      setEmail('');
      setWebsiteUrl('');
      setMessage('');
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-gutter-md"
    >
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
      />

      {notice && (
        <div className="p-gutter-md rounded border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <div className="flex flex-col gap-1">
          <label htmlFor="contact-name" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="contact-email" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <div className="flex flex-col gap-1">
          <label htmlFor="contact-topic" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Inquiry Topic
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          >
            {TOPICS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="contact-url" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Related Website / Profile URL (Optional)
          </label>
          <input
            id="contact-url"
            type="text"
            maxLength={240}
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://example.com"
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="contact-message" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Message
          </label>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {message.length}/3000
          </span>
        </div>
        <textarea
          id="contact-message"
          required
          minLength={15}
          maxLength={3000}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us how we can help—for pricing updates or benchmark corrections, include public documentation links."
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Protected under our{' '}
          <Link href="/privacy" className="text-light-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-lg transition-colors"
        >
          {submitting ? 'Sending...' : 'Send Message'}
        </button>
      </div>
    </form>
  );
}
