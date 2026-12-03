'use client';

import { useEffect, useRef } from 'react';

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LdLhj4uAAAAAEi5WUnsh0wUxIdHSwqAQkQXFenE';

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      render: (
        container: HTMLElement,
        params: {
          sitekey: string;
          theme?: 'light' | 'dark';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => number;
      reset: (widgetId?: number) => void;
    };
  }
}

let recaptchaScriptPromise: Promise<void> | null = null;

function loadRecaptchaScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.grecaptcha?.render) return Promise.resolve();
  if (recaptchaScriptPromise) return recaptchaScriptPromise;

  recaptchaScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-verdicta-recaptcha="true"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load reCAPTCHA')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.verdictaRecaptcha = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      recaptchaScriptPromise = null;
      reject(new Error('Failed to load Google reCAPTCHA script.'));
    };
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
}

interface RecaptchaV2Props {
  onVerify: (token: string | null) => void;
  resetTrigger?: number;
}

export function RecaptchaV2({ onVerify, resetTrigger = 0 }: RecaptchaV2Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<number | null>(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    let cancelled = false;

    async function mountWidget() {
      try {
        await loadRecaptchaScript();
        if (cancelled || !containerRef.current || !window.grecaptcha) return;

        window.grecaptcha.ready(() => {
          if (cancelled || !containerRef.current || widgetIdRef.current !== null || !window.grecaptcha) {
            return;
          }
          const isDark = document.documentElement.classList.contains('dark');
          widgetIdRef.current = window.grecaptcha.render(containerRef.current, {
            sitekey: RECAPTCHA_SITE_KEY,
            theme: isDark ? 'dark' : 'light',
            callback: (token: string) => onVerifyRef.current(token),
            'expired-callback': () => onVerifyRef.current(null),
            'error-callback': () => onVerifyRef.current(null),
          });
        });
      } catch {
        onVerifyRef.current(null);
      }
    }

    void mountWidget();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (resetTrigger > 0 && widgetIdRef.current !== null && window.grecaptcha) {
      window.grecaptcha.reset(widgetIdRef.current);
      onVerifyRef.current(null);
    }
  }, [resetTrigger]);

  return (
    <div className="flex flex-col gap-1">
      <div ref={containerRef} className="min-h-[78px]" />
      <noscript>
        <p className="font-body text-body-sm text-light-error">
          JavaScript is required to complete Google reCAPTCHA verification.
        </p>
      </noscript>
    </div>
  );
}
